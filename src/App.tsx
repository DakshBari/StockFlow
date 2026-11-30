import { ShieldAlert } from 'lucide-react';
import { RoleSelectionScreen } from './components/auth/RoleSelectionScreen';
import { LandingPage } from './components/landing/LandingPage';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { MobileFloorBar } from './components/layout/MobileFloorBar';
import { MobileScannerModal } from './components/layout/MobileScannerModal';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { AddProductModal } from './components/modals/AddProductModal';
import { CreatePOModal } from './components/modals/CreatePOModal';
import { OperationalModals } from './components/modals/OperationalModals';
import { RecordMovementModal } from './components/modals/RecordMovementModal';
import { DashboardView } from './components/modules/DashboardView';
import { ManufacturingView } from './components/modules/ManufacturingView';
import { ProductsView } from './components/modules/ProductsView';
import { PurchaseOrdersView } from './components/modules/PurchaseOrdersView';
import { ReportsView } from './components/modules/ReportsView';
import { SettingsView } from './components/modules/SettingsView';
import { StockMovementsView } from './components/modules/StockMovementsView';
import { StocktakesView } from './components/modules/StocktakesView';
import { SuppliersView } from './components/modules/SuppliersView';
import { WarehousesView } from './components/modules/WarehousesView';
import { ToastContainer } from './components/ui/ToastContainer';
import { StockFlowProvider, useStockFlow } from './store/StockFlowContext';

function AccessRestrictedState() {
  const { activeRole, setRoute, openRoleSelection } = useStockFlow();

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-8 sm:p-10 text-center max-w-lg mx-auto mt-10">
      <div className="w-11 h-11 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-700">
        <ShieldAlert className="w-5 h-5" />
      </div>
      <h2 className="font-display text-lg font-semibold text-slate-900 mt-4">
        Module Access Restricted
      </h2>
      <p className="text-xs text-slate-600 mt-2 leading-relaxed">
        Your current demo role (<span className="font-semibold text-slate-800">{activeRole.name}</span>) does not have permission to open this section. Switch to another demo profile or return to your dashboard.
      </p>
      <div className="mt-5 flex items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => setRoute('dashboard')}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
        >
          Go to Dashboard
        </button>
        <button
          type="button"
          onClick={() => openRoleSelection()}
          className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
        >
          Switch Demo User
        </button>
      </div>
    </div>
  );
}

function StockFlowRoot() {
  const { appView, route, canAccessModule } = useStockFlow();

  const renderView = () => {
    if (!canAccessModule(route)) {
      return <AccessRestrictedState />;
    }

    switch (route) {
      case 'dashboard':
        return <DashboardView />;
      case 'products':
        return <ProductsView />;
      case 'warehouses':
        return <WarehousesView />;
      case 'movements':
        return <StockMovementsView />;
      case 'stocktakes':
        return <StocktakesView />;
      case 'purchase-orders':
        return <PurchaseOrdersView />;
      case 'suppliers':
        return <SuppliersView />;
      case 'manufacturing':
        return <ManufacturingView />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <>
      {appView === 'landing' ? (
        <LandingPage />
      ) : appView === 'role-selection' ? (
        <RoleSelectionScreen />
      ) : (
        <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
          <Sidebar />

          <div className="flex-1 min-w-0 flex flex-col">
            <Topbar />

            <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8 max-w-[1440px] w-full mx-auto">
              {renderView()}
            </main>
          </div>

          <MobileFloorBar />

          {/* Global Overlays & Action Modals */}
          <GlobalSearchModal />
          <MobileScannerModal />
          <AddProductModal />
          <RecordMovementModal />
          <CreatePOModal />
          <OperationalModals />
        </div>
      )}

      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <StockFlowProvider>
      <StockFlowRoot />
    </StockFlowProvider>
  );
}
