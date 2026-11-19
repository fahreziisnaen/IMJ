import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  XCircle,
  AlertTriangle, 
  Hand, 
  Sparkles, 
  Save, 
  FileText,
  Truck as TruckIcon,
  ChevronDown,
  RotateCcw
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

  // Authoritative live validation checks
  const validationSummary = useMemo(() => {
    let totalWeight = 0;
    let hasOutOfBounds = false;
    let hasCollision = false;
    let hasUnsupported = false;

    const boundsList: Array<{ item: any; bounds: any }> = [];

    for (const item of placedItems) {
      totalWeight += item.product_snapshot.weight_per_piece_kg * item.quantity;

      const bounds = computeItemBounds(
        [item.position_x_mm, item.position_y_mm, item.position_z_mm],
        item.product_snapshot,
        item.rotation_code
      );
      boundsList.push({ item, bounds });

      // Envelope check
      if (
        bounds.minX < 0 ||
        bounds.maxX > bedLengthMm ||
        bounds.minY < 0 ||
        bounds.maxY > bedWidthMm ||
        bounds.minZ < 0 ||
        bounds.maxZ > bedHeightMm
      ) {
        hasOutOfBounds = true;
      }

      // Support check for upper layers
      if (bounds.minZ > 2) {
        let supported = false;
        for (const other of boundsList) {
          if (other.item.id === item.id) continue;
          if (Math.abs(other.bounds.maxZ - bounds.minZ) <= 5) {
            if (
              bounds.minX < other.bounds.maxX &&
              bounds.maxX > other.bounds.minX &&
              bounds.minY < other.bounds.maxY &&
              bounds.maxY > other.bounds.minY
            ) {
              supported = true;
              break;
            }
          }
        }
        if (!supported) {
          hasUnsupported = true;
        }
      }
    }

    // Collision check
    for (let i = 0; i < boundsList.length; i++) {
      for (let j = i + 1; j < boundsList.length; j++) {
        if (checkAABBIntersection(boundsList[i].bounds, boundsList[j].bounds)) {
          hasCollision = true;
          break;
        }
      }
      if (hasCollision) break;
    }

    const isWeightValid = totalWeight <= maxPayloadKg;
    const isDimensionValid = !hasOutOfBounds && !hasCollision;
    const isSupportValid = !hasUnsupported;

    return {
      totalWeight: Math.round(totalWeight),
      isDimensionValid,
      isWeightValid,
      isSupportValid,
      hasCollision,
      hasOutOfBounds,
    };
  }, [placedItems, bedLengthMm, bedWidthMm, bedHeightMm, maxPayloadKg]);

  return (
    <div className="h-24 bg-imj-panel/95 border-t border-imj-border px-4 py-2 flex items-center justify-between gap-4 shrink-0 z-20 select-none">
      {/* 1. Truck Information Card with Selector Dropdown */}
      <div className="relative flex-1 max-w-sm bg-[#131d31]/90 rounded-lg p-2.5 border border-slate-800/80 flex items-center gap-3">
        <div className="w-16 h-14 bg-[#0a101d] rounded-md border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
          <div className="flex flex-col items-center">
            <TruckIcon className="w-8 h-8 text-amber-400" />
            <span className="text-[9px] text-cyan-400 font-mono">
              {(bedLengthMm / 1000).toFixed(0)}m Bed
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Truck Configuration
            </span>
            {trucks.length > 1 && (
              <button
                onClick={() => setIsTruckDropdownOpen(!isTruckDropdownOpen)}
                className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5"
              >
                <span>Switch</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            )}
          </div>
          <div className="text-xs font-bold text-white truncate">{truckName}</div>
          <div className="text-[11px] text-cyan-300 font-mono mt-0.5">{truckDimensions}</div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            Max Payload: <span className="text-emerald-400 font-semibold font-mono">{maxPayloadKg.toLocaleString()} kg</span>
          </div>
        </div>

        {/* Dropdown Menu to switch active truck */}
        {isTruckDropdownOpen && (
          <div className="absolute left-0 bottom-full mb-2 w-72 bg-[#111827] border border-slate-700 rounded-lg shadow-2xl py-1 z-30">
            <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
              Select Truck Fleet Configuration
            </div>
            {trucks.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  onSelectTruck?.(t);
                  setIsTruckDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs flex flex-col hover:bg-slate-800 transition-colors ${
                  activeTruck?.id === t.id ? 'bg-blue-950/40 text-cyan-400 font-semibold' : 'text-slate-300'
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

      {/* 2. Validation Status Card (Authoritative Live Verification) */}
      <div className="flex-1 max-w-sm bg-[#131d31]/90 rounded-lg p-2.5 border border-slate-800/80">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            Validation Status
          </span>
          <span className="text-[10px] font-mono text-cyan-400">
            {placedItems.length} items evaluated
          </span>
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
          {/* Dimension Check */}
          <div 
            className={`flex items-center gap-1.5 font-medium ${
              validationSummary.isDimensionValid ? 'text-emerald-400' : 'text-rose-400'
            }`}
            title={validationSummary.isDimensionValid ? 'All items fit inside usable envelope' : 'Items exceed envelope bounds or overlap'}
          >
            {validationSummary.isDimensionValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="text-[11px]">
              {validationSummary.isDimensionValid ? 'Dimension Valid' : 'Dimension Invalid'}
            </span>
          </div>

          {/* Weight Check */}
          <div 
            className={`flex items-center gap-1.5 font-medium ${
              validationSummary.isWeightValid ? 'text-emerald-400' : 'text-rose-400'
            }`}
            title={`Total Weight: ${validationSummary.totalWeight.toLocaleString()} kg / Limit: ${maxPayloadKg.toLocaleString()} kg`}
          >
            {validationSummary.isWeightValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="text-[11px]">
              {validationSummary.isWeightValid ? 'Weight Valid' : 'Weight Overload'}
            </span>
          </div>

          {/* Support Check */}
          <div 
            className={`flex items-center gap-1.5 font-medium ${
              validationSummary.isSupportValid ? 'text-emerald-400' : 'text-amber-400'
            }`}
            title={validationSummary.isSupportValid ? 'All layers supported' : 'Floating upper piece requires dunnage'}
          >
            {validationSummary.isSupportValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="text-[11px]">
              {validationSummary.isSupportValid ? 'Support Valid' : 'Support Warning'}
            </span>
          </div>

          {/* Transport Safe Check (Strictly Not Assessed per specifications) */}
          <div 
            className="flex items-center gap-1.5 text-amber-400 font-medium cursor-help"
            title="Transport safety requires certified tie-down, restraint and axle verification by qualified loadmaster personnel."
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[11px]">Transport Safe (Not Assessed)</span>
          </div>
        </div>
      </div>

      {/* 3. Loading Mode Toggle Card */}
      <div className="bg-[#131d31]/90 rounded-lg p-2.5 border border-slate-800/80 shrink-0">
        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">
          Loading Mode
        </div>
        <div className="flex items-center gap-1.5 bg-[#0b1220] p-1 rounded-md border border-slate-800">
          <button
            onClick={() => handleModeChange('manual')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all ${
              currentMode === 'manual'
                ? 'bg-blue-600 text-white shadow-glow-blue'
                : 'text-slate-400 hover:text-white'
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
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all ${
              currentMode === 'automatic'
                ? 'bg-blue-600 text-white shadow-glow-blue'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Auto Optimize</span>
          </button>
        </div>
      </div>

      {/* 4. Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => {
            const count = placedItems.length;
            if (count === 0) return;
            if (window.confirm(`Kosongkan bak truk? Seluruh ${count} batang muatan akan dihapus kembali ke 0.`)) {
              usePlacementStore.getState().clearAll();
            }
          }}
          disabled={placedItems.length === 0}
          title="Kosongkan seluruh batang baja di atas bak truk kembali ke 0"
          className="bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 disabled:opacity-40 disabled:hover:bg-transparent font-semibold text-xs px-3.5 py-3 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-rose-400" />
          <span>Reset Muatan (0)</span>
        </button>

        <button
          onClick={onSaveSession}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-3 rounded-lg flex items-center gap-2 shadow-glow-green transition-all"
        >
          <Save className="w-4 h-4" />
          <span>Save Session</span>
        </button>

        <button
          onClick={onGenerateReport}
          className="bg-[#1e2b44] hover:bg-[#253656] text-slate-100 border border-slate-700 font-semibold text-xs px-4 py-3 rounded-lg flex items-center gap-2 transition-all"
        >
          <FileText className="w-4 h-4 text-cyan-400" />
          <span>Generate Report</span>
        </button>
      </div>
    </div>
  );
};
