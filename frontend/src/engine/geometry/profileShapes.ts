import * as THREE from 'three';
import { Product, ProfileType } from '../../types';

/**
 * Creates 2D cross-section THREE.Shape for various steel profile types.
 * Dimensions are converted to meters (m) for Three.js rendering.
 */

export function createSHSShape(width_m: number, thickness_m: number): THREE.Shape {
  const shape = new THREE.Shape();
  const halfW = width_m / 2;

  // Outer square (CCW)
  shape.moveTo(-halfW, -halfW);
  shape.lineTo(halfW, -halfW);
  shape.lineTo(halfW, halfW);
  shape.lineTo(-halfW, halfW);
  shape.closePath();

  // Inner hole (CW)
  const hole = new THREE.Path();
  const innerHalfW = halfW - thickness_m;
  hole.moveTo(-innerHalfW, -innerHalfW);
  hole.lineTo(-innerHalfW, innerHalfW);
  hole.lineTo(innerHalfW, innerHalfW);
  hole.lineTo(innerHalfW, -innerHalfW);
  hole.closePath();

  shape.holes.push(hole);
  return shape;
}

export function createRHSShape(width_m: number, height_m: number, thickness_m: number): THREE.Shape {
  const shape = new THREE.Shape();
  const halfW = width_m / 2;
  const halfH = height_m / 2;

  // Outer rectangle (CCW)
  shape.moveTo(-halfW, -halfH);
  shape.lineTo(halfW, -halfH);
  shape.lineTo(halfW, halfH);
  shape.lineTo(-halfW, halfH);
  shape.closePath();

  // Inner rectangular hole (CW)
  const hole = new THREE.Path();
  const innerHalfW = halfW - thickness_m;
  const innerHalfH = halfH - thickness_m;
  hole.moveTo(-innerHalfW, -innerHalfH);
  hole.lineTo(-innerHalfW, innerHalfH);
  hole.lineTo(innerHalfW, innerHalfH);
  hole.lineTo(innerHalfW, -innerHalfH);
  hole.closePath();

  shape.holes.push(hole);
  return shape;
}

export function createWFShape(
  depth_m: number,
  width_m: number,
  web_thickness_m: number,
  flange_thickness_m: number
): THREE.Shape {
  const shape = new THREE.Shape();
  const halfD = depth_m / 2;
  const halfW = width_m / 2;
  const halfTw = web_thickness_m / 2;
  const tf = flange_thickness_m;

  // 12-point I/H Beam polygon (CCW)
  shape.moveTo(-halfW, -halfD);                     // 1. Bottom-left flange
  shape.lineTo(halfW, -halfD);                      // 2. Bottom-right flange
  shape.lineTo(halfW, -halfD + tf);                 // 3. Bottom flange top-right
  shape.lineTo(halfTw, -halfD + tf);                // 4. Web transition bottom-right
  shape.lineTo(halfTw, halfD - tf);                 // 5. Web transition top-right
  shape.lineTo(halfW, halfD - tf);                  // 6. Top flange bottom-right
  shape.lineTo(halfW, halfD);                       // 7. Top-right flange
  shape.lineTo(-halfW, halfD);                      // 8. Top-left flange
  shape.lineTo(-halfW, halfD - tf);                 // 9. Top flange bottom-left
  shape.lineTo(-halfTw, halfD - tf);                // 10. Web transition top-left
  shape.lineTo(-halfTw, -halfD + tf);               // 11. Web transition bottom-left
  shape.lineTo(-halfW, -halfD + tf);                // 12. Bottom flange top-left
  shape.closePath();

  return shape;
}

export function createAngleShape(leg_a_m: number, leg_b_m: number, thickness_m: number): THREE.Shape {
  const shape = new THREE.Shape();
  const t = thickness_m;

  // 6-point L-shape polygon (CCW)
  shape.moveTo(0, 0);
  shape.lineTo(leg_a_m, 0);
  shape.lineTo(leg_a_m, t);
  shape.lineTo(t, t);
  shape.lineTo(t, leg_b_m);
  shape.lineTo(0, leg_b_m);
  shape.closePath();

  return shape;
}

export function createChannelShape(
  depth_m: number,
  flange_width_m: number,
  web_thickness_m: number,
  flange_thickness_m: number,
  lip_length_m: number = 0
): THREE.Shape {
  const shape = new THREE.Shape();
  const d = depth_m;
  const b = flange_width_m;
  const tw = web_thickness_m;
  const tf = flange_thickness_m;
  const c = lip_length_m;

  if (c > 0) {
    // CNP Channel with lips
    shape.moveTo(0, 0);
    shape.lineTo(b, 0);
    shape.lineTo(b, c);
    shape.lineTo(b - tf, c);
    shape.lineTo(b - tf, tf);
    shape.lineTo(tw, tf);
    shape.lineTo(tw, d - tf);
    shape.lineTo(b - tf, d - tf);
    shape.lineTo(b - tf, d - c);
    shape.lineTo(b, d - c);
    shape.lineTo(b, d);
    shape.lineTo(0, d);
    shape.closePath();
  } else {
    // Standard C-Channel
    shape.moveTo(0, 0);
    shape.lineTo(b, 0);
    shape.lineTo(b, tf);
    shape.lineTo(tw, tf);
    shape.lineTo(tw, d - tf);
    shape.lineTo(b, d - tf);
    shape.lineTo(b, d);
    shape.lineTo(0, d);
    shape.closePath();
  }

  return shape;
}

export function createFlatBarShape(width_m: number, thickness_m: number): THREE.Shape {
  const shape = new THREE.Shape();
  const halfW = width_m / 2;
  const halfT = thickness_m / 2;

  shape.moveTo(-halfW, -halfT);
  shape.lineTo(halfW, -halfT);
  shape.lineTo(halfW, halfT);
  shape.lineTo(-halfW, halfT);
  shape.closePath();

  return shape;
}

export function createCustomShape(vertices: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  if (vertices.length < 3) return shape;

  shape.moveTo(vertices[0][0] / 1000, vertices[0][1] / 1000);
  for (let i = 1; i < vertices.length; i++) {
    shape.lineTo(vertices[i][0] / 1000, vertices[i][1] / 1000);
  }
  shape.closePath();
  return shape;
}

/**
 * High-level function returning the cross-section shape for any product
 */
export function getProfileShape(product: Product): THREE.Shape | null {
  const params = product.profile_parameters || {};
  const type = product.profile_type;

  switch (type) {
    case 'SHS': {
      const width = Number(params.width_mm || 50) / 1000;
      const thickness = Number(params.thickness_mm || 2.3) / 1000;
      return createSHSShape(width, thickness);
    }
    case 'RHS': {
      const width = Number(params.width_mm || 50) / 1000;
      const height = Number(params.height_mm || 50) / 1000;
      const thickness = Number(params.thickness_mm || 2.3) / 1000;
      return createRHSShape(width, height, thickness);
    }
    case 'WF':
    case 'I_BEAM': {
      const depth = Number(params.depth_mm || 150) / 1000;
      const width = Number(params.width_mm || 75) / 1000;
      const webThickness = Number(params.web_thickness_mm || 5.0) / 1000;
      const flangeThickness = Number(params.flange_thickness_mm || 7.0) / 1000;
      return createWFShape(depth, width, webThickness, flangeThickness);
    }
    case 'ANGLE': {
      const legA = Number(params.leg_a_mm || params.width_mm || 40) / 1000;
      const legB = Number(params.leg_b_mm || params.height_mm || 40) / 1000;
      const thickness = Number(params.thickness_mm || 4.0) / 1000;
      return createAngleShape(legA, legB, thickness);
    }
    case 'CHANNEL': {
      const depth = Number(params.depth_mm || 100) / 1000;
      const flange = Number(params.flange_width_mm || params.width_mm || 50) / 1000;
      const web = Number(params.web_thickness_mm || 5.0) / 1000;
      const flangeThk = Number(params.flange_thickness_mm || 6.0) / 1000;
      const lip = Number(params.lip_length_mm || 0) / 1000;
      return createChannelShape(depth, flange, web, flangeThk, lip);
    }
    case 'FLAT_BAR':
    case 'SQUARE_BAR': {
      const width = Number(params.width_mm || 50) / 1000;
      const thickness = Number(params.thickness_mm || (type === 'SQUARE_BAR' ? params.width_mm : 6.0)) / 1000;
      return createFlatBarShape(width, thickness);
    }
    case 'CUSTOM': {
      const rawVerts = params.polygon_vertices;
      const verts: [number, number][] = Array.isArray(rawVerts) && rawVerts.length >= 3
        ? (rawVerts as [number, number][])
        : [
            [0, 0],
            [50, 0],
            [50, 50],
            [0, 50],
          ];
      return createCustomShape(verts);
    }
    case 'ROUND_BAR':
      // Special case: cylindrical, not extruded polygon shape
      return null;
    default:
      return createFlatBarShape(0.05, 0.05);
  }
}
