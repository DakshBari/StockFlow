import {
  ActivityItem,
  AppNotification,
  AuditLogEntry,
  NavRoute,
  Permission,
  Product,
  PurchaseOrder,
  RoleDefinition,
  UserAccount,
  Warehouse,
} from '../types/inventory';

export const ALL_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'products.view',
  'products.create',
  'products.edit',
  'products.delete',
  'inventory.view',
  'inventory.receive',
  'inventory.issue',
  'inventory.transfer',
  'inventory.adjust',
  'warehouses.view',
  'warehouses.manage',
  'stocktake.view',
  'stocktake.create',
  'stocktake.perform',
  'stocktake.reconcile',
  'purchase_orders.view',
  'purchase_orders.create',
  'purchase_orders.edit',
  'purchase_orders.approve',
  'purchase_orders.receive',
  'purchase_orders.cancel',
  'suppliers.view',
  'suppliers.create',
  'suppliers.edit',
  'suppliers.delete',
  'manufacturing.view',
  'manufacturing.bom.manage',
  'manufacturing.order.create',
  'manufacturing.order.edit',
  'manufacturing.order.complete',
  'reports.view',
  'reports.inventory_valuation.view',
  'users.view',
  'users.manage',
  'roles.view',
  'roles.manage',
  'settings.view',
  'settings.manage',
  'audit_log.view',
];

export const PERMISSION_GROUPS: {
  group: string;
  items: { permission: Permission; label: string }[];
}[] = [
  {
    group: 'Overview & Products',
    items: [
      { permission: 'dashboard.view', label: 'View Operational Dashboard' },
      { permission: 'products.view', label: 'View Products & SKUs' },
      { permission: 'products.create', label: 'Create New Products' },
      { permission: 'products.edit', label: 'Edit Product Pricing & Reorder Rules' },
      { permission: 'products.delete', label: 'Archive / Delete Products' },
    ],
  },
  {
    group: 'Inventory & Warehouses',
    items: [
      { permission: 'inventory.view', label: 'View Stock Movement Ledger' },
      { permission: 'inventory.receive', label: 'Record Inbound Stock Receipts' },
      { permission: 'inventory.issue', label: 'Record Outbound Picks / Issues' },
      { permission: 'inventory.transfer', label: 'Transfer Stock Between Locations' },
      { permission: 'inventory.adjust', label: 'Post Manual Stock Adjustments' },
      { permission: 'warehouses.view', label: 'View Warehouses, Racks & Bins' },
      { permission: 'warehouses.manage', label: 'Create & Configure Warehouses' },
    ],
  },
  {
    group: 'Stocktakes',
    items: [
      { permission: 'stocktake.view', label: 'View Stocktake Sessions' },
      { permission: 'stocktake.create', label: 'Start New Stocktake Sessions' },
      { permission: 'stocktake.perform', label: 'Enter & Submit Physical Counts' },
      { permission: 'stocktake.reconcile', label: 'Approve & Reconcile Variances' },
    ],
  },
  {
    group: 'Purchasing & Suppliers',
    items: [
      { permission: 'purchase_orders.view', label: 'View Purchase Orders' },
      { permission: 'purchase_orders.create', label: 'Create Purchase Orders' },
      { permission: 'purchase_orders.edit', label: 'Edit Purchase Order Details' },
      { permission: 'purchase_orders.approve', label: 'Approve & Send Purchase Orders' },
      { permission: 'purchase_orders.receive', label: 'Receive Deliveries Against POs' },
      { permission: 'purchase_orders.cancel', label: 'Cancel Purchase Orders' },
      { permission: 'suppliers.view', label: 'View Supplier Directory' },
      { permission: 'suppliers.create', label: 'Create Suppliers' },
      { permission: 'suppliers.edit', label: 'Edit Supplier Terms & Status' },
      { permission: 'suppliers.delete', label: 'Delete Suppliers' },
    ],
  },
  {
    group: 'Manufacturing & BOMs',
    items: [
      { permission: 'manufacturing.view', label: 'View Production Orders & BOMs' },
      { permission: 'manufacturing.bom.manage', label: 'Create & Edit Bills of Materials' },
      { permission: 'manufacturing.order.create', label: 'Create Production Orders' },
      { permission: 'manufacturing.order.edit', label: 'Reserve, Start, Consume & Log Scrap' },
      { permission: 'manufacturing.order.complete', label: 'Complete Runs & Receive Finished Goods' },
    ],
  },
  {
    group: 'Reports & Administration',
    items: [
      { permission: 'reports.view', label: 'View Operational Reports & CSV Exports' },
      { permission: 'reports.inventory_valuation.view', label: 'View Financial Stock Valuation (AUD)' },
      { permission: 'users.view', label: 'View User Directory' },
      { permission: 'users.manage', label: 'Invite, Edit & Assign Users' },
      { permission: 'roles.view', label: 'View Roles & Permission Matrix' },
      { permission: 'roles.manage', label: 'Create & Manage Custom Roles' },
      { permission: 'settings.view', label: 'Access Organisation Settings' },
      { permission: 'settings.manage', label: 'Modify System & Security Settings' },
      { permission: 'audit_log.view', label: 'View Activity & Audit History' },
    ],
  },
];

export const SEEDED_ROLES: RoleDefinition[] = [
  {
    id: 'role-owner',
    name: 'Owner / Admin',
    shortLabel: 'Owner / Admin',
    description: 'Full operational and administrative authority across every StockFlow module and warehouse.',
    capabilities: [
      'Unrestricted inventory, purchasing & manufacturing',
      'All warehouses (Melbourne, Sydney, Brisbane)',
      'Stocktake variance approval & adjustments',
      'User management, roles & system settings',
    ],
    accentTone: 'emerald',
    isSystem: true,
    permissions: ALL_PERMISSIONS,
  },
  {
    id: 'role-inventory-mgr',
    name: 'Inventory Manager',
    shortLabel: 'Inventory Manager',
    description: 'Controls stock accuracy, purchasing, suppliers, stocktakes, and valuation across all warehouses.',
    capabilities: [
      'Create & edit products, SKUs and reorder rules',
      'Create, approve & receive purchase orders',
      'Start stocktakes & reconcile stock variances',
      'Full warehouse, supplier & valuation reports',
    ],
    accentTone: 'sky',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'products.view',
      'products.create',
      'products.edit',
      'products.delete',
      'inventory.view',
      'inventory.receive',
      'inventory.issue',
      'inventory.transfer',
      'inventory.adjust',
      'warehouses.view',
      'warehouses.manage',
      'stocktake.view',
      'stocktake.create',
      'stocktake.perform',
      'stocktake.reconcile',
      'purchase_orders.view',
      'purchase_orders.create',
      'purchase_orders.edit',
      'purchase_orders.approve',
      'purchase_orders.receive',
      'purchase_orders.cancel',
      'suppliers.view',
      'suppliers.create',
      'suppliers.edit',
      'manufacturing.view',
      'reports.view',
      'reports.inventory_valuation.view',
    ],
  },
  {
    id: 'role-warehouse-op',
    name: 'Warehouse Operator',
    shortLabel: 'Warehouse Operator',
    description: 'Floor operator assigned exclusively to Melbourne Warehouse for receiving, picking, and cycle counts.',
    capabilities: [
      'Assigned to Melbourne Warehouse (MEL-01) only',
      'Receive approved POs & log Melbourne bin movements',
      'Perform & submit Melbourne stocktake counts',
      'Restricted from adjustments, suppliers, manufacturing & reports',
    ],
    accentTone: 'amber',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'products.view',
      'inventory.view',
      'inventory.receive',
      'inventory.issue',
      'inventory.transfer',
      'warehouses.view',
      'stocktake.view',
      'stocktake.perform',
      'purchase_orders.view',
      'purchase_orders.receive',
    ],
  },
  {
    id: 'role-production-mgr',
    name: 'Production Manager',
    shortLabel: 'Production Manager',
    description: 'Manages Bills of Materials, production scheduling, material reservations, and assembly runs.',
    capabilities: [
      'Create & maintain Bills of Materials (BOMs)',
      'Create production orders & reserve components',
      'Record material consumption, scrap & completion',
      'Read-only visibility across stock, POs, suppliers & reports',
    ],
    accentTone: 'indigo',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'products.view',
      'inventory.view',
      'warehouses.view',
      'stocktake.view',
      'purchase_orders.view',
      'suppliers.view',
      'manufacturing.view',
      'manufacturing.bom.manage',
      'manufacturing.order.create',
      'manufacturing.order.edit',
      'manufacturing.order.complete',
      'reports.view',
    ],
  },
  {
    id: 'role-viewer',
    name: 'Viewer / Analyst',
    shortLabel: 'Viewer / Analyst',
    description: 'Read-only visibility across inventory levels, stock movements, purchasing, production, and reports.',
    capabilities: [
      'View inventory, warehouses & movement history',
      'Inspect purchase orders, suppliers & BOM runs',
      'View analytics & export operational reports',
      'Read-only mode — all edits & actions disabled',
    ],
    accentTone: 'slate',
    isSystem: true,
    permissions: [
      'dashboard.view',
      'products.view',
      'inventory.view',
      'warehouses.view',
      'stocktake.view',
      'purchase_orders.view',
      'suppliers.view',
      'manufacturing.view',
      'reports.view',
      'reports.inventory_valuation.view',
    ],
  },
];

export const SEEDED_DEMO_USERS: UserAccount[] = [
  {
    id: 'demo-alex',
    name: 'Alex Morgan',
    initials: 'AM',
    email: 'alex.morgan@southerncrossmfg.com.au',
    roleId: 'role-owner',
    role: 'Owner / Admin',
    assignedWarehouseIds: 'all',
    warehouseAccess: 'All Warehouses',
    status: 'Active',
    lastActive: 'Online now',
    isSeededDemo: true,
  },
  {
    id: 'demo-sarah',
    name: 'Sarah Chen',
    initials: 'SC',
    email: 'sarah.chen@southerncrossmfg.com.au',
    roleId: 'role-inventory-mgr',
    role: 'Inventory Manager',
    assignedWarehouseIds: 'all',
    warehouseAccess: 'All Warehouses',
    status: 'Active',
    lastActive: '30/11/2026',
    isSeededDemo: true,
  },
  {
    id: 'demo-james',
    name: 'James Wilson',
    initials: 'JW',
    email: 'james.wilson@southerncrossmfg.com.au',
    roleId: 'role-warehouse-op',
    role: 'Warehouse Operator',
    assignedWarehouseIds: ['wh-mel'],
    warehouseAccess: 'Melbourne Warehouse',
    status: 'Active',
    lastActive: '30/11/2026',
    isSeededDemo: true,
  },
  {
    id: 'demo-daniel',
    name: 'Daniel Brooks',
    initials: 'DB',
    email: 'daniel.brooks@southerncrossmfg.com.au',
    roleId: 'role-production-mgr',
    role: 'Production Manager',
    assignedWarehouseIds: 'all',
    warehouseAccess: 'All Warehouses',
    status: 'Active',
    lastActive: '29/11/2026',
    isSeededDemo: true,
  },
  {
    id: 'demo-emily',
    name: 'Emily Taylor',
    initials: 'ET',
    email: 'emily.taylor@southerncrossmfg.com.au',
    roleId: 'role-viewer',
    role: 'Viewer / Analyst',
    assignedWarehouseIds: 'all',
    warehouseAccess: 'All Warehouses (Read-Only)',
    status: 'Active',
    lastActive: '28/11/2026',
    isSeededDemo: true,
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-seed-01',
    actor: 'Alex Morgan',
    actorRole: 'Owner / Admin',
    action: 'Approved negative-stock guardrail policy',
    entity: 'Organisation Settings',
    details: 'Confirmed strict non-negative inventory enforcement across all warehouses.',
    timestamp: '30/11/2026 · 09:15',
    category: 'Access & Admin',
    isSeededDemo: true,
  },
  {
    id: 'aud-seed-02',
    actor: 'Sarah Chen',
    actorRole: 'Inventory Manager',
    action: 'Issued purchase order PO-1052',
    entity: 'PO-1052 · Brisbane Hydraulics & Seals',
    details: 'Ordered replenishment Viton 50mm O-Ring seals for Melbourne Warehouse.',
    timestamp: '29/11/2026 · 16:40',
    category: 'Purchasing',
    warehouseId: 'wh-mel',
    isSeededDemo: true,
  },
  {
    id: 'aud-seed-03',
    actor: 'James Wilson',
    actorRole: 'Warehouse Operator',
    action: 'Received 20 units against PO-1046',
    entity: 'Motor Assembly 1.5kW (SF-MT-150)',
    details: 'Checked inbound freight into Melbourne Warehouse bin A01-02.',
    timestamp: '29/11/2026 · 14:22',
    category: 'Inventory',
    warehouseId: 'wh-mel',
    isSeededDemo: true,
  },
  {
    id: 'aud-seed-04',
    actor: 'Daniel Brooks',
    actorRole: 'Production Manager',
    action: 'Started manufacturing run MO-0415',
    entity: 'MO-0415 · Industrial Workbench 1800mm',
    details: 'Reserved BOM components and released batch of 10 units to Melbourne assembly.',
    timestamp: '29/11/2026 · 11:05',
    category: 'Manufacturing',
    warehouseId: 'wh-mel',
    isSeededDemo: true,
  },
  {
    id: 'aud-seed-05',
    actor: 'Sarah Chen',
    actorRole: 'Inventory Manager',
    action: 'Started stocktake ST-2026-05',
    entity: 'ST-2026-05 · Sydney Finished Goods Audit',
    details: 'Assigned cycle count covering Sydney Distribution Hub Zone B.',
    timestamp: '28/11/2026 · 15:50',
    category: 'Stocktake',
    warehouseId: 'wh-syd',
    isSeededDemo: true,
  },
];

export const ROUTE_REQUIRED_PERMISSION: Record<NavRoute, Permission> = {
  dashboard: 'dashboard.view',
  products: 'products.view',
  warehouses: 'warehouses.view',
  movements: 'inventory.view',
  stocktakes: 'stocktake.view',
  'purchase-orders': 'purchase_orders.view',
  suppliers: 'suppliers.view',
  manufacturing: 'manufacturing.view',
  reports: 'reports.view',
  settings: 'settings.view',
};

export function getRoleForUser(user: UserAccount, roles: RoleDefinition[]): RoleDefinition {
  return (
    roles.find((r) => r.id === user.roleId) ||
    roles.find((r) => r.name.toLowerCase() === user.role.toLowerCase()) ||
    SEEDED_ROLES[0]
  );
}

export function hasPermission(
  user: UserAccount,
  roles: RoleDefinition[],
  permission: Permission
): boolean {
  if (user.status === 'Inactive') return false;
  const role = getRoleForUser(user, roles);
  return role.permissions.includes(permission);
}

export function hasAnyPermission(
  user: UserAccount,
  roles: RoleDefinition[],
  permissions: Permission[]
): boolean {
  return permissions.some((p) => hasPermission(user, roles, p));
}

export function hasAllPermissions(
  user: UserAccount,
  roles: RoleDefinition[],
  permissions: Permission[]
): boolean {
  return permissions.every((p) => hasPermission(user, roles, p));
}

export function canAccessWarehouse(user: UserAccount, warehouseId: string): boolean {
  if (user.assignedWarehouseIds === 'all') return true;
  return user.assignedWarehouseIds.includes(warehouseId);
}

export function getAccessibleWarehouses(
  user: UserAccount,
  warehouses: Warehouse[]
): Warehouse[] {
  if (user.assignedWarehouseIds === 'all') return warehouses;
  return warehouses.filter((w) => user.assignedWarehouseIds.includes(w.id));
}

export function canAccessModule(
  user: UserAccount,
  roles: RoleDefinition[],
  module: NavRoute
): boolean {
  if (module === 'settings') {
    return hasAnyPermission(user, roles, [
      'settings.view',
      'users.view',
      'roles.view',
      'audit_log.view',
    ]);
  }
  return hasPermission(user, roles, ROUTE_REQUIRED_PERMISSION[module]);
}

export function canPerformAction(
  user: UserAccount,
  roles: RoleDefinition[],
  permission: Permission,
  warehouseId?: string
): boolean {
  if (!hasPermission(user, roles, permission)) return false;
  if (warehouseId && !canAccessWarehouse(user, warehouseId)) return false;
  return true;
}

export function formatWarehouseAccessLabel(
  assignedWarehouseIds: string[] | 'all',
  warehouses: Warehouse[]
): string {
  if (assignedWarehouseIds === 'all') return 'All Warehouses';
  const names = assignedWarehouseIds
    .map((id) => warehouses.find((w) => w.id === id)?.name)
    .filter(Boolean);
  return names.length > 0 ? names.join(', ') : 'Assigned Sites Only';
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isProductInWarehouseScope(
  product: Product,
  accessibleWarehouseIds: string[] | 'all'
): boolean {
  if (accessibleWarehouseIds === 'all') return true;
  return product.warehouseStock.some(
    (ws) => accessibleWarehouseIds.includes(ws.warehouseId) && ws.onHand >= 0
  );
}

export function filterScopedProducts(
  products: Product[],
  accessibleWarehouseIds: string[] | 'all'
): Product[] {
  if (accessibleWarehouseIds === 'all') return products;
  return products.filter((p) => isProductInWarehouseScope(p, accessibleWarehouseIds));
}

export function filterScopedNotifications(
  notifications: AppNotification[],
  user: UserAccount,
  roles: RoleDefinition[]
): AppNotification[] {
  return notifications.filter((n) => {
    if (!canAccessModule(user, roles, n.targetRoute)) return false;
    if (n.requiredPermission && !hasPermission(user, roles, n.requiredPermission)) return false;
    if (n.warehouseId && !canAccessWarehouse(user, n.warehouseId)) return false;
    return true;
  });
}

export function filterScopedActivities(
  activities: ActivityItem[],
  user: UserAccount,
  roles: RoleDefinition[]
): ActivityItem[] {
  return activities.filter((act) => {
    if (act.warehouseId && !canAccessWarehouse(user, act.warehouseId)) return false;
    if (act.category === 'Access & Admin' && !hasPermission(user, roles, 'audit_log.view')) {
      return false;
    }
    if (
      (act.category === 'Purchasing' || act.type === 'po') &&
      !hasPermission(user, roles, 'purchase_orders.view')
    ) {
      return false;
    }
    if (
      (act.category === 'Manufacturing' || act.type === 'production') &&
      !hasPermission(user, roles, 'manufacturing.view')
    ) {
      return false;
    }
    if (
      (act.category === 'Stocktake' || act.type === 'adjustment') &&
      !hasPermission(user, roles, 'stocktake.view') &&
      !hasPermission(user, roles, 'inventory.adjust')
    ) {
      return false;
    }
    return true;
  });
}

export function filterScopedPurchaseOrders(
  purchaseOrders: PurchaseOrder[],
  user: UserAccount,
  roles: RoleDefinition[]
): PurchaseOrder[] {
  const canCreateOrApprove =
    hasPermission(user, roles, 'purchase_orders.create') ||
    hasPermission(user, roles, 'purchase_orders.approve') ||
    hasPermission(user, roles, 'purchase_orders.edit');
  const receivingOnly =
    !canCreateOrApprove && hasPermission(user, roles, 'purchase_orders.receive');

  return purchaseOrders.filter((po) => {
    if (!canAccessWarehouse(user, po.warehouseId)) return false;
    if (receivingOnly) {
      return ['Ordered', 'Partially Received', 'Received'].includes(po.status);
    }
    return true;
  });
}
