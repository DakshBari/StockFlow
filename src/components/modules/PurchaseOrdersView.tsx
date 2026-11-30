import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowDownUp,
  CheckCircle2,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { filterScopedPurchaseOrders } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { POStatus, PurchaseOrder } from '../../types/inventory';
import { formatAUDExact, formatDateAU } from '../../utils/formatters';
import { DataPagination } from '../ui/DataPagination';
import { Drawer } from '../ui/Drawer';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

export function PurchaseOrdersView() {
  const {
    purchaseOrders,
    suppliers,
    warehouses,
    selectedPOId,
    setSelectedPOId,
    openModal,
    updatePOStatus,
    receivePOItems,
    activeUser,
    allRoles,
    hasPermission,
    canPerformAction,
  } = useStockFlow();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | POStatus | 'Overdue'>('All');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [receivingPO, setReceivingPO] = useState<PurchaseOrder | null>(null);
  const pageSize = 10;

  const canCreatePO = hasPermission('purchase_orders.create');
  const canViewValuation = hasPermission('reports.inventory_valuation.view');
  const isReceivingOnly =
    !canCreatePO &&
    !hasPermission('purchase_orders.approve') &&
    !hasPermission('purchase_orders.edit') &&
    hasPermission('purchase_orders.receive');

  const isOverdue = (po: PurchaseOrder) =>
    ['Pending', 'Ordered', 'Partially Received'].includes(po.status) &&
    po.expectedDelivery < '2026-11-30';

  const scopedPOs = useMemo(
    () => filterScopedPurchaseOrders(purchaseOrders, activeUser, allRoles),
    [purchaseOrders, activeUser, allRoles]
  );

  const summary = useMemo(() => {
    return {
      total: scopedPOs.length,
      pending: scopedPOs.filter((p) => p.status === 'Pending' || p.status === 'Draft').length,
      ordered: scopedPOs.filter((p) => p.status === 'Ordered').length,
      partial: scopedPOs.filter((p) => p.status === 'Partially Received').length,
      received: scopedPOs.filter((p) => p.status === 'Received').length,
      overdue: scopedPOs.filter(isOverdue).length,
    };
  }, [scopedPOs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedPOs
      .filter((po) => {
        const sup = suppliers.find((s) => s.id === po.supplierId);
        if (
          q &&
          !po.poNumber.toLowerCase().includes(q) &&
          !(sup?.name.toLowerCase().includes(q) ?? false)
        ) {
          return false;
        }
        if (statusFilter === 'Overdue') return isOverdue(po);
        if (statusFilter !== 'All' && po.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) =>
        sortAsc
          ? a.dateCreated.localeCompare(b.dateCreated)
          : b.dateCreated.localeCompare(a.dateCreated)
      );
  }, [scopedPOs, suppliers, search, statusFilter, sortAsc]);

  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selectedPO = scopedPOs.find((p) => p.id === selectedPOId) || null;

  const getPOTotal = (po: PurchaseOrder) =>
    po.items.reduce((sum, i) => sum + i.orderedQty * i.unitPrice, 0) * 1.1;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Purchase Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create supplier orders, monitor inbound deliveries, and receive stock into bins.
          </p>
        </div>
        {canCreatePO && (
          <button
            type="button"
            onClick={() => openModal('create-po')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] rounded-md self-start sm:self-auto transition-all shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Create Purchase Order
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: isReceivingOnly ? 'Inbound POs' : 'Total POs', value: summary.total, filter: 'All' as const },
          isReceivingOnly
            ? { label: 'Received', value: summary.received, filter: 'Received' as const }
            : { label: 'Awaiting Approval', value: summary.pending, filter: 'Pending' as const },
          { label: 'Ordered', value: summary.ordered, filter: 'Ordered' as const },
          { label: 'Partially Received', value: summary.partial, filter: 'Partially Received' as const },
          { label: 'Overdue', value: summary.overdue, filter: 'Overdue' as const, critical: summary.overdue > 0 },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => {
              setStatusFilter(card.filter);
              setPage(1);
            }}
            className={`bg-white border rounded-lg p-3.5 text-left transition-colors ${
              statusFilter === card.filter
                ? 'border-slate-900 ring-1 ring-slate-900/10'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <span className="text-xs text-slate-500 block">{card.label}</span>
            <span
              className={`text-xl font-bold font-mono tabular-nums mt-1 block ${
                card.critical ? 'text-red-600' : 'text-slate-900'
              }`}
            >
              {card.value}
            </span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200/90 rounded-lg p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search PO number or supplier..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-shadow"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'All' | POStatus | 'Overdue');
            setPage(1);
          }}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
        >
          <option value="All">All Statuses</option>
          {!isReceivingOnly && <option value="Draft">Draft</option>}
          {!isReceivingOnly && <option value="Pending">Pending</option>}
          <option value="Ordered">Ordered</option>
          <option value="Partially Received">Partially Received</option>
          <option value="Received">Received</option>
          {!isReceivingOnly && <option value="Cancelled">Cancelled</option>}
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200/90 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-4">PO Number</th>
                <th className="py-2.5 px-3">Supplier</th>
                <th className="py-2.5 px-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc(!sortAsc)}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    Created <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3">Expected Delivery</th>
                <th className="py-2.5 px-3">Warehouse</th>
                {canViewValuation && (
                  <th className="py-2.5 px-3 text-right">Total (inc GST)</th>
                )}
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={canViewValuation ? 8 : 7} className="py-10 text-center text-slate-500">
                    No purchase orders match your current filters or warehouse scope.
                  </td>
                </tr>
              ) : (
                paginated.map((po) => {
                  const sup = suppliers.find((s) => s.id === po.supplierId);
                  const wh = warehouses.find((w) => w.id === po.warehouseId);
                  const overdue = isOverdue(po);
                  const canReceive =
                    (po.status === 'Ordered' || po.status === 'Partially Received') &&
                    canPerformAction('purchase_orders.receive', po.warehouseId);
                  const canApprove =
                    (po.status === 'Pending' || po.status === 'Draft') &&
                    canPerformAction('purchase_orders.approve', po.warehouseId);
                  return (
                    <tr
                      key={po.id}
                      onClick={() => setSelectedPOId(po.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {po.poNumber}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">
                        {sup?.name || 'Supplier'}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateAU(po.dateCreated)}
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">
                        <span className={overdue ? 'text-red-600 font-semibold' : 'text-slate-600'}>
                          {formatDateAU(po.expectedDelivery)}
                        </span>
                        {overdue && (
                          <span className="ml-1.5 text-[11px] font-sans font-medium text-red-600">
                            (Overdue)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {wh?.name || 'Warehouse'}
                      </td>
                      {canViewValuation && (
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatAUDExact(getPOTotal(po))}
                        </td>
                      )}
                      <td className="py-3 px-3">
                        <StatusBadge status={po.status} />
                      </td>
                      <td
                        className="py-3 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {canReceive ? (
                          <button
                            type="button"
                            onClick={() => setReceivingPO(po)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded"
                          >
                            <ArrowDownToLine className="w-3 h-3" />
                            Receive
                          </button>
                        ) : canApprove ? (
                          <button
                            type="button"
                            onClick={() => updatePOStatus(po.id, 'Ordered')}
                            className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded"
                          >
                            Approve
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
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

      {/* PO Detail Drawer */}
      {selectedPO && (
        <Drawer
          open={true}
          onClose={() => setSelectedPOId(null)}
          title={`Purchase Order ${selectedPO.poNumber}`}
          subtitle={`${suppliers.find((s) => s.id === selectedPO.supplierId)?.name || ''} · Expected ${formatDateAU(
            selectedPO.expectedDelivery
          )}`}
          headerActions={
            <div className="flex items-center gap-2">
              {(selectedPO.status === 'Draft' || selectedPO.status === 'Pending') && (
                <>
                  {canPerformAction('purchase_orders.approve', selectedPO.warehouseId) && (
                    <button
                      type="button"
                      onClick={() => updatePOStatus(selectedPO.id, 'Ordered')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve & Order
                    </button>
                  )}
                  {canPerformAction('purchase_orders.cancel', selectedPO.warehouseId) && (
                    <button
                      type="button"
                      onClick={() => updatePOStatus(selectedPO.id, 'Cancelled')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  )}
                </>
              )}
              {(selectedPO.status === 'Ordered' || selectedPO.status === 'Partially Received') &&
                canPerformAction('purchase_orders.receive', selectedPO.warehouseId) && (
                  <button
                    type="button"
                    onClick={() => setReceivingPO(selectedPO)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Receive Stock
                  </button>
                )}
            </div>
          }
        >
          <PODetailContent po={selectedPO} />
        </Drawer>
      )}

      {/* Receive Stock Modal */}
      {receivingPO && (
        <ReceiveStockModal
          po={receivingPO}
          onClose={() => setReceivingPO(null)}
          onConfirm={(whId, loc, receipts) => {
            receivePOItems(receivingPO.id, whId, loc, receipts);
            setReceivingPO(null);
          }}
        />
      )}
    </div>
  );
}

function PODetailContent({ po }: { po: PurchaseOrder }) {
  const { suppliers, warehouses, hasPermission } = useStockFlow();
  const canViewValuation = hasPermission('reports.inventory_valuation.view');
  const sup = suppliers.find((s) => s.id === po.supplierId);
  const wh = warehouses.find((w) => w.id === po.warehouseId);
  const subtotal = po.items.reduce((s, i) => s + i.orderedQty * i.unitPrice, 0);
  const gst = subtotal * 0.1;

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between">
        <StatusBadge status={po.status} />
        <span className="font-mono text-slate-500">Created {formatDateAU(po.dateCreated)}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-lg border border-slate-200 bg-slate-50/70">
        <div>
          <span className="text-slate-500 block">Supplier</span>
          <p className="font-semibold text-slate-900 mt-0.5">{sup?.name}</p>
          <p className="text-slate-600">{sup?.contactPerson} · {sup?.phone}</p>
          <p className="text-slate-500">{sup?.email}</p>
        </div>
        <div>
          <span className="text-slate-500 block">Delivery Destination</span>
          <p className="font-semibold text-slate-900 mt-0.5">{wh?.name}</p>
          <p className="text-slate-600">{wh?.address}</p>
          <p className="text-slate-500">
            {wh?.city} {wh?.state} {wh?.postcode}
          </p>
        </div>
      </div>

      {/* Items */}
      <div className="border border-slate-200 rounded-lg overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2 px-3 font-medium">Item</th>
              <th className="py-2 px-3 font-medium text-right">Ordered</th>
              <th className="py-2 px-3 font-medium text-right">Received</th>
              {canViewValuation && (
                <>
                  <th className="py-2 px-3 font-medium text-right">Unit Price</th>
                  <th className="py-2 px-3 font-medium text-right">Line Total</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {po.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 px-3">
                  <p className="font-medium text-slate-900">{item.productName}</p>
                  <p className="font-mono text-[11px] text-slate-500">{item.sku}</p>
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.orderedQty}</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                  {item.receivedQty}
                </td>
                {canViewValuation && (
                  <>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatAUDExact(item.unitPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                      {formatAUDExact(item.orderedQty * item.unitPrice)}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {canViewValuation && (
          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex flex-col items-end gap-1 font-mono tabular-nums">
            <div className="flex justify-between w-48 text-slate-600">
              <span>Subtotal</span>
              <span>{formatAUDExact(subtotal)}</span>
            </div>
            <div className="flex justify-between w-48 text-slate-600">
              <span>GST (10%)</span>
              <span>{formatAUDExact(gst)}</span>
            </div>
            <div className="flex justify-between w-48 text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total (AUD)</span>
              <span>{formatAUDExact(subtotal + gst)}</span>
            </div>
          </div>
        )}
      </div>

      {po.notes && (
        <div className="p-3 rounded-md border border-slate-200 bg-white text-slate-700">
          <span className="font-semibold text-slate-900">Notes: </span>
          {po.notes}
        </div>
      )}

      {/* Timeline */}
      <div>
        <h3 className="font-semibold text-slate-900 mb-2">Order Timeline</h3>
        <div className="space-y-2 border-l-2 border-slate-200 pl-3.5 ml-1">
          {po.timeline.map((step, i) => (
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

function ReceiveStockModal({
  po,
  onClose,
  onConfirm,
}: {
  po: PurchaseOrder;
  onClose: () => void;
  onConfirm: (
    warehouseId: string,
    locationCode: string,
    receipts: { itemId: string; qtyReceivedNow: number }[]
  ) => void;
}) {
  const { accessibleWarehouses } = useStockFlow();
  const initialWhId = accessibleWarehouses.some((w) => w.id === po.warehouseId)
    ? po.warehouseId
    : accessibleWarehouses[0]?.id || po.warehouseId;
  const [warehouseId, setWarehouseId] = useState(initialWhId);
  const wh = accessibleWarehouses.find((w) => w.id === warehouseId);
  const bins = wh?.zones.flatMap((z) => z.racks.flatMap((r) => r.bins.map((b) => b.code))) ?? ['A01-01'];
  const [locationCode, setLocationCode] = useState(bins[0] || 'A01-01');

  const [qtys, setQtys] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    po.items.forEach((i) => {
      init[i.id] = Math.max(0, i.orderedQty - i.receivedQty);
    });
    return init;
  });

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={`Receive Stock — ${po.poNumber}`}
      subtitle="Enter full or partial quantities received and confirm put-away bin"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirm(
                warehouseId,
                locationCode,
                po.items.map((i) => ({ itemId: i.id, qtyReceivedNow: qtys[i.id] ?? 0 }))
              )
            }
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Confirm Stock Receipt
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Receiving Warehouse</label>
            <select
              value={warehouseId}
              onChange={(e) => {
                setWarehouseId(e.target.value);
                const nextWh = accessibleWarehouses.find((w) => w.id === e.target.value);
                setLocationCode(nextWh?.zones[0]?.racks[0]?.bins[0]?.code || 'A01-01');
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {accessibleWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Put-Away Location / Bin</label>
            <select
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md bg-white"
            >
              {bins.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border border-slate-200 rounded-md overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-3 font-medium">Product</th>
                <th className="py-2 px-3 font-medium text-right">Ordered</th>
                <th className="py-2 px-3 font-medium text-right">Already Rec&apos;d</th>
                <th className="py-2 px-3 font-medium text-right">Receive Now</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {po.items.map((item) => {
                const remaining = Math.max(0, item.orderedQty - item.receivedQty);
                return (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-slate-900">{item.productName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{item.sku}</p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {item.orderedQty}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                      {item.receivedQty}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <input
                        type="number"
                        min="0"
                        max={remaining}
                        value={qtys[item.id] ?? 0}
                        onChange={(e) =>
                          setQtys((prev) => ({
                            ...prev,
                            [item.id]: Math.min(remaining, Math.max(0, Number(e.target.value))),
                          }))
                        }
                        className="w-24 px-2.5 py-1 text-right font-mono border border-slate-200 rounded"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
