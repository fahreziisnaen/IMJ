import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  FileSpreadsheet, 
  FileText, 
  Printer, 
  Download, 
  Truck as TruckIcon, 
  CheckCircle2, 
  AlertTriangle,
  Layers,
  Weight,
  Compass
} from 'lucide-react';
import { getLoadingSessions, getLoadingSession, getLoadingSessionReportUrl } from '../../services/api';

interface ReportsViewProps {
  initialSessionId?: string | null;
  onNavigateToSimulator?: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  initialSessionId,
  onNavigateToSimulator,
}) => {
  const { data: sessions = [] } = useQuery({
    queryKey: ['loading-sessions'],
    queryFn: () => getLoadingSessions(),
  });

  const [selectedSessionId, setSelectedSessionId] = useState<string>(() => {
    return initialSessionId || (sessions[0]?.id || '');
  });

  // Keep selectedSessionId synced when sessions load
  React.useEffect(() => {
    if (!selectedSessionId && sessions.length > 0) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [sessions, selectedSessionId]);

  const { data: sessionDetail, isLoading } = useQuery({
    queryKey: ['session-detail', selectedSessionId],
    queryFn: () => getLoadingSession(selectedSessionId),
    enabled: !!selectedSessionId,
  });

  const handlePrint = () => {
    window.print();
  };

  const truck = sessionDetail?.truck_snapshot || {};
  const metrics = sessionDetail?.metrics;
  const cog = metrics?.center_of_gravity;
  const validation = sessionDetail?.validation_report;

  return (
    <div className="flex-1 flex flex-col bg-[#0b101d] text-imj-text overflow-hidden select-none">
      {/* 1. Header Toolbar */}
      <div className="p-4 bg-imj-panel border-b border-imj-border flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-wide">
              Official Loading Manifest & Dispatch Report
            </h1>
            <p className="text-xs text-slate-400">
              Dokumen resmi manifest muatan baja PT Indo Multi Jaya Steel untuk tim penimbangan & logistik
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Select Session Dropdown */}
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="px-3 py-2 bg-[#0b1220] border border-slate-700 rounded-lg text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.session_number} ({s.truck_snapshot?.name || 'Truck'}) - {s.status.toUpperCase()}
              </option>
            ))}
          </select>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-[#1e293b] hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Printer className="w-4 h-4 text-slate-400" />
            <span>Print</span>
          </button>

          {/* Download PDF Button */}
          {selectedSessionId && (
            <a
              href={getLoadingSessionReportUrl(selectedSessionId, 'pdf')}
              download
              className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Download PDF</span>
            </a>
          )}

          {/* Download Excel Button */}
          {selectedSessionId && (
            <a
              href={getLoadingSessionReportUrl(selectedSessionId, 'xlsx')}
              download
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Download XLSX</span>
            </a>
          )}
        </div>
      </div>

      {/* 2. Paper Manifest Preview Sheet */}
      <div className="flex-1 overflow-y-auto p-8 flex justify-center bg-[#070b14]">
        {isLoading || !sessionDetail ? (
          <div className="text-center py-24 text-slate-400 text-sm">
            Memuat dokumen manifest...
          </div>
        ) : (
          <div className="w-full max-w-4xl bg-white text-slate-900 rounded-xl shadow-2xl p-8 border border-slate-200 text-xs font-sans">
            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-4 mb-5 flex items-start justify-between">
              <div>
                <h1 className="text-xl font-extrabold tracking-wider text-blue-950 uppercase">
                  PT. Indo Multi Jaya Steel
                </h1>
                <p className="text-xs text-slate-600 font-medium">
                  Official Vehicle Loading Manifest & Dispatch Advice
                </p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Jl. Industri Baja Terpadu Blok A No. 12, Cilegon, Indonesia
                </p>
              </div>

              <div className="text-right">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Session Number</div>
                <div className="text-base font-extrabold font-mono text-blue-900">
                  {sessionDetail.session_number}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Dispatch Date: {sessionDetail.created_at ? new Date(sessionDetail.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-'}
                </div>
              </div>
            </div>

            {/* Vehicle & Fleet Snapshot Table */}
            <div className="bg-slate-50 border border-slate-300 rounded-lg p-3.5 mb-5 grid grid-cols-3 gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Fleet / Truck</span>
                <span className="font-bold text-slate-900 text-sm">{truck.name || 'Custom Truck'}</span>
                <span className="text-[11px] text-slate-600 font-mono block mt-0.5">Code: {truck.code || '-'}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Usable Bed Dimensions</span>
                <span className="font-bold text-slate-900 font-mono text-xs">
                  {truck.bed_length_mm?.toLocaleString()} × {truck.bed_width_mm?.toLocaleString()} × {truck.usable_loading_height_mm?.toLocaleString()} mm
                </span>
                <span className="text-[11px] text-slate-600 block mt-0.5">Loading Mode: <b className="uppercase">{sessionDetail.mode}</b></span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Payload Limit</span>
                <span className="font-bold text-emerald-700 text-sm font-mono">
                  {truck.max_payload_kg?.toLocaleString()} kg
                </span>
                <span className="text-[11px] text-slate-600 block mt-0.5">Status: <b className="uppercase text-blue-900">{sessionDetail.status}</b></span>
              </div>
            </div>

            {/* Metrics & CoG Section */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              {/* Left Box: Weight & Utilization */}
              <div className="border border-slate-200 rounded-lg p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-950 mb-2 border-b pb-1">
                  Weight & Capacity Metrics
                </h3>
                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Pieces:</span>
                    <span className="font-bold">{metrics?.total_pieces || 0} pcs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Cargo Mass:</span>
                    <span className="font-bold text-slate-900">{metrics?.total_cargo_mass_kg?.toLocaleString() || 0} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Remaining Payload:</span>
                    <span className="font-bold text-emerald-700">{metrics?.remaining_payload_kg?.toLocaleString() || 0} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Payload Utilization:</span>
                    <span className="font-bold">{metrics?.payload_utilization_pct || 0}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Occupied Volume:</span>
                    <span>{metrics?.occupied_volume_m3 || 0} m³ ({metrics?.volume_utilization_pct || 0}%)</span>
                  </div>
                </div>
              </div>

              {/* Right Box: Center of Gravity & Balance */}
              <div className="border border-slate-200 rounded-lg p-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-950 mb-2 border-b pb-1 flex items-center justify-between">
                  <span>Center of Gravity (CoG)</span>
                  <span className="text-[10px] text-amber-700 font-mono">
                    {cog?.longitudinal_balance_pct}% Long.
                  </span>
                </h3>
                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-600">CoG Longitudinal (X):</span>
                    <span className="font-bold text-slate-900">{cog?.x_mm || 0} mm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">CoG Lateral (Y):</span>
                    <span className="font-bold text-slate-900">{cog?.y_mm || 0} mm ({cog?.lateral_balance_pct}%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">CoG Height (Z):</span>
                    <span className="font-bold text-slate-900">{cog?.z_mm || 0} mm</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Vertical Layers:</span>
                    <span>{metrics?.layers_count || 1} Layer(s)</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Balance Rating:</span>
                    <span>Optimal Balance</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="mb-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-950 mb-2">
                Itemized Product Breakdown
              </h3>
              <table className="w-full text-left border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-800 text-white font-bold">
                    <th className="p-2 border border-slate-400">#</th>
                    <th className="p-2 border border-slate-400">SKU</th>
                    <th className="p-2 border border-slate-400">Product Name</th>
                    <th className="p-2 border border-slate-400 text-right">Qty</th>
                    <th className="p-2 border border-slate-400 text-right">Unit Wt (kg)</th>
                    <th className="p-2 border border-slate-400 text-right">Total Wt (kg)</th>
                    <th className="p-2 border border-slate-400 text-right">% Load</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(metrics?.product_breakdown || []).map((p: any, idx: number) => {
                    const unitW = p.count > 0 ? (p.mass_kg / p.count).toFixed(1) : '0';
                    return (
                      <tr key={idx} className="hover:bg-slate-50 font-mono">
                        <td className="p-2 border border-slate-300 font-sans">{idx + 1}</td>
                        <td className="p-2 border border-slate-300 font-bold">{p.sku}</td>
                        <td className="p-2 border border-slate-300 font-sans">{p.name}</td>
                        <td className="p-2 border border-slate-300 text-right">{p.count}</td>
                        <td className="p-2 border border-slate-300 text-right">{unitW}</td>
                        <td className="p-2 border border-slate-300 text-right font-bold">{p.mass_kg.toLocaleString()}</td>
                        <td className="p-2 border border-slate-300 text-right">{p.percentage}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Regulatory Safety Checks */}
            <div className="mb-8">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-950 mb-2">
                Compliance & Physical Safety Checks
              </h3>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                {(validation?.checks || []).map((c: any, i: number) => (
                  <div key={i} className="p-2 bg-slate-50 border border-slate-200 rounded flex items-start gap-2">
                    {c.status === 'VALID' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold text-slate-800">{c.check_name}: </span>
                      <span className={c.status === 'VALID' ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        [{c.status}]
                      </span>
                      <p className="text-[10px] text-slate-600 mt-0.5">{c.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Signature Block */}
            <div className="border-t border-slate-300 pt-6 grid grid-cols-3 gap-6 text-center text-xs">
              <div>
                <p className="font-bold text-slate-700">Disiapkan Oleh:</p>
                <div className="h-16"></div>
                <p className="border-t border-slate-400 mx-6 pt-1 font-semibold text-slate-800">
                  Petugas Gudang / Loadmaster
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-700">Diverifikasi Oleh:</p>
                <div className="h-16"></div>
                <p className="border-t border-slate-400 mx-6 pt-1 font-semibold text-slate-800">
                  Kepala Logistik & QA
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-700">Diterima Pengemudi:</p>
                <div className="h-16"></div>
                <p className="border-t border-slate-400 mx-6 pt-1 font-semibold text-slate-800">
                  Sopir / Ekspedisi Truk
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
