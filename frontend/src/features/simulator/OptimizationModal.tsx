import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  Layers, 
  Weight, 
  Box, 
  Compass, 
  CheckCircle2, 
  AlertTriangle,
  Loader2,
  SlidersHorizontal
} from 'lucide-react';
import { Product, Truck, RotationCode } from '../../types';
import { solveOptimization } from '../../services/api';
import { usePlacementStore } from '../../stores/placementStore';

interface OptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  truck: Truck | null;
  products: Product[];
}

export const OptimizationModal: React.FC<OptimizationModalProps> = ({
  isOpen,
  onClose,
  truck,
  products,
}) => {
  const { setPreview } = usePlacementStore();

  const [objective, setObjective] = useState<string>('maximize_payload');
  const [allowCrosswise, setAllowCrosswise] = useState<boolean>(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  React.useEffect(() => {
    if (products.length > 0) {
      setQuantities((prev) => {
        const next: Record<string, number> = { ...prev };
        let updated = false;
        for (const p of products) {
          if (next[p.id] === undefined) {
            next[p.id] = Math.min(12, Math.max(2, Math.floor((p.stock_qty || 20) / 4)));
            updated = true;
          }
        }
        return updated ? next : prev;
      });
    }
  }, [products]);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !truck) return null;

  const handleQtyChange = (productId: string, val: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(0, val),
    }));
  };

  const handleRunOptimization = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const allowedRotations: RotationCode[] = allowCrosswise ? ['R0', 'R90'] : ['R0'];
      const itemsPayload = products
        .filter((p) => (quantities[p.id] || 0) > 0)
        .map((p) => ({
          product_id: p.id,
          product_snapshot: p,
          requested_qty: quantities[p.id] || 0,
          priority: p.profile_type === 'WF' ? 3 : 1,
        }));

      if (itemsPayload.length === 0) {
        setErrorMessage('Silakan pilih minimal 1 produk dengan kuantitas > 0.');
        setIsLoading(false);
        return;
      }

      const requestPayload = {
        truck_snapshot: truck,
        items: itemsPayload,
        objective,
        allowed_rotations: allowedRotations,
        time_limit_ms: 3000.0,
      };

      const result = await solveOptimization(requestPayload);

      // Convert result placements to LoadingItem objects
      const previewPlacements = (result.placements || []).map((p: any, idx: number) => ({
        id: `opt-preview-${idx}`,
        session_id: 'opt-preview',
        product_id: p.product_id,
        product_snapshot: p.product_snapshot,
        quantity: p.quantity || 1,
        position_x_mm: p.position_x_mm,
        position_y_mm: p.position_y_mm,
        position_z_mm: p.position_z_mm,
        rotation_code: p.rotation_code || 'R0',
        layer_index: p.layer_index || 0,
        validation: p.validation || { is_valid: true, collision: false, out_of_bounds: false },
      }));

      // Set in store for 3D preview
      setPreview(previewPlacements, result);
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Optimasi gagal diproses.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in select-none">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-[#131d31]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-cyan-400">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                3D Automatic Packing Optimization
              </h2>
              <p className="text-xs text-slate-400">
                Optimalkan penataan muatan baja berdasarkan batasan dimensi & payload truk
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-950/60 border border-rose-500/50 rounded-lg text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 1. Target Objective Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-2 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
              <span>Target Optimization Objective</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setObjective('maximize_payload')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  objective === 'maximize_payload'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  <Weight className="w-4 h-4 text-emerald-400" />
                  <span>Maximize Payload</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Prioritaskan bobot muatan terberat hingga mendekati batas payload truk ({truck.max_payload_kg.toLocaleString()} kg).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('maximize_pieces')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  objective === 'maximize_pieces'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  <Box className="w-4 h-4 text-cyan-400" />
                  <span>Maximize Piece Count</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Maksimalkan jumlah batang yang dapat diangkut sekaligus.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('balanced_cog')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  objective === 'balanced_cog'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Balanced CoG</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Prioritaskan kestabilan titik berat gandar di zona tengah bak (40% - 60%).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('maximize_volume')}
                className={`p-3 rounded-lg border text-left transition-all ${
                  objective === 'maximize_volume'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-sm mb-1">
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span>Maximize Volume Envelope</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Optimalkan pemanfaatan kubikasi ruang batas loading bak truk.
                </div>
              </button>
            </div>
          </div>

          {/* 2. Orientation Constraints */}
          <div className="bg-[#131d31]/90 rounded-lg p-3 border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="font-semibold text-white">Izinkan Penataan Melintang (Crosswise R90)</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Default: Memanjang (R0). Centang hanya jika panjang batang memungkinkan penataan melintang.
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={allowCrosswise}
                onChange={(e) => setAllowCrosswise(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* 3. Products & Quantities Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Pilih Produk & Kuantitas Pesanan
              </label>
              <button
                type="button"
                onClick={() => {
                  const allStock: Record<string, number> = {};
                  for (const p of products) {
                    allStock[p.id] = p.stock_qty;
                  }
                  setQuantities(allStock);
                }}
                className="text-[11px] text-cyan-400 hover:text-cyan-300"
              >
                Gunakan Semua Stok Tersedia
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {products.map((p) => {
                const qty = quantities[p.id] ?? 0;
                return (
                  <div
                    key={p.id}
                    className="p-2.5 bg-[#131d31]/80 border border-slate-800 rounded-lg flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded shrink-0 border border-slate-700"
                        style={{ backgroundColor: p.display_color || '#3b82f6' }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{p.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {p.length_mm.toLocaleString()} mm | {p.weight_per_piece_kg} kg/pc | Stok:{' '}
                          <span className="text-emerald-400">{p.stock_qty} pcs</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min="0"
                        max={p.stock_qty * 2}
                        value={qty}
                        onChange={(e) => handleQtyChange(p.id, parseInt(e.target.value) || 0)}
                        className="w-20 px-2.5 py-1.5 bg-[#0b1220] border border-slate-700 rounded text-right font-mono font-bold text-white focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400 font-mono text-[11px]">pcs</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-[#131d31]">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Hasil optimasi akan ditampilkan dalam 3D preview sebelum diterapkan</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleRunOptimization}
              disabled={isLoading}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 shadow-glow-blue transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
                  <span>Menghitung...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Jalankan Optimasi 3D</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
