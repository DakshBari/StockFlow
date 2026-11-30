import { useEffect, useMemo, useRef, useState } from 'react';
import { Package, Search, ShoppingCart, Truck, Warehouse as WarehouseIcon, X } from 'lucide-react';
import { filterScopedProducts, filterScopedPurchaseOrders } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { formatAUD, getProductTotals } from '../../utils/formatters';

interface SearchResult {
  id: string;
  group: 'Products & SKUs' | 'Purchase Orders' | 'Suppliers' | 'Warehouses';
  title: string;
  subtitle: string;
  meta: string;
  onSelect: () => void;
}

export function GlobalSearchModal() {
  const {
    activeModal,
    closeModal,
    products,
    purchaseOrders,
    suppliers,
    accessibleWarehouses,
    accessibleWarehouseIds,
    activeUser,
    allRoles,
    hasPermission,
    canAccessModule,
    setRoute,
    setSelectedProductId,
    setSelectedPOId,
    setSelectedSupplierId,
    setSelectedWarehouseId,
  } = useStockFlow();

  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (activeModal === 'global-search') {
      setQuery('');
      setHighlightIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [activeModal]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    const canViewValuation = hasPermission('reports.inventory_valuation.view');
    const scopedProducts = filterScopedProducts(products, accessibleWarehouseIds);
    const scopedPOs = filterScopedPurchaseOrders(purchaseOrders, activeUser, allRoles);

    if (canAccessModule('products')) {
      const matchedProducts = scopedProducts
        .filter(
          (p) =>
            !q ||
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.barcode.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
        .slice(0, q ? 6 : 3);

      matchedProducts.forEach((p) => {
        const totals = getProductTotals(p, accessibleWarehouseIds);
        out.push({
          id: p.id,
          group: 'Products & SKUs',
          title: p.name,
          subtitle: `${p.sku} · ${p.category}`,
          meta: `${totals.onHand} ${p.unit}`,
          onSelect: () => {
            setRoute('products');
            setSelectedProductId(p.id);
            closeModal();
          },
        });
      });
    }

    if (canAccessModule('purchase-orders')) {
      const matchedPOs = scopedPOs
        .filter((po) => {
          const sup = suppliers.find((s) => s.id === po.supplierId);
          return (
            !q ||
            po.poNumber.toLowerCase().includes(q) ||
            (sup?.name.toLowerCase().includes(q) ?? false) ||
            po.status.toLowerCase().includes(q)
          );
        })
        .slice(0, q ? 4 : 2);

      matchedPOs.forEach((po) => {
        const sup = suppliers.find((s) => s.id === po.supplierId);
        const total = po.items.reduce((s, i) => s + i.orderedQty * i.unitPrice, 0);
        out.push({
          id: po.id,
          group: 'Purchase Orders',
          title: po.poNumber,
          subtitle: `${sup?.name || 'Supplier'} · ${po.status}`,
          meta: canViewValuation
            ? formatAUD(total)
            : `${po.items.length} line${po.items.length === 1 ? '' : 's'}`,
          onSelect: () => {
            setRoute('purchase-orders');
            setSelectedPOId(po.id);
            closeModal();
          },
        });
      });
    }

    if (canAccessModule('suppliers')) {
      const matchedSuppliers = suppliers
        .filter(
          (s) =>
            !q ||
            s.name.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q)
        )
        .slice(0, q ? 4 : 2);

      matchedSuppliers.forEach((s) => {
        out.push({
          id: s.id,
          group: 'Suppliers',
          title: s.name,
          subtitle: `${s.code} · ${s.city}, ${s.state}`,
          meta: `${s.leadTimeDays}d lead`,
          onSelect: () => {
            setRoute('suppliers');
            setSelectedSupplierId(s.id);
            closeModal();
          },
        });
      });
    }

    if (canAccessModule('warehouses')) {
      const matchedWh = accessibleWarehouses
        .filter(
          (w) =>
            !q ||
            w.name.toLowerCase().includes(q) ||
            w.code.toLowerCase().includes(q) ||
            w.state.toLowerCase().includes(q)
        )
        .slice(0, 3);

      matchedWh.forEach((w) => {
        out.push({
          id: w.id,
          group: 'Warehouses',
          title: w.name,
          subtitle: `${w.code} · ${w.city}, ${w.state}`,
          meta: `${w.occupancyPct}% full`,
          onSelect: () => {
            setRoute('warehouses');
            setSelectedWarehouseId(w.id);
            closeModal();
          },
        });
      });
    }

    return out;
  }, [
    query,
    products,
    purchaseOrders,
    suppliers,
    accessibleWarehouses,
    accessibleWarehouseIds,
    activeUser,
    allRoles,
    hasPermission,
    canAccessModule,
    setRoute,
    setSelectedProductId,
    setSelectedPOId,
    setSelectedSupplierId,
    setSelectedWarehouseId,
    closeModal,
  ]);

  if (activeModal !== 'global-search') return null;

  const grouped: Record<string, SearchResult[]> = {};
  results.forEach((r) => {
    grouped[r.group] = grouped[r.group] || [];
    grouped[r.group].push(r);
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeModal();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[highlightIdx]) {
      e.preventDefault();
      results[highlightIdx].onSelect();
    }
  };

  let flatCursor = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4 bg-slate-900/45 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        className="w-full max-w-xl bg-white rounded-lg border border-slate-200 shadow-2xl overflow-hidden"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlightIdx(0);
            }}
            placeholder="Search products, SKUs, barcodes, PO numbers, suppliers, warehouses..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={closeModal}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No matching inventory records for “{query}”.
            </div>
          ) : (
            Object.entries(grouped).map(([groupName, items]) => (
              <div key={groupName} className="mb-2 last:mb-0">
                <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  {groupName}
                </div>
                {items.map((item) => {
                  flatCursor += 1;
                  const idx = flatCursor;
                  const active = idx === highlightIdx;
                  const Icon =
                    item.group === 'Products & SKUs'
                      ? Package
                      : item.group === 'Purchase Orders'
                      ? ShoppingCart
                      : item.group === 'Suppliers'
                      ? Truck
                      : WarehouseIcon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setHighlightIdx(idx)}
                      onClick={item.onSelect}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left transition-colors ${
                        active ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-600 shrink-0 tabular-nums">
                        {item.meta}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
