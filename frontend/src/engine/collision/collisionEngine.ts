import { Product, Truck, LoadingItem, RotationCode } from '../../types';

export interface BoundingBox3D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface ValidationResult {
  is_valid: boolean;
  collision: boolean;
  out_of_bounds: boolean;
  stock_exceeded: boolean;
  payload_exceeded: boolean;
  reason?: string;
}

/**
 * Computes the 3D bounding box of a steel product placement in truck-local millimeters.
 * Truck-local coordinates:
 * - X: truck length [0, bed_length_mm]
 * - Y: truck width [0, bed_width_mm]
 * - Z: truck height [0, usable_loading_height_mm]
 *
 * Rotation codes:
 * - R0: length along X (lengthwise)
 * - R90: length along Y (crosswise)
 * - R180: length along X (reversed)
 * - R270: length along Y (reversed)
 */
export function computeItemBounds(
  position_mm: [number, number, number],
  product: Product,
  rotation: RotationCode
): BoundingBox3D {
  const [x, y, z] = position_mm;
  const p = product.profile_parameters || {};
  
  // Outer dimensions of profile cross-section (in mm)
  let profileWidth = 50;
  let profileHeight = 50;

  if (product.profile_type === 'RHS' || product.profile_type === 'SHS') {
    profileWidth = Number(p.width_mm || 50);
    profileHeight = Number(p.height_mm || p.width_mm || 50);
  } else if (product.profile_type === 'WF' || product.profile_type === 'I_BEAM' || product.profile_type === 'CHANNEL') {
    profileWidth = Number(p.width_mm || p.flange_width_mm || 75);
    profileHeight = Number(p.depth_mm || 150);
  } else if (product.profile_type === 'ANGLE') {
    profileWidth = Number(p.leg_a_mm || p.width_mm || 40);
    profileHeight = Number(p.leg_b_mm || p.height_mm || 40);
  } else if (product.profile_type === 'FLAT_BAR' || product.profile_type === 'SQUARE_BAR') {
    profileWidth = Number(p.width_mm || 50);
    profileHeight = Number(p.thickness_mm || (product.profile_type === 'SQUARE_BAR' ? p.width_mm : 6));
  } else if (product.profile_type === 'ROUND_BAR') {
    const diam = Number(p.diameter_mm || 16);
    profileWidth = diam;
    profileHeight = diam;
  }

  const length = product.length_mm;

  // Determine oriented size along truck X and Y
  const isLengthAlongX = rotation === 'R0' || rotation === 'R180';
  const sizeX = isLengthAlongX ? length : profileWidth;
  const sizeY = isLengthAlongX ? profileWidth : length;
  const sizeZ = profileHeight;

  return {
    minX: x,
    maxX: x + sizeX,
    minY: y,
    maxY: y + sizeY,
    minZ: z,
    maxZ: z + sizeZ,
  };
}

/**
 * Checks if two 3D bounding boxes intersect (with a small 0.5 mm tolerance to allow flush contact).
 */
export function checkAABBIntersection(
  boxA: BoundingBox3D,
  boxB: BoundingBox3D,
  toleranceMm: number = 0.5
): boolean {
  return (
    boxA.minX < boxB.maxX - toleranceMm &&
    boxA.maxX > boxB.minX + toleranceMm &&
    boxA.minY < boxB.maxY - toleranceMm &&
    boxA.maxY > boxB.minY + toleranceMm &&
    boxA.minZ < boxB.maxZ - toleranceMm &&
    boxA.maxZ > boxB.minZ + toleranceMm
  );
}

/**
 * Validates a candidate placement against truck boundaries, existing collisions, inventory, and payload limit.
 */
export function validatePlacement(
  candidateBounds: BoundingBox3D,
  candidateProduct: Product,
  existingItems: LoadingItem[],
  truck: Truck,
  excludeItemId?: string
): ValidationResult {
  // 1. Truck Loading Envelope Boundary Check
  const outOfBounds =
    candidateBounds.minX < 0 ||
    candidateBounds.maxX > truck.bed_length_mm ||
    candidateBounds.minY < 0 ||
    candidateBounds.maxY > truck.bed_width_mm ||
    candidateBounds.minZ < 0 ||
    candidateBounds.maxZ > truck.usable_loading_height_mm;

  if (outOfBounds) {
    let reason = 'Outside truck loading envelope: ';
    if (candidateBounds.maxX > truck.bed_length_mm) {
      reason += `Exceeds bed length (${candidateBounds.maxX} mm > ${truck.bed_length_mm} mm)`;
    } else if (candidateBounds.maxY > truck.bed_width_mm) {
      reason += `Exceeds bed width (${candidateBounds.maxY} mm > ${truck.bed_width_mm} mm)`;
    } else if (candidateBounds.maxZ > truck.usable_loading_height_mm) {
      reason += `Exceeds usable height (${candidateBounds.maxZ} mm > ${truck.usable_loading_height_mm} mm)`;
    } else {
      reason += 'Negative coordinate outside bed floor';
    }
    return {
      is_valid: false,
      collision: false,
      out_of_bounds: true,
      stock_exceeded: false,
      payload_exceeded: false,
      reason,
    };
  }

  // 2. Collision / Overlap Check with existing placed pieces
  for (const item of existingItems) {
    if (excludeItemId && item.id === excludeItemId) continue;

    const itemBounds = computeItemBounds(
      [item.position_x_mm, item.position_y_mm, item.position_z_mm],
      item.product_snapshot,
      item.rotation_code
    );

    if (checkAABBIntersection(candidateBounds, itemBounds)) {
      return {
        is_valid: false,
        collision: true,
        out_of_bounds: false,
        stock_exceeded: false,
        payload_exceeded: false,
        reason: `Collision with placed product: ${item.product_snapshot.name}`,
      };
    }
  }

  // 3. Inventory Stock Check
  const currentCount = existingItems.filter(
    (item) => item.product_snapshot.sku === candidateProduct.sku && item.id !== excludeItemId
  ).length;

  if (currentCount + 1 > candidateProduct.stock_qty) {
    return {
      is_valid: false,
      collision: false,
      out_of_bounds: false,
      stock_exceeded: true,
      payload_exceeded: false,
      reason: `Stock exceeded for ${candidateProduct.name} (Max: ${candidateProduct.stock_qty} pcs)`,
    };
  }

  // 4. Maximum Payload Check
  const currentTotalWeightKg = existingItems.reduce(
    (sum, item) => (item.id !== excludeItemId ? sum + item.product_snapshot.weight_per_piece_kg : sum),
    0
  );

  if (currentTotalWeightKg + candidateProduct.weight_per_piece_kg > truck.max_payload_kg) {
    return {
      is_valid: false,
      collision: false,
      out_of_bounds: false,
      stock_exceeded: false,
      payload_exceeded: true,
      reason: `Truck payload limit exceeded (${(currentTotalWeightKg + candidateProduct.weight_per_piece_kg).toFixed(0)} kg > ${truck.max_payload_kg} kg)`,
    };
  }

  return {
    is_valid: true,
    collision: false,
    out_of_bounds: false,
    stock_exceeded: false,
    payload_exceeded: false,
  };
}
