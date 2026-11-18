import React, { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { Camera, Maximize2, Sliders, Eye } from 'lucide-react';
import { Truck } from '../../types';

type CameraPreset = '3d' | 'top' | 'front' | 'side' | 'perspective';

interface Viewport3DContainerProps {
  activeTruck?: Truck | null;
}

// 3D Truck Bed & Loading Envelope dynamically generated from truck master parameters
const DynamicTruckScene: React.FC<{ truck: Truck }> = ({ truck }) => {
  // Convert mm to meters for Three.js rendering
  const length = truck.bed_length_mm / 1000;
  const width = truck.bed_width_mm / 1000;
  const height = truck.usable_loading_height_mm / 1000;
  const sidewallHeight = (truck.sidewall_height_mm || 400) / 1000;

  return (
    <group position={[-length / 2, 0, -width / 2]}>
      {/* Usable Bed Floor Surface */}
      <mesh position={[length / 2, 0.05, width / 2]} receiveShadow>
        <boxGeometry args={[length, 0.1, width]} />
        <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.4} />
      </mesh>

      {/* Headboard / Front Barrier */}
      <mesh position={[0.05, height / 2, width / 2]} castShadow>
        <boxGeometry args={[0.1, height, width]} />
        <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.5} />
      </mesh>

      {/* Guard Side Rails / Sidewalls */}
      <mesh position={[length / 2, sidewallHeight / 2, 0.02]} castShadow>
        <boxGeometry args={[length, sidewallHeight, 0.04]} />
        <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[length / 2, sidewallHeight / 2, width - 0.02]} castShadow>
        <boxGeometry args={[length, sidewallHeight, 0.04]} />
        <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Loading Envelope Bounding Wireframe (Active Loading Volume) */}
      <lineSegments position={[length / 2, height / 2, width / 2]}>
        <edgesGeometry args={[new THREE.BoxGeometry(length, height, width)]} />
        <lineBasicMaterial color="#38bdf8" transparent opacity={0.35} />
      </lineSegments>

      {/* Cabin Fallback Indicator */}
      <group position={[-1.6, 1.3, width / 2]}>
        <mesh castShadow>
          <boxGeometry args={[2.2, 2.6, width + 0.1]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* Windshield */}
        <mesh position={[0.5, 0.45, 0]}>
          <boxGeometry args={[1.1, 1.1, width + 0.05]} />
          <meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.8} />
        </mesh>
      </group>

      {/* Procedural Wheel Fallbacks proportional to bed length */}
      {[-0.6, length * 0.7, length * 0.85].map((xPos, idx) => (
        <group key={idx}>
          <mesh position={[xPos, -0.4, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.35, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
          <mesh position={[xPos, -0.4, width + 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.35, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Loaded Steel Bars Sample (scaled to bed length) */}
      <mesh position={[length / 2, 0.3, width / 2]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(length - 0.2, 11.8), 0.4, width * 0.9]} />
        <meshStandardMaterial color="#2563eb" roughness={0.4} metalness={0.7} />
      </mesh>

      <mesh position={[length / 2 - 0.5, 0.8, width / 2]} castShadow receiveShadow>
        <boxGeometry args={[Math.min(length * 0.75, 9.5), 0.6, width * 0.85]} />
        <meshStandardMaterial color="#3b82f6" roughness={0.4} metalness={0.6} />
      </mesh>

      {/* Active Selection / Placement Ghost Wireframe */}
      <group position={[length * 0.85, 0.8, width / 2]}>
        <mesh castShadow>
          <boxGeometry args={[Math.min(length * 0.2, 2.2), 0.6, width * 0.8]} />
          <meshStandardMaterial color="#0284c7" transparent opacity={0.85} roughness={0.3} metalness={0.5} />
        </mesh>
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(Math.min(length * 0.2, 2.22), 0.62, width * 0.82)]} />
          <lineBasicMaterial color="#38bdf8" linewidth={2} />
        </lineSegments>
      </group>
    </group>
  );
};

export const Viewport3DContainer: React.FC<Viewport3DContainerProps> = ({ activeTruck }) => {
  const [activeCamera, setActiveCamera] = useState<CameraPreset>('3d');
  const [showGrid, setShowGrid] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const controlsRef = useRef<any>(null);

  // Fallback default truck if none loaded yet
  const truck: Truck = activeTruck || {
    id: 'default-trk',
    code: 'TRK-TRONTON-12M',
    name: 'Custom Truck (Tronton 12m)',
    bed_length_mm: 12000,
    bed_width_mm: 2400,
    usable_loading_height_mm: 2600,
    max_payload_kg: 13000,
    tare_weight_kg: 8500,
    configuration: {},
    is_active: true,
  };

  const cameraPresets: { id: CameraPreset; label: string }[] = [
    { id: '3d', label: '3D' },
    { id: 'top', label: 'Top' },
    { id: 'front', label: 'Front' },
    { id: 'side', label: 'Side' },
    { id: 'perspective', label: 'Perspective' },
  ];

  const handleCameraChange = (preset: CameraPreset) => {
    setActiveCamera(preset);
    if (!controlsRef.current) return;

    if (preset === 'top') {
      controlsRef.current.object.position.set(0, 18, 0);
      controlsRef.current.target.set(0, 0, 0);
    } else if (preset === 'front') {
      controlsRef.current.object.position.set(16, 2, 0);
      controlsRef.current.target.set(0, 1, 0);
    } else if (preset === 'side') {
      controlsRef.current.object.position.set(0, 2, 14);
      controlsRef.current.target.set(0, 1, 0);
    } else {
      controlsRef.current.object.position.set(11, 8, 12);
      controlsRef.current.target.set(0, 1, 0);
    }
    controlsRef.current.update();
  };

  return (
    <main className="flex-1 relative bg-gradient-to-b from-[#0b101c] via-[#0d1527] to-[#070b14] overflow-hidden select-none">
      {/* Floating Top Camera Toolbar */}
      <div className="absolute top-3 left-4 z-10 flex items-center gap-1.5 bg-[#0f172a]/85 backdrop-blur-md p-1 rounded-lg border border-slate-800 shadow-lg">
        {cameraPresets.map((preset) => {
          const isActive = activeCamera === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handleCameraChange(preset.id)}
              className={`px-3 py-1 rounded text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-glow-blue'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Floating Top Right Viewport Tools */}
      <div className="absolute top-3 right-4 z-10 flex items-center gap-1.5 bg-[#0f172a]/85 backdrop-blur-md p-1 rounded-lg border border-slate-800 shadow-lg">
        <button
          onClick={() => alert('Screenshot captured')}
          title="Export Viewport Snapshot"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <Camera className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowGrid(!showGrid)}
          title="Toggle Grid"
          className={`p-1.5 rounded transition-colors ${
            showGrid ? 'text-cyan-400 bg-slate-800/70' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowDimensions(!showDimensions)}
          title="Toggle Dimension Labels"
          className={`p-1.5 rounded transition-colors ${
            showDimensions ? 'text-cyan-400 bg-slate-800/70' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Eye className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen();
            } else {
              document.exitFullscreen();
            }
          }}
          title="Toggle Fullscreen"
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Dynamic Dimension Overlays based on active truck */}
      {showDimensions && (
        <>
          {/* Bed Length Dimension */}
          <div className="absolute bottom-28 left-1/3 -translate-x-1/2 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md">
              {truck.bed_length_mm.toLocaleString()} mm
            </div>
          </div>
          {/* Bed Width Dimension */}
          <div className="absolute bottom-20 right-1/4 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md">
              {truck.bed_width_mm.toLocaleString()} mm
            </div>
          </div>
          {/* Bed Height Dimension */}
          <div className="absolute top-1/2 right-1/3 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md">
              {truck.usable_loading_height_mm.toLocaleString()} mm
            </div>
          </div>
        </>
      )}

      {/* Coordinate Axis Gizmo Indicator (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 bg-[#0f172a]/80 backdrop-blur-md p-2 rounded-lg border border-slate-800/80 flex flex-col items-center pointer-events-none">
        <svg viewBox="0 0 60 60" className="w-12 h-12">
          <circle cx="30" cy="30" r="3" fill="#cbd5e1" />
          <line x1="30" y1="30" x2="30" y2="8" stroke="#3b82f6" strokeWidth="2.5" />
          <text x="34" y="12" fill="#3b82f6" fontSize="10" fontWeight="bold">Z</text>
          <line x1="30" y1="30" x2="52" y2="42" stroke="#ef4444" strokeWidth="2.5" />
          <text x="53" y="44" fill="#ef4444" fontSize="10" fontWeight="bold">X</text>
          <line x1="30" y1="30" x2="8" y2="40" stroke="#10b981" strokeWidth="2.5" />
          <text x="3" y="42" fill="#10b981" fontSize="10" fontWeight="bold">Y</text>
        </svg>
        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Truck-Local (mm)</span>
      </div>

      {/* 3D WebGL Canvas */}
      <Canvas
        shadows
        camera={{ position: [11, 8, 12], fov: 42 }}
        className="w-full h-full"
      >
        <color attach="background" args={['#0a0e1a']} />
        
        <ambientLight intensity={0.7} />
        <directionalLight
          position={[15, 20, 10]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <directionalLight position={[-10, 15, -10]} intensity={0.6} />
        <pointLight position={[0, 8, 0]} intensity={0.8} color="#38bdf8" />

        {showGrid && (
          <Grid
            position={[0, -0.01, 0]}
            args={[30, 30]}
            cellSize={0.5}
            cellThickness={0.8}
            cellColor="#1e293b"
            sectionSize={2.0}
            sectionThickness={1.5}
            sectionColor="#334155"
            fadeDistance={25}
            fadeStrength={1.5}
          />
        )}

        <DynamicTruckScene truck={truck} />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.05}
          minDistance={3}
          maxDistance={35}
          maxPolarAngle={Math.PI / 2 + 0.05}
        />
      </Canvas>
    </main>
  );
};
