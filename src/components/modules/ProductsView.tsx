import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Plus,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react';
import { filterScopedProducts } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { ProductCategory, ProductStatus } from '../../types/inventory';
import {
  exportToCSV,
  formatAUDExact,
  getPrimaryWarehouseName,
  getProductStatus,
  getProductTotals,
} from '../../utils/formatters';
import { DataPagination } from '../ui/DataPagination';
import { ProductThumbnail } from '../ui/ProductThumbnail';
import { StatusBadge } from '../ui/StatusBadge';
import { ProductDetailDrawer } from './ProductDetailDrawer';

type SortKey = 'name' | 'sku' | 'onHand' | 'available' | 'unitCost' | 'status';

export function ProductsView() {
  const {
    products,
    warehouses,
    accessibleWarehouses,
    accessibleWarehouseIds,
    hasPermission,
    activeUser,
    selectedProductId,
    setSelectedProductId,
    openModal,
    addToast,
    settings,
  } = useStockFlow();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ProductStatus>('All');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const canCreateProduct = hasPermission('products.create');
  const canCreatePO = hasPermission('purchase_orders.create');
  const canViewValuation = hasPermission('reports.inventory_valuation.view');

  const scopedProducts = useMemo(
    () => filterScopedProducts(products, accessibleWarehouseIds),
    [products, accessibleWarehouseIds]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedProducts
      .filter((p) => {
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.barcode.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
        if (
          warehouseFilter !== 'All' &&
          !p.warehouseStock.some((ws) => ws.warehouseId === warehouseFilter && ws.onHand > 0)
        ) {
          return false;
        }
        if (statusFilter !== 'All' && getProductStatus(p, accessibleWarehouseIds) !== statusFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = getProductTotals(a, accessibleWarehouseIds);
        const tb = getProductTotals(b, accessibleWarehouseIds);
        let cmp = 0;
        if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
        else if (sortKey === 'sku') cmp = a.sku.localeCompare(b.sku);
        else if (sortKey === 'onHand') cmp = ta.onHand - tb.onHand;
        else if (sortKey === 'available') cmp = ta.available - tb.available;
        else if (sortKey === 'unitCost') cmp = a.unitCost - b.unitCost;
        else if (sortKey === 'status') {
          cmp = getProductStatus(a, accessibleWarehouseIds).localeCompare(
            getProductStatus(b, accessibleWarehouseIds)
          );
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [
    scopedProducts,
    search,
    categoryFilter,
    warehouseFilter,
    statusFilter,
    sortKey,
    sortAsc,
    accessibleWarehouseIds,
  ]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const toggleSelectAll = () => {
    if (paginated.every((p) => selectedIds.includes(p.id))) {
      setSelectedIds((prev) => prev.filter((id) => !paginated.some((p) => p.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...paginated.map((p) => p.id)])));
    }
  };

  const handleExportCSV = (onlySelected = false) => {
    const list = onlySelected
      ? filtered.filter((p) => selectedIds.includes(p.id))
      : filtered;
    const headers = [
      'Product Name',
      'SKU',
      'Barcode',
      'Category',
      'On Hand (Scoped)',
      'Available (Scoped)',
      'Warehouse',
      'Unit',
      ...(canViewValuation ? ['Unit Cost (AUD)'] : []),
      'Status',
    ];
    const rows = list.map((p) => {
      const t = getProductTotals(p, accessibleWarehouseIds);
      return [
        p.name,
        p.sku,
        p.barcode,
        p.category,
        t.onHand,
        t.available,
        getPrimaryWarehouseName(p, warehouses, accessibleWarehouseIds),
        p.unit,
        ...(canViewValuation ? [p.unitCost.toFixed(2)] : []),
        getProductStatus(p, accessibleWarehouseIds),
      ];
    });
    exportToCSV('stockflow-products.csv', headers, rows);
    addToast({
      type: 'success',
      title: 'CSV exported',
      description: `Downloaded ${list.length} product rows to stockflow-products.csv.`,
    });
  };

  const rowPy = settings.compactTables ? 'py-2' : 'py-3';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {accessibleWarehouseIds === 'all'
              ? 'Manage your products, SKUs and inventory across all Australian facilities.'
              : `Viewing SKU stock levels scoped to ${activeUser.warehouseAccess}.`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleExportCSV(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {canCreateProduct && (
            <button
              type="button"
              onClick={() => openModal('add-product')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] rounded-md transition-all shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200/90 rounded-lg p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name, SKU, or barcode..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-shadow"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as 'All' | ProductCategory);
              setPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          >
            <option value="All">All Categories</option>
            <option value="Raw Materials">Raw Materials</option>
            <option value="Components">Components</option>
            <option value="Finished Goods">Finished Goods</option>
            <option value="Packaging">Packaging</option>
            <option value="Consumables">Consumables</option>
          </select>

          {accessibleWarehouses.length > 1 && (
            <select
              value={warehouseFilter}
              onChange={(e) => {
                setWarehouseFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            >
              <option value="All">All Warehouses</option>
              {accessibleWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as 'All' | ProductStatus);
              setPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          >
            <option value="All">All Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
            <option value="Overstocked">Overstocked</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium">
            {selectedIds.length} product{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportCSV(true)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            >
              Export Selected CSV
            </button>
            {canCreatePO && (
              <button
                type="button"
                onClick={() => openModal('create-po', { productId: selectedIds[0] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700"
              >
                <ShoppingCart className="w-3 h-3" />
                Create PO for First
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1 text-slate-300 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200/90 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 pl-4 pr-2 w-9">
                  <input
                    type="checkbox"
                    checked={
                      paginated.length > 0 && paginated.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={toggleSelectAll}
                    aria-label="Select all visible products"
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                </th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Product <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('sku')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    SKU <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('onHand')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                  >
                    On Hand <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('available')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                  >
                    Available <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Warehouse</th>
                <th className="py-2.5 px-3">Unit</th>
                {canViewValuation && (
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('unitCost')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 ml-auto"
                    >
                      Unit Cost <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                )}
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Status <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={canViewValuation ? 10 : 9} className="py-12 text-center text-slate-500">
                    No products match your current filters.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => {
                  const totals = getProductTotals(p, accessibleWarehouseIds);
                  const status = getProductStatus(p, accessibleWarehouseIds);
                  const checked = selectedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProductId(p.id)}
                      className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                        checked ? 'bg-emerald-50/40' : ''
                      }`}
                    >
                      <td
                        className={`${rowPy} pl-4 pr-2`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            )
                          }
                          aria-label={`Select ${p.name}`}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                        />
                      </td>
                      <td className={`${rowPy} px-3`}>
                        <div className="flex items-center gap-2.5">
                          <ProductThumbnail
                            imageUrl={p.imageUrl}
                            name={p.name}
                            category={p.category}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[210px]">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">{p.barcode}</p>
                          </div>
                        </div>
                      </td>
                      <td className={`${rowPy} px-3 font-mono text-slate-700 whitespace-nowrap`}>
                        {p.sku}
                      </td>
                      <td className={`${rowPy} px-3 text-slate-600 whitespace-nowrap`}>
                        {p.category}
                      </td>
                      <td
                        className={`${rowPy} px-3 text-right font-mono font-semibold text-slate-900 tabular-nums`}
                      >
                        {totals.onHand}
                      </td>
                      <td
                        className={`${rowPy} px-3 text-right font-mono text-slate-700 tabular-nums`}
                      >
                        {totals.available}
                      </td>
                      <td className={`${rowPy} px-3 text-slate-600 whitespace-nowrap`}>
                        {getPrimaryWarehouseName(p, warehouses, accessibleWarehouseIds)}
                      </td>
                      <td className={`${rowPy} px-3 text-slate-600 whitespace-nowrap`}>
                        {p.unit}
                      </td>
                      {canViewValuation && (
                        <td
                          className={`${rowPy} px-3 text-right font-mono text-slate-800 tabular-nums whitespace-nowrap`}
                        >
                          {formatAUDExact(p.unitCost)}
                        </td>
                      )}
                      <td className={`${rowPy} px-4`}>
                        <StatusBadge status={status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <DataPagination
          page={page}
          pageSize={pageSize}
          totalItems={filtered.length}
          onPageChange={setPage}
        />
      </div>

      {selectedProductId && (
        <ProductDetailDrawer
          productId={selectedProductId}
          onClose={() => setSelectedProductId(null)}
        />
      )}
    </div>
  );
}
