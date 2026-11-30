import { useState } from 'react';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Lock, Plus, Send } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { formatDateAU } from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';

export function StocktakesView() {
  const {
    stocktakes,
    warehouses,
    selectedStocktakeId,
    setSelectedStocktakeId,
    updateStocktakeCount,
    submitStocktakeForReview,
    completeStocktake,
    openModal,
    hasPermission,
    canAccessWarehouse,
    canPerformAction,
  } = useStockFlow();

  const [tab, setTab] = useState<'active' | 'completed'>('active');

  const scopedStocktakes = stocktakes.filter((s) => canAccessWarehouse(s.warehouseId));
  const activeSt = scopedStocktakes.find((s) => s.id === selectedStocktakeId);

  const canCreateStocktake = hasPermission('stocktake.create');

  if (activeSt) {
    const wh = warehouses.find((w) => w.id === activeSt.warehouseId);
    const countedCount = activeSt.items.filter((i) => i.countedQty !== null).length;
    const progressPct =
      activeSt.items.length > 0 ? Math.round((countedCount / activeSt.items.length) * 100) : 0;

    const totalVarianceUnits = activeSt.items.reduce((sum, i) => {
      if (i.countedQty === null) return sum;
      return sum + (i.countedQty - i.expectedQty);
    }, 0);

    const varianceItems = activeSt.items.filter(
      (i) => i.countedQty !== null && i.countedQty !== i.expectedQty
    ).length;

    const canPerform = canPerformAction('stocktake.perform', activeSt.warehouseId);
    const canReconcile = canPerformAction('stocktake.reconcile', activeSt.warehouseId);
    const canEditCounts =
      canPerform &&
      (canReconcile
        ? activeSt.status !== 'Completed'
        : activeSt.status !== 'Completed' && activeSt.status !== 'Review');

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedStocktakeId(null)}
              className="p-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              aria-label="Back to stocktakes"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900">
                  {activeSt.code} — {activeSt.name}
                </h1>
                <StatusBadge status={activeSt.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {wh?.name} · {activeSt.type} · Assigned to {activeSt.assignedUser} ·{' '}
                <span className="font-mono">{formatDateAU(activeSt.date)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {activeSt.status !== 'Completed' && canPerform && !canReconcile && activeSt.status !== 'Review' && (
              <button
                type="button"
                onClick={() => submitStocktakeForReview(activeSt.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
              >
                <Send className="w-3.5 h-3.5" />
                Submit Counts for Review
              </button>
            )}

            {activeSt.status === 'Review' && !canReconcile && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                <Lock className="w-3.5 h-3.5" />
                Awaiting Manager Reconciliation
              </span>
            )}

            {activeSt.status !== 'Completed' && canReconcile && (
              <button
                type="button"
                onClick={() => completeStocktake(activeSt.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                Complete & Reconcile Stocktake
              </button>
            )}
          </div>
        </div>

        {/* Summary & Progress */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 md:col-span-2">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700">
                Counting Progress ({countedCount} of {activeSt.items.length} items)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">{activeSt.description}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-center">
            <span className="text-xs text-slate-500">Reconciliation Variance Summary</span>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {totalVarianceUnits > 0 ? `+${totalVarianceUnits}` : totalVarianceUnits} units
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {varianceItems} SKU{varianceItems === 1 ? '' : 's'} with discrepancy
            </p>
          </div>
        </div>

        {/* Counting Table */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Product</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3 text-right">Expected Qty</th>
                  <th className="py-2.5 px-3 text-right">Counted Qty</th>
                  <th className="py-2.5 px-3 text-right">Variance</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeSt.items.map((item) => {
                  const variance =
                    item.countedQty !== null ? item.countedQty - item.expectedQty : null;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">{item.productName}</td>
                      <td className="py-3 px-3 font-mono text-slate-600">{item.sku}</td>
                      <td className="py-3 px-3 font-mono text-slate-700">{item.locationCode}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {item.expectedQty}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {canEditCounts ? (
                          <input
                            type="number"
                            min="0"
                            value={item.countedQty === null ? '' : item.countedQty}
                            placeholder="Enter count"
                            onChange={(e) => {
                              const v = e.target.value;
                              updateStocktakeCount(
                                activeSt.id,
                                item.id,
                                v === '' ? null : Math.max(0, Number(v))
                              );
                            }}
                            className="w-24 px-2.5 py-1 text-right font-mono border border-slate-200 rounded bg-white focus:outline-none focus:border-emerald-600"
                          />
                        ) : (
                          <span className="font-mono font-semibold tabular-nums text-slate-800">
                            {item.countedQty === null ? '—' : item.countedQty}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono font-semibold tabular-nums ${
                          variance === null
                            ? 'text-slate-400'
                            : variance === 0
                            ? 'text-emerald-700'
                            : variance < 0
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {variance === null ? '—' : variance > 0 ? `+${variance}` : variance}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const visibleStocktakes = scopedStocktakes.filter((s) =>
    tab === 'active' ? s.status !== 'Completed' : s.status === 'Completed'
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Stocktakes</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Run cycle counts, location checks, and full warehouse reconciliations.
          </p>
        </div>
        {canCreateStocktake && (
          <button
            type="button"
            onClick={() => openModal('create-stocktake')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Start Stocktake
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
            tab === 'active' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Active & In Review ({scopedStocktakes.filter((s) => s.status !== 'Completed').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
            tab === 'completed' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          Completed History ({scopedStocktakes.filter((s) => s.status === 'Completed').length})
        </button>
      </div>

      {/* Stocktake List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-4">Stocktake ID</th>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Warehouse</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3 text-right">Items Counted</th>
                <th className="py-2.5 px-3">Progress</th>
                <th className="py-2.5 px-3">Created By</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStocktakes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    No stocktakes in this view for your assigned warehouses.
                  </td>
                </tr>
              ) : (
                visibleStocktakes.map((st) => {
                  const wh = warehouses.find((w) => w.id === st.warehouseId);
                  const counted = st.items.filter((i) => i.countedQty !== null).length;
                  const pct = st.items.length > 0 ? Math.round((counted / st.items.length) * 100) : 0;
                  return (
                    <tr
                      key={st.id}
                      onClick={() => setSelectedStocktakeId(st.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <ClipboardCheck className="w-3.5 h-3.5 text-slate-400" />
                          {st.code}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">{st.name}</td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                        {wh?.name || 'Warehouse'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{st.type}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {counted} / {st.items.length}
                      </td>
                      <td className="py-3 px-3 w-36">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{st.createdBy}</td>
                      <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateAU(st.date)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={st.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
