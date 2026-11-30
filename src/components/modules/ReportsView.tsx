import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MOVEMENT_SERIES_30D, MOVEMENT_SERIES_7D } from '../../data/mockData';
import { useStockFlow } from '../../store/StockFlowContext';
import { ProductCategory } from '../../types/inventory';
import {
  buildScopedMovementSeries,
  exportToCSV,
  formatAUD,
  getProductStatus,
  getProductTotals,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';

export function ReportsView() {
  const {
    products,
    movements,
    productionOrders,
    boms,
    accessibleWarehouses,
    accessibleWarehouseIds,
    canAccessWarehouse,
    hasPermission,
    suppliers,
    stocktakes,
    purchaseOrders,
    setRoute,
    setSelectedProductId,
    setSelectedProductionId,
    addToast,
  } = useStockFlow();

  const canViewValuation = hasPermission('reports.inventory_valuation.view');
  const canViewManufacturing = hasPermission('manufacturing.view');

  const [dateRange, setDateRange] = useState<'7d' | '30d' | '6m'>('30d');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');

  const effectiveWarehouseFilter =
    warehouseFilter !== 'All' && !canAccessWarehouse(warehouseFilter) ? 'All' : warehouseFilter;

  const scopedProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (effectiveWarehouseFilter !== 'All') {
        if (!p.warehouseStock.some((ws) => ws.warehouseId === effectiveWarehouseFilter && ws.onHand > 0)) {
          return false;
        }
      } else if (accessibleWarehouseIds !== 'all') {
        if (!p.warehouseStock.some((ws) => canAccessWarehouse(ws.warehouseId))) {
          return false;
        }
      }
      return true;
    });
  }, [products, effectiveWarehouseFilter, categoryFilter, accessibleWarehouseIds, canAccessWarehouse]);

  const getScopedQtyAndVal = (p: (typeof products)[0]) => {
    const relevantStock =
      effectiveWarehouseFilter === 'All'
        ? p.warehouseStock.filter((ws) => canAccessWarehouse(ws.warehouseId))
        : p.warehouseStock.filter((ws) => ws.warehouseId === effectiveWarehouseFilter);
    const qty = relevantStock.reduce((s, ws) => s + ws.onHand, 0);
    return { qty, val: qty * p.unitCost };
  };

  const totalValuation = useMemo(() => {
    return scopedProducts.reduce((sum, p) => sum + getScopedQtyAndVal(p).val, 0);
  }, [scopedProducts, effectiveWarehouseFilter]);

  const totalOnHandUnits = useMemo(() => {
    return scopedProducts.reduce((sum, p) => sum + getScopedQtyAndVal(p).qty, 0);
  }, [scopedProducts, effectiveWarehouseFilter]);

  const valuationByCategory = useMemo(() => {
    const map: Record<string, { val: number; units: number }> = {};
    scopedProducts.forEach((p) => {
      const { qty, val } = getScopedQtyAndVal(p);
      if (!map[p.category]) map[p.category] = { val: 0, units: 0 };
      map[p.category].val += val;
      map[p.category].units += qty;
    });
    return Object.entries(map).map(([name, data]) => ({
      name,
      value: Math.round(data.val),
      units: data.units,
    }));
  }, [scopedProducts, effectiveWarehouseFilter]);

  const valuationByWarehouse = useMemo(() => {
    return accessibleWarehouses.map((wh) => {
      const val = scopedProducts.reduce((sum, p) => {
        const ws = p.warehouseStock.find((s) => s.warehouseId === wh.id);
        return sum + (ws?.onHand ?? 0) * p.unitCost;
      }, 0);
      return {
        name: wh.name
          .replace(' Warehouse', '')
          .replace(' Distribution Centre', '')
          .replace(' Manufacturing Facility', ''),
        value: Math.round(val),
      };
    });
  }, [accessibleWarehouses, scopedProducts]);

  const stockHealthData = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    scopedProducts.forEach((p) => {
      const status = getProductStatus(p, accessibleWarehouseIds);
      if (status === 'Out of Stock') out += 1;
      else if (status === 'Low Stock') low += 1;
      else inStock += 1;
    });
    return [
      { label: 'In Stock', count: inStock, fill: '#059669' },
      { label: 'Low Stock', count: low, fill: '#D97706' },
      { label: 'Out of Stock', count: out, fill: '#DC2626' },
    ];
  }, [scopedProducts, accessibleWarehouseIds]);

  const ageingData = useMemo(() => {
    const buckets: Record<'0-30' | '31-60' | '61-90' | '90+', { label: string; value: number; skus: number }> = {
      '0-30': { label: '0–30 days', value: 0, skus: 0 },
      '31-60': { label: '31–60 days', value: 0, skus: 0 },
      '61-90': { label: '61–90 days', value: 0, skus: 0 },
      '90+': { label: '90+ days', value: 0, skus: 0 },
    };
    scopedProducts.forEach((p) => {
      const { val } = getScopedQtyAndVal(p);
      buckets[p.ageBucket].value += Math.round(val);
      buckets[p.ageBucket].skus += 1;
    });
    return Object.values(buckets);
  }, [scopedProducts, effectiveWarehouseFilter]);

  const lowStockRows = useMemo(() => {
    return scopedProducts
      .map((p) => ({
        product: p,
        totals: getProductTotals(p, accessibleWarehouseIds),
        status: getProductStatus(p, accessibleWarehouseIds),
        supplier: suppliers.find((s) => s.id === p.supplierId),
      }))
      .filter((r) => r.status === 'Low Stock' || r.status === 'Out of Stock');
  }, [scopedProducts, suppliers, accessibleWarehouseIds]);

  const stocktakeVarianceRows = useMemo(() => {
    return stocktakes
      .filter((st) => canAccessWarehouse(st.warehouseId))
      .map((st) => {
        const netVar = st.items.reduce((s, i) => {
          if (i.countedQty === null) return s;
          return s + (i.countedQty - i.expectedQty);
        }, 0);
        return {
          code: st.code,
          name: st.name,
          status: st.status,
          items: st.items.length,
          netVar,
        };
      });
  }, [stocktakes, canAccessWarehouse]);

  const scopedPurchaseOrders = useMemo(
    () => purchaseOrders.filter((po) => canAccessWarehouse(po.warehouseId)),
    [purchaseOrders, canAccessWarehouse]
  );

  const poSupplierSummary = useMemo(() => {
    const map: Record<string, { name: string; count: number; total: number; open: number }> = {};
    scopedPurchaseOrders.forEach((po) => {
      const sup = suppliers.find((s) => s.id === po.supplierId);
      const key = po.supplierId;
      const val = po.items.reduce((s, i) => s + i.orderedQty * i.unitPrice, 0);
      if (!map[key]) map[key] = { name: sup?.name || 'Supplier', count: 0, total: 0, open: 0 };
      map[key].count += 1;
      map[key].total += val;
      if (['Ordered', 'Partially Received', 'Pending'].includes(po.status)) {
        map[key].open += 1;
      }
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 6);
  }, [scopedPurchaseOrders, suppliers]);

  const movementChart = useMemo(
    () =>
      buildScopedMovementSeries(
        dateRange === '7d' ? MOVEMENT_SERIES_7D : MOVEMENT_SERIES_30D,
        movements,
        accessibleWarehouseIds,
        effectiveWarehouseFilter
      ),
    [dateRange, movements, accessibleWarehouseIds, effectiveWarehouseFilter]
  );

  const manufacturingSummary = useMemo(() => {
    const scoped = productionOrders.filter(
      (mo) =>
        canAccessWarehouse(mo.warehouseId) &&
        (effectiveWarehouseFilter === 'All' || mo.warehouseId === effectiveWarehouseFilter)
    );
    return scoped.map((mo) => {
      const bom = boms.find((b) => b.id === mo.bomId);
      const fp = products.find((p) => p.id === mo.finishedProductId);
      let shortages = 0;
      bom?.components.forEach((comp) => {
        const cp = products.find((p) => p.id === comp.productId);
        const avail = cp ? getProductTotals(cp, accessibleWarehouseIds).available : 0;
        if (avail < comp.quantity * mo.quantity && !mo.materialsReserved && mo.status !== 'Completed') {
          shortages += 1;
        }
      });
      return { order: mo, bom, fp, shortages };
    });
  }, [productionOrders, boms, products, accessibleWarehouseIds, effectiveWarehouseFilter, canAccessWarehouse]);

  const handleExportReport = () => {
    if (canViewValuation) {
      const headers = ['SKU', 'Product Name', 'Category', 'Qty', 'Unit Cost (AUD)', 'Total Value (AUD)', 'Age Bucket'];
      const rows = scopedProducts.map((p) => {
        const { qty, val } = getScopedQtyAndVal(p);
        return [p.sku, p.name, p.category, qty, p.unitCost.toFixed(2), val.toFixed(2), `${p.ageBucket} days`];
      });
      exportToCSV('stockflow-valuation-report.csv', headers, rows);
      addToast({ type: 'success', title: 'Valuation report exported' });
    } else {
      const headers = ['SKU', 'Product Name', 'Category', 'On Hand Qty', 'Reorder Point', 'Status'];
      const rows = scopedProducts.map((p) => {
        const { qty } = getScopedQtyAndVal(p);
        return [p.sku, p.name, p.category, qty, p.reorderPoint, getProductStatus(p, accessibleWarehouseIds)];
      });
      exportToCSV('stockflow-warehouse-stock-report.csv', headers, rows);
      addToast({ type: 'success', title: 'Operational stock report exported' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {canViewValuation
              ? 'Inventory valuation, movement throughput, ageing profile, turnover, and purchasing insights.'
              : 'Warehouse stock status, movement throughput, low-stock alerts, and cycle count variances.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportReport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          {canViewValuation ? 'Export Valuation CSV' : 'Export Stock Status CSV'}
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
          {(
            [
              { id: '7d', label: 'Last 7 Days' },
              { id: '30d', label: 'Last 30 Days' },
              { id: '6m', label: 'Last 6 Months' },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDateRange(d.id)}
              className={`px-2.5 py-1 rounded font-medium ${
                dateRange === d.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <select
          value={effectiveWarehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
        >
          {accessibleWarehouses.length > 1 && <option value="All">All Warehouses</option>}
          {accessibleWarehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | ProductCategory)}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
        >
          <option value="All">All Categories</option>
          <option value="Raw Materials">Raw Materials</option>
          <option value="Components">Components</option>
          <option value="Finished Goods">Finished Goods</option>
          <option value="Packaging">Packaging</option>
          <option value="Consumables">Consumables</option>
        </select>
      </div>

      {/* Top KPI Strip */}
      {canViewValuation ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Filtered Inventory Value</span>
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {formatAUD(totalValuation)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Inventory Turnover (Annual)</span>
            <p className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">4.6×</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Avg. Days on Hand</span>
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">79 days</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Order Fill Rate</span>
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">98.2%</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Assigned Site Units On Hand</span>
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {totalOnHandUnits.toLocaleString('en-AU')}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Active SKUs in Scope</span>
            <p className="text-2xl font-bold font-mono text-emerald-700 tabular-nums mt-1">
              {scopedProducts.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Low / Out-of-Stock Alerts</span>
            <p className="text-2xl font-bold font-mono text-amber-700 tabular-nums mt-1">
              {lowStockRows.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Inbound Site POs</span>
            <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {scopedPurchaseOrders.filter((p) => p.status === 'Ordered' || p.status === 'Partially Received').length}
            </p>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      {canViewValuation ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Inventory Value by Category (AUD)
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={valuationByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip formatter={(v) => [formatAUD(Number(v ?? 0), true), 'Value']} />
                  <Bar dataKey="value" fill="#0F172A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Inventory Value by Warehouse (AUD)
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={valuationByWarehouse}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip formatter={(v) => [formatAUD(Number(v ?? 0), true), 'Value']} />
                  <Bar dataKey="value" fill="#059669" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Stock Ageing Profile (AUD)
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ageingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <Tooltip formatter={(v) => [formatAUD(Number(v ?? 0), true), 'Holding Value']} />
                  <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                    {ageingData.map((_, i) => (
                      <Cell
                        key={i}
                        fill={i === 0 ? '#059669' : i === 1 ? '#0284C7' : i === 2 ? '#D97706' : '#DC2626'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Stock Received vs Issued
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={movementChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip />
                  <Bar dataKey="received" name="Received" fill="#059669" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="issued" name="Issued" fill="#0F172A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              On-Hand Units by Category
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={valuationByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip formatter={(v) => [`${Number(v ?? 0).toLocaleString('en-AU')} units`, 'On Hand']} />
                  <Bar dataKey="units" fill="#0F172A" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Stock Health & Throughput Overview
            </h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockHealthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={36} />
                  <Tooltip formatter={(v) => [`${Number(v ?? 0)} SKUs`, 'Count']} />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                    {stockHealthData.map((entry) => (
                      <Cell key={entry.label} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {canViewManufacturing && (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Manufacturing & BOM Readiness Report
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Active assembly batches, component shortages, and scrap tracking
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500">
                  {manufacturingSummary.length} order(s)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Order</th>
                      <th className="py-2.5 px-3 font-medium">Finished Good</th>
                      <th className="py-2.5 px-3 font-medium">BOM</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Scrap</th>
                      <th className="py-2.5 px-3 font-medium">Readiness</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {manufacturingSummary.map(({ order, bom, fp, shortages }) => (
                      <tr
                        key={order.id}
                        onClick={() => {
                          setSelectedProductionId(order.id);
                          setRoute('manufacturing');
                        }}
                        className="hover:bg-slate-50 cursor-pointer"
                      >
                        <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                          {order.orderNumber}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800">{fp?.name}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{bom?.code}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {order.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {order.scrapQty}
                        </td>
                        <td className="py-2.5 px-3">
                          {order.status === 'Completed' ? (
                            <span className="text-emerald-700 font-medium">Completed</span>
                          ) : shortages > 0 ? (
                            <span className="text-red-600 font-medium">{shortages} shortage(s)</span>
                          ) : (
                            <span className="text-emerald-700 font-medium">Components ready</span>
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
          )}
        </div>
      )}

      {/* Bottom Report Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Low-Stock Report */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Low-Stock Report</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {lowStockRows.length === 0 ? (
              <p className="px-4 py-6 text-center text-slate-500">All scoped SKUs are above reorder level.</p>
            ) : (
              lowStockRows.map((row) => (
                <button
                  key={row.product.id}
                  type="button"
                  onClick={() => {
                    setRoute('products');
                    setSelectedProductId(row.product.id);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{row.product.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {row.product.sku} · {row.supplier?.name}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <span className="font-semibold text-red-600">{row.totals.onHand}</span>
                    <span className="text-slate-400"> / {row.product.reorderPoint}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Stocktake Variance */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Stocktake Variance Summary</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {stocktakeVarianceRows.length === 0 ? (
              <p className="px-4 py-6 text-center text-slate-500">No stocktake sessions in scope.</p>
            ) : (
              stocktakeVarianceRows.map((st) => (
                <div key={st.code} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-slate-900">{st.code}</p>
                    <p className="text-[11px] text-slate-500 truncate">{st.name}</p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        st.netVar === 0
                          ? 'text-emerald-700'
                          : st.netVar < 0
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {st.netVar > 0 ? `+${st.netVar}` : st.netVar}
                    </span>
                    <StatusBadge status={st.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Purchase Order Supplier Summary */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Purchase Order Summary</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {poSupplierSummary.length === 0 ? (
              <p className="px-4 py-6 text-center text-slate-500">No purchase orders in scope.</p>
            ) : (
              poSupplierSummary.map((s) => (
                <div key={s.name} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.count} order(s)</p>
                  </div>
                  {canViewValuation ? (
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatAUD(s.total)}
                    </span>
                  ) : (
                    <span className="font-mono text-slate-600 tabular-nums shrink-0">
                      {s.open} open
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
