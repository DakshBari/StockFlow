import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Layers,
  MapPin,
  Package,
  Pencil,
  Plus,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import {
  formatAUD,
  formatCoordinates,
  formatDateAU,
  getProductStatus,
  hasValidCoordinates,
} from '../../utils/formatters';
import { StatusBadge } from '../ui/StatusBadge';
import { WarehouseMap } from '../warehouses/WarehouseMap';

export function WarehousesView() {
  const {
    accessibleWarehouses,
    accessibleWarehouseIds,
    hasPermission,
    products,
    movements,
    selectedWarehouseId,
    setSelectedWarehouseId,
    openModal,
    setRoute,
    setSelectedProductId,
    activeUser,
  } = useStockFlow();

  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedBinCode, setSelectedBinCode] = useState<string | null>(null);
  const [mapExpanded, setMapExpanded] = useState(true);

  const canManageWarehouses = hasPermission('warehouses.manage');
  const canTransfer = hasPermission('inventory.transfer');
  const canViewValuation = hasPermission('reports.inventory_valuation.view');

  const warehouseStats = useMemo(() => {
    return accessibleWarehouses.map((wh) => {
      const whItems = products.filter((p) =>
        p.warehouseStock.some((ws) => ws.warehouseId === wh.id && ws.onHand > 0)
      );
      const totalValue = whItems.reduce((sum, p) => {
        const ws = p.warehouseStock.find((s) => s.warehouseId === wh.id);
        return sum + (ws?.onHand ?? 0) * p.unitCost;
      }, 0);
      const locationCount = wh.zones.reduce(
        (s, z) => s + z.racks.reduce((rs, r) => rs + r.bins.length, 0),
        0
      );
      return {
        warehouse: wh,
        skuCount: whItems.length,
        totalValue,
        locationCount,
      };
    });
  }, [accessibleWarehouses, products]);

  const activeWh = accessibleWarehouses.find((w) => w.id === selectedWarehouseId);

  if (activeWh) {
    const stat = warehouseStats.find((s) => s.warehouse.id === activeWh.id)!;
    const whProducts = products
      .map((p) => ({
        product: p,
        stock: p.warehouseStock.find((ws) => ws.warehouseId === activeWh.id),
      }))
      .filter((item) => item.stock && item.stock.onHand > 0);

    const activeZone =
      activeWh.zones.find((z) => z.id === selectedZoneId) || activeWh.zones[0];

    const binFilteredProducts = selectedBinCode
      ? whProducts.filter((item) => item.stock?.locationCode === selectedBinCode)
      : whProducts;

    const whMovements = movements.filter((m) => m.warehouseId === activeWh.id).slice(0, 6);

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedWarehouseId(null);
                setSelectedZoneId(null);
                setSelectedBinCode(null);
              }}
              className="p-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              aria-label="Back to warehouses"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-slate-900">{activeWh.name}</h1>
                <StatusBadge status={activeWh.status} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeWh.code} · {activeWh.address}, {activeWh.city} {activeWh.state}{' '}
                {activeWh.postcode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {canManageWarehouses && (
              <button
                type="button"
                onClick={() => openModal('edit-warehouse', { warehouseId: activeWh.id })}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                Edit Location
              </button>
            )}
            {canTransfer && (
              <button
                type="button"
                onClick={() => openModal('record-movement', { movementType: 'Transfer' })}
                className="px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
              >
                {accessibleWarehouses.length === 1 ? 'Bin Relocation' : 'Transfer Stock'}
              </button>
            )}
          </div>
        </div>

        {/* Site Details + Compact Site Location Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">Site Details</h2>
                <span className="text-xs font-mono text-slate-500">{activeWh.code}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{activeWh.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">Street Address</span>
                <span className="font-medium text-slate-900 mt-0.5 block">{activeWh.address}</span>
              </div>
              <div>
                <span className="text-slate-500 block">City, State & Postcode</span>
                <span className="font-medium text-slate-900 mt-0.5 block">
                  {activeWh.city}, {activeWh.state} {activeWh.postcode}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Site Status</span>
                <span className="font-medium text-slate-900 mt-0.5 block">{activeWh.status}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Coordinates</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums mt-0.5 block">
                  {formatCoordinates(activeWh.latitude, activeWh.longitude)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Site Location
              </h2>
              <span className="text-[11px] text-slate-500 truncate">
                {activeWh.city}, {activeWh.state}
              </span>
            </div>

            <WarehouseMap
              warehouses={[activeWh]}
              mode="detail"
              isVisible={true}
              heightClassName="h-[210px] sm:h-[225px]"
              emptyTitle="Coordinates not configured"
              emptyDescription="Add latitude and longitude to display this facility's map pin."
              emptyAction={
                canManageWarehouses ? (
                  <button
                    type="button"
                    onClick={() => openModal('edit-warehouse', { warehouseId: activeWh.id })}
                    className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md"
                  >
                    Add Coordinates
                  </button>
                ) : undefined
              }
            />

            <p className="text-[11px] text-slate-500 truncate">
              {activeWh.address}, {activeWh.city} {activeWh.state} {activeWh.postcode}
            </p>
          </div>
        </div>

        {/* Warehouse Overview Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {canViewValuation ? (
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <span className="text-xs text-slate-500">Inventory Value</span>
              <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {formatAUD(stat.totalValue)}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <span className="text-xs text-slate-500">Total Units on Site</span>
              <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
                {whProducts.reduce((s, i) => s + (i.stock?.onHand ?? 0), 0)}
              </p>
            </div>
          )}
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Active SKUs</span>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {stat.skuCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Storage Locations (Bins)</span>
            <p className="text-xl font-bold font-mono text-slate-900 tabular-nums mt-1">
              {stat.locationCount}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <span className="text-xs text-slate-500">Capacity Occupancy</span>
            <div className="mt-1 flex items-center gap-3">
              <p className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                {activeWh.occupancyPct}%
              </p>
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    activeWh.occupancyPct > 80 ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  style={{ width: `${activeWh.occupancyPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Location Hierarchy Explorer + Stock in Location */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-slate-400" />
                Zones, Racks & Bins
              </h2>
              {selectedBinCode && (
                <button
                  type="button"
                  onClick={() => setSelectedBinCode(null)}
                  className="text-xs text-emerald-700 hover:text-emerald-800 font-medium"
                >
                  Show all bins
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeWh.zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setSelectedZoneId(z.id);
                    setSelectedBinCode(null);
                  }}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium border transition-colors ${
                    activeZone?.id === z.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {z.name}
                </button>
              ))}
            </div>

            {activeZone && (
              <div className="space-y-3 pt-1">
                <p className="text-xs text-slate-500">{activeZone.type}</p>
                {activeZone.racks.map((rack) => (
                  <div key={rack.id} className="border border-slate-200 rounded-md p-3 bg-slate-50/50">
                    <p className="text-xs font-semibold text-slate-800 mb-2">{rack.code}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {rack.bins.map((bin) => {
                        const countInBin = whProducts.filter(
                          (item) => item.stock?.locationCode === bin.code
                        ).length;
                        const active = selectedBinCode === bin.code;
                        return (
                          <button
                            key={bin.id}
                            type="button"
                            onClick={() =>
                              setSelectedBinCode(active ? null : bin.code)
                            }
                            className={`p-2 rounded border text-left transition-colors ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <p className="font-mono text-xs font-semibold">{bin.code}</p>
                            <p
                              className={`text-[11px] mt-0.5 ${
                                active ? 'text-emerald-100' : 'text-slate-500'
                              }`}
                            >
                              {countInBin} SKU{countInBin === 1 ? '' : 's'}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                {selectedBinCode
                  ? `Inventory in Bin ${selectedBinCode}`
                  : `All Stock in ${activeWh.name}`}
              </h2>
              <span className="text-xs font-mono text-slate-500">
                {binFilteredProducts.length} items
              </span>
            </div>

            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Product</th>
                    <th className="py-2.5 px-3 font-medium">SKU</th>
                    <th className="py-2.5 px-3 font-medium">Bin</th>
                    <th className="py-2.5 px-3 font-medium text-right">On Hand</th>
                    {canViewValuation && (
                      <th className="py-2.5 px-3 font-medium text-right">Value (AUD)</th>
                    )}
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {binFilteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={canViewValuation ? 6 : 5} className="py-10 text-center text-slate-500">
                        No stock currently assigned to bin {selectedBinCode}.
                      </td>
                    </tr>
                  ) : (
                    binFilteredProducts.map(({ product, stock }) => (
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
                        <td className="py-2.5 px-3 font-mono text-slate-700">
                          {stock?.locationCode}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                          {stock?.onHand} {product.unit}
                        </td>
                        {canViewValuation && (
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {formatAUD((stock?.onHand ?? 0) * product.unitCost)}
                          </td>
                        )}
                        <td className="py-2.5 px-4">
                          <StatusBadge status={getProductStatus(product, accessibleWarehouseIds)} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Warehouse Activity */}
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Recent Warehouse Activity</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {whMovements.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-slate-500 mr-2">{m.reference}</span>
                  <span className="font-medium text-slate-900">{m.productName}</span>
                  <span className="text-slate-500 ml-2">
                    ({m.type} · {m.fromLocation} → {m.toLocation})
                  </span>
                </div>
                <div className="font-mono tabular-nums shrink-0 flex items-center gap-3">
                  <span className={m.quantity >= 0 ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                    {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                  </span>
                  <span className="text-slate-400">{formatDateAU(m.date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const mappedAccessibleCount = accessibleWarehouses.filter((w) =>
    hasValidCoordinates(w)
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Warehouses</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {accessibleWarehouseIds === 'all'
              ? 'Monitor Australian storage facilities, zones, racks, and bin-level inventory.'
              : `Assigned facility view for ${activeUser.warehouseAccess}.`}
          </p>
        </div>
        {canManageWarehouses && (
          <button
            type="button"
            onClick={() => openModal('create-warehouse')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Warehouse
          </button>
        )}
      </div>

      {/* Collapsible Warehouse Locations Map Panel */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-semibold text-slate-900">Warehouse Locations</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  · {mappedAccessibleCount} of {accessibleWarehouses.length}{' '}
                  {accessibleWarehouses.length === 1 ? 'site' : 'sites'} mapped
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            aria-expanded={mapExpanded}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <span>{mapExpanded ? 'Hide map' : 'Show map'}</span>
            {mapExpanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            )}
          </button>
        </div>

        {mapExpanded && (
          <div className="px-4 pb-4 pt-1 border-t border-slate-100">
            <WarehouseMap
              warehouses={accessibleWarehouses}
              mode="overview"
              onSelectWarehouse={(whId) => setSelectedWarehouseId(whId)}
              isVisible={mapExpanded}
              heightClassName="h-[300px] sm:h-[360px] lg:h-[400px]"
              emptyTitle="No accessible warehouses have valid coordinates"
              emptyDescription="Add latitude and longitude coordinates to display your permitted warehouse locations on the map."
              emptyAction={
                canManageWarehouses && accessibleWarehouses[0] ? (
                  <button
                    type="button"
                    onClick={() =>
                      openModal('edit-warehouse', { warehouseId: accessibleWarehouses[0].id })
                    }
                    className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md"
                  >
                    Set Site Coordinates
                  </button>
                ) : undefined
              }
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {warehouseStats.map(({ warehouse, skuCount, totalValue, locationCount }) => (
          <div
            key={warehouse.id}
            onClick={() => setSelectedWarehouseId(warehouse.id)}
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-lg p-5 cursor-pointer transition-all flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
                    <WarehouseIcon className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{warehouse.name}</h2>
                    <p className="text-xs font-mono text-slate-500">{warehouse.code}</p>
                  </div>
                </div>
                <StatusBadge status={warehouse.status} />
              </div>

              <p className="mt-3 text-xs text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {warehouse.address}, {warehouse.city} {warehouse.state} {warehouse.postcode}
                </span>
              </p>

              <p className="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-2">
                {warehouse.description}
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block">SKUs</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {skuCount}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Locations</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {locationCount} bins
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    {canViewValuation ? 'Stock Value' : 'Status'}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {canViewValuation ? formatAUD(totalValue) : warehouse.code}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">Occupancy</span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    {warehouse.occupancyPct}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      warehouse.occupancyPct > 80 ? 'bg-amber-500' : 'bg-emerald-600'
                    }`}
                    style={{ width: `${warehouse.occupancyPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs font-medium pt-1 gap-2">
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <Package className="w-3.5 h-3.5" />
                  Inspect zones & inventory
                </span>
                <div className="flex items-center gap-2">
                  {canManageWarehouses && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal('edit-warehouse', { warehouseId: warehouse.id });
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  )}
                  <ChevronRight className="w-4 h-4 text-emerald-700" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
