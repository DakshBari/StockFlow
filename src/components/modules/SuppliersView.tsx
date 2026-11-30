import { useMemo, useState } from 'react';
import { Edit3, Mail, Phone, Plus, Save, Search, ShoppingCart } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { Supplier } from '../../types/inventory';
import { formatAUD, formatDateAU } from '../../utils/formatters';
import { Drawer } from '../ui/Drawer';
import { StatusBadge } from '../ui/StatusBadge';

export function SuppliersView() {
  const {
    suppliers,
    products,
    boms,
    purchaseOrders,
    selectedSupplierId,
    setSelectedSupplierId,
    openModal,
    updateSupplier,
    hasPermission,
    canAccessWarehouse,
  } = useStockFlow();

  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'On Hold'>('All');
  const [bomOnly, setBomOnly] = useState(false);

  const canCreateSupplier = hasPermission('suppliers.create');
  const canEditSupplier = hasPermission('suppliers.edit');
  const canCreatePO = hasPermission('purchase_orders.create');
  const canViewValuation = hasPermission('reports.inventory_valuation.view');
  const isProductionManager =
    hasPermission('manufacturing.bom.manage') && !hasPermission('inventory.adjust');

  const bomSupplierIds = useMemo(() => {
    const compIds = new Set(boms.flatMap((b) => b.components.map((c) => c.productId)));
    const supIds = new Set<string>();
    products.forEach((p) => {
      if (compIds.has(p.id)) supIds.add(p.supplierId);
    });
    return supIds;
  }, [boms, products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.code.toLowerCase().includes(q) &&
        !s.contactPerson.toLowerCase().includes(q) &&
        !s.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (stateFilter !== 'All' && s.state !== stateFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (bomOnly && !bomSupplierIds.has(s.id)) return false;
      return true;
    });
  }, [suppliers, search, stateFilter, statusFilter, bomOnly, bomSupplierIds]);

  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId) || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isProductionManager
              ? 'Read-only directory of raw material, component, and manufacturing vendors.'
              : 'Manage Australian and trade vendors, lead times, payment terms, and supplied SKUs.'}
          </p>
        </div>
        {canCreateSupplier && (
          <button
            type="button"
            onClick={() => openModal('add-supplier')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Supplier
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier name, code, contact, or city..."
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600"
          />
        </div>

        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
        >
          <option value="All">All States</option>
          {['VIC', 'NSW', 'QLD', 'WA', 'SA'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'On Hold')}
          className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="On Hold">On Hold</option>
        </select>

        {isProductionManager && (
          <button
            type="button"
            onClick={() => setBomOnly((b) => !b)}
            className={`px-2.5 py-1.5 rounded-md border font-medium transition-colors ${
              bomOnly
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            BOM Component Vendors
          </button>
        )}
      </div>

      {/* Suppliers Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="py-2.5 px-4">Supplier Name</th>
                <th className="py-2.5 px-3">Code</th>
                <th className="py-2.5 px-3">Contact Person</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Phone</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3 text-right">Products</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const productCount = products.filter((p) => p.supplierId === s.id).length;
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedSupplierId(s.id)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{s.name}</span>
                        {isProductionManager && bomSupplierIds.has(s.id) && (
                          <span className="px-1.5 py-0.5 text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">
                            BOM
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {s.code}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {s.contactPerson}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{s.email}</td>
                    <td className="py-3 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {s.phone}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {s.city}, {s.state}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-800 tabular-nums">
                      {productCount}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSupplier && (
        <SupplierDetailDrawer
          supplier={selectedSupplier}
          canEdit={canEditSupplier}
          canCreatePO={canCreatePO}
          canViewValuation={canViewValuation}
          onClose={() => setSelectedSupplierId(null)}
          onUpdate={(patch) => updateSupplier(selectedSupplier.id, patch)}
          onCreatePO={() => {
            setSelectedSupplierId(null);
            openModal('create-po', { supplierId: selectedSupplier.id });
          }}
          associatedProducts={products.filter((p) => p.supplierId === selectedSupplier.id)}
          poHistory={purchaseOrders.filter(
            (po) => po.supplierId === selectedSupplier.id && canAccessWarehouse(po.warehouseId)
          )}
        />
      )}
    </div>
  );
}

function SupplierDetailDrawer({
  supplier,
  canEdit,
  canCreatePO,
  canViewValuation,
  onClose,
  onUpdate,
  onCreatePO,
  associatedProducts,
  poHistory,
}: {
  supplier: Supplier;
  canEdit: boolean;
  canCreatePO: boolean;
  canViewValuation: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<Supplier>) => void;
  onCreatePO: () => void;
  associatedProducts: ReturnType<typeof useStockFlow>['products'];
  poHistory: ReturnType<typeof useStockFlow>['purchaseOrders'];
}) {
  const [editing, setEditing] = useState(false);
  const [contactPerson, setContactPerson] = useState(supplier.contactPerson);
  const [phone, setPhone] = useState(supplier.phone);
  const [leadTimeDays, setLeadTimeDays] = useState(String(supplier.leadTimeDays));

  const outstandingOrders = poHistory.filter((po) =>
    ['Pending', 'Ordered', 'Partially Received'].includes(po.status)
  );

  return (
    <Drawer
      open={true}
      onClose={onClose}
      title={supplier.name}
      subtitle={`${supplier.code} · ABN ${supplier.abn || 'Pending'}`}
      headerActions={
        <div className="flex items-center gap-2">
          {canEdit &&
            (editing ? (
              <button
                type="button"
                onClick={() => {
                  onUpdate({
                    contactPerson,
                    phone,
                    leadTimeDays: Math.max(1, Number(leadTimeDays) || 5),
                  });
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-md"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
            ))}
          {canCreatePO && (
            <button
              type="button"
              onClick={onCreatePO}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              New PO
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-5 text-xs">
        <div className="grid grid-cols-3 gap-3">
          {canViewValuation ? (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-slate-500 block">YTD Purchases</span>
              <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                {formatAUD(supplier.totalPurchasesYtd)}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
              <span className="text-slate-500 block">Supplied SKUs</span>
              <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                {associatedProducts.length}
              </span>
            </div>
          )}
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="text-slate-500 block">Outstanding POs</span>
            <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
              {outstandingOrders.length}
            </span>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span className="text-slate-500 block">Lead Time</span>
            <span className="text-base font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
              {supplier.leadTimeDays} days
            </span>
          </div>
        </div>

        {editing && canEdit && (
          <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Contact Person</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Lead Time (Days)</label>
              <input
                type="number"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(e.target.value)}
                className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded bg-white"
              />
            </div>
          </div>
        )}

        <div className="p-4 rounded-lg border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900">Contact & Address</span>
            <StatusBadge status={supplier.status} />
          </div>
          <p className="text-slate-700">
            {supplier.contactPerson} · Terms: <strong>{supplier.paymentTerms}</strong>
          </p>
          <p className="text-slate-600 flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400" /> {supplier.email}
            <span className="text-slate-300">·</span>
            <Phone className="w-3.5 h-3.5 text-slate-400" /> {supplier.phone}
          </p>
          <p className="text-slate-500">
            {supplier.address}, {supplier.city} {supplier.state} {supplier.postcode}
          </p>
        </div>

        {/* Associated Products */}
        <div>
          <h3 className="font-semibold text-slate-900 mb-2">
            Supplied Products ({associatedProducts.length})
          </h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {associatedProducts.length === 0 ? (
              <p className="p-3 text-slate-500">No products linked yet.</p>
            ) : (
              associatedProducts.map((p) => (
                <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{p.sku}</p>
                  </div>
                  <span className="font-mono font-medium text-slate-700">
                    {canViewValuation ? `${formatAUD(p.unitCost)} / ${p.unit}` : p.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* PO History */}
        <div>
          <h3 className="font-semibold text-slate-900 mb-2">
            Purchase Order History ({poHistory.length})
          </h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {poHistory.length === 0 ? (
              <p className="p-3 text-slate-500">No purchase orders in your assigned warehouses.</p>
            ) : (
              poHistory.map((po) => (
                <div key={po.id} className="px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-mono font-semibold text-slate-900">{po.poNumber}</p>
                    <p className="text-[11px] text-slate-500">
                      Created {formatDateAU(po.dateCreated)} · Due {formatDateAU(po.expectedDelivery)}
                    </p>
                  </div>
                  <StatusBadge status={po.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
