import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { StocktakeType, Warehouse } from '../../types/inventory';
import { getProductTotals } from '../../utils/formatters';
import { Modal } from '../ui/Modal';

export function OperationalModals() {
  const { activeModal } = useStockFlow();
  return (
    <>
      {activeModal === 'create-stocktake' && <CreateStocktakeModal />}
      {activeModal === 'create-production' && <CreateProductionModal />}
      {activeModal === 'create-warehouse' && <CreateWarehouseModal />}
      {activeModal === 'edit-warehouse' && <EditWarehouseModal />}
      {activeModal === 'add-supplier' && <AddSupplierModal />}
      {activeModal === 'create-bom' && <CreateBOMModal />}
    </>
  );
}

function parseOptionalCoordinates(
  latInput: string,
  lngInput: string
):
  | { ok: true; latitude?: number; longitude?: number }
  | { ok: false; error: string } {
  const latStr = latInput.trim();
  const lngStr = lngInput.trim();

  if (!latStr && !lngStr) {
    return { ok: true, latitude: undefined, longitude: undefined };
  }
  if (!latStr || !lngStr) {
    return {
      ok: false,
      error: 'Enter both latitude and longitude, or leave both blank.',
    };
  }

  const lat = Number(latStr);
  const lng = Number(lngStr);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return {
      ok: false,
      error: 'Coordinates must be valid numbers (latitude -90 to 90, longitude -180 to 180).',
    };
  }

  return { ok: true, latitude: lat, longitude: lng };
}

function CreateStocktakeModal() {
  const { closeModal, accessibleWarehouses, users, createStocktake } = useStockFlow();
  const [name, setName] = useState('');
  const [warehouseId, setWarehouseId] = useState(accessibleWarehouses[0]?.id || 'wh-mel');
  const [type, setType] = useState<StocktakeType>('Cycle count');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [assignedUser, setAssignedUser] = useState(users[2]?.name || 'James Wilson');
  const [description, setDescription] = useState('');

  const wh = accessibleWarehouses.find((w) => w.id === warehouseId);
  const allBins = wh?.zones.flatMap((z) => z.racks.flatMap((r) => r.bins.map((b) => b.code))) ?? [];

  const toggleBin = (code: string) => {
    setSelectedLocations((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createStocktake({
      name: name.trim(),
      warehouseId,
      type,
      selectedLocations,
      assignedUser,
      description: description.trim(),
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Start Stocktake"
      subtitle="Generate a physical count sheet for a warehouse or specific bins"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="stocktake-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Start Stocktake
          </button>
        </>
      }
    >
      <form id="stocktake-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block font-medium text-slate-700 mb-1">Stocktake Name *</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Melbourne Zone A Monthly Audit"
            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Warehouse</label>
            <select
              value={warehouseId}
              onChange={(e) => {
                setWarehouseId(e.target.value);
                setSelectedLocations([]);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {accessibleWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Count Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as StocktakeType)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              <option value="Full stocktake">Full stocktake</option>
              <option value="Cycle count">Cycle count</option>
              <option value="Location count">Location count</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Assigned Counter</label>
          <select
            value={assignedUser}
            onChange={(e) => setAssignedUser(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
          >
            {users.map((u) => (
              <option key={u.id} value={u.name}>
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1.5">
            Target Locations (Optional — leave empty for site-wide sample)
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 border border-slate-200 rounded-md bg-slate-50">
            {allBins.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => toggleBin(b)}
                className={`px-2 py-1 rounded text-[11px] font-mono border transition-colors ${
                  selectedLocations.includes(b)
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope or instructions for counting staff..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}

function CreateProductionModal() {
  const {
    closeModal,
    boms,
    products,
    accessibleWarehouses,
    accessibleWarehouseIds,
    createProductionOrder,
  } = useStockFlow();
  const [bomId, setBomId] = useState(boms[0]?.id || '');
  const [quantity, setQuantity] = useState('5');
  const [plannedStart, setPlannedStart] = useState('2026-12-01');
  const [plannedCompletion, setPlannedCompletion] = useState('2026-12-05');
  const [warehouseId, setWarehouseId] = useState(accessibleWarehouses[0]?.id || 'wh-mel');
  const [notes, setNotes] = useState('');

  const selectedBom = boms.find((b) => b.id === bomId);
  const qtyNum = Math.max(1, Number(quantity) || 1);

  const componentChecks =
    selectedBom?.components.map((comp) => {
      const prod = products.find((p) => p.id === comp.productId);
      const required = comp.quantity * qtyNum;
      const available = prod ? getProductTotals(prod, accessibleWarehouseIds).available : 0;
      return {
        name: prod?.name || 'Unknown',
        sku: prod?.sku || '',
        unit: prod?.unit || 'units',
        required,
        available,
        ok: available >= required,
      };
    }) ?? [];

  const hasShortage = componentChecks.some((c) => !c.ok);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bomId) return;
    createProductionOrder({
      bomId,
      quantity: qtyNum,
      plannedStart,
      plannedCompletion,
      warehouseId,
      notes: notes.trim(),
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Create Production Order"
      subtitle="Calculate BOM component requirements and schedule assembly"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-prod-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Create Production Order
          </button>
        </>
      }
    >
      <form id="create-prod-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Finished Product / BOM</label>
            <select
              value={bomId}
              onChange={(e) => setBomId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {boms.map((b) => {
                const fp = products.find((p) => p.id === b.finishedProductId);
                return (
                  <option key={b.id} value={b.id}>
                    {fp?.name || b.name} ({b.code})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Batch Quantity</label>
              <input
                required
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Warehouse</label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
              >
                {accessibleWarehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Planned Start Date</label>
            <input
              type="date"
              value={plannedStart}
              onChange={(e) => setPlannedStart(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Planned Completion Date</label>
            <input
              type="date"
              value={plannedCompletion}
              onChange={(e) => setPlannedCompletion(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
            />
          </div>
        </div>

        {/* Component Availability Preview */}
        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-800">
            Required BOM Components ({qtyNum} batch units)
          </div>
          <div className="divide-y divide-slate-100">
            {componentChecks.map((c) => (
              <div key={c.sku} className="flex items-center justify-between px-3.5 py-2">
                <div>
                  <span className="font-medium text-slate-800">{c.name}</span>
                  <span className="ml-2 font-mono text-slate-400">{c.sku}</span>
                </div>
                <div className="font-mono tabular-nums flex items-center gap-3">
                  <span className="text-slate-600">
                    Need: <strong className="text-slate-900">{c.required}</strong>
                  </span>
                  <span className={c.ok ? 'text-emerald-700' : 'text-red-600 font-semibold'}>
                    Avail: {c.available}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {hasShortage && (
          <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-50 border border-amber-200 text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Insufficient components detected</p>
              <p className="mt-0.5">
                You can still schedule this order as Planned and replenish missing components via Purchase Orders before starting assembly.
              </p>
            </div>
          </div>
        )}

        <div>
          <label className="block font-medium text-slate-700 mb-1">Production Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Assembly bay notes or QA checks..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}

function CreateWarehouseModal() {
  const { closeModal, addWarehouse } = useStockFlow();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState<Warehouse['state']>('VIC');
  const [postcode, setPostcode] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [coordError, setCoordError] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    const coords = parseOptionalCoordinates(latitude, longitude);
    if (!coords.ok) {
      setCoordError(coords.error);
      return;
    }
    setCoordError('');
    addWarehouse({
      name: name.trim(),
      address: address.trim(),
      city: city.trim() || 'Melbourne',
      state,
      postcode: postcode.trim() || '3000',
      latitude: coords.latitude,
      longitude: coords.longitude,
      description: description.trim() || 'Regional Australian warehouse & distribution facility.',
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Create Warehouse"
      subtitle="Add a new Australian storage facility or manufacturing site"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="wh-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Create Warehouse
          </button>
        </>
      }
    >
      <form id="wh-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-medium text-slate-700 mb-1">Warehouse Name *</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Adelaide Regional Depot"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Street Address *</label>
          <input
            required
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="e.g. 18 Cormack Road, Wingfield"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Adelaide"
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">State</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value as Warehouse['state'])}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {(['VIC', 'NSW', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'] as Warehouse['state'][]).map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Postcode</label>
            <input
              type="text"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              placeholder="5013"
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
            />
          </div>
        </div>

        <div className="pt-1 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">Map Coordinates (Optional)</span>
            <span className="text-[11px] text-slate-400">Manual decimal degrees</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => {
                  setLatitude(e.target.value);
                  setCoordError('');
                }}
                placeholder="-34.8472"
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => {
                  setLongitude(e.target.value);
                  setCoordError('');
                }}
                placeholder="138.5731"
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
              />
            </div>
          </div>
          {coordError && <p className="text-[11px] text-red-600 font-medium">{coordError}</p>}
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Facility capabilities and storage scope..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}

function EditWarehouseModal() {
  const { closeModal, modalPrefill, accessibleWarehouses, updateWarehouse } = useStockFlow();
  const target = accessibleWarehouses.find((w) => w.id === modalPrefill.warehouseId);

  const [name, setName] = useState(target?.name ?? '');
  const [address, setAddress] = useState(target?.address ?? '');
  const [city, setCity] = useState(target?.city ?? '');
  const [state, setState] = useState<Warehouse['state']>(target?.state ?? 'VIC');
  const [postcode, setPostcode] = useState(target?.postcode ?? '');
  const [status, setStatus] = useState<Warehouse['status']>(target?.status ?? 'Operational');
  const [latitude, setLatitude] = useState(
    target?.latitude !== undefined ? String(target.latitude) : ''
  );
  const [longitude, setLongitude] = useState(
    target?.longitude !== undefined ? String(target.longitude) : ''
  );
  const [coordError, setCoordError] = useState('');
  const [description, setDescription] = useState(target?.description ?? '');

  useEffect(() => {
    if (!target) return;
    setName(target.name);
    setAddress(target.address);
    setCity(target.city);
    setState(target.state);
    setPostcode(target.postcode);
    setStatus(target.status);
    setLatitude(target.latitude !== undefined ? String(target.latitude) : '');
    setLongitude(target.longitude !== undefined ? String(target.longitude) : '');
    setDescription(target.description);
    setCoordError('');
  }, [target]);

  if (!target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    const coords = parseOptionalCoordinates(latitude, longitude);
    if (!coords.ok) {
      setCoordError(coords.error);
      return;
    }
    setCoordError('');
    updateWarehouse(target.id, {
      name: name.trim(),
      address: address.trim(),
      city: city.trim() || target.city,
      state,
      postcode: postcode.trim() || target.postcode,
      status,
      latitude: coords.latitude,
      longitude: coords.longitude,
      description: description.trim() || target.description,
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title={`Edit ${target.code} Location & Details`}
      subtitle="Update facility address, operational status, or map coordinates"
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="edit-wh-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Save Changes
          </button>
        </>
      }
    >
      <form id="edit-wh-form" onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label className="block font-medium text-slate-700 mb-1">Warehouse Name *</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Warehouse['status'])}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              <option value="Operational">Operational</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Street Address *</label>
          <input
            required
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">State</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value as Warehouse['state'])}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {(['VIC', 'NSW', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'] as Warehouse['state'][]).map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Postcode</label>
            <input
              type="text"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
            />
          </div>
        </div>

        <div className="pt-1 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700">Map Coordinates (Optional)</span>
            {(latitude || longitude) && (
              <button
                type="button"
                onClick={() => {
                  setLatitude('');
                  setLongitude('');
                  setCoordError('');
                }}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-700"
              >
                Clear coordinates
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => {
                  setLatitude(e.target.value);
                  setCoordError('');
                }}
                placeholder="-38.0195"
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => {
                  setLongitude(e.target.value);
                  setCoordError('');
                }}
                placeholder="145.2215"
                className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
              />
            </div>
          </div>
          {coordError ? (
            <p className="text-[11px] text-red-600 font-medium">{coordError}</p>
          ) : (
            <p className="text-[11px] text-slate-400">
              Leave blank if unknown. Warehouses without coordinates do not appear as map pins.
            </p>
          )}
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}

function AddSupplierModal() {
  const { closeModal, addSupplier } = useStockFlow();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [abn, setAbn] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('VIC');
  const [postcode, setPostcode] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('30 Days EOM');
  const [leadTimeDays, setLeadTimeDays] = useState('5');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    addSupplier({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      contactPerson: contactPerson.trim() || 'Accounts Team',
      email: email.trim() || 'orders@supplier.com.au',
      phone: phone.trim() || '+61 3 9000 0000',
      abn: abn.trim() || undefined,
      address: address.trim() || '1 Industrial Way',
      city: city.trim() || 'Melbourne',
      state,
      postcode: postcode.trim() || '3000',
      paymentTerms,
      leadTimeDays: Math.max(1, Number(leadTimeDays) || 5),
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Add Supplier"
      subtitle="Register a new Australian or international vendor"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-sup-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Save Supplier
          </button>
        </>
      }
    >
      <form id="add-sup-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        <div>
          <label className="block font-medium text-slate-700 mb-1">Supplier Name *</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bayside Steel Fabrications"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Supplier Code *</label>
          <input
            required
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. SUP-BSF"
            className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Contact Person</label>
          <input
            type="text"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="e.g. David Nguyen"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="orders@baysidesteel.com.au"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+61 3 9580 1234"
            className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">ABN (Optional)</label>
          <input
            type="text"
            value={abn}
            onChange={(e) => setAbn(e.target.value)}
            placeholder="XX XXX XXX XXX"
            className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-medium text-slate-700 mb-1">Street Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="42 Boundary Road"
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          <div>
            <label className="block font-medium text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mordialloc"
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">State</label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {['VIC', 'NSW', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Postcode</label>
            <input
              type="text"
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              placeholder="3195"
              className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
            />
          </div>
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Payment Terms</label>
          <select
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
          >
            <option value="Net 14">Net 14</option>
            <option value="Net 30">Net 30</option>
            <option value="30 Days EOM">30 Days EOM</option>
            <option value="COD">COD</option>
          </select>
        </div>
        <div>
          <label className="block font-medium text-slate-700 mb-1">Standard Lead Time (Days)</label>
          <input
            type="number"
            min="1"
            value={leadTimeDays}
            onChange={(e) => setLeadTimeDays(e.target.value)}
            className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}

function CreateBOMModal() {
  const { closeModal, products, createBOM } = useStockFlow();
  const finishedCandidates = products.filter((p) => p.category === 'Finished Goods' || p.category === 'Components');
  const componentCandidates = products.filter((p) => p.category !== 'Finished Goods');

  const [name, setName] = useState('');
  const [finishedProductId, setFinishedProductId] = useState(finishedCandidates[0]?.id || products[0]?.id);
  const [notes, setNotes] = useState('');
  const [components, setComponents] = useState<{ productId: string; quantity: number }[]>([
    { productId: componentCandidates[0]?.id || products[1]?.id, quantity: 1 },
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || components.length === 0) return;
    createBOM({
      name: name.trim(),
      finishedProductId,
      notes: notes.trim(),
      components,
    });
    closeModal();
  };

  return (
    <Modal
      open={true}
      onClose={closeModal}
      title="Create Bill of Materials"
      subtitle="Define raw material & component quantities per finished unit"
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={closeModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="bom-form"
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Save BOM
          </button>
        </>
      }
    >
      <form id="bom-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">BOM Name *</label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Heavy Duty Workbench v2"
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Finished Product</label>
            <select
              value={finishedProductId}
              onChange={(e) => setFinishedProductId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {finishedCandidates.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} · {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200">
            <span className="font-semibold text-slate-800">Component Items</span>
            <button
              type="button"
              onClick={() =>
                setComponents((prev) => [
                  ...prev,
                  {
                    productId: componentCandidates[prev.length % componentCandidates.length]?.id || products[0].id,
                    quantity: 1,
                  },
                ])
              }
              className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:text-emerald-800"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Component
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {components.map((comp, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 p-2.5 items-center">
                <div className="col-span-8">
                  <select
                    value={comp.productId}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, productId: e.target.value } : c))
                      )
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                  >
                    {componentCandidates.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name} ({p.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min="1"
                    value={comp.quantity}
                    onChange={(e) =>
                      setComponents((prev) =>
                        prev.map((c, i) =>
                          i === idx ? { ...c, quantity: Math.max(1, Number(e.target.value)) } : c
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded text-right"
                  />
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    disabled={components.length === 1}
                    onClick={() => setComponents((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block font-medium text-slate-700 mb-1">Assembly Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Assembly torque specs or sequence notes..."
            className="w-full px-3 py-2 border border-slate-200 rounded-md"
          />
        </div>
      </form>
    </Modal>
  );
}
