import React from 'react';
import { 
  LayoutDashboard, 
  Box, 
  Layers, 
  Truck, 
  History, 
  FileSpreadsheet, 
  Settings as SettingsIcon,
  ChevronDown
} from 'lucide-react';
import { NavigationTab } from '../../types';

interface NavbarProps {
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onTabChange }) => {
  const navItems: { id: NavigationTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'simulator', label: 'Loading Simulator', icon: <Box className="w-4 h-4" /> },
    { id: 'products', label: 'Steel Products', icon: <Layers className="w-4 h-4" /> },
    { id: 'trucks', label: 'Truck Management', icon: <Truck className="w-4 h-4" /> },
    { id: 'history', label: 'Loading History', icon: <History className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <header className="h-14 bg-imj-panel border-b border-imj-border flex items-center justify-between px-4 select-none shrink-0 z-30">
      {/* Left: Brand Identity */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          {/* Stylized IMJ Steel Brand Logo */}
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-6 bg-cyan-400 rounded-sm transform -skew-x-12"></div>
            <div className="w-1.5 h-6 bg-blue-500 rounded-sm transform -skew-x-12"></div>
            <div className="w-1.5 h-6 bg-blue-600 rounded-sm transform -skew-x-12"></div>
            <span className="font-black text-xl tracking-wider text-white ml-1">IMJ</span>
          </div>
          <div className="h-7 w-[1px] bg-imj-border mx-1"></div>
          <div className="flex flex-col">
            <span className="text-[11px] font-bold tracking-wider text-slate-100 uppercase leading-tight">
              PT. INDO MULTI JAYA STEEL
            </span>
            <span className="text-[9px] text-cyan-400 tracking-wide font-medium leading-tight">
              Steel for a Stronger Tomorrow
            </span>
          </div>
        </div>
      </div>

      {/* Center: Module Navigation */}
      <nav className="flex items-center gap-1">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-glow-blue font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: User Menu */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2.5 pl-3 border-l border-imj-border cursor-pointer hover:opacity-90">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center border border-blue-400/40 shadow-sm">
            FI
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xs font-medium text-white leading-tight">Fahrezi Isnaen</span>
            <span className="text-[10px] text-slate-400 leading-tight">Warehouse Admin</span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </div>
      </div>
    </header>
  );
};

