import React, { useState, useEffect } from 'react';
import { X, Truck as TruckIcon, AlertCircle } from 'lucide-react';
import { Truck } from '../../types';

interface TruckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (truckData: Partial<Truck>) => Promise<void>;
  truckToEdit?: Truck | null;
}

export const TruckModal: React.FC<TruckModalProps> = ({
  isOpen,
  onClose,
  onSave,
  truckToEdit,
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [bedLengthMm, setBedLengthMm] = useState<number>(12000);
  const [bedWidthMm, setBedWidthMm] = useState<number>(2400);
  const [usableLoadingHeightMm, setUsableLoadingHeightMm] = useState<number>(2600);
  const [maxPayloadKg, setMaxPayloadKg] = useState<number>(13000);
  const [tareWeightKg, setTareWeightKg] = useState<number>(8500);
  const [maxGrossWeightKg, setMaxGrossWeightKg] = useState<number | undefined>(24000);
  const [sidewallHeightMm, setSidewallHeightMm] = useState<number | undefined>(400);
  const [wheelbaseMm, setWheelbaseMm] = useState<number | undefined>(5400);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (truckToEdit) {
      setCode(truckToEdit.code);
      setName(truckToEdit.name);
      setBedLengthMm(truckToEdit.bed_length_mm);
      setBedWidthMm(truckToEdit.bed_width_mm);
      setUsableLoadingHeightMm(truckToEdit.usable_loading_height_mm);
      setMaxPayloadKg(truckToEdit.max_payload_kg);
      setTareWeightKg(truckToEdit.tare_weight_kg);
      setMaxGrossWeightKg(truckToEdit.max_gross_weight_kg);
      setSidewallHeightMm(truckToEdit.sidewall_height_mm);
      setWheelbaseMm(truckToEdit.wheelbase_mm);
    } else {
      setCode('');
      setName('');
      setBedLengthMm(12000);
      setBedWidthMm(2400);
      setUsableLoadingHeightMm(2600);
      setMaxPayloadKg(13000);
      setTareWeightKg(8500);
      setMaxGrossWeightKg(24000);
      setSidewallHeightMm(400);
      setWheelbaseMm(5400);
    }
    setErrorMessage(null);
  }, [truckToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!code.trim() || !name.trim()) {
      setErrorMessage('Truck Code and Name are required.');
      return;
    }
    if (bedLengthMm <= 0 || bedWidthMm <= 0 || usableLoadingHeightMm <= 0 || maxPayloadKg <= 0) {
      setErrorMessage('Bed length, width, height, and payload must be greater than zero.');
      return;
    }

    if (maxGrossWeightKg !== undefined && maxGrossWeightKg < tareWeightKg + maxPayloadKg) {
      setErrorMessage(
        `Max Gross Weight (${maxGrossWeightKg} kg) cannot be less than tare (${tareWeightKg} kg) + payload (${maxPayloadKg} kg) = ${
          tareWeightKg + maxPayloadKg
        } kg.`
      );
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        code,
        name,
        bed_length_mm: Number(bedLengthMm),
        bed_width_mm: Number(bedWidthMm),
        usable_loading_height_mm: Number(usableLoadingHeightMm),
        max_payload_kg: Number(maxPayloadKg),
        tare_weight_kg: Number(tareWeightKg),
        max_gross_weight_kg: maxGrossWeightKg ? Number(maxGrossWeightKg) : undefined,
        sidewall_height_mm: sidewallHeightMm ? Number(sidewallHeightMm) : undefined,
        wheelbase_mm: wheelbaseMm ? Number(wheelbaseMm) : undefined,
      });
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save truck configuration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#111827] border border-slate-700 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-imj-border flex items-center justify-between bg-imj-panel">
          <div className="flex items-center gap-2">
            <TruckIcon className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">
              {truckToEdit ? 'Edit Custom Truck' : 'Add Custom Truck Configuration'}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {errorMessage && (
            <div className="bg-rose-950/60 border border-rose-500/50 p-3 rounded-lg flex items-center gap-2 text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Truck Code / Plate *</label>
              <input
                type="text"
                required
                disabled={!!truckToEdit}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. TRK-TRONTON-12M"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Configuration Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tronton Flatbed 12m"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* Loading Envelope Dimensions */}
          <div className="bg-[#141e33] p-3.5 rounded-lg border border-slate-800 space-y-3">
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider block">
              Usable Loading Envelope (Millimeters)
            </span>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1">Bed Length (mm) *</label>
                <input
                  type="number"
                  required
                  value={bedLengthMm}
                  onChange={(e) => setBedLengthMm(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Bed Width (mm) *</label>
                <input
                  type="number"
                  required
                  value={bedWidthMm}
                  onChange={(e) => setBedWidthMm(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Usable Height (mm) *</label>
                <input
                  type="number"
                  required
                  value={usableLoadingHeightMm}
                  onChange={(e) => setUsableLoadingHeightMm(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
                />
              </div>
            </div>
          </div>

          {/* Weight Limits */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Max Payload (kg) *</label>
              <input
                type="number"
                required
                value={maxPayloadKg}
                onChange={(e) => setMaxPayloadKg(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Tare Weight (kg) *</label>
              <input
                type="number"
                required
                value={tareWeightKg}
                onChange={(e) => setTareWeightKg(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Max Gross Limit (kg)</label>
              <input
                type="number"
                value={maxGrossWeightKg || ''}
                onChange={(e) => setMaxGrossWeightKg(e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="Optional"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* Structural & Axle Parameters */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Sidewall Height (mm)</label>
              <input
                type="number"
                value={sidewallHeightMm || ''}
                onChange={(e) => setSidewallHeightMm(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g. 400"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Wheelbase (mm)</label>
              <input
                type="number"
                value={wheelbaseMm || ''}
                onChange={(e) => setWheelbaseMm(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="e.g. 5400"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Truck Configuration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

