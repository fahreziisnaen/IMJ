import * as THREE from 'three';
import { Product } from '../../types';
import { getProfileShape } from './profileShapes';

// Geometry cache by composite key
const geometryCache = new Map<string, THREE.BufferGeometry>();

/**
 * Generates a unique cache key from product parameters and length
 */
export function getGeometryCacheKey(product: Product): string {
  const p = product.profile_parameters || {};
  const paramsStr = Object.entries(p)
    .sort(([k1], [k2]) => k1.localeCompare(k2))
    .map(([k, v]) => `${k}:${v}`)
    .join('_');
  return `${product.profile_type}_L${product.length_mm}_${paramsStr}`;
}

/**
 * Creates or retrieves cached procedural BufferGeometry for a steel product.
 * Oriented so the piece length extends along local +X axis, matching truck length.
 */
export function getOrCreateSteelGeometry(product: Product): THREE.BufferGeometry {
  const key = getGeometryCacheKey(product);
  const cached = geometryCache.get(key);
  if (cached) return cached;

  const length_m = product.length_mm / 1000;
  let geometry: THREE.BufferGeometry;

  if (product.profile_type === 'ROUND_BAR') {
    const params = product.profile_parameters || {};
    const radius_m = (Number(params.diameter_mm || 16.0) / 2) / 1000;
    
    // Cylinder is along Y by default; rotate so length is along X axis
    geometry = new THREE.CylinderGeometry(radius_m, radius_m, length_m, 24);
    geometry.rotateZ(Math.PI / 2);
    // Translate so origin (0, 0, 0) is at the start (min X)
    geometry.translate(length_m / 2, 0, 0);
  } else {
    const shape = getProfileShape(product);
    if (!shape) {
      // Fallback
      geometry = new THREE.BoxGeometry(length_m, 0.05, 0.05);
      geometry.translate(length_m / 2, 0.025, 0.025);
    } else {
      const extrudeSettings: THREE.ExtrudeGeometryOptions = {
        depth: length_m,
        bevelEnabled: false,
        steps: 1,
      };

      const extrudeGeom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      
      // ExtrudeGeometry extrudes along +Z.
      // Rotate by -90 deg around Y so extrusion lies along +X axis
      extrudeGeom.rotateY(-Math.PI / 2);
      
      // Ensure normals and bounding box are computed
      extrudeGeom.computeVertexNormals();
      extrudeGeom.computeBoundingBox();

      // Normalize min X to 0 (anchor at front/left/bottom corner)
      if (extrudeGeom.boundingBox) {
        const minX = extrudeGeom.boundingBox.min.x;
        extrudeGeom.translate(-minX, 0, 0);
      }

      geometry = extrudeGeom;
    }
  }

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  geometryCache.set(key, geometry);
  return geometry;
}

/**
 * Clears the geometry cache if needed (e.g. for memory management)
 */
export function clearGeometryCache(): void {
  geometryCache.forEach((geom) => geom.dispose());
  geometryCache.clear();
}
