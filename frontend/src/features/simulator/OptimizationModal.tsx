import React, { useState, useMemo } from 'react';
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
  SlidersHorizontal,
  Plus,
  Minus,
  CheckSquare,
  Square,
  PackageCheck,
  RotateCcw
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
  const [stackingStrategy, setStackingStrategy] = useState<'vertical_bundle' | 'floor_first'>('vertical_bundle');
  const [bundleWidthMm, setBundleWidthMm] = useState<number>(600);
  const [allowCrosswise, setAllowCrosswise] = useState<boolean>(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize or preset on first open
  React.useEffect(() => {
    if (isOpen && Object.keys(quantities).length === 0 && products.length > 0) {
      // Provide a smart initial default: select first 2-3 products with balanced quantities
      const initial: Record<string, number> = {};
      const sample = products.slice(0, 3);
      sample.forEach((p, idx) => {
        initial[p.id] = p.profile_type === 'WF' ? 8 : (idx === 1 ? 16 : 12);
      });
      setQuantities(initial);
    }
  }, [isOpen, products]);

  if (!isOpen || !truck) return null;

  // Toggle selection for a product
  const handleToggleProduct = (productId: string) => {
    setQuantities((prev) => {
      const next = { ...prev };
      if ((next[productId] || 0) > 0) {
        delete next[productId];
      } else {
        const prod = products.find((p) => p.id === productId);
        next[productId] = prod?.profile_type === 'WF' ? 8 : 12;
      }
      return next;
    });
  };

  const handleQtyChange = (productId: string, val: number) => {
    setQuantities((prev) => {
      const next = { ...prev };
      const safeVal = Math.max(0, val);
      if (safeVal === 0) {
        delete next[productId];
      } else {
        next[productId] = safeVal;
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    const all: Record<string, number> = {};
    products.forEach((p) => {
      all[p.id] = p.profile_type === 'WF' ? 8 : 12;
    });
    setQuantities(all);
  };

  const handleClearAll = () => {
    setQuantities({});
  };

  const handleApplyFullPreset = () => {
    // Generate an authoritative full-load preset tailored to truck payload
    const preset: Record<string, number> = {};
    let accumulatedKg = 0;
    const targetKg = truck.max_payload_kg * 0.88;

    // Pick top structural profiles
    for (const p of products) {
      if (accumulatedKg >= targetKg) break;
      const targetPieces = p.profile_type === 'WF' ? 12 : 24;
      const pieceWeight = p.weight_per_piece_kg;
      if (accumulatedKg + pieceWeight * targetPieces <= truck.max_payload_kg) {
        preset[p.id] = targetPieces;
        accumulatedKg += pieceWeight * targetPieces;
      }
    }
    setQuantities(preset);
  };

  // Derived totals
  const totalSelectedPieces = Object.values(quantities).reduce((sum, q) => sum + (q || 0), 0);
  const totalEstimatedMassKg = Object.entries(quantities).reduce((sum, [pid, q]) => {
    const prod = products.find((p) => p.id === pid);
    return sum + (prod?.weight_per_piece_kg || 0) * (q || 0);
  }, 0);
  const payloadUtilPct = Number(((totalEstimatedMassKg / truck.max_payload_kg) * 100).toFixed(1));
  const isOverPayload = totalEstimatedMassKg > truck.max_payload_kg;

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
        setErrorMessage('Silakan pilih minimal 1 produk baja dan tentukan jumlah batangnya.');
        setIsLoading(false);
        return;
      }

      const requestPayload = {
        truck_snapshot: truck,
        items: itemsPayload,
        objective,
        allowed_rotations: allowedRotations,
        time_limit_ms: 4000.0,
        stacking_strategy: stackingStrategy,
        max_bundle_width_mm: bundleWidthMm,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in select-none">
      <div className="bg-[#0f172a] border border-slate-700/80 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100">
        {/* 1. Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-[#131d31]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-cyan-400">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                3D Automatic Packing Optimization & Stacking
              </h2>
              <p className="text-xs text-slate-400">
                Pilih profil baja, tentukan kuantitas muatan, dan pola tumpukan bertingkat (multi-layer)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2. Estimated Capacity Summary Card */}
        <div className="bg-[#111c33] border-b border-slate-800 p-4 shrink-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Dipilih</span>
                <span className="text-sm font-bold text-cyan-400 font-mono">
                  {Object.keys(quantities).length} Jenis ({totalSelectedPieces} Batang)
                </span>
              </div>
              <div className="h-7 w-[1px] bg-slate-700/60" />
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Estimasi Bobot Muatan</span>
                <span className={`text-sm font-bold font-mono ${isOverPayload ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {totalEstimatedMassKg.toLocaleString()} kg <span className="text-xs font-normal text-slate-400">/ {truck.max_payload_kg.toLocaleString()} kg</span>
                </span>
              </div>
            </div>

            <div className="w-full sm:w-48 flex flex-col gap-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-slate-400">Utilisasi:</span>
                <span className={`font-bold ${isOverPayload ? 'text-rose-400' : payloadUtilPct > 85 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {payloadUtilPct}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    isOverPayload ? 'bg-rose-500' : payloadUtilPct > 85 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, payloadUtilPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 3. Main Body Controls */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-950/60 border border-rose-500/50 rounded-lg text-rose-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section A: Product Selection & Quantities */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-200 block">
                  1. Pilih Profil Baja & Tentukan Kuantitas (Jumlah Batang)
                </label>
                <span className="text-[11px] text-slate-400">
                  Centang produk yang ingin dimuat, lalu tentukan jumlah batang yang dibutuhkan
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Pilih Semua</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyFullPreset}
                  className="px-2.5 py-1 rounded bg-blue-950 hover:bg-blue-900 border border-blue-600/50 text-cyan-300 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                  title="Otomatis pilih kombinasi produk untuk mengisi kapasitas truk"
                >
                  <PackageCheck className="w-3.5 h-3.5 text-amber-300" />
                  <span>Preset Muatan Penuh</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Kosongkan</span>
                </button>
              </div>
            </div>

            {/* Product Items List */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {products.map((p) => {
                const qty = quantities[p.id] || 0;
                const isSelected = qty > 0;
                const itemTotalKg = (p.weight_per_piece_kg * qty).toLocaleString();

                return (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-blue-950/40 border-cyan-500/60 shadow-sm'
                        : 'bg-[#131d31]/60 border-slate-800 opacity-75 hover:opacity-100 hover:border-slate-700'
                    }`}
                  >
                    {/* Left: Checkbox & Product Meta */}
                    <div
                      className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                      onClick={() => handleToggleProduct(p.id)}
                    >
                      <button
                        type="button"
                        className="text-cyan-400 shrink-0 focus:outline-none"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-cyan-400" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-600" />
                        )}
                      </button>

                      <span
                        className="w-3.5 h-3.5 rounded shrink-0 border border-slate-700"
                        style={{ backgroundColor: p.display_color || '#3b82f6' }}
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{p.sku}</span>
                          <span className="text-[11px] text-slate-300 truncate">{p.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          P:{p.length_mm}mm | {p.weight_per_piece_kg} kg/pc | Stok:{' '}
                          <span className="text-emerald-400 font-semibold">{p.stock_qty} pcs</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Quantity Stepper */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isSelected && (
                        <div className="text-right mr-2 hidden sm:block">
                          <span className="text-[11px] font-mono text-cyan-300 font-bold block">
                            {itemTotalKg} kg
                          </span>
                          <span className="text-[9px] text-slate-500 font-sans">total bobot</span>
                        </div>
                      )}

                      <div className="flex items-center bg-[#0b1220] border border-slate-700 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(p.id, Math.max(0, qty - 1))}
                          className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          max={p.stock_qty * 3}
                          value={qty}
                          onChange={(e) => handleQtyChange(p.id, parseInt(e.target.value) || 0)}
                          className="w-16 px-1 text-center font-mono font-bold text-white bg-transparent focus:outline-none text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleQtyChange(p.id, qty + 1)}
                          className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleQtyChange(p.id, p.stock_qty)}
                        className="px-2 py-1 text-[10px] font-mono text-slate-400 hover:text-cyan-300 hover:bg-slate-800 rounded border border-slate-800 transition-colors cursor-pointer"
                        title="Gunakan seluruh stok yang tersedia"
                      >
                        Max
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section B: Stacking Strategy (Multi-Tier Bundling) */}
          <div className="bg-[#111c33]/90 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span>2. Pola Penataan & Penumpukan Bertingkat (Stacking Pattern)</span>
                </label>
                <span className="text-[11px] text-slate-400">
                  Pilih cara solver menyusun baja: bertingkat ke atas (bundling multi-layer) atau ratakan di lantai
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStackingStrategy('vertical_bundle')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  stackingStrategy === 'vertical_bundle'
                    ? 'bg-blue-950/70 border-cyan-500 shadow-glow-blue text-white'
                    : 'bg-[#0f172a] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-cyan-300">
                    <Layers className="w-4 h-4" />
                    <span>Tumpuk Bertingkat / Bundling (Rekomendasi)</span>
                  </span>
                  {stackingStrategy === 'vertical_bundle' && (
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Menyusun batang profil menjadi bundel bertingkat rapi ke atas (Layer 0, 1, 2, ...), mengisi volume truk secara vertikal tanpa tercecer flat di lantai.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStackingStrategy('floor_first')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  stackingStrategy === 'floor_first'
                    ? 'bg-blue-950/70 border-cyan-500 shadow-glow-blue text-white'
                    : 'bg-[#0f172a] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-xs mb-1">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Box className="w-4 h-4" />
                    <span>Ratakan di Lantai Bak (Spread Floor)</span>
                  </span>
                  {stackingStrategy === 'floor_first' && (
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Memenuhi seluruh lebar lantai bak truk (2.4m) terlebih dahulu dalam 1 lapis tipis sebelum mulai menumpuk batang ke atas.
                </p>
              </button>
            </div>

            {stackingStrategy === 'vertical_bundle' && (
              <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="font-semibold text-slate-200 text-xs block">Lebar Maksimal Kolom Bundel:</span>
                  <span className="text-[11px] text-slate-400">
                    Berapa lebar bundel sebelum solver mulai menumpuk lapisan berikutnya ke atas
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {[
                    { label: '400 mm (~4 btg)', val: 400 },
                    { label: '600 mm (Standar)', val: 600 },
                    { label: '800 mm (~8 btg)', val: 800 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setBundleWidthMm(opt.val)}
                      className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                        bundleWidthMm === opt.val
                          ? 'bg-blue-600 text-white shadow-glow-blue'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section C: Target Objective */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-200 block mb-2 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
              <span>3. Target Optimization Objective</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setObjective('maximize_payload')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  objective === 'maximize_payload'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs mb-1">
                  <Weight className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Maximize Payload</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Prioritaskan bobot muatan terberat hingga mendekati batas payload truk ({truck.max_payload_kg.toLocaleString()} kg).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('maximize_pieces')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  objective === 'maximize_pieces'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs mb-1">
                  <Box className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Maximize Piece Count</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Maksimalkan jumlah batang baja yang dapat diangkut sekaligus.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('balanced_cog')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  objective === 'balanced_cog'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs mb-1">
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  <span>Balanced CoG</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Prioritaskan kestabilan titik berat gandar di zona tengah bak (40% - 60%).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setObjective('maximize_volume')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  objective === 'maximize_volume'
                    ? 'bg-blue-950/60 border-cyan-500/80 shadow-glow-blue text-white'
                    : 'bg-[#131d31]/80 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-xs mb-1">
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                  <span>Maximize Volume Envelope</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Optimalkan pemanfaatan kubikasi ruang batas loading bak truk.
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* 4. Footer */}
        <div className="p-4 border-t border-slate-800 flex items-center justify-between bg-[#131d31]">
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Hasil susunan 3D akan ditampilkan dalam pratinjau sebelum diterapkan</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleRunOptimization}
              disabled={isLoading || totalSelectedPieces === 0}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-2 shadow-glow-blue transition-all disabled:opacity-40 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
                  <span>Menghitung Susunan 3D...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Jalankan Optimasi 3D ({totalSelectedPieces} Batang)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
