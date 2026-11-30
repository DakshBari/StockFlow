export type NavRoute =
  | 'dashboard'
  | 'products'
  | 'warehouses'
  | 'movements'
  | 'stocktakes'
  | 'purchase-orders'
  | 'suppliers'
  | 'manufacturing'
  | 'reports'
  | 'settings';

export type Permission =
  | 'dashboard.view'
  | 'products.view'
  | 'products.create'
  | 'products.edit'
  | 'products.delete'
  | 'inventory.view'
  | 'inventory.receive'
  | 'inventory.issue'
  | 'inventory.transfer'
  | 'inventory.adjust'
  | 'warehouses.view'
  | 'warehouses.manage'
  | 'stocktake.view'
  | 'stocktake.create'
  | 'stocktake.perform'
  | 'stocktake.reconcile'
  | 'purchase_orders.view'
  | 'purchase_orders.create'
  | 'purchase_orders.edit'
  | 'purchase_orders.approve'
  | 'purchase_orders.receive'
  | 'purchase_orders.cancel'
  | 'suppliers.view'
  | 'suppliers.create'
  | 'suppliers.edit'
  | 'suppliers.delete'
  | 'manufacturing.view'
  | 'manufacturing.bom.manage'
  | 'manufacturing.order.create'
  | 'manufacturing.order.edit'
  | 'manufacturing.order.complete'
  | 'reports.view'
  | 'reports.inventory_valuation.view'
  | 'users.view'
  | 'users.manage'
  | 'roles.view'
  | 'roles.manage'
  | 'settings.view'
  | 'settings.manage'
  | 'audit_log.view';

export type UserRole =
  | 'Owner / Admin'
  | 'Inventory Manager'
  | 'Warehouse Operator'
  | 'Production Manager'
  | 'Viewer / Analyst'
  | string;

export interface RoleDefinition {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  capabilities: string[];
  accentTone: 'emerald' | 'sky' | 'amber' | 'indigo' | 'slate';
  isSystem: boolean;
  permissions: Permission[];
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  actorRole: string;
  action: string;
  entity: string;
  details: string;
  timestamp: string; // DD/MM/YYYY · HH:mm
  category: 'Inventory' | 'Purchasing' | 'Stocktake' | 'Manufacturing' | 'Access & Admin';
  warehouseId?: string;
  isSeededDemo?: boolean;
}

export type ProductCategory =
  | 'Raw Materials'
  | 'Components'
  | 'Finished Goods'
  | 'Packaging'
  | 'Consumables';

export type ProductStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Overstocked';

export interface ProductWarehouseStock {
  warehouseId: string;
  locationCode: string;
  onHand: number;
  reserved: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  category: ProductCategory;
  description: string;
  unit: string;
  unitCost: number;
  sellingPrice?: number;
  reorderPoint: number;
  maxStock: number;
  supplierId: string;
  imageUrl?: string;
  batchTracked: boolean;
  expiryTracked: boolean;
  ageBucket: '0-30' | '31-60' | '61-90' | '90+';
  warehouseStock: ProductWarehouseStock[];
  history6m: number[];
}

export interface WarehouseBin {
  id: string;
  code: string;
  capacityUnits: number;
}

export interface WarehouseRack {
  id: string;
  code: string;
  bins: WarehouseBin[];
}

export interface WarehouseZone {
  id: string;
  name: string;
  type: string;
  racks: WarehouseRack[];
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  state: 'VIC' | 'NSW' | 'QLD' | 'WA' | 'SA' | 'TAS' | 'ACT' | 'NT';
  postcode: string;
  latitude?: number;
  longitude?: number;
  locationCustomized?: boolean;
  description: string;
  occupancyPct: number;
  status: 'Operational' | 'Maintenance';
  zones: WarehouseZone[];
}

export type MovementType =
  | 'Received'
  | 'Issued'
  | 'Transfer'
  | 'Adjustment'
  | 'Production consumption'
  | 'Finished goods receipt'
  | 'Return';

export interface StockMovement {
  id: string;
  reference: string;
  productId: string;
  sku: string;
  productName: string;
  type: MovementType;
  quantity: number; // positive or negative delta
  fromLocation: string;
  toLocation: string;
  warehouseId: string;
  user: string;
  date: string; // YYYY-MM-DD
  notes?: string;
}

export type StocktakeType = 'Full stocktake' | 'Cycle count' | 'Location count';
export type StocktakeStatus = 'Draft' | 'In Progress' | 'Review' | 'Completed';

export interface StocktakeItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  locationCode: string;
  expectedQty: number;
  countedQty: number | null;
  status: 'Pending' | 'Counted' | 'Adjusted';
}

export interface Stocktake {
  id: string;
  code: string;
  name: string;
  warehouseId: string;
  type: StocktakeType;
  selectedLocations: string[];
  assignedUser: string;
  createdBy: string;
  date: string;
  status: StocktakeStatus;
  description: string;
  items: StocktakeItem[];
}

export type POStatus =
  | 'Draft'
  | 'Pending'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled';

export interface POLineItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  orderedQty: number;
  receivedQty: number;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  dateCreated: string;
  expectedDelivery: string;
  status: POStatus;
  notes?: string;
  items: POLineItem[];
  timeline: { label: string; date: string; user: string }[];
}

export interface Supplier {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  email: string;
  phone: string;
  abn?: string;
  address: string;
  city: string;
  state: string;
  postcode: string;
  paymentTerms: string;
  leadTimeDays: number;
  status: 'Active' | 'On Hold';
  totalPurchasesYtd: number;
}

export interface BOMComponent {
  productId: string;
  quantity: number;
}

export interface BillOfMaterials {
  id: string;
  code: string;
  name: string;
  finishedProductId: string;
  notes: string;
  components: BOMComponent[];
}

export type ProductionStatus =
  | 'Draft'
  | 'Planned'
  | 'Ready'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface ProductionOrder {
  id: string;
  orderNumber: string;
  bomId: string;
  finishedProductId: string;
  quantity: number;
  plannedStart: string;
  plannedCompletion: string;
  warehouseId: string;
  status: ProductionStatus;
  materialsReserved: boolean;
  consumedRecorded: boolean;
  scrapQty: number;
  notes?: string;
  timeline: { label: string; date: string; user: string }[];
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  time: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  read: boolean;
  targetRoute: NavRoute;
  warehouseId?: string;
  requiredPermission?: Permission;
}

export interface ActivityItem {
  id: string;
  user: string;
  action: string;
  reference: string;
  time: string;
  type: 'received' | 'transfer' | 'adjustment' | 'po' | 'production';
  warehouseId?: string;
  category?: 'Inventory' | 'Purchasing' | 'Stocktake' | 'Manufacturing' | 'Access & Admin';
}

export interface UserAccount {
  id: string;
  name: string;
  initials: string;
  email: string;
  roleId: string;
  role: UserRole;
  assignedWarehouseIds: string[] | 'all';
  warehouseAccess: string;
  status: 'Active' | 'Inactive' | 'Invited';
  lastActive: string;
  isSeededDemo?: boolean;
}

export interface OrgSettings {
  organisationName: string;
  abn: string;
  currency: string;
  country: string;
  dateFormat: string;
  unitSystem: string;
  allowNegativeStock: boolean;
  autoReserveProduction: boolean;
  lowStockAlertEmails: boolean;
  overduePoAlerts: boolean;
  compactTables: boolean;
  unitsOfMeasure: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
