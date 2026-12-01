import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Box,
  Layers,
  Truck,
  History,
  FileSpreadsheet,
  Settings as SettingsIcon,
  ChevronDown,
  MapPin,
  Bell,
} from 'lucide-react';
import { NavigationTab } from '../../types';

interface NavbarProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onTabChange }) => {
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const navItems: { id: NavigationTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'simulator', label: 'Loading Simulator', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'products', label: 'Steel Products', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'trucks', label: 'Truck Fleet', icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'history', label: 'History', icon: <History className="w-3.5 h-3.5" /> },
    { id: 'reports', label: 'Reports', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="h-14 bg-white/95 backdrop-blur-xl border-b border-slate-200/80 flex items-center justify-between px-4 select-none shrink-0 z-30 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
      {/* Left: Clean Brand Identity */}
      <div className="flex items-center gap-3">
        <div
          onClick={() => onTabChange('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white flex items-center justify-center shadow-glow-blue font-black text-sm tracking-tight">
            <Box className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-slate-900">IMJ SteelTrack</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 border border-blue-100">
                3D
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-medium leading-tight">
              PT. Indo Multi Jaya Steel
            </span>
          </div>
        </div>
      </div>

      {/* Center: Floating Pill Navigation */}
      <nav className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Site Pill, Live Indicator & User Profile */}
      <div className="flex items-center gap-2.5">
        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold">
            BAY-01
          </span>
          <MapPin className="w-3 h-3 text-slate-400" />
          <span className="text-slate-700 font-semibold">Cilegon Steel Yard</span>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Live {clockText}</span>
        </div>

        <button
          type="button"
          title="Notifications"
          className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 transition-colors"
        >
          <Bell className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 cursor-pointer hover:opacity-90">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
            FI
          </div>
          <div className="hidden md:flex flex-col text-left">
            <span className="text-xs font-semibold text-slate-900 leading-tight">Fahrezi Isnaen</span>
            <span className="text-[10px] text-slate-500 leading-tight">Warehouse Admin</span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </div>
      </div>
    </header>
  );
};
