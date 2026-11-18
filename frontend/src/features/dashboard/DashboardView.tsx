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
    <div className="flex-1 flex flex-col bg-imj-bg text-imj-text overflow-y-auto select-none p-6 space-y-6">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-blue-950/80 via-[#0d162b] to-slate-900 border border-blue-900/40 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Operasional Gudang Logistik Aktif
            </span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            PT INDO MULTI JAYA STEEL — Pusat Kendali Muatan Truk 3D
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Sistem simulasi pemuatan baja presisi milimeter, optimasi 3D terpadu, verifikasi kepatuhan dimensi batas (Anti-ODOL), dan penerbitan dokumen dispatch resmi.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateTab('simulator')}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow-glow-blue transition-all flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <Box className="w-4 h-4" />
            <span>Mulai Simulasi 3D</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>

      {/* 2. Key Operational Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-imj-panel border border-imj-border rounded-xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Armada Truk Terdaftar</span>
            <div className="text-2xl font-black text-white mt-1 font-mono">{trucks.length}</div>
            <span className="text-[10px] text-cyan-400 mt-0.5 block">Tronton, Fuso & Wingbox</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-950/50 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <TruckIcon className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-imj-panel border border-imj-border rounded-xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Katalog Profil Baja</span>
            <div className="text-2xl font-black text-white mt-1 font-mono">{products.length}</div>
            <span className="text-[10px] text-blue-400 mt-0.5 block">WF, RHS, SHS, Angle, Bar</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-950/50 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-imj-panel border border-imj-border rounded-xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Sesi Pemuatan</span>
            <div className="text-2xl font-black text-white mt-1 font-mono">{sessions.length}</div>
            <span className="text-[10px] text-emerald-400 mt-0.5 block">{completedSessions.length} Terdispatched / {draftSessions.length} Draf</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-950/50 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <History className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-imj-panel border border-imj-border rounded-xl p-4 shadow-lg flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tonase Baja Terdispatched</span>
            <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">
              {(totalTonnageKg / 1000).toFixed(1)} <span className="text-xs font-normal text-slate-400">Ton</span>
            </div>
            <span className="text-[10px] text-slate-400 mt-0.5 block">{totalPiecesDispatched.toLocaleString()} Batang Baja Terkirim</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Scale className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Middle Section: Quick Nav Modules & Compliance Notice */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Launch Cards */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <span>Akses Cepat Modul Utama</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => onNavigateTab('simulator')}
              className="p-5 rounded-xl bg-[#0f172a] border border-slate-800 hover:border-blue-500/60 transition-all cursor-pointer group shadow-md"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-blue-950 border border-blue-600/40 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <Box className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">3D Loading Simulator</h3>
                  <span className="text-[10px] text-slate-400">Penataan Manual & Snapping</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Visualisasikan susunan muatan baja di atas bak truk tronton secara interaktif dengan grid snapping 10/50/100 mm dan collision engine.
              </p>
              <span className="text-xs font-bold text-blue-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Buka Simulator &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('products')}
              className="p-5 rounded-xl bg-[#0f172a] border border-slate-800 hover:border-cyan-500/60 transition-all cursor-pointer group shadow-md"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-600/40 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-600 group-hover:text-white transition-all">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">Master Produk Baja</h3>
                  <span className="text-[10px] text-slate-400">Profil & Bobot Spesifik</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Kelola parameter penampang RHS, SHS, Wide Flange (WF), Besi Siku, UNP, dan As Besi bulat dengan kalkulasi massa presisi.
              </p>
              <span className="text-xs font-bold text-cyan-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Kelola Produk &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('trucks')}
              className="p-5 rounded-xl bg-[#0f172a] border border-slate-800 hover:border-amber-500/60 transition-all cursor-pointer group shadow-md"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-amber-950 border border-amber-600/40 flex items-center justify-center text-amber-400 group-hover:bg-amber-600 group-hover:text-white transition-all">
                  <TruckIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">Armada Truk Kustom</h3>
                  <span className="text-[10px] text-slate-400">Dimensi Bak & Beban Gandar</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Konfigurasi dimensi bak panjang (12m/14m), kapasitas payload maksimal, serta beban gandar untuk kepatuhan tonase jalan raya.
              </p>
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Kelola Truk &rarr;
              </span>
            </div>

            <div
              onClick={() => onNavigateTab('history')}
              className="p-5 rounded-xl bg-[#0f172a] border border-slate-800 hover:border-purple-500/60 transition-all cursor-pointer group shadow-md"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-purple-950 border border-purple-600/40 flex items-center justify-center text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-all">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">Riwayat & Snapshot Imutabel</h3>
                  <span className="text-[10px] text-slate-400">Manifest & Ekspor Dokumen</span>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Periksa seluruh sesi pemuatan yang tersimpan, ekspor manifest resmi format PDF ReportLab dan file kerja Excel logistik.
              </p>
              <span className="text-xs font-bold text-purple-400 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Buka Riwayat &rarr;
              </span>
            </div>
          </div>
        </div>

        {/* Regulatory Compliance & Safety Widget */}
        <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Standar Kepatuhan Fisik (Anti-ODOL)</h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Aplikasi memvalidasi batasan fisik muatan baja secara deterministik demi keselamatan transportasi darat:
            </p>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-200">Batas Envelope Bak: </span>
                  <span className="text-slate-400">Tidak ada batang baja yang menjorok keluar batas panjang, lebar, atau tinggi bak.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-200">Collision & Interpenetrasi: </span>
                  <span className="text-slate-400">Toleransi 0.5 mm AABB 3D memastikan tidak ada baja yang tumpang tindih.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-900/80 border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-200">Kapasitas Payload Bersih: </span>
                  <span className="text-slate-400">Bobot akumulatif tidak melebihi berat muatan izin (JBB/JBKI).</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/40">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-200">Transport Safe: </span>
                  <span className="text-slate-300">Status tetap "Not Assessed" hingga inspeksi pengikatan (ratchet straps) ditandatangani loadmaster.</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Versi Engine: v1.0.0-prod</span>
            <span className="text-emerald-400 font-mono">Status: Terverifikasi</span>
          </div>
        </div>
      </div>

      {/* 4. Recent Loading Sessions Table */}
      <div className="bg-imj-panel border border-imj-border rounded-xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Aktivitas Sesi Pemuatan Terkini</h2>
            <p className="text-xs text-slate-400 mt-0.5">Daftar muatan terbaru yang dibuat oleh operator timbang & logistik</p>
          </div>
          <button
            onClick={() => onNavigateTab('history')}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Lihat Semua Sesi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-slate-400 border-b border-imj-border font-mono text-[11px]">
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
            <tbody className="divide-y divide-slate-800 font-mono">
              {sessions.slice(0, 5).map((s) => {
                const trk = s.truck_snapshot || {};
                const m = s.metrics || {};
                const isCompleted = s.status === 'completed';

                return (
                  <tr key={s.id} className="hover:bg-slate-900/60 transition-colors">
                    <td className="p-3 font-bold text-cyan-400">{s.session_number}</td>
                    <td className="p-3 font-sans text-slate-200">{trk.name || trk.code || '-'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-sans font-bold ${
                        s.mode === 'automatic' ? 'bg-amber-950 text-amber-400 border border-amber-800' : 'bg-blue-950 text-blue-400 border border-blue-800'
                      }`}>
                        {s.mode?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{m.total_pieces || s.items?.length || 0} batang</td>
                    <td className="p-3 text-white font-bold">{(m.total_cargo_mass_kg || 0).toLocaleString()} kg</td>
                    <td className="p-3 text-slate-300">{m.payload_utilization_pct || 0}%</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-bold ${
                        isCompleted ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {isCompleted ? 'COMPLETED' : 'DRAFT'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => onOpenSession(s)}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-sans font-semibold transition-colors cursor-pointer"
                      >
                        Buka di 3D
                      </button>
                    </td>
                  </tr>
                );
              })}
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 font-sans">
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
