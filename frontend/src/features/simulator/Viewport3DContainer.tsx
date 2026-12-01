import React, { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, SoftShadows } from '@react-three/drei';
import * as THREE from 'three';
import {
  Maximize2,
  Ruler,
  Target,
  Sparkles,
  Check,
  X,
  Building2,
  Sun,
  Moon,
  Tag,
  Plus,
  Minus,
  Home,
} from 'lucide-react';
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
}) => {
  const [activeCamera, setActiveCamera] = useState<CameraPreset>('3d');
  const [showGrid, setShowGrid] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCoG, setShowCoG] = useState(false);
  const [showFactoryEnv, setShowFactoryEnv] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [sceneTheme, setSceneTheme] = useState<'studio' | 'night'>('studio');
  const controlsRef = useRef<any>(null);
  const { activeTool, previewItems, optimizationResult, applyPreview, discardPreview } = usePlacementStore();

  const isStudio = sceneTheme === 'studio';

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
    { id: 'perspective', label: 'Iso' },
  ];

  const handleCameraChange = (preset: CameraPreset) => {
    setActiveCamera(preset);
    if (!controlsRef.current) return;

    if (preset === 'top') {
      controlsRef.current.object.position.set(0, 20, 0.01);
      controlsRef.current.target.set(0, 0, -0.5);
    } else if (preset === 'front') {
      controlsRef.current.object.position.set(-16, 2.5, 0);
      controlsRef.current.target.set(0, 0.8, 0);
    } else if (preset === 'side') {
      controlsRef.current.object.position.set(0, 2.5, 16);
      controlsRef.current.target.set(0, 0.8, 0);
    } else if (preset === 'perspective') {
      controlsRef.current.object.position.set(-13.5, 9.5, 13.5);
      controlsRef.current.target.set(0, 0.4, -0.8);
    } else {
      controlsRef.current.object.position.set(12.5, 9.0, 14.0);
      controlsRef.current.target.set(0, 0.4, -1.0);
    }
    controlsRef.current.update();
  };

  const handleZoom = (factor: number) => {
    if (!controlsRef.current) return;
    const cam = controlsRef.current.object as THREE.PerspectiveCamera;
    const target = controlsRef.current.target as THREE.Vector3;
    const offset = cam.position.clone().sub(target).multiplyScalar(factor);
    const nextDist = offset.length();
    if (nextDist >= 4 && nextDist <= 42) {
      cam.position.copy(target.clone().add(offset));
      controlsRef.current.update();
    }
  };

  return (
    <main
      className={`absolute inset-0 overflow-hidden select-none transition-colors duration-300 ${
        isStudio ? 'bg-[#dce8f8]' : 'bg-[#080c16]'
      }`}
    >
      {/* 1. Top-Center Floating Camera Presets + Edit Toolbar */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-1 bg-white/90 backdrop-blur-xl p-1 rounded-2xl border border-white/90 shadow-glass pointer-events-auto">
          {cameraPresets.map((preset) => {
            const isActive = activeCamera === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleCameraChange(preset.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <SimulatorToolbar truck={truck} />
      </div>

      {/* 2. 3D Optimization Preview Comparison Banner */}
      {previewItems && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-30 bg-white/95 backdrop-blur-xl border border-blue-300 rounded-2xl px-4 py-2.5 shadow-2xl flex items-center gap-4 text-xs select-none">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
            <div>
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span>3D Optimization Preview</span>
                <span className="text-[10px] text-blue-700 font-mono bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  {optimizationResult?.algorithm_name || 'Heuristic'}
                </span>
              </div>
              <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                {previewItems.length} batang diusulkan | {optimizationResult?.metrics?.total_cargo_mass_kg?.toLocaleString()} kg ({optimizationResult?.metrics?.payload_utilization_pct}% payload)
              </div>
            </div>
          </div>

          <div className="h-8 w-[1px] bg-slate-200" />

          <div className="flex items-center gap-2">
            <button
              onClick={applyPreview}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-glow-green transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Terapkan Susunan</span>
            </button>
            <button
              onClick={discardPreview}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 border border-slate-200 transition-all"
            >
              <X className="w-4 h-4" />
              <span>Batalkan</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. WareTrack-Style Vertical Floating Control Pill (Inside Right Edge of Open Viewport) */}
      <div className="absolute top-3 right-[344px] z-20 flex flex-col items-center gap-1 bg-white/90 backdrop-blur-xl p-1.5 rounded-2xl border border-white/90 shadow-glass">
        <button
          onClick={() => handleZoom(0.82)}
          title="Zoom In"
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom(1.22)}
          title="Zoom Out"
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleCameraChange('3d')}
          title="Reset Camera View"
          className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
        >
          <Home className="w-4 h-4" />
        </button>

        <div className="w-5 h-[1px] bg-slate-200 my-0.5" />

        <button
          onClick={() => setSceneTheme(isStudio ? 'night' : 'studio')}
          title={isStudio ? 'Switch to Night Shift Lighting' : 'Switch to Daylight Studio'}
          className={`p-2 rounded-xl transition-colors ${
            isStudio ? 'text-amber-500 bg-amber-50' : 'text-indigo-500 bg-indigo-50'
          }`}
        >
          {isStudio ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button
          onClick={() => setShowFactoryEnv(!showFactoryEnv)}
          title="Toggle 3D Factory Yard"
          className={`p-2 rounded-xl transition-colors ${
            showFactoryEnv ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Building2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowLabels(!showLabels)}
          title="Toggle 3D Telemetry Pins"
          className={`p-2 rounded-xl transition-colors ${
            showLabels ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Tag className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowDimensions(!showDimensions)}
          title="Toggle Dimension Badges"
          className={`p-2 rounded-xl transition-colors ${
            showDimensions ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Ruler className="w-4 h-4" />
        </button>
        <button
          onClick={() => setShowCoG(!showCoG)}
          title="Toggle Center of Gravity (CoG) Marker"
          className={`p-2 rounded-xl transition-colors ${
            showCoG ? 'text-amber-600 bg-amber-50' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Target className="w-4 h-4" />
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
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* 4. Coordinate Axis Gizmo Indicator */}
      <div className="absolute bottom-24 left-[308px] z-10 bg-white/90 backdrop-blur-xl p-2 rounded-2xl border border-white/90 shadow-glass flex flex-col items-center pointer-events-none">
        <svg viewBox="0 0 60 60" className="w-10 h-10">
          <circle cx="30" cy="30" r="3" fill="#334155" />
          <line x1="30" y1="30" x2="30" y2="8" stroke="#2563eb" strokeWidth="2.5" />
          <text x="34" y="12" fill="#2563eb" fontSize="10" fontWeight="bold">Z</text>
          <line x1="30" y1="30" x2="52" y2="42" stroke="#ef4444" strokeWidth="2.5" />
          <text x="53" y="44" fill="#ef4444" fontSize="10" fontWeight="bold">X</text>
          <line x1="30" y1="30" x2="8" y2="40" stroke="#10b981" strokeWidth="2.5" />
          <text x="3" y="42" fill="#10b981" fontSize="10" fontWeight="bold">Y</text>
        </svg>
        <span className="text-[9px] text-slate-500 font-mono font-semibold">Truck (mm)</span>
      </div>

      {/* 5. Full-Bleed 3D WebGL Canvas with ACES Filmic Tone Mapping & Soft Shadows */}
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [12.5, 9.0, 14.0], fov: 38 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        className="w-full h-full"
      >
        <color attach="background" args={[isStudio ? '#dce8f8' : '#0b1120']} />
        <fog attach="fog" args={[isStudio ? '#dce8f8' : '#0b1120', 30, 74]} />
        <SoftShadows size={22} samples={12} focus={0.5} />

        {/* Architectural Steel Warehouse Yard + Studio HDRI + Contact Shadows */}
        <IndustrialWarehouseEnvironment
          enabled={showFactoryEnv}
          theme={sceneTheme}
          showLabels={showLabels}
        />

        {/* Fallback Studio Lighting & Grid when Factory Yard is OFF */}
        {!showFactoryEnv && (
          <>
            <hemisphereLight args={[isStudio ? '#eef6ff' : '#334155', isStudio ? '#cbd5e1' : '#0f172a', 0.9]} />
            <ambientLight intensity={0.45} />
            <directionalLight
              position={[16, 22, 12]}
              intensity={1.5}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-bias={-0.0002}
            />
            {showGrid && (
              <Grid
                position={[0, -0.88, 0]}
                args={[40, 40]}
                cellSize={0.5}
                cellThickness={0.7}
                cellColor={isStudio ? '#cbd5e1' : '#1e293b'}
                sectionSize={2.0}
                sectionThickness={1.2}
                sectionColor={isStudio ? '#94a3b8' : '#334155'}
                fadeDistance={34}
                fadeStrength={1.5}
              />
            )}
          </>
        )}

        {/* Sculpted Commercial Truck Model */}
        <ProceduralTruckModel truck={truck} showEnvelope={true} showLabel={showLabels} />

        {/* 3D Placement Interaction Layer */}
        <PlacementInteractionLayer truck={truck} />

        {/* Center of Gravity Marker */}
        <CenterOfGravityMarker truck={truck} visible={showCoG} />

        {/* 3D Anchored Dimension Callout Pills */}
        <DimensionAnnotations truck={truck} visible={showDimensions} theme={sceneTheme} />

        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={[0, 0.4, -1.0]}
          enableDamping
          dampingFactor={0.06}
          minDistance={4}
          maxDistance={42}
          maxPolarAngle={Math.PI / 2 - 0.04}
        />
      </Canvas>
    </main>
  );
};
