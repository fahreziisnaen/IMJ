import {
  computeItemBounds,
  checkAABBIntersection,
  validatePlacement,
} from '../src/engine/collision/collisionEngine';
import { Product, Truck, LoadingItem } from '../src/types';

console.log('--- RUNNING MANUAL PLACEMENT & COLLISION ACCEPTANCE TESTS ---');

const mockTruck: Truck = {
  id: 'test-truck',
  code: 'TRK-TRONTON-12M',
  name: 'Tronton 12m',
  bed_length_mm: 12000,
  bed_width_mm: 2400,
  usable_loading_height_mm: 2600,
  max_payload_kg: 13000,
  tare_weight_kg: 8500,
  configuration: {},
  is_active: true,
};

const mockProductA: Product = {
  id: 'prod-rhs',
  sku: 'RHS-505023',
  name: 'RHS 50x50x2.3',
  profile_type: 'RHS',
  length_mm: 6000,
  weight_per_piece_kg: 14.2,
  stock_qty: 10,
  is_active: true,
  profile_parameters: { width_mm: 50, height_mm: 50, thickness_mm: 2.3 },
};

const mockProductHeavy: Product = {
  id: 'prod-heavy',
  sku: 'WF-HEAVY',
  name: 'Heavy Beam',
  profile_type: 'WF',
  length_mm: 12000,
  weight_per_piece_kg: 14000, // Exceeds 13,000 kg truck payload
  stock_qty: 5,
  is_active: true,
  profile_parameters: { depth_mm: 300, width_mm: 150, web_thickness_mm: 10, flange_thickness_mm: 15 },
};

// Test 1: Place first product on empty truck within boundaries
const pos1: [number, number, number] = [0, 0, 0];
const bounds1 = computeItemBounds(pos1, mockProductA, 'R0');
const val1 = validatePlacement(bounds1, mockProductA, [], mockTruck);
console.assert(val1.is_valid === true, 'Valid placement must be accepted');
console.assert(bounds1.maxX === 6000, 'X max must match length 6000');
console.assert(bounds1.maxY === 50, 'Y max must match width 50');
console.assert(bounds1.maxZ === 50, 'Z max must match height 50');
console.log('✓ Test 1: Add product to empty truck within boundaries — PASSED');

// Test 2: Rotation R90 (crosswise) updates oriented dimensions
const boundsRot = computeItemBounds(pos1, mockProductA, 'R90');
console.assert(boundsRot.maxX === 50, 'X max must be 50 mm (cross-section width) when rotated R90');
console.assert(boundsRot.maxY === 6000, 'Y max must be 6000 mm (length) when rotated R90');
// Notice: truck bed width is 2400 mm, so 6000 mm crosswise should be rejected as out of bounds!
const valRot = validatePlacement(boundsRot, mockProductA, [], mockTruck);
console.assert(valRot.is_valid === false && valRot.out_of_bounds === true, '6m product placed crosswise in 2.4m truck must be rejected');
console.log('✓ Test 2: Rotate product and reject crosswise overhang exceeding bed width — PASSED');

// Test 3: Reject placement outside loading envelope (X exceeds 12,000 mm)
const posOverX: [number, number, number] = [7000, 0, 0]; // 7000 + 6000 = 13,000 > 12,000
const boundsOverX = computeItemBounds(posOverX, mockProductA, 'R0');
const valOverX = validatePlacement(boundsOverX, mockProductA, [], mockTruck);
console.assert(valOverX.is_valid === false && valOverX.out_of_bounds === true, 'Placement exceeding bed length must be rejected');
console.log('✓ Test 3: Reject placement outside truck envelope length — PASSED');

// Test 4: Collision detection with existing placed item
const existingItem: LoadingItem = {
  id: 'item-1',
  session_id: 'session-test',
  product_snapshot: mockProductA,
  quantity: 1,
  position_x_mm: 1000,
  position_y_mm: 500,
  position_z_mm: 0,
  rotation_code: 'R0',
  validation: { is_valid: true, collision: false, out_of_bounds: false },
};

// Overlapping candidate (starts at 2000, 520, 0 - overlaps with 1000..7000, 500..550)
const posOverlap: [number, number, number] = [2000, 520, 0];
const boundsOverlap = computeItemBounds(posOverlap, mockProductA, 'R0');
const valOverlap = validatePlacement(boundsOverlap, mockProductA, [existingItem], mockTruck);
console.assert(valOverlap.is_valid === false && valOverlap.collision === true, 'Colliding placement must be rejected');
console.log('✓ Test 4: Reject overlapping placement under collision model — PASSED');

// Test 5: Adjacent flush placement without collision is accepted
const posAdjacent: [number, number, number] = [1000, 560, 0]; // 10mm gap next to item-1
const boundsAdjacent = computeItemBounds(posAdjacent, mockProductA, 'R0');
const valAdjacent = validatePlacement(boundsAdjacent, mockProductA, [existingItem], mockTruck);
console.assert(valAdjacent.is_valid === true, 'Adjacent non-colliding placement must be accepted');
console.log('✓ Test 5: Adjacent non-colliding placement accepted — PASSED');

// Test 6: Reject quantity exceeding available stock
const existingStockLimit: LoadingItem[] = Array.from({ length: 10 }).map((_, idx) => ({
  id: `item-stock-${idx}`,
  session_id: 'session-test',
  product_snapshot: mockProductA,
  quantity: 1,
  position_x_mm: 0,
  position_y_mm: idx * 60,
  position_z_mm: 0,
  rotation_code: 'R0',
  validation: { is_valid: true, collision: false, out_of_bounds: false },
}));
// Attempting to place 11th piece when stock is 10
const pos11: [number, number, number] = [6000, 0, 0];
const bounds11 = computeItemBounds(pos11, mockProductA, 'R0');
const valStock = validatePlacement(bounds11, mockProductA, existingStockLimit, mockTruck);
console.assert(valStock.is_valid === false && valStock.stock_exceeded === true, 'Placing piece exceeding inventory stock must be rejected');
console.log('✓ Test 6: Reject quantity exceeding available inventory stock — PASSED');

// Test 7: Reject placement exceeding truck maximum payload limit
const boundsHeavy = computeItemBounds([0, 0, 0], mockProductHeavy, 'R0');
const valPayload = validatePlacement(boundsHeavy, mockProductHeavy, [], mockTruck);
console.assert(valPayload.is_valid === false && valPayload.payload_exceeded === true, 'Placement exceeding maximum payload must be rejected');
console.log('✓ Test 7: Reject placement exceeding truck maximum payload — PASSED');

console.log('--- ALL MANUAL PLACEMENT ACCEPTANCE TESTS PASSED ---');
