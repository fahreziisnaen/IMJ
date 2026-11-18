import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Truck } from '../../types';

interface ProceduralTruckModelProps {
  truck: Truck;
  showEnvelope?: boolean;
}

export const ProceduralTruckModel: React.FC<ProceduralTruckModelProps> = ({
  truck,
  showEnvelope = true,
}) => {
  const length = truck.bed_length_mm / 1000;
  const width = truck.bed_width_mm / 1000;
  const height = truck.usable_loading_height_mm / 1000;
  const sidewallHeight = (truck.sidewall_height_mm || 400) / 1000;
  const wheelbase = (truck.wheelbase_mm || 5400) / 1000;

  // Precompute wheel positions based on truck length and wheelbase
  const wheelPositions = useMemo(() => {
    const isLongTruck = length > 8.0;
    if (isLongTruck) {
      // 3-axle / Tronton configuration (1 steer front, 2 drive rear)
      return [
        -1.0,               // Front steer axle
        length * 0.68,      // First rear drive axle
        length * 0.82,      // Second rear drive axle
        length * 0.96,      // Third rear tag axle
      ];
    } else {
      // 2-axle / CDD configuration
      return [
        -0.8,               // Front axle
        length * 0.75,      // Rear axle
      ];
    }
  }, [length]);

  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* 1. Usable Bed Floor Deck (Origin at 0, 0, 0) */}
      <mesh position={[length / 2, -0.05, width / 2]} receiveShadow>
        <boxGeometry args={[length, 0.1, width]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.7}
          metalness={0.5}
        />
      </mesh>

      {/* Bed Deck Side Trims (Dark steel perimeter) */}
      <mesh position={[length / 2, -0.05, -0.03]} castShadow>
        <boxGeometry args={[length + 0.1, 0.12, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.3} />
      </mesh>
      <mesh position={[length / 2, -0.05, width + 0.03]} castShadow>
        <boxGeometry args={[length + 0.1, 0.12, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.3} />
      </mesh>

      {/* 2. Heavy-Duty Headboard / Front Wall (Prevents forward cargo shift) */}
      <group position={[-0.05, height / 2, width / 2]}>
        {/* Main headboard plate */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.08, height, width + 0.06]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
        </mesh>
        {/* Headboard vertical structural ribs */}
        {[-0.35, 0, 0.35].map((offsetFactor, idx) => (
          <mesh key={idx} position={[-0.045, 0, (width * offsetFactor)]} castShadow>
            <boxGeometry args={[0.06, height, 0.08]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
          </mesh>
        ))}
        {/* Top protective crown */}
        <mesh position={[0, height / 2 + 0.04, 0]} castShadow>
          <boxGeometry args={[0.1, 0.08, width + 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.6} />
        </mesh>
      </group>

      {/* 3. Guard Side Rails / Drop Sides */}
      {sidewallHeight > 0 && (
        <>
          {/* Left drop side */}
          <group position={[length / 2, sidewallHeight / 2, -0.03]}>
            <mesh castShadow>
              <boxGeometry args={[length, sidewallHeight, 0.04]} />
              <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.6} />
            </mesh>
            {/* Top rail */}
            <mesh position={[0, sidewallHeight / 2 + 0.02, 0]}>
              <boxGeometry args={[length, 0.04, 0.05]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
            </mesh>
          </group>

          {/* Right drop side */}
          <group position={[length / 2, sidewallHeight / 2, width + 0.03]}>
            <mesh castShadow>
              <boxGeometry args={[length, sidewallHeight, 0.04]} />
              <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.6} />
            </mesh>
            {/* Top rail */}
            <mesh position={[0, sidewallHeight / 2 + 0.02, 0]}>
              <boxGeometry args={[length, 0.04, 0.05]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.8} />
            </mesh>
          </group>
        </>
      )}

      {/* 4. Rear Bumper with Hazard Striping */}
      <group position={[length + 0.06, -0.15, width / 2]}>
        <mesh castShadow>
          <boxGeometry args={[0.1, 0.15, width + 0.08]} />
          <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
        </mesh>
        {/* Tail lights */}
        <mesh position={[0.06, 0, -width * 0.4]}>
          <boxGeometry args={[0.02, 0.08, 0.2]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.06, 0, width * 0.4]}>
          <boxGeometry args={[0.02, 0.08, 0.2]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.5} />
        </mesh>
      </group>

      {/* 5. Usable Loading Envelope Wireframe Box */}
      {showEnvelope && (
        <group position={[length / 2, height / 2, width / 2]}>
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(length, height, width)]} />
            <lineBasicMaterial color="#38bdf8" transparent opacity={0.4} linewidth={1.5} />
          </lineSegments>
        </group>
      )}

      {/* 6. Realistic Procedural Truck Cabin (Front) */}
      <group position={[-1.75, 1.35, width / 2]}>
        {/* Main Cabin Shell */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.4, 2.7, width + 0.1]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
        </mesh>

        {/* Front Windshield */}
        <mesh position={[-0.8, 0.55, 0]}>
          <boxGeometry args={[0.85, 1.1, width + 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Front Grille & Radiator */}
        <mesh position={[-1.21, -0.4, 0]}>
          <boxGeometry args={[0.04, 0.8, width * 0.75]} />
          <meshStandardMaterial color="#020617" roughness={0.8} />
        </mesh>

        {/* Headlights */}
        <mesh position={[-1.21, -0.4, -width * 0.42]}>
          <boxGeometry args={[0.03, 0.2, 0.22]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[-1.21, -0.4, width * 0.42]}>
          <boxGeometry args={[0.03, 0.2, 0.22]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.6} />
        </mesh>

        {/* Side Windows */}
        <mesh position={[0.2, 0.55, -(width / 2 + 0.06)]}>
          <boxGeometry args={[1.0, 0.9, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
        </mesh>
        <mesh position={[0.2, 0.55, (width / 2 + 0.06)]}>
          <boxGeometry args={[1.0, 0.9, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Side Mirrors */}
        <mesh position={[-0.7, 0.6, -(width / 2 + 0.22)]}>
          <boxGeometry args={[0.08, 0.35, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
        <mesh position={[-0.7, 0.6, (width / 2 + 0.22)]}>
          <boxGeometry args={[0.08, 0.35, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </mesh>
      </group>

      {/* 7. Wheel Assemblies & Axles */}
      {wheelPositions.map((xPos, idx) => {
        const isRear = xPos > 0;
        return (
          <group key={idx}>
            {/* Left Wheel (Dual tires for rear axles) */}
            <group position={[xPos, -0.48, -0.1]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.48, 0.48, isRear ? 0.45 : 0.28, 28]} />
                <meshStandardMaterial color="#090d16" roughness={0.9} />
              </mesh>
              {/* Rim Hub */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.15]}>
                <cylinderGeometry args={[0.25, 0.25, 0.05, 18]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.8} />
              </mesh>
            </group>

            {/* Right Wheel (Dual tires for rear axles) */}
            <group position={[xPos, -0.48, width + 0.1]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.48, 0.48, isRear ? 0.45 : 0.28, 28]} />
                <meshStandardMaterial color="#090d16" roughness={0.9} />
              </mesh>
              {/* Rim Hub */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.15]}>
                <cylinderGeometry args={[0.25, 0.25, 0.05, 18]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.8} />
              </mesh>
            </group>

            {/* Connecting Axle Bar */}
            <mesh position={[xPos, -0.48, width / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, width + 0.2, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* Chassis Main Rails (Longitudinal I-beams under bed) */}
      <mesh position={[length * 0.4, -0.25, width * 0.3]} castShadow>
        <boxGeometry args={[length * 1.3, 0.25, 0.12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.6} />
      </mesh>
      <mesh position={[length * 0.4, -0.25, width * 0.7]} castShadow>
        <boxGeometry args={[length * 1.3, 0.25, 0.12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.6} />
      </mesh>
    </group>
  );
};

