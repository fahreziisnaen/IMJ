import React, { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Truck } from '../../types';
import { usePlacementStore } from '../../stores/placementStore';
import { computeItemBounds } from '../collision/collisionEngine';

interface CenterOfGravityMarkerProps {
  truck: Truck;
  visible?: boolean;
}

export const CenterOfGravityMarker: React.FC<CenterOfGravityMarkerProps> = ({
  truck,
  visible = true,
}) => {
  const { placedItems, previewItems } = usePlacementStore();
  const activeItems = previewItems || placedItems;

  const lengthM = truck.bed_length_mm / 1000;
  const widthM = truck.bed_width_mm / 1000;

  const cogData = useMemo(() => {
    if (activeItems.length === 0) return null;

    let totalMass = 0;
    let weightedX = 0;
    let weightedY = 0;
    let weightedZ = 0;

    for (const item of activeItems) {
      const mass = item.product_snapshot.weight_per_piece_kg * item.quantity;
      totalMass += mass;

      const bounds = computeItemBounds(
        [item.position_x_mm, item.position_y_mm, item.position_z_mm],
        item.product_snapshot,
        item.rotation_code
      );

      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      const centerZ = (bounds.minZ + bounds.maxZ) / 2;

      weightedX += mass * centerX;
      weightedY += mass * centerY;
      weightedZ += mass * centerZ;
    }

    if (totalMass === 0) return null;

    const cogXMm = Math.round(weightedX / totalMass);
    const cogYMm = Math.round(weightedY / totalMass);
    const cogZMm = Math.round(weightedZ / totalMass);

    const longPct = Number(((cogXMm / truck.bed_length_mm) * 100).toFixed(1));
    const latPct = Number(((cogYMm / truck.bed_width_mm) * 100).toFixed(1));

    // Convert to Three.js world coordinates
    const worldX = cogXMm / 1000 - lengthM / 2;
    const worldZ = cogYMm / 1000 - widthM / 2;
    const worldY = cogZMm / 1000;

    let balanceDesc = 'Balanced Center';
    if (longPct < 40) balanceDesc = 'Front-Biased';
    else if (longPct > 60) balanceDesc = 'Rear-Biased';

    if (latPct < 45) balanceDesc += ' / Left-Heavy';
    else if (latPct > 55) balanceDesc += ' / Right-Heavy';

    return {
      xMm: cogXMm,
      yMm: cogYMm,
      zMm: cogZMm,
      longPct,
      latPct,
      worldPos: [worldX, worldY, worldZ] as [number, number, number],
      groundPos: [worldX, 0.02, worldZ] as [number, number, number],
      balanceDesc,
      totalMass: Math.round(totalMass),
    };
  }, [activeItems, truck, lengthM, widthM]);

  if (!visible || !cogData) return null;

  return (
    <group position={cogData.worldPos}>
      {/* 1. Core Center of Gravity Sphere (Dual-color Gold / Amber) */}
      <mesh castShadow>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial
          color="#f59e0b"
          roughness={0.2}
          metalness={0.8}
          emissive="#b45309"
          emissiveIntensity={0.5}
        />
      </mesh>

      {/* 2. Concentric Crosshair Gyro Rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.22, 0.25, 32]} />
        <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.22, 0.25, 32]} />
        <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} />
      </mesh>

      {/* 3. Vertical Plumb-Line to Bed Floor */}
      <line>
        <bufferGeometry
          attach="geometry"
          onUpdate={(geo) => {
            const positions = new Float32Array([
              0, 0, 0,
              0, -cogData.worldPos[1] + 0.02, 0,
            ]);
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          }}
        />
        <lineDashedMaterial
          color="#fbbf24"
          dashSize={0.15}
          gapSize={0.08}
          linewidth={2}
        />
      </line>

      {/* 4. Floor Contact Ring */}
      <mesh position={[0, -cogData.worldPos[1] + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.25, 0.32, 32]} />
        <meshBasicMaterial color="#fbbf24" side={THREE.DoubleSide} transparent opacity={0.7} />
      </mesh>

      {/* 5. 3D Floating Information Badge */}
      <Html
        position={[0, 0.35, 0]}
        center
        distanceFactor={18}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div className="bg-[#0b1324]/95 backdrop-blur-md border border-amber-500/80 shadow-2xl rounded-lg px-2.5 py-1.5 min-w-[190px] text-white">
          <div className="flex items-center justify-between border-b border-amber-500/30 pb-1 mb-1">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              CoG Balance Point
            </span>
            <span className="text-[9px] font-mono text-cyan-300">
              {cogData.totalMass.toLocaleString()} kg
            </span>
          </div>

          <div className="text-[10px] font-mono grid grid-cols-2 gap-x-2 gap-y-0.5 text-slate-300">
            <div>
              X: <span className="text-white font-semibold">{cogData.xMm}</span> mm
            </div>
            <div>
              Y: <span className="text-white font-semibold">{cogData.yMm}</span> mm
            </div>
            <div>
              Z: <span className="text-white font-semibold">{cogData.zMm}</span> mm
            </div>
            <div>
              Long: <span className="text-amber-300 font-semibold">{cogData.longPct}%</span>
            </div>
          </div>

          <div className="mt-1 pt-1 border-t border-slate-800 text-[9px] text-center font-semibold text-emerald-400 bg-emerald-950/40 rounded py-0.5">
            {cogData.balanceDesc}
          </div>
        </div>
      </Html>
    </group>
  );
};
