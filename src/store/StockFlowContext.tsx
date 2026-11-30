import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_ACTIVITIES,
  INITIAL_BOMS,
  INITIAL_MOVEMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTION_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_STOCKTAKES,
  INITIAL_SUPPLIERS,
  INITIAL_WAREHOUSES,
} from '../data/mockData';
import {
  canAccessModule as checkModuleAccess,
  canAccessWarehouse as checkWarehouseAccess,
  canPerformAction as checkPerformAction,
  formatWarehouseAccessLabel,
  getAccessibleWarehouses,
  getInitials,
  getRoleForUser,
  hasAllPermissions as checkAllPermissions,
  hasAnyPermission as checkAnyPermission,
  hasPermission as checkPermission,
  INITIAL_AUDIT_LOGS,
  SEEDED_DEMO_USERS,
  SEEDED_ROLES,
} from '../rbac/permissions';
import {
  ActivityItem,
  AppNotification,
  AuditLogEntry,
  BillOfMaterials,
  MovementType,
  NavRoute,
  OrgSettings,
  Permission,
  POStatus,
  Product,
  ProductionOrder,
  ProductionStatus,
  PurchaseOrder,
  RoleDefinition,
  StockMovement,
  Stocktake,
  StocktakeType,
  Supplier,
  ToastMessage,
  UserAccount,
  Warehouse,
} from '../types/inventory';
import { formatDateAU, getProductTotals } from '../utils/formatters';

const STORAGE_KEY = 'stockflow_demo_v1';

interface PersistedState {
  activeDemoUserId: string;
  products: Product[];
  warehouses: Warehouse[];
  movements: StockMovement[];
  stocktakes: Stocktake[];
  purchaseOrders: PurchaseOrder[];
  suppliers: Supplier[];
  boms: BillOfMaterials[];
  productionOrders: ProductionOrder[];
  notifications: AppNotification[];
  activities: ActivityItem[];
  users: UserAccount[];
  customRoles: RoleDefinition[];
  auditLogs: AuditLogEntry[];
  settings: OrgSettings;
}

export type ActiveModalType =
  | null
  | 'add-product'
  | 'create-po'
  | 'record-movement'
  | 'create-stocktake'
  | 'create-production'
  | 'create-warehouse'
  | 'edit-warehouse'
  | 'create-bom'
  | 'add-supplier'
  | 'global-search'
  | 'mobile-scanner';

interface ModalPrefill {
  movementType?: 'Receive' | 'Issue' | 'Transfer' | 'Adjustment';
  productId?: string;
  supplierId?: string;
  poId?: string;
  warehouseId?: string;
}

export type AppViewMode = 'landing' | 'role-selection' | 'app';

interface StockFlowContextValue extends PersistedState {
  appView: AppViewMode;
  enterDemo: (targetRoute?: NavRoute) => void;
  openRoleSelection: (targetRoute?: NavRoute) => void;
  selectDemoUser: (userId: string) => void;
  exitToLanding: () => void;
  route: NavRoute;
  setRoute: (r: NavRoute) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;

  // RBAC Active Identity & Guards
  allRoles: RoleDefinition[];
  activeUser: UserAccount;
  activeRole: RoleDefinition;
  accessibleWarehouses: Warehouse[];
  accessibleWarehouseIds: string[] | 'all';
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  canAccessWarehouse: (warehouseId: string) => boolean;
  canAccessModule: (module: NavRoute) => boolean;
  canPerformAction: (permission: Permission, warehouseId?: string) => boolean;
  notifyPermissionDenied: (reason?: string) => void;

  // Deep-link selections
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  selectedWarehouseId: string | null;
  setSelectedWarehouseId: (id: string | null) => void;
  selectedPOId: string | null;
  setSelectedPOId: (id: string | null) => void;
  selectedStocktakeId: string | null;
  setSelectedStocktakeId: (id: string | null) => void;
  selectedSupplierId: string | null;
  setSelectedSupplierId: (id: string | null) => void;
  selectedProductionId: string | null;
  setSelectedProductionId: (id: string | null) => void;

  // Modals & Toasts
  activeModal: ActiveModalType;
  modalPrefill: ModalPrefill;
  openModal: (modal: ActiveModalType, prefill?: ModalPrefill) => void;
  closeModal: () => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Domain Actions
  addProduct: (input: {
    name: string;
    sku: string;
    barcode: string;
    category: Product['category'];
    description: string;
    unit: string;
    unitCost: number;
    sellingPrice?: number;
    reorderPoint: number;
    supplierId: string;
    warehouseId: string;
    locationCode: string;
    initialStock: number;
    batchTracked: boolean;
    expiryTracked: boolean;
  }) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  recordMovement: (input: {
    productId: string;
    type: MovementType;
    quantity: number;
    warehouseId: string;
    locationCode?: string;
    toWarehouseId?: string;
    toLocationCode?: string;
    notes?: string;
    reference?: string;
  }) => boolean;
  addWarehouse: (input: {
    name: string;
    address: string;
    city: string;
    state: Warehouse['state'];
    postcode: string;
    description: string;
    latitude?: number;
    longitude?: number;
  }) => void;
  updateWarehouse: (
    warehouseId: string,
    patch: {
      name: string;
      address: string;
      city: string;
      state: Warehouse['state'];
      postcode: string;
      description: string;
      status: Warehouse['status'];
      latitude?: number;
      longitude?: number;
    }
  ) => void;
  createStocktake: (input: {
    name: string;
    warehouseId: string;
    type: StocktakeType;
    selectedLocations: string[];
    assignedUser: string;
    description: string;
  }) => void;
  updateStocktakeCount: (stocktakeId: string, itemId: string, countedQty: number | null) => void;
  submitStocktakeForReview: (stocktakeId: string) => void;
  completeStocktake: (stocktakeId: string) => void;
  createPurchaseOrder: (input: {
    supplierId: string;
    warehouseId: string;
    expectedDelivery: string;
    notes: string;
    items: { productId: string; orderedQty: number; unitPrice: number }[];
  }) => void;
  updatePOStatus: (poId: string, status: POStatus) => void;
  receivePOItems: (
    poId: string,
    warehouseId: string,
    locationCode: string,
    receipts: { itemId: string; qtyReceivedNow: number }[]
  ) => void;
  addSupplier: (input: Omit<Supplier, 'id' | 'status' | 'totalPurchasesYtd'>) => void;
  updateSupplier: (id: string, patch: Partial<Supplier>) => void;
  createBOM: (input: {
    name: string;
    finishedProductId: string;
    notes: string;
    components: { productId: string; quantity: number }[];
  }) => void;
  createProductionOrder: (input: {
    bomId: string;
    quantity: number;
    plannedStart: string;
    plannedCompletion: string;
    warehouseId: string;
    notes: string;
  }) => void;
  advanceProductionOrder: (
    orderId: string,
    action: 'reserve' | 'start' | 'consume' | 'scrap' | 'complete',
    scrapQty?: number
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addUser: (user: {
    name: string;
    email: string;
    roleId: string;
    assignedWarehouseIds: string[] | 'all';
  }) => void;
  updateUser: (
    userId: string,
    patch: {
      name?: string;
      email?: string;
      roleId?: string;
      assignedWarehouseIds?: string[] | 'all';
      status?: UserAccount['status'];
    }
  ) => void;
  createCustomRole: (input: {
    name: string;
    description: string;
    permissions: Permission[];
  }) => void;
  updateSettings: (patch: Partial<OrgSettings>) => void;
  resetDemoData: () => void;
}

const StockFlowContext = createContext<StockFlowContextValue | null>(null);

function getSeedState(): PersistedState {
  return {
    activeDemoUserId: 'demo-alex',
    products: INITIAL_PRODUCTS,
    warehouses: INITIAL_WAREHOUSES,
    movements: INITIAL_MOVEMENTS,
    stocktakes: INITIAL_STOCKTAKES,
    purchaseOrders: INITIAL_PURCHASE_ORDERS,
    suppliers: INITIAL_SUPPLIERS,
    boms: INITIAL_BOMS,
    productionOrders: INITIAL_PRODUCTION_ORDERS,
    notifications: INITIAL_NOTIFICATIONS,
    activities: INITIAL_ACTIVITIES,
    users: SEEDED_DEMO_USERS,
    customRoles: [],
    auditLogs: INITIAL_AUDIT_LOGS,
    settings: INITIAL_SETTINGS,
  };
}

function normalizeUsers(
  parsedUsers: unknown,
  warehouses: Warehouse[]
): UserAccount[] {
  if (!Array.isArray(parsedUsers) || parsedUsers.length === 0) {
    return SEEDED_DEMO_USERS;
  }

  // Detect pre-RBAC legacy user objects (missing roleId / assignedWarehouseIds) or missing demo-alex
  const hasSeededDemo = parsedUsers.some(
    (u: Partial<UserAccount>) => u && u.id === 'demo-alex' && typeof u.roleId === 'string'
  );
  if (!hasSeededDemo) {
    return SEEDED_DEMO_USERS;
  }

  return parsedUsers.map((raw: Partial<UserAccount>) => {
    const roleId = raw.roleId || 'role-viewer';
    const assignedWarehouseIds = raw.assignedWarehouseIds ?? 'all';
    return {
      id: raw.id || `usr-${Date.now()}`,
      name: raw.name || 'Team Member',
      initials: raw.initials || getInitials(raw.name || 'TM'),
      email: raw.email || 'team@southerncrossmfg.com.au',
      roleId,
      role: raw.role || 'Viewer / Analyst',
      assignedWarehouseIds,
      warehouseAccess:
        raw.warehouseAccess || formatWarehouseAccessLabel(assignedWarehouseIds, warehouses),
      status: raw.status || 'Active',
      lastActive: raw.lastActive || '30/11/2026',
      isSeededDemo: raw.isSeededDemo,
    };
  });
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getSeedState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const seed = getSeedState();
    const warehouses = (parsed.warehouses ?? seed.warehouses).map((w) => {
      const seedMatch = seed.warehouses.find((sw) => sw.id === w.id);
      if (
        seedMatch &&
        !w.locationCustomized &&
        (w.latitude === undefined || w.longitude === undefined)
      ) {
        return {
          ...w,
          latitude: w.latitude ?? seedMatch.latitude,
          longitude: w.longitude ?? seedMatch.longitude,
        };
      }
      return w;
    });
    const users = normalizeUsers(parsed.users, warehouses);
    const activeDemoUserId =
      parsed.activeDemoUserId && users.some((u) => u.id === parsed.activeDemoUserId)
        ? parsed.activeDemoUserId
        : 'demo-alex';

    const notifications = (parsed.notifications ?? seed.notifications).map((n) => {
      const seedMatch = seed.notifications.find((sn) => sn.id === n.id);
      return seedMatch
        ? {
            ...n,
            warehouseId: n.warehouseId ?? seedMatch.warehouseId,
            requiredPermission: n.requiredPermission ?? seedMatch.requiredPermission,
          }
        : n;
    });

    const activities = (parsed.activities ?? seed.activities).map((a) => {
      const seedMatch = seed.activities.find((sa) => sa.id === a.id);
      return seedMatch
        ? {
            ...a,
            warehouseId: a.warehouseId ?? seedMatch.warehouseId,
            category: a.category ?? seedMatch.category,
          }
        : a;
    });

    return {
      activeDemoUserId,
      products: parsed.products ?? seed.products,
      warehouses,
      movements: parsed.movements ?? seed.movements,
      stocktakes: parsed.stocktakes ?? seed.stocktakes,
      purchaseOrders: parsed.purchaseOrders ?? seed.purchaseOrders,
      suppliers: parsed.suppliers ?? seed.suppliers,
      boms: parsed.boms ?? seed.boms,
      productionOrders: parsed.productionOrders ?? seed.productionOrders,
      notifications,
      activities,
      users,
      customRoles: Array.isArray(parsed.customRoles) ? parsed.customRoles : seed.customRoles,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : seed.auditLogs,
      settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
    };
  } catch {
    return getSeedState();
  }
}

function nowTimeAU(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `30/11/2026 · ${hh}:${mm}`;
}

export function StockFlowProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [appView, setAppView] = useState<AppViewMode>('landing');
  const [pendingRoute, setPendingRoute] = useState<NavRoute | null>(null);
  const [route, setRouteState] = useState<NavRoute>('dashboard');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [selectedPOId, setSelectedPOId] = useState<string | null>(null);
  const [selectedStocktakeId, setSelectedStocktakeId] = useState<string | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [selectedProductionId, setSelectedProductionId] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [modalPrefill, setModalPrefill] = useState<ModalPrefill>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const allRoles = useMemo(
    () => [...SEEDED_ROLES, ...state.customRoles],
    [state.customRoles]
  );

  const activeUser = useMemo(
    () =>
      state.users.find((u) => u.id === state.activeDemoUserId) ||
      state.users[0] ||
      SEEDED_DEMO_USERS[0],
    [state.users, state.activeDemoUserId]
  );

  const activeRole = useMemo(
    () => getRoleForUser(activeUser, allRoles),
    [activeUser, allRoles]
  );

  const accessibleWarehouses = useMemo(
    () => getAccessibleWarehouses(activeUser, state.warehouses),
    [activeUser, state.warehouses]
  );

  const accessibleWarehouseIds = activeUser.assignedWarehouseIds;

  const hasPermission = (permission: Permission) =>
    checkPermission(activeUser, allRoles, permission);

  const hasAnyPermission = (permissions: Permission[]) =>
    checkAnyPermission(activeUser, allRoles, permissions);

  const hasAllPermissions = (permissions: Permission[]) =>
    checkAllPermissions(activeUser, allRoles, permissions);

  const canAccessWarehouse = (warehouseId: string) =>
    checkWarehouseAccess(activeUser, warehouseId);

  const canAccessModule = (module: NavRoute) =>
    checkModuleAccess(activeUser, allRoles, module);

  const canPerformAction = (permission: Permission, warehouseId?: string) =>
    checkPerformAction(activeUser, allRoles, permission, warehouseId);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const notifyPermissionDenied = (reason?: string) => {
    addToast({
      type: 'warning',
      title: 'Action restricted for current role',
      description:
        reason ||
        `${activeRole.name} (${activeUser.name}) does not have permission to perform this action.`,
    });
  };

  const createAuditEntry = (
    action: string,
    entity: string,
    details: string,
    category: AuditLogEntry['category'],
    warehouseId?: string
  ): AuditLogEntry => ({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    actor: activeUser.name,
    actorRole: activeRole.name,
    action,
    entity,
    details,
    timestamp: nowTimeAU(),
    category,
    warehouseId,
    isSeededDemo: false,
  });

  const openRoleSelection = (targetRoute?: NavRoute) => {
    setPendingRoute(targetRoute ?? null);
    setActiveModal(null);
    setAppView('role-selection');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const enterDemo = (targetRoute?: NavRoute) => {
    openRoleSelection(targetRoute);
  };

  const selectDemoUser = (userId: string) => {
    const nextUser = state.users.find((u) => u.id === userId) || state.users[0];
    if (!nextUser) return;
    const nextRole = getRoleForUser(nextUser, allRoles);

    const desiredRoute = pendingRoute || route;
    const allowedDesired = checkModuleAccess(nextUser, allRoles, desiredRoute);
    const nextRoute: NavRoute = allowedDesired ? desiredRoute : 'dashboard';

    setState((prev) => ({
      ...prev,
      activeDemoUserId: nextUser.id,
      users: prev.users.map((u) =>
        u.id === nextUser.id ? { ...u, lastActive: 'Online now' } : u
      ),
    }));

    // Reset all open drawers, modals, and entity selections when switching users
    setSelectedProductId(null);
    setSelectedWarehouseId(null);
    setSelectedPOId(null);
    setSelectedStocktakeId(null);
    setSelectedSupplierId(null);
    setSelectedProductionId(null);
    setActiveModal(null);
    setPendingRoute(null);
    setRouteState(nextRoute);
    setAppView('app');
    window.scrollTo({ top: 0, behavior: 'auto' });

    const scopeMsg =
      nextUser.assignedWarehouseIds === 'all'
        ? 'All warehouses'
        : formatWarehouseAccessLabel(nextUser.assignedWarehouseIds, state.warehouses);

    addToast({
      type: 'success',
      title: `Signed in as ${nextUser.name}`,
      description: `${nextRole.name} · Scope: ${scopeMsg}`,
    });
  };

  const exitToLanding = () => {
    setActiveModal(null);
    setAppView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const setRoute = (r: NavRoute) => {
    setRouteState(r);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota issues
    }
  }, [state]);

  // Global Cmd+K / Ctrl+K shortcut for Global Search inside app
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (appView !== 'app') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveModal((prev) => (prev === 'global-search' ? null : 'global-search'));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appView]);

  const openModal = (modal: ActiveModalType, prefill: ModalPrefill = {}) => {
    if (modal === 'add-product' && !hasPermission('products.create')) {
      notifyPermissionDenied('Your role cannot create new products or SKUs.');
      return;
    }
    if (modal === 'create-po' && !hasPermission('purchase_orders.create')) {
      notifyPermissionDenied('Your role cannot create purchase orders.');
      return;
    }
    if (
      modal === 'record-movement' &&
      !hasAnyPermission([
        'inventory.receive',
        'inventory.issue',
        'inventory.transfer',
        'inventory.adjust',
      ])
    ) {
      notifyPermissionDenied('Your role has read-only inventory access.');
      return;
    }
    if (modal === 'create-stocktake' && !hasPermission('stocktake.create')) {
      notifyPermissionDenied('Your role cannot initiate new stocktake sessions.');
      return;
    }
    if (modal === 'create-production' && !hasPermission('manufacturing.order.create')) {
      notifyPermissionDenied('Your role cannot create production orders.');
      return;
    }
    if (modal === 'create-warehouse' && !hasPermission('warehouses.manage')) {
      notifyPermissionDenied('Your role cannot create or configure warehouses.');
      return;
    }
    if (modal === 'create-bom' && !hasPermission('manufacturing.bom.manage')) {
      notifyPermissionDenied('Your role cannot create or modify Bills of Materials.');
      return;
    }
    if (modal === 'add-supplier' && !hasPermission('suppliers.create')) {
      notifyPermissionDenied('Your role cannot add new suppliers.');
      return;
    }

    setModalPrefill(prefill);
    setActiveModal(modal);
  };

  const closeModal = () => {
    setActiveModal(null);
    setModalPrefill({});
  };

  const todayISO = '2026-11-30';
  const todayAU = '30/11/2026';

  const addProduct: StockFlowContextValue['addProduct'] = (input) => {
    if (!canPerformAction('products.create', input.warehouseId)) {
      notifyPermissionDenied('Your role cannot create products in that warehouse.');
      return;
    }

    const id = `prod-${Date.now()}`;
    const newProduct: Product = {
      id,
      name: input.name,
      sku: input.sku,
      barcode: input.barcode || `9312004${Math.floor(100000 + Math.random() * 899999)}`,
      category: input.category,
      description: input.description,
      unit: input.unit,
      unitCost: input.unitCost,
      sellingPrice: input.sellingPrice,
      reorderPoint: input.reorderPoint,
      maxStock: Math.max(input.reorderPoint * 4, input.initialStock * 2, 100),
      supplierId: input.supplierId,
      batchTracked: input.batchTracked,
      expiryTracked: input.expiryTracked,
      ageBucket: '0-30',
      warehouseStock: [
        {
          warehouseId: input.warehouseId,
          locationCode: input.locationCode || 'A01-01',
          onHand: input.initialStock,
          reserved: 0,
        },
      ],
      history6m: [
        Math.max(0, Math.round(input.initialStock * 0.7)),
        Math.max(0, Math.round(input.initialStock * 0.8)),
        Math.max(0, Math.round(input.initialStock * 0.85)),
        Math.max(0, Math.round(input.initialStock * 0.9)),
        Math.max(0, Math.round(input.initialStock * 0.95)),
        input.initialStock,
      ],
    };

    const wh = state.warehouses.find((w) => w.id === input.warehouseId);
    const movement: StockMovement | null =
      input.initialStock > 0
        ? {
            id: `mov-${Date.now()}`,
            reference: `MOV-${Math.floor(2650 + Math.random() * 300)}`,
            productId: id,
            sku: input.sku,
            productName: input.name,
            type: 'Received',
            quantity: input.initialStock,
            fromLocation: 'Initial Opening Stock',
            toLocation: `${wh?.code || 'WH'} / ${input.locationCode || 'A01-01'}`,
            warehouseId: input.warehouseId,
            user: activeUser.name,
            date: todayISO,
            notes: 'Opening balance recorded upon product creation.',
          }
        : null;

    const audit = createAuditEntry(
      'Created product SKU',
      `${input.name} (${input.sku})`,
      `Registered SKU with ${input.initialStock} ${input.unit} in ${wh?.name || 'warehouse'}.`,
      'Inventory',
      input.warehouseId
    );

    setState((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
      movements: movement ? [movement, ...prev.movements] : prev.movements,
      activities: [
        {
          id: `act-${Date.now()}`,
          user: activeUser.name,
          action: `added product (${input.initialStock} ${input.unit})`,
          reference: `${input.name} (${input.sku})`,
          time: `${todayAU} · Just now`,
          type: 'received',
          warehouseId: input.warehouseId,
          category: 'Inventory',
        },
        ...prev.activities,
      ],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: 'Product added to catalogue',
      description: `${input.name} (${input.sku}) created with ${input.initialStock} ${input.unit}.`,
    });
  };

  const updateProduct: StockFlowContextValue['updateProduct'] = (id, patch) => {
    if (!hasPermission('products.edit')) {
      notifyPermissionDenied('Your role cannot edit product specifications or reorder rules.');
      return;
    }
    const existing = state.products.find((p) => p.id === id);
    const audit = createAuditEntry(
      'Updated product details',
      `${existing?.name || id} (${existing?.sku || ''})`,
      'Modified SKU pricing, reorder point, or specification fields.',
      'Inventory'
    );

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({ type: 'success', title: 'Product updated' });
  };

  const recordMovement: StockFlowContextValue['recordMovement'] = (input) => {
    const requiredPerm: Permission =
      input.type === 'Issued'
        ? 'inventory.issue'
        : input.type === 'Transfer'
        ? 'inventory.transfer'
        : input.type === 'Adjustment'
        ? 'inventory.adjust'
        : 'inventory.receive';

    if (!canPerformAction(requiredPerm, input.warehouseId)) {
      notifyPermissionDenied(
        `Your role cannot record "${input.type}" movements for this warehouse.`
      );
      return false;
    }

    if (
      input.type === 'Transfer' &&
      input.toWarehouseId &&
      !canAccessWarehouse(input.toWarehouseId)
    ) {
      notifyPermissionDenied(
        'Inter-warehouse transfers outside your assigned warehouse scope are restricted.'
      );
      return false;
    }

    const product = state.products.find((p) => p.id === input.productId);
    if (!product) return false;

    const qtyAbs = Math.abs(input.quantity);
    if (qtyAbs <= 0) {
      addToast({
        type: 'error',
        title: 'Invalid quantity',
        description: 'Quantity must be greater than zero.',
      });
      return false;
    }

    const fromWh = state.warehouses.find((w) => w.id === input.warehouseId);
    const targetWhId = input.toWarehouseId || input.warehouseId;
    const toWh = state.warehouses.find((w) => w.id === targetWhId);

    const existingFrom = product.warehouseStock.find((ws) => ws.warehouseId === input.warehouseId);
    const currentFromOnHand = existingFrom?.onHand ?? 0;

    if (
      (input.type === 'Issued' ||
        (input.type === 'Transfer' && targetWhId !== input.warehouseId) ||
        input.type === 'Production consumption' ||
        (input.type === 'Adjustment' && input.quantity < 0)) &&
      !state.settings.allowNegativeStock
    ) {
      if (currentFromOnHand - qtyAbs < 0) {
        addToast({
          type: 'error',
          title: 'Insufficient stock for movement',
          description: `${product.name} only has ${currentFromOnHand} ${product.unit} on hand at ${fromWh?.name || 'selected warehouse'}.`,
        });
        return false;
      }
    }

    const delta =
      input.type === 'Issued' || input.type === 'Production consumption'
        ? -qtyAbs
        : input.type === 'Adjustment'
        ? input.quantity
        : qtyAbs;

    const ref = input.reference || `MOV-${Math.floor(2650 + Math.random() * 900)}`;
    const isIntraBinTransfer =
      input.type === 'Transfer' && targetWhId === input.warehouseId;

    setState((prev) => {
      const updatedProducts = prev.products.map((p) => {
        if (p.id !== input.productId) return p;

        let nextStock = [...p.warehouseStock];

        if (input.type === 'Transfer' && targetWhId !== input.warehouseId) {
          nextStock = nextStock.map((ws) =>
            ws.warehouseId === input.warehouseId ? { ...ws, onHand: ws.onHand - qtyAbs } : ws
          );
          const destIdx = nextStock.findIndex((ws) => ws.warehouseId === targetWhId);
          if (destIdx >= 0) {
            nextStock[destIdx] = {
              ...nextStock[destIdx],
              onHand: nextStock[destIdx].onHand + qtyAbs,
            };
          } else {
            nextStock.push({
              warehouseId: targetWhId,
              locationCode: input.toLocationCode || 'A01-01',
              onHand: qtyAbs,
              reserved: 0,
            });
          }
        } else if (isIntraBinTransfer) {
          const idx = nextStock.findIndex((ws) => ws.warehouseId === input.warehouseId);
          if (idx >= 0 && input.toLocationCode) {
            nextStock[idx] = { ...nextStock[idx], locationCode: input.toLocationCode };
          }
        } else {
          const idx = nextStock.findIndex((ws) => ws.warehouseId === input.warehouseId);
          if (idx >= 0) {
            nextStock[idx] = {
              ...nextStock[idx],
              onHand: nextStock[idx].onHand + delta,
            };
          } else {
            nextStock.push({
              warehouseId: input.warehouseId,
              locationCode: input.locationCode || 'A01-01',
              onHand: delta,
              reserved: 0,
            });
          }
        }

        const totalAfter = nextStock.reduce((s, ws) => s + ws.onHand, 0);
        const hist = [...p.history6m.slice(0, 5), totalAfter];
        return { ...p, warehouseStock: nextStock, history6m: hist };
      });

      const fromStr =
        input.type === 'Received' || input.type === 'Return'
          ? input.notes || 'External / Supplier'
          : `${fromWh?.code || 'WH'} / ${input.locationCode || existingFrom?.locationCode || 'A01-01'}`;
      const toStr =
        input.type === 'Transfer'
          ? `${toWh?.code || 'WH'} / ${input.toLocationCode || 'B01-02'}`
          : input.type === 'Issued'
          ? input.notes || 'Customer Dispatch'
          : input.type === 'Adjustment'
          ? 'Inventory Reconciliation'
          : `${fromWh?.code || 'WH'} / ${input.locationCode || existingFrom?.locationCode || 'A01-01'}`;

      const newMov: StockMovement = {
        id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        reference: ref,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        type: input.type,
        quantity: input.type === 'Transfer' ? qtyAbs : delta,
        fromLocation: fromStr,
        toLocation: toStr,
        warehouseId: targetWhId,
        user: activeUser.name,
        date: todayISO,
        notes: input.notes,
      };

      const actType: ActivityItem['type'] =
        input.type === 'Transfer'
          ? 'transfer'
          : input.type === 'Adjustment'
          ? 'adjustment'
          : input.type === 'Production consumption' || input.type === 'Finished goods receipt'
          ? 'production'
          : 'received';

      const audit = createAuditEntry(
        `Recorded ${input.type.toLowerCase()} (${qtyAbs} ${product.unit})`,
        `${product.name} (${product.sku})`,
        `${fromStr} → ${toStr}${input.notes ? ` · ${input.notes}` : ''}`,
        'Inventory',
        input.warehouseId
      );

      return {
        ...prev,
        products: updatedProducts,
        movements: [newMov, ...prev.movements],
        activities: [
          {
            id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            user: activeUser.name,
            action: `${input.type.toLowerCase()} ${qtyAbs} ${product.unit}`,
            reference: `${product.name} (${ref})`,
            time: `${todayAU} · Just now`,
            type: actType,
            warehouseId: input.warehouseId,
            category:
              input.type === 'Production consumption' || input.type === 'Finished goods receipt'
                ? 'Manufacturing'
                : 'Inventory',
          },
          ...prev.activities,
        ],
        auditLogs: [audit, ...prev.auditLogs],
      };
    });

    addToast({
      type: 'success',
      title: isIntraBinTransfer ? 'Bin relocation recorded' : 'Stock movement recorded',
      description: `${input.type} of ${qtyAbs} ${product.unit} for ${product.name}.`,
    });
    return true;
  };

  const addWarehouse: StockFlowContextValue['addWarehouse'] = (input) => {
    if (!hasPermission('warehouses.manage')) {
      notifyPermissionDenied('Your role cannot create new warehouses.');
      return;
    }

    const code = `${input.state}-0${state.warehouses.length + 1}`;
    const hasCoords =
      typeof input.latitude === 'number' &&
      typeof input.longitude === 'number' &&
      Number.isFinite(input.latitude) &&
      Number.isFinite(input.longitude);

    const newWh: Warehouse = {
      id: `wh-${Date.now()}`,
      code,
      name: input.name,
      address: input.address,
      city: input.city,
      state: input.state,
      postcode: input.postcode,
      ...(hasCoords ? { latitude: input.latitude, longitude: input.longitude } : {}),
      locationCustomized: true,
      description: input.description,
      occupancyPct: 12,
      status: 'Operational',
      zones: [
        {
          id: `z-${Date.now()}`,
          name: 'Zone A',
          type: 'General Racking',
          racks: [
            {
              id: `r-${Date.now()}`,
              code: 'Rack A01',
              bins: [
                { id: `b1-${Date.now()}`, code: `${input.state[0]}A01-01`, capacityUnits: 200 },
                { id: `b2-${Date.now()}`, code: `${input.state[0]}A01-02`, capacityUnits: 200 },
              ],
            },
          ],
        },
      ],
    };

    const audit = createAuditEntry(
      'Created warehouse facility',
      `${input.name} (${code})`,
      `${input.city}, ${input.state} ${input.postcode}`,
      'Inventory',
      newWh.id
    );

    setState((prev) => ({
      ...prev,
      warehouses: [...prev.warehouses, newWh],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({
      type: 'success',
      title: 'Warehouse created',
      description: `${input.name} (${input.state}) is now active.`,
    });
  };

  const updateWarehouse: StockFlowContextValue['updateWarehouse'] = (warehouseId, patch) => {
    if (!canPerformAction('warehouses.manage', warehouseId)) {
      notifyPermissionDenied('Your role cannot modify warehouse location or details.');
      return;
    }

    const existing = state.warehouses.find((w) => w.id === warehouseId);
    if (!existing) return;

    const hasCoords =
      typeof patch.latitude === 'number' &&
      typeof patch.longitude === 'number' &&
      Number.isFinite(patch.latitude) &&
      Number.isFinite(patch.longitude);

    const audit = createAuditEntry(
      'Updated warehouse location & details',
      `${patch.name} (${existing.code})`,
      `${patch.address}, ${patch.city} ${patch.state} ${patch.postcode}${
        hasCoords ? ` (${patch.latitude!.toFixed(4)}, ${patch.longitude!.toFixed(4)})` : ''
      }`,
      'Inventory',
      warehouseId
    );

    setState((prev) => ({
      ...prev,
      warehouses: prev.warehouses.map((w) =>
        w.id === warehouseId
          ? {
              ...w,
              name: patch.name,
              address: patch.address,
              city: patch.city,
              state: patch.state,
              postcode: patch.postcode,
              description: patch.description,
              status: patch.status,
              latitude: hasCoords ? patch.latitude : undefined,
              longitude: hasCoords ? patch.longitude : undefined,
              locationCustomized: true,
            }
          : w
      ),
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: 'Warehouse updated',
      description: `${patch.name} (${existing.code}) location details saved.`,
    });
  };

  const createStocktake: StockFlowContextValue['createStocktake'] = (input) => {
    if (!canPerformAction('stocktake.create', input.warehouseId)) {
      notifyPermissionDenied('Your role cannot start new stocktake sessions.');
      return;
    }

    const whProducts = state.products.filter((p) =>
      p.warehouseStock.some((ws) => ws.warehouseId === input.warehouseId)
    );
    const filtered =
      input.selectedLocations.length > 0
        ? whProducts.filter((p) =>
            p.warehouseStock.some(
              (ws) =>
                ws.warehouseId === input.warehouseId &&
                input.selectedLocations.includes(ws.locationCode)
            )
          )
        : whProducts.slice(0, 6);

    const items = (filtered.length > 0 ? filtered : whProducts.slice(0, 5)).map((p, idx) => {
      const ws = p.warehouseStock.find((w) => w.warehouseId === input.warehouseId);
      return {
        id: `sti-${Date.now()}-${idx}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        locationCode: ws?.locationCode || 'A01-01',
        expectedQty: ws?.onHand ?? 0,
        countedQty: null,
        status: 'Pending' as const,
      };
    });

    const newSt: Stocktake = {
      id: `st-${Date.now()}`,
      code: `ST-2026-0${state.stocktakes.length + 2}`,
      name: input.name,
      warehouseId: input.warehouseId,
      type: input.type,
      selectedLocations: input.selectedLocations,
      assignedUser: input.assignedUser,
      createdBy: activeUser.name,
      date: todayISO,
      status: 'In Progress',
      description: input.description,
      items,
    };

    const audit = createAuditEntry(
      `Started stocktake ${newSt.code}`,
      input.name,
      `${input.type} with ${items.length} count lines assigned to ${input.assignedUser}.`,
      'Stocktake',
      input.warehouseId
    );

    setState((prev) => ({
      ...prev,
      stocktakes: [newSt, ...prev.stocktakes],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    setSelectedStocktakeId(newSt.id);
    addToast({
      type: 'success',
      title: 'Stocktake started',
      description: `${newSt.code} generated with ${items.length} line items to count.`,
    });
  };

  const updateStocktakeCount: StockFlowContextValue['updateStocktakeCount'] = (
    stocktakeId,
    itemId,
    countedQty
  ) => {
    const st = state.stocktakes.find((s) => s.id === stocktakeId);
    if (!st) return;
    if (!canPerformAction('stocktake.perform', st.warehouseId)) {
      notifyPermissionDenied('Your role cannot enter or modify stocktake counts.');
      return;
    }

    if (st.status === 'Completed') {
      notifyPermissionDenied('Completed stocktakes are locked and cannot be modified.');
      return;
    }
    if (st.status === 'Review' && !canPerformAction('stocktake.reconcile', st.warehouseId)) {
      notifyPermissionDenied('This stocktake has been submitted for manager review and is locked.');
      return;
    }

    setState((prev) => ({
      ...prev,
      stocktakes: prev.stocktakes.map((row) => {
        if (row.id !== stocktakeId) return row;
        const items = row.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                countedQty,
                status: countedQty === null ? ('Pending' as const) : ('Counted' as const),
              }
            : item
        );
        return {
          ...row,
          items,
          status: row.status === 'Review' ? 'Review' : 'In Progress',
        };
      }),
    }));
  };

  const submitStocktakeForReview: StockFlowContextValue['submitStocktakeForReview'] = (
    stocktakeId
  ) => {
    const st = state.stocktakes.find((s) => s.id === stocktakeId);
    if (!st || st.status === 'Completed') return;
    if (!canPerformAction('stocktake.perform', st.warehouseId)) {
      notifyPermissionDenied('Your role cannot submit stocktake counts.');
      return;
    }

    const audit = createAuditEntry(
      `Submitted stocktake ${st.code} for review`,
      st.name,
      `Counted ${st.items.filter((i) => i.countedQty !== null).length}/${st.items.length} lines awaiting manager reconciliation.`,
      'Stocktake',
      st.warehouseId
    );

    setState((prev) => ({
      ...prev,
      stocktakes: prev.stocktakes.map((s) =>
        s.id === stocktakeId ? { ...s, status: 'Review' } : s
      ),
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: `${st.code} submitted for manager review`,
      description: 'An Inventory Manager or Admin can now reconcile variances.',
    });
  };

  const completeStocktake: StockFlowContextValue['completeStocktake'] = (stocktakeId) => {
    const st = state.stocktakes.find((s) => s.id === stocktakeId);
    if (!st || st.status === 'Completed') return;
    if (!canPerformAction('stocktake.reconcile', st.warehouseId)) {
      notifyPermissionDenied(
        'Only Inventory Managers or Owners/Admins can reconcile and approve stocktake variances.'
      );
      return;
    }

    const wh = state.warehouses.find((w) => w.id === st.warehouseId);
    let adjustedCount = 0;

    setState((prev) => {
      let nextProducts = [...prev.products];
      const newMovements: StockMovement[] = [];

      st.items.forEach((item) => {
        const counted = item.countedQty ?? item.expectedQty;
        const variance = counted - item.expectedQty;
        if (variance !== 0) {
          adjustedCount += 1;
          nextProducts = nextProducts.map((p) => {
            if (p.id !== item.productId) return p;
            return {
              ...p,
              warehouseStock: p.warehouseStock.map((ws) =>
                ws.warehouseId === st.warehouseId ? { ...ws, onHand: Math.max(0, counted) } : ws
              ),
            };
          });
          newMovements.push({
            id: `mov-st-${Date.now()}-${item.id}`,
            reference: st.code,
            productId: item.productId,
            sku: item.sku,
            productName: item.productName,
            type: 'Adjustment',
            quantity: variance,
            fromLocation: `${st.code} · Stocktake`,
            toLocation: `${wh?.code || 'WH'} / ${item.locationCode}`,
            warehouseId: st.warehouseId,
            user: activeUser.name,
            date: todayISO,
            notes: `Stocktake variance reconciliation (${item.expectedQty} → ${counted}).`,
          });
        }
      });

      const audit = createAuditEntry(
        `Reconciled & completed stocktake ${st.code}`,
        st.name,
        `Posted ${adjustedCount} inventory variance adjustment(s) at ${wh?.name || 'warehouse'}.`,
        'Stocktake',
        st.warehouseId
      );

      return {
        ...prev,
        products: nextProducts,
        movements: [...newMovements, ...prev.movements],
        stocktakes: prev.stocktakes.map((s) =>
          s.id === stocktakeId
            ? {
                ...s,
                status: 'Completed',
                items: s.items.map((i) => ({
                  ...i,
                  countedQty: i.countedQty ?? i.expectedQty,
                  status: 'Adjusted',
                })),
              }
            : s
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            user: activeUser.name,
            action: `reconciled stocktake (${adjustedCount} adjustments)`,
            reference: `${st.code} · ${st.name}`,
            time: `${todayAU} · Just now`,
            type: 'adjustment',
            warehouseId: st.warehouseId,
            category: 'Stocktake',
          },
          ...prev.activities,
        ],
        auditLogs: [audit, ...prev.auditLogs],
      };
    });

    addToast({
      type: 'success',
      title: 'Stocktake completed & reconciled',
      description: `${st.code} closed with ${adjustedCount} inventory variance adjustments posted.`,
    });
  };

  const createPurchaseOrder: StockFlowContextValue['createPurchaseOrder'] = (input) => {
    if (!canPerformAction('purchase_orders.create', input.warehouseId)) {
      notifyPermissionDenied('Your role cannot create purchase orders.');
      return;
    }

    const nextNum = 1053 + Math.max(0, state.purchaseOrders.length - 12);
    const poNumber = `PO-${nextNum}`;
    const items = input.items.map((line, idx) => {
      const prod = state.products.find((p) => p.id === line.productId);
      return {
        id: `poi-${Date.now()}-${idx}`,
        productId: line.productId,
        productName: prod?.name || 'Product',
        sku: prod?.sku || 'SKU',
        orderedQty: line.orderedQty,
        receivedQty: 0,
        unitPrice: line.unitPrice,
      };
    });

    const newPO: PurchaseOrder = {
      id: `po-${Date.now()}`,
      poNumber,
      supplierId: input.supplierId,
      warehouseId: input.warehouseId,
      dateCreated: todayISO,
      expectedDelivery: input.expectedDelivery,
      status: 'Ordered',
      notes: input.notes,
      items,
      timeline: [
        { label: 'Purchase Order Created', date: todayAU, user: activeUser.name },
        { label: 'Sent to Supplier', date: todayAU, user: activeUser.name },
      ],
    };

    const supplier = state.suppliers.find((s) => s.id === input.supplierId);
    const audit = createAuditEntry(
      `Created purchase order ${poNumber}`,
      `${poNumber} · ${supplier?.name || 'Supplier'}`,
      `${items.length} line item(s) scheduled for delivery ${formatDateAU(input.expectedDelivery)}.`,
      'Purchasing',
      input.warehouseId
    );

    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPO, ...prev.purchaseOrders],
      activities: [
        {
          id: `act-${Date.now()}`,
          user: activeUser.name,
          action: `created purchase order ${poNumber}`,
          reference: supplier?.name || 'Supplier',
          time: `${todayAU} · Just now`,
          type: 'po',
          warehouseId: input.warehouseId,
          category: 'Purchasing',
        },
        ...prev.activities,
      ],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: `Purchase order ${poNumber} created`,
      description: `${items.length} line item(s) ordered from ${supplier?.name || 'supplier'}.`,
    });
  };

  const updatePOStatus: StockFlowContextValue['updatePOStatus'] = (poId, status) => {
    const targetPo = state.purchaseOrders.find((p) => p.id === poId);
    if (!targetPo) return;

    const neededPerm: Permission =
      status === 'Cancelled'
        ? 'purchase_orders.cancel'
        : status === 'Ordered'
        ? 'purchase_orders.approve'
        : 'purchase_orders.edit';

    if (!canPerformAction(neededPerm, targetPo.warehouseId)) {
      notifyPermissionDenied(`Your role cannot change purchase order status to ${status}.`);
      return;
    }

    const audit = createAuditEntry(
      `Marked ${targetPo.poNumber} as ${status}`,
      targetPo.poNumber,
      `Purchase order status transitioned from ${targetPo.status} to ${status}.`,
      'Purchasing',
      targetPo.warehouseId
    );

    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((po) =>
        po.id === poId
          ? {
              ...po,
              status,
              timeline: [
                ...po.timeline,
                { label: `Status changed to ${status}`, date: todayAU, user: activeUser.name },
              ],
            }
          : po
      ),
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({ type: 'info', title: `Purchase order marked ${status}` });
  };

  const receivePOItems: StockFlowContextValue['receivePOItems'] = (
    poId,
    warehouseId,
    locationCode,
    receipts
  ) => {
    const po = state.purchaseOrders.find((p) => p.id === poId);
    if (!po) return;

    if (
      !canPerformAction('purchase_orders.receive', warehouseId) ||
      !canAccessWarehouse(po.warehouseId)
    ) {
      notifyPermissionDenied(
        'Your role cannot receive stock into the selected warehouse.'
      );
      return;
    }

    const totalUnits = receipts.reduce((s, r) => s + r.qtyReceivedNow, 0);
    if (totalUnits <= 0) {
      addToast({ type: 'error', title: 'Enter quantities to receive' });
      return;
    }

    const wh = state.warehouses.find((w) => w.id === warehouseId);
    const sup = state.suppliers.find((s) => s.id === po.supplierId);

    setState((prev) => {
      let nextProducts = [...prev.products];
      const newMovements: StockMovement[] = [];

      const updatedPOItems = po.items.map((item) => {
        const match = receipts.find((r) => r.itemId === item.id);
        const addQty = match ? Math.max(0, match.qtyReceivedNow) : 0;
        if (addQty > 0) {
          nextProducts = nextProducts.map((prod) => {
            if (prod.id !== item.productId) return prod;
            const existingIdx = prod.warehouseStock.findIndex((ws) => ws.warehouseId === warehouseId);
            const nextStock = [...prod.warehouseStock];
            if (existingIdx >= 0) {
              nextStock[existingIdx] = {
                ...nextStock[existingIdx],
                onHand: nextStock[existingIdx].onHand + addQty,
              };
            } else {
              nextStock.push({
                warehouseId,
                locationCode: locationCode || 'A01-01',
                onHand: addQty,
                reserved: 0,
              });
            }
            return { ...prod, warehouseStock: nextStock };
          });

          newMovements.push({
            id: `mov-po-${Date.now()}-${item.id}`,
            reference: `MOV-${Math.floor(2700 + Math.random() * 500)}`,
            productId: item.productId,
            sku: item.sku,
            productName: item.productName,
            type: 'Received',
            quantity: addQty,
            fromLocation: `${po.poNumber} · ${sup?.name || 'Supplier'}`,
            toLocation: `${wh?.code || 'WH'} / ${locationCode || 'A01-01'}`,
            warehouseId,
            user: activeUser.name,
            date: todayISO,
            notes: `Stock receipt against ${po.poNumber}.`,
          });
        }
        return {
          ...item,
          receivedQty: Math.min(item.orderedQty, item.receivedQty + addQty),
        };
      });

      const allComplete = updatedPOItems.every((i) => i.receivedQty >= i.orderedQty);
      const anyReceived = updatedPOItems.some((i) => i.receivedQty > 0);
      const nextStatus: POStatus = allComplete
        ? 'Received'
        : anyReceived
        ? 'Partially Received'
        : po.status;

      const audit = createAuditEntry(
        `Received ${totalUnits} units on ${po.poNumber}`,
        `${po.poNumber} · ${wh?.name || 'Warehouse'}`,
        `Put away into bin ${locationCode || 'A01-01'} (${nextStatus}).`,
        'Purchasing',
        warehouseId
      );

      return {
        ...prev,
        products: nextProducts,
        movements: [...newMovements, ...prev.movements],
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                items: updatedPOItems,
                status: nextStatus,
                timeline: [
                  ...p.timeline,
                  {
                    label: `${allComplete ? 'Full' : 'Partial'} Stock Receipt (${totalUnits} units → ${wh?.code || 'WH'})`,
                    date: todayAU,
                    user: activeUser.name,
                  },
                ],
              }
            : p
        ),
        activities: [
          {
            id: `act-${Date.now()}`,
            user: activeUser.name,
            action: `received ${totalUnits} units on ${po.poNumber}`,
            reference: wh?.name || 'Warehouse',
            time: `${todayAU} · Just now`,
            type: 'received',
            warehouseId,
            category: 'Purchasing',
          },
          ...prev.activities,
        ],
        auditLogs: [audit, ...prev.auditLogs],
      };
    });

    addToast({
      type: 'success',
      title: `Stock received against ${po.poNumber}`,
      description: `${totalUnits} units added to ${wh?.name || 'warehouse'} inventory.`,
    });
  };

  const addSupplier: StockFlowContextValue['addSupplier'] = (input) => {
    if (!hasPermission('suppliers.create')) {
      notifyPermissionDenied('Your role cannot register new suppliers.');
      return;
    }

    const newSup: Supplier = {
      ...input,
      id: `sup-${Date.now()}`,
      status: 'Active',
      totalPurchasesYtd: 0,
    };
    const audit = createAuditEntry(
      'Added supplier',
      `${input.name} (${input.code})`,
      `${input.city}, ${input.state} · Terms: ${input.paymentTerms}`,
      'Purchasing'
    );

    setState((prev) => ({
      ...prev,
      suppliers: [newSup, ...prev.suppliers],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({
      type: 'success',
      title: 'Supplier added',
      description: `${input.name} (${input.code}) saved to directory.`,
    });
  };

  const updateSupplier: StockFlowContextValue['updateSupplier'] = (id, patch) => {
    if (!hasPermission('suppliers.edit')) {
      notifyPermissionDenied('Your role cannot modify supplier terms or status.');
      return;
    }

    const existing = state.suppliers.find((s) => s.id === id);
    const audit = createAuditEntry(
      'Updated supplier status/terms',
      existing?.name || id,
      patch.status ? `Status updated to ${patch.status}.` : 'Updated vendor settings.',
      'Purchasing'
    );

    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({ type: 'success', title: 'Supplier updated' });
  };

  const createBOM: StockFlowContextValue['createBOM'] = (input) => {
    if (!hasPermission('manufacturing.bom.manage')) {
      notifyPermissionDenied('Your role cannot create or edit Bills of Materials.');
      return;
    }

    const newBom: BillOfMaterials = {
      id: `bom-${Date.now()}`,
      code: `BOM-${Math.floor(100 + Math.random() * 899)}`,
      name: input.name,
      finishedProductId: input.finishedProductId,
      notes: input.notes,
      components: input.components,
    };
    const audit = createAuditEntry(
      `Created ${newBom.code}`,
      input.name,
      `Defined ${input.components.length} BOM component line(s).`,
      'Manufacturing'
    );

    setState((prev) => ({
      ...prev,
      boms: [newBom, ...prev.boms],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({
      type: 'success',
      title: 'Bill of Materials created',
      description: `${newBom.name} (${newBom.components.length} components) saved.`,
    });
  };

  const createProductionOrder: StockFlowContextValue['createProductionOrder'] = (input) => {
    if (!canPerformAction('manufacturing.order.create', input.warehouseId)) {
      notifyPermissionDenied('Your role cannot schedule production orders.');
      return;
    }

    const bom = state.boms.find((b) => b.id === input.bomId);
    if (!bom) return;

    const allAvailable = bom.components.every((comp) => {
      const prod = state.products.find((p) => p.id === comp.productId);
      if (!prod) return false;
      return getProductTotals(prod).available >= comp.quantity * input.quantity;
    });

    const newOrder: ProductionOrder = {
      id: `mo-${Date.now()}`,
      orderNumber: `MO-0${417 + state.productionOrders.length}`,
      bomId: bom.id,
      finishedProductId: bom.finishedProductId,
      quantity: input.quantity,
      plannedStart: input.plannedStart,
      plannedCompletion: input.plannedCompletion,
      warehouseId: input.warehouseId,
      status: allAvailable ? 'Ready' : 'Planned',
      materialsReserved: false,
      consumedRecorded: false,
      scrapQty: 0,
      notes: input.notes,
      timeline: [{ label: 'Production Order Created', date: todayAU, user: activeUser.name }],
    };

    const audit = createAuditEntry(
      `Created production order ${newOrder.orderNumber}`,
      `${newOrder.orderNumber} (${bom.code})`,
      `Scheduled batch of ${input.quantity} unit(s) (${newOrder.status}).`,
      'Manufacturing',
      input.warehouseId
    );

    setState((prev) => ({
      ...prev,
      productionOrders: [newOrder, ...prev.productionOrders],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: allAvailable ? 'success' : 'warning',
      title: `Production order ${newOrder.orderNumber} created`,
      description: allAvailable
        ? 'All BOM components are available.'
        : 'Created as Planned — component shortage detected.',
    });
  };

  const advanceProductionOrder: StockFlowContextValue['advanceProductionOrder'] = (
    orderId,
    action,
    scrapQty = 0
  ) => {
    const order = state.productionOrders.find((o) => o.id === orderId);
    if (!order) return;

    const requiredPerm: Permission =
      action === 'complete' ? 'manufacturing.order.complete' : 'manufacturing.order.edit';

    if (!canPerformAction(requiredPerm, order.warehouseId)) {
      notifyPermissionDenied(`Your role cannot perform "${action}" on production orders.`);
      return;
    }

    const bom = state.boms.find((b) => b.id === order.bomId);
    if (!bom) return;
    const wh = state.warehouses.find((w) => w.id === order.warehouseId);

    if (action === 'reserve') {
      const missing = bom.components.find((comp) => {
        const prod = state.products.find((p) => p.id === comp.productId);
        return !prod || getProductTotals(prod).available < comp.quantity * order.quantity;
      });
      if (missing) {
        const mp = state.products.find((p) => p.id === missing.productId);
        addToast({
          type: 'error',
          title: 'Cannot reserve materials',
          description: `Insufficient available stock for ${mp?.name || 'component'}.`,
        });
        return;
      }

      const audit = createAuditEntry(
        `Reserved BOM components for ${order.orderNumber}`,
        order.orderNumber,
        `Locked materials for ${order.quantity} batch unit(s).`,
        'Manufacturing',
        order.warehouseId
      );

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          const comp = bom.components.find((c) => c.productId === p.id);
          if (!comp) return p;
          const reserveNeed = comp.quantity * order.quantity;
          const nextStock = [...p.warehouseStock];
          const targetIdx = nextStock.findIndex((ws) => ws.warehouseId === order.warehouseId);
          const idx = targetIdx >= 0 ? targetIdx : 0;
          if (nextStock[idx]) {
            nextStock[idx] = { ...nextStock[idx], reserved: nextStock[idx].reserved + reserveNeed };
          }
          return { ...p, warehouseStock: nextStock };
        }),
        productionOrders: prev.productionOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                materialsReserved: true,
                status: o.status === 'Draft' || o.status === 'Planned' ? 'Ready' : o.status,
                timeline: [
                  ...o.timeline,
                  { label: 'Components Reserved', date: todayAU, user: activeUser.name },
                ],
              }
            : o
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));
      addToast({ type: 'success', title: 'Components reserved for production' });
      return;
    }

    if (action === 'start') {
      const audit = createAuditEntry(
        `Started assembly ${order.orderNumber}`,
        order.orderNumber,
        `Transitioned production order to In Progress at ${wh?.name || 'site'}.`,
        'Manufacturing',
        order.warehouseId
      );

      setState((prev) => ({
        ...prev,
        productionOrders: prev.productionOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'In Progress',
                timeline: [
                  ...o.timeline,
                  { label: 'Production Started', date: todayAU, user: activeUser.name },
                ],
              }
            : o
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));
      addToast({ type: 'info', title: `${order.orderNumber} is now In Progress` });
      return;
    }

    if (action === 'scrap') {
      const audit = createAuditEntry(
        `Logged scrap (${scrapQty} units) on ${order.orderNumber}`,
        order.orderNumber,
        `Recorded waste/scrap quantity during manufacturing run.`,
        'Manufacturing',
        order.warehouseId
      );

      setState((prev) => ({
        ...prev,
        productionOrders: prev.productionOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                scrapQty: o.scrapQty + scrapQty,
                timeline: [
                  ...o.timeline,
                  {
                    label: `Recorded Scrap / Waste (${scrapQty} units)`,
                    date: todayAU,
                    user: activeUser.name,
                  },
                ],
              }
            : o
        ),
        auditLogs: [audit, ...prev.auditLogs],
      }));
      addToast({ type: 'warning', title: `Recorded ${scrapQty} scrap unit(s)` });
      return;
    }

    if (action === 'consume' || action === 'complete') {
      if (!order.consumedRecorded) {
        const insufficient = bom.components.find((comp) => {
          const prod = state.products.find((p) => p.id === comp.productId);
          return !prod || getProductTotals(prod).onHand < comp.quantity * order.quantity;
        });
        if (insufficient && !state.settings.allowNegativeStock) {
          const mp = state.products.find((p) => p.id === insufficient.productId);
          addToast({
            type: 'error',
            title: 'Insufficient component stock',
            description: `Not enough ${mp?.name || 'component'} on hand to consume for ${order.orderNumber}.`,
          });
          return;
        }
      }

      const finishedProd = state.products.find((p) => p.id === order.finishedProductId);

      setState((prev) => {
        const newMovements: StockMovement[] = [];
        let nextProducts = prev.products.map((p) => {
          if (!order.consumedRecorded) {
            const comp = bom.components.find((c) => c.productId === p.id);
            if (comp) {
              const need = comp.quantity * order.quantity;
              let remaining = need;
              const nextStock = p.warehouseStock.map((ws) => {
                const take = Math.min(ws.onHand, remaining);
                remaining -= take;
                const unreserve = order.materialsReserved ? Math.min(ws.reserved, need) : 0;
                return {
                  ...ws,
                  onHand: ws.onHand - take,
                  reserved: Math.max(0, ws.reserved - unreserve),
                };
              });
              newMovements.push({
                id: `mov-con-${Date.now()}-${p.id}`,
                reference: order.orderNumber,
                productId: p.id,
                sku: p.sku,
                productName: p.name,
                type: 'Production consumption',
                quantity: -need,
                fromLocation: `${wh?.code || 'WH'} / Production Store`,
                toLocation: `${order.orderNumber} · Assembly`,
                warehouseId: order.warehouseId,
                user: activeUser.name,
                date: todayISO,
                notes: `Consumed for ${order.orderNumber}.`,
              });
              return { ...p, warehouseStock: nextStock };
            }
          }
          return p;
        });

        if (action === 'complete') {
          const goodQty = Math.max(1, order.quantity - order.scrapQty);
          nextProducts = nextProducts.map((p) => {
            if (p.id !== order.finishedProductId) return p;
            const nextStock = [...p.warehouseStock];
            const idx = nextStock.findIndex((ws) => ws.warehouseId === order.warehouseId);
            if (idx >= 0) {
              nextStock[idx] = { ...nextStock[idx], onHand: nextStock[idx].onHand + goodQty };
            } else {
              nextStock.push({
                warehouseId: order.warehouseId,
                locationCode: 'A01-01',
                onHand: goodQty,
                reserved: 0,
              });
            }
            return { ...p, warehouseStock: nextStock };
          });

          if (finishedProd) {
            newMovements.unshift({
              id: `mov-fg-${Date.now()}`,
              reference: order.orderNumber,
              productId: finishedProd.id,
              sku: finishedProd.sku,
              productName: finishedProd.name,
              type: 'Finished goods receipt',
              quantity: goodQty,
              fromLocation: `${order.orderNumber} · Assembly`,
              toLocation: `${wh?.code || 'WH'} / A01-01`,
              warehouseId: order.warehouseId,
              user: activeUser.name,
              date: todayISO,
              notes: `Finished goods received from ${order.orderNumber}.`,
            });
          }
        }

        const nextStatus: ProductionStatus = action === 'complete' ? 'Completed' : 'In Progress';
        const audit = createAuditEntry(
          action === 'complete'
            ? `Completed production ${order.orderNumber}`
            : `Consumed BOM materials on ${order.orderNumber}`,
          finishedProd?.name || order.orderNumber,
          action === 'complete'
            ? `Received ${Math.max(1, order.quantity - order.scrapQty)} finished units into ${wh?.name || 'warehouse'}.`
            : `Deducted component stock for batch of ${order.quantity}.`,
          'Manufacturing',
          order.warehouseId
        );

        return {
          ...prev,
          products: nextProducts,
          movements: [...newMovements, ...prev.movements],
          productionOrders: prev.productionOrders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  consumedRecorded: true,
                  status: nextStatus,
                  timeline: [
                    ...o.timeline,
                    {
                      label:
                        action === 'complete'
                          ? `Completed & Received ${Math.max(1, order.quantity - order.scrapQty)} Finished Units`
                          : 'Material Consumption Recorded',
                      date: todayAU,
                      user: activeUser.name,
                    },
                  ],
                }
              : o
          ),
          activities: [
            {
              id: `act-${Date.now()}`,
              user: activeUser.name,
              action:
                action === 'complete'
                  ? `completed production ${order.orderNumber}`
                  : `consumed materials for ${order.orderNumber}`,
              reference: finishedProd?.name || order.orderNumber,
              time: `${todayAU} · Just now`,
              type: 'production',
              warehouseId: order.warehouseId,
              category: 'Manufacturing',
            },
            ...prev.activities,
          ],
          auditLogs: [audit, ...prev.auditLogs],
        };
      });

      addToast({
        type: 'success',
        title: action === 'complete' ? `${order.orderNumber} completed` : 'Materials consumed',
        description:
          action === 'complete'
            ? `Components deducted and ${Math.max(1, order.quantity - order.scrapQty)} finished units added to ${wh?.name || 'warehouse'}.`
            : 'BOM component quantities deducted from inventory.',
      });
    }
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const addUser: StockFlowContextValue['addUser'] = (input) => {
    if (!hasPermission('users.manage')) {
      notifyPermissionDenied('Only Owner / Admin users can invite team members.');
      return;
    }

    const roleObj = allRoles.find((r) => r.id === input.roleId) || SEEDED_ROLES[2];
    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      name: input.name,
      initials: getInitials(input.name),
      email: input.email,
      roleId: roleObj.id,
      role: roleObj.name,
      assignedWarehouseIds: input.assignedWarehouseIds,
      warehouseAccess: formatWarehouseAccessLabel(input.assignedWarehouseIds, state.warehouses),
      status: 'Invited',
      lastActive: `Invited ${formatDateAU(todayISO)}`,
      isSeededDemo: false,
    };

    const audit = createAuditEntry(
      'Invited team member',
      `${newUser.name} (${roleObj.name})`,
      `Assigned scope: ${newUser.warehouseAccess}`,
      'Access & Admin'
    );

    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({
      type: 'success',
      title: 'Team member invited',
      description: `${newUser.name} (${roleObj.name}) added to workspace.`,
    });
  };

  const updateUser: StockFlowContextValue['updateUser'] = (userId, patch) => {
    if (!hasPermission('users.manage')) {
      notifyPermissionDenied('Only Owner / Admin users can edit user roles or warehouse access.');
      return;
    }

    const existing = state.users.find((u) => u.id === userId);
    if (!existing) return;

    const nextRole = patch.roleId
      ? allRoles.find((r) => r.id === patch.roleId)
      : allRoles.find((r) => r.id === existing.roleId);

    if (userId === activeUser.id) {
      if (patch.status === 'Inactive') {
        notifyPermissionDenied('You cannot deactivate your own active Owner / Admin session.');
        return;
      }
      if (nextRole && !nextRole.permissions.includes('users.manage')) {
        notifyPermissionDenied(
          'You cannot remove administrative user-management permissions from your own active session.'
        );
        return;
      }
    }

    const nextWhIds =
      patch.assignedWarehouseIds !== undefined
        ? patch.assignedWarehouseIds
        : existing.assignedWarehouseIds;

    const nextName = patch.name ?? existing.name;

    const audit = createAuditEntry(
      'Updated user role / scope',
      nextName,
      `Role: ${nextRole?.name || existing.role} · Warehouses: ${formatWarehouseAccessLabel(nextWhIds, state.warehouses)}`,
      'Access & Admin'
    );

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              name: nextName,
              initials: getInitials(nextName),
              email: patch.email ?? u.email,
              roleId: nextRole?.id ?? u.roleId,
              role: nextRole?.name ?? u.role,
              assignedWarehouseIds: nextWhIds,
              warehouseAccess: formatWarehouseAccessLabel(nextWhIds, prev.warehouses),
              status: patch.status ?? u.status,
            }
          : u
      ),
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: 'User profile updated',
      description: `${nextName} permissions and warehouse scope saved.`,
    });
  };

  const createCustomRole: StockFlowContextValue['createCustomRole'] = (input) => {
    if (!hasPermission('roles.manage')) {
      notifyPermissionDenied('Only Owner / Admin users can create custom roles.');
      return;
    }

    const newRole: RoleDefinition = {
      id: `role-custom-${Date.now()}`,
      name: input.name,
      shortLabel: input.name,
      description: input.description,
      capabilities: [`${input.permissions.length} custom granular permissions`],
      accentTone: 'sky',
      isSystem: false,
      permissions: input.permissions,
    };

    const audit = createAuditEntry(
      'Created custom role',
      input.name,
      `Configured ${input.permissions.length} permissions.`,
      'Access & Admin'
    );

    setState((prev) => ({
      ...prev,
      customRoles: [...prev.customRoles, newRole],
      auditLogs: [audit, ...prev.auditLogs],
    }));

    addToast({
      type: 'success',
      title: 'Custom role created',
      description: `${input.name} is now available for user assignment.`,
    });
  };

  const updateSettings: StockFlowContextValue['updateSettings'] = (patch) => {
    if (!hasPermission('settings.manage')) {
      notifyPermissionDenied('Only Owner / Admin users can modify organisation settings.');
      return;
    }

    const audit = createAuditEntry(
      'Updated organisation settings',
      state.settings.organisationName,
      `Updated ${Object.keys(patch).join(', ')}.`,
      'Access & Admin'
    );

    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      auditLogs: [audit, ...prev.auditLogs],
    }));
    addToast({ type: 'success', title: 'Settings saved' });
  };

  const resetDemoData = () => {
    if (!hasPermission('settings.manage')) {
      notifyPermissionDenied('Only Owner / Admin users can reset the workspace demo dataset.');
      return;
    }
    const currentId = state.activeDemoUserId;
    const seed = { ...getSeedState(), activeDemoUserId: currentId };
    setState(seed);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    addToast({
      type: 'info',
      title: 'Demo data restored',
      description:
        'All inventory, orders, movements, and RBAC users reset to initial Southern Cross Manufacturing seed.',
    });
  };

  return (
    <StockFlowContext.Provider
      value={{
        ...state,
        appView,
        enterDemo,
        openRoleSelection,
        selectDemoUser,
        exitToLanding,
        route,
        setRoute,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileNavOpen,
        setMobileNavOpen,
        allRoles,
        activeUser,
        activeRole,
        accessibleWarehouses,
        accessibleWarehouseIds,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        canAccessWarehouse,
        canAccessModule,
        canPerformAction,
        notifyPermissionDenied,
        selectedProductId,
        setSelectedProductId,
        selectedWarehouseId,
        setSelectedWarehouseId,
        selectedPOId,
        setSelectedPOId,
        selectedStocktakeId,
        setSelectedStocktakeId,
        selectedSupplierId,
        setSelectedSupplierId,
        selectedProductionId,
        setSelectedProductionId,
        activeModal,
        modalPrefill,
        openModal,
        closeModal,
        toasts,
        addToast,
        dismissToast,
        addProduct,
        updateProduct,
        recordMovement,
        addWarehouse,
        updateWarehouse,
        createStocktake,
        updateStocktakeCount,
        submitStocktakeForReview,
        completeStocktake,
        createPurchaseOrder,
        updatePOStatus,
        receivePOItems,
        addSupplier,
        updateSupplier,
        createBOM,
        createProductionOrder,
        advanceProductionOrder,
        markNotificationRead,
        markAllNotificationsRead,
        addUser,
        updateUser,
        createCustomRole,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </StockFlowContext.Provider>
  );
}

export function useStockFlow() {
  const ctx = useContext(StockFlowContext);
  if (!ctx) throw new Error('useStockFlow must be used inside StockFlowProvider');
  return ctx;
}
