import React, { useMemo } from 'react';
import { CheckCircle2, Box, Layers, Weight, AlertCircle, Compass } from 'lucide-react';
import { Truck } from '../../types';
import { usePlacementStore } from '../../stores/placementStore';
import { computeItemBounds } from '../../engine/collision/collisionEngine';

interface LoadingSummaryPanelProps {
  truck?: Truck | null;
}

export const LoadingSummaryPanel: React.FC<LoadingSummaryPanelProps> = ({ truck }) => {
  const { placedItems, previewItems, optimizationResult } = usePlacementStore();
  const isPreview = !!previewItems;
  const activeItems = previewItems || placedItems;

  const maxPayloadKg = truck?.max_payload_kg || 13000;
  const bedLengthMm = truck?.bed_length_mm || 12000;
  const bedWidthMm = truck?.bed_width_mm || 2400;
  const bedHeightMm = truck?.usable_loading_height_mm || 2600;

  const bedLengthM = bedLengthMm / 1000;
  const bedWidthM = bedWidthMm / 1000;
  const bedHeightM = bedHeightMm / 1000;
  const totalEnvelopeVolumeM3 = Number((bedLengthM * bedWidthM * bedHeightM).toFixed(1));

  // 1. Authoritative Calculations from actual placed items
  const totalPieces = activeItems.length;

  const { totalWeightKg, cogMetrics } = useMemo(() => {
    let weightSum = 0;
    let weightedX = 0;
    let weightedY = 0;
    let weightedZ = 0;

    for (const item of activeItems) {
      const mass = item.product_snapshot.weight_per_piece_kg * item.quantity;
      weightSum += mass;

      const bounds = computeItemBounds(
        [item.position_x_mm, item.position_y_mm, item.position_z_mm],
        item.product_snapshot,
        item.rotation_code
      );
      const cx = (bounds.minX + bounds.maxX) / 2;
      const cy = (bounds.minY + bounds.maxY) / 2;
      const cz = (bounds.minZ + bounds.maxZ) / 2;

      weightedX += mass * cx;
      weightedY += mass * cy;
      weightedZ += mass * cz;
    }

    const cogX = weightSum > 0 ? Math.round(weightedX / weightSum) : Math.round(bedLengthMm / 2);
    const cogY = weightSum > 0 ? Math.round(weightedY / weightSum) : Math.round(bedWidthMm / 2);
    const cogZ = weightSum > 0 ? Math.round(weightedZ / weightSum) : 0;

    const longPct = Number(((cogX / (bedLengthMm || 12000)) * 100).toFixed(1));
    const latPct = Number(((cogY / (bedWidthMm || 2400)) * 100).toFixed(1));

    return {
      totalWeightKg: Math.round(weightSum),
      cogMetrics: {
        xMm: cogX,
        yMm: cogY,
        zMm: cogZ,
        longPct,
        latPct,
      },
    };
  }, [activeItems, bedLengthMm, bedWidthMm]);

  const remainingPayloadKg = Math.max(0, maxPayloadKg - totalWeightKg);
  const payloadUtilizationPct = Math.min(100, (totalWeightKg / maxPayloadKg) * 100);

  // Volume occupied by pieces (in m3)
  const loadedVolumeM3 = useMemo(() => {
    let volM3 = 0;
    for (const item of activeItems) {
      const p = item.product_snapshot;
      const lengthM = p.length_mm / 1000;
      let areaM2 = 0.05 * 0.05;
      const params = p.profile_parameters || {};

      if (p.profile_type === 'RHS' || p.profile_type === 'SHS') {
        const w = Number(params.width_mm || 50) / 1000;
        const h = Number(params.height_mm || params.width_mm || 50) / 1000;
        areaM2 = w * h;
      } else if (p.profile_type === 'WF' || p.profile_type === 'I_BEAM' || p.profile_type === 'CHANNEL') {
        const w = Number(params.width_mm || params.flange_width_mm || 75) / 1000;
        const d = Number(params.depth_mm || 150) / 1000;
        areaM2 = w * d;
      } else if (p.profile_type === 'ROUND_BAR') {
        const r = (Number(params.diameter_mm || 16) / 2) / 1000;
        areaM2 = Math.PI * r * r;
      } else {
        const w = Number(params.width_mm || 50) / 1000;
        const t = Number(params.thickness_mm || 6) / 1000;
        areaM2 = w * t;
      }
      volM3 += areaM2 * lengthM * item.quantity;
    }
    return Number(volM3.toFixed(1));
  }, [activeItems]);

  // Defined envelope volume utilization metric
  const volumeUtilizationPct = Math.min(
    100,
    Number(((loadedVolumeM3 / (totalEnvelopeVolumeM3 || 72)) * 100).toFixed(1))
  );

  // Unique product types
  const productTypesCount = useMemo(() => {
    const set = new Set(activeItems.map((it) => it.product_snapshot.sku));
    return set.size;
  }, [activeItems]);

  // Maximum layers detected from position Z
  const layersCount = useMemo(() => {
    if (activeItems.length === 0) return 0;
    const zPositions = activeItems.map((it) => it.position_z_mm);
    const uniqueZ = new Set(zPositions);
    return Math.max(1, uniqueZ.size);
  }, [activeItems]);

  // Product breakdown calculation
  const breakdown = useMemo(() => {
    const counts: Record<string, { product: any; count: number }> = {};
    for (const item of activeItems) {
      const sku = item.product_snapshot.sku;
      if (!counts[sku]) {
        counts[sku] = { product: item.product_snapshot, count: 0 };
      }
      counts[sku].count += item.quantity;
    }

    return Object.values(counts)
      .map(({ product, count }) => ({
        name: product.name,
        color: product.display_color || '#3b82f6',
        count,
        percentage: totalPieces > 0 ? Number(((count / totalPieces) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [activeItems, totalPieces]);

  const isValid = totalWeightKg <= maxPayloadKg;

  // SVG circular gauge calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const displayPercentage = volumeUtilizationPct > 0 ? volumeUtilizationPct : Number(payloadUtilizationPct.toFixed(1));
  const strokeDashoffset = circumference - (displayPercentage / 100) * circumference;

  return (
    <aside className="w-80 bg-imj-panel/95 border-l border-imj-border flex flex-col shrink-0 select-none z-20 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-imj-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-white tracking-wide">Loading Summary</h2>
        </div>
        {isPreview ? (
          <span className="text-[10px] text-amber-300 font-mono bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/60 animate-pulse">
            3D Preview Mode
          </span>
        ) : (
          <span className="text-[10px] text-cyan-400 font-mono bg-cyan-950/40 px-2 py-0.5 rounded border border-cyan-800/40">
            Live Placements
          </span>
        )}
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
                  className={`${isValid ? 'text-emerald-400' : 'text-rose-500'} transition-all duration-500 ease-out`}
                  strokeWidth="7"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold font-mono text-white tracking-tight">
                  {displayPercentage}%
                </span>
                <span className="text-[10px] text-slate-400 font-medium">Vol Util</span>
              </div>
            </div>

            {/* Payload Utilization Summary */}
            <div className="flex-1 space-y-1.5">
              <div>
                <span className="text-[10px] text-slate-400 font-medium block">Payload Util</span>
                <span className="text-base font-bold font-mono text-cyan-400">
                  {payloadUtilizationPct.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-medium block">Total Weight</span>
                <span className={`text-sm font-bold font-mono ${isValid ? 'text-white' : 'text-rose-400'}`}>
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
                <span>Overload Payload Exceeded!</span>
              </div>
            )}
          </div>
        </div>

        {/* Center of Gravity (CoG) Balance Section */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>Center of Gravity (CoG)</span>
            </h3>
            <span className="text-[10px] text-amber-400 font-mono font-semibold">
              {cogMetrics.longPct}% Long.
            </span>
          </div>

          <div className="bg-[#131d31]/80 rounded-lg p-2.5 border border-slate-800/80 space-y-2 text-xs">
            {/* Balance Bar: Front to Rear */}
            <div>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Front (0%)</span>
                <span className="text-amber-300 font-mono font-bold">X: {cogMetrics.xMm} mm</span>
                <span>Rear (100%)</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-amber-400 to-rose-500 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, cogMetrics.longPct))}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white shadow"
                  style={{ left: `${Math.min(100, Math.max(0, cogMetrics.longPct))}%` }}
                />
              </div>
            </div>

            {/* Lateral and Vertical CoG Details */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/60 text-[11px] font-mono">
              <div className="text-slate-300">
                Y (Lateral): <span className="text-cyan-400 font-semibold">{cogMetrics.yMm} mm</span> ({cogMetrics.latPct}%)
              </div>
              <div className="text-slate-300">
                Z (Height): <span className="text-cyan-400 font-semibold">{cogMetrics.zMm} mm</span>
              </div>
            </div>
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
              <span className="font-bold text-white font-mono">{totalPieces} pcs</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <span>Product Types</span>
              </div>
              <span className="font-bold text-white font-mono">{productTypesCount}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>Layers</span>
              </div>
              <span className="font-bold text-white font-mono">{layersCount}</span>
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
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Product Breakdown</h3>
            <span className="text-[10px] text-slate-500 font-mono">{breakdown.length} items</span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {breakdown.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-500 bg-[#131d31]/50 rounded-lg">
                No steel pieces placed yet.
              </div>
            ) : (
              breakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-[#131d31]/80 rounded-lg p-2 border border-slate-800/80 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0 border border-slate-700"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-200 truncate font-medium">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-300 font-mono">{item.count} pcs</span>
                    <span className="text-slate-500 text-[11px] font-mono">{item.percentage}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
