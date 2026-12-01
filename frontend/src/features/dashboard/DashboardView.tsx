import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  LayoutDashboard, 
  Truck as TruckIcon, 
  Layers, 
  History, 
  FileSpreadsheet, 
  Box, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  ArrowRight,
  ShieldCheck,
  Scale,
  Sparkles
} from 'lucide-react';
import { getTrucks, getProducts, getLoadingSessions } from '../../services/api';
import { NavigationTab } from '../../types';

interface DashboardViewProps {
  onNavigateTab: (tab: NavigationTab) => void;
  onOpenSession: (session: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab, onOpenSession }) => {
  const { data: trucks = [] } = useQuery({
    queryKey: ['trucks'],
    queryFn: () => getTrucks(),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProducts(),
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['loading-sessions'],
    queryFn: () => getLoadingSessions(),
  });

  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const draftSessions = sessions.filter((s) => s.status === 'draft');
  const totalTonnageKg = completedSessions.reduce(
    (sum, s) => sum + (s.metrics?.total_cargo_mass_kg || 0),
    0
  );
  const totalPiecesDispatched = completedSessions.reduce(
    (sum, s) => sum + (s.metrics?.total_pieces || 0),
    0
  );

  return (
    <div className="flex-1 flex flex-col bg-imj-bg text-slate-900 overflow-y-auto select-none p-6 space-y-6">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 rounded-2xl p-6 shadow-glass flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-white">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
              Operasional Gudang Logistik Aktif
            </span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            PT INDO MULTI JAYA STEEL — Pusat Kendali Muatan Truk 3D
          </h1>
          <p className="text-xs text-blue-100/90 mt-1 max-w-2xl leading-relaxed">
            Sistem simulasi pemuatan baja presisi milimeter, optimasi 3D terpadu, verifikasi kepatuhan dimensi batas (Anti-ODOL), dan penerbitan dokumen dispatch resmi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateTab('simulator')}
            className="px-5 py-2.5 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Box className="w-4 h-4" />
            <span>Mulai Simulasi 3D</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>

      {/* 2. Key Operational Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-glass flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Armada Truk Terdaftar</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-mono">{trucks.length}</div>
            <span className="text-[10px] text-blue-600 font-semibold mt-0.5 block">Tronton, Fuso & Wingbox</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
            <TruckIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-glass flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Katalog Profil Baja</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-mono">{products.length}</div>
            <span className="text-[10px] text-blue-600 font-semibold mt-0.5 block">WF, RHS, SHS, Angle, Bar</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-glass flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Sesi Pemuatan</span>
            <div className="text-2xl font-black text-slate-900 mt-1 font-mono">{sessions.length}</div>
            <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">{completedSessions.length} Terdispatched / {draftSessions.length} Draf</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
            <History className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-glass flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tonase Baja Terdispatched</span>
            <div className="text-2xl font-black text-emerald-600 mt-1 font-mono">
              {(totalTonnageKg / 1000).toFixed(1)} <span className="text-xs font-normal text-slate-500">Ton</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">{totalPiecesDispatched.toLocaleString()} Batang Baja Terkirim</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <Scale className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Middle Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
            <span>Akses Cepat Modul Utama</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => onNavigateTab('simulator')}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-400 transition-all cursor-pointer group shadow-glass"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <Box className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">3D Loading Simulator</h3>
                  <span className="text-[10px] text-slate-500">Penataan Manual & Snapping</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">
                Visualisasikan susunan muatan baja di atas bak truk tronton secara interaktif dengan grid snapping 10/50/100 mm dan collision engine.
              </p>
              <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Buka Simulator &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('products')}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-sky-400 transition-all cursor-pointer group shadow-glass"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-all">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-sky-600 transition-colors">Master Produk Baja</h3>
                  <span className="text-[10px] text-slate-500">Profil & Bobot Spesifik</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">
                Kelola parameter penampang RHS, SHS, Wide Flange (WF), Besi Siku, UNP, dan As Besi bulat dengan kalkulasi massa presisi.
              </p>
              <span className="text-xs font-bold text-sky-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Kelola Produk &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('trucks')}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-400 transition-all cursor-pointer group shadow-glass"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all">
                  <TruckIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-600 transition-colors">Armada Truk Kustom</h3>
                  <span className="text-[10px] text-slate-500">Dimensi Bak & Beban Gandar</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">
                Konfigurasi dimensi bak panjang (12m/14m), kapasitas payload maksimal, serta beban gandar untuk kepatuhan tonase jalan raya.
              </p>
              <span className="text-xs font-bold text-amber-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Kelola Truk &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('history')}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-400 transition-all cursor-pointer group shadow-glass"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Riwayat & Snapshot Imutabel</h3>
                  <span className="text-[10px] text-slate-500">Manifest & Ekspor Dokumen</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed mb-3">
                Periksa seluruh sesi pemuatan yang tersimpan, ekspor manifest resmi format PDF ReportLab dan file kerja Excel logistik.
              </p>
              <span className="text-xs font-bold text-indigo-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Buka Riwayat &rarr;
              </span>
            </div>
          </div>
        </div>

        {/* Regulatory Compliance & Safety Widget */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Standar Kepatuhan Fisik (Anti-ODOL)</h2>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              Aplikasi memvalidasi batasan fisik muatan baja secara deterministik demi keselamatan transportasi darat:
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800">Batas Envelope Bak: </span>
                  <span className="text-slate-500">Tidak ada batang baja yang menjorok keluar batas panjang, lebar, atau tinggi bak.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800">Collision & Interpenetrasi: </span>
                  <span className="text-slate-500">Toleransi 0.5 mm AABB 3D memastikan tidak ada baja yang tumpang tindih.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-800">Kapasitas Payload Bersih: </span>
                  <span className="text-slate-500">Bobot akumulatif tidak melebihi berat muatan izin (JBB/JBKI).</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-900">Transport Safe: </span>
                  <span className="text-amber-800">Status tetap "Not Assessed" hingga inspeksi pengikatan (ratchet straps) ditandatangani loadmaster.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Versi Engine: v1.0.0-prod</span>
            <span className="text-emerald-600 font-mono font-bold">Status: Terverifikasi</span>
          </div>
        </div>
      </div>

      {/* 4. Recent Loading Sessions Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-glass">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Aktivitas Sesi Pemuatan Terkini</h2>
            <p className="text-xs text-slate-500 mt-0.5">Daftar muatan terbaru yang dibuat oleh operator timbang & logistik</p>
          </div>
          <button
            onClick={() => onNavigateTab('history')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Lihat Semua Sesi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-mono text-[11px]">
                <th className="p-3">NOMOR SESI</th>
                <th className="p-3">ARMADA TRUK</th>
                <th className="p-3">MODE</th>
                <th className="p-3">TOTAL BATANG</th>
                <th className="p-3">TOTAL MASSA</th>
                <th className="p-3">UTILISASI</th>
                <th className="p-3">STATUS</th>
                <th className="p-3 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {sessions.slice(0, 5).map((s) => {
                const trk = s.truck_snapshot || {};
                const m = s.metrics || {};
                const isCompleted = s.status === 'completed';

                return (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-bold text-blue-600">{s.session_number}</td>
                    <td className="p-3 font-sans text-slate-800 font-medium">{trk.name || trk.code || '-'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                        s.mode === 'automatic' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}>
                        {s.mode?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-slate-700">{m.total_pieces || s.items?.length || 0} batang</td>
                    <td className="p-3 text-slate-900 font-bold">{(m.total_cargo_mass_kg || 0).toLocaleString()} kg</td>
                    <td className="p-3 text-slate-700">{m.payload_utilization_pct || 0}%</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-bold ${
                        isCompleted ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {isCompleted ? 'COMPLETED' : 'DRAFT'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => onOpenSession(s)}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                      >
                        Buka di 3D
                      </button>
                    </td>
                  </tr>
                );
              })}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-sans">
                    Belum ada sesi pemuatan. Mulai dengan membuat sesi di Simulator 3D.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
