import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2xUrl from 'leaflet/dist/images/marker-icon-2x.png';
import markerIconUrl from 'leaflet/dist/images/marker-icon.png';
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png';
import { MapPin } from 'lucide-react';
import { Warehouse } from '../../types/inventory';
import { hasValidCoordinates } from '../../utils/formatters';

// Ensure Leaflet default marker assets resolve reliably in Vite production & dev bundles
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2xUrl,
  iconUrl: markerIconUrl,
  shadowUrl: markerShadowUrl,
});

const warehouseMarkerIcon = L.icon({
  iconUrl: markerIconUrl,
  iconRetinaUrl: markerIcon2xUrl,
  shadowUrl: markerShadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface WarehouseMapProps {
  warehouses: Warehouse[];
  mode: 'overview' | 'detail';
  onSelectWarehouse?: (warehouseId: string) => void;
  isVisible?: boolean;
  heightClassName?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
}

function buildMarkerPopupElement(
  warehouse: Warehouse,
  showOpenButton: boolean,
  onSelectWarehouse?: (warehouseId: string) => void
): HTMLElement {
  const root = document.createElement('div');
  root.className = 'min-w-[200px] max-w-[250px] text-slate-900';

  const metaRow = document.createElement('div');
  metaRow.className = 'flex items-center gap-1.5 text-[11px] font-mono mb-1';

  const codeSpan = document.createElement('span');
  codeSpan.className = 'font-semibold text-slate-600';
  codeSpan.textContent = warehouse.code;
  metaRow.appendChild(codeSpan);

  if (warehouse.status) {
    const sep = document.createElement('span');
    sep.className = 'text-slate-300';
    sep.textContent = '·';
    metaRow.appendChild(sep);

    const statusSpan = document.createElement('span');
    statusSpan.className =
      warehouse.status === 'Operational'
        ? 'font-sans font-medium text-emerald-700'
        : 'font-sans font-medium text-amber-700';
    statusSpan.textContent = warehouse.status;
    metaRow.appendChild(statusSpan);
  }
  root.appendChild(metaRow);

  const title = document.createElement('div');
  title.className = 'font-semibold text-[13px] text-slate-900 leading-snug';
  title.textContent = warehouse.name;
  root.appendChild(title);

  const street = document.createElement('div');
  street.className = 'text-[12px] text-slate-600 mt-1 leading-snug';
  street.textContent = warehouse.address;
  root.appendChild(street);

  const cityState = document.createElement('div');
  cityState.className = 'text-[11px] text-slate-500 mt-0.5';
  cityState.textContent = `${warehouse.city}, ${warehouse.state} ${warehouse.postcode}`;
  root.appendChild(cityState);

  if (showOpenButton && onSelectWarehouse) {
    const actionWrap = document.createElement('div');
    actionWrap.className = 'mt-2.5 pt-2 border-t border-slate-100';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'w-full px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium transition-colors cursor-pointer text-center';
    btn.textContent = 'Open Warehouse Details';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onSelectWarehouse(warehouse.id);
    });

    actionWrap.appendChild(btn);
    root.appendChild(actionWrap);
  }

  return root;
}

export function WarehouseMap({
  warehouses,
  mode,
  onSelectWarehouse,
  isVisible = true,
  heightClassName = 'h-[320px] sm:h-[360px] lg:h-[390px]',
  emptyTitle = 'No warehouse coordinates configured',
  emptyDescription = 'Add latitude and longitude coordinates to display facilities on the map.',
  emptyAction,
}: WarehouseMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectWarehouse);
  onSelectRef.current = onSelectWarehouse;

  const validWarehouses = useMemo(
    () => warehouses.filter((w) => hasValidCoordinates(w)),
    [warehouses]
  );

  const hasRenderableMarkers = validWarehouses.length > 0;

  const warehouseGeoKey = useMemo(
    () =>
      validWarehouses
        .map(
          (w) =>
            `${w.id}:${w.code}:${w.name}:${w.address}:${w.city}:${w.state}:${w.postcode}:${w.status}:${w.latitude}:${w.longitude}`
        )
        .join('|'),
    [validWarehouses]
  );

  const fitMapToWarehouses = useRef<(animate?: boolean) => void>(() => {});
  fitMapToWarehouses.current = (animate = false) => {
    const map = mapRef.current;
    if (!map || validWarehouses.length === 0) return;

    if (validWarehouses.length === 1) {
      const target = validWarehouses[0];
      map.setView([target.latitude!, target.longitude!], mode === 'detail' ? 14 : 12, {
        animate,
      });
    } else {
      const bounds = L.latLngBounds(
        validWarehouses.map((w) => [w.latitude!, w.longitude!] as [number, number])
      );
      map.fitBounds(bounds, {
        padding: [42, 42],
        maxZoom: 12,
        animate,
      });
    }
  };

  // Initialize Leaflet map once while renderable markers exist; clean up cleanly on unmount
  useEffect(() => {
    if (!hasRenderableMarkers || !containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: mode === 'overview',
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [hasRenderableMarkers, mode]);

  // Sync markers and map framing whenever accessible warehouse coordinates or metadata change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup || validWarehouses.length === 0) return;

    layerGroup.clearLayers();

    validWarehouses.forEach((warehouse) => {
      const marker = L.marker([warehouse.latitude!, warehouse.longitude!], {
        icon: warehouseMarkerIcon,
        title: `${warehouse.code} — ${warehouse.name}`,
        alt: `${warehouse.name} location pin`,
      });

      const popupEl = buildMarkerPopupElement(
        warehouse,
        mode === 'overview' && Boolean(onSelectRef.current),
        (id) => onSelectRef.current?.(id)
      );

      marker.bindPopup(popupEl, {
        maxWidth: 260,
        minWidth: 200,
      });

      marker.addTo(layerGroup);
    });

    fitMapToWarehouses.current(false);
  }, [warehouseGeoKey, mode, validWarehouses]);

  // Recalculate dimensions when expanding collapsible container or resizing viewport
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el || !isVisible) return;

    const frame = requestAnimationFrame(() => {
      map.invalidateSize({ pan: false });
      fitMapToWarehouses.current(false);
    });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
      });
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [isVisible, hasRenderableMarkers]);

  if (!hasRenderableMarkers) {
    return (
      <div
        className={`${heightClassName} w-full rounded-md border border-dashed border-slate-200 bg-slate-50/70 flex flex-col items-center justify-center text-center px-5 py-6`}
      >
        <div className="w-9 h-9 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 mb-2.5">
          <MapPin className="w-4 h-4" />
        </div>
        <p className="text-xs font-semibold text-slate-800">{emptyTitle}</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">
          {emptyDescription}
        </p>
        {emptyAction && <div className="mt-3">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div className="stockflow-leaflet-host relative isolate z-0 w-full overflow-hidden rounded-md border border-slate-200 bg-slate-100">
      <div
        ref={containerRef}
        className={`${heightClassName} w-full`}
        aria-label={
          mode === 'overview'
            ? 'Interactive map of accessible warehouse locations'
            : 'Warehouse site location map'
        }
      />
    </div>
  );
}
