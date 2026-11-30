import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowLeftRight, ExternalLink, ScanBarcode, Search } from 'lucide-react';
import { filterScopedProducts } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { getProductStatus, getProductTotals } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { ProductThumbnail } from '../ui/ProductThumbnail';
import { StatusBadge } from '../ui/StatusBadge';

export function MobileScannerModal() {
  const {
    activeModal,
    closeModal,
    products,
    accessibleWarehouses,
    accessibleWarehouseIds,
    hasPermission,
    openModal,
    setRoute,
    setSelectedProductId,
    recordMovement,
  } = useStockFlow();

  const scopedProducts = filterScopedProducts(products, accessibleWarehouseIds);

  const [codeInput, setCodeInput] = useState(scopedProducts[0]?.barcode || '9312004004012');
  const [scannedProductId, setScannedProductId] = useState<string>(
    scopedProducts[0]?.id || 'prod-01'
  );

  useEffect(() => {
    if (activeModal === 'mobile-scanner' && scopedProducts.length > 0) {
      const stillValid = scopedProducts.some((p) => p.id === scannedProductId);
      if (!stillValid) {
        setScannedProductId(scopedProducts[0].id);
        setCodeInput(scopedProducts[0].barcode);
      }
    }
  }, [activeModal, scopedProducts, scannedProductId]);

  if (activeModal !== 'mobile-scanner') return null;

  const matchedProduct =
    scopedProducts.find((p) => p.id === scannedProductId) ||
    scopedProducts.find(
      (p) =>
        p.barcode.toLowerCase() === codeInput.trim().toLowerCase() ||
        p.sku.toLowerCase() === codeInput.trim().toLowerCase()
    );

  const handleLookup = (val: string) => {
    setCodeInput(val);
    const found = scopedProducts.find(
      (p) =>
        p.barcode.toLowerCase() === val.trim().toLowerCase() ||
        p.sku.toLowerCase() === val.trim().toLowerCase()
    );
    if (found) setScannedProductId(found.id);
  };

  const quickPresets = scopedProducts.slice(0, 4);
  const canReceive = hasPermission('inventory.receive');
  const canTransfer = hasPermission('inventory.transfer');

  const scopedPrimaryBin = matchedProduct
    ? matchedProduct.warehouseStock.find(
        (ws) => accessibleWarehouseIds === 'all' || accessibleWarehouseIds.includes(ws.warehouseId)
      )
    : undefined;
  const primaryWh = scopedPrimaryBin
    ? accessibleWarehouses.find((w) => w.id === scopedPrimaryBin.warehouseId)
    : accessibleWarehouses[0];

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Floor Barcode Scanner"
      subtitle="Simulated handheld & mobile camera barcode lookup"
      size="md"
    >
      <div className="space-y-4">
        {/* Simulated Optical Scanner Frame */}
        <div className="relative bg-slate-900 rounded-lg p-5 text-white overflow-hidden border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ScanBarcode className="w-4 h-4 text-emerald-400" />
              EAN-13 / SKU Optical Reader Ready
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              {primaryWh?.code || 'MEL-01'} Handheld
            </span>
          </div>

          <div className="h-24 rounded border border-dashed border-slate-600 bg-slate-950/60 flex flex-col items-center justify-center relative">
            <div className="w-3/4 h-[1px] bg-emerald-400/80 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
            <span className="mt-2 font-mono text-xs tracking-widest text-slate-300">
              {matchedProduct ? matchedProduct.barcode : codeInput || 'ALIGN BARCODE'}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {quickPresets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleLookup(p.barcode)}
                className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                  matchedProduct?.id === p.id
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {p.sku}
              </button>
            ))}
          </div>
        </div>

        {/* Manual entry */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => handleLookup(e.target.value)}
            placeholder="Scan or enter barcode / SKU (e.g. SF-MT-150)"
            className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
          />
        </div>

        {/* Scanned Result Card */}
        {matchedProduct ? (
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ProductThumbnail
                  imageUrl={matchedProduct.imageUrl}
                  name={matchedProduct.name}
                  category={matchedProduct.category}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {matchedProduct.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    {matchedProduct.sku} · {matchedProduct.barcode}
                  </p>
                </div>
              </div>
              <StatusBadge status={getProductStatus(matchedProduct, accessibleWarehouseIds)} />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-xs">
              <div>
                <span className="text-slate-500 block">On Hand</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {getProductTotals(matchedProduct, accessibleWarehouseIds).onHand} {matchedProduct.unit}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Available</span>
                <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {getProductTotals(matchedProduct, accessibleWarehouseIds).available} {matchedProduct.unit}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Site Bin</span>
                <span className="font-mono font-medium text-slate-800">
                  {primaryWh?.code || 'MEL-01'} / {scopedPrimaryBin?.locationCode || 'A01-01'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {canReceive && (
                <button
                  type="button"
                  onClick={() => {
                    const whId = scopedPrimaryBin?.warehouseId || accessibleWarehouses[0]?.id || 'wh-mel';
                    recordMovement({
                      productId: matchedProduct.id,
                      type: 'Received',
                      quantity: 5,
                      warehouseId: whId,
                      notes: 'Quick floor barcode scan receipt (+5)',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  Quick Receive +5
                </button>
              )}
              {canTransfer && (
                <button
                  type="button"
                  onClick={() =>
                    openModal('record-movement', {
                      movementType: 'Transfer',
                      productId: matchedProduct.id,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Transfer
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRoute('products');
                  setSelectedProductId(matchedProduct.id);
                  closeModal();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md ml-auto"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Details
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 border border-slate-200 rounded-lg text-center text-xs text-slate-500">
            No matching SKU or barcode found. Try selecting a preset SKU above.
          </div>
        )}
      </div>
    </Modal>
  );
}
