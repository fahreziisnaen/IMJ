import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from '@tanstack/react-query';
import { NavigationTab, Product, Truck } from '../types';
import { getHealthStatus, getTrucks, getProducts, createProduct } from '../services/api';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { ProductCatalogPanel } from '../features/simulator/ProductCatalogPanel';
import { Viewport3DContainer } from '../features/simulator/Viewport3DContainer';
import { LoadingSummaryPanel } from '../features/simulator/LoadingSummaryPanel';
import { BottomDock } from '../features/simulator/BottomDock';
import { ProductsView } from '../features/products/ProductsView';
import { ProductModal } from '../features/products/ProductModal';
import { ProfileInspectorModal } from '../features/simulator/ProfileInspectorModal';
import { TrucksView } from '../features/trucks/TrucksView';
import { ModulePlaceholderView } from '../features/views/ModuleViews';
import { usePlacementStore } from '../stores/placementStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const getInitialTab = (): NavigationTab => {
  if (typeof window !== 'undefined' && window.location.hash) {
    const hash = window.location.hash.replace('#', '') as NavigationTab;
    const validTabs: NavigationTab[] = ['dashboard', 'simulator', 'products', 'trucks', 'history', 'reports', 'settings'];
    if (validTabs.includes(hash)) return hash;
  }
  return 'simulator';
};

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavigationTab>(getInitialTab);
  const [selectedProductId, setSelectedProductId] = useState<string>('prod-1');
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [productToInspect, setProductToInspect] = useState<Product | null>(null);
  const [activeTruck, setActiveTruck] = useState<Truck | null>(null);

  const { loadInitialDemoItems, placedItems } = usePlacementStore();

  // Sync hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as NavigationTab;
      const validTabs: NavigationTab[] = ['dashboard', 'simulator', 'products', 'trucks', 'history', 'reports', 'settings'];
      if (validTabs.includes(hash)) {
        setActiveTab(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleTabChange = (tab: NavigationTab) => {
    setActiveTab(tab);
    window.location.hash = tab;
  };

  // Poll backend health check
  const { data: healthInfo, isSuccess: isBackendConnected } = useQuery({
    queryKey: ['backend-health'],
    queryFn: getHealthStatus,
    refetchInterval: 10000,
  });

  // Fetch products list for 3D load generation
  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => getProducts(),
  });

  // Fetch trucks list
  const { data: trucks = [] } = useQuery({
    queryKey: ['trucks'],
    queryFn: () => getTrucks(),
  });

  // Set default active truck once fetched
  useEffect(() => {
    if (!activeTruck && trucks.length > 0) {
      setActiveTruck(trucks[0]);
    }
  }, [trucks, activeTruck]);

  // Load initial demo load once products and truck are ready
  useEffect(() => {
    if (products.length > 0 && activeTruck && placedItems.length === 0) {
      loadInitialDemoItems(products, activeTruck);
    }
  }, [products, activeTruck, placedItems.length, loadInitialDemoItems]);

  // Mutation to add product from simulator modal
  const addProductMutation = useMutation({
    mutationFn: (data: Partial<Product>) => createProduct(data),
    onSuccess: (newProduct) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setSelectedProductId(newProduct.id);
    },
  });

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
  };

  const handleSelectActiveTruck = (truck: Truck) => {
    setActiveTruck(truck);
  };

  const handleSaveSession = () => {
    alert('Simpan Sesi: Draft sesi loading berhasil dicatat.');
  };

  const handleGenerateReport = () => {
    alert('Generate Report: Laporan kalkulasi muatan siap diunduh.');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-imj-bg text-imj-text overflow-hidden">
      {/* 1. Top Navigation Bar */}
      <Navbar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* 2. Main Workspace Body */}
      {activeTab === 'simulator' ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Main 3-Column 3D Simulator Region */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            {/* Left: Product Catalog */}
            <ProductCatalogPanel
              selectedProductId={selectedProductId}
              onSelectProduct={handleSelectProduct}
              onOpenAddProductModal={() => setIsAddProductModalOpen(true)}
              onInspectProduct={(prod) => setProductToInspect(prod)}
            />

            {/* Center: Dominant 3D Truck Viewport with Interactive Placement & Snapping */}
            <Viewport3DContainer
              activeTruck={activeTruck}
              products={products}
            />

            {/* Right: Live Loading Summary derived from actual placed items */}
            <LoadingSummaryPanel truck={activeTruck} />
          </div>

          {/* Bottom Dock: Truck Info, Validation Status, Mode Toggle, Save/Report Actions */}
          <BottomDock
            activeTruck={activeTruck}
            trucks={trucks}
            onSelectTruck={handleSelectActiveTruck}
            onSaveSession={handleSaveSession}
            onGenerateReport={handleGenerateReport}
          />
        </div>
      ) : activeTab === 'products' ? (
        <ProductsView />
      ) : activeTab === 'trucks' ? (
        <TrucksView
          activeTruckId={activeTruck?.id || ''}
          onSelectActiveTruck={handleSelectActiveTruck}
          onNavigateToSimulator={() => handleTabChange('simulator')}
        />
      ) : (
        <ModulePlaceholderView 
          tab={activeTab} 
          onNavigateToSimulator={() => handleTabChange('simulator')} 
        />
      )}

      {/* 3. Status Footer */}
      <Footer
        healthInfo={healthInfo}
        isBackendConnected={isBackendConnected}
        sessionId="LS-20261117-001"
      />

      {/* Quick Add Product Modal from Simulator */}
      <ProductModal
        isOpen={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        onSave={async (data) => {
          await addProductMutation.mutateAsync(data);
        }}
      />

      {/* 3D Profile Inspector Modal */}
      <ProfileInspectorModal
        product={productToInspect}
        isOpen={!!productToInspect}
        onClose={() => setProductToInspect(null)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <MainLayout />
    </QueryClientProvider>
  );
};

export default App;
