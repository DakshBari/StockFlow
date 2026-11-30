import { useMemo, useState } from 'react';
import { ArrowDownUp, Plus, Search } from 'lucide-react';
import { filterScopedProducts } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { MovementType, StockMovement } from '../../types/inventory';
import { formatDateAU } from '../../utils/formatters';
import { DataPagination } from '../ui/DataPagination';
import { Drawer } from '../ui/Drawer';

const MOVEMENT_TYPES: MovementType[] = [
  'Received',
  'Issued',
  'Transfer',
  'Adjustment',
  'Production consumption',
  'Finished goods receipt',
  'Return',
];

export function StockMovementsView() {
  const {
    movements,
    accessibleWarehouses,
    accessibleWarehouseIds,
    canAccessWarehouse,
    hasPermission,
    hasAnyPermission,
    activeUser,
    products,
    openModal,
  } = useStockFlow();

  const isProductionManager =
    hasPermission('manufacturing.bom.manage') && !hasPermission('inventory.adjust');

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | MovementType>('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [productFilter, setProductFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  const pageSize = 12;

  const [productionOnly, setProductionOnly] = useState(false);

  const scopedProducts = useMemo(
    () => filterScopedProducts(products, accessibleWarehouseIds),
    [products, accessibleWarehouseIds]
  );

  const canRecordMovement = hasAnyPermission([
    'inventory.receive',
    'inventory.issue',
    'inventory.transfer',
    'inventory.adjust',
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements
      .filter((m) => canAccessWarehouse(m.warehouseId))
      .filter((m) => {
        if (
          q &&
          !m.reference.toLowerCase().includes(q) &&
          !m.productName.toLowerCase().includes(q) &&
          !m.sku.toLowerCase().includes(q) &&
          !m.user.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (typeFilter !== 'All' && m.type !== typeFilter) return false;
        if (
          productionOnly &&
          m.type !== 'Production consumption' &&
          m.type !== 'Finished goods receipt'
        ) {
          return false;
        }
        if (warehouseFilter !== 'All' && m.warehouseId !== warehouseFilter) return false;
        if (productFilter !== 'All' && m.productId !== productFilter) return false;
        if (dateFilter && m.date !== dateFilter) return false;
        return true;
      })
      .sort((a, b) => (sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  }, [
    movements,
    search,
    typeFilter,
    productionOnly,
    warehouseFilter,
    productFilter,
    dateFilter,
    sortAsc,
    activeUser.assignedWarehouseIds,
  ]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stock Movements</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {activeUser.assignedWarehouseIds === 'all'
              ? 'Complete audit ledger of receipts, dispatches, transfers, adjustments, and production runs.'
              : `Stock movement ledger scoped to ${activeUser.warehouseAccess}.`}
          </p>
        </div>
        {canRecordMovement && (
          <button
            type="button"
            onClick={() => openModal('record-movement')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Record Stock Movement
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-2.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference, SKU, product, or user..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'All' | MovementType);
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
        >
          <option value="All">All Movement Types</option>
          {MOVEMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {accessibleWarehouses.length > 1 && (
          <select
            value={warehouseFilter}
            onChange={(e) => {
              setWarehouseFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
          >
            <option value="All">All Warehouses</option>
            {accessibleWarehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        )}

        {isProductionManager && (
          <button
            type="button"
            onClick={() => {
              setProductionOnly((p) => !p);
              setPage(1);
            }}
            className={`px-2.5 py-1.5 rounded-md border font-medium transition-colors ${
              productionOnly
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Production & BOM Runs
          </button>
        )}

        <select
          value={productFilter}
          onChange={(e) => {
            setProductFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white max-w-[180px]"
        >
          <option value="All">All Products</option>
          {scopedProducts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku} · {p.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 font-mono border border-slate-200 rounded-md bg-white"
        />
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="text-slate-500 hover:text-slate-900"
          >
            Clear date
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-4">Reference</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">SKU</th>
                <th className="py-2.5 px-3">Movement Type</th>
                <th className="py-2.5 px-3 text-right">Quantity</th>
                <th className="py-2.5 px-3">From</th>
                <th className="py-2.5 px-3">To</th>
                <th className="py-2.5 px-3">User</th>
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => setSortAsc(!sortAsc)}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Date <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No stock movements match the selected filters.
                  </td>
                </tr>
              ) : (
                paginated.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedMovement(m)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {m.reference}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 max-w-[180px] truncate">
                      {m.productName}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {m.sku}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{m.type}</td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        m.type === 'Transfer'
                          ? 'text-sky-700'
                          : m.quantity >= 0
                          ? 'text-emerald-700'
                          : 'text-red-600'
                      }`}
                    >
                      {m.type === 'Transfer'
                        ? m.quantity
                        : m.quantity >= 0
                        ? `+${m.quantity}`
                        : m.quantity}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{m.fromLocation}</td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{m.toLocation}</td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{m.user}</td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {formatDateAU(m.date)}
                    </td>
                  </tr>
                ))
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

      {selectedMovement && (
        <Drawer
          open={true}
          onClose={() => setSelectedMovement(null)}
          title={`Movement ${selectedMovement.reference}`}
          subtitle={`${selectedMovement.type} · ${formatDateAU(selectedMovement.date)}`}
          widthClass="max-w-lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-lg border border-slate-200 bg-slate-50">
              <div>
                <span className="text-slate-500 block">Product</span>
                <span className="font-semibold text-slate-900">{selectedMovement.productName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">SKU</span>
                <span className="font-mono font-semibold text-slate-900">{selectedMovement.sku}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Quantity Delta</span>
                <span className="font-mono font-bold text-base text-slate-900">
                  {selectedMovement.quantity >= 0
                    ? `+${selectedMovement.quantity}`
                    : selectedMovement.quantity}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Recorded By</span>
                <span className="font-medium text-slate-900">{selectedMovement.user}</span>
              </div>
            </div>

            <div className="space-y-2 border border-slate-200 rounded-lg p-4">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">From Location</span>
                <span className="font-medium text-slate-900">{selectedMovement.fromLocation}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">To Location</span>
                <span className="font-medium text-slate-900">{selectedMovement.toLocation}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Date</span>
                <span className="font-mono text-slate-900">{formatDateAU(selectedMovement.date)}</span>
              </div>
            </div>

            {selectedMovement.notes && (
              <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
                <span className="text-slate-500 block mb-1">Notes</span>
                <p className="text-slate-800">{selectedMovement.notes}</p>
              </div>
            )}
          </div>
        </Drawer>
      )}
    </div>
  );
}
