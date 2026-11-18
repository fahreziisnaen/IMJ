import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Hand, 
  Sparkles, 
  Save, 
  FileText,
  Truck as TruckIcon,
  HelpCircle
} from 'lucide-react';
import { LoadingMode } from '../../types';

interface BottomDockProps {
  onSaveSession?: () => void;
  onGenerateReport?: () => void;
  loadingMode?: LoadingMode;
  onLoadingModeChange?: (mode: LoadingMode) => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  onSaveSession,
  onGenerateReport,
  loadingMode = 'manual',
  onLoadingModeChange,
}) => {
  const [currentMode, setCurrentMode] = useState<LoadingMode>(loadingMode);

  const handleModeChange = (mode: LoadingMode) => {
    setCurrentMode(mode);
    onLoadingModeChange?.(mode);
  };

  return (
    <div className="h-24 bg-imj-panel/95 border-t border-imj-border px-4 py-2 flex items-center justify-between gap-4 shrink-0 z-20 select-none">
      {/* 1. Truck Information Card */}
      <div className="flex-1 max-w-sm bg-[#131d31]/90 rounded-lg p-2.5 border border-slate-800/80 flex items-center gap-3">
        <div className="w-16 h-14 bg-[#0a101d] rounded-md border border-slate-800 flex items-center justify-center overflow-hidden shrink-0">
          {/* Stylized Flatbed Truck Silhouette */}
          <div className="flex flex-col items-center">
            <TruckIcon className="w-8 h-8 text-slate-300" />
            <span className="text-[9px] text-cyan-400 font-mono">12m Flatbed</span>
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Truck Information</div>
          <div className="text-xs font-bold text-white truncate">Custom Truck (Tronton 12m)</div>
          <div className="text-[11px] text-cyan-300 font-mono mt-0.5">12,000 × 2,400 × 2,600 mm</div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            Max Payload: <span className="text-emerald-400 font-semibold font-mono">13,000 kg</span>
          </div>
        </div>
      </div>

      {/* 2. Validation Status Card */}
      <div className="flex-1 max-w-sm bg-[#131d31]/90 rounded-lg p-2.5 border border-slate-800/80">
        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
          Validation Status
        </div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[11px]">Dimension Valid</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[11px]">Weight Valid</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[11px]">Support Valid</span>
          </div>
          {/* Note: As required by engineering spec, Transport Safe is Not Assessed until certified */}
          <div 
            className="flex items-center gap-1.5 text-amber-400 font-medium cursor-help"
            title="Transport safety requires certified tie-down, restraint and axle verification by qualified personnel."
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
            onClick={() => handleModeChange('automatic')}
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

