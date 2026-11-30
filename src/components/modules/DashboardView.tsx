import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  DollarSign,
  Factory,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MOVEMENT_SERIES_30D, MOVEMENT_SERIES_7D, VALUATION_HISTORY_6M } from '../../data/mockData';
import {
  filterScopedActivities,
  filterScopedProducts,
  filterScopedPurchaseOrders,
} from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { ProductCategory } from '../../types/inventory';
import {
  buildScopedMovementSeries,
  formatAUD,
  formatDateAU,
  formatNumber,
  getPrimaryWarehouseName,
  getProductStatus,
  getProductTotals,
} from '../../utils/formatters';
import { ProductThumbnail } from '../ui/ProductThumbnail';
import { StatusBadge } from '../ui/StatusBadge';

const CATEGORY_ORDER: ProductCategory[] = [
  'Finished Goods',
  'Components',
  'Raw Materials',
  'Packaging',
  'Consumables',
];

const CATEGORY_COLORS = ['#0F172A', '#059669', '#0284C7', '#64748B', '#D97706'];

export function DashboardView() {
  const {
    products,
    warehouses,
    accessibleWarehouses,
    accessibleWarehouseIds,
    canAccessWarehouse,
    canAccessModule,
    purchaseOrders,
    stocktakes,
    productionOrders,
    boms,
    movements,
    activities,
    setRoute,
    setSelectedProductId,
    setSelectedPOId,
    setSelectedStocktakeId,
    setSelectedProductionId,
    openModal,
    activeUser,
    activeRole,
    allRoles,
    hasPermission,
  } = useStockFlow();

  const [movementRange, setMovementRange] = useState<'7d' | '30d'>('7d');

  const canViewValuation = hasPermission('reports.inventory_valuation.view');
  const canCreateProduct = hasPermission('products.create');
  const canCreatePO = hasPermission('purchase_orders.create');
  const canReceiveStock = hasPermission('inventory.receive');
  const canTransferStock = hasPermission('inventory.transfer');
  const canCreateStocktake = hasPermission('stocktake.create');
  const canCreateProduction = hasPermission('manufacturing.order.create');
  const canManageBom = hasPermission('manufacturing.bom.manage');
  const isProductionManager = canManageBom && !hasPermission('inventory.adjust');

  const hasAnyQuickAction =
    canCreateProduct ||
    canCreatePO ||
    canReceiveStock ||
    canTransferStock ||
    canCreateStocktake ||
    canCreateProduction ||
    canManageBom;

  const scopedProducts = useMemo(
    () => filterScopedProducts(products, accessibleWarehouseIds),
    [products, accessibleWarehouseIds]
  );

  const scopedPOs = useMemo(
    () => filterScopedPurchaseOrders(purchaseOrders, activeUser, allRoles),
    [purchaseOrders, activeUser, allRoles]
  );

  const scopedStocktakes = useMemo(
    () => stocktakes.filter((st) => canAccessWarehouse(st.warehouseId)),
    [stocktakes, accessibleWarehouseIds]
  );

  const scopedProduction = useMemo(
    () => productionOrders.filter((mo) => canAccessWarehouse(mo.warehouseId)),
    [productionOrders, accessibleWarehouseIds]
  );

  const scopedActivities = useMemo(
    () => filterScopedActivities(activities, activeUser, allRoles),
    [activities, activeUser, allRoles]
  );

  const kpis = useMemo(() => {
    let totalValue = 0;
    let totalUnits = 0;
    let activeSkusInScope = 0;
    let lowOrOutCount = 0;
    let outCount = 0;

    scopedProducts.forEach((p) => {
      const t = getProductTotals(p, accessibleWarehouseIds);
      totalValue += t.value;
      totalUnits += t.onHand;
      if (t.onHand > 0) activeSkusInScope += 1;
      const st = getProductStatus(p, accessibleWarehouseIds);
      if (st === 'Low Stock' || st === 'Out of Stock') lowOrOutCount += 1;
      if (st === 'Out of Stock') outCount += 1;
    });

    const openPOs = scopedPOs.filter((po) =>
      ['Draft', 'Pending', 'Ordered', 'Partially Received'].includes(po.status)
    );
    const overduePOs = openPOs.filter(
      (po) => po.status !== 'Draft' && po.expectedDelivery < '2026-11-30'
    );
    const pendingCounts = scopedStocktakes.filter((st) => st.status !== 'Completed').length;

    return {
      totalValue,
      totalSkus: accessibleWarehouseIds === 'all' ? scopedProducts.length : activeSkusInScope,
      totalUnits,
      lowOrOutCount,
      outCount,
      openPOCount: openPOs.length,
      overduePOCount: overduePOs.length,
      pendingCounts,
    };
  }, [scopedProducts, scopedPOs, scopedStocktakes, accessibleWarehouseIds]);

  const manufacturingStats = useMemo(() => {
    const activeOrders = scopedProduction.filter(
      (mo) => mo.status !== 'Completed' && mo.status !== 'Cancelled'
    );
    const inProgress = activeOrders.filter((mo) => mo.status === 'In Progress').length;
    const unitsScheduled = activeOrders.reduce((s, mo) => s + mo.quantity, 0);

    const componentShortages = new Map<
      string,
      { product: (typeof products)[0]; required: number; available: number; orderNumbers: string[] }
    >();

    const orderRows = activeOrders.map((mo) => {
      const bom = boms.find((b) => b.id === mo.bomId);
      const fp = products.find((p) => p.id === mo.finishedProductId);
      let shortageLines = 0;
      bom?.components.forEach((comp) => {
        const cp = products.find((p) => p.id === comp.productId);
        if (!cp) return;
        const req = comp.quantity * mo.quantity;
        const avail = getProductTotals(cp, accessibleWarehouseIds).available;
        if (!mo.materialsReserved && avail < req) {
          shortageLines += 1;
          const existing = componentShortages.get(cp.id);
          if (existing) {
            existing.required += req;
            if (!existing.orderNumbers.includes(mo.orderNumber)) {
              existing.orderNumbers.push(mo.orderNumber);
            }
          } else {
            componentShortages.set(cp.id, {
              product: cp,
              required: req,
              available: avail,
              orderNumbers: [mo.orderNumber],
            });
          }
        }
      });
      return { order: mo, bom, fp, shortageLines };
    });

    return {
      activeCount: activeOrders.length,
      inProgress,
      unitsScheduled,
      shortageCount: componentShortages.size,
      shortageList: Array.from(componentShortages.values()),
      orderRows,
    };
  }, [scopedProduction, boms, products, accessibleWarehouseIds]);

  const valuationSeries = useMemo(() => {
    return VALUATION_HISTORY_6M.map((pt, i) =>
      i === VALUATION_HISTORY_6M.length - 1 ? { ...pt, value: Math.round(kpis.totalValue) } : pt
    );
  }, [kpis.totalValue]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<ProductCategory, number> = {
      'Finished Goods': 0,
      Components: 0,
      'Raw Materials': 0,
      Packaging: 0,
      Consumables: 0,
    };
    scopedProducts.forEach((p) => {
      map[p.category] += getProductTotals(p, accessibleWarehouseIds).value;
    });
    const total = Object.values(map).reduce((s, v) => s + v, 0) || 1;
    return CATEGORY_ORDER.map((cat, idx) => ({
      name: cat,
      value: Math.round(map[cat]),
      pct: Math.round((map[cat] / total) * 100),
      color: CATEGORY_COLORS[idx],
    }));
  }, [scopedProducts, accessibleWarehouseIds]);

  const lowStockProducts = useMemo(() => {
    return scopedProducts
      .map((p) => ({
        product: p,
        totals: getProductTotals(p, accessibleWarehouseIds),
        status: getProductStatus(p, accessibleWarehouseIds),
      }))
      .filter((item) => item.status === 'Low Stock' || item.status === 'Out of Stock')
      .sort((a, b) => a.totals.available - b.totals.available);
  }, [scopedProducts, accessibleWarehouseIds]);

  const movementData = useMemo(
    () =>
      buildScopedMovementSeries(
        movementRange === '7d' ? MOVEMENT_SERIES_7D : MOVEMENT_SERIES_30D,
        movements,
        accessibleWarehouseIds
      ),
    [movementRange, movements, accessibleWarehouseIds]
  );
  const firstName = activeUser.name.split(' ')[0];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
            Good morning, {firstName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeUser.assignedWarehouseIds === 'all'
              ? `Here's what's happening across your inventory today (${activeRole.name}).`
              : `Operational view scoped to ${activeUser.warehouseAccess} (${activeRole.name}).`}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-md px-3 py-1.5 self-start sm:self-auto">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-mono tabular-nums">30/11/2026</span>
          <span className="text-slate-300">·</span>
          <span>Melbourne (AEDT)</span>
        </div>
      </div>

      {/* Quick Actions Bar (filtered strictly by current role permissions) */}
      {hasAnyQuickAction && (
        <div className="flex flex-wrap items-center gap-2">
          {canCreateProduct && (
            <button
              type="button"
              onClick={() => openModal('add-product')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] rounded-md transition-all whitespace-nowrap shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product
            </button>
          )}
          {canCreatePO && (
            <button
              type="button"
              onClick={() => openModal('create-po')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] rounded-md transition-all whitespace-nowrap shadow-xs"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Create Purchase Order
            </button>
          )}
          {canReceiveStock && (
            <button
              type="button"
              onClick={() => openModal('record-movement', { movementType: 'Receive' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600" />
              Receive Stock
            </button>
          )}
          {canTransferStock && (
            <button
              type="button"
              onClick={() => openModal('record-movement', { movementType: 'Transfer' })}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500" />
              {accessibleWarehouses.length === 1 ? 'Bin Relocation' : 'Stock Transfer'}
            </button>
          )}
          {canCreateStocktake && (
            <button
              type="button"
              onClick={() => openModal('create-stocktake')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-slate-500" />
              Start Stocktake
            </button>
          )}
          {canCreateProduction && (
            <button
              type="button"
              onClick={() => openModal('create-production')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                isProductionManager
                  ? 'text-white bg-emerald-600 hover:bg-emerald-700 shadow-xs'
                  : 'text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200'
              }`}
            >
              <Factory className={`w-3.5 h-3.5 ${isProductionManager ? 'text-white' : 'text-slate-500'}`} />
              Create Production Order
            </button>
          )}
          {canManageBom && (
            <button
              type="button"
              onClick={() => openModal('create-bom')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500" />
              New Bill of Materials
            </button>
          )}
        </div>
      )}

      {isProductionManager ? (
        <>
          {/* Manufacturing-Focused KPIs (Production Manager) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setRoute('manufacturing')}
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 w-full">
                <span className="font-medium">Active Production Orders</span>
                <span className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                  <Factory className="w-3.5 h-3.5 text-slate-600" />
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 w-full">
                <div>
                  <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                    {manufacturingStats.activeCount}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">Scheduled & live batches</p>
                </div>
                <StatusBadge status="Ready" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('manufacturing')}
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 w-full">
                <span className="font-medium">In Progress Runs</span>
                <span className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 w-full">
                <div>
                  <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                    {manufacturingStats.inProgress}
                  </p>
                  <p className="mt-1.5 text-xs text-emerald-700 font-medium">
                    Active assembly floor
                  </p>
                </div>
                <StatusBadge status="In Progress" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('products')}
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 w-full">
                <span className="font-medium">Component Shortages</span>
                <span className="w-7 h-7 rounded-md bg-amber-50 border border-amber-200/70 flex items-center justify-center">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 w-full">
                <div>
                  <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                    {manufacturingStats.shortageCount}
                  </p>
                  <p className="mt-1.5 text-xs text-amber-700 font-medium">
                    BOM components below build qty
                  </p>
                </div>
                <StatusBadge status={manufacturingStats.shortageCount > 0 ? 'Low Stock' : 'In Stock'} />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRoute('manufacturing')}
              className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
            >
              <div className="flex items-center justify-between text-xs text-slate-500 w-full">
                <span className="font-medium">Finished Units Scheduled</span>
                <span className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                  <Package className="w-3.5 h-3.5 text-slate-500" />
                </span>
              </div>
              <div className="mt-2 flex items-end justify-between gap-2 w-full">
                <div>
                  <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                    {manufacturingStats.unitsScheduled}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400">Across {boms.length} active BOMs</p>
                </div>
              </div>
            </button>
          </div>

          {/* Manufacturing Analytics & Schedule Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Active Production Schedule & BOM Readiness
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click any batch to reserve components, record consumption, or complete output
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('manufacturing')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
                >
                  Open Manufacturing
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                      <th className="py-2.5 px-4">Order</th>
                      <th className="py-2.5 px-3">Finished Product</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3">Target</th>
                      <th className="py-2.5 px-3">BOM Status</th>
                      <th className="py-2.5 px-4">Run Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {manufacturingStats.orderRows.map(({ order, fp, shortageLines }) => (
                      <tr
                        key={order.id}
                        onClick={() => {
                          setSelectedProductionId(order.id);
                          setRoute('manufacturing');
                        }}
                        className="hover:bg-slate-50/90 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {order.orderNumber}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 truncate max-w-[190px]">
                          {fp?.name || 'Finished Good'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                          {order.quantity}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                          {formatDateAU(order.plannedCompletion)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {order.materialsReserved ? (
                            <span className="text-emerald-700 font-medium">Reserved</span>
                          ) : shortageLines > 0 ? (
                            <span className="text-red-600 font-medium">{shortageLines} Shortage</span>
                          ) : (
                            <span className="text-emerald-700 font-medium">Ready</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Material Receipts vs Issues</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Unit throughput across fabrication and distribution sites
                  </p>
                </div>
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  <button
                    type="button"
                    onClick={() => setMovementRange('7d')}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded ${
                      movementRange === '7d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    7 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => setMovementRange('30d')}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded ${
                      movementRange === '30d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    30 Days
                  </button>
                </div>
              </div>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={movementData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', border: '1px solid #E2E8F0' }} />
                    <Bar dataKey="received" name="Received" fill="#059669" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="issued" name="Issued" fill="#0F172A" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Component Shortages + Recent Manufacturing Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Component Shortage & Replenishment Watchlist
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Raw materials and sub-assemblies needed for upcoming BOM runs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoute('purchase-orders')}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Check Inbound POs
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                      <th className="py-2.5 px-4">Component</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3">Impacted Orders</th>
                      <th className="py-2.5 px-3 text-right">Available</th>
                      <th className="py-2.5 px-4 text-right">Required</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {manufacturingStats.shortageList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          All scheduled production runs have sufficient component inventory.
                        </td>
                      </tr>
                    ) : (
                      manufacturingStats.shortageList.map(({ product, required, available, orderNumbers }) => (
                        <tr
                          key={product.id}
                          onClick={() => {
                            setRoute('products');
                            setSelectedProductId(product.id);
                          }}
                          className="hover:bg-slate-50 cursor-pointer"
                        >
                          <td className="py-2.5 px-4 font-medium text-slate-900">{product.name}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{product.sku}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">
                            {orderNumbers.join(', ')}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-red-600 tabular-nums">
                            {available}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                            {required}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-sm font-semibold text-slate-900">Recent Production & Material Activity</h2>
                <button
                  type="button"
                  onClick={() => setRoute('movements')}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  Ledger
                </button>
              </div>
              <div className="space-y-3">
                {scopedActivities.slice(0, 5).map((act) => {
                  const Icon =
                    act.type === 'received'
                      ? ArrowDownToLine
                      : act.type === 'transfer'
                      ? ArrowLeftRight
                      : act.type === 'po'
                      ? ShoppingCart
                      : act.type === 'production'
                      ? Factory
                      : RefreshCw;
                  return (
                    <div key={act.id} className="flex items-start gap-3 text-xs">
                      <div className="w-7 h-7 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-slate-800 leading-snug">
                          <span className="font-semibold text-slate-900">{act.user}</span>{' '}
                          {act.action}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {act.reference} · <span className="font-mono">{act.time}</span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {canViewValuation ? (
          <div className="bg-white border border-slate-200/90 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-medium">Total Inventory Value</span>
              <span className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center">
                <DollarSign className="w-3.5 h-3.5 text-slate-500" />
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div>
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                  {formatAUD(kpis.totalValue)}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center text-emerald-700 font-medium">
                    <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" />
                    +3.8%
                  </span>
                  <span className="text-slate-400">vs last month · AUD</span>
                </div>
              </div>
              <svg width="76" height="30" viewBox="0 0 76 30" className="shrink-0 overflow-visible">
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points="2,24 16,21 30,18 44,15 58,10 74,4"
                />
              </svg>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRoute('stocktakes')}
            className="bg-white border border-slate-200/90 hover:border-slate-300 rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 w-full">
              <span className="font-medium">Active Site Stocktakes</span>
              <span className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center">
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-700" />
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2 w-full">
              <div>
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                  {kpis.pendingCounts}
                </p>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                  <span className="text-emerald-700 font-medium">
                    {accessibleWarehouses[0]?.code || 'MEL-01'}
                  </span>
                  <span className="text-slate-400">· Counts assigned</span>
                </div>
              </div>
              <StatusBadge status={kpis.pendingCounts > 0 ? 'In Progress' : 'Completed'} />
            </div>
          </button>
        )}

        {/* Card 2: Total Products */}
        <button
          type="button"
          onClick={() => setRoute('products')}
          className="bg-white border border-slate-200/90 hover:border-slate-300 hover:shadow-xs rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 w-full">
            <span className="font-medium">
              {accessibleWarehouseIds === 'all' ? 'Total Products' : 'Site Stocked SKUs'}
            </span>
            <span className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center">
              <Package className="w-3.5 h-3.5 text-slate-500" />
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2 w-full">
            <div>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                {formatNumber(kpis.totalSkus)} SKUs
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                <span className="text-emerald-700 font-medium">
                  {formatNumber(kpis.totalUnits)}
                </span>
                <span className="text-slate-400">units on hand in scope</span>
              </div>
            </div>
          </div>
        </button>

        {/* Card 3: Low Stock Items */}
        <button
          type="button"
          onClick={() => setRoute('products')}
          className="bg-white border border-slate-200/90 hover:border-slate-300 hover:shadow-xs rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 w-full">
            <span className="font-medium">Low Stock Items</span>
            <span className="w-7 h-7 rounded-md bg-amber-50 border border-amber-200/70 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2 w-full">
            <div>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                {kpis.lowOrOutCount}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                <span className="text-amber-700 font-medium">
                  {kpis.outCount} out of stock
                </span>
                <span className="text-slate-400">· Reorder alert</span>
              </div>
            </div>
            <StatusBadge status={kpis.lowOrOutCount > 0 ? 'Low Stock' : 'In Stock'} />
          </div>
        </button>

        {/* Card 4: Open Purchase Orders */}
        <button
          type="button"
          onClick={() => setRoute('purchase-orders')}
          className="bg-white border border-slate-200/90 hover:border-slate-300 hover:shadow-xs rounded-lg p-4.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] text-left flex flex-col justify-between transition-all"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 w-full">
            <span className="font-medium">
              {accessibleWarehouseIds === 'all' ? 'Open Purchase Orders' : 'Inbound Site POs'}
            </span>
            <span className="w-7 h-7 rounded-md bg-slate-50 border border-slate-200/80 flex items-center justify-center">
              <ShoppingCart className="w-3.5 h-3.5 text-slate-500" />
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2 w-full">
            <div>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
                {kpis.openPOCount}
              </p>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                <span className="text-red-600 font-medium">
                  {kpis.overduePOCount} overdue
                </span>
                <span className="text-slate-400">· Active inbound</span>
              </div>
            </div>
            <StatusBadge status={kpis.overduePOCount > 0 ? 'Pending' : 'Ordered'} />
          </div>
        </button>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {canViewValuation ? (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Inventory Valuation (6 Months)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Monthly stock holding value across Melbourne, Sydney & Brisbane (AUD)
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">Jun–Nov 2026</span>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={valuationSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="valFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    formatter={(value) => [formatAUD(Number(value ?? 0), true), 'Stock Value']}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#059669"
                    strokeWidth={2}
                    fill="url(#valFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          /* Operational Site Queue for Warehouse Operator (no valuation financial leakage) */
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Melbourne Floor Tasks & Receiving Queue
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Inbound deliveries, active cycle counts, and production picks in MEL-01
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-amber-600" />
                MEL-01
              </span>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {scopedPOs
                .filter((po) => po.status === 'Ordered' || po.status === 'Partially Received')
                .slice(0, 3)
                .map((po) => (
                  <button
                    key={po.id}
                    type="button"
                    onClick={() => {
                      setSelectedPOId(po.id);
                      setRoute('purchase-orders');
                    }}
                    className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        Receive {po.poNumber} ({po.items.length} lines)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Due {formatDateAU(po.expectedDelivery)}
                      </p>
                    </div>
                    <StatusBadge status={po.status} />
                  </button>
                ))}
              {scopedStocktakes
                .filter((st) => st.status !== 'Completed')
                .slice(0, 2)
                .map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setSelectedStocktakeId(st.id);
                      setRoute('stocktakes');
                    }}
                    className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        Count {st.code} — {st.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {st.items.filter((i) => i.countedQty !== null).length}/{st.items.length} counted
                      </p>
                    </div>
                    <StatusBadge status={st.status} />
                  </button>
                ))}
              {canAccessModule('manufacturing') &&
                scopedProduction
                  .filter((mo) => mo.status === 'In Progress' || mo.status === 'Ready')
                  .slice(0, 1)
                  .map((mo) => (
                    <button
                      key={mo.id}
                      type="button"
                      onClick={() => setRoute('manufacturing')}
                      className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          Production Pick · {mo.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Batch qty {mo.quantity} · Assembly staging
                        </p>
                      </div>
                      <StatusBadge status={mo.status} />
                    </button>
                  ))}
            </div>
          </div>
        )}

        {/* Stock Received vs Issued */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Stock Received vs Issued</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {accessibleWarehouseIds === 'all'
                  ? 'Unit throughput across warehouses'
                  : `Unit throughput (${accessibleWarehouses[0]?.code || 'MEL-01'})`}
              </p>
            </div>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setMovementRange('7d')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded ${
                  movementRange === '7d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setMovementRange('30d')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded ${
                  movementRange === '30d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                30 Days
              </button>
            </div>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={movementData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: '12px',
                    borderRadius: '6px',
                    border: '1px solid #E2E8F0',
                  }}
                />
                <Bar dataKey="received" name="Received" fill="#059669" radius={[3, 3, 0, 0]} />
                <Bar dataKey="issued" name="Issued" fill="#0F172A" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown + Low Stock Alerts + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Low-Stock Alerts Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Low-Stock Alerts</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {accessibleWarehouseIds === 'all'
                  ? 'SKUs at or below reorder threshold requiring replenishment'
                  : `SKUs low or out of stock in ${activeUser.warehouseAccess}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRoute('products')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium">
                  <th className="py-2.5 px-4">Product</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Warehouse</th>
                  <th className="py-2.5 px-3 text-right">Stock</th>
                  <th className="py-2.5 px-3 text-right">Reorder</th>
                  <th className="py-2.5 px-3">Status</th>
                  {canCreatePO && <th className="py-2.5 px-4 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStockProducts.slice(0, 6).map(({ product, totals, status }) => (
                  <tr
                    key={product.id}
                    onClick={() => {
                      setRoute('products');
                      setSelectedProductId(product.id);
                    }}
                    className="hover:bg-slate-50/90 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <ProductThumbnail
                          imageUrl={product.imageUrl}
                          name={product.name}
                          category={product.category}
                          size="sm"
                        />
                        <span className="font-medium text-slate-900 truncate max-w-[170px]">
                          {product.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {product.sku}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                      {getPrimaryWarehouseName(product, warehouses, accessibleWarehouseIds)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {totals.onHand}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-500 tabular-nums">
                      {product.reorderPoint}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={status} />
                    </td>
                    {canCreatePO && (
                      <td
                        className="py-2.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openModal('create-po', { productId: product.id })}
                          className="px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded transition-colors whitespace-nowrap"
                        >
                          Reorder
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Stack */}
        <div className="xl:col-span-5 space-y-4">
          {canViewValuation && (
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-sm font-semibold text-slate-900">Inventory by Category</h2>
                <button
                  type="button"
                  onClick={() => setRoute('reports')}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Valuation report
                </button>
              </div>

              <div className="h-32 mb-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryBreakdown}
                    layout="vertical"
                    margin={{ top: 0, right: 8, left: 4, bottom: 0 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={106}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [formatAUD(Number(value ?? 0), true), 'Value']}
                      contentStyle={{ fontSize: '12px', borderRadius: '6px', border: '1px solid #E2E8F0' }}
                    />
                    <Bar dataKey="value" radius={[0, 3, 3, 0]} barSize={14}>
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100 text-xs">
                {categoryBreakdown.map((c) => (
                  <div key={c.name} className="flex items-center justify-between">
                    <span className="text-slate-600 truncate">{c.name}</span>
                    <span className="font-mono text-slate-800 tabular-nums">{c.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Activity */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
              <button
                type="button"
                onClick={() => setRoute('movements')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >
                Ledger
              </button>
            </div>

            <div className="space-y-3">
              {scopedActivities.slice(0, 5).map((act) => {
                const Icon =
                  act.type === 'received'
                    ? ArrowDownToLine
                    : act.type === 'transfer'
                    ? ArrowLeftRight
                    : act.type === 'po'
                    ? ShoppingCart
                    : act.type === 'production'
                    ? Factory
                    : RefreshCw;
                return (
                  <div key={act.id} className="flex items-start gap-3 text-xs">
                    <div className="w-7 h-7 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0 mt-0.5">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-slate-800 leading-snug">
                        <span className="font-semibold text-slate-900">{act.user}</span>{' '}
                        {act.action}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {act.reference} · <span className="font-mono">{act.time}</span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
