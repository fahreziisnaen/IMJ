import React, { useState } from 'react';
import { Layers, Search, Filter, Plus, ChevronDown } from 'lucide-react';
import { Product, ProfileType } from '../../types';

interface ProductCatalogPanelProps {
  onSelectProduct?: (product: Product) => void;
  selectedProductId?: string;
}

// Sample demonstration catalog matching the reference dashboard
const DEMO_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    sku: 'RHS-505023',
    name: 'RHS 50x50x2.3',
    profile_type: 'RHS',
    length_mm: 6000,
    weight_per_piece_kg: 14.2,
    stock_qty: 120,
    display_color: '#3b82f6',
    is_active: true,
  },
  {
    id: 'prod-2',
    sku: 'RHS-757523',
    name: 'RHS 75x75x2.3',
    profile_type: 'RHS',
    length_mm: 6000,
    weight_per_piece_kg: 20.5,
    stock_qty: 80,
    display_color: '#60a5fa',
    is_active: true,
  },
  {
    id: 'prod-3',
    sku: 'WF-1507557',
    name: 'WF 150x75x5x7',
    profile_type: 'WF',
    length_mm: 12000,
    weight_per_piece_kg: 95.0,
    stock_qty: 60,
    display_color: '#f97316',
    is_active: true,
  },
  {
    id: 'prod-4',
    sku: 'ANG-40404',
    name: 'Angle 40x40x4',
    profile_type: 'ANGLE',
    length_mm: 6000,
    weight_per_piece_kg: 11.6,
    stock_qty: 200,
    display_color: '#a855f7',
    is_active: true,
  },
  {
    id: 'prod-5',
    sku: 'FLT-506',
    name: 'Flat Bar 50x6',
    profile_type: 'FLAT_BAR',
    length_mm: 6000,
    weight_per_piece_kg: 23.5,
    stock_qty: 150,
    display_color: '#10b981',
    is_active: true,
  },
  {
    id: 'prod-6',
    sku: 'RND-16',
    name: 'Round Bar Ø16',
    profile_type: 'ROUND_BAR',
    length_mm: 6000,
    weight_per_piece_kg: 14.2,
    stock_qty: 300,
    display_color: '#94a3b8',
    is_active: true,
  },
];

// Profile Thumbnail Component rendering 3D isometric representation
const ProfileThumbnail: React.FC<{ type: ProfileType }> = ({ type }) => {
  switch (type) {
    case 'RHS':
    case 'SHS':
      return (
        <svg viewBox="0 0 54 44" className="w-12 h-10 shrink-0">
          {/* Isometric Square / Rect Tube with hollow hole */}
          <polygon points="12,14 36,4 46,9 22,19" fill="#94a3b8" />
          <polygon points="12,14 22,19 22,38 12,33" fill="#cbd5e1" />
          <polygon points="22,19 46,9 46,28 22,38" fill="#64748b" />
          {/* Hollow inner hole */}
          <polygon points="15,18 20,20.5 20,33 15,30.5" fill="#1e293b" />
          <polygon points="20,20.5 42,11.5 42,24 20,33" fill="#0f172a" />
        </svg>
      );
    case 'WF':
    case 'I_BEAM':
      return (
        <svg viewBox="0 0 54 44" className="w-12 h-10 shrink-0">
          {/* Top flange */}
          <polygon points="8,10 32,2 44,7 20,15" fill="#94a3b8" />
          {/* Web */}
          <polygon points="13,15 15,15 15,30 13,30" fill="#cbd5e1" />
          <polygon points="15,15 39,7 39,22 15,30" fill="#64748b" />
          {/* Bottom flange */}
          <polygon points="8,30 32,22 44,27 20,35" fill="#475569" />
          <polygon points="8,30 20,35 20,38 8,33" fill="#94a3b8" />
        </svg>
      );
    case 'ANGLE':
      return (
        <svg viewBox="0 0 54 44" className="w-12 h-10 shrink-0">
          {/* Vertical leg */}
          <polygon points="10,8 14,6 14,32 10,34" fill="#cbd5e1" />
          <polygon points="14,6 38,1 38,27 14,32" fill="#64748b" />
          {/* Horizontal leg */}
          <polygon points="10,34 26,38 50,30 34,26" fill="#94a3b8" />
        </svg>
      );
    case 'FLAT_BAR':
      return (
        <svg viewBox="0 0 54 44" className="w-12 h-10 shrink-0">
          <polygon points="6,18 36,8 48,12 18,22" fill="#cbd5e1" />
          <polygon points="6,18 18,22 18,28 6,24" fill="#94a3b8" />
          <polygon points="18,22 48,12 48,18 18,28" fill="#64748b" />
        </svg>
      );
    case 'ROUND_BAR':
      return (
        <svg viewBox="0 0 54 44" className="w-12 h-10 shrink-0">
          {/* Front ellipse */}
          <ellipse cx="14" cy="24" rx="8" ry="12" fill="#cbd5e1" />
          {/* Cylinder side */}
          <path d="M14,12 L40,5 C44,5 48,8 48,17 C48,26 44,29 40,29 L14,36 Z" fill="#64748b" />
          {/* Back cap */}
          <ellipse cx="40" cy="17" rx="6" ry="12" fill="#94a3b8" />
        </svg>
      );
    default:
      return <Layers className="w-8 h-8 text-cyan-400" />;
  }
};

export const ProductCatalogPanel: React.FC<ProductCatalogPanelProps> = ({
  onSelectProduct,
  selectedProductId = 'prod-1',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'hollow' | 'beam' | 'angle' | 'bar'>('all');

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'hollow', label: 'Hollow' },
    { id: 'beam', label: 'Beam' },
    { id: 'angle', label: 'Angle' },
    { id: 'bar', label: 'Bar' },
  ];

  const filteredProducts = DEMO_PRODUCTS.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    if (activeFilter === 'all') return true;
    if (activeFilter === 'hollow') return product.profile_type === 'RHS' || product.profile_type === 'SHS';
    if (activeFilter === 'beam') return product.profile_type === 'WF' || product.profile_type === 'I_BEAM';
    if (activeFilter === 'angle') return product.profile_type === 'ANGLE';
    if (activeFilter === 'bar') return product.profile_type === 'FLAT_BAR' || product.profile_type === 'ROUND_BAR';
    return true;
  });

  return (
    <aside className="w-72 bg-imj-panel/95 border-r border-imj-border flex flex-col shrink-0 select-none z-20 overflow-hidden">
      {/* Panel Header */}
      <div className="p-3 border-b border-imj-border">
        <div className="flex items-center gap-2 mb-2.5">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-white tracking-wide">Steel Products</h2>
        </div>

        {/* Search Input with Filter Icon */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product... (e.g. RHS 50)"
            className="w-full bg-[#111927] border border-slate-700/80 rounded-md py-1.5 pl-8 pr-7 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
          <button className="absolute right-2 text-slate-400 hover:text-slate-200">
            <Filter className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1 mt-2.5">
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id as typeof activeFilter)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-[#162032] text-slate-400 hover:text-slate-200 hover:bg-[#1e2b44]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filteredProducts.map((product) => {
          const isSelected = selectedProductId === product.id;
          return (
            <div
              key={product.id}
              onClick={() => onSelectProduct?.(product)}
              className={`p-2 rounded-lg cursor-pointer transition-all flex items-center gap-3 border ${
                isSelected
                  ? 'bg-blue-950/40 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.35)]'
                  : 'bg-[#131d31]/80 border-slate-800/80 hover:bg-[#18243c] hover:border-slate-700'
              }`}
            >
              {/* 3D Profile Isometric Thumbnail */}
              <div className="bg-[#0b1220] p-1 rounded-md border border-slate-800 flex items-center justify-center">
                <ProfileThumbnail type={product.profile_type} />
              </div>

              {/* Product Specs */}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-100 truncate">{product.name}</div>
                <div className="text-[11px] text-slate-400 leading-tight">
                  {product.length_mm.toLocaleString()} mm • {product.weight_per_piece_kg} kg/pc
                </div>
                <div className="text-[10px] text-cyan-400 font-medium mt-0.5">
                  Stock: <span className="font-semibold">{product.stock_qty}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Action: Add Custom Product */}
      <div className="p-2.5 border-t border-imj-border bg-imj-panel/90">
        <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 rounded-md flex items-center justify-center gap-2 shadow-glow-blue transition-colors">
          <Plus className="w-4 h-4" />
          <span>Add Custom Product</span>
        </button>
      </div>
    </aside>
  );
};

