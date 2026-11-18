import React, { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { NavigationTab, Product } from '../types';
import { getHealthStatus } from '../services/api';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { ProductCatalogPanel } from '../features/simulator/ProductCatalogPanel';
import { Viewport3DContainer } from '../features/simulator/Viewport3DContainer';
import { LoadingSummaryPanel } from '../features/simulator/LoadingSummaryPanel';
import { BottomDock } from '../features/simulator/BottomDock';
import { ModulePlaceholderView } from '../features/views/ModuleViews';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const MainLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavigationTab>('simulator');
  const [selectedProductId, setSelectedProductId] = useState<string>('prod-1');

  // TanStack Query to poll backend health check
  const { data: healthInfo, isSuccess } = useQuery({
    queryKey: ['backend-health'],
    queryFn: getHealthStatus,
    refetchInterval: 10000,
  });

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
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
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* 2. Main Workspace Body */}
      {activeTab === 'simulator' ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Main 3-Column 3D Simulator Region */}
          <div className="flex-1 flex min-h-0 overflow-hidden relative">
            {/* Left: Product Catalog */}
            <ProductCatalogPanel
              selectedProductId={selectedProductId}
              onSelectProduct={handleSelectProduct}
            />

            {/* Center: Dominant 3D Truck Viewport */}
            <Viewport3DContainer />

            {/* Right: Live Loading Summary */}
            <LoadingSummaryPanel />
          </div>

          {/* Bottom Dock: Truck Info, Validation Status, Mode Toggle, Save/Report Actions */}
          <BottomDock
            onSaveSession={handleSaveSession}
            onGenerateReport={handleGenerateReport}
          />
        </div>
      ) : (
        <ModulePlaceholderView 
          tab={activeTab} 
          onNavigateToSimulator={() => setActiveTab('simulator')} 
        />
      )}

      {/* 3. Status Footer */}
      <Footer
        healthInfo={healthInfo}
        isBackendConnected={isSuccess}
        sessionId="LS-20261117-001"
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

