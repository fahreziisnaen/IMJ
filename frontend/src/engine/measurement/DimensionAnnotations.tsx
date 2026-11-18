import React from 'react';
import * as THREE from 'three';
import { Truck } from '../../types';

interface DimensionAnnotationsProps {
  truck: Truck;
  visible?: boolean;
}

export const DimensionAnnotations: React.FC<DimensionAnnotationsProps> = ({
  truck,
  visible = true,
}) => {
  if (!visible) return null;

  const length = truck.bed_length_mm / 1000;
  const width = truck.bed_width_mm / 1000;
  const height = truck.usable_loading_height_mm / 1000;

  // Position relative to group centered at [-length/2, 0, -width/2]
  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* 1. Bed Length Dimension (Along X axis, offset laterally) */}
      <group position={[0, -0.25, width + 0.35]}>
        {/* Main dimension line */}
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(length, 0, 0),
            ])}
          />
          <lineBasicMaterial attach="material" color="#cbd5e1" linewidth={2} />
        </lineSegments>
        {/* Start and End Extension Ticks */}
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, -0.08, 0),
              new THREE.Vector3(0, 0.08, 0),
              new THREE.Vector3(length, -0.08, 0),
              new THREE.Vector3(length, 0.08, 0),
            ])}
          />
          <lineBasicMaterial attach="material" color="#94a3b8" />
        </lineSegments>
      </group>

      {/* 2. Bed Width Dimension (Along Z axis, behind rear) */}
      <group position={[length + 0.35, -0.25, 0]}>
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, 0, width),
            ])}
          />
          <lineBasicMaterial attach="material" color="#cbd5e1" linewidth={2} />
        </lineSegments>
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, -0.08, 0),
              new THREE.Vector3(0, 0.08, 0),
              new THREE.Vector3(0, -0.08, width),
              new THREE.Vector3(0, 0.08, width),
            ])}
          />
          <lineBasicMaterial attach="material" color="#94a3b8" />
        </lineSegments>
      </group>

      {/* 3. Usable Height Dimension (Along Y axis, upright at rear right) */}
      <group position={[length + 0.15, 0, width + 0.15]}>
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0, height, 0),
            ])}
          />
          <lineBasicMaterial attach="material" color="#cbd5e1" linewidth={2} />
        </lineSegments>
        <lineSegments>
          <bufferGeometry
            attach="geometry"
            {...new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(-0.06, 0, 0),
              new THREE.Vector3(0.06, 0, 0),
              new THREE.Vector3(-0.06, height, 0),
              new THREE.Vector3(0.06, height, 0),
            ])}
          />
          <lineBasicMaterial attach="material" color="#94a3b8" />
        </lineSegments>
      </group>
    </group>
  );
};

