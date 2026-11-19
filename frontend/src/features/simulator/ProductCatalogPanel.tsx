import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layers, Search, Filter, Plus, Eye, PlusCircle } from 'lucide-react';
import { getProducts } from '../../services/api';
import { Product, ProfileType } from '../../types';
import { usePlacementStore } from '../../stores/placementStore';

interface ProductCatalogPanelProps {
  onSelectProduct?: (product: Product) => void;
  selectedProductId?: string;
  onOpenAddProductModal?: () => void;
  onInspectProduct?: (product: Product) => void;
}

const PRODUCT_THUMBNAILS: Record<string, string> = {
  'RHS-505023': '/assets/products/rhs50.png',
  'RHS-757523': '/assets/products/rhs75.png',
  'WF-1507557': '/assets/products/wf150.png',
  'WF-200100558': '/assets/products/wf150.png',
  'ANG-40404': '/assets/products/angle40.png',
  'FB-506': '/assets/products/flatbar.png',
  'RB-16': '/assets/products/roundbar.png',
};

const TYPE_THUMBNAILS: Record<string, string> = {
  RHS: '/assets/products/rhs50.png',
  SHS: '/assets/products/rhs50.png',
  WF: '/assets/products/wf150.png',
  I_BEAM: '/assets/products/wf150.png',
  ANGLE: '/assets/products/angle40.png',
  FLAT_BAR: '/assets/products/flatbar.png',
  SQUARE_BAR: '/assets/products/flatbar.png',
  ROUND_BAR: '/assets/products/roundbar.png',
};

const ProfileThumbnail: React.FC<{ sku?: string; type: ProfileType }> = ({ sku, type }) => {
  const imgSrc = (sku && PRODUCT_THUMBNAILS[sku]) || TYPE_THUMBNAILS[type];
  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt={sku || type}
        className="w-14 h-9 object-contain shrink-0 rounded"
      />
    );
  }
  return <Layers className="w-8 h-8 text-cyan-400" />;
};

export const ProductCatalogPanel: React.FC<ProductCatalogPanelProps> = ({
  onSelectProduct,
  selectedProductId,
  onOpenAddProductModal,
  onInspectProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'hollow' | 'beam' | 'angle' | 'bar'>('all');
  const { setCandidateProduct, candidateProduct, placedItems } = usePlacementStore();

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'hollow', label: 'Hollow' },
    { id: 'beam', label: 'Beam' },
    { id: 'angle', label: 'Angle' },
    { id: 'bar', label: 'Bar' },
  ];

  // Live products fetched from backend database
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', searchQuery, activeFilter],
    queryFn: () => getProducts({ search: searchQuery }),
  });

  const filteredProducts = products.filter((product) => {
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
        {isLoading ? (
          <div className="text-center py-8 text-xs text-slate-500">Loading catalog...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">No products found.</div>
        ) : (
          filteredProducts.map((product) => {
            const isSelected = selectedProductId === product.id;
            const isBeingPlaced = candidateProduct?.id === product.id;
            
            // Count placed pieces for this product
            const placedCount = placedItems.filter(
              (it) => it.product_snapshot.sku === product.sku
            ).length;
            const remainingStock = Math.max(0, product.stock_qty - placedCount);

            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct?.(product)}
                className={`group p-2 rounded-lg cursor-pointer transition-all flex flex-col gap-1.5 border ${
                  isBeingPlaced
                    ? 'bg-cyan-950/50 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
                    : isSelected
                    ? 'bg-blue-950/40 border-blue-400'
                    : 'bg-[#131d31]/80 border-slate-800/80 hover:bg-[#18243c] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {/* 3D Profile Isometric Thumbnail */}
                  <div className="bg-[#0b1220] p-1 rounded-md border border-slate-800 flex items-center justify-center shrink-0">
                    <ProfileThumbnail sku={product.sku} type={product.profile_type} />
                  </div>

                  {/* Product Specs */}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">{product.name}</div>
                    <div className="text-[11px] text-slate-400 leading-tight">
                      {product.length_mm.toLocaleString()} mm • {product.weight_per_piece_kg} kg/pc
                    </div>
                    <div className="text-[10px] text-cyan-400 font-medium mt-0.5">
                      Stock: <span className="font-semibold">{remainingStock}</span> / {product.stock_qty} pcs
                    </div>
                  </div>

                  {/* 3D Inspector Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectProduct?.(product);
                    }}
                    title="Inspect 3D Geometry"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded bg-slate-800 text-slate-300 hover:text-cyan-400 hover:bg-slate-700 transition-all shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Explicit "Add to Truck" Action Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isBeingPlaced) {
                      setCandidateProduct(null);
                    } else {
                      setCandidateProduct(product);
                    }
                  }}
                  disabled={remainingStock <= 0}
                  className={`w-full py-1 px-2 rounded text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    isBeingPlaced
                      ? 'bg-cyan-500 text-black shadow-glow-cyan'
                      : remainingStock <= 0
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-blue-600/70 hover:bg-blue-600 text-white'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{isBeingPlaced ? 'Placing... (Click Bed)' : 'Add to Truck'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Action: Add Custom Product */}
      <div className="p-2.5 border-t border-imj-border bg-imj-panel/90">
        <button
          onClick={onOpenAddProductModal}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs py-2 rounded-md flex items-center justify-center gap-2 shadow-glow-blue transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Product</span>
        </button>
      </div>
    </aside>
  );
};
