import React from 'react';
import { Radio } from 'lucide-react';
import { HealthInfo } from '../../types';

interface FooterProps {
  healthInfo?: HealthInfo;
  isBackendConnected: boolean;
  sessionId?: string;
}

export const Footer: React.FC<FooterProps> = ({
  healthInfo,
  isBackendConnected,
  sessionId = 'LS-20261117-001',
}) => {
  return (
    <footer className="h-7 bg-white/95 border-t border-slate-200/80 flex items-center justify-between px-4 text-[11px] text-slate-500 select-none shrink-0 z-30">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            {isBackendConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                isBackendConnected ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </span>
          <span className={`font-semibold ${isBackendConnected ? 'text-slate-800' : 'text-rose-600'}`}>
            {isBackendConnected ? 'System Online' : 'Backend Disconnected'}
          </span>
          {healthInfo && (
            <span className="text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
              DB: {healthInfo.db_dialect} ({healthInfo.database_status})
            </span>
          )}
        </div>

        <span className="text-slate-300">|</span>

        <div>
          <span>Session: </span>
          <span className="text-blue-600 font-mono font-semibold">{sessionId}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-slate-500">
        <Radio className="w-3.5 h-3.5 text-emerald-500" />
        <span>IMJ SteelTrack 3D Loading Simulator</span>
        <span className="text-slate-400 font-mono">v1.0.0</span>
      </div>
    </footer>
  );
};
