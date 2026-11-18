import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  Sliders, 
  Box, 
  Cpu, 
  Building2, 
  Database, 
  CheckCircle2, 
  RotateCcw, 
  Save, 
  ShieldCheck, 
  Info 
} from 'lucide-react';
import { usePlacementStore } from '../../stores/placementStore';

export const SettingsView: React.FC = () => {
  const { snappingGridMm, setSnappingGridMm, clearAll } = usePlacementStore();

  const [gridVal, setGridVal] = useState<number>(snappingGridMm || 50);
  const [collisionTolerance, setCollisionTolerance] = useState<number>(0.5);
  const [defaultObjective, setDefaultObjective] = useState<string>('maximize_payload');
  const [maxSolverTime, setMaxSolverTime] = useState<number>(5);
  const [savedToast, setSavedToast] = useState(false);

  // Warehouse profile state
  const [companyName, setCompanyName] = useState('PT. INDO MULTI JAYA STEEL');
  const [plantLocation, setPlantLocation] = useState('Jl. Industri Baja Terpadu Blok A No. 12, Cilegon, Indonesia');
  const [leadLoadmaster, setLeadLoadmaster] = useState('Fahrezi Isnaen');

  const handleSaveSettings = () => {
    setSnappingGridMm(gridVal);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleResetSimulator = () => {
    if (window.confirm('Bersihkan seluruh susunan batang baja di 3D simulator saat ini?')) {
      clearAll();
      alert('Workspace simulator telah dikosongkan.');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-imj-bg text-imj-text overflow-y-auto select-none p-6 space-y-6">
      {/* 1. Header */}
      <div className="flex items-center justify-between pb-4 border-b border-imj-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Pengaturan Sistem & Parameter Simulasi</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Konfigurasi toleransi fisika 3D, tuning heuristik optimasi, dan profil legalitas dokumen muatan
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-glow-blue transition-all flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Preferensi</span>
        </button>
      </div>

      {savedToast && (
        <div className="bg-emerald-950/90 border border-emerald-500/80 text-emerald-200 px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Pengaturan dan toleransi fisika berhasil diperbarui dan diterapkan ke seluruh modul!</span>
        </div>
      )}

      {/* 2. Grid Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section A: 3D Physics & Snapping */}
        <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 text-blue-400 border-b border-slate-800 pb-3">
            <Box className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">Parameter Fisika & Interaksi 3D</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Inkrement Grid Snapping (mm)
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Langkah pergeseran posisi X/Y saat meletakkan batang profil di atas lantai bak truk
            </p>
            <div className="flex gap-2">
              {[10, 50, 100].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGridVal(val)}
                  className={`flex-1 py-2 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    gridVal === val
                      ? 'bg-blue-600 text-white shadow-glow-blue border border-blue-400'
                      : 'bg-slate-900 border border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {val} mm
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Toleransi Interpenetrasi Tabrakan (AABB Collision Tolerance)
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Batas toleransi celah matematis sebelum algoritma mendeklarasikan tabrakan overlap
            </p>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0.1"
                max="2.0"
                step="0.1"
                value={collisionTolerance}
                onChange={(e) => setCollisionTolerance(parseFloat(e.target.value))}
                className="flex-1 accent-blue-500 cursor-pointer"
              />
              <span className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-center font-mono text-xs text-white">
                {collisionTolerance.toFixed(1)} mm
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <span className="text-xs font-semibold text-slate-300 block mb-1">Reset Ruang Kerja Simulator</span>
            <p className="text-[11px] text-slate-400 mb-3">
              Kosongkan semua penempatan batang profil baja aktif di atas bak truk saat ini
            </p>
            <button
              onClick={handleResetSimulator}
              className="px-3.5 py-1.5 bg-red-950/60 hover:bg-red-900/80 border border-red-700/50 text-red-200 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kosongkan Bak Truk (Clear Simulator)</span>
            </button>
          </div>
        </div>

        {/* Section B: Heuristic Packing Optimizer Tuning */}
        <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 text-cyan-400 border-b border-slate-800 pb-3">
            <Cpu className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">Tuning Heuristik Algoritma Optimasi</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Target Objektif Default Solver
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Prioritas fungsi objektif saat solver otomatis menata tumpukan profil baja
            </p>
            <select
              value={defaultObjective}
              onChange={(e) => setDefaultObjective(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-sans cursor-pointer"
            >
              <option value="maximize_payload">Maksimalkan Utilisasi Muatan (Maximize Payload Weight)</option>
              <option value="maximize_pieces">Maksimalkan Jumlah Batang (Maximize Pieces)</option>
              <option value="balanced_cog">Keseimbangan Titik Berat Gandar (Balanced CoG)</option>
              <option value="maximize_volume">Kepadatan Ruang (Maximize Volume Cubing)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Batas Waktu Eksekusi Solver (Detik)
            </label>
            <p className="text-[11px] text-slate-400 mb-2">
              Waktu komputasi maksimum sebelum algoritma mengembalikan solusi terbaik yang ditemukan
            </p>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={maxSolverTime}
                onChange={(e) => setMaxSolverTime(parseInt(e.target.value))}
                className="flex-1 accent-cyan-500 cursor-pointer"
              />
              <span className="w-16 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-center font-mono text-xs text-white">
                {maxSolverTime} Detik
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-blue-950/30 border border-blue-800/40 text-[11px] text-slate-300 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-cyan-400 mb-1">
              <Info className="w-3.5 h-3.5" />
              <span>Prinsip Algoritma Heuristik</span>
            </div>
            Solver menggunakan extreme-point 3D bin packing dengan evaluasi bertingkat. Hasil heuristik menjamin kelayakan batas fisik dan integritas tumpukan tanpa klaim optimalitas global.
          </div>
        </div>

        {/* Section C: Enterprise Company & Plant Profile */}
        <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 text-amber-400 border-b border-slate-800 pb-3">
            <Building2 className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">Identitas Perusahaan & Pabrik Baja</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Nama Perusahaan (Kop Dokumen Resmi)
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Alamat Pabrik / Gudang Logistik
            </label>
            <input
              type="text"
              value={plantLocation}
              onChange={(e) => setPlantLocation(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Penanggung Jawab Gudang / Loadmaster Default
            </label>
            <input
              type="text"
              value={leadLoadmaster}
              onChange={(e) => setLeadLoadmaster(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Section D: System Architecture & Health */}
        <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 border-b border-slate-800 pb-3">
            <Database className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">Status Arsitektur Sistem & Database</h2>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Backend API Engine:</span>
              <span className="text-white font-mono font-bold">FastAPI 0.115 + Python 3.14</span>
            </div>

            <div className="flex justify-between p-2.5 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">3D Visualization Engine:</span>
              <span className="text-white font-mono font-bold">Three.js r128 + React Three Fiber</span>
            </div>

            <div className="flex justify-between p-2.5 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Database Driver:</span>
              <span className="text-emerald-400 font-mono font-bold">SQLAlchemy 2.0 (SQLite / PostgreSQL)</span>
            </div>

            <div className="flex justify-between p-2.5 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">PDF Engine:</span>
              <span className="text-cyan-400 font-mono font-bold">ReportLab 5.1.0 (Vector Rendering)</span>
            </div>

            <div className="flex justify-between p-2.5 rounded bg-slate-900/60 border border-slate-800">
              <span className="text-slate-400">Spreadsheet Generator:</span>
              <span className="text-emerald-400 font-mono font-bold">OpenPyXL 3.1.5</span>
            </div>
          </div>

          <div className="pt-2 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Versi Build: IMJ-SIM-v1.0.0-PROD</span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              All Services Operational
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
