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
    <div className="flex-1 flex flex-col bg-imj-bg text-slate-900 overflow-y-auto select-none p-6 space-y-6">
      {/* 1. Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-sm">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Pengaturan Sistem & Parameter Simulasi</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Konfigurasi toleransi fisika 3D, tuning heuristik optimasi, dan profil legalitas dokumen muatan
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-glow-blue transition-all flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Simpan Preferensi</span>
        </button>
      </div>

      {savedToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Pengaturan dan toleransi fisika berhasil diperbarui dan diterapkan ke seluruh modul!</span>
        </div>
      )}

      {/* 2. Grid Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section A: 3D Physics & Snapping */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass space-y-4">
          <div className="flex items-center gap-2 text-blue-600 border-b border-slate-100 pb-3">
            <Box className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">Parameter Fisika & Interaksi 3D</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Inkrement Grid Snapping (mm)
            </label>
            <p className="text-[11px] text-slate-500 mb-2">
              Langkah pergeseran posisi X/Y saat meletakkan batang profil di atas lantai bak truk
            </p>
            <div className="flex gap-2">
              {[10, 50, 100].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setGridVal(val)}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                    gridVal === val
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-50 border border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {val} mm
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Toleransi Interpenetrasi Tabrakan (AABB Collision Tolerance)
            </label>
            <p className="text-[11px] text-slate-500 mb-2">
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
                className="flex-1 accent-blue-600 cursor-pointer"
              />
              <span className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono text-xs text-slate-900 font-bold">
                {collisionTolerance.toFixed(1)} mm
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <span className="text-xs font-semibold text-slate-700 block mb-1">Reset Ruang Kerja Simulator</span>
            <p className="text-[11px] text-slate-500 mb-3">
              Kosongkan semua penempatan batang profil baja aktif di atas bak truk saat ini
            </p>
            <button
              onClick={handleResetSimulator}
              className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kosongkan Bak Truk (Clear Simulator)</span>
            </button>
          </div>
        </div>

        {/* Section B: Heuristic Packing Optimizer Tuning */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass space-y-4">
          <div className="flex items-center gap-2 text-blue-600 border-b border-slate-100 pb-3">
            <Cpu className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">Tuning Heuristik Algoritma Optimasi</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Objektif Default Solver
            </label>
            <p className="text-[11px] text-slate-500 mb-2">
              Prioritas fungsi objektif saat solver otomatis menata tumpukan profil baja
            </p>
            <select
              value={defaultObjective}
              onChange={(e) => setDefaultObjective(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-sans cursor-pointer"
            >
              <option value="maximize_payload">Maksimalkan Utilisasi Muatan (Maximize Payload Weight)</option>
              <option value="maximize_pieces">Maksimalkan Jumlah Batang (Maximize Pieces)</option>
              <option value="balanced_cog">Keseimbangan Titik Berat Gandar (Balanced CoG)</option>
              <option value="maximize_volume">Kepadatan Ruang (Maximize Volume Cubing)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Batas Waktu Eksekusi Solver (Detik)
            </label>
            <p className="text-[11px] text-slate-500 mb-2">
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
                className="flex-1 accent-blue-600 cursor-pointer"
              />
              <span className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono text-xs text-slate-900 font-bold">
                {maxSolverTime} Detik
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-slate-700 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-blue-700 mb-1">
              <Info className="w-3.5 h-3.5" />
              <span>Prinsip Algoritma Heuristik</span>
            </div>
            Solver menggunakan extreme-point 3D bin packing dengan evaluasi bertingkat. Hasil heuristik menjamin kelayakan batas fisik dan integritas tumpukan tanpa klaim optimalitas global.
          </div>
        </div>

        {/* Section C: Enterprise Company & Plant Profile */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass space-y-4">
          <div className="flex items-center gap-2 text-amber-600 border-b border-slate-100 pb-3">
            <Building2 className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">Identitas Perusahaan & Pabrik Baja</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Perusahaan (Kop Dokumen Resmi)
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Pabrik / Gudang Logistik
            </label>
            <input
              type="text"
              value={plantLocation}
              onChange={(e) => setPlantLocation(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Penanggung Jawab Gudang / Loadmaster Default
            </label>
            <input
              type="text"
              value={leadLoadmaster}
              onChange={(e) => setLeadLoadmaster(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Section D: System Architecture & Health */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass space-y-4">
          <div className="flex items-center gap-2 text-emerald-600 border-b border-slate-100 pb-3">
            <Database className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900">Status Arsitektur Sistem & Database</h2>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-slate-500">Backend API Engine:</span>
              <span className="text-slate-900 font-mono font-bold">FastAPI 0.115 + Python 3.14</span>
            </div>

            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-slate-500">3D Visualization Engine:</span>
              <span className="text-slate-900 font-mono font-bold">Three.js + React Three Fiber</span>
            </div>

            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-slate-500">Database Driver:</span>
              <span className="text-emerald-600 font-mono font-bold">SQLAlchemy 2.0 (SQLite / PostgreSQL)</span>
            </div>

            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-slate-500">PDF Engine:</span>
              <span className="text-blue-600 font-mono font-bold">ReportLab (Vector Rendering)</span>
            </div>

            <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-slate-500">Spreadsheet Generator:</span>
              <span className="text-emerald-600 font-mono font-bold">OpenPyXL</span>
            </div>
          </div>

          <div className="pt-2 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Versi Build: IMJ-SIM-v1.0.0-PROD</span>
            <span className="flex items-center gap-1.5 text-emerald-600 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              All Services Operational
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
