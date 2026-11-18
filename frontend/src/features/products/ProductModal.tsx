import React, { useState, useEffect } from 'react';
import { X, Layers, AlertCircle } from 'lucide-react';
import { Product, ProfileType } from '../../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: Partial<Product>) => Promise<void>;
  productToEdit?: Product | null;
}

const PROFILE_TYPES: { type: ProfileType; label: string }[] = [
  { type: 'RHS', label: 'RHS (Rectangular Hollow Section)' },
  { type: 'SHS', label: 'SHS (Square Hollow Section)' },
  { type: 'WF', label: 'WF (Wide Flange / H-Beam)' },
  { type: 'I_BEAM', label: 'I-Beam (Standard Beam)' },
  { type: 'ANGLE', label: 'Angle Bar (L-Shape)' },
  { type: 'CHANNEL', label: 'Channel / CNP' },
  { type: 'FLAT_BAR', label: 'Flat Bar' },
  { type: 'ROUND_BAR', label: 'Round Bar / Rebar' },
  { type: 'SQUARE_BAR', label: 'Square Bar' },
  { type: 'CUSTOM', label: 'Custom Profile' },
];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  productToEdit,
}) => {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [profileType, setProfileType] = useState<ProfileType>('RHS');
  const [lengthMm, setLengthMm] = useState<number>(6000);
  const [weightPerPieceKg, setWeightPerPieceKg] = useState<number>(14.2);
  const [stockQty, setStockQty] = useState<number>(100);
  const [materialGrade, setMaterialGrade] = useState('SS400');
  const [displayColor, setDisplayColor] = useState('#3b82f6');
  
  // Profile parameters state
  const [widthMm, setWidthMm] = useState<number>(50);
  const [heightMm, setHeightMm] = useState<number>(50);
  const [thicknessMm, setThicknessMm] = useState<number>(2.3);
  const [depthMm, setDepthMm] = useState<number>(150);
  const [webThicknessMm, setWebThicknessMm] = useState<number>(5.0);
  const [flangeThicknessMm, setFlangeThicknessMm] = useState<number>(7.0);
  const [diameterMm, setDiameterMm] = useState<number>(16.0);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (productToEdit) {
      setSku(productToEdit.sku);
      setName(productToEdit.name);
      setProfileType(productToEdit.profile_type);
      setLengthMm(productToEdit.length_mm);
      setWeightPerPieceKg(productToEdit.weight_per_piece_kg);
      setStockQty(productToEdit.stock_qty);
      setMaterialGrade(productToEdit.material_grade || 'SS400');
      setDisplayColor(productToEdit.display_color || '#3b82f6');

      const p = productToEdit.profile_parameters || {};
      if (p.width_mm) setWidthMm(Number(p.width_mm));
      if (p.height_mm) setHeightMm(Number(p.height_mm));
      if (p.thickness_mm) setThicknessMm(Number(p.thickness_mm));
      if (p.depth_mm) setDepthMm(Number(p.depth_mm));
      if (p.web_thickness_mm) setWebThicknessMm(Number(p.web_thickness_mm));
      if (p.flange_thickness_mm) setFlangeThicknessMm(Number(p.flange_thickness_mm));
      if (p.diameter_mm) setDiameterMm(Number(p.diameter_mm));
    } else {
      setSku('');
      setName('');
      setProfileType('RHS');
      setLengthMm(6000);
      setWeightPerPieceKg(14.2);
      setStockQty(100);
      setMaterialGrade('SS400');
      setDisplayColor('#3b82f6');
      setWidthMm(50);
      setHeightMm(50);
      setThicknessMm(2.3);
    }
    setErrorMessage(null);
  }, [productToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Basic validation
    if (!sku.trim() || !name.trim()) {
      setErrorMessage('SKU and Product Name are required.');
      return;
    }
    if (lengthMm <= 0 || weightPerPieceKg <= 0 || stockQty < 0) {
      setErrorMessage('Length and Weight must be positive numbers; Stock cannot be negative.');
      return;
    }

    // Assemble profile parameters based on selected profile type
    let profileParameters: Record<string, any> = {};
    if (profileType === 'RHS') {
      if (thicknessMm * 2 >= Math.min(widthMm, heightMm)) {
        setErrorMessage(`Wall thickness (${thicknessMm} mm) * 2 must be less than outer width/height.`);
        return;
      }
      profileParameters = { width_mm: widthMm, height_mm: heightMm, thickness_mm: thicknessMm };
    } else if (profileType === 'SHS') {
      if (thicknessMm * 2 >= widthMm) {
        setErrorMessage(`Wall thickness (${thicknessMm} mm) * 2 must be less than outer width.`);
        return;
      }
      profileParameters = { width_mm: widthMm, thickness_mm: thicknessMm };
    } else if (profileType === 'WF' || profileType === 'I_BEAM') {
      if (flangeThicknessMm * 2 >= depthMm) {
        setErrorMessage(`Flange thickness * 2 must be less than total depth.`);
        return;
      }
      profileParameters = {
        depth_mm: depthMm,
        width_mm: widthMm,
        web_thickness_mm: webThicknessMm,
        flange_thickness_mm: flangeThicknessMm,
      };
    } else if (profileType === 'ANGLE') {
      profileParameters = { leg_a_mm: widthMm, leg_b_mm: heightMm, thickness_mm: thicknessMm };
    } else if (profileType === 'CHANNEL') {
      profileParameters = {
        depth_mm: depthMm,
        flange_width_mm: widthMm,
        web_thickness_mm: webThicknessMm,
        flange_thickness_mm: flangeThicknessMm,
      };
    } else if (profileType === 'FLAT_BAR') {
      profileParameters = { width_mm: widthMm, thickness_mm: thicknessMm };
    } else if (profileType === 'ROUND_BAR') {
      profileParameters = { diameter_mm: diameterMm };
    } else if (profileType === 'SQUARE_BAR') {
      profileParameters = { width_mm: widthMm };
    } else if (profileType === 'CUSTOM') {
      profileParameters = {
        polygon_vertices: [
          [0, 0],
          [widthMm, 0],
          [widthMm, heightMm],
          [0, heightMm],
        ],
      };
    }

    try {
      setIsSubmitting(true);
      await onSave({
        sku,
        name,
        profile_type: profileType,
        length_mm: Number(lengthMm),
        weight_per_piece_kg: Number(weightPerPieceKg),
        stock_qty: Number(stockQty),
        material_grade: materialGrade,
        display_color: displayColor,
        profile_parameters: profileParameters,
      });
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save product.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 select-none">
      <div className="bg-[#111827] border border-slate-700 rounded-xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-imj-border flex items-center justify-between bg-imj-panel">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              {productToEdit ? 'Edit Steel Product' : 'Add New Steel Product'}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {errorMessage && (
            <div className="bg-rose-950/60 border border-rose-500/50 p-3 rounded-lg flex items-center gap-2 text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">SKU / Code *</label>
              <input
                type="text"
                required
                disabled={!!productToEdit}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. RHS-505023"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. RHS 50x50x2.3"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Profile Category *</label>
              <select
                value={profileType}
                onChange={(e) => setProfileType(e.target.value as ProfileType)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              >
                {PROFILE_TYPES.map((pt) => (
                  <option key={pt.type} value={pt.type}>
                    {pt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Material Grade</label>
              <input
                type="text"
                value={materialGrade}
                onChange={(e) => setMaterialGrade(e.target.value)}
                placeholder="e.g. SS400, BJTP 280"
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* Dynamic Profile Geometry Parameters */}
          <div className="bg-[#141e33] p-3.5 rounded-lg border border-slate-800 space-y-3">
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider block">
              Profile Geometric Parameters (mm)
            </span>

            {(profileType === 'RHS' || profileType === 'SHS' || profileType === 'ANGLE' || profileType === 'FLAT_BAR') && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Width (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={widthMm}
                    onChange={(e) => setWidthMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2.5 py-1 text-white"
                  />
                </div>
                {profileType !== 'SHS' && profileType !== 'FLAT_BAR' && (
                  <div>
                    <label className="block text-slate-400 mb-1">Height (mm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={heightMm}
                      onChange={(e) => setHeightMm(parseFloat(e.target.value) || 0)}
                      className="w-full bg-[#162032] border border-slate-700 rounded px-2.5 py-1 text-white"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-slate-400 mb-1">Thickness (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={thicknessMm}
                    onChange={(e) => setThicknessMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2.5 py-1 text-white"
                  />
                </div>
              </div>
            )}

            {(profileType === 'WF' || profileType === 'I_BEAM' || profileType === 'CHANNEL') && (
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Depth (mm)</label>
                  <input
                    type="number"
                    value={depthMm}
                    onChange={(e) => setDepthMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Flange (mm)</label>
                  <input
                    type="number"
                    value={widthMm}
                    onChange={(e) => setWidthMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Web Thk (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={webThicknessMm}
                    onChange={(e) => setWebThicknessMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Flange Thk (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={flangeThicknessMm}
                    onChange={(e) => setFlangeThicknessMm(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#162032] border border-slate-700 rounded px-2 py-1 text-white"
                  />
                </div>
              </div>
            )}

            {profileType === 'ROUND_BAR' && (
              <div>
                <label className="block text-slate-400 mb-1">Diameter (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  value={diameterMm}
                  onChange={(e) => setDiameterMm(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#162032] border border-slate-700 rounded px-2.5 py-1 text-white max-w-xs"
                />
              </div>
            )}
          </div>

          {/* Operational Metrics: Length, Unit Weight, Stock */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 font-medium mb-1">Length (mm) *</label>
              <input
                type="number"
                required
                value={lengthMm}
                onChange={(e) => setLengthMm(parseInt(e.target.value) || 0)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Weight / Piece (kg) *</label>
              <input
                type="number"
                step="0.1"
                required
                value={weightPerPieceKg}
                onChange={(e) => setWeightPerPieceKg(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-medium mb-1">Stock (pieces) *</label>
              <input
                type="number"
                required
                value={stockQty}
                onChange={(e) => setStockQty(parseInt(e.target.value) || 0)}
                className="w-full bg-[#162032] border border-slate-700 rounded px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* Color for 3D Viewport */}
          <div>
            <label className="block text-slate-400 font-medium mb-1">3D Display Color</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={displayColor}
                onChange={(e) => setDisplayColor(e.target.value)}
                className="w-9 h-8 bg-transparent border border-slate-700 rounded cursor-pointer"
              />
              <span className="font-mono text-slate-300">{displayColor}</span>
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
              className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-glow-blue transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

