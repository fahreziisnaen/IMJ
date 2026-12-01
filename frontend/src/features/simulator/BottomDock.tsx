import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Hand,
  Sparkles,
  Save,
  FileText,
  ChevronDown,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { LoadingMode, Truck } from '../../types';
import { usePlacementStore } from '../../stores/placementStore';
import { computeItemBounds, checkAABBIntersection } from '../../engine/collision/collisionEngine';

interface BottomDockProps {
  activeTruck?: Truck | null;
  trucks?: Truck[];
  onSelectTruck?: (truck: Truck) => void;
  onSaveSession?: () => void;
  onGenerateReport?: () => void;
  onOpenOptimization?: () => void;
  loadingMode?: LoadingMode;
  onLoadingModeChange?: (mode: LoadingMode) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTruck,
  trucks = [],
  onSelectTruck,
  onSaveSession,
  onGenerateReport,
  onOpenOptimization,
  loadingMode = 'manual',
  onLoadingModeChange,
}) => {
  const [currentMode, setCurrentMode] = useState<LoadingMode>(loadingMode);
  const [isTruckDropdownOpen, setIsTruckDropdownOpen] = useState(false);
  const { placedItems } = usePlacementStore();

  const handleModeChange = (mode: LoadingMode) => {
    setCurrentMode(mode);
    onLoadingModeChange?.(mode);
  };

  const truckName = activeTruck?.name || 'Custom Truck (Tronton 12m)';
  const bedLengthMm = activeTruck?.bed_length_mm || 12000;
  const bedWidthMm = activeTruck?.bed_width_mm || 2400;
  const bedHeightMm = activeTruck?.usable_loading_height_mm || 2600;
  const maxPayloadKg = activeTruck?.max_payload_kg || 13000;

  const truckDimensions = `${bedLengthMm.toLocaleString()} × ${bedWidthMm.toLocaleString()} × ${bedHeightMm.toLocaleString()} mm`;

  const validationSummary = useMemo(() => {
    let totalWeight = 0;
    let hasOutOfBounds = false;
    let hasCollision = false;
    let hasUnsupported = false;

    const truckObj: Truck = activeTruck || {
      id: 'default',
      code: 'TRK',
      name: truckName,
      bed_length_mm: bedLengthMm,
      bed_width_mm: bedWidthMm,
      usable_loading_height_mm: bedHeightMm,
      max_payload_kg: maxPayloadKg,
      tare_weight_kg: 8500,
      configuration: {},
      is_active: true,
    };

    const allBounds = placedItems.map((it) => ({
      id: it.id,
      bounds: computeItemBounds(
        [it.position_x_mm, it.position_y_mm, it.position_z_mm],
        it.product_snapshot,
        it.rotation_code
      ),
    }));

    for (let i = 0; i < placedItems.length; i++) {
      const it = placedItems[i];
      totalWeight += it.product_snapshot.weight_per_piece_kg * it.quantity;
      const b = allBounds[i].bounds;

      if (
        b.minX < -1 ||
        b.maxX > truckObj.bed_length_mm + 1 ||
        b.minY < -1 ||
        b.maxY > truckObj.bed_width_mm + 1 ||
        b.minZ < -1 ||
        b.maxZ > truckObj.usable_loading_height_mm + 1
      ) {
        hasOutOfBounds = true;
      }

      for (let j = i + 1; j < allBounds.length; j++) {
        if (checkAABBIntersection(b, allBounds[j].bounds)) {
          hasCollision = true;
        }
      }

      if (b.minZ > 1) {
        const hasBaseSupport = allBounds.some(
          (other, idx) =>
            idx !== i &&
            Math.abs(other.bounds.maxZ - b.minZ) <= 5 &&
            Math.min(b.maxX, other.bounds.maxX) - Math.max(b.minX, other.bounds.minX) > 10 &&
            Math.min(b.maxY, other.bounds.maxY) - Math.max(b.minY, other.bounds.minY) > 10
        );
        if (!hasBaseSupport) {
          hasUnsupported = true;
        }
      }
    }

    return {
      totalWeight: Math.round(totalWeight),
      isDimensionValid: !hasOutOfBounds && !hasCollision,
      isWeightValid: totalWeight <= maxPayloadKg,
      isSupportValid: !hasUnsupported,
    };
  }, [placedItems, activeTruck, truckName, bedLengthMm, bedWidthMm, bedHeightMm, maxPayloadKg]);

  const stepperNodes = [
    { label: 'Dimension', valid: validationSummary.isDimensionValid, type: 'check' as const },
    { label: 'Weight', valid: validationSummary.isWeightValid, type: 'check' as const },
    { label: 'Support', valid: validationSummary.isSupportValid, type: 'warn' as const },
    { label: 'Dispatch Check', valid: false, type: 'warn' as const },
  ];

  return (
    <div className="absolute bottom-3 left-3 right-3 h-[76px] flex items-center justify-between gap-3 pointer-events-none select-none z-20">
      {/* 1. Floating Truck Switcher Card */}
      <div className="relative bg-white/90 backdrop-blur-xl rounded-2xl px-3 py-2 border border-white/90 shadow-glass flex items-center gap-3 pointer-events-auto min-w-[275px]">
        <div className="w-16 h-12 bg-slate-900 rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <img
            src="/assets/trucks/custom_tronton.png"
            alt="Truck Configuration"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Fleet Unit
            </span>
            {trucks.length > 1 && (
              <button
                onClick={() => setIsTruckDropdownOpen(!isTruckDropdownOpen)}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 bg-blue-50 px-2 py-0.5 rounded-md"
              >
                <span>Switch</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="text-xs font-extrabold text-slate-900 truncate mt-0.5">{truckName}</div>
          <div className="text-[10px] text-slate-500 font-mono truncate">
            {truckDimensions} • <span className="text-emerald-600 font-bold">{maxPayloadKg.toLocaleString()} kg</span>
          </div>
        </div>

        {isTruckDropdownOpen && (
          <div className="absolute left-0 bottom-full mb-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl py-1.5 z-40">
            <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100">
              Select Truck Fleet Configuration
            </div>
            {trucks.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  onSelectTruck?.(t);
                  setIsTruckDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs flex flex-col hover:bg-slate-50 transition-colors ${
                  activeTruck?.id === t.id ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'
                }`}
              >
                <span>{t.name}</span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {t.bed_length_mm} × {t.bed_width_mm} × {t.usable_loading_height_mm} mm | {t.max_payload_kg} kg
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2. WareTrack-Style Connected Stepper (Validation Pipeline) */}
      <div className="hidden lg:flex flex-1 max-w-xl bg-white/90 backdrop-blur-xl rounded-2xl px-4 py-2 border border-white/90 shadow-glass flex-col justify-center pointer-events-auto">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
            Load Validation Pipeline
          </span>
          <span className="text-[10px] font-mono font-bold text-blue-600">
            {placedItems.length} items evaluated
          </span>
        </div>

        <div className="flex items-center justify-between relative px-2">
          <div className="absolute left-6 right-6 top-2.5 h-[2px] bg-slate-200 -z-0" />
          {stepperNodes.map((node, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1 z-10 bg-white/0">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border-2 ${
                  node.valid
                    ? 'bg-emerald-500 border-emerald-200 text-white'
                    : node.type === 'warn'
                    ? 'bg-amber-400 border-amber-100 text-white'
                    : 'bg-rose-500 border-rose-200 text-white'
                }`}
              >
                {node.valid ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : node.type === 'warn' ? (
                  <AlertTriangle className="w-2.5 h-2.5" />
                ) : (
                  <XCircle className="w-3 h-3" />
                )}
              </div>
              <span className="text-[10px] font-semibold text-slate-700 leading-none">{node.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Loading Mode & Action Buttons Card */}
      <div className="bg-white/90 backdrop-blur-xl rounded-2xl px-3 py-2 border border-white/90 shadow-glass flex items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
          <button
            onClick={() => handleModeChange('manual')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentMode === 'manual'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>Manual</span>
          </button>
          <button
            onClick={() => {
              handleModeChange('automatic');
              onOpenOptimization?.();
            }}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentMode === 'automatic'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Auto Optimize</span>
          </button>
        </div>

        <button
          onClick={() => usePlacementStore.getState().clearAll()}
          disabled={placedItems.length === 0}
          title="Kosongkan seluruh muatan bak truk kembali ke 0"
          className="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 disabled:opacity-40 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Reset (0)</span>
        </button>

        <button
          onClick={onSaveSession}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-glow-green transition-all"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>

        <button
          onClick={onGenerateReport}
          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all"
        >
          <FileText className="w-3.5 h-3.5 text-sky-400" />
          <span>Report</span>
        </button>
      </div>
    </div>
  );
};
