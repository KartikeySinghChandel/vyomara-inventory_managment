export interface ModuleDefinition {
  path: string;
  label: string;
  group: string;
  description: string;
}

export const ALL_MODULES: ModuleDefinition[] = [
  { path: '/', label: 'Dashboard', group: 'Overview', description: 'KPI cards, valuation chart, alerts' },
  { path: '/reports', label: 'Reports & Insights', group: 'Overview', description: 'Ageing, fast/slow-moving, CSV exports' },
  { path: '/items', label: 'Items & Catalog', group: 'Inventory', description: 'SKUs, prices, bulk import, stock adjust' },
  { path: '/godowns', label: 'Godowns & Transfers', group: 'Inventory', description: 'Warehouses and stock transfers' },
  { path: '/batches', label: 'Batches & Expiry', group: 'Inventory', description: 'FEFO lots & serial/IMEI units' },
  { path: '/barcodes', label: 'Barcode Studio', group: 'Inventory', description: 'Code128 labels & scanner' },
  { path: '/transactions', label: 'Purchase & Sales', group: 'Operations', description: 'GST bills, invoices, WhatsApp share' },
  { path: '/purchase-orders', label: 'Purchase Orders (PO)', group: 'Operations', description: 'Send material lists to distributors for confirmation' },
  { path: '/manufacturing', label: 'Manufacturing & BOM', group: 'Operations', description: 'Recipes and build orders' },
  { path: '/parties', label: 'Parties & Suppliers', group: 'Operations', description: 'Customers & vendor directory' },
  { path: '/settings', label: 'Settings & Backup', group: 'System', description: 'Company profile & JSON backup' },
  { path: '/panels', label: 'Panels & Access', group: 'System', description: 'Create panels & assign permissions' },
];

export interface PanelDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  allowedRoutes: string[];
  isAdmin?: boolean;
  isBuiltIn?: boolean;
  accentBg: string;
  accentText: string;
  createdAt: string;
}

export interface AuthAccount {
  id: string;
  panelId: string;
  displayName: string;
  designation: string;
  email: string;
  password: string;
  authProvider: 'password' | 'gmail';
  isActive: boolean;
  trialEndsAt?: string;
  createdAt: string;
}

export interface AuthSession {
  accountId: string;
  panelId: string;
  panelName: string;
  panelShortName: string;
  email: string;
  displayName: string;
  designation: string;
  isAdmin: boolean;
  trialEndsAt?: string;
  loggedInAt: string;
}

export const DEFAULT_PANELS: PanelDefinition[] = [
  {
    id: 'panel-admin',
    name: 'Admin & Owner Panel',
    shortName: 'Admin',
    description: 'Full access to all modules, settings, backups, and panel management.',
    allowedRoutes: ALL_MODULES.map((m) => m.path),
    isAdmin: true,
    isBuiltIn: true,
    accentBg: 'bg-accent-soft',
    accentText: 'text-accent',
    createdAt: '2026-12-24',
  },
  {
    id: 'panel-godown',
    name: 'Store & Godown Manager',
    shortName: 'Godown',
    description: 'Warehouse balances, stock transfers, batches/expiry, barcodes, and reports.',
    allowedRoutes: ['/', '/items', '/godowns', '/batches', '/barcodes', '/reports', '/purchase-orders'],
    isBuiltIn: true,
    accentBg: 'bg-ok-soft',
    accentText: 'text-ok',
    createdAt: '2026-12-24',
  },
  {
    id: 'panel-billing',
    name: 'Billing & Counter Staff',
    shortName: 'Billing',
    description: 'Sales invoices, purchase bills, barcode scanner, items, and parties.',
    allowedRoutes: ['/', '/transactions', '/items', '/barcodes', '/parties'],
    isBuiltIn: true,
    accentBg: 'bg-warn-soft',
    accentText: 'text-warn',
    createdAt: '2026-12-24',
  },
  {
    id: 'panel-manufacturing',
    name: 'Manufacturing & BOM Panel',
    shortName: 'Production',
    description: 'Bill of Materials recipes, raw materials, batches, and build orders.',
    allowedRoutes: ['/', '/manufacturing', '/items', '/batches', '/godowns'],
    isBuiltIn: true,
    accentBg: 'bg-well',
    accentText: 'text-ink-soft',
    createdAt: '2026-12-24',
  },
];

export const DEFAULT_ACCOUNTS: AuthAccount[] = [
  {
    id: 'acc-admin',
    panelId: 'panel-admin',
    displayName: 'Kartikey Singh',
    designation: 'Managing Director',
    email: 'admin@vyomaraerp.online',
    password: 'admin123',
    authProvider: 'password',
    isActive: true,
    createdAt: '2026-12-24',
  },
  {
    id: 'acc-godown',
    panelId: 'panel-godown',
    displayName: 'Rohan Deshmukh',
    designation: 'Warehouse Manager',
    email: 'godown@vyomaraerp.online',
    password: 'godown123',
    authProvider: 'password',
    isActive: true,
    createdAt: '2026-12-24',
  },
  {
    id: 'acc-billing',
    panelId: 'panel-billing',
    displayName: 'Priya Nair',
    designation: 'Billing Executive',
    email: 'billing@vyomaraerp.online',
    password: 'billing123',
    authProvider: 'password',
    isActive: true,
    createdAt: '2026-12-24',
  },
  {
    id: 'acc-mfg',
    panelId: 'panel-manufacturing',
    displayName: 'Sandeep Kulkarni',
    designation: 'Production Supervisor',
    email: 'mfg@vyomaraerp.online',
    password: 'mfg123',
    authProvider: 'password',
    isActive: true,
    createdAt: '2026-12-24',
  },
];
