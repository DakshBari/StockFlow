import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  MapPin,
  Menu,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import { filterScopedNotifications } from '../../rbac/permissions';
import { useStockFlow } from '../../store/StockFlowContext';
import { NavRoute } from '../../types/inventory';

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Dashboard',
  products: 'Products',
  warehouses: 'Warehouses',
  movements: 'Stock Movements',
  stocktakes: 'Stocktakes',
  'purchase-orders': 'Purchase Orders',
  suppliers: 'Suppliers',
  manufacturing: 'Manufacturing',
  reports: 'Reports',
  settings: 'Settings',
};

export function Topbar() {
  const {
    route,
    setRoute,
    setMobileNavOpen,
    openModal,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    warehouses,
    selectedWarehouseId,
    setSelectedWarehouseId,
    resetDemoData,
    exitToLanding,
    openRoleSelection,
    activeUser,
    activeRole,
    allRoles,
    hasPermission,
    hasAnyPermission,
    canAccessModule,
  } = useStockFlow();

  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (helpRef.current && !helpRef.current.contains(target)) setHelpOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const scopedNotifications = filterScopedNotifications(notifications, activeUser, allRoles);

  const unreadCount = scopedNotifications.filter((n) => !n.read).length;
  const activeWh = selectedWarehouseId
    ? warehouses.find((w) => w.id === selectedWarehouseId)
    : null;

  const contextualPrimaryAction = (() => {
    switch (route) {
      case 'products':
        return hasPermission('products.create')
          ? { label: 'Add Product', onClick: () => openModal('add-product') }
          : null;
      case 'warehouses':
        return hasPermission('warehouses.manage')
          ? { label: 'New Warehouse', onClick: () => openModal('create-warehouse') }
          : null;
      case 'movements':
        return hasAnyPermission([
          'inventory.receive',
          'inventory.issue',
          'inventory.transfer',
          'inventory.adjust',
        ])
          ? { label: 'Record Movement', onClick: () => openModal('record-movement') }
          : null;
      case 'stocktakes':
        return hasPermission('stocktake.create')
          ? { label: 'Start Stocktake', onClick: () => openModal('create-stocktake') }
          : null;
      case 'purchase-orders':
        return hasPermission('purchase_orders.create')
          ? { label: 'Create PO', onClick: () => openModal('create-po') }
          : null;
      case 'suppliers':
        return hasPermission('suppliers.create')
          ? { label: 'Add Supplier', onClick: () => openModal('add-supplier') }
          : null;
      case 'manufacturing':
        return hasPermission('manufacturing.order.create')
          ? { label: 'New Production Order', onClick: () => openModal('create-production') }
          : null;
      default:
        if (hasPermission('purchase_orders.create')) {
          return { label: 'Create PO', onClick: () => openModal('create-po') };
        }
        if (hasPermission('manufacturing.order.create')) {
          return { label: 'New Production Order', onClick: () => openModal('create-production') };
        }
        if (hasPermission('inventory.receive')) {
          return {
            label: 'Receive Stock',
            onClick: () => openModal('record-movement', { movementType: 'Receive' }),
          };
        }
        return null;
    }
  })();

  const isReadOnlyRole = activeRole.id === 'role-viewer';

  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile menu + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={() => {
              setSelectedWarehouseId(null);
              setRoute('dashboard');
            }}
            className="text-slate-500 hover:text-slate-900 transition-colors hidden sm:inline whitespace-nowrap"
          >
            StockFlow
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
          <button
            type="button"
            onClick={() => {
              if (route === 'warehouses' && activeWh) setSelectedWarehouseId(null);
            }}
            className={`font-medium truncate whitespace-nowrap ${
              activeWh ? 'text-slate-500 hover:text-slate-900' : 'text-slate-900'
            }`}
          >
            {ROUTE_TITLES[route]}
          </button>
          {route === 'warehouses' && activeWh && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-900 truncate">{activeWh.name}</span>
            </>
          )}
        </nav>

        {/* Subtle warehouse / read-only context indicator */}
        {activeUser.assignedWarehouseIds !== 'all' && (
          <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded">
            <MapPin className="w-3 h-3 text-amber-600" />
            {activeUser.warehouseAccess}
          </span>
        )}
        {isReadOnlyRole && (
          <span className="hidden md:inline-flex items-center px-2 py-0.5 text-[11px] font-mono text-slate-600 bg-slate-100 border border-slate-200 rounded">
            Read-Only View
          </span>
        )}
      </div>

      {/* Right: Search, Scanner, Notifications, Help, Profile Switcher, Primary Action */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() => openModal('global-search')}
          className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 text-xs text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <span className="hidden md:inline">Search SKUs, POs, suppliers...</span>
          <span className="md:hidden">Search</span>
          <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-500">
            ⌘K
          </kbd>
        </button>

        {/* Barcode Scanner Shortcut */}
        <button
          type="button"
          onClick={() => openModal('mobile-scanner')}
          title="Barcode Scanner Lookup"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <ScanBarcode className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden xl:inline">Scan</span>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setHelpOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-red-600 text-white text-[10px] font-mono font-semibold">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-xl z-40 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
                <span className="text-xs font-semibold text-slate-900">
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {scopedNotifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">
                    No notifications for your role and warehouse scope.
                  </p>
                ) : (
                  scopedNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setRoute(n.targetRoute);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 ${
                        n.read ? 'opacity-70' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          n.read
                            ? 'bg-slate-300'
                            : n.severity === 'critical'
                            ? 'bg-red-600'
                            : n.severity === 'warning'
                            ? 'bg-amber-500'
                            : n.severity === 'success'
                            ? 'bg-emerald-600'
                            : 'bg-sky-600'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.description}</p>
                        <p className="text-[11px] text-slate-400 mt-1">{n.time}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Help Popover */}
        <div className="relative hidden sm:block" ref={helpRef}>
          <button
            type="button"
            onClick={() => {
              setHelpOpen((o) => !o);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Help and shortcuts"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {helpOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-xl p-4 z-40 text-xs space-y-3">
              <div>
                <p className="font-semibold text-slate-900">StockFlow RBAC Demo Guide</p>
                <p className="text-slate-500 mt-1 leading-relaxed">
                  You are currently viewing StockFlow as <strong>{activeUser.name}</strong> ({activeRole.name}). Use <strong>Switch Demo User</strong> in your profile menu to test different roles and warehouse scopes.
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-slate-600">
                <div className="flex justify-between">
                  <span>Global Search</span>
                  <kbd className="font-mono px-1.5 py-0.5 bg-slate-100 rounded border border-slate-200 text-[10px]">
                    ⌘K / Ctrl+K
                  </kbd>
                </div>
                <div className="flex justify-between">
                  <span>Warehouse Scope</span>
                  <span className="font-mono text-[11px]">{activeUser.warehouseAccess}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Active Demo Profile & Role Switcher Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
              setHelpOpen(false);
            }}
            className="flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
          >
            <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center font-display font-semibold text-[11px] shrink-0">
              {activeUser.initials}
            </div>
            <div className="hidden xl:block text-left leading-tight">
              <p className="text-xs font-medium text-slate-900 whitespace-nowrap">
                {activeUser.name}
              </p>
              <p className="text-[10.5px] text-slate-500 whitespace-nowrap">
                {activeRole.name}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-40 text-xs">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-slate-900 text-white flex items-center justify-center font-display font-semibold text-xs shrink-0">
                    {activeUser.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{activeUser.name}</p>
                    <p className="text-[11px] text-emerald-700 font-medium truncate">
                      {activeRole.name}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{activeUser.warehouseAccess}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  openRoleSelection();
                }}
                className="w-full text-left px-3.5 py-2 text-emerald-700 font-medium hover:bg-emerald-50/60 flex items-center gap-2"
              >
                <Users className="w-3.5 h-3.5" />
                Switch Demo User
              </button>

              {canAccessModule('settings') && (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setRoute('settings');
                  }}
                  className="w-full text-left px-3.5 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Settings, Users & Roles
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  exitToLanding();
                }}
                className="w-full text-left px-3.5 py-2 text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 rotate-180" />
                Back to Website
              </button>

              {hasPermission('settings.manage') && (
                <>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      resetDemoData();
                    }}
                    className="w-full text-left px-3.5 py-2 text-amber-700 hover:bg-amber-50 flex items-center gap-2"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Demo Data
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Contextual Primary CTA (only rendered when current role has permission) */}
        {contextualPrimaryAction && (
          <button
            type="button"
            onClick={contextualPrimaryAction.onClick}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] rounded-md transition-all whitespace-nowrap shrink-0 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{contextualPrimaryAction.label}</span>
          </button>
        )}
      </div>
    </header>
  );
}
