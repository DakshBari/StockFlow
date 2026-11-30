import { ArrowDownToLine, ClipboardCheck, Home, Package, ScanBarcode } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';

export function MobileFloorBar() {
  const { route, setRoute, openModal, canAccessModule, hasPermission } = useStockFlow();

  const canReceive = hasPermission('inventory.receive');

  return (
    <nav
      aria-label="Mobile floor quick actions"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg"
    >
      <button
        type="button"
        onClick={() => setRoute('dashboard')}
        className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] font-medium ${
          route === 'dashboard' ? 'text-emerald-700' : 'text-slate-500'
        }`}
      >
        <Home className="w-4 h-4" />
        <span>Home</span>
      </button>

      {canAccessModule('products') && (
        <button
          type="button"
          onClick={() => setRoute('products')}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] font-medium ${
            route === 'products' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Lookup</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => openModal('mobile-scanner')}
        className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-md bg-slate-900 text-white text-[11px] font-medium"
      >
        <ScanBarcode className="w-4 h-4 text-emerald-400" />
        <span>Scan</span>
      </button>

      {canReceive && (
        <button
          type="button"
          onClick={() => openModal('record-movement', { movementType: 'Receive' })}
          className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] font-medium text-slate-500"
        >
          <ArrowDownToLine className="w-4 h-4" />
          <span>Receive</span>
        </button>
      )}

      {canAccessModule('stocktakes') && (
        <button
          type="button"
          onClick={() => setRoute('stocktakes')}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] font-medium ${
            route === 'stocktakes' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Count</span>
        </button>
      )}
    </nav>
  );
}
