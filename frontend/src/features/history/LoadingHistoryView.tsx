import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  History, 
  Search, 
  Truck as TruckIcon, 
  FileText, 
  FileSpreadsheet, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Sparkles,
  Download,
  Filter
} from 'lucide-react';
import { getLoadingSessions, getLoadingSessionReportUrl } from '../../services/api';
import { usePlacementStore } from '../../stores/placementStore';
import { Truck } from '../../types';

interface LoadingHistoryViewProps {
  onOpenSessionInSimulator: (session: any) => void;
  onNavigateToReports: (sessionId?: string) => void;
}

export const LoadingHistoryView: React.FC<LoadingHistoryViewProps> = ({
  onOpenSessionInSimulator,
  onNavigateToReports,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: sessions = [], isLoading, refetch } = useQuery({
    queryKey: ['loading-sessions', statusFilter],
    queryFn: () => getLoadingSessions(statusFilter),
  });

  const filteredSessions = sessions.filter((s) => {
    const term = searchTerm.toLowerCase();
    const sNum = (s.session_number || '').toLowerCase();
    const trkName = (s.truck_snapshot?.name || '').toLowerCase();
    const trkCode = (s.truck_snapshot?.code || '').toLowerCase();
    return sNum.includes(term) || trkName.includes(term) || trkCode.includes(term);
  });

  const totalSessions = sessions.length;
  const completedSessions = sessions.filter((s) => s.status === 'completed').length;
  const totalTonnageKg = sessions
    .filter((s) => s.status === 'completed')
    .reduce((sum, s) => sum + (s.metrics?.total_cargo_mass_kg || 0), 0);

  return (
    <div className="flex-1 flex flex-col bg-imj-bg text-imj-text overflow-hidden select-none">
      {/* 1. Header & Summary Stats */}
      <div className="p-6 bg-imj-panel border-b border-imj-border shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-950/60 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-wide">
                Loading History & Immutable Snapshots
              </h1>
              <p className="text-xs text-slate-400">
                Riwayat sesi muatan, log dispatch armada, dan rekaman historis tanpa risiko perubahan master data
              </p>
            </div>
          </div>

          {/* Quick Aggregate Stats */}
          <div className="flex items-center gap-4">
            <div className="bg-[#131d31] border border-slate-800 rounded-lg px-3 py-1.5 text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Sessions</span>
              <span className="text-base font-bold font-mono text-cyan-400">{totalSessions}</span>
            </div>
            <div className="bg-[#131d31] border border-slate-800 rounded-lg px-3 py-1.5 text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Completed Dispatches</span>
              <span className="text-base font-bold font-mono text-emerald-400">{completedSessions}</span>
            </div>
            <div className="bg-[#131d31] border border-slate-800 rounded-lg px-3 py-1.5 text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Dispatched Tonnage</span>
              <span className="text-base font-bold font-mono text-white">{(totalTonnageKg / 1000).toFixed(1)} tons</span>
            </div>
          </div>
        </div>

        {/* 2. Search & Filter Bar */}
        <div className="flex items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nomor sesi (LS-...), kode truk, atau nama armada..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#0b1220] border border-slate-700/80 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 bg-[#0b1220] p-1 rounded-lg border border-slate-800">
            {['all', 'completed', 'draft', 'optimized'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded text-xs font-semibold uppercase tracking-wider transition-all ${
                  statusFilter === st
                    ? 'bg-blue-600 text-white shadow-glow-blue'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Session List Table */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="text-center py-16 text-slate-400 text-sm">
            Memuat riwayat sesi muatan...
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-16 bg-[#131d31]/50 border border-slate-800 rounded-xl">
            <History className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">Belum ada sesi muatan yang tersimpan</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Buka Loading Simulator untuk merancang penataan baja di atas bak truk dan klik "Save Session".
            </p>
          </div>
        ) : (
          <div className="bg-[#131d31]/80 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#0b1220] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Session Number</th>
                  <th className="py-3 px-4">Truck Fleet</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Items & Mass</th>
                  <th className="py-3 px-4">CoG Balance</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSessions.map((session) => {
                  const trk = session.truck_snapshot || {};
                  const metrics = session.metrics;
                  const cog = metrics?.center_of_gravity;
                  const dateStr = session.created_at
                    ? new Date(session.created_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '-';

                  return (
                    <tr key={session.id} className="hover:bg-slate-800/40 transition-colors">
                      {/* Session Number */}
                      <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                        {session.session_number}
                      </td>

                      {/* Truck Fleet */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{trk.name || 'Custom Truck'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {trk.bed_length_mm} × {trk.bed_width_mm} mm | Max: {trk.max_payload_kg?.toLocaleString()} kg
                        </div>
                      </td>

                      {/* Mode */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          session.mode === 'automatic'
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-600/40'
                            : 'bg-blue-950/60 text-blue-300 border border-blue-600/40'
                        }`}>
                          {session.mode === 'automatic' && <Sparkles className="w-3 h-3" />}
                          {session.mode}
                        </span>
                      </td>

                      {/* Items & Mass */}
                      <td className="py-3 px-4 text-right font-mono">
                        <div className="font-bold text-white">
                          {metrics?.total_cargo_mass_kg?.toLocaleString() || 0} kg
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {metrics?.total_pieces || session.items?.length || 0} pcs ({metrics?.payload_utilization_pct || 0}% payload)
                        </div>
                      </td>

                      {/* CoG Balance */}
                      <td className="py-3 px-4 font-mono text-[11px]">
                        {cog ? (
                          <>
                            <div className="text-amber-300 font-semibold">X: {cog.x_mm} mm</div>
                            <div className="text-slate-400 text-[10px]">{cog.longitudinal_balance_pct}% Long. | {cog.lateral_balance_pct}% Lat.</div>
                          </>
                        ) : (
                          <span className="text-slate-500">-</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          session.status === 'completed'
                            ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}>
                          {session.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                          {session.status}
                        </span>
                      </td>

                      {/* Created Date */}
                      <td className="py-3 px-4 text-slate-300 text-[11px] font-mono">
                        {dateStr}
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onOpenSessionInSimulator(session)}
                            title="Buka di 3D Simulator"
                            className="p-1.5 bg-blue-600/20 hover:bg-blue-600 text-cyan-300 hover:text-white rounded border border-blue-500/30 transition-all"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>

                          <a
                            href={getLoadingSessionReportUrl(session.id, 'pdf')}
                            download
                            title="Unduh Manifest PDF"
                            className="p-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white rounded border border-rose-500/30 transition-all"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </a>

                          <a
                            href={getLoadingSessionReportUrl(session.id, 'xlsx')}
                            download
                            title="Unduh Excel Load Sheet"
                            className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded border border-emerald-500/30 transition-all"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
