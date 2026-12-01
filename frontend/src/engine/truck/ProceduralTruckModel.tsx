import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Html, RoundedBox } from '@react-three/drei';
import { Truck } from '../../types';

interface ProceduralTruckModelProps {
  truck: Truck;
  showEnvelope?: boolean;
  showLabel?: boolean;
}

/**
 * Heavy-duty 10-stud commercial truck wheel assembly resting cleanly at y = -0.88.
 */
const TruckWheelAssembly: React.FC<{
  position: [number, number, number];
  isRearDual: boolean;
  side: 'left' | 'right';
}> = ({ position, isRearDual, side }) => {
  const tireWidth = isRearDual ? 0.46 : 0.27;
  const sideSign = side === 'left' ? -1 : 1;
  const rimOffsetZ = sideSign * (isRearDual ? 0.21 : 0.11);
  const hubOffsetZ = sideSign * (isRearDual ? 0.24 : 0.14);

  return (
    <group position={position}>
      {/* Main Rubber Tire */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, tireWidth, 28]} />
        <meshStandardMaterial color="#181c24" roughness={0.86} metalness={0.05} />
      </mesh>
      {/* Tire Sidewall Bevel Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, sideSign * (tireWidth * 0.48)]}>
        <torusGeometry args={[0.31, 0.045, 10, 24]} />
        <meshStandardMaterial color="#1f2937" roughness={0.82} />
      </mesh>
      {/* Brushed Alloy Rim Dish */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, rimOffsetZ]}>
        <cylinderGeometry args={[0.24, 0.24, 0.06, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.88} />
      </mesh>
      {/* Center Axle Hub & Lug Cap */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, hubOffsetZ]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.85} />
      </mesh>
    </group>
  );
};

export const ProceduralTruckModel: React.FC<ProceduralTruckModelProps> = ({
  truck,
  showEnvelope = true,
  showLabel = true,
}) => {
  const length = truck.bed_length_mm / 1000;
  const width = truck.bed_width_mm / 1000;
  const height = truck.usable_loading_height_mm / 1000;
  const sidewallHeight = Math.min(0.68, Math.max(0.45, (truck.sidewall_height_mm || 550) / 1000));

  // Precompute axle X coordinates
  const wheelPositions = useMemo(() => {
    if (length > 8.0) {
      return [-1.05, length * 0.62, length * 0.77, length * 0.92];
    }
    return [-0.95, length * 0.74];
  }, [length]);

  // Hardwood dunnage sleepers spaced every 2m
  const dunnagePositions = useMemo(() => {
    const dunnages: number[] = [];
    for (let x = 0.8; x < length - 0.4; x += 2.0) {
      dunnages.push(x);
    }
    return dunnages;
  }, [length]);

  // Drop-side panel stanchion post positions
  const stanchionPositions = useMemo(() => {
    const count = Math.max(3, Math.ceil(length / 2.4) + 1);
    return Array.from({ length: count }, (_, i) => -length / 2 + (i * length) / (count - 1));
  }, [length]);

  // Sloped aerodynamic roof fairing geometry
  const aeroRoofGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.05, 0);
    shape.lineTo(1.0, 0);
    shape.lineTo(1.0, 0.56);
    shape.lineTo(0.15, 0.54);
    shape.quadraticCurveTo(-0.65, 0.44, -1.05, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width - 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -(width - 0.14) / 2);
    geo.computeVertexNormals();
    return geo;
  }, [width]);

  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* 1. Flatbed Steel Deck (Top Surface exactly at y = 0.0) */}
      <RoundedBox
        args={[length + 0.06, 0.1, width + 0.04]}
        radius={0.02}
        smoothness={3}
        position={[length / 2, -0.05, width / 2]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.45} />
      </RoundedBox>

      {/* Side Bed Apron Rails with Crisp DOT Reflectors */}
      {[
        { z: -0.035, dir: -1 },
        { z: width + 0.035, dir: 1 },
      ].map(({ z, dir }, sIdx) => (
        <group key={`siderail-${sIdx}`} position={[length / 2, -0.055, z]}>
          <RoundedBox args={[length + 0.1, 0.11, 0.06]} radius={0.015} castShadow>
            <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.5} />
          </RoundedBox>
          {Array.from({ length: Math.floor(length / 0.6) }).map((_, i) => (
            <mesh
              key={`refl-${sIdx}-${i}`}
              position={[-length / 2 + 0.3 + i * 0.6, 0, dir * 0.032]}
              rotation={[0, dir === 1 ? 0 : Math.PI, 0]}
            >
              <planeGeometry args={[0.24, 0.045]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ef4444' : '#f8fafc'}
                emissive={i % 2 === 0 ? '#991b1b' : '#cbd5e1'}
                emissiveIntensity={0.25}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2. Hardwood Dunnage Sleepers (Bantalan Kayu Pelindung Bak) */}
      {dunnagePositions.map((xPos, idx) => (
        <group key={`dunnage-bed-${idx}`} position={[xPos, 0.014, width / 2]}>
          <RoundedBox args={[0.11, 0.028, width - 0.1]} radius={0.006} castShadow receiveShadow>
            <meshStandardMaterial color="#b47b44" roughness={0.85} metalness={0.05} />
          </RoundedBox>
        </group>
      ))}

      {/* 3. Sculpted Heavy Headboard / Bulkhead */}
      <group position={[-0.06, height / 2, width / 2]}>
        <RoundedBox args={[0.09, height, width + 0.08]} radius={0.025} smoothness={3} castShadow receiveShadow>
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.45} />
        </RoundedBox>
        {/* Vertical Structural Ribs */}
        {[-0.36, 0, 0.36].map((offsetFactor, idx) => (
          <RoundedBox
            key={`hb-rib-${idx}`}
            args={[0.06, height - 0.06, 0.08]}
            radius={0.015}
            position={[-0.05, 0, width * offsetFactor]}
            castShadow
          >
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.6} />
          </RoundedBox>
        ))}
        {/* Royal-Blue Corporate Top Header Cap */}
        <RoundedBox args={[0.13, 0.1, width + 0.1]} radius={0.03} position={[0, height / 2 + 0.03, 0]} castShadow>
          <meshStandardMaterial color="#2563eb" roughness={0.3} metalness={0.35} />
        </RoundedBox>
        {/* Cab Guard Window Grille */}
        <RoundedBox args={[0.03, height * 0.34, width * 0.62]} radius={0.015} position={[0.04, height * 0.16, 0]}>
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.7} />
        </RoundedBox>
      </group>

      {/* 4. Ribbed Aluminum Drop-Side Panels & Rear Tailgate */}
      {[
        { z: -0.04, ribZ: -0.022, postZ: -0.028 },
        { z: width + 0.04, ribZ: 0.022, postZ: 0.028 },
      ].map((sideCfg, sIdx) => (
        <group key={`dropside-${sIdx}`} position={[length / 2, sidewallHeight / 2, sideCfg.z]}>
          <RoundedBox args={[length, sidewallHeight, 0.045]} radius={0.015} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color="#eef2f7" roughness={0.35} metalness={0.35} />
          </RoundedBox>
          {[-0.16, 0, 0.16].map((yRib, idx) => (
            <mesh key={`rib-${sIdx}-${idx}`} position={[0, yRib, sideCfg.ribZ]}>
              <boxGeometry args={[length - 0.04, 0.024, 0.012]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.55} />
            </mesh>
          ))}
          {stanchionPositions.map((xPost, idx) => (
            <RoundedBox
              key={`post-${sIdx}-${idx}`}
              args={[0.065, sidewallHeight + 0.04, 0.028]}
              radius={0.008}
              position={[xPost, 0.01, sideCfg.postZ]}
              castShadow
            >
              <meshStandardMaterial color="#64748b" roughness={0.35} metalness={0.65} />
            </RoundedBox>
          ))}
          {/* Top Silver Rail */}
          <RoundedBox args={[length + 0.04, 0.035, 0.055]} radius={0.01} position={[0, sidewallHeight / 2 + 0.01, 0]}>
            <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.8} />
          </RoundedBox>
        </group>
      ))}

      {/* Rear Tailgate */}
      <group position={[length + 0.025, sidewallHeight / 2, width / 2]}>
        <RoundedBox args={[0.045, sidewallHeight, width + 0.09]} radius={0.015} castShadow receiveShadow>
          <meshStandardMaterial color="#eef2f7" roughness={0.35} metalness={0.35} />
        </RoundedBox>
        {[-0.16, 0, 0.16].map((yRib, idx) => (
          <mesh key={`rib-tg-${idx}`} position={[0.024, yRib, 0]}>
            <boxGeometry args={[0.012, 0.024, width]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.55} />
          </mesh>
        ))}
      </group>

      {/* 5. Rear Bumper, Dual Tail Lamps & License Plate */}
      <group position={[length + 0.07, -0.17, width / 2]}>
        <RoundedBox args={[0.12, 0.16, width + 0.08]} radius={0.025} castShadow>
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
        </RoundedBox>
        {[-width * 0.39, width * 0.39].map((zLight, idx) => (
          <group key={`tlight-${idx}`} position={[0.06, 0.01, zLight]}>
            <RoundedBox args={[0.02, 0.08, 0.24]} radius={0.008}>
              <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.7} />
            </RoundedBox>
            <RoundedBox args={[0.022, 0.08, 0.07]} radius={0.006} position={[0, 0, idx === 0 ? -0.09 : 0.09]}>
              <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.5} />
            </RoundedBox>
          </group>
        ))}
        <RoundedBox args={[0.02, 0.085, 0.28]} radius={0.008} position={[0.06, -0.02, 0]}>
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </RoundedBox>
      </group>

      {/* 6. Usable Loading Envelope Wireframe */}
      {showEnvelope && (
        <group position={[length / 2, height / 2, width / 2]}>
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(length, height, width)]} />
            <lineBasicMaterial color="#2563eb" transparent opacity={0.22} />
          </lineSegments>
        </group>
      )}

      {/* 7. Sculpted Commercial Heavy Truck Cabin (Rounded Aerodynamic Shell) */}
      <group position={[-1.72, 1.04, width / 2]}>
        {/* Lower Skirt & Wheel Arch Chassis */}
        <RoundedBox args={[2.32, 0.68, width + 0.08]} radius={0.1} smoothness={4} position={[0.04, -0.82, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.4} />
        </RoundedBox>

        {/* Main Rounded Pearl-White Cabin Shell */}
        <RoundedBox args={[2.28, 2.08, width + 0.1]} radius={0.14} smoothness={5} position={[0.02, 0.34, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.22} metalness={0.18} />
        </RoundedBox>

        {/* Corporate Royal-Blue Side Belt Stripe */}
        <RoundedBox args={[1.45, 0.14, width + 0.13]} radius={0.02} position={[0.38, -0.2, 0]}>
          <meshStandardMaterial color="#2563eb" roughness={0.3} metalness={0.25} />
        </RoundedBox>

        {/* Sculpted Aerodynamic Roof Deflector Spoiler */}
        <mesh geometry={aeroRoofGeo} position={[0.02, 1.35, 0]} castShadow>
          <meshStandardMaterial color="#f8fafc" roughness={0.22} metalness={0.2} />
        </mesh>
        {/* Spoiler Blue Accent Edge */}
        <RoundedBox args={[0.16, 0.07, width - 0.1]} radius={0.02} position={[0.98, 1.9, 0]}>
          <meshStandardMaterial color="#2563eb" roughness={0.3} />
        </RoundedBox>

        {/* Dual Chrome Air Horns */}
        {[-0.36, 0.36].map((zHorn, idx) => (
          <mesh key={`horn-${idx}`} position={[-0.55, 1.46, zHorn]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.048, 0.026, 0.44, 14]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.12} metalness={0.95} />
          </mesh>
        ))}

        {/* Wrap-around Dark Tinted Panoramic Windshield */}
        <RoundedBox args={[0.22, 0.94, width - 0.12]} radius={0.06} smoothness={4} position={[-1.06, 0.56, 0]} rotation={[0, 0, 0.07]}>
          <meshStandardMaterial color="#0f172a" roughness={0.08} metalness={0.88} />
        </RoundedBox>

        {/* Exterior Sun Visor */}
        <RoundedBox args={[0.24, 0.07, width + 0.14]} radius={0.02} position={[-1.18, 1.08, 0]} rotation={[0, 0, -0.18]} castShadow>
          <meshStandardMaterial color="#1d4ed8" roughness={0.3} metalness={0.3} />
        </RoundedBox>

        {/* Recessed Front Radiator Grille & Chrome Slats */}
        <RoundedBox args={[0.06, 0.68, width * 0.68]} radius={0.04} position={[-1.12, -0.32, 0]}>
          <meshStandardMaterial color="#0f172a" roughness={0.65} />
        </RoundedBox>
        {[-0.18, 0, 0.18].map((yBar, idx) => (
          <RoundedBox key={`gbar-${idx}`} args={[0.04, 0.045, width * 0.62]} radius={0.015} position={[-1.15, -0.32 + yBar, 0]}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.16} metalness={0.95} />
          </RoundedBox>
        ))}

        {/* Dual LED Headlight Housings */}
        {[-width * 0.4, width * 0.4].map((zHead, idx) => (
          <group key={`hlight-${idx}`} position={[-1.13, -0.68, zLightOffset(zHead)]}>
            <RoundedBox args={[0.05, 0.18, 0.28]} radius={0.02}>
              <meshStandardMaterial color="#f0f9ff" emissive="#bae6fd" emissiveIntensity={0.85} roughness={0.1} />
            </RoundedBox>
            <RoundedBox args={[0.055, 0.06, 0.08]} radius={0.01} position={[0, 0.05, idx === 0 ? -0.11 : 0.11]}>
              <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.5} />
            </RoundedBox>
          </group>
        ))}

        {/* Contoured Stepped Front Bumper */}
        <RoundedBox args={[0.24, 0.34, width + 0.16]} radius={0.06} smoothness={4} position={[-1.12, -0.96, 0]} castShadow>
          <meshStandardMaterial color="#f1f5f9" roughness={0.28} metalness={0.2} />
        </RoundedBox>
        <RoundedBox args={[0.02, 0.095, 0.36]} radius={0.01} position={[-1.245, -0.96, 0]}>
          <meshStandardMaterial color="#0f172a" roughness={0.4} />
        </RoundedBox>

        {/* Door Side Windows */}
        {[-(width / 2 + 0.055), width / 2 + 0.055].map((zWin, idx) => (
          <RoundedBox key={`swin-${idx}`} args={[0.92, 0.82, 0.03]} radius={0.04} position={[-0.24, 0.56, zWin]}>
            <meshStandardMaterial color="#0f172a" roughness={0.08} metalness={0.88} />
          </RoundedBox>
        ))}

        {/* Commercial Side Mirrors */}
        {[-(width / 2 + 0.24), width / 2 + 0.24].map((zMir, idx) => (
          <group key={`mir-${idx}`} position={[-0.86, 0.54, zMir]}>
            <RoundedBox args={[0.08, 0.4, 0.14]} radius={0.025} castShadow>
              <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
            </RoundedBox>
            <mesh position={[0.042, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.11, 0.34]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.06} metalness={0.95} />
            </mesh>
          </group>
        ))}

        {/* Front Fender Wheel Arches */}
        {[-(width / 2 + 0.04), width / 2 + 0.04].map((zArch, idx) => (
          <RoundedBox key={`farch-${idx}`} args={[0.98, 0.16, 0.16]} radius={0.04} position={[0.67, -0.98, zArch]} castShadow>
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </RoundedBox>
        ))}

        {/* Vertical Stainless Exhaust Stack */}
        <group position={[1.22, 0.55, -(width * 0.36)]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.065, 0.065, 2.0, 14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.16} metalness={0.94} />
          </mesh>
        </group>

        {/* WareTrack-style Floating Truck Telemetry Badge */}
        {showLabel && (
          <Html position={[-0.2, 2.55, 0]} center distanceFactor={20} zIndexRange={[10, 0]}>
            <div className="pointer-events-none select-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[10px] font-bold shadow-lg border border-blue-200 whitespace-nowrap backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-blue-600" />
              <span className="text-blue-700 font-mono">{truck.code}</span>
              <span className="text-slate-500 font-medium">• {truck.bed_length_mm / 1000}m</span>
            </div>
          </Html>
        )}
      </group>

      {/* 8. Chassis Rails, Fuel Tank, Air Tanks & Underrun Side Guards */}
      <RoundedBox args={[length * 1.25, 0.22, 0.11]} radius={0.02} position={[length * 0.42, -0.22, width * 0.28]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.65} />
      </RoundedBox>
      <RoundedBox args={[length * 1.25, 0.22, 0.11]} radius={0.02} position={[length * 0.42, -0.22, width * 0.72]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.65} />
      </RoundedBox>

      {/* Aluminum Cylindrical Fuel Tank */}
      <group position={[length * 0.26, -0.38, -width * 0.04]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 1.65, 22]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.86} />
        </mesh>
        {[-0.55, 0.55].map((xStrap, idx) => (
          <mesh key={`strap-${idx}`} position={[xStrap, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.246, 0.246, 0.05, 22]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Battery Box & Air Brake Tanks */}
      <RoundedBox args={[1.05, 0.34, 0.4]} radius={0.04} position={[length * 0.26, -0.38, width + 0.02]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.45} />
      </RoundedBox>

      {/* Underrun Side Protection Guards */}
      {[
        { z: -0.04, dir: -1 },
        { z: width + 0.04, dir: 1 },
      ].map(({ z, dir }, gIdx) => (
        <group key={`guard-${gIdx}`} position={[length * 0.35, -0.34, z]}>
          <RoundedBox args={[length * 0.42, 0.075, 0.035]} radius={0.01} castShadow>
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} />
          </RoundedBox>
          <RoundedBox args={[length * 0.42, 0.075, 0.035]} radius={0.01} position={[0, -0.11, 0]} castShadow>
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} />
          </RoundedBox>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh
              key={`ug-r-${gIdx}-${i}`}
              position={[-length * 0.17 + i * (length * 0.068), 0, dir * 0.019]}
              rotation={[0, dir === 1 ? 0 : Math.PI, 0]}
            >
              <planeGeometry args={[0.28, 0.055]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#ef4444' : '#ffffff'} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 9. Full Unclipped 10-Stud Heavy-Duty Wheels (Bottom touches y = -0.88) */}
      {wheelPositions.map((xPos, idx) => {
        const isRear = xPos > 0;
        return (
          <group key={`axle-${idx}`}>
            <TruckWheelAssembly position={[xPos, -0.46, -0.06]} isRearDual={isRear} side="left" />
            <TruckWheelAssembly position={[xPos, -0.46, width + 0.06]} isRearDual={isRear} side="right" />

            {/* Connecting Heavy Axle Differential */}
            <mesh position={[xPos, -0.46, width / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, width + 0.12, 14]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
            </mesh>

            {/* Curved Rear Mudguards & Mudflaps */}
            {isRear && (
              <>
                <RoundedBox args={[0.92, 0.05, 0.5]} radius={0.015} position={[xPos, 0.01, -0.06]}>
                  <meshStandardMaterial color="#1e293b" roughness={0.75} />
                </RoundedBox>
                <RoundedBox args={[0.92, 0.05, 0.5]} radius={0.015} position={[xPos, 0.01, width + 0.06]}>
                  <meshStandardMaterial color="#1e293b" roughness={0.75} />
                </RoundedBox>
                <mesh position={[xPos + 0.44, -0.46, -0.06]}>
                  <boxGeometry args={[0.035, 0.44, 0.46]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
                <mesh position={[xPos + 0.44, -0.46, width + 0.06]}>
                  <boxGeometry args={[0.035, 0.44, 0.46]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.9} />
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};

function zLightOffset(z: number) {
  return z;
}
