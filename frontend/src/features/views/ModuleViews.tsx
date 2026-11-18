import React from 'react';
import { 
  LayoutDashboard, 
  Layers, 
  Truck, 
  History, 
  FileSpreadsheet, 
  Settings as SettingsIcon,
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';
import { NavigationTab } from '../../types';

interface ModuleViewProps {
  tab: NavigationTab;
  onNavigateToSimulator: () => void;
}

export const ModulePlaceholderView: React.FC<ModuleViewProps> = ({ tab, onNavigateToSimulator }) => {
  const meta: Record<string, { title: string; subtitle: string; icon: React.ReactNode; milestone: string }> = {
    dashboard: {
      title: 'Warehouse Operations Dashboard',
      subtitle: 'Fleet overview, loading throughput, active sessions, and cargo analytics',
      icon: <LayoutDashboard className="w-10 h-10 text-cyan-400" />,
      milestone: 'Overview & Analytics',
    },
    products: {
      title: 'Steel Products Master Catalog',
      subtitle: 'Manage SHS, RHS, WF/I-beam, Angle, Channel, Flat Bar, Round Bar and Custom profiles',
      icon: <Layers className="w-10 h-10 text-blue-400" />,
      milestone: 'Milestone 2 (M2) Scope',
    },
    trucks: {
      title: 'Custom Truck Management',
      subtitle: 'Configure custom bed dimensions, tare weight, payload limits, and axle configurations',
      icon: <Truck className="w-10 h-10 text-amber-400" />,
      milestone: 'Milestone 2 (M2) Scope',
    },
    history: {
      title: 'Loading History & Snapshots',
      subtitle: 'Audit past loading sessions, immutable truck/product snapshots, and dispatch logs',
      icon: <History className="w-10 h-10 text-purple-400" />,
      milestone: 'Milestone 7 (M7) Scope',
    },
    reports: {
      title: 'Operational Reports & Dispatch Documents',
      subtitle: 'Generate and export PDF loading manifests, Excel load sheets, and axle certificates',
      icon: <FileSpreadsheet className="w-10 h-10 text-emerald-400" />,
      milestone: 'Milestone 7 (M7) Scope',
    },
    settings: {
      title: 'System & Simulation Settings',
      subtitle: 'Configure snapping increments, coordinate conventions, solver timeout and tolerances',
      icon: <SettingsIcon className="w-10 h-10 text-slate-400" />,
      milestone: 'Milestone 8 (M8) Scope',
    },
  };

  const current = meta[tab] || meta.dashboard;

  return (
    <div className="flex-1 bg-imj-bg p-8 flex flex-col items-center justify-center select-none text-center">
      <div className="bg-[#111827] border border-slate-800 p-8 rounded-xl max-w-lg shadow-2xl flex flex-col items-center">
        <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 mb-4 shadow-inner">
          {current.icon}
        </div>

        <span className="text-[11px] font-semibold tracking-wider text-cyan-400 uppercase bg-cyan-950/40 border border-cyan-800/40 px-2.5 py-0.5 rounded-full mb-2">
          {current.milestone}
        </span>

        <h2 className="text-xl font-bold text-white mb-2">{current.title}</h2>
        <p className="text-xs text-slate-400 mb-6 leading-relaxed max-w-md">{current.subtitle}</p>

        <div className="w-full bg-[#0d1424] rounded-lg p-3 border border-slate-800/80 text-left mb-6 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-emerald-400 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Milestone 1 Foundation Active: API, Database & Design System</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <Clock className="w-4 h-4 shrink-0 text-cyan-400" />
            <span>Dedicated module CRUD will activate in designated milestone.</span>
          </div>
        </div>

        <button
          onClick={onNavigateToSimulator}
          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-5 py-2.5 rounded-lg flex items-center gap-2 shadow-glow-blue transition-all"
        >
          <span>Open 3D Loading Simulator</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

