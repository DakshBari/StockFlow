import { Product, ProductStatus, StockMovement, Warehouse } from '../types/inventory';

export function formatAUD(amount: number, showCode = false): string {
  const formatted = new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return showCode ? `${formatted} AUD` : formatted;
}

export function formatAUDExact(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-AU').format(value);
}

export function formatDateAU(isoDate: string): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getProductTotals(product: Product, accessibleWarehouseIds?: string[] | 'all') {
  const stockEntries =
    !accessibleWarehouseIds || accessibleWarehouseIds === 'all'
      ? product.warehouseStock
      : product.warehouseStock.filter((s) => accessibleWarehouseIds.includes(s.warehouseId));

  const onHand = stockEntries.reduce((sum, s) => sum + s.onHand, 0);
  const reserved = stockEntries.reduce((sum, s) => sum + s.reserved, 0);
  const available = Math.max(0, onHand - reserved);
  const value = onHand * product.unitCost;
  return { onHand, reserved, available, value };
}

export function getProductStatus(
  product: Product,
  accessibleWarehouseIds?: string[] | 'all'
): ProductStatus {
  const { onHand, available } = getProductTotals(product, accessibleWarehouseIds);
  if (onHand <= 0) return 'Out of Stock';
  if (available <= product.reorderPoint) return 'Low Stock';
  if (onHand >= product.maxStock) return 'Overstocked';
  return 'In Stock';
}

export function getPrimaryWarehouseName(
  product: Product,
  warehouses: Warehouse[],
  accessibleWarehouseIds?: string[] | 'all'
): string {
  const scopedEntries =
    !accessibleWarehouseIds || accessibleWarehouseIds === 'all'
      ? product.warehouseStock
      : product.warehouseStock.filter((s) => accessibleWarehouseIds.includes(s.warehouseId));

  if (scopedEntries.length === 0) return 'Not stocked in site';
  const sorted = [...scopedEntries].sort((a, b) => b.onHand - a.onHand);
  const wh = warehouses.find((w) => w.id === sorted[0].warehouseId);
  if (!wh) return 'Unknown';
  return scopedEntries.length > 1
    ? `${wh.name.split(' ')[0]} (+${scopedEntries.length - 1})`
    : wh.name;
}

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildScopedMovementSeries(
  baseSeries: { day: string; received: number; issued: number }[],
  movements: StockMovement[],
  accessibleWarehouseIds: string[] | 'all',
  warehouseFilter = 'All'
): { day: string; received: number; issued: number }[] {
  if (accessibleWarehouseIds === 'all' && warehouseFilter === 'All') {
    return baseSeries;
  }

  const scoped = movements.filter((m) => {
    if (accessibleWarehouseIds !== 'all' && !accessibleWarehouseIds.includes(m.warehouseId)) {
      return false;
    }
    if (warehouseFilter !== 'All' && m.warehouseId !== warehouseFilter) {
      return false;
    }
    return true;
  });

  const totalCount = Math.max(1, movements.length);
  const ratio = Math.max(0.2, Math.min(1, scoped.length / totalCount));

  return baseSeries.map((pt) => ({
    day: pt.day,
    received: Math.max(1, Math.round(pt.received * ratio)),
    issued: Math.max(1, Math.round(pt.issued * ratio)),
  }));
}

export function hasValidCoordinates(
  warehouse: Pick<Warehouse, 'latitude' | 'longitude'> | null | undefined
): warehouse is { latitude: number; longitude: number } {
  if (!warehouse) return false;
  const { latitude, longitude } = warehouse;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function formatCoordinates(latitude?: number, longitude?: number): string {
  const coords = { latitude, longitude };
  if (!hasValidCoordinates(coords)) return 'Not set';
  return `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
}
