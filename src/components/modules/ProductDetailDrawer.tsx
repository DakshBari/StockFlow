import { useState } from 'react';
import { ArrowLeftRight, Edit3, Save, Sliders, Warehouse as WarehouseIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStockFlow } from '../../store/StockFlowContext';
import {
  formatAUD,
  formatAUDExact,
  formatDateAU,
  getProductStatus,
  getProductTotals,
} from '../../utils/formatters';
import { Drawer } from '../ui/Drawer';
import { ProductThumbnail } from '../ui/ProductThumbnail';
import { StatusBadge } from '../ui/StatusBadge';

export function ProductDetailDrawer({
  productId,
  onClose,
}: {
  productId: string;
  onClose: () => void;
}) {
  const {
    products,
    warehouses,
    suppliers,
    movements,
    updateProduct,
    openModal,
    accessibleWarehouseIds,
    canAccessWarehouse,
    hasPermission,
    hasAnyPermission,
  } = useStockFlow();

  const product = products.find((p) => p.id === productId);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(product?.name || '');
  const [editReorder, setEditReorder] = useState(String(product?.reorderPoint ?? 0));
  const [editCost, setEditCost] = useState(String(product?.unitCost ?? 0));

  if (!product) return null;

  const canEditProduct = hasPermission('products.edit');
  const canAdjustStock = hasPermission('inventory.adjust');
  const canMoveStock = hasAnyPermission([
    'inventory.receive',
    'inventory.issue',
    'inventory.transfer',
  ]);
  const canViewValuation = hasPermission('reports.inventory_valuation.view');

  const totals = getProductTotals(product, accessibleWarehouseIds);
  const status = getProductStatus(product, accessibleWarehouseIds);
  const supplier = suppliers.find((s) => s.id === product.supplierId);
  const scopedStockRows = product.warehouseStock.filter((ws) =>
    canAccessWarehouse(ws.warehouseId)
  );
  const recentMovements = movements
    .filter((m) => m.productId === product.id && canAccessWarehouse(m.warehouseId))
    .slice(0, 6);

  const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
  const chartData = product.history6m.map((qty, idx) => ({
    month: months[idx] || `M${idx + 1}`,
    qty,
  }));

  const handleSaveEdit = () => {
    updateProduct(product.id, {
      name: editName.trim() || product.name,
      reorderPoint: Math.max(0, Number(editReorder) || 0),
      unitCost: Math.max(0, Number(editCost) || 0),
    });
    setEditing(false);
  };

  return (
    <Drawer
      open={true}
      onClose={onClose}
      title={product.name}
      subtitle={`${product.sku} · ${product.barcode} · ${product.category}`}
      headerActions={
        <div className="flex items-center gap-1.5">
          {canEditProduct &&
            (editing ? (
              <button
                type="button"
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditName(product.name);
                  setEditReorder(String(product.reorderPoint));
                  setEditCost(String(product.unitCost));
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
            ))}
          {canAdjustStock ? (
            <button
              type="button"
              onClick={() =>
                openModal('record-movement', {
                  movementType: 'Adjustment',
                  productId: product.id,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
            >
              <Sliders className="w-3.5 h-3.5" />
              Adjust Stock
            </button>
          ) : (
            canMoveStock && (
              <button
                type="button"
                onClick={() =>
                  openModal('record-movement', {
                    movementType: 'Receive',
                    productId: product.id,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Log Movement
              </button>
            )
          )}
        </div>
      }
    >
      <div className="space-y-6 text-xs">
        {/* Top Hero Summary */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 pb-5 border-b border-slate-200">
          <ProductThumbnail
            imageUrl={product.imageUrl}
            name={product.name}
            category={product.category}
            size="lg"
          />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <span className="text-slate-500">
                Unit: <strong className="text-slate-800">{product.unit}</strong>
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">
                {product.batchTracked ? 'Batch tracked' : 'Standard lot'}
              </span>
              {product.expiryTracked && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-amber-700 font-medium">Expiry tracked</span>
                </>
              )}
            </div>
            <p className="text-slate-600 leading-relaxed">{product.description}</p>
          </div>
        </div>

        {/* Inline Edit Fields */}
        {editing && canEditProduct && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <label className="block font-medium text-slate-700 mb-1">Product Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 rounded bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Unit Cost (AUD)</label>
              <input
                type="number"
                step="0.01"
                value={editCost}
                onChange={(e) => setEditCost(e.target.value)}
                className="w-full px-3 py-1.5 font-mono border border-slate-200 rounded bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Reorder Point</label>
              <input
                type="number"
                value={editReorder}
                onChange={(e) => setEditReorder(e.target.value)}
                className="w-full px-3 py-1.5 font-mono border border-slate-200 rounded bg-white"
              />
            </div>
          </div>
        )}

        {/* Inventory Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
            <span className="text-slate-500 block">On Hand</span>
            <span className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
              {totals.onHand}
            </span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
            <span className="text-slate-500 block">Available</span>
            <span className="text-lg font-bold font-mono text-emerald-700 tabular-nums mt-0.5 block">
              {totals.available}
            </span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
            <span className="text-slate-500 block">Reserved</span>
            <span className="text-lg font-bold font-mono text-slate-700 tabular-nums mt-0.5 block">
              {totals.reserved}
            </span>
          </div>
          {canViewValuation ? (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
              <span className="text-slate-500 block">Stock Value</span>
              <span className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                {formatAUD(totals.value)}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
              <span className="text-slate-500 block">Reorder Point</span>
              <span className="text-lg font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                {product.reorderPoint}
              </span>
            </div>
          )}
        </div>

        {/* Product Specifications */}
        <div
          className={`grid grid-cols-2 ${
            canViewValuation ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
          } gap-3 py-3 border-y border-slate-200`}
        >
          {canViewValuation && (
            <>
              <div>
                <span className="text-slate-500 block">Unit Cost</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatAUDExact(product.unitCost)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Selling Price</span>
                <span className="font-mono font-semibold text-slate-900">
                  {product.sellingPrice ? formatAUDExact(product.sellingPrice) : 'Internal Use'}
                </span>
              </div>
            </>
          )}
          <div>
            <span className="text-slate-500 block">Reorder Level</span>
            <span className="font-mono font-semibold text-slate-900">
              {product.reorderPoint} {product.unit}
            </span>
          </div>
          {!canViewValuation && (
            <div>
              <span className="text-slate-500 block">Max Stock Target</span>
              <span className="font-mono font-semibold text-slate-900">
                {product.maxStock} {product.unit}
              </span>
            </div>
          )}
          <div>
            <span className="text-slate-500 block">Preferred Supplier</span>
            <span className="font-medium text-slate-900 truncate block">
              {supplier?.name || '—'}
            </span>
          </div>
        </div>

        {/* Warehouse Locations (scoped to assigned warehouses) */}
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-2.5 flex items-center gap-1.5">
            <WarehouseIcon className="w-3.5 h-3.5 text-slate-400" />
            {accessibleWarehouseIds === 'all'
              ? 'Warehouse Stock Distribution'
              : 'Assigned Site Stock Location'}
          </h3>
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-3 font-medium">Warehouse</th>
                  <th className="py-2 px-3 font-medium">Bin</th>
                  <th className="py-2 px-3 font-medium text-right">On Hand</th>
                  <th className="py-2 px-3 font-medium text-right">Reserved</th>
                  <th className="py-2 px-3 font-medium text-right">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedStockRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 px-3 text-center text-slate-500">
                      Not currently stocked in your assigned warehouse.
                    </td>
                  </tr>
                ) : (
                  scopedStockRows.map((ws) => {
                    const wh = warehouses.find((w) => w.id === ws.warehouseId);
                    return (
                      <tr key={`${ws.warehouseId}-${ws.locationCode}`}>
                        <td className="py-2 px-3 font-medium text-slate-800">
                          {wh?.name || ws.warehouseId}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-600">{ws.locationCode}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">{ws.onHand}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                          {ws.reserved}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                          {Math.max(0, ws.onHand - ws.reserved)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 6-Month Stock History Chart (only shown when viewing network-wide stock) */}
        {accessibleWarehouseIds === 'all' && (
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">6-Month Stock Level Trend</h3>
            <div className="h-40 border border-slate-200 rounded-lg p-3 bg-white">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '6px' }} />
                  <Area type="monotone" dataKey="qty" name="On Hand" stroke="#0F172A" fill="#E2E8F0" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Recent Movements for SKU */}
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-2">Recent Stock Movements</h3>
          {recentMovements.length === 0 ? (
            <p className="text-slate-500 py-3">No recent movements recorded for this SKU in scope.</p>
          ) : (
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {recentMovements.map((m) => (
                <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">
                      {m.type} · <span className="font-mono text-slate-500">{m.reference}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {m.fromLocation} → {m.toLocation}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        m.quantity >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                    </span>
                    <p className="text-[11px] text-slate-400 font-mono">{formatDateAU(m.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
