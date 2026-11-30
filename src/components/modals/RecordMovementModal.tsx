import React, { useEffect, useMemo, useState } from 'react';
import { filterScopedProducts } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { MovementType } from '../../types/inventory';
import { getProductTotals } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

type ActionKind = 'Receive' | 'Issue' | 'Transfer' | 'Adjustment';

const MAP_TO_MOVEMENT: Record<ActionKind, MovementType> = {
  Receive: 'Received',
  Issue: 'Issued',
  Transfer: 'Transfer',
  Adjustment: 'Adjustment',
};

export function RecordMovementModal() {
  const {
    activeModal,
    modalPrefill,
    closeModal,
    products,
    accessibleWarehouses,
    accessibleWarehouseIds,
    hasPermission,
    recordMovement,
  } = useStockFlow();

  const allowedKinds = useMemo<ActionKind[]>(() => {
    const list: ActionKind[] = [];
    if (hasPermission('inventory.receive')) list.push('Receive');
    if (hasPermission('inventory.issue')) list.push('Issue');
    if (hasPermission('inventory.transfer')) list.push('Transfer');
    if (hasPermission('inventory.adjust')) list.push('Adjustment');
    return list;
  }, [hasPermission]);

  const scopedProducts = useMemo(
    () => filterScopedProducts(products, accessibleWarehouseIds),
    [products, accessibleWarehouseIds]
  );

  const [kind, setKind] = useState<ActionKind>(allowedKinds[0] || 'Receive');
  const [productId, setProductId] = useState(scopedProducts[0]?.id || 'prod-01');
  const [warehouseId, setWarehouseId] = useState(accessibleWarehouses[0]?.id || 'wh-mel');
  const [toWarehouseId, setToWarehouseId] = useState(
    accessibleWarehouses[1]?.id || accessibleWarehouses[0]?.id || 'wh-mel'
  );
  const [toLocationCode, setToLocationCode] = useState('A01-02');
  const [quantity, setQuantity] = useState('10');
  const [adjDirection, setAdjDirection] = useState<'add' | 'remove'>('add');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (activeModal === 'record-movement') {
      const requested = modalPrefill.movementType;
      if (requested && allowedKinds.includes(requested)) {
        setKind(requested);
      } else if (allowedKinds.length > 0) {
        setKind(allowedKinds[0]);
      }
      if (
        modalPrefill.productId &&
        scopedProducts.some((p) => p.id === modalPrefill.productId)
      ) {
        setProductId(modalPrefill.productId);
      } else if (scopedProducts[0]) {
        setProductId(scopedProducts[0].id);
      }
      const defaultWh = accessibleWarehouses[0]?.id || 'wh-mel';
      setWarehouseId(defaultWh);
      setToWarehouseId(accessibleWarehouses[1]?.id || defaultWh);
    }
  }, [activeModal, modalPrefill, allowedKinds, accessibleWarehouses, scopedProducts]);

  if (activeModal !== 'record-movement') return null;

  const selectedProduct = scopedProducts.find((p) => p.id === productId);
  const currentWhStock =
    selectedProduct?.warehouseStock.find((ws) => ws.warehouseId === warehouseId)?.onHand ?? 0;

  const isSingleWarehouseScope = accessibleWarehouses.length === 1;
  const destWhObj = accessibleWarehouses.find(
    (w) => w.id === (isSingleWarehouseScope ? warehouseId : toWarehouseId)
  );
  const destBins =
    destWhObj?.zones.flatMap((z) => z.racks.flatMap((r) => r.bins.map((b) => b.code))) ?? [
      'A01-01',
      'A01-02',
    ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.abs(Number(quantity) || 0);
    const signedQty = kind === 'Adjustment' && adjDirection === 'remove' ? -num : num;
    const ok = recordMovement({
      productId,
      type: MAP_TO_MOVEMENT[kind],
      quantity: signedQty,
      warehouseId,
      toWarehouseId:
        kind === 'Transfer'
          ? isSingleWarehouseScope
            ? warehouseId
            : toWarehouseId
          : undefined,
      toLocationCode: kind === 'Transfer' ? toLocationCode : undefined,
      notes: notes.trim() || undefined,
    });
    if (ok) {
      setNotes('');
      closeModal();
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Record Stock Movement"
      subtitle={
        isSingleWarehouseScope
          ? `Scoped to ${accessibleWarehouses[0]?.name || 'assigned site'}`
          : 'Log inbound receipts, outbound dispatches, transfers, or adjustments'
      }
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="record-movement-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Confirm Movement
          </button>
        </>
      }
    >
      <form id="record-movement-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Segmented Movement Type Selector (filtered by permissions) */}
        <div>
          <label className="block font-medium text-slate-700 mb-1.5">Movement Type</label>
          <div
            className={`grid gap-1 p-1 bg-slate-100 rounded-md`}
            style={{ gridTemplateColumns: `repeat(${Math.max(1, allowedKinds.length)}, minmax(0, 1fr))` }}
          >
            {allowedKinds.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setKind(t)}
                className={`py-1.5 rounded text-xs font-medium transition-colors ${
                  kind === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          {!allowedKinds.includes('Adjustment') && (
            <p className="text-[11px] text-slate-500 mt-1">
              Manual inventory adjustments require Inventory Manager or Owner approval.
            </p>
          )}
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Product / SKU</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
          >
            {scopedProducts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} ({getProductTotals(p, accessibleWarehouseIds).onHand} {p.unit} in scope)
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {kind === 'Transfer'
                ? 'Source Warehouse'
                : kind === 'Receive'
                ? 'Destination Warehouse'
                : 'Warehouse'}
            </label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
            >
              {accessibleWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1 font-mono">
              Current in site: {currentWhStock} {selectedProduct?.unit || 'units'}
            </p>
          </div>

          {kind === 'Transfer' ? (
            isSingleWarehouseScope ? (
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Destination Bin ({destWhObj?.code || 'MEL-01'})
                </label>
                <select
                  value={toLocationCode}
                  onChange={(e) => setToLocationCode(e.target.value)}
                  className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
                >
                  {destBins.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Intra-site bin relocation only
                </p>
              </div>
            ) : (
              <div>
                <label className="block font-medium text-slate-700 mb-1">Destination Warehouse</label>
                <select
                  value={toWarehouseId}
                  onChange={(e) => setToWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
                >
                  {accessibleWarehouses
                    .filter((w) => w.id !== warehouseId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                </select>
              </div>
            )
          ) : kind === 'Adjustment' ? (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Adjustment Direction</label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setAdjDirection('add')}
                  className={`py-1.5 rounded text-xs font-medium ${
                    adjDirection === 'add' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Increase (+)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjDirection('remove')}
                  className={`py-1.5 rounded text-xs font-medium ${
                    adjDirection === 'remove' ? 'bg-white text-red-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Decrease (−)
                </button>
              </div>
            </div>
          ) : (
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {kind === 'Receive' ? 'Source / Packing Slip Ref' : 'Customer / Dispatch Ref'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={kind === 'Receive' ? 'e.g. Consignment #4821' : 'e.g. Sales Order #SO-9104'}
                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">
            Quantity ({selectedProduct?.unit || 'Units'})
          </label>
          <input
            required
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
          />
        </div>

        {(kind === 'Transfer' || kind === 'Adjustment') && (
          <div>
            <label className="block font-medium text-slate-700 mb-1">Reason / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                kind === 'Transfer'
                  ? isSingleWarehouseScope
                    ? 'e.g. Moving pallet to Dispatch staging bin'
                    : 'e.g. Interstate stock balancing'
                  : 'e.g. Damaged packaging write-off'
              }
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
