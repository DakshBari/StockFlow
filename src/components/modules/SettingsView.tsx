import React, { useMemo, useState } from 'react';
import {
  Check,
  History,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Users,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { PERMISSION_GROUPS, formatWarehouseAccessLabel } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { AuditLogEntry, Permission, RoleDefinition, UserAccount } from '../../types/inventory';
import { Drawer } from '../ui/Drawer';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../ui/StatusBadge';

type SettingsTab =
  | 'organisation'
  | 'inventory'
  | 'users'
  | 'roles'
  | 'audit'
  | 'units'
  | 'notifications'
  | 'appearance';

export function SettingsView() {
  const {
    settings,
    updateSettings,
    users,
    addUser,
    updateUser,
    allRoles,
    createCustomRole,
    auditLogs,
    warehouses,
    resetDemoData,
    hasPermission,
    canAccessWarehouse,
    activeUser,
  } = useStockFlow();

  const canViewSettings = hasPermission('settings.view');
  const canManageSettings = hasPermission('settings.manage');
  const canViewUsers = hasPermission('users.view');
  const canManageUsers = hasPermission('users.manage');
  const canViewRoles = hasPermission('roles.view');
  const canManageRoles = hasPermission('roles.manage');
  const canViewAudit = hasPermission('audit_log.view');

  const visibleTabs = useMemo(() => {
    const list: { id: SettingsTab; label: string }[] = [];
    if (canViewSettings) {
      list.push(
        { id: 'organisation', label: 'Organisation Profile' },
        { id: 'inventory', label: 'Warehouse & Inventory Rules' }
      );
    }
    if (canViewUsers) {
      list.push({ id: 'users', label: 'User Management' });
    }
    if (canViewRoles) {
      list.push({ id: 'roles', label: 'Roles & Permissions' });
    }
    if (canViewAudit) {
      list.push({ id: 'audit', label: 'Audit History' });
    }
    if (canViewSettings) {
      list.push(
        { id: 'units', label: 'Units of Measurement' },
        { id: 'notifications', label: 'Notifications' },
        { id: 'appearance', label: 'Appearance & Density' }
      );
    }
    return list;
  }, [canViewSettings, canViewUsers, canViewRoles, canViewAudit]);

  const [tab, setTab] = useState<SettingsTab>(() => visibleTabs[0]?.id ?? 'audit');
  const effectiveTab = visibleTabs.some((t) => t.id === tab) ? tab : visibleTabs[0]?.id;

  const [orgName, setOrgName] = useState(settings.organisationName);
  const [abn, setAbn] = useState(settings.abn);
  const [newUnit, setNewUnit] = useState('');

  // Users state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [selectedUserDrawer, setSelectedUserDrawer] = useState<UserAccount | null>(null);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRoleId, setURoleId] = useState(allRoles[2]?.id || 'role-warehouse-op');
  const [uAllWarehouses, setUAllWarehouses] = useState(false);
  const [uWarehouseIds, setUWarehouseIds] = useState<string[]>([warehouses[0]?.id || 'wh-mel']);

  // Roles state
  const [selectedRoleId, setSelectedRoleId] = useState<string>(allRoles[0]?.id || 'role-owner');
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<Permission[]>(['dashboard.view', 'products.view', 'inventory.view']);

  // Audit state
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategory, setAuditCategory] = useState<'All' | AuditLogEntry['category']>('All');

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ organisationName: orgName, abn });
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uName.trim() || !uEmail.trim()) return;
    addUser({
      name: uName.trim(),
      email: uEmail.trim(),
      roleId: uRoleId,
      assignedWarehouseIds: uAllWarehouses
        ? 'all'
        : uWarehouseIds.length > 0
        ? uWarehouseIds
        : [warehouses[0]?.id || 'wh-mel'],
    });
    setUName('');
    setUEmail('');
    setUserModalOpen(false);
  };

  const handleCreateRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    createCustomRole({
      name: newRoleName.trim(),
      description: newRoleDesc.trim() || 'Custom operational role configured in StockFlow.',
      permissions: newRolePerms,
    });
    setNewRoleName('');
    setNewRoleDesc('');
    setRoleModalOpen(false);
  };

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.role.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (userRoleFilter !== 'All' && u.roleId !== userRoleFilter) return false;
      return true;
    });
  }, [users, userSearch, userRoleFilter]);

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (entry.warehouseId && !canAccessWarehouse(entry.warehouseId)) return false;
      if (auditCategory !== 'All' && entry.category !== auditCategory) return false;
      if (
        q &&
        !entry.actor.toLowerCase().includes(q) &&
        !entry.action.toLowerCase().includes(q) &&
        !entry.entity.toLowerCase().includes(q) &&
        !entry.details.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [auditLogs, auditSearch, auditCategory, canAccessWarehouse]);

  const inspectedRole = allRoles.find((r) => r.id === selectedRoleId) || allRoles[0];
  const liveDrawerUser = selectedUserDrawer
    ? users.find((u) => u.id === selectedUserDrawer.id) || selectedUserDrawer
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {canViewSettings ? 'Settings & Access Control' : 'Audit History'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {canViewSettings
              ? 'Configure Southern Cross Manufacturing preferences, user permissions, and audit trails.'
              : 'Review inventory, purchasing, stocktake, and manufacturing activity across permitted sites.'}
          </p>
        </div>
        {canManageSettings && (
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Navigation */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-2 h-fit space-y-0.5 text-xs">
          {visibleTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full text-left px-3 py-2 rounded-md font-medium transition-colors ${
                effectiveTab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Right Content */}
        <div className="lg:col-span-9 bg-white border border-slate-200 rounded-lg p-6 text-xs">
          {effectiveTab === 'organisation' && canViewSettings && (
            <form onSubmit={handleSaveOrg} className="space-y-4 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Organisation Profile</h2>
                <p className="text-slate-500 mt-0.5">
                  Australian business identity, currency, and localisation defaults.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Organisation Name</label>
                  <input
                    disabled={!canManageSettings}
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-md disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">ABN</label>
                  <input
                    disabled={!canManageSettings}
                    type="text"
                    value={abn}
                    onChange={(e) => setAbn(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Country</label>
                  <input
                    disabled
                    type="text"
                    value={settings.country}
                    className="w-full px-3 py-2 border border-slate-200 rounded-md bg-slate-50 text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Currency</label>
                  <input
                    disabled
                    type="text"
                    value={settings.currency}
                    className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md bg-slate-50 text-slate-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Date Format & Units</label>
                  <input
                    disabled
                    type="text"
                    value={`${settings.dateFormat} · ${settings.unitSystem}`}
                    className="w-full px-3 py-2 font-mono border border-slate-200 rounded-md bg-slate-50 text-slate-500"
                  />
                </div>
              </div>

              {canManageSettings && (
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                >
                  Save Organisation Details
                </button>
              )}
            </form>
          )}

          {effectiveTab === 'inventory' && canViewSettings && (
            <div className="space-y-5 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Warehouse & Inventory Settings
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Control stock validation guardrails and manufacturing material reservation.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-start justify-between gap-4 p-3.5 rounded-lg border border-slate-200 cursor-pointer">
                  <div>
                    <p className="font-semibold text-slate-900">Allow Negative Stock Adjustments</p>
                    <p className="text-slate-500 mt-0.5">
                      Permit outgoing stock movements even if warehouse on-hand quantity drops below zero.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageSettings}
                    checked={settings.allowNegativeStock}
                    onChange={(e) => updateSettings({ allowNegativeStock: e.target.checked })}
                    className="mt-1 rounded border-slate-300 text-emerald-600"
                  />
                </label>

                <label className="flex items-start justify-between gap-4 p-3.5 rounded-lg border border-slate-200 cursor-pointer">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Auto-Reserve BOM Materials on Production Start
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Automatically lock required components when a production order transitions to Ready.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!canManageSettings}
                    checked={settings.autoReserveProduction}
                    onChange={(e) => updateSettings({ autoReserveProduction: e.target.checked })}
                    className="mt-1 rounded border-slate-300 text-emerald-600"
                  />
                </label>
              </div>

              <div className="pt-2">
                <h3 className="font-semibold text-slate-900 mb-2">Active Warehouses ({warehouses.length})</h3>
                <div className="border border-slate-200 rounded-md divide-y divide-slate-100">
                  {warehouses.map((w) => (
                    <div key={w.id} className="px-3.5 py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-slate-900">{w.name}</span>
                        <span className="ml-2 font-mono text-slate-400">{w.code}</span>
                      </div>
                      <StatusBadge status={w.status} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {effectiveTab === 'users' && canViewUsers && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    User Management
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    Manage staff roles, warehouse scope, and account status across Australia.
                  </p>
                </div>
                {canManageUsers && (
                  <button
                    type="button"
                    onClick={() => setUserModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Invite User
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search user name, email, or role..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
                >
                  <option value="All">All Roles</option>
                  {allRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">User</th>
                        <th className="py-2.5 px-3 font-medium">Role</th>
                        <th className="py-2.5 px-3 font-medium">Warehouse Scope</th>
                        <th className="py-2.5 px-3 font-medium">Status</th>
                        <th className="py-2.5 px-4 font-medium">Last Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u) => {
                        const isActiveSession = u.id === activeUser.id;
                        return (
                          <tr
                            key={u.id}
                            onClick={() => setSelectedUserDrawer(u)}
                            className="hover:bg-slate-50 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-md bg-slate-900 text-white font-semibold text-[11px] flex items-center justify-center shrink-0">
                                  {u.initials}
                                </div>
                                <div>
                                  <p className="font-medium text-slate-900">
                                    {u.name}
                                    {isActiveSession && (
                                      <span className="ml-1.5 text-[10px] font-mono text-emerald-700">
                                        (Current)
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-[11px] text-slate-500">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-medium text-slate-800">{u.role}</td>
                            <td className="py-2.5 px-3 text-slate-600">{u.warehouseAccess}</td>
                            <td className="py-2.5 px-3">
                              <StatusBadge status={u.status} />
                            </td>
                            <td className="py-2.5 px-4 font-mono text-slate-500">{u.lastActive}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {effectiveTab === 'roles' && canViewRoles && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-slate-400" />
                    Roles & Permissions Matrix
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    Inspect system role capabilities or define custom operational roles.
                  </p>
                </div>
                {canManageRoles && (
                  <button
                    type="button"
                    onClick={() => setRoleModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Create Custom Role
                  </button>
                )}
              </div>

              {/* Role selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {allRoles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRoleId(r.id)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      inspectedRole?.id === r.id
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{r.name}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {r.permissions.length} perms
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{r.description}</p>
                    <span className="inline-block mt-2 text-[10px] font-mono text-slate-400">
                      {r.isSystem ? 'System Role (Read-Only)' : 'Custom Role'}
                    </span>
                  </button>
                ))}
              </div>

              {/* Granular Matrix for Selected Role + Cross-Role Comparison */}
              {inspectedRole && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{inspectedRole.name}</p>
                      <p className="text-[11px] text-slate-500">{inspectedRole.description}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600">
                      {inspectedRole.permissions.length} of 40 permissions
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {PERMISSION_GROUPS.map((group) => (
                      <div key={group.group} className="p-4">
                        <h3 className="font-semibold text-slate-800 mb-2.5">{group.group}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {group.items.map((item) => {
                            const granted = inspectedRole.permissions.includes(item.permission);
                            return (
                              <div
                                key={item.permission}
                                className={`flex items-center justify-between px-3 py-2 rounded border ${
                                  granted
                                    ? 'border-emerald-200/80 bg-emerald-50/40 text-slate-900'
                                    : 'border-slate-100 bg-slate-50/40 text-slate-400'
                                }`}
                              >
                                <span className="text-[11px]">{item.label}</span>
                                {granted ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ) : (
                                  <span className="font-mono text-[11px]">—</span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {effectiveTab === 'audit' && canViewAudit && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-slate-400" />
                  Activity & Audit History
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Chronological log of inventory movements, purchase orders, stocktakes, manufacturing runs, and access changes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Filter by user, action, SKU, or reference..."
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md"
                  />
                </div>
                <select
                  value={auditCategory}
                  onChange={(e) =>
                    setAuditCategory(e.target.value as 'All' | AuditLogEntry['category'])
                  }
                  className="px-2.5 py-1.5 border border-slate-200 rounded-md bg-white"
                >
                  <option value="All">All Categories</option>
                  <option value="Inventory">Inventory</option>
                  <option value="Purchasing">Purchasing</option>
                  <option value="Stocktake">Stocktake</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Access & Admin">Access & Admin</option>
                </select>
              </div>

              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {filteredAuditLogs.length === 0 ? (
                  <p className="p-6 text-center text-slate-500">No audit records match your filters.</p>
                ) : (
                  filteredAuditLogs.map((entry) => (
                    <div key={entry.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{entry.actor}</span>
                          <span className="text-[11px] text-slate-500">({entry.actorRole})</span>
                          <span className="text-slate-300">·</span>
                          <span className="font-medium text-slate-800">{entry.action}</span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          <span className="font-mono text-slate-800">{entry.entity}</span> — {entry.details}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px] text-slate-500">
                        <span>{entry.category}</span>
                        {entry.isSeededDemo && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]">
                            Demo Seed
                          </span>
                        )}
                        <span>{entry.timestamp}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {effectiveTab === 'units' && canViewSettings && (
            <div className="space-y-4 max-w-lg">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Units of Measurement</h2>
                <p className="text-slate-500 mt-0.5">
                  Metric units available across product creation, BOMs, and purchase orders.
                </p>
              </div>

              {canManageSettings && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    placeholder="e.g. Pallet or Carton"
                    className="flex-1 px-3 py-2 border border-slate-200 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newUnit.trim();
                      if (!clean || settings.unitsOfMeasure.includes(clean)) return;
                      updateSettings({ unitsOfMeasure: [...settings.unitsOfMeasure, clean] });
                      setNewUnit('');
                    }}
                    className="px-3.5 py-2 font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                  >
                    Add Unit
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {settings.unitsOfMeasure.map((u) => (
                  <span
                    key={u}
                    className="px-2.5 py-1 rounded border border-slate-200 bg-slate-50 text-slate-800 font-medium"
                  >
                    {u}
                  </span>
                ))}
              </div>
            </div>
          )}

          {effectiveTab === 'notifications' && canViewSettings && (
            <div className="space-y-4 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Notification Preferences</h2>
                <p className="text-slate-500 mt-0.5">
                  Configure operational digest alerts for low stock and overdue POs.
                </p>
              </div>
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-semibold text-slate-900">Daily Low-Stock Digest</p>
                  <p className="text-slate-500">Notify inventory managers when SKUs fall below reorder level.</p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canManageSettings}
                  checked={settings.lowStockAlertEmails}
                  onChange={(e) => updateSettings({ lowStockAlertEmails: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600"
                />
              </label>
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-semibold text-slate-900">Overdue Purchase Order Alerts</p>
                  <p className="text-slate-500">Flag inbound deliveries past expected arrival date.</p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canManageSettings}
                  checked={settings.overduePoAlerts}
                  onChange={(e) => updateSettings({ overduePoAlerts: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600"
                />
              </label>
            </div>
          )}

          {effectiveTab === 'appearance' && canViewSettings && (
            <div className="space-y-4 max-w-xl">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Appearance & Table Density</h2>
                <p className="text-slate-500 mt-0.5">
                  StockFlow defaults to a high-legibility operational light theme.
                </p>
              </div>
              <label className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 cursor-pointer">
                <div>
                  <p className="font-semibold text-slate-900">Compact Product Table Rows</p>
                  <p className="text-slate-500">Reduce vertical cell padding to fit more SKUs per screen.</p>
                </div>
                <input
                  type="checkbox"
                  disabled={!canManageSettings}
                  checked={settings.compactTables}
                  onChange={(e) => updateSettings({ compactTables: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* User Profile Drawer */}
      {liveDrawerUser && (
        <UserProfileDrawer
          user={liveDrawerUser}
          isCurrentUser={liveDrawerUser.id === activeUser.id}
          roles={allRoles}
          warehouses={warehouses}
          auditLogs={auditLogs.filter((l) => l.actor === liveDrawerUser.name)}
          canManage={canManageUsers}
          onClose={() => setSelectedUserDrawer(null)}
          onSave={(patch) => {
            updateUser(liveDrawerUser.id, patch);
            setSelectedUserDrawer(null);
          }}
        />
      )}

      {/* Invite User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Invite Team Member"
        subtitle="Add a staff account to Southern Cross Manufacturing"
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setUserModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="invite-user-form"
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
            >
              Send Invite
            </button>
          </>
        }
      >
        <form id="invite-user-form" onSubmit={handleAddUser} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={uName}
              onChange={(e) => setUName(e.target.value)}
              placeholder="e.g. Nathan Brooks"
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Work Email *</label>
            <input
              required
              type="email"
              value={uEmail}
              onChange={(e) => setUEmail(e.target.value)}
              placeholder="nathan.brooks@southerncrossmfg.com.au"
              className="w-full px-3 py-2 border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Role</label>
            <select
              value={uRoleId}
              onChange={(e) => setURoleId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white"
            >
              {allRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block font-medium text-slate-700">Warehouse Access</label>
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={uAllWarehouses}
                onChange={(e) => setUAllWarehouses(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              All Warehouses
            </label>
            {!uAllWarehouses && (
              <div className="space-y-1.5 pl-1 pt-1">
                {warehouses.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={uWarehouseIds.includes(w.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setUWarehouseIds((prev) => [...prev, w.id]);
                        } else {
                          setUWarehouseIds((prev) => prev.filter((id) => id !== w.id));
                        }
                      }}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    {w.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Create Custom Role Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title="Create Custom Role"
        subtitle="Define tailored permissions for specialised operations staff"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRoleModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-role-form"
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
            >
              Create Role
            </button>
          </>
        }
      >
        <form id="create-role-form" onSubmit={handleCreateRole} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Role Name *</label>
              <input
                required
                type="text"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="e.g. Receiving Supervisor"
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Description</label>
              <input
                type="text"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Brief operational responsibility summary"
                className="w-full px-3 py-2 border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-md divide-y divide-slate-100">
            {PERMISSION_GROUPS.map((group) => (
              <div key={group.group} className="p-3">
                <p className="font-semibold text-slate-800 mb-2">{group.group}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {group.items.map((item) => {
                    const checked = newRolePerms.includes(item.permission);
                    return (
                      <label key={item.permission} className="flex items-center gap-2 text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setNewRolePerms((prev) => [...prev, item.permission]);
                            } else {
                              setNewRolePerms((prev) => prev.filter((p) => p !== item.permission));
                            }
                          }}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </form>
      </Modal>
    </div>
  );
}

function UserProfileDrawer({
  user,
  isCurrentUser,
  roles,
  warehouses,
  auditLogs,
  canManage,
  onClose,
  onSave,
}: {
  user: UserAccount;
  isCurrentUser: boolean;
  roles: RoleDefinition[];
  warehouses: ReturnType<typeof useStockFlow>['warehouses'];
  auditLogs: AuditLogEntry[];
  canManage: boolean;
  onClose: () => void;
  onSave: (patch: {
    roleId?: string;
    assignedWarehouseIds?: string[] | 'all';
    status?: UserAccount['status'];
  }) => void;
}) {
  const [roleId, setRoleId] = useState(user.roleId);
  const [allWarehouses, setAllWarehouses] = useState(user.assignedWarehouseIds === 'all');
  const [selectedWhIds, setSelectedWhIds] = useState<string[]>(
    user.assignedWarehouseIds === 'all' ? warehouses.map((w) => w.id) : user.assignedWarehouseIds
  );
  const [status, setStatus] = useState<UserAccount['status']>(user.status);

  const selectedRole = roles.find((r) => r.id === roleId);

  return (
    <Drawer
      open={true}
      onClose={onClose}
      title={user.name}
      subtitle={`${user.email} · ${user.role}`}
      headerActions={
        canManage ? (
          <button
            type="button"
            onClick={() =>
              onSave({
                roleId,
                assignedWarehouseIds: allWarehouses
                  ? 'all'
                  : selectedWhIds.length > 0
                  ? selectedWhIds
                  : [warehouses[0]?.id || 'wh-mel'],
                status,
              })
            }
            className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
          >
            Save Access Changes
          </button>
        ) : undefined
      }
    >
      <div className="space-y-5 text-xs">
        <div className="flex items-center justify-between p-4 rounded-lg border border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center">
              {user.initials}
            </div>
            <div>
              <p className="font-semibold text-slate-900">{user.name}</p>
              <p className="text-slate-500">
                {formatWarehouseAccessLabel(
                  allWarehouses ? 'all' : selectedWhIds,
                  warehouses
                )}
              </p>
            </div>
          </div>
          <StatusBadge status={status} />
        </div>

        <div className="p-4 rounded-lg border border-slate-200 space-y-3">
          <h3 className="font-semibold text-slate-900">Role & Site Scope</h3>
          {isCurrentUser && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/80 rounded px-2.5 py-1.5">
              Active Owner / Admin session — self-deactivation and administrative role removal are locked. Use Switch Demo User to test other roles.
            </p>
          )}

          <div>
            <label className="block font-medium text-slate-700 mb-1">Assigned Role</label>
            <select
              disabled={!canManage || isCurrentUser}
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-500"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            {selectedRole && (
              <p className="text-[11px] text-slate-500 mt-1">{selectedRole.description}</p>
            )}
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Account Status</label>
            <select
              disabled={!canManage || isCurrentUser}
              value={status}
              onChange={(e) => setStatus(e.target.value as UserAccount['status'])}
              className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-500"
            >
              <option value="Active">Active</option>
              <option value="Invited">Invited</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block font-medium text-slate-700">Warehouse Access</label>
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={allWarehouses}
                onChange={(e) => setAllWarehouses(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              Unrestricted access across all warehouses
            </label>
            {!allWarehouses && (
              <div className="space-y-1.5 pl-1">
                {warehouses.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={selectedWhIds.includes(w.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedWhIds((prev) => [...prev, w.id]);
                        } else {
                          setSelectedWhIds((prev) => prev.filter((id) => id !== w.id));
                        }
                      }}
                      className="rounded border-slate-300 text-emerald-600"
                    />
                    <WarehouseIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{w.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-slate-900 mb-2">Recent Activity ({auditLogs.length})</h3>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
            {auditLogs.length === 0 ? (
              <p className="p-3 text-slate-500">No recorded events for this user yet.</p>
            ) : (
              auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="px-3.5 py-2.5">
                  <p className="font-medium text-slate-800">{log.action}</p>
                  <p className="text-[11px] text-slate-500">
                    {log.entity} · <span className="font-mono">{log.timestamp}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
