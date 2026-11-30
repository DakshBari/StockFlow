import React, { useState } from 'react';
import { ImageIcon, Loader2 } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { ProductCategory } from '../../types/inventory';
import { Modal } from '../ui/Modal';

const CATEGORIES: ProductCategory[] = [
  'Raw Materials',
  'Components',
  'Finished Goods',
  'Packaging',
  'Consumables',
];

export function AddProductModal() {
  const { activeModal, closeModal, suppliers, accessibleWarehouses, settings, addProduct } =
    useStockFlow();

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Components');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('Each');
  const [unitCost, setUnitCost] = useState('45.00');
  const [sellingPrice, setSellingPrice] = useState('78.00');
  const [reorderPoint, setReorderPoint] = useState('25');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || 'sup-01');
  const [warehouseId, setWarehouseId] = useState(accessibleWarehouses[0]?.id || 'wh-mel');
  const [locationCode, setLocationCode] = useState('A01-01');
  const [initialStock, setInitialStock] = useState('40');
  const [batchTracked, setBatchTracked] = useState(false);
  const [expiryTracked, setExpiryTracked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (activeModal !== 'add-product') return null;

  const selectedWh = accessibleWarehouses.find((w) => w.id === warehouseId) || accessibleWarehouses[0];
  const availableBins =
    selectedWh?.zones.flatMap((z) => z.racks.flatMap((r) => r.bins.map((b) => b.code))) ?? [
      'A01-01',
    ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || submitting) return;
    setSubmitting(true);
    setTimeout(() => {
      addProduct({
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        barcode: barcode.trim(),
        category,
        description: description.trim() || `${name.trim()} industrial stock item.`,
        unit,
        unitCost: Math.max(0, Number(unitCost) || 0),
        sellingPrice: sellingPrice ? Math.max(0, Number(sellingPrice)) : undefined,
        reorderPoint: Math.max(0, Number(reorderPoint) || 0),
        supplierId,
        warehouseId,
        locationCode,
        initialStock: Math.max(0, Number(initialStock) || 0),
        batchTracked,
        expiryTracked,
      });
      setName('');
      setSku('');
      setBarcode('');
      setDescription('');
      setSubmitting(false);
      closeModal();
    }, 180);
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Add Product"
      subtitle="Register a new SKU and assign opening warehouse stock"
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
            form="add-product-form"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 rounded-md transition-colors"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {submitting ? 'Saving Product...' : 'Create Product'}
          </button>
        </>
      }
    >
      <form id="add-product-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="flex items-center gap-4 p-3 rounded-md bg-slate-50 border border-slate-200">
          <div className="w-14 h-14 rounded-md bg-white border border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <p className="font-medium text-slate-800">Product Image Placeholder</p>
            <p className="text-slate-500 mt-0.5">
              Catalog items automatically receive a category-matched technical frame if no photo is uploaded.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Product Name *</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Stainless Check Valve 25mm"
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">SKU *</label>
            <input
              required
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. SF-CV-025"
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Barcode (EAN-13)</label>
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Auto-generated if left blank"
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ProductCategory)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Unit of Measure</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
            >
              {settings.unitsOfMeasure.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Unit Cost (AUD)</label>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Selling Price (AUD, Optional)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Preferred Supplier</label>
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
            <label className="block font-medium text-slate-700 mb-1">Reorder Point</label>
            <input
              required
              type="number"
              min="0"
              value={reorderPoint}
              onChange={(e) => setReorderPoint(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Primary Warehouse</label>
            <select
              value={warehouseId}
              onChange={(e) => {
                setWarehouseId(e.target.value);
                const wh = accessibleWarehouses.find((w) => w.id === e.target.value);
                const firstBin = wh?.zones[0]?.racks[0]?.bins[0]?.code || 'A01-01';
                setLocationCode(firstBin);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
            >
              {accessibleWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Bin Location</label>
              <select
                value={locationCode}
                onChange={(e) => setLocationCode(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md bg-white focus:outline-none focus:border-emerald-600"
              >
                {availableBins.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Initial Stock</label>
              <input
                type="number"
                min="0"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Technical specification, grade, or handling instructions..."
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={batchTracked}
                onChange={(e) => setBatchTracked(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-slate-700 font-medium">Enable Batch / Lot Tracking</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={expiryTracked}
                onChange={(e) => setExpiryTracked(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span className="text-slate-700 font-medium">Enable Expiry Date Tracking</span>
            </label>
          </div>
        </div>
      </form>
    </Modal>
  );
}
