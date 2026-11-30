import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Factory,
  Layers,
  Play,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { ProductionOrder } from '../../types/inventory';
import { formatDateAU, getProductTotals } from '../../utils/formatters';
import { Drawer } from '../ui/Drawer';
import { StatusBadge } from '../ui/StatusBadge';

export function ManufacturingView() {
  const {
    productionOrders,
    boms,
    products,
    warehouses,
    selectedProductionId,
    setSelectedProductionId,
    openModal,
    advanceProductionOrder,
    hasPermission,
    canAccessWarehouse,
    accessibleWarehouseIds,
    canPerformAction,
  } = useStockFlow();

  const [tab, setTab] = useState<'orders' | 'boms'>('orders');

  const canManageBom = hasPermission('manufacturing.bom.manage');
  const canCreateOrder = hasPermission('manufacturing.order.create');

  const scopedOrders = productionOrders.filter((o) => canAccessWarehouse(o.warehouseId));

  const activeCount = scopedOrders.filter(
    (o) => o.status !== 'Completed' && o.status !== 'Cancelled'
  ).length;
  const scheduledCount = scopedOrders.filter(
    (o) => o.status === 'Planned' || o.status === 'Ready' || o.status === 'Draft'
  ).length;
  const inProgressCount = scopedOrders.filter((o) => o.status === 'In Progress').length;
  const completedMonthCount = scopedOrders.filter((o) => o.status === 'Completed').length;

  const getAvailability = (order: ProductionOrder) => {
    const bom = boms.find((b) => b.id === order.bomId);
    if (!bom) return { ready: true, missing: 0 };
    let missing = 0;
    bom.components.forEach((comp) => {
      const prod = products.find((p) => p.id === comp.productId);
      const avail = prod ? getProductTotals(prod, accessibleWarehouseIds).available : 0;
      if (avail < comp.quantity * order.quantity) missing += 1;
    });
    return { ready: missing === 0, missing };
  };

  const selectedOrder =
    scopedOrders.find((o) => o.id === selectedProductionId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manufacturing</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Lightweight assembly workflows, Bills of Materials (BOMs), and component consumption.
          </p>
        </div>
        {(canManageBom || canCreateOrder) && (
          <div className="flex items-center gap-2">
            {canManageBom && (
              <button
                type="button"
                onClick={() => openModal('create-bom')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md"
              >
                <Layers className="w-3.5 h-3.5" />
                New BOM
              </button>
            )}
            {canCreateOrder && (
              <button
                type="button"
                onClick={() => openModal('create-production')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Production Order
              </button>
            )}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500">Active Production Orders</span>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {activeCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500">Scheduled</span>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {scheduledCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500">In Progress</span>
          <p className="text-2xl font-bold font-mono text-sky-700 tabular-nums mt-1">
            {inProgressCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <span className="text-xs text-slate-500">Completed This Month</span>
          <p className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
            {completedMonthCount}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
            tab === 'orders' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Production Orders ({scopedOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('boms')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
            tab === 'boms' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Bills of Materials ({boms.length})
        </button>
      </div>

      {tab === 'orders' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Order Number</th>
                  <th className="py-2.5 px-3">Finished Product</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3">Warehouse</th>
                  <th className="py-2.5 px-3">Planned Start</th>
                  <th className="py-2.5 px-3">Planned Completion</th>
                  <th className="py-2.5 px-3">Components</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      No production orders assigned to your permitted warehouses.
                    </td>
                  </tr>
                ) : (
                  scopedOrders.map((order) => {
                    const fp = products.find((p) => p.id === order.finishedProductId);
                    const wh = warehouses.find((w) => w.id === order.warehouseId);
                    const avail = getAvailability(order);
                    return (
                      <tr
                        key={order.id}
                        onClick={() => setSelectedProductionId(order.id)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Factory className="w-3.5 h-3.5 text-slate-400" />
                            {order.orderNumber}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          {fp?.name || 'Product'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                          {order.quantity}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {wh?.name || 'Warehouse'}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {formatDateAU(order.plannedStart)}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                          {formatDateAU(order.plannedCompletion)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {order.status === 'Completed' || order.materialsReserved ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {order.status === 'Completed' ? 'Consumed' : 'Reserved'}
                            </span>
                          ) : avail.ready ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              All Available
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {avail.missing} Shortage
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {boms.map((bom) => {
            const fp = products.find((p) => p.id === bom.finishedProductId);
            return (
              <div
                key={bom.id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-slate-500">{bom.code}</p>
                    <h3 className="text-sm font-semibold text-slate-900">{bom.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Output: <strong className="text-slate-800">{fp?.name}</strong> ({fp?.sku})
                    </p>
                  </div>
                  {canCreateOrder && (
                    <button
                      type="button"
                      onClick={() => openModal('create-production')}
                      className="px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded shrink-0"
                    >
                      Build Batch
                    </button>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-2.5 space-y-1.5 text-xs">
                  {bom.components.map((comp) => {
                    const cp = products.find((p) => p.id === comp.productId);
                    return (
                      <div key={comp.productId} className="flex items-center justify-between">
                        <span className="text-slate-700">
                          {cp?.name || 'Component'}{' '}
                          <span className="font-mono text-slate-400">({cp?.sku})</span>
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {comp.quantity} {cp?.unit || ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Production Order Detail Drawer */}
      {selectedOrder && (
        <Drawer
          open={true}
          onClose={() => setSelectedProductionId(null)}
          title={`Production Order ${selectedOrder.orderNumber}`}
          subtitle={`${
            products.find((p) => p.id === selectedOrder.finishedProductId)?.name || ''
          } · Planned Qty: ${selectedOrder.quantity}`}
        >
          <ProductionOrderDetail
            order={selectedOrder}
            canEditOrder={canPerformAction('manufacturing.order.edit', selectedOrder.warehouseId)}
            canCompleteOrder={canPerformAction('manufacturing.order.complete', selectedOrder.warehouseId)}
            onAction={(act, scrap) => advanceProductionOrder(selectedOrder.id, act, scrap)}
          />
        </Drawer>
      )}
    </div>
  );
}

function ProductionOrderDetail({
  order,
  canEditOrder,
  canCompleteOrder,
  onAction,
}: {
  order: ProductionOrder;
  canEditOrder: boolean;
  canCompleteOrder: boolean;
  onAction: (action: 'reserve' | 'start' | 'consume' | 'scrap' | 'complete', scrapQty?: number) => void;
}) {
  const { boms, products, warehouses, accessibleWarehouseIds } = useStockFlow();
  const [scrapInput, setScrapInput] = useState('1');

  const bom = boms.find((b) => b.id === order.bomId);
  const fp = products.find((p) => p.id === order.finishedProductId);
  const wh = warehouses.find((w) => w.id === order.warehouseId);

  const progressPct =
    order.status === 'Completed'
      ? 100
      : order.status === 'In Progress'
      ? 65
      : order.materialsReserved
      ? 35
      : 15;

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between">
        <StatusBadge status={order.status} />
        <span className="font-mono text-slate-500">
          {wh?.name} · Due {formatDateAU(order.plannedCompletion)}
        </span>
      </div>

      <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
        <div className="flex justify-between font-medium text-slate-700">
          <span>Workflow Progress</span>
          <span className="font-mono">{progressPct}%</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 rounded-full transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-500 pt-1">
          <span>Target: {order.quantity} × {fp?.name}</span>
          <span>Scrap Recorded: {order.scrapQty}</span>
        </div>
      </div>

      {/* Required Components Table */}
      <div>
        <h3 className="font-semibold text-slate-900 mb-2">
          Bill of Materials ({bom?.code})
        </h3>
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-3 font-medium">Component</th>
                <th className="py-2 px-3 font-medium text-right">Required</th>
                <th className="py-2 px-3 font-medium text-right">Available</th>
                <th className="py-2 px-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bom?.components.map((comp) => {
                const prod = products.find((p) => p.id === comp.productId);
                const req = comp.quantity * order.quantity;
                const avail = prod ? getProductTotals(prod, accessibleWarehouseIds).available : 0;
                const ok = avail >= req || order.materialsReserved || order.status === 'Completed';
                return (
                  <tr key={comp.productId}>
                    <td className="py-2 px-3">
                      <p className="font-medium text-slate-900">{prod?.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{prod?.sku}</p>
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">
                      {req}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{avail}</td>
                    <td className="py-2 px-3">
                      {order.consumedRecorded ? (
                        <span className="text-emerald-700 font-medium">Consumed</span>
                      ) : order.materialsReserved ? (
                        <span className="text-sky-700 font-medium">Reserved</span>
                      ) : ok ? (
                        <span className="text-emerald-700 font-medium">Ready</span>
                      ) : (
                        <span className="text-red-600 font-semibold">Shortage</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Actions */}
      {order.status !== 'Completed' && order.status !== 'Cancelled' && (canEditOrder || canCompleteOrder) && (
        <div className="p-4 rounded-lg border border-slate-200 bg-white space-y-3">
          <h3 className="font-semibold text-slate-900">Production Actions</h3>
          <div className="flex flex-wrap gap-2">
            {canEditOrder && !order.materialsReserved && (
              <button
                type="button"
                onClick={() => onAction('reserve')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Reserve Materials
              </button>
            )}
            {canEditOrder && order.status !== 'In Progress' && (
              <button
                type="button"
                onClick={() => onAction('start')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
              >
                <Play className="w-3.5 h-3.5" />
                Start Production
              </button>
            )}
            {canEditOrder && !order.consumedRecorded && (
              <button
                type="button"
                onClick={() => onAction('consume')}
                className="px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
              >
                Record Material Consumption
              </button>
            )}
            {canCompleteOrder && (
              <button
                type="button"
                onClick={() => onAction('complete')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Complete & Receive Finished Goods
              </button>
            )}
          </div>

          {canEditOrder && (
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-slate-600">Log scrap/waste units:</span>
              <input
                type="number"
                min="1"
                value={scrapInput}
                onChange={(e) => setScrapInput(e.target.value)}
                className="w-16 px-2 py-1 font-mono border border-slate-200 rounded"
              />
              <button
                type="button"
                onClick={() => onAction('scrap', Math.max(1, Number(scrapInput) || 1))}
                className="px-2.5 py-1 text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded font-medium"
              >
                Record Scrap
              </button>
            </div>
          )}
        </div>
      )}

      {/* Timeline */}
      <div>
        <h3 className="font-semibold text-slate-900 mb-2">Production Timeline</h3>
        <div className="space-y-2 border-l-2 border-slate-200 pl-3.5 ml-1">
          {order.timeline.map((step, i) => (
            <div key={i}>
              <p className="font-medium text-slate-800">{step.label}</p>
              <p className="text-[11px] text-slate-500 font-mono">
                {step.date} · {step.user}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
