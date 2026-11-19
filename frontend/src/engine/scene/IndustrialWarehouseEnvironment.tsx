import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Environment } from '@react-three/drei';

interface IndustrialWarehouseEnvironmentProps {
  enabled?: boolean;
}

export const IndustrialWarehouseEnvironment: React.FC<IndustrialWarehouseEnvironmentProps> = ({
  enabled = true,
}) => {
  if (!enabled) return null;

  // Structural factory columns (Open clear span in foreground so truck bed view is completely unobstructed)
  const columnPositions = useMemo(() => {
    const cols: [number, number, number][] = [];
    // Back wall structural portal columns
    for (const x of [-18, -12, -6, 0, 6, 12, 18]) {
      cols.push([x, 0, -10.5]);
    }
    // Front perimeter structural columns (placed at ends to maintain an open loading bay bay)
    for (const x of [-18, 18]) {
      cols.push([x, 0, 10.5]);
    }
    return cols;
  }, []);

  // High-bay pendant lights
  const lightPositions = useMemo(() => {
    return [
      [-10, 8.5, 0],
      [0, 8.5, 0],
      [10, 8.5, 0],
    ] as [number, number, number][];
  }, []);

  return (
    <group>
      {/* 1. Drei HDRI Environment Map for Metallic Reflections & Ambient Lighting */}
      <Environment preset="warehouse" environmentIntensity={0.8} />

      {/* 2. Soft Realistic Factory Lighting */}
      <ambientLight intensity={0.55} color="#e2e8f0" />
      
      {/* Main High-Bay Directional Light (Sunlight from clerestory skylights) */}
      <directionalLight
        position={[14, 18, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0001}
        color="#fffbeb"
      />
      <directionalLight position={[-14, 14, -10]} intensity={0.4} color="#93c5fd" />

      {/* High-Bay Overhead Pendant Spotlights */}
      {lightPositions.map((pos, idx) => (
        <group key={`light-${idx}`} position={pos}>
          {/* Light Fixture (Industrial UFO High-Bay LED Lamp) */}
          <mesh castShadow>
            <cylinderGeometry args={[0.55, 0.7, 0.25, 24]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.7} />
          </mesh>
          {/* Glowing Emissive LED Lens */}
          <mesh position={[0, -0.13, 0]}>
            <circleGeometry args={[0.5, 24]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fef08a"
              emissiveIntensity={2.5}
              roughness={0.1}
            />
          </mesh>
          {/* Downward light emission */}
          <pointLight
            position={[0, -0.4, 0]}
            intensity={1.8}
            distance={16}
            decay={2}
            color="#fffbeb"
          />
        </group>
      ))}

      {/* 3. Industrial Polished Concrete Floor */}
      <mesh position={[0, -0.49, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[65, 45]} />
        <meshStandardMaterial
          color="#1e2533"
          roughness={0.35}
          metalness={0.25}
        />
      </mesh>

      {/* Concrete Expansion Seam Grid Lines (Realistic Slabs) */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh
          key={`seam-x-${i}`}
          position={[-24 + i * 6, -0.485, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.04, 45]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh
          key={`seam-z-${i}`}
          position={[0, -0.485, -18 + i * 6]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[65, 0.04]} />
          <meshBasicMaterial color="#0f172a" />
        </mesh>
      ))}

      {/* 4. Truck Loading Bay Floor Safety Markings (PT INDO MULTI JAYA STEEL - BAY 01) */}
      <group position={[0, -0.48, 0]}>
        {/* Main Bay Perimeter Yellow Safety Line (16m x 4.2m) */}
        {/* Front Line */}
        <mesh position={[-8.0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 4.4]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        {/* Rear Line */}
        <mesh position={[8.0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 4.4]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        {/* Left Side Line */}
        <mesh position={[0, 0, -2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16.0, 0.18]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>
        {/* Right Side Line */}
        <mesh position={[0, 0, 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[16.0, 0.18]} />
          <meshBasicMaterial color="#eab308" />
        </mesh>

        {/* Diagonal Hazard Chevron Corners */}
        {[-7.5, 7.5].map((xPos, idx) =>
          [-1.9, 1.9].map((zPos, jdx) => (
            <mesh
              key={`chevron-${idx}-${jdx}`}
              position={[xPos, 0, zPos]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.8, 0.35]} />
              <meshBasicMaterial color="#ca8a04" />
            </mesh>
          ))
        )}

        {/* Wheel Stop Barrier (Heavy Rubber/Concrete Curb at rear) */}
        <mesh position={[7.6, 0.08, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.25, 0.16, 3.2]} />
          <meshStandardMaterial color="#eab308" roughness={0.7} />
        </mesh>
        {/* Black warning stripes on wheel stop */}
        {[-1.0, -0.4, 0.2, 0.8].map((zOffset, idx) => (
          <mesh key={`stripe-${idx}`} position={[7.6, 0.085, zOffset]}>
            <boxGeometry args={[0.26, 0.17, 0.25]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} />
          </mesh>
        ))}

        {/* Pedestrian Safety Walkway along the bay */}
        <group position={[0, 0, -3.2]}>
          {Array.from({ length: 14 }).map((_, i) => (
            <mesh
              key={`zebra-${i}`}
              position={[-6.5 + i * 1.0, 0, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.45, 0.9]} />
              <meshBasicMaterial color="#22c55e" />
            </mesh>
          ))}
        </group>
      </group>

      {/* 5. Structural Steel Columns (Heavy Blue/Grey Portal Frame) */}
      {columnPositions.map(([x, y, z], idx) => {
        return (
          <group key={`col-${idx}`} position={[x, y, z]}>
            {/* Concrete Pedestal / Footing */}
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.9, 0.4, 0.9]} />
              <meshStandardMaterial color="#475569" roughness={0.8} />
            </mesh>
            {/* Safety Yellow Warning Base */}
            <mesh position={[0, 0.9, 0]} castShadow>
              <boxGeometry args={[0.7, 1.0, 0.7]} />
              <meshStandardMaterial color="#eab308" roughness={0.5} />
            </mesh>
            {/* Main Steel H-Column extending to ceiling (10m high) */}
            <mesh position={[0, 5.5, 0]} castShadow>
              <boxGeometry args={[0.55, 9.0, 0.55]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.4} metalness={0.7} />
            </mesh>
            {/* Gusset Plate Stiffeners */}
            <mesh position={[0, 1.45, 0]}>
              <boxGeometry args={[0.7, 0.1, 0.7]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* 6. Heavy Industrial Overhead Traveling Crane (Gantry Crane) */}
      <group position={[0, 8.8, 0]}>
        {/* Longitudinal Runway Beams (Crane tracks running on top of side columns) */}
        <mesh position={[0, 0, -10.5]} castShadow>
          <boxGeometry args={[38, 0.6, 0.5]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, 10.5]} castShadow>
          <boxGeometry args={[38, 0.6, 0.5]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.8} />
        </mesh>

        {/* Steel Rails on top of runway beams */}
        <mesh position={[0, 0.35, -10.5]}>
          <boxGeometry args={[38, 0.1, 0.12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.35, 10.5]}>
          <boxGeometry args={[38, 0.1, 0.12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.9} />
        </mesh>

        {/* Main Overhead Double-Girder Crane Bridge (Industrial Safety Yellow) */}
        <group position={[3.0, 0.65, 0]}>
          {/* Front Girder */}
          <mesh position={[-0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 1.1, 21.6]} />
            <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.4} />
          </mesh>
          {/* Rear Girder */}
          <mesh position={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 1.1, 21.6]} />
            <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.4} />
          </mesh>

          {/* End Carriages / Wheel Trucks */}
          <mesh position={[0, -0.25, -10.5]} castShadow>
            <boxGeometry args={[2.2, 0.45, 0.6]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.25, 10.5]} castShadow>
            <boxGeometry args={[2.2, 0.45, 0.6]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.7} />
          </mesh>

          {/* Electric Hoist Trolley Unit mounted on top of girders */}
          <group position={[0, 0.7, 0.5]}>
            {/* Trolley Frame */}
            <mesh castShadow>
              <boxGeometry args={[1.5, 0.45, 1.6]} />
              <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.7} />
            </mesh>
            {/* Hoist Motor & Drum (Blue cylinder) */}
            <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 1.2, 20]} />
              <meshStandardMaterial color="#1e40af" roughness={0.3} metalness={0.8} />
            </mesh>

            {/* Wire Ropes hanging down toward truck bed */}
            {[-0.2, 0.2].map((xOffset, idx) => (
              <mesh key={`rope-${idx}`} position={[xOffset, -2.6, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 4.8, 8]} />
                <meshStandardMaterial color="#64748b" roughness={0.2} metalness={0.9} />
              </mesh>
            ))}

            {/* Heavy Forged Crane Hook Block hovering above truck */}
            <group position={[0, -5.0, 0]}>
              {/* Hook Sheave Block */}
              <mesh castShadow>
                <boxGeometry args={[0.5, 0.5, 0.45]} />
                <meshStandardMaterial color="#eab308" roughness={0.4} />
              </mesh>
              {/* Heavy Forged Steel Hook */}
              <mesh position={[0, -0.45, 0]} castShadow>
                <torusGeometry args={[0.22, 0.06, 12, 24, Math.PI * 1.3]} />
                <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.85} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* 7. Structural Warehouse Ceiling Trusses */}
      {[-12, -4, 4, 12].map((xPos, idx) => (
        <group key={`truss-${idx}`} position={[xPos, 9.8, 0]}>
          {/* Main Top Chord */}
          <mesh castShadow>
            <boxGeometry args={[0.2, 0.2, 22]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
          </mesh>
          {/* Diagonal Web Members */}
          {[-8, -5, -2, 2, 5, 8].map((zOffset, jdx) => (
            <mesh key={`web-${jdx}`} position={[0, 0.4, zOffset]} rotation={[0, 0, Math.PI / 6]}>
              <boxGeometry args={[0.12, 1.0, 0.12]} />
              <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 8. Industrial Warehouse Cladding Walls (Corrugated Metal Panels in Distance) */}
      <group>
        {/* Back Wall (Behind Cabin at X = -20) */}
        <mesh position={[-20, 5.0, 0]} receiveShadow>
          <boxGeometry args={[0.4, 11, 26]} />
          <meshStandardMaterial color="#131b2e" roughness={0.8} metalness={0.3} />
        </mesh>
        {/* Wall Ribs (Corrugated texture appearance) */}
        {Array.from({ length: 13 }).map((_, i) => (
          <mesh key={`rib-b-${i}`} position={[-19.78, 5.0, -12 + i * 2]}>
            <boxGeometry args={[0.08, 11, 0.12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
        ))}

        {/* High-Bay Clerestory Windows on Back Wall */}
        {[-8, -4, 0, 4, 8].map((zPos, idx) => (
          <mesh key={`window-${idx}`} position={[-19.75, 8.2, zPos]}>
            <boxGeometry args={[0.04, 2.0, 2.8]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#0284c7"
              emissiveIntensity={0.6}
              roughness={0.1}
              metalness={0.9}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}

        {/* Left Side Wall at Z = -12.5 */}
        <mesh position={[0, 5.0, -12.5]} receiveShadow>
          <boxGeometry args={[38, 11, 0.4]} />
          <meshStandardMaterial color="#131b2e" roughness={0.8} metalness={0.3} />
        </mesh>
      </group>

      {/* 9. Warehouse Props (Cantilever Steel Racks with Stored Raw Steel Billets in Background) */}
      <group position={[0, 0, -9.8]}>
        {/* Cantilever Rack Uprights (Safety Orange) */}
        {[-8, -2, 4, 10].map((xPos, idx) => (
          <group key={`rack-${idx}`} position={[xPos, 0, 0]}>
            <mesh position={[0, 2.5, 0]} castShadow>
              <boxGeometry args={[0.3, 5.0, 0.3]} />
              <meshStandardMaterial color="#f97316" roughness={0.4} metalness={0.6} />
            </mesh>
            {/* Cantilever Arms holding steel */}
            {[1.2, 2.4, 3.6].map((yArm, jdx) => (
              <mesh key={`arm-${jdx}`} position={[0, yArm, 0.5]} rotation={[0.08, 0, 0]} castShadow>
                <boxGeometry args={[0.18, 0.18, 1.2]} />
                <meshStandardMaterial color="#ea580c" roughness={0.4} metalness={0.7} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Stored Steel Billets / Wide Flange on Racks (Background Props) */}
        {[-6, 0, 6].map((xPos, idx) => (
          <group key={`stored-steel-${idx}`} position={[xPos, 0, 0.45]}>
            <mesh position={[0, 1.35, 0]} castShadow>
              <boxGeometry args={[5.2, 0.22, 0.8]} />
              <meshStandardMaterial color="#1e3a8a" roughness={0.3} metalness={0.85} />
            </mesh>
            <mesh position={[0, 2.55, 0]} castShadow>
              <boxGeometry args={[5.2, 0.18, 0.7]} />
              <meshStandardMaterial color="#2563eb" roughness={0.3} metalness={0.85} />
            </mesh>
          </group>
        ))}

        {/* Heavy Steel Coils on Wooden Saddles along the wall */}
        <group position={[-14, 0.55, 0.6]}>
          {/* Wooden Saddle */}
          <mesh position={[0, -0.4, 0]}>
            <boxGeometry args={[1.6, 0.2, 1.4]} />
            <meshStandardMaterial color="#854d0e" roughness={0.8} />
          </mesh>
          {/* Steel Sheet Coil (Toroid / Hollow Cylinder) */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.55, 0.55, 1.2, 24]} />
            <meshStandardMaterial color="#64748b" roughness={0.2} metalness={0.9} />
          </mesh>
        </group>
      </group>

      {/* 10. Stack of Wooden Dunnage Blocks (Kayu Ganjal Balok) near the bay */}
      <group position={[-9.5, -0.25, 2.8]}>
        {Array.from({ length: 4 }).map((_, layer) => (
          <group key={`dunnage-${layer}`} position={[0, layer * 0.12, 0]}>
            <mesh position={[-0.3, 0, 0]} castShadow>
              <boxGeometry args={[0.18, 0.1, 1.2]} />
              <meshStandardMaterial color="#a16207" roughness={0.9} />
            </mesh>
            <mesh position={[0.3, 0, 0]} castShadow>
              <boxGeometry args={[0.18, 0.1, 1.2]} />
              <meshStandardMaterial color="#a16207" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
