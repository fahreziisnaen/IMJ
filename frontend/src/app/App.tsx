import React, { useState, useEffect, useRef } from 'react';
import { QueryClient, QueryClientProvider, useQuery, useMutation } from '@tanstack/react-query';
import { NavigationTab, Product, Truck } from '../types';
import { getHealthStatus, getTrucks, getProducts, createProduct, createLoadingSession, replaceLoadingSessionItems, solveOptimization } from '../services/api';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { ProductCatalogPanel } from '../features/simulator/ProductCatalogPanel';
import { Viewport3DContainer } from '../features/simulator/Viewport3DContainer';
import { LoadingSummaryPanel } from '../features/simulator/LoadingSummaryPanel';
import { BottomDock } from '../features/simulator/BottomDock';
import { ProductsView } from '../features/products/ProductsView';
import { ProductModal } from '../features/products/ProductModal';
import { ProfileInspectorModal } from '../features/simulator/ProfileInspectorModal';
import { OptimizationModal } from '../features/simulator/OptimizationModal';
import { TrucksView } from '../features/trucks/TrucksView';
import { LoadingHistoryView } from '../features/history/LoadingHistoryView';
import { ReportsView } from '../features/reports/ReportsView';
import { DashboardView } from '../features/dashboard/DashboardView';
import { SettingsView } from '../features/settings/SettingsView';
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
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionNumber, setActiveSessionNumber] = useState<string>('LS-DRAFT-001');
  const [reportSessionId, setReportSessionId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [isOptimizationModalOpen, setIsOptimizationModalOpen] = useState(() => {
    return typeof window !== 'undefined' && window.location.search.includes('openOptimize=true');
  });

  const hasInitializedDemoRef = useRef(false);
  const previousTruckIdRef = useRef<string | null>(null);
  const { loadInitialDemoItems, placedItems, clearAll } = usePlacementStore();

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

  // Load initial demo load once on application startup
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('testReset=true')) {
      hasInitializedDemoRef.current = true;
      clearAll();
      return;
    }
    if (!hasInitializedDemoRef.current && products.length > 0 && activeTruck) {
      hasInitializedDemoRef.current = true;
      loadInitialDemoItems(products, activeTruck);
    }
  }, [products, activeTruck, loadInitialDemoItems, clearAll]);

  // Handle URL-triggered 3D optimization preview
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('previewOptimize=true') && products.length > 0 && activeTruck) {
      solveOptimization({
        truck_snapshot: activeTruck,
        items: products.slice(0, 3).map((p) => ({
          product_id: p.id,
          product_snapshot: p,
          requested_qty: p.profile_type === 'WF' ? 8 : 14,
          priority: p.profile_type === 'WF' ? 3 : 1,
        })),
        objective: 'maximize_payload',
        allowed_rotations: ['R0'],
        stacking_strategy: 'vertical_bundle',
        max_bundle_width_mm: 500,
      }).then((result) => {
        const previewPlacements = (result.placements || []).map((p: any, idx: number) => ({
          id: `opt-preview-${idx}`,
          session_id: 'opt-preview',
          product_id: p.product_id,
          product_snapshot: p.product_snapshot,
          quantity: p.quantity || 1,
          position_x_mm: p.position_x_mm,
          position_y_mm: p.position_y_mm,
          position_z_mm: p.position_z_mm,
          rotation_code: p.rotation_code || 'R0',
          layer_index: p.layer_index || 0,
          validation: p.validation || { is_valid: true, collision: false, out_of_bounds: false },
        }));
        usePlacementStore.getState().setPreview(previewPlacements, result);
      });
    }
  }, [products, activeTruck]);

  // Watch for truck changes: when the user switches truck, clear cargo so the new truck starts empty
  useEffect(() => {
    if (activeTruck) {
      if (previousTruckIdRef.current !== null && previousTruckIdRef.current !== activeTruck.id) {
        clearAll();
      }
      previousTruckIdRef.current = activeTruck.id;
    }
  }, [activeTruck, clearAll]);

  // Handle URL-triggered reset for automated verification
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('testReset=true')) {
      clearAll();
    }
  }, [clearAll]);

  // Handle URL-triggered truck switch for automated verification
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('testSwitchTruck=true') && trucks.length > 1) {
      const timer = setTimeout(() => {
        handleSelectActiveTruck(trucks[1]);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [trucks]);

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
    if (activeTruck && activeTruck.id !== truck.id) {
      clearAll();
    }
    setActiveTruck(truck);
  };

  const handleSaveSession = async () => {
    if (!activeTruck) return;
    try {
      const itemsPayload = placedItems.map((it) => ({
        product_id: it.product_id,
        product_snapshot: it.product_snapshot,
        quantity: it.quantity,
        position_x_mm: it.position_x_mm,
        position_y_mm: it.position_y_mm,
        position_z_mm: it.position_z_mm,
        rotation_code: it.rotation_code,
        layer_index: it.layer_index,
        placement_group: it.placement_group,
        validation: it.validation || {},
      }));

      if (activeSessionId) {
        const updated = await replaceLoadingSessionItems(activeSessionId, itemsPayload);
        setSaveToast(`Sesi ${updated.session_number} diperbarui (${updated.metrics?.total_pieces} batang, ${updated.metrics?.total_cargo_mass_kg} kg).`);
      } else {
        const created = await createLoadingSession({
          truck_id: activeTruck.id,
          mode: 'manual',
          items: itemsPayload,
        });
        setActiveSessionId(created.id);
        setActiveSessionNumber(created.session_number);
        setSaveToast(`Sesi baru ${created.session_number} berhasil disimpan ke database (${created.metrics?.total_pieces} batang).`);
      }
      setTimeout(() => setSaveToast(null), 4000);
    } catch (err: any) {
      alert(`Gagal menyimpan sesi: ${err.message}`);
    }
  };

  const handleGenerateReport = () => {
    if (activeSessionId) {
      setReportSessionId(activeSessionId);
    }
    handleTabChange('reports');
  };

  const handleOpenSessionInSimulator = (session: any) => {
    if (session.truck_snapshot) {
      setActiveTruck(session.truck_snapshot);
    }
    if (Array.isArray(session.items)) {
      const items = session.items.map((it: any) => ({
        id: it.id || `item-${Math.random().toString(36).substr(2, 9)}`,
        session_id: session.id,
        product_id: it.product_id,
        product_snapshot: it.product_snapshot,
        quantity: it.quantity || 1,
        position_x_mm: it.position_x_mm,
        position_y_mm: it.position_y_mm,
        position_z_mm: it.position_z_mm,
        rotation_code: it.rotation_code || 'R0',
        layer_index: it.layer_index || 0,
        placement_group: it.placement_group,
        validation: it.validation || { is_valid: true, collision: false, out_of_bounds: false },
      }));
      usePlacementStore.setState({
        placedItems: items,
        undoStack: [],
        redoStack: [],
        previewItems: null,
      });
    }
    setActiveSessionId(session.id);
    setActiveSessionNumber(session.session_number);
    handleTabChange('simulator');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-imj-bg text-imj-text overflow-hidden">
      {/* 1. Top Navigation Bar */}
      <Navbar activeTab={activeTab} onTabChange={handleTabChange} />

      {/* 2. Main Workspace Body */}
      {activeTab === 'dashboard' ? (
        <DashboardView
          onNavigateTab={handleTabChange}
          onOpenSession={handleOpenSessionInSimulator}
        />
      ) : activeTab === 'simulator' ? (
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
            onOpenOptimization={() => setIsOptimizationModalOpen(true)}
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
      ) : activeTab === 'history' ? (
        <LoadingHistoryView
          onOpenSessionInSimulator={handleOpenSessionInSimulator}
          onNavigateToReports={(sessionId) => {
            if (sessionId) setReportSessionId(sessionId);
            handleTabChange('reports');
          }}
        />
      ) : activeTab === 'reports' ? (
        <ReportsView
          initialSessionId={reportSessionId || activeSessionId}
          onNavigateToSimulator={() => handleTabChange('simulator')}
        />
      ) : activeTab === 'settings' ? (
        <SettingsView />
      ) : (
        <ModulePlaceholderView 
          tab={activeTab} 
          onNavigateToSimulator={() => handleTabChange('simulator')} 
        />
      )}

      {/* Save Notification Toast */}
      {saveToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-emerald-950/95 border border-emerald-500/80 text-emerald-200 px-4 py-2 rounded-lg shadow-2xl text-xs font-semibold flex items-center gap-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>{saveToast}</span>
        </div>
      )}

      {/* 3. Status Footer */}
      <Footer
        healthInfo={healthInfo}
        isBackendConnected={isBackendConnected}
        sessionId={activeSessionNumber}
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

      {/* 3D Packing Optimization Modal */}
      <OptimizationModal
        isOpen={isOptimizationModalOpen}
        onClose={() => setIsOptimizationModalOpen(false)}
        truck={activeTruck}
        products={products}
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
