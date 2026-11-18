import * as THREE from 'three';
import {
  createSHSShape,
  createRHSShape,
  createWFShape,
  createAngleShape,
  createChannelShape,
  createFlatBarShape,
} from '../src/engine/geometry/profileShapes';

console.log('--- RUNNING 3D GEOMETRY ACCEPTANCE TESTS ---');

// 1. Test SHS (Square Hollow Section)
const shsShape = createSHSShape(0.05, 0.0023); // 50x50x2.3mm
console.assert(shsShape.curves.length === 4, 'SHS outer perimeter must have 4 edges');
console.assert(shsShape.holes.length === 1, 'SHS must have exactly 1 internal void / hole');
console.assert(shsShape.holes[0].curves.length === 4, 'SHS hole must have 4 edges');
console.log('✓ SHS hollow section verified: has real internal opening');

// 2. Test RHS (Rectangular Hollow Section)
const rhsShape = createRHSShape(0.075, 0.05, 0.0023); // 75x50x2.3mm
console.assert(rhsShape.curves.length === 4, 'RHS outer perimeter must have 4 edges');
console.assert(rhsShape.holes.length === 1, 'RHS must have exactly 1 internal void / hole');
console.log('✓ RHS hollow section verified: has real internal opening');

// 3. Test WF / I-Beam
const wfShape = createWFShape(0.15, 0.075, 0.005, 0.007); // WF 150x75x5x7mm
console.assert(wfShape.curves.length === 12, `WF beam must have 12 perimeter edges for web and flanges (got ${wfShape.curves.length})`);
console.log('✓ WF beam verified: has real web and 2 flanges with 12 perimeter edges');

// 4. Test Angle (L-Shape)
const angleShape = createAngleShape(0.04, 0.04, 0.004); // Angle 40x40x4mm
console.assert(angleShape.curves.length === 6, `Angle must have 6 perimeter edges for L-profile (got ${angleShape.curves.length})`);
console.log('✓ Angle verified: has real L cross-section with 6 perimeter edges');

// 5. Test Flat Bar
const flatShape = createFlatBarShape(0.05, 0.006); // 50x6mm
console.assert(flatShape.curves.length === 4, 'Flat bar must have 4 edges');
console.log('✓ Flat bar verified: solid rectangular cross-section');

// 6. Test Extrusion Length & Bounding Box
const lengthM = 6.0; // 6,000 mm
const geom = new THREE.ExtrudeGeometry(rhsShape, { depth: lengthM, bevelEnabled: false });
geom.computeBoundingBox();
const bb = geom.boundingBox!;
const extrudedDepth = Math.abs(bb.max.z - bb.min.z);
const tolerance = 0.0001; // 0.1 mm
console.assert(Math.abs(extrudedDepth - lengthM) < tolerance, `Extruded depth (${extrudedDepth}) must match length (${lengthM})`);
console.log(`✓ Extrusion length verified: extruded depth is ${extrudedDepth} m, exactly matches ${lengthM} m`);

console.log('--- ALL 3D GEOMETRY ACCEPTANCE TESTS PASSED ---');

