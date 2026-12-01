import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  ContactShadows,
  Environment,
  Html,
  Lightformer,
  RoundedBox,
} from '@react-three/drei';

interface IndustrialWarehouseEnvironmentProps {
  enabled?: boolean;
  theme?: 'studio' | 'night';
  showLabels?: boolean;
}

/**
 * Detailed industrial forklift built with RoundedBox and cylinder primitives.
 */
const IndustrialForklift: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  code: string;
  taskLabel?: string;
  carryingSteel?: boolean;
  showLabel?: boolean;
}> = ({
  position,
  rotationY = 0,
  code,
  taskLabel = 'Staging Steel',
  carryingSteel = false,
  showLabel = true,
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Main Chassis Body */}
      <RoundedBox args={[1.65, 0.52, 1.05]} radius={0.08} smoothness={4} position={[0, 0.44, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.25} />
      </RoundedBox>

      {/* Rear Heavy Counterweight */}
      <RoundedBox args={[0.62, 0.62, 1.08]} radius={0.14} smoothness={4} position={[0.68, 0.56, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.35} />
      </RoundedBox>

      {/* Engine Hood & Operator Seat */}
      <RoundedBox args={[0.72, 0.24, 0.72]} radius={0.06} smoothness={3} position={[0.12, 0.78, 0]} castShadow>
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.48, 0.46]} radius={0.06} smoothness={3} position={[0.18, 1.05, 0]} castShadow>
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </RoundedBox>

      {/* ROPS Overhead Safety Cage */}
      {[
        [-0.38, 1.28, -0.44],
        [-0.38, 1.28, 0.44],
        [0.45, 1.28, -0.44],
        [0.45, 1.28, 0.44],
      ].map((p, idx) => (
        <mesh key={`cage-p-${idx}`} position={p as [number, number, number]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 1.25, 10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <RoundedBox args={[0.98, 0.07, 0.96]} radius={0.025} smoothness={3} position={[0.04, 1.9, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
      </RoundedBox>
      {/* Amber Roof Beacon */}
      <mesh position={[0.32, 1.99, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.12, 14]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.2} roughness={0.2} />
      </mesh>

      {/* Hydraulic Mast Rails */}
      {[-0.32, 0.32].map((zOff, idx) => (
        <RoundedBox
          key={`mast-${idx}`}
          args={[0.1, 2.2, 0.1]}
          radius={0.02}
          smoothness={2}
          position={[-0.92, 1.15, zOff]}
          castShadow
        >
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.75} />
        </RoundedBox>
      ))}
      {/* Fork Carriage & L-Shaped Forks */}
      <RoundedBox args={[0.08, 0.5, 0.9]} radius={0.02} position={[-1.0, 0.42, 0]} castShadow>
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
      </RoundedBox>
      {[-0.26, 0.26].map((zFork, idx) => (
        <RoundedBox
          key={`fork-${idx}`}
          args={[1.05, 0.04, 0.11]}
          radius={0.01}
          position={[-1.52, carryingSteel ? 0.42 : 0.14, zFork]}
          castShadow
        >
          <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.8} />
        </RoundedBox>
      ))}

      {/* Optional Carried Steel Bundle on Pallet */}
      {carryingSteel && (
        <group position={[-1.55, 0.56, 0]}>
          <RoundedBox args={[0.92, 0.1, 1.15]} radius={0.015} position={[0, -0.04, 0]} castShadow>
            <meshStandardMaterial color="#c28e54" roughness={0.8} />
          </RoundedBox>
          <RoundedBox args={[0.85, 0.44, 1.12]} radius={0.03} position={[0, 0.24, 0]} castShadow>
            <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.8} />
          </RoundedBox>
          {[-0.3, 0.3].map((zS, i) => (
            <mesh key={`f-strap-${i}`} position={[0, 0.24, zS]}>
              <boxGeometry args={[0.87, 0.46, 0.04]} />
              <meshStandardMaterial color="#eab308" roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}

      {/* 4 Wheels */}
      {[
        [-0.56, 0.26, -0.56, 0.26],
        [-0.56, 0.26, 0.56, 0.26],
        [0.58, 0.21, -0.5, 0.21],
        [0.58, 0.21, 0.5, 0.21],
      ].map(([wx, wy, wz, wr], idx) => (
        <group key={`fw-${idx}`} position={[wx, wy, wz]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[wr, wr, 0.2, 20]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[wr * 0.52, wr * 0.52, 0.21, 14]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.8} />
          </mesh>
        </group>
      ))}

      {/* WareTrack-style Floating 3D Status Pill */}
      {showLabel && (
        <Html position={[0, 2.55, 0]} center distanceFactor={18} zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 text-white text-[10px] font-semibold shadow-lg border border-blue-400/50 whitespace-nowrap backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="font-mono text-sky-300">{code}</span>
            <span className="text-slate-300">• {taskLabel}</span>
          </div>
        </Html>
      )}
    </group>
  );
};

/**
 * Blue 3D Location Pin hovering cleanly over staging steel pallets (WareTrack motif).
 */
const StagingLocationPin: React.FC<{
  position: [number, number, number];
  label: string;
  showLabel?: boolean;
}> = ({ position, label, showLabel = true }) => (
  <group position={position}>
    {/* Ground Soft Ring */}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.42, 0.56, 32]} />
      <meshBasicMaterial color="#2563eb" transparent opacity={0.45} side={THREE.DoubleSide} />
    </mesh>
    {/* Pin Head & Cone Tail */}
    <group position={[0, 1.55, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.26, 20, 20]} />
        <meshStandardMaterial color="#2563eb" roughness={0.25} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.22, 0.16]}>
        <sphereGeometry args={[0.1, 14, 14]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.05, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.19, 0.42, 20]} />
        <meshStandardMaterial color="#2563eb" roughness={0.25} metalness={0.2} />
      </mesh>
    </group>
    {showLabel && (
      <Html position={[0, 2.2, 0]} center distanceFactor={20} zIndexRange={[10, 0]}>
        <div className="pointer-events-none select-none px-2 py-0.5 rounded-md bg-white/95 text-slate-800 text-[10px] font-bold shadow-md border border-blue-200 whitespace-nowrap">
          {label}
        </div>
      </Html>
    )}
  </group>
);

/**
 * Palletized Steel Bundle Stack placed in the yard staging area.
 */
const SteelStagingStack: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  length?: number;
  width?: number;
  height?: number;
  color?: string;
}> = ({ position, rotationY = 0, length = 3.6, width = 1.25, height = 0.72, color = '#475569' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Hardwood pallet sleepers */}
    {[-length * 0.34, 0, length * 0.34].map((xP, i) => (
      <RoundedBox key={`skid-${i}`} args={[0.14, 0.1, width + 0.04]} radius={0.015} position={[xP, 0.05, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#b4824b" roughness={0.85} />
      </RoundedBox>
    ))}
    {/* Stacked structural steel bundle */}
    <RoundedBox args={[length, height, width]} radius={0.035} smoothness={3} position={[0, 0.1 + height / 2, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.32} metalness={0.78} />
    </RoundedBox>
    {/* Yellow Steel Strapping Bands */}
    {[-length * 0.3, 0, length * 0.3].map((xS, i) => (
      <mesh key={`st-${i}`} position={[xS, 0.1 + height / 2, 0]}>
        <boxGeometry args={[0.05, height + 0.02, width + 0.02]} />
        <meshStandardMaterial color="#eab308" roughness={0.35} />
      </mesh>
    ))}
  </group>
);

export const IndustrialWarehouseEnvironment: React.FC<IndustrialWarehouseEnvironmentProps> = ({
  enabled = true,
  theme = 'studio',
  showLabels = true,
}) => {
  const isStudio = theme === 'studio';

  const dockBays = useMemo(() => [-13.5, -4.5, 4.5, 13.5], []);
  const fencePosts = useMemo(() => Array.from({ length: 19 }, (_, i) => -27 + i * 3), []);

  if (!enabled) return null;

  return (
    <group>
      {/* 1. Procedural Studio HDRI Environment via Lightformers (Zero network fetch, crisp PBR reflections) */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={[isStudio ? '#dce8f8' : '#0b1120']} />
        {/* Main Overhead Softbox Strip */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 2.4 : 1.5}
          color="#ffffff"
          scale={[26, 12, 1]}
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        {/* Cool Sky Fill Left */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 1.4 : 0.9}
          color="#bfdbfe"
          scale={[18, 8, 1]}
          position={[-16, 8, 12]}
          target={[0, 0, 0]}
        />
        {/* Warm Horizon Rim Right */}
        <Lightformer
          form="rect"
          intensity={isStudio ? 1.1 : 0.7}
          color="#fef3c7"
          scale={[18, 6, 1]}
          position={[18, 5, -10]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* 2. Studio Daylight + Soft Ambient Sky Bounce */}
      <hemisphereLight
        args={[isStudio ? '#eef6ff' : '#334155', isStudio ? '#cbd5e1' : '#0f172a', isStudio ? 0.95 : 0.55]}
      />
      <ambientLight intensity={isStudio ? 0.35 : 0.25} color={isStudio ? '#f8fafc' : '#cbd5e1'} />

      {/* Main Key Sunlight with Tight Shadow Camera Frustum */}
      <directionalLight
        position={[18, 24, 16]}
        intensity={isStudio ? 1.65 : 1.15}
        color={isStudio ? '#fffaf0' : '#e2e8f0'}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={4}
        shadow-camera-far={70}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.00025}
      />
      {/* Cool Back-Rim Fill Light */}
      <directionalLight position={[-16, 12, -12]} intensity={isStudio ? 0.55 : 0.45} color="#93c5fd" />

      {/* 3. Ground Contact Shadows for realistic Blender-like ambient occlusion */}
      <ContactShadows
        position={[0, -0.876, 0]}
        opacity={isStudio ? 0.38 : 0.55}
        scale={48}
        blur={1.8}
        far={6.0}
        resolution={512}
        color={isStudio ? '#334155' : '#020617'}
      />

      {/* 4. Architectural Concrete Loading Yard Floor */}
      <mesh position={[0, -0.89, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color={isStudio ? '#dfe6f0' : '#161e2e'}
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>

      {/* Main Concrete Apron Slab (Slightly brighter clean courtyard deck) */}
      <mesh position={[0, -0.886, -1.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[58, 26]} />
        <meshStandardMaterial
          color={isStudio ? '#eaeff7' : '#1b2436'}
          roughness={0.72}
          metalness={0.08}
        />
      </mesh>

      {/* Concrete Expansion Joint Grid Seams */}
      {Array.from({ length: 11 }).map((_, i) => (
        <mesh key={`seam-x-${i}`} position={[-25 + i * 5, -0.883, -1.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.035, 26]} />
          <meshBasicMaterial color={isStudio ? '#cbd5e1' : '#0f172a'} />
        </mesh>
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={`seam-z-${i}`} position={[0, -0.883, -12 + i * 4.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[58, 0.035]} />
          <meshBasicMaterial color={isStudio ? '#cbd5e1' : '#0f172a'} />
        </mesh>
      ))}

      {/* 5. Active Truck Loading Bay Safety Stall Markings (Clean Amber & White Lines) */}
      <group position={[0, -0.88, 0]}>
        {/* Primary Truck Loading Bay Stall */}
        {[
          { pos: [-7.8, 0, 0], size: [0.14, 4.3] },
          { pos: [7.8, 0, 0], size: [0.14, 4.3] },
          { pos: [0, 0, -2.15], size: [15.6, 0.14] },
          { pos: [0, 0, 2.15], size: [15.6, 0.14] },
        ].map((line, i) => (
          <mesh key={`bay-line-${i}`} position={line.pos as [number, number, number]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={line.size as [number, number]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
        ))}

        {/* Adjacent Empty Staging Stalls (WareTrack orange bay outlines) */}
        {[-5.5, 5.5].map((zBay, bIdx) => (
          <group key={`staging-bay-${bIdx}`} position={[-12, 0, zBay]}>
            <mesh position={[-3.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.08, 3.0]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} />
            </mesh>
            <mesh position={[3.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.08, 3.0]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} />
            </mesh>
            <mesh position={[0, 0, -1.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6.4, 0.08]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} />
            </mesh>
            <mesh position={[0, 0, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[6.4, 0.08]} />
              <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} />
            </mesh>
          </group>
        ))}

        {/* Rear Wheel Stop Curb */}
        <RoundedBox args={[0.26, 0.16, 3.1]} radius={0.04} position={[7.45, 0.08, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </RoundedBox>
        {[-0.95, -0.35, 0.35, 0.95].map((zS, idx) => (
          <RoundedBox key={`ws-${idx}`} args={[0.28, 0.17, 0.24]} radius={0.02} position={[7.45, 0.085, zS]}>
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </RoundedBox>
        ))}

        {/* Pedestrian Crosswalk Strip */}
        <group position={[0, 0, 3.25]}>
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh key={`walk-${i}`} position={[-6.5 + i * 1.0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.48, 0.85]} />
              <meshBasicMaterial color={isStudio ? '#cbd5e1' : '#334155'} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 6. Architectural IMJ Steel Warehouse Building (Back Perimeter z = -12.5) */}
      <group position={[0, -0.88, -13.5]}>
        {/* Main Corrugated Steel Building Mass */}
        <RoundedBox args={[42, 8.8, 4.5]} radius={0.12} smoothness={3} position={[0, 4.4, -2.2]} castShadow receiveShadow>
          <meshStandardMaterial color={isStudio ? '#c6d3e5' : '#182235'} roughness={0.65} metalness={0.25} />
        </RoundedBox>

        {/* Architectural Roof Overhang Fascia & Blue Corporate Accent Trim */}
        <RoundedBox args={[43, 0.45, 5.4]} radius={0.08} position={[0, 8.85, -1.9]} castShadow>
          <meshStandardMaterial color={isStudio ? '#8da4c4' : '#1e293b'} roughness={0.5} metalness={0.35} />
        </RoundedBox>
        <RoundedBox args={[43.1, 0.22, 5.45]} radius={0.04} position={[0, 8.6, -1.9]}>
          <meshStandardMaterial color="#2563eb" roughness={0.35} metalness={0.3} />
        </RoundedBox>

        {/* Vertical Architectural Structural Columns between Bays */}
        {[-18, -9, 0, 9, 18].map((xCol, idx) => (
          <group key={`wcol-${idx}`} position={[xCol, 0, 0.15]}>
            <RoundedBox args={[0.52, 8.6, 0.52]} radius={0.06} position={[0, 4.3, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={isStudio ? '#64748b' : '#1e3a8a'} roughness={0.45} metalness={0.55} />
            </RoundedBox>
            <RoundedBox args={[0.66, 0.9, 0.66]} radius={0.06} position={[0, 0.45, 0]} castShadow>
              <meshStandardMaterial color="#f59e0b" roughness={0.45} />
            </RoundedBox>
          </group>
        ))}

        {/* Clerestory Daylight Windows */}
        {[-13.5, -4.5, 4.5, 13.5].map((xWin, idx) => (
          <RoundedBox key={`cwin-${idx}`} args={[6.4, 1.35, 0.08]} radius={0.03} position={[xWin, 7.1, 0.08]}>
            <meshStandardMaterial
              color={isStudio ? '#bae6fd' : '#0284c7'}
              emissive={isStudio ? '#7dd3fc' : '#0369a1'}
              emissiveIntensity={isStudio ? 0.45 : 0.7}
              roughness={0.15}
              metalness={0.8}
            />
          </RoundedBox>
        ))}

        {/* 4 Recessed Loading Dock Bays with Royal-Blue Arch Frames */}
        {dockBays.map((xBay, idx) => (
          <group key={`dock-${idx}`} position={[xBay, 0, 0.05]}>
            {/* Blue Portal Frame */}
            <RoundedBox args={[4.4, 4.4, 0.28]} radius={0.06} position={[0, 2.2, 0]} castShadow>
              <meshStandardMaterial color="#1d4ed8" roughness={0.35} metalness={0.35} />
            </RoundedBox>
            {/* Dark Interior Bay Recess */}
            <mesh position={[0, 2.05, 0.08]}>
              <boxGeometry args={[3.7, 3.8, 0.2]} />
              <meshStandardMaterial color="#0f172a" roughness={0.85} />
            </mesh>
            {/* Roll-Up Sectional Door Top Curtain */}
            <RoundedBox args={[3.7, 0.95, 0.24]} radius={0.03} position={[0, 3.55, 0.1]}>
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.4} />
            </RoundedBox>
            {/* Stacked Steel Bundle Inside Open Bay */}
            <SteelStagingStack
              position={[0, 0.02, 0.35]}
              length={2.5}
              width={1.1}
              height={0.78}
              color="#64748b"
            />
            {/* Yellow Dock Rubber Bumpers */}
            {[-2.05, 2.05].map((xBump, bI) => (
              <RoundedBox key={`bmp-${bI}`} args={[0.2, 0.6, 0.25]} radius={0.03} position={[xBump, 0.45, 0.18]}>
                <meshStandardMaterial color="#f59e0b" roughness={0.6} />
              </RoundedBox>
            ))}
            {/* Bay Number Sign */}
            <RoundedBox args={[0.78, 0.34, 0.08]} radius={0.04} position={[-1.85, 4.7, 0.1]}>
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </RoundedBox>
          </group>
        ))}
      </group>

      {/* 7. High-Clearance Overhead Yellow Gantry Crane (Spanning the Steel Yard) */}
      <group position={[4.5, 8.2, -2.5]}>
        {/* Runway Girder Along Building */}
        <RoundedBox args={[40, 0.45, 0.45]} radius={0.04} position={[-4.5, -0.2, -10.0]} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.7} />
        </RoundedBox>
        {/* Outer Support Portal Columns (At x = -18 & x = 18, far out of truck view) */}
        {[-18, 18].map((xEnd, i) => (
          <RoundedBox key={`gcol-${i}`} args={[0.45, 9.2, 0.45]} radius={0.05} position={[xEnd - 4.5, -4.5, 6.5]} castShadow>
            <meshStandardMaterial color="#64748b" roughness={0.45} metalness={0.6} />
          </RoundedBox>
        ))}
        <RoundedBox args={[40, 0.45, 0.45]} radius={0.04} position={[-4.5, -0.2, 6.5]} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.7} />
        </RoundedBox>

        {/* Double-Girder Yellow Overhead Bridge */}
        <group position={[1.5, 0.45, -1.75]}>
          <RoundedBox args={[0.42, 0.85, 16.8]} radius={0.05} position={[-0.38, 0, 0]} castShadow>
            <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.35} />
          </RoundedBox>
          <RoundedBox args={[0.42, 0.85, 16.8]} radius={0.05} position={[0.38, 0, 0]} castShadow>
            <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.35} />
          </RoundedBox>
          {/* Blue Electric Hoist Trolley */}
          <RoundedBox args={[1.35, 0.4, 1.4]} radius={0.06} position={[0, 0.55, 1.8]} castShadow>
            <meshStandardMaterial color="#2563eb" roughness={0.35} metalness={0.6} />
          </RoundedBox>
          {/* Wire Ropes & Forged Hook Block */}
          {[-0.16, 0.16].map((xR, i) => (
            <mesh key={`cr-rope-${i}`} position={[xR, -1.4, 1.8]}>
              <cylinderGeometry args={[0.015, 0.015, 3.6, 8]} />
              <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.9} />
            </mesh>
          ))}
          <group position={[0, -3.2, 1.8]}>
            <RoundedBox args={[0.42, 0.42, 0.36]} radius={0.05} castShadow>
              <meshStandardMaterial color="#f59e0b" roughness={0.35} />
            </RoundedBox>
            <mesh position={[0, -0.34, 0]} castShadow>
              <torusGeometry args={[0.16, 0.045, 10, 20, Math.PI * 1.35]} />
              <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.85} />
            </mesh>
          </group>
        </group>
      </group>

      {/* 8. Yard Staging Steel Stacks, Forklifts & Interactive Pin Markers */}
      <group position={[0, -0.88, 0]}>
        {/* Active Yellow Forklift Staging Steel near Truck */}
        <IndustrialForklift
          position={[-9.5, 0, -5.8]}
          rotationY={Math.PI * 0.18}
          code="FL-10"
          taskLabel="Staging Steel"
          carryingSteel={true}
          showLabel={showLabels}
        />

        {/* Second Forklift near Charging / Bay 04 */}
        <IndustrialForklift
          position={[11.2, 0, -6.5]}
          rotationY={-Math.PI * 0.72}
          code="FL-11"
          taskLabel="Ready Bay 03"
          carryingSteel={false}
          showLabel={showLabels}
        />

        {/* Staging Steel Bundles along Yard */}
        <SteelStagingStack position={[1.2, 0, -7.2]} rotationY={0} length={3.8} width={1.25} height={0.76} color="#3b4d66" />
        <SteelStagingStack position={[6.0, 0, -7.2]} rotationY={0} length={3.8} width={1.25} height={0.62} color="#2563eb" />
        <SteelStagingStack position={[-13.5, 0, -5.8]} rotationY={Math.PI / 2} length={3.2} width={1.2} height={0.65} color="#475569" />

        {/* Blue 3D Map Pins over Staging Stacks */}
        <StagingLocationPin position={[1.2, 0.9, -7.2]} label="WF & Hollow Stock" showLabel={showLabels} />
        <StagingLocationPin position={[6.0, 0.75, -7.2]} label="Ready to Load" showLabel={showLabels} />

        {/* 9. Clean Perimeter Yard Fence & Architectural Trees (Foreground z = 8.8) */}
        <group position={[0, 0, 8.8]}>
          {/* Low Concrete Curb */}
          <RoundedBox args={[54, 0.22, 0.28]} radius={0.04} position={[0, 0.11, 0]} receiveShadow>
            <meshStandardMaterial color={isStudio ? '#cbd5e1' : '#334155'} roughness={0.8} />
          </RoundedBox>
          {/* Fence Posts */}
          {fencePosts.map((xP, idx) => (
            <mesh key={`fpost-${idx}`} position={[xP, 0.75, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 1.35, 8]} />
              <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
          {/* Top & Mid Horizontal Rails */}
          <mesh position={[0, 1.36, 0]}>
            <boxGeometry args={[54, 0.035, 0.035]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.76, 0]}>
            <boxGeometry args={[54, 0.025, 0.025]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.7} />
          </mesh>

          {/* Stylized Architectural Courtyard Trees Outside Fence */}
          {[-16, -6, 8, 17].map((xTree, i) => (
            <group key={`tree-${i}`} position={[xTree, 0, 1.8]}>
              <mesh position={[0, 0.65, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.13, 1.3, 10]} />
                <meshStandardMaterial color="#8d6e63" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.65, 0]} castShadow>
                <sphereGeometry args={[0.72, 18, 18]} />
                <meshStandardMaterial color={isStudio ? '#52b788' : '#2d6a4f'} roughness={0.85} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
