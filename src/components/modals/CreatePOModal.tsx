import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { formatAUDExact } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

interface LineDraft {
  productId: string;
  orderedQty: number;
  unitPrice: number;
}

export function CreatePOModal() {
  const {
    activeModal,
    modalPrefill,
    closeModal,
    suppliers,
    accessibleWarehouses,
    products,
    createPurchaseOrder,
  } = useStockFlow();

  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || 'sup-01');
  const [warehouseId, setWarehouseId] = useState(accessibleWarehouses[0]?.id || 'wh-mel');
  const [expectedDelivery, setExpectedDelivery] = useState('2026-12-08');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<LineDraft[]>([
    { productId: products[0]?.id || 'prod-01', orderedQty: 10, unitPrice: products[0]?.unitCost || 100 },
  ]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activeModal === 'create-po') {
      if (modalPrefill.productId) {
        const prod = products.find((p) => p.id === modalPrefill.productId);
        if (prod) {
          setSupplierId(prod.supplierId);
          setLines([
            {
              productId: prod.id,
              orderedQty: Math.max(10, prod.reorderPoint * 2),
              unitPrice: prod.unitCost,
            },
          ]);
        }
      } else if (modalPrefill.supplierId) {
        setSupplierId(modalPrefill.supplierId);
      }
    }
  }, [activeModal, modalPrefill, products]);

  if (activeModal !== 'create-po') return null;

  const subtotal = lines.reduce((sum, l) => sum + l.orderedQty * l.unitPrice, 0);
  const gst = subtotal * 0.1;
  const total = subtotal + gst;

  const handleAddLine = () => {
    const nextProd = products[lines.length % products.length];
    setLines((prev) => [
      ...prev,
      { productId: nextProd.id, orderedQty: 20, unitPrice: nextProd.unitCost },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lines.length === 0 || submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      createPurchaseOrder({
        supplierId,
        warehouseId,
        expectedDelivery,
        notes: notes.trim(),
        items: lines.filter((l) => l.orderedQty > 0),
      });
      setNotes('');
      setSubmitting(false);
      closeModal();
    }, 180);
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Create Purchase Order"
      subtitle="Issue a supplier order in AUD (10% GST calculated automatically)"
      size="lg"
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
            form="create-po-form"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 rounded-md transition-colors"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {submitting ? 'Creating Order...' : 'Submit Purchase Order'}
          </button>
        </>
      }
    >
      <form id="create-po-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Supplier</label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Delivery Warehouse</label>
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
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Expected Delivery</label>
            <input
              required
              type="date"
              value={expectedDelivery}
              onChange={(e) => setExpectedDelivery(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
            <span className="font-semibold text-slate-800">Order Line Items</span>
            <button
              type="button"
              onClick={handleAddLine}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product Line
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 p-3 items-center">
                <div className="col-span-12 sm:col-span-6">
                  <select
                    value={line.productId}
                    onChange={(e) => {
                      const prod = products.find((p) => p.id === e.target.value);
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx
                            ? {
                                ...l,
                                productId: e.target.value,
                                unitPrice: prod ? prod.unitCost : l.unitPrice,
                              }
                            : l
                        )
                      );
                    }}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white text-xs"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-5 sm:col-span-2">
                  <input
                    type="number"
                    min="1"
                    value={line.orderedQty}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, orderedQty: Math.max(1, Number(e.target.value)) } : l
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded text-right"
                    placeholder="Qty"
                  />
                </div>

                <div className="col-span-5 sm:col-span-3">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.unitPrice}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, unitPrice: Math.max(0, Number(e.target.value)) } : l
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded text-right"
                    placeholder="Unit $"
                  />
                </div>

                <div className="col-span-2 sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={lines.length === 1}
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    aria-label="Remove line"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex flex-col items-end gap-1 font-mono tabular-nums">
            <div className="flex justify-between w-52 text-slate-600">
              <span>Subtotal (ex GST)</span>
              <span>{formatAUDExact(subtotal)}</span>
            </div>
            <div className="flex justify-between w-52 text-slate-600">
              <span>GST (10%)</span>
              <span>{formatAUDExact(gst)}</span>
            </div>
            <div className="flex justify-between w-52 text-sm font-semibold text-slate-900 pt-1 border-t border-slate-200">
              <span>Total (AUD)</span>
              <span>{formatAUDExact(total)}</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Delivery Instructions / Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Dock hours, reference numbers, or packaging instructions..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
          />
        </div>
      </form>
    </Modal>
  );
}
