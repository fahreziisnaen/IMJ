import React from 'react';
import { Activity, Radio } from 'lucide-react';
import { HealthInfo } from '../../types';

interface FooterProps {
  healthInfo?: HealthInfo;
  isBackendConnected: boolean;
  sessionId?: string;
}

export const Footer: React.FC<FooterProps> = ({ 
  healthInfo, 
  isBackendConnected, 
  sessionId = 'LS-20261117-001' 
}) => {
  return (
    <footer className="h-7 bg-imj-panel border-t border-imj-border flex items-center justify-between px-4 text-[11px] text-slate-400 select-none shrink-0 z-30">
      {/* Left: System status and session information */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            {isBackendConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isBackendConnected ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            ></span>
          </span>
          <span className={`font-medium ${isBackendConnected ? 'text-slate-200' : 'text-red-400'}`}>
            {isBackendConnected ? 'System Online' : 'Backend Disconnected'}
          </span>
          {healthInfo && (
            <span className="text-[10px] text-slate-500 bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700/50">
              DB: {healthInfo.db_dialect} ({healthInfo.database_status})
            </span>
          )}
        </div>

        <span className="text-slate-600">|</span>

        <div>
          <span>Last Update: </span>
          <span className="text-slate-300 font-mono">17 Nov 2026, 14:32:18</span>
        </div>

        <span className="text-slate-600">|</span>

        <div>
          <span>Session: </span>
          <span className="text-cyan-400 font-mono font-medium">{sessionId}</span>
        </div>
      </div>

      {/* Right: Branding and version */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Powered by IMJ Steel Loading Simulator</span>
          <span className="text-slate-300 font-semibold">v1.0.0</span>
        </div>
      </div>
    </footer>
  );
};

