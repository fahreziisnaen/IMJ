import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Box,
  Layers,
  Weight,
  Compass,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { usePlacementStore } from '../../stores/placementStore';
import { Truck } from '../../types';
import { computeItemBounds } from '../../engine/collision/collisionEngine';

interface LoadingSummaryPanelProps {
  truck?: Truck | null;
}

export const LoadingSummaryPanel: React.FC<LoadingSummaryPanelProps> = ({ truck }) => {
  const { placedItems, previewItems } = usePlacementStore();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isPreview = !!previewItems;
  const activeItems = previewItems || placedItems;

  const maxPayloadKg = truck?.max_payload_kg || 13000;
  const bedLengthMm = truck?.bed_length_mm || 12000;
  const bedWidthMm = truck?.bed_width_mm || 2400;
  const bedHeightMm = truck?.usable_loading_height_mm || 2600;
  const totalEnvelopeVolumeM3 = (bedLengthMm * bedWidthMm * bedHeightMm) / 1e9;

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

  const payloadUtilizationPct = Math.min(100, (totalWeightKg / maxPayloadKg) * 100);
  const remainingPayloadKg = maxPayloadKg - totalWeightKg;
  const totalPieces = activeItems.reduce((sum, it) => sum + it.quantity, 0);

  const loadedVolumeM3 = useMemo(() => {
    let volM3 = 0;
    for (const item of activeItems) {
      const p = item.product_snapshot;
      const params = p.profile_parameters || {};
      const lengthM = p.length_mm / 1000;
      let areaM2 = 0.0025;
      if (p.profile_type === 'RHS' || p.profile_type === 'SHS') {
        const w = Number(params.width_mm || 50) / 1000;
        const h = Number(params.height_mm || params.width_mm || 50) / 1000;
        areaM2 = w * h;
      } else if (p.profile_type === 'WF' || p.profile_type === 'I_BEAM') {
        const w = Number(params.width_mm || 75) / 1000;
        const d = Number(params.depth_mm || 150) / 1000;
        areaM2 = w * d;
      } else if (p.profile_type === 'ROUND_BAR') {
        const r = Number(params.diameter_mm || 16) / 2 / 1000;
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

  const volumeUtilizationPct = Math.min(
    100,
    Number(((loadedVolumeM3 / (totalEnvelopeVolumeM3 || 72)) * 100).toFixed(1))
  );

  const productTypesCount = useMemo(
    () => new Set(activeItems.map((it) => it.product_snapshot.sku)).size,
    [activeItems]
  );

  const layersCount = useMemo(() => {
    if (activeItems.length === 0) return 0;
    return Math.max(1, new Set(activeItems.map((it) => it.position_z_mm)).size);
  }, [activeItems]);

  const breakdown = useMemo(() => {
    const counts: Record<string, { product: any; count: number }> = {};
    for (const item of activeItems) {
      const sku = item.product_snapshot.sku;
      if (!counts[sku]) counts[sku] = { product: item.product_snapshot, count: 0 };
      counts[sku].count += item.quantity;
    }
    return Object.values(counts)
      .map(({ product, count }) => ({
        name: product.name,
        color: product.display_color || '#2563eb',
        count,
        percentage: totalPieces > 0 ? Number(((count / totalPieces) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [activeItems, totalPieces]);

  const isValid = totalWeightKg <= maxPayloadKg;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const displayPercentage = volumeUtilizationPct > 0 ? volumeUtilizationPct : Number(payloadUtilizationPct.toFixed(1));
  const strokeDashoffset = circumference - (displayPercentage / 100) * circumference;

  if (isCollapsed) {
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        title="Open Loading Inspector"
        className="absolute top-3 right-3 z-20 bg-white/90 backdrop-blur-xl border border-white/90 shadow-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-slate-800 hover:bg-white transition-all"
      >
        <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span>{totalPieces} pcs • {totalWeightKg.toLocaleString()} kg</span>
      </button>
    );
  }

  return (
    <aside className="absolute top-3 right-3 bottom-24 w-80 bg-white/95 backdrop-blur-xl border border-slate-200/80 rounded-2xl shadow-glass flex flex-col shrink-0 select-none z-20 overflow-hidden">
      {/* WareTrack-style Vehicle / Dispatch Header */}
      <div className="p-3.5 border-b border-slate-200/70">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/trucks/custom_tronton.png"
              alt="Fleet"
              className="w-11 h-9 object-cover rounded-lg border border-slate-200 bg-slate-900 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                IMJ FLEET • {truck?.code || 'TRK-01'}
              </div>
              <div className="text-xs font-extrabold text-slate-900 truncate">
                {truck?.name || 'Custom Truck (Tronton 12m)'}
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsCollapsed(true)}
            title="Minimize Inspector"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Status Pill & Load Progress Bar */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {isPreview ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              3D Preview Mode
            </span>
          ) : isValid ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="w-3 h-3" />
              Valid Loading
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
              <AlertCircle className="w-3 h-3" />
              Overload Exceeded
            </span>
          )}
          <span className="text-[11px] font-mono font-bold text-slate-600">
            {payloadUtilizationPct.toFixed(1)}% payload
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden mt-2">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isValid ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
            style={{ width: `${Math.min(100, payloadUtilizationPct)}%` }}
          />
        </div>
      </div>

      {/* Scrollable Telemetry Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Gauge Card */}
        <div className="bg-slate-50/90 rounded-xl p-3 border border-slate-200/70 flex items-center gap-3">
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                className="text-slate-200"
                strokeWidth="7"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                className={`${isValid ? 'text-emerald-500' : 'text-rose-500'} transition-all duration-500`}
                strokeWidth="7"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-base font-extrabold font-mono text-slate-900 leading-none">
                {displayPercentage}%
              </span>
              <span className="text-[9px] text-slate-500 font-semibold mt-0.5">Vol Util</span>
            </div>
          </div>

          <div className="flex-1 space-y-1.5 min-w-0">
            <div>
              <span className="text-[10px] text-slate-500 font-medium block">Total Weight</span>
              <span className={`text-sm font-extrabold font-mono ${isValid ? 'text-slate-900' : 'text-rose-600'}`}>
                {totalWeightKg.toLocaleString()}
                <span className="text-[11px] text-slate-500 font-normal"> / {maxPayloadKg.toLocaleString()} kg</span>
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 font-medium block">Loaded Volume</span>
              <span className="text-xs font-bold font-mono text-blue-600">
                {loadedVolumeM3} / {totalEnvelopeVolumeM3.toFixed(1)} m³
              </span>
            </div>
          </div>
        </div>

        {/* Center of Gravity (CoG) */}
        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/70 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-amber-500" />
              Center of Gravity (CoG)
            </span>
            <span className="text-[10px] font-mono font-bold text-blue-600">{cogMetrics.longPct}%</span>
          </div>

          <div>
            <div className="flex justify-between text-[9px] text-slate-500 mb-1">
              <span>Front</span>
              <span className="text-slate-800 font-mono font-bold">X: {cogMetrics.xMm} mm</span>
              <span>Rear</span>
            </div>
            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-emerald-500 to-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, cogMetrics.longPct))}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-1 bg-slate-900 rounded-full"
                style={{ left: `${Math.min(98, Math.max(0, cogMetrics.longPct))}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/70 text-[10px] font-mono text-slate-600">
            <div>
              Lateral Y: <span className="text-slate-900 font-bold">{cogMetrics.yMm} mm</span>
            </div>
            <div>
              Height Z: <span className="text-slate-900 font-bold">{cogMetrics.zMm} mm</span>
            </div>
          </div>
        </div>

        {/* Cargo Key-Value Specs */}
        <div className="bg-slate-50/90 rounded-xl p-2.5 border border-slate-200/70 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5 text-blue-600" /> Total Pieces
            </span>
            <span className="font-bold text-slate-900 font-mono">{totalPieces} pcs</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" /> Product Types / Layers
            </span>
            <span className="font-bold text-slate-900 font-mono">{productTypesCount} / {layersCount}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Weight className="w-3.5 h-3.5 text-emerald-600" /> Remaining Payload
            </span>
            <span className="font-bold text-emerald-600 font-mono">{remainingPayloadKg.toLocaleString()} kg</span>
          </div>
        </div>

        {/* Product Breakdown */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Product Breakdown</h3>
            <span className="text-[10px] text-slate-400 font-mono">{breakdown.length} SKUs</span>
          </div>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {breakdown.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200/60">
                No steel pieces placed yet.
              </div>
            ) : (
              breakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl p-2 border border-slate-200/80 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-800 truncate font-semibold">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                    <span className="font-bold text-slate-900">{item.count}</span>
                    <span className="text-slate-400">({item.percentage}%)</span>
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
