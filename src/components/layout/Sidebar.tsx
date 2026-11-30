import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  ChevronDown,
  ClipboardCheck,
  Factory,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { NavRoute } from '../../types/inventory';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { group: string; items: NavItem[] }[] = [
  {
    group: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Inventory',
    items: [
      { id: 'products', label: 'Products', icon: Package },
      { id: 'warehouses', label: 'Warehouses', icon: WarehouseIcon },
      { id: 'movements', label: 'Stock Movements', icon: ArrowLeftRight },
      { id: 'stocktakes', label: 'Stocktakes', icon: ClipboardCheck },
    ],
  },
  {
    group: 'Operations',
    items: [
      { id: 'purchase-orders', label: 'Purchase Orders', icon: ShoppingCart },
      { id: 'suppliers', label: 'Suppliers', icon: Truck },
      { id: 'manufacturing', label: 'Manufacturing', icon: Factory },
    ],
  },
  {
    group: 'Analytics',
    items: [{ id: 'reports', label: 'Reports', icon: BarChart3 }],
  },
  {
    group: 'Settings',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

export function Sidebar() {
  const {
    route,
    setRoute,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    settings,
    setSelectedWarehouseId,
    openRoleSelection,
    canAccessModule,
    activeUser,
    activeRole,
    accessibleWarehouses,
  } = useStockFlow();
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);

  const handleSelectRoute = (id: NavRoute) => {
    if (id !== 'warehouses') setSelectedWarehouseId(null);
    setRoute(id);
    setMobileNavOpen(false);
  };

  const visibleGroups = NAV_GROUPS.map((grp) => ({
    ...grp,
    items: grp.items.filter((item) => canAccessModule(item.id)),
  })).filter((grp) => grp.items.length > 0);

  const siteSubtitle =
    activeUser.assignedWarehouseIds === 'all'
      ? `All Sites (${accessibleWarehouses.length}) · AUD`
      : `${accessibleWarehouses[0]?.code || 'MEL-01'} Only · AUD`;

  const sidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-[#0B1120] text-slate-300 select-none">
        {/* Brand Header */}
        <div
          className={`flex items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          } h-14 border-b border-slate-800/90 shrink-0`}
        >
          <button
            type="button"
            onClick={() => handleSelectRoute('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
          >
            <div className="w-7 h-7 rounded-md bg-emerald-600 flex items-center justify-center text-white font-display font-bold text-xs tracking-tight shrink-0 shadow-xs">
              SF
            </div>
            {!collapsed && (
              <span className="font-display font-bold text-[15px] tracking-tight text-white whitespace-nowrap">
                StockFlow
              </span>
            )}
          </button>

          {!isMobile && !collapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse sidebar"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-md transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="p-1.5 text-slate-400 hover:text-white rounded-md"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Organisation Selector */}
        <div className={`px-3 py-3 border-b border-slate-800/70 ${collapsed ? 'flex justify-center' : ''}`}>
          {collapsed ? (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              title={`Expand sidebar · ${settings.organisationName}`}
              className="w-9 h-9 rounded-md bg-slate-800/80 hover:bg-slate-800 flex items-center justify-center text-slate-300 border border-slate-700/60 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOrgMenuOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-slate-800/60 hover:bg-slate-800 border border-slate-700/50 transition-colors text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      {settings.organisationName.replace(' Pty Ltd', '')}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{siteSubtitle}</p>
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
              {orgMenuOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-slate-800 border border-slate-700 rounded-md shadow-xl p-1.5 z-30 text-xs">
                  <div className="px-2 py-1.5 text-slate-400 text-[11px] border-b border-slate-700/70 mb-1">
                    Active Workspace & Scope
                  </div>
                  <div className="px-2 py-1.5 rounded bg-slate-700/50 text-white font-medium">
                    Southern Cross Manufacturing
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrgMenuOpen(false);
                      setMobileNavOpen(false);
                      openRoleSelection();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded text-emerald-300 hover:bg-slate-700/50 mt-0.5 flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Switch Demo User ({activeUser.initials})
                  </button>
                  {canAccessModule('settings') && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrgMenuOpen(false);
                        handleSelectRoute('settings');
                      }}
                      className="w-full text-left px-2 py-1.5 rounded text-slate-300 hover:bg-slate-700/50 mt-0.5"
                    >
                      Organisation Settings
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 space-y-5">
          {visibleGroups.map((grp) => (
            <div key={grp.group}>
              {!collapsed && (
                <div className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                  {grp.group}
                </div>
              )}
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = route === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectRoute(item.id)}
                      title={collapsed ? item.label : undefined}
                      className={`group w-full flex items-center ${
                        collapsed ? 'justify-center px-2' : 'px-2.5 gap-2.5'
                      } py-2 rounded-md text-[13px] font-medium transition-all whitespace-nowrap ${
                        active
                          ? 'bg-emerald-500/15 text-white border border-emerald-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          active
                            ? 'text-emerald-400'
                            : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Active Role + Switch User + Back to Website */}
        <div className="px-3 py-3 border-t border-slate-800/80 space-y-2 text-[11px] text-slate-400">
          {!collapsed && (
            <div className="px-2.5 py-2 rounded bg-slate-900/90 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-200 truncate">{activeRole.name}</span>
                <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                  {activeUser.initials}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-400 truncate">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="truncate">{activeUser.warehouseAccess}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openRoleSelection();
            }}
            title="Logout"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2 px-2.5'
            } py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 transition-colors`}
          >
            <LogOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {!collapsed && <span className="truncate">Logout</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 border-r border-slate-800 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/60 backdrop-blur-[1px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <div className="w-[260px] h-full shadow-2xl">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
