import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, Search, Filter, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../../services/api';
import { Product, ProfileType } from '../../types';
import { ProductModal } from './ProductModal';

export const ProductsView: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  // Fetch products from backend API
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', search, activeFilter],
    queryFn: () => getProducts({ search, profile_type: activeFilter === 'all' ? undefined : activeFilter }),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Product>) => createProduct(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Product> }) => updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const handleSaveProduct = async (productData: Partial<Product>) => {
    if (productToEdit) {
      await updateMutation.mutateAsync({ id: productToEdit.id, data: productData });
    } else {
      await createMutation.mutateAsync(productData);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (confirm(`Are you sure you want to delete ${product.name} (${product.sku})?`)) {
      await deleteMutation.mutateAsync(product.id);
    }
  };

  const filterTabs = [
    { id: 'all', label: 'All Profiles' },
    { id: 'RHS', label: 'RHS' },
    { id: 'SHS', label: 'SHS' },
    { id: 'WF', label: 'WF Beam' },
    { id: 'ANGLE', label: 'Angle' },
    { id: 'FLAT_BAR', label: 'Flat Bar' },
    { id: 'ROUND_BAR', label: 'Round Bar' },
  ];

  return (
    <div className="flex-1 bg-imj-bg flex flex-col min-h-0 overflow-hidden select-none p-6">
      {/* View Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-6 h-6 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Steel Products Master Management</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Authoritative product profiles, cross-section dimensions, lengths, unit weights, and inventory.
          </p>
        </div>

        <button
          onClick={() => {
            setProductToEdit(null);
            setIsModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-glow-blue transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Steel Product</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex items-center justify-between gap-4 my-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU or product name..."
            className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-sm"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products Data Table */}
      <div className="flex-1 overflow-auto bg-white border border-slate-200/80 rounded-2xl shadow-glass">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold text-[11px] tracking-wider sticky top-0 z-10">
              <th className="py-3 px-4">SKU / Code</th>
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Length</th>
              <th className="py-3 px-4">Weight / Pc</th>
              <th className="py-3 px-4">Available Stock</th>
              <th className="py-3 px-4">Grade</th>
              <th className="py-3 px-4">Color</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400">
                  Loading steel products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400">
                  No steel products found matching the criteria.
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-blue-600">{product.sku}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{product.name}</td>
                  <td className="py-3 px-4">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-[10px] font-mono border border-slate-200">
                      {product.profile_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono">{product.length_mm.toLocaleString()} mm</td>
                  <td className="py-3 px-4 font-mono">{product.weight_per_piece_kg} kg</td>
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-emerald-600">{product.stock_qty} pcs</span>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{product.material_grade || '-'}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                        style={{ backgroundColor: product.display_color || '#3b82f6' }}
                      />
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setProductToEdit(product);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
                        title="Edit product"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                        title="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Dialog */}
      <ProductModal
        isOpen={isModalOpen}
        productToEdit={productToEdit}
        onClose={() => {
          setIsModalOpen(false);
          setProductToEdit(null);
        }}
        onSave={handleSaveProduct}
      />
    </div>
  );
};

