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

  // Wooden dunnage sleepers positions across the flatbed deck (Kayu Ganjal Balok)
  const dunnagePositions = useMemo(() => {
    const dunnages = [];
    const step = 2.0; // Every 2 meters along the bed
    for (let x = 0.8; x < length - 0.4; x += step) {
      dunnages.push(x);
    }
    return dunnages;
  }, [length]);

  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* 1. Usable Bed Floor Deck (Origin at 0, 0, 0) */}
      <mesh position={[length / 2, -0.05, width / 2]} receiveShadow>
        <boxGeometry args={[length, 0.1, width]} />
        <meshStandardMaterial
          color="#1e2638"
          roughness={0.65}
          metalness={0.4}
        />
      </mesh>

      {/* Bed Deck Side Trims with Reflective Red/White Safety Tape */}
      <group position={[length / 2, -0.05, -0.035]}>
        <mesh castShadow>
          <boxGeometry args={[length + 0.1, 0.12, 0.07]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.5} />
        </mesh>
        {/* Reflective Honeycomb Hazard Striping along the side */}
        {Array.from({ length: Math.floor(length / 0.5) }).map((_, i) => (
          <mesh key={`refl-l-${i}`} position={[-length / 2 + 0.25 + i * 0.5, 0, -0.036]}>
            <planeGeometry args={[0.22, 0.05]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ef4444' : '#f8fafc'}
              emissive={i % 2 === 0 ? '#991b1b' : '#cbd5e1'}
              emissiveIntensity={0.3}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      <group position={[length / 2, -0.05, width + 0.035]}>
        <mesh castShadow>
          <boxGeometry args={[length + 0.1, 0.12, 0.07]} />
          <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.5} />
        </mesh>
        {/* Reflective Honeycomb Hazard Striping along the right side */}
        {Array.from({ length: Math.floor(length / 0.5) }).map((_, i) => (
          <mesh key={`refl-r-${i}`} position={[-length / 2 + 0.25 + i * 0.5, 0, 0.036]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.22, 0.05]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#ef4444' : '#f8fafc'}
              emissive={i % 2 === 0 ? '#991b1b' : '#cbd5e1'}
              emissiveIntensity={0.3}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* 2. Realistic Hardwood Dunnage Sleepers (Kayu Ganjal Balok Pelindung Bak) */}
      {dunnagePositions.map((xPos, idx) => (
        <group key={`dunnage-bed-${idx}`} position={[xPos, 0.015, width / 2]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.12, 0.03, width - 0.08]} />
            <meshStandardMaterial
              color="#a16207"
              roughness={0.85}
              metalness={0.1}
            />
          </mesh>
          {/* Steel End Caps on Dunnage */}
          <mesh position={[0, 0, -(width / 2 - 0.04)]}>
            <boxGeometry args={[0.13, 0.032, 0.02]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, width / 2 - 0.04]}>
            <boxGeometry args={[0.13, 0.032, 0.02]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.8} />
          </mesh>
        </group>
      ))}

      {/* 3. Heavy-Duty Industrial Headboard / Bulkhead with Mesh Headache Rack */}
      <group position={[-0.05, height / 2, width / 2]}>
        {/* Main Solid Headboard Plate */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.08, height, width + 0.06]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Headboard Vertical Structural H-Ribs */}
        {[-0.38, 0, 0.38].map((offsetFactor, idx) => (
          <mesh key={idx} position={[-0.05, 0, width * offsetFactor]} castShadow>
            <boxGeometry args={[0.08, height, 0.09]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.8} />
          </mesh>
        ))}
        {/* Top Heavy Protective Crown with Tie-Off Eyes */}
        <mesh position={[0, height / 2 + 0.04, 0]} castShadow>
          <boxGeometry args={[0.12, 0.08, width + 0.08]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Headache Rack Cab-Guard Mesh Cutout (Perforated Area) */}
        <mesh position={[-0.045, height * 0.15, 0]}>
          <planeGeometry args={[width * 0.65, height * 0.35]} />
          <meshStandardMaterial
            color="#020617"
            roughness={0.8}
            wireframe
          />
        </mesh>
      </group>

      {/* 4. Drop Sides / Side Rails with Aluminum Planks & Locking Posts (Matching Reference) */}
      <group>
        {/* Left Drop-Side Panels (Light Silver/Aluminum Ribbed Planks) */}
        <group position={[length / 2, 0.32, -0.04]}>
          {/* Main aluminum sideboard */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[length, 0.64, 0.04]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* 3 Horizontal Planks / Recessed Grooves */}
          {[-0.18, 0, 0.18].map((yRib, idx) => (
            <mesh key={`rib-l-${idx}`} position={[0, yRib, -0.022]}>
              <boxGeometry args={[length, 0.03, 0.01]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {/* Vertical Locking Stanchion Posts */}
          {Array.from({ length: Math.ceil(length / 2.4) + 1 }).map((_, i) => (
            <mesh key={`post-l-${i}`} position={[-length / 2 + i * 2.4, 0, -0.025]} castShadow>
              <boxGeometry args={[0.07, 0.66, 0.02]} />
              <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
          {/* Top Edge Rail */}
          <mesh position={[0, 0.33, 0]}>
            <boxGeometry args={[length + 0.04, 0.03, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.85} />
          </mesh>
        </group>

        {/* Right Drop-Side Panels */}
        <group position={[length / 2, 0.32, width + 0.04]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[length, 0.64, 0.04]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* 3 Horizontal Planks / Recessed Grooves */}
          {[-0.18, 0, 0.18].map((yRib, idx) => (
            <mesh key={`rib-r-${idx}`} position={[0, yRib, 0.022]}>
              <boxGeometry args={[length, 0.03, 0.01]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {/* Vertical Locking Stanchion Posts */}
          {Array.from({ length: Math.ceil(length / 2.4) + 1 }).map((_, i) => (
            <mesh key={`post-r-${i}`} position={[-length / 2 + i * 2.4, 0, 0.025]} castShadow>
              <boxGeometry args={[0.07, 0.66, 0.02]} />
              <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
            </mesh>
          ))}
          {/* Top Edge Rail */}
          <mesh position={[0, 0.33, 0]}>
            <boxGeometry args={[length + 0.04, 0.03, 0.05]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.85} />
          </mesh>
        </group>

        {/* Rear Drop-Side Tailgate */}
        <group position={[length + 0.025, 0.32, width / 2]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.04, 0.64, width + 0.08]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
          </mesh>
          {/* 3 Horizontal Slats on Tailgate */}
          {[-0.18, 0, 0.18].map((yRib, idx) => (
            <mesh key={`rib-tg-${idx}`} position={[0.022, yRib, 0]}>
              <boxGeometry args={[0.01, 0.03, width + 0.06]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.6} />
            </mesh>
          ))}
          {/* Corner Hinges & Toggle Latches */}
          {[-width * 0.45, width * 0.45].map((zHinge, idx) => (
            <mesh key={`hinge-${idx}`} position={[0.025, -0.28, zHinge]}>
              <boxGeometry args={[0.02, 0.08, 0.06]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.8} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 5. Rear Bumper with Hazard Striping & Indonesian License Plate */}
      <group position={[length + 0.06, -0.15, width / 2]}>
        <mesh castShadow>
          <boxGeometry args={[0.1, 0.16, width + 0.08]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.7} />
        </mesh>
        {/* Tail lights (Dual LED Brake / Reverse) */}
        <mesh position={[0.06, 0.02, -width * 0.4]}>
          <boxGeometry args={[0.02, 0.08, 0.22]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0.06, 0.02, width * 0.4]}>
          <boxGeometry args={[0.02, 0.08, 0.22]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
        </mesh>
        {/* Rear License Plate */}
        <mesh position={[0.06, -0.02, 0]}>
          <boxGeometry args={[0.02, 0.08, 0.26]} />
          <meshStandardMaterial color="#020617" roughness={0.5} />
        </mesh>
      </group>

      {/* 6. Usable Loading Envelope Wireframe Box */}
      {showEnvelope && (
        <group position={[length / 2, height / 2, width / 2]}>
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(length, height, width)]} />
            <lineBasicMaterial color="#38bdf8" transparent opacity={0.3} linewidth={1.5} />
          </lineSegments>
        </group>
      )}

      {/* 7. Realistic Commercial Heavy Truck Cabin (Indonesian Fuso/Hino Style) */}
      <group position={[-1.75, 1.35, width / 2]}>
        {/* Main Cabin Body (Crisp Commercial White with Metallic Clearcoat) */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.4, 2.7, width + 0.12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.3} />
        </mesh>

        {/* Aerodynamic Cabin Roof Deflector / Wind Spoiler */}
        <group position={[0.1, 1.55, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.1, 0.45, width + 0.08]} />
            <meshStandardMaterial color="#0284c7" roughness={0.3} metalness={0.4} />
          </mesh>
          {/* Dual Chrome Air Horn Trumpets on Roof */}
          {[-0.35, 0.35].map((zHorn, idx) => (
            <mesh key={`horn-${idx}`} position={[-0.8, 0.3, zHorn]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.03, 0.5, 12]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.1} metalness={0.95} />
            </mesh>
          ))}
        </group>

        {/* Front Panoramic Windshield with Dark Glass */}
        <mesh position={[-0.85, 0.55, 0]} rotation={[0, 0, 0.08]}>
          <boxGeometry args={[0.82, 1.15, width + 0.04]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} transparent opacity={0.95} />
        </mesh>

        {/* Windshield Wiper Arms */}
        {[-0.4, 0.4].map((zWiper, idx) => (
          <mesh key={`wiper-${idx}`} position={[-1.24, 0.12, zWiper]} rotation={[0, 0, 0.1]}>
            <boxGeometry args={[0.02, 0.45, 0.02]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
        ))}

        {/* Sun Visor Shade above windshield */}
        <mesh position={[-1.26, 1.18, 0]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[0.22, 0.06, width + 0.16]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} />
        </mesh>

        {/* Front Chrome Radiator Grille */}
        <mesh position={[-1.21, -0.4, 0]}>
          <boxGeometry args={[0.04, 0.75, width * 0.75]} />
          <meshStandardMaterial color="#020617" roughness={0.8} />
        </mesh>
        {/* Grille Horizontal Chrome Bars */}
        {[-0.2, 0, 0.2].map((yBar, idx) => (
          <mesh key={`bar-${idx}`} position={[-1.23, -0.4 + yBar, 0]}>
            <boxGeometry args={[0.03, 0.04, width * 0.72]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.15} metalness={0.95} />
          </mesh>
        ))}

        {/* Headlight Assemblies (Dual Projectors with Chrome Reflectors) */}
        <group position={[-1.21, -0.4, -width * 0.42]}>
          <mesh castShadow>
            <boxGeometry args={[0.03, 0.22, 0.24]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.8} />
          </mesh>
          {/* Amber Turn Signal Indicator */}
          <mesh position={[0, 0.08, -0.09]}>
            <boxGeometry args={[0.032, 0.06, 0.06]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
          </mesh>
        </group>

        <group position={[-1.21, -0.4, width * 0.42]}>
          <mesh castShadow>
            <boxGeometry args={[0.03, 0.22, 0.24]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={0.8} />
          </mesh>
          {/* Amber Turn Signal Indicator */}
          <mesh position={[0, 0.08, 0.09]}>
            <boxGeometry args={[0.032, 0.06, 0.06]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
          </mesh>
        </group>

        {/* Heavy Front Bumper with Fog Lights & License Plate */}
        <group position={[-1.23, -0.92, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.38, width + 0.18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
          </mesh>
          {/* Front Indonesian License Plate (B 9821 IMJ) */}
          <mesh position={[-0.1, 0, 0]}>
            <boxGeometry args={[0.02, 0.1, 0.35]} />
            <meshStandardMaterial color="#020617" roughness={0.5} />
          </mesh>
        </group>

        {/* Side Windows & Door Seams */}
        <mesh position={[0.2, 0.55, -(width / 2 + 0.07)]}>
          <boxGeometry args={[1.0, 0.9, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
        </mesh>
        <mesh position={[0.2, 0.55, (width / 2 + 0.07)]}>
          <boxGeometry args={[1.0, 0.9, 0.02]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.9} />
        </mesh>

        {/* Large Commercial Side Mirrors with Mounting Brackets */}
        <group position={[-0.75, 0.55, -(width / 2 + 0.25)]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.42, 0.16]} />
            <meshStandardMaterial color="#020617" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Chrome mirror glass */}
          <mesh position={[0.042, 0, 0]}>
            <planeGeometry args={[0.14, 0.38]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.05} metalness={0.98} />
          </mesh>
        </group>

        <group position={[-0.75, 0.55, (width / 2 + 0.25)]}>
          <mesh castShadow>
            <boxGeometry args={[0.08, 0.42, 0.16]} />
            <meshStandardMaterial color="#020617" roughness={0.3} metalness={0.7} />
          </mesh>
          {/* Chrome mirror glass */}
          <mesh position={[0.042, 0, 0]}>
            <planeGeometry args={[0.14, 0.38]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.05} metalness={0.98} />
          </mesh>
        </group>

        {/* Vertical Stainless Exhaust Stack rising behind cabin */}
        <group position={[1.15, 0.8, -(width * 0.38)]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.08, 0.08, 2.2, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.15} metalness={0.95} />
          </mesh>
          {/* Perforated heat shield */}
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 1.2, 16]} />
            <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.8} wireframe />
          </mesh>
        </group>
      </group>

      {/* 8. Chassis Equipment: Aluminum Fuel Tank & Battery Box */}
      {/* Aluminum Cylindrical Fuel Tank on Driver Side */}
      <group position={[length * 0.28, -0.32, -width * 0.52]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 1.8, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Steel mounting straps */}
        {[-0.6, 0.6].map((xOffset, idx) => (
          <mesh key={`strap-${idx}`} position={[xOffset, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.285, 0.285, 0.05, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Air Brake Tanks & Battery Box on Passenger Side */}
      <group position={[length * 0.28, -0.32, width * 0.52]}>
        <mesh castShadow>
          <boxGeometry args={[1.2, 0.4, 0.45]} />
          <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.5} />
        </mesh>
      </group>

      {/* 9. Heavy-Duty 10-Stud Wheels & Rubber Mudflaps */}
      {wheelPositions.map((xPos, idx) => {
        const isRear = xPos > 0;
        return (
          <group key={`axle-${idx}`}>
            {/* Left Wheel (Dual tires for rear axles) */}
            <group position={[xPos, -0.48, -0.1]}>
              {/* Rubber Tire with Tread */}
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.49, 0.49, isRear ? 0.48 : 0.28, 32]} />
                <meshStandardMaterial color="#111827" roughness={0.9} />
              </mesh>
              {/* Steel/Chrome Rim with 10-Stud Hub */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -(isRear ? 0.22 : 0.12)]}>
                <cylinderGeometry args={[0.26, 0.26, 0.06, 20]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.85} />
              </mesh>
              {/* Axle Hub Center Cap */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -(isRear ? 0.26 : 0.16)]}>
                <cylinderGeometry args={[0.1, 0.1, 0.04, 16]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.9} />
              </mesh>
            </group>

            {/* Right Wheel (Dual tires for rear axles) */}
            <group position={[xPos, -0.48, width + 0.1]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.49, 0.49, isRear ? 0.48 : 0.28, 32]} />
                <meshStandardMaterial color="#111827" roughness={0.9} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, isRear ? 0.22 : 0.12]}>
                <cylinderGeometry args={[0.26, 0.26, 0.06, 20]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.85} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, isRear ? 0.26 : 0.16]}>
                <cylinderGeometry args={[0.1, 0.1, 0.04, 16]} />
                <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.9} />
              </mesh>
            </group>

            {/* Connecting Heavy Axle Spindle */}
            <mesh position={[xPos, -0.48, width / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, width + 0.22, 16]} />
              <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.7} />
            </mesh>

            {/* Rear Axle Rubber Mudguards & Mudflaps (IMJ STEEL) */}
            {isRear && (
              <>
                <mesh position={[xPos + 0.48, -0.45, -0.1]}>
                  <boxGeometry args={[0.04, 0.45, 0.52]} />
                  <meshStandardMaterial color="#020617" roughness={0.9} />
                </mesh>
                <mesh position={[xPos + 0.48, -0.45, width + 0.1]}>
                  <boxGeometry args={[0.04, 0.45, 0.52]} />
                  <meshStandardMaterial color="#020617" roughness={0.9} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* 10. Heavy Longitudinal Chassis I-Beam Rails */}
      <mesh position={[length * 0.4, -0.26, width * 0.28]} castShadow>
        <boxGeometry args={[length * 1.35, 0.26, 0.12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.75} />
      </mesh>
      <mesh position={[length * 0.4, -0.26, width * 0.72]} castShadow>
        <boxGeometry args={[length * 1.35, 0.26, 0.12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.75} />
      </mesh>

      {/* 11. Underrun Protection Side Guards with Red/White Reflectors (Matching Reference) */}
      <group>
        {/* Left Underrun Guard */}
        <group position={[length * 0.42, -0.32, -0.06]}>
          <mesh castShadow>
            <boxGeometry args={[length * 0.65, 0.08, 0.04]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.12, 0]} castShadow>
            <boxGeometry args={[length * 0.65, 0.08, 0.04]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={`refl-under-l-${i}`} position={[-length * 0.28 + i * 0.85, 0, -0.022]}>
              <planeGeometry args={[0.38, 0.06]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ef4444' : '#ffffff'}
                emissive={i % 2 === 0 ? '#b91c1c' : '#cbd5e1'}
                emissiveIntensity={0.3}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>

        {/* Right Underrun Guard */}
        <group position={[length * 0.42, -0.32, width + 0.06]}>
          <mesh castShadow>
            <boxGeometry args={[length * 0.65, 0.08, 0.04]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.12, 0]} castShadow>
            <boxGeometry args={[length * 0.65, 0.08, 0.04]} />
            <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.7} />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => (
            <mesh key={`refl-under-r-${i}`} position={[-length * 0.28 + i * 0.85, 0, 0.022]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.38, 0.06]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ef4444' : '#ffffff'}
                emissive={i % 2 === 0 ? '#b91c1c' : '#cbd5e1'}
                emissiveIntensity={0.3}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};
