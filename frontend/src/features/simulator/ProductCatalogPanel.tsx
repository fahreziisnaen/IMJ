import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Layers, Search, Plus, Eye, PlusCircle, ChevronLeft, ChevronRight } from 'lucide-react';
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
        className="w-12 h-8 object-contain shrink-0 rounded"
      />
    );
  }
  return <Layers className="w-6 h-6 text-blue-600" />;
};

export const ProductCatalogPanel: React.FC<ProductCatalogPanelProps> = ({
  onSelectProduct,
  selectedProductId,
  onOpenAddProductModal,
  onInspectProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'hollow' | 'beam' | 'angle' | 'bar'>('all');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { setCandidateProduct, candidateProduct, placedItems } = usePlacementStore();

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'hollow', label: 'Hollow' },
    { id: 'beam', label: 'Beam' },
    { id: 'angle', label: 'Angle' },
    { id: 'bar', label: 'Bar' },
  ];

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

  if (isCollapsed) {
    return (
      <button
        onClick={() => setIsCollapsed(false)}
        title="Open Steel Catalog"
        className="absolute top-3 left-3 z-20 bg-white/90 backdrop-blur-xl border border-white/90 shadow-glass rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-slate-800 hover:bg-white transition-all"
      >
        <Layers className="w-4 h-4 text-blue-600" />
        <span>Catalog ({products.length})</span>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
      </button>
    );
  }

  return (
    <aside className="absolute top-3 left-3 bottom-24 w-72 bg-white/95 backdrop-blur-xl border border-slate-200/80 rounded-2xl shadow-glass flex flex-col shrink-0 select-none z-20 overflow-hidden">
      {/* Header */}
      <div className="p-3 border-b border-slate-200/70">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-900 leading-tight">Steel Products</h2>
              <p className="text-[10px] text-slate-500 leading-tight">{filteredProducts.length} profiles ready</p>
            </div>
          </div>
          <button
            onClick={() => setIsCollapsed(true)}
            title="Collapse Catalog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU or profile..."
            className="w-full bg-slate-100/80 border border-slate-200/80 rounded-xl py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 transition-all"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-1 mt-2">
          {filterTabs.map((tab) => {
            const isActive = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id as typeof activeFilter)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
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
          <div className="text-center py-8 text-xs text-slate-400">Loading catalog...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">No products found.</div>
        ) : (
          filteredProducts.map((product) => {
            const isSelected = selectedProductId === product.id;
            const isBeingPlaced = candidateProduct?.id === product.id;
            const placedCount = placedItems.filter(
              (it) => it.product_snapshot.sku === product.sku
            ).length;
            const remainingStock = Math.max(0, product.stock_qty - placedCount);

            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct?.(product)}
                className={`group p-2 rounded-xl cursor-pointer transition-all flex flex-col gap-1.5 border ${
                  isBeingPlaced
                    ? 'bg-blue-50/90 border-blue-500 shadow-sm'
                    : isSelected
                    ? 'bg-slate-50 border-blue-300'
                    : 'bg-white/80 border-slate-200/70 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="bg-slate-900 p-1 rounded-lg border border-slate-200 flex items-center justify-center shrink-0">
                    <ProfileThumbnail sku={product.sku} type={product.profile_type} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{product.name}</div>
                    <div className="text-[10px] text-slate-500 leading-tight">
                      {product.length_mm.toLocaleString()} mm • {product.weight_per_piece_kg} kg/pc
                    </div>
                    <div className="text-[10px] text-blue-600 font-semibold mt-0.5">
                      Stock: {remainingStock} / {product.stock_qty} pcs
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectProduct?.(product);
                    }}
                    title="Inspect 3D Geometry"
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setCandidateProduct(isBeingPlaced ? null : product);
                  }}
                  disabled={remainingStock <= 0}
                  className={`w-full py-1 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    isBeingPlaced
                      ? 'bg-cyan-500 text-white shadow-sm'
                      : remainingStock <= 0
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200/80 hover:border-blue-600'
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

      {/* Bottom Action */}
      <div className="p-2.5 border-t border-slate-200/70 bg-white/70">
        <button
          onClick={onOpenAddProductModal}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 rounded-xl flex items-center justify-center gap-1.5 shadow-glow-blue transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Product</span>
        </button>
      </div>
    </aside>
  );
};
