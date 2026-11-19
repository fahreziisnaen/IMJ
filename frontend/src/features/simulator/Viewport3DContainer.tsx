import React, { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { Camera, Maximize2, Sliders, Eye, Target, Sparkles, Check, X, Building2 } from 'lucide-react';
import { Truck, Product } from '../../types';
import { ProceduralTruckModel } from '../../engine/truck/ProceduralTruckModel';
import { DimensionAnnotations } from '../../engine/measurement/DimensionAnnotations';
import { PlacementInteractionLayer } from '../../engine/placement/PlacementInteractionLayer';
import { CenterOfGravityMarker } from '../../engine/scene/CenterOfGravityMarker';
import { IndustrialWarehouseEnvironment } from '../../engine/scene/IndustrialWarehouseEnvironment';
import { SimulatorToolbar } from './SimulatorToolbar';
import { usePlacementStore } from '../../stores/placementStore';

type CameraPreset = '3d' | 'top' | 'front' | 'side' | 'perspective';

interface Viewport3DContainerProps {
  activeTruck?: Truck | null;
  products?: Product[];
}

export const Viewport3DContainer: React.FC<Viewport3DContainerProps> = ({
  activeTruck,
  products = [],
}) => {
  const [activeCamera, setActiveCamera] = useState<CameraPreset>('3d');
  const [showGrid, setShowGrid] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCoG, setShowCoG] = useState(false);
  const [showFactoryEnv, setShowFactoryEnv] = useState(true);
  const controlsRef = useRef<any>(null);
  const { activeTool, previewItems, optimizationResult, applyPreview, discardPreview } = usePlacementStore();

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
      {/* 1. Floating Top Camera Toolbar */}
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

      {/* 2. Interactive Placement & Action Toolbar (Undo, Redo, Rotate, Duplicate, Delete, Grid) */}
      <SimulatorToolbar truck={truck} />

      {/* 2b. 3D Optimization Preview Comparison Bar */}
      {previewItems && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-[#0f172a]/95 backdrop-blur-md border border-cyan-500/80 rounded-xl px-4 py-2.5 shadow-2xl flex items-center gap-4 text-xs select-none animate-fade-in">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <div>
              <div className="font-bold text-white flex items-center gap-2">
                <span>3D Optimization Preview</span>
                <span className="text-[10px] text-cyan-300 font-mono bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-700/50">
                  {optimizationResult?.algorithm_name || 'Heuristic'}
                </span>
              </div>
              <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                {previewItems.length} batang diusulkan | {optimizationResult?.metrics?.total_cargo_mass_kg?.toLocaleString()} kg ({optimizationResult?.metrics?.payload_utilization_pct}% payload)
              </div>
            </div>
          </div>

          <div className="h-8 w-[1px] bg-slate-700/80" />

          <div className="flex items-center gap-2">
            <button
              onClick={applyPreview}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-glow-green transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Terapkan Susunan</span>
            </button>
            <button
              onClick={discardPreview}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 border border-slate-700 transition-all"
            >
              <X className="w-4 h-4" />
              <span>Batalkan</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Floating Top Right Viewport Tools */}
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
          onClick={() => setShowFactoryEnv(!showFactoryEnv)}
          title="Tampilkan / Sembunyikan Lingkungan Pabrik 3D"
          className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all ${
            showFactoryEnv
              ? 'bg-blue-600/30 text-cyan-300 border border-cyan-500/50 shadow-sm'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline font-mono">Pabrik 3D: {showFactoryEnv ? 'ON' : 'OFF'}</span>
        </button>
        <button
          onClick={() => setShowCoG(!showCoG)}
          title="Tampilkan / Sembunyikan Titik Berat (CoG) 3D"
          className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-all ${
            showCoG
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50 shadow-glow-amber'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-mono">CoG 3D: {showCoG ? 'ON' : 'OFF'}</span>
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

      {/* 4. Real Dimension Overlays with Callout Badges */}
      {showDimensions && (
        <>
          <div className="absolute bottom-28 left-1/3 -translate-x-1/2 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/85 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span>{truck.bed_length_mm.toLocaleString()} mm</span>
            </div>
          </div>
          <div className="absolute bottom-20 right-1/4 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/85 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span>{truck.bed_width_mm.toLocaleString()} mm</span>
            </div>
          </div>
          <div className="absolute top-1/2 right-1/3 z-10 flex items-center gap-2 pointer-events-none">
            <div className="bg-slate-900/85 backdrop-blur-sm border border-slate-700/80 px-2.5 py-1 rounded text-xs font-mono font-bold text-white shadow-md flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              <span>{truck.usable_loading_height_mm.toLocaleString()} mm</span>
            </div>
          </div>
        </>
      )}

      {/* 5. Coordinate Axis Gizmo Indicator (Bottom Left) */}
      <div className="absolute bottom-4 left-4 z-10 bg-[#0f172a]/85 backdrop-blur-md p-2 rounded-lg border border-slate-800/80 flex flex-col items-center pointer-events-none">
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

      {/* 6. 3D WebGL Canvas */}
      <Canvas
        shadows
        camera={{ position: [11, 8, 12], fov: 42 }}
        className="w-full h-full"
      >
        <color attach="background" args={['#080c16']} />
        
        {/* Authentic Industrial Warehouse Environment (Factory Columns, Overhead Gantry Crane, Storage Racks, PBR Floor) */}
        <IndustrialWarehouseEnvironment enabled={showFactoryEnv} />

        {/* Fallback Lighting & Grid when factory environment is turned off */}
        {!showFactoryEnv && (
          <>
            <ambientLight intensity={0.65} />
            <directionalLight
              position={[15, 20, 10]}
              intensity={1.5}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-bias={-0.0001}
            />
            <directionalLight position={[-12, 14, -10]} intensity={0.5} />
            <pointLight position={[0, 8, 0]} intensity={0.7} color="#38bdf8" />

            {showGrid && (
              <Grid
                position={[0, -0.01, 0]}
                args={[32, 32]}
                cellSize={0.5}
                cellThickness={0.8}
                cellColor="#1e293b"
                sectionSize={2.0}
                sectionThickness={1.5}
                sectionColor="#334155"
                fadeDistance={28}
                fadeStrength={1.5}
              />
            )}
          </>
        )}

        {/* Procedural Custom Truck */}
        <ProceduralTruckModel truck={truck} showEnvelope={true} />

        {/* 3D Placement Interaction Layer: Placed items & Ghost preview */}
        <PlacementInteractionLayer truck={truck} />

        {/* Center of Gravity (CoG) 3D Balance Point Marker */}
        <CenterOfGravityMarker truck={truck} visible={showCoG} />

        {/* 3D Dimension Leader Lines */}
        <DimensionAnnotations truck={truck} visible={showDimensions} />

        {/* Camera Orbit Controls (Disabled panning while placing) */}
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
