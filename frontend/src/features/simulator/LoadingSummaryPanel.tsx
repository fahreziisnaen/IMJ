import React from 'react';
import { CheckCircle2, Box, Layers, Weight, AlertCircle } from 'lucide-react';

interface LoadingSummaryPanelProps {
  volumeUtilization?: number;
  loadedVolumeM3?: number;
  totalVolumeM3?: number;
  totalWeightKg?: number;
  maxPayloadKg?: number;
  totalPieces?: number;
  productTypes?: number;
  layers?: number;
  remainingPayloadKg?: number;
  isValid?: boolean;
}

export const LoadingSummaryPanel: React.FC<LoadingSummaryPanelProps> = ({
  volumeUtilization = 92.8,
  loadedVolumeM3 = 66.8,
  totalVolumeM3 = 72.0,
  totalWeightKg = 12380,
  maxPayloadKg = 13000,
  totalPieces = 320,
  productTypes = 5,
  layers = 4,
  remainingPayloadKg = 620,
  isValid = true,
}) => {
  // SVG circular gauge calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (volumeUtilization / 100) * circumference;

  return (
    <aside className="w-80 bg-imj-panel/95 border-l border-imj-border flex flex-col shrink-0 select-none z-20 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-imj-border flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        <h2 className="text-sm font-semibold text-white tracking-wide">Loading Summary</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Main Utilization Gauge Card */}
        <div className="bg-[#131d31]/90 rounded-lg p-3.5 border border-slate-800/90 shadow-sm">
          <div className="flex items-center gap-3">
            {/* SVG Circular Progress Ring */}
            <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  className="text-slate-800"
                  strokeWidth="7"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  className="text-emerald-400 transition-all duration-700 ease-out"
                  strokeWidth="7"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold text-white tracking-tight">
                  {volumeUtilization}%
                </span>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <span className="text-[10px] text-slate-400 font-medium block">Loaded Volume</span>
                <span className="text-sm font-bold text-white font-mono">
                  {loadedVolumeM3} <span className="text-xs text-slate-400 font-normal">/ {totalVolumeM3} m³</span>
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-medium block">Total Weight</span>
                <span className="text-sm font-bold text-white font-mono">
                  {totalWeightKg.toLocaleString()}{' '}
                  <span className="text-xs text-slate-400 font-normal">/ {maxPayloadKg.toLocaleString()} kg</span>
                </span>
              </div>
            </div>
          </div>

          {/* Validation Status Badge */}
          <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-center">
            {isValid ? (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950/60 border border-emerald-500/40 rounded-full text-emerald-400 text-xs font-semibold shadow-glow-green">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valid Loading</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-950/60 border border-rose-500/40 rounded-full text-rose-400 text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Invalid Loading</span>
              </div>
            )}
          </div>
        </div>

        {/* Details Section */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Details</h3>
          <div className="bg-[#131d31]/80 rounded-lg p-2.5 border border-slate-800/80 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Box className="w-3.5 h-3.5 text-cyan-400" />
                <span>Total Pieces</span>
              </div>
              <span className="font-bold text-white font-mono">{totalPieces}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Product Types</span>
              </div>
              <span className="font-bold text-white font-mono">{productTypes}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Layers</span>
              </div>
              <span className="font-bold text-white font-mono">{layers}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Weight className="w-3.5 h-3.5 text-emerald-400" />
                <span>Remaining Payload</span>
              </div>
              <span className="font-bold text-emerald-400 font-mono">{remainingPayloadKg.toLocaleString()} kg</span>
            </div>
          </div>
        </div>

        {/* Product Breakdown Section */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Product Breakdown</h3>
          <div className="space-y-1.5">
            <div className="bg-[#131d31]/80 rounded-lg p-2 border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-sm bg-blue-500 shrink-0"></span>
                <span className="text-slate-200 truncate font-medium">RHS 50x50x2.3</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-300 font-mono">120 pcs</span>
                <span className="text-slate-500 text-[11px]">37.5%</span>
              </div>
            </div>

            <div className="bg-[#131d31]/80 rounded-lg p-2 border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-sm bg-amber-500 shrink-0"></span>
                <span className="text-slate-200 truncate font-medium">WF 150x75x5x7</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-300 font-mono">80 pcs</span>
                <span className="text-slate-500 text-[11px]">32.5%</span>
              </div>
            </div>

            <div className="bg-[#131d31]/80 rounded-lg p-2 border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-sm bg-purple-500 shrink-0"></span>
                <span className="text-slate-200 truncate font-medium">Angle 40x40x4</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-slate-300 font-mono">60 pcs</span>
                <span className="text-slate-500 text-[11px]">30.0%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

