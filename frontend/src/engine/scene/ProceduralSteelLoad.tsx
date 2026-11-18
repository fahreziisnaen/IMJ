import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Product } from '../../types';
import { getOrCreateSteelGeometry } from '../geometry/steelGeometryFactory';

interface ProceduralSteelLoadProps {
  products: Product[];
  truckLengthM: number;
  truckWidthM: number;
}

export const ProceduralSteelLoad: React.FC<ProceduralSteelLoadProps> = ({
  products,
  truckLengthM,
  truckWidthM,
}) => {
  // Find products from list
  const rhsProduct = useMemo(
    () => products.find((p) => p.sku === 'RHS-505023') || products[0],
    [products]
  );
  const wfProduct = useMemo(
    () => products.find((p) => p.sku === 'WF-1507557') || products[2] || products[0],
    [products]
  );
  const angleProduct = useMemo(
    () => products.find((p) => p.sku === 'ANG-40404') || products[3] || products[0],
    [products]
  );

  // Generate real procedural geometries
  const rhsGeometry = useMemo(() => {
    if (!rhsProduct) return null;
    return getOrCreateSteelGeometry(rhsProduct);
  }, [rhsProduct]);

  const wfGeometry = useMemo(() => {
    if (!wfProduct) return null;
    return getOrCreateSteelGeometry(wfProduct);
  }, [wfProduct]);

  const angleGeometry = useMemo(() => {
    if (!angleProduct) return null;
    return getOrCreateSteelGeometry(angleProduct);
  }, [angleProduct]);

  // Strapping positions
  const strapPositions = useMemo(() => {
    const straps = [];
    const step = 2.4;
    for (let x = 1.2; x < truckLengthM - 0.8; x += step) {
      straps.push(x);
    }
    return straps;
  }, [truckLengthM]);

  const halfL = truckLengthM / 2;
  const halfW = truckWidthM / 2;

  return (
    <group position={[-halfL, 0, -halfW]}>
      {/* 1. Bottom Layer: WF 150x75x5x7 Beams (Real I-flange/web procedural extrusion) */}
      {wfGeometry && (
        <group position={[0.2, 0.08, 0.2]}>
          {Array.from({ length: 14 }).map((_, col) => (
            <mesh
              key={`wf-${col}`}
              geometry={wfGeometry}
              position={[0, 0, col * 0.14]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color="#1d4ed8"
                roughness={0.4}
                metalness={0.7}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 2. Middle Layer: RHS 50x50x2.3 Tubes with real hollow openings */}
      {rhsGeometry && (
        <group position={[0.2, 0.25, 0.2]}>
          {/* 3 rows x 24 columns pack */}
          {Array.from({ length: 3 }).map((_, row) =>
            Array.from({ length: 24 }).map((_, col) => (
              <mesh
                key={`rhs-${row}-${col}`}
                geometry={rhsGeometry}
                position={[0, row * 0.055, col * 0.08]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color="#2563eb"
                  roughness={0.4}
                  metalness={0.65}
                />
              </mesh>
            ))
          )}
        </group>
      )}

      {/* 3. Upper Selected Bundle (Highlighted with Electric Cyan Wireframe) */}
      {rhsGeometry && (
        <group position={[truckLengthM * 0.65, 0.45, 0.25]}>
          {Array.from({ length: 4 }).map((_, row) =>
            Array.from({ length: 18 }).map((_, col) => (
              <mesh
                key={`sel-rhs-${row}-${col}`}
                geometry={rhsGeometry}
                position={[0, row * 0.055, col * 0.08]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color="#0284c7"
                  transparent
                  opacity={0.88}
                  roughness={0.3}
                  metalness={0.5}
                />
              </mesh>
            ))
          )}

          {/* Active Selection Glow Bounding Box */}
          <lineSegments position={[1.5, 0.11, 0.72]}>
            <edgesGeometry args={[new THREE.BoxGeometry(3.05, 0.25, 1.5)]} />
            <lineBasicMaterial color="#38bdf8" linewidth={2} />
          </lineSegments>
        </group>
      )}

      {/* 4. Heavy-Duty Cargo Tie-Down Straps (Yellow ratchet straps) */}
      {strapPositions.map((xPos, idx) => (
        <group key={`strap-${idx}`} position={[xPos, 0, 0]}>
          {/* Arching strap band over cargo */}
          <mesh position={[0, 0.32, halfW]}>
            <boxGeometry args={[0.06, 0.64, truckWidthM * 0.96]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.8} />
          </mesh>
          {/* Tensioner Ratchet buckle on right side */}
          <mesh position={[0, 0.2, truckWidthM * 0.94]} castShadow>
            <boxGeometry args={[0.08, 0.12, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

