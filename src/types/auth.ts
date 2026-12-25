export type PanelRole = 'admin' | 'godown' | 'billing' | 'manufacturing';

export interface PanelConfig {
  role: PanelRole;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  loginPath: string;
  defaultEmail: string;
  defaultPassword: string;
  displayName: string;
  designation: string;
  accentBg: string;
  accentText: string;
  allowedRoutes: string[];
  highlights: string[];
}

export interface AuthSession {
  role: PanelRole;
  email: string;
  displayName: string;
  designation: string;
  loggedInAt: string;
}

export const PANEL_CONFIGS: Record<PanelRole, PanelConfig> = {
  admin: {
    role: 'admin',
    label: 'Admin & Owner Panel',
    shortLabel: 'Admin Panel',
    tagline: 'Full ERP & Inventory Control',
    description: 'Complete access to stock valuation, all godowns, GST billing, manufacturing, reports, and backups.',
    loginPath: '/login/admin',
    defaultEmail: 'admin@vyomaraerp.online',
    defaultPassword: 'admin123',
    displayName: 'Kartikey Singh',
    designation: 'Managing Director',
    accentBg: 'bg-accent-soft',
    accentText: 'text-accent',
    allowedRoutes: [
      '/',
      '/items',
      '/godowns',
      '/transactions',
      '/batches',
      '/manufacturing',
      '/barcodes',
      '/parties',
      '/reports',
      '/settings',
    ],
    highlights: ['All 10 ERP Modules', 'Reports & Valuation', 'JSON Backup & Settings'],
  },
  godown: {
    role: 'godown',
    label: 'Store & Godown Manager',
    shortLabel: 'Godown Panel',
    tagline: 'Warehouse & Stock Operations',
    description: 'Manage multi-godown balances, execute stock transfers, monitor batches/expiry, and print barcode labels.',
    loginPath: '/login/godown',
    defaultEmail: 'godown@vyomaraerp.online',
    defaultPassword: 'godown123',
    displayName: 'Rohan Deshmukh',
    designation: 'Warehouse Manager',
    accentBg: 'bg-ok-soft',
    accentText: 'text-ok',
    allowedRoutes: ['/', '/items', '/godowns', '/batches', '/barcodes', '/reports'],
    highlights: ['Godown Transfers', 'Batches & FEFO Expiry', 'Barcode Printing'],
  },
  billing: {
    role: 'billing',
    label: 'Billing & Counter Staff',
    shortLabel: 'Billing Panel',
    tagline: 'POS, GST Invoices & Parties',
    description: 'Create sales invoices and purchase bills with barcode scanning, share on WhatsApp, and manage customers.',
    loginPath: '/login/billing',
    defaultEmail: 'billing@vyomaraerp.online',
    defaultPassword: 'billing123',
    displayName: 'Priya Nair',
    designation: 'Billing Executive',
    accentBg: 'bg-warn-soft',
    accentText: 'text-warn',
    allowedRoutes: ['/', '/transactions', '/items', '/barcodes', '/parties'],
    highlights: ['GST Sales & Purchase Bills', 'Quick Barcode Scanner', 'WhatsApp Invoice Share'],
  },
  manufacturing: {
    role: 'manufacturing',
    label: 'Manufacturing & BOM Panel',
    shortLabel: 'Production Panel',
    tagline: 'Assembly & Raw Materials',
    description: 'Manage Bill of Materials recipes, check raw material readiness, and run production build orders.',
    loginPath: '/login/manufacturing',
    defaultEmail: 'mfg@vyomaraerp.online',
    defaultPassword: 'mfg123',
    displayName: 'Sandeep Kulkarni',
    designation: 'Production Supervisor',
    accentBg: 'bg-well',
    accentText: 'text-ink-soft',
    allowedRoutes: ['/', '/manufacturing', '/items', '/batches', '/godowns'],
    highlights: ['BOM Recipes & Costs', 'One-Click Build Orders', 'Raw Material Tracking'],
  },
};

export const PANEL_LIST: PanelConfig[] = [
  PANEL_CONFIGS.admin,
  PANEL_CONFIGS.godown,
  PANEL_CONFIGS.billing,
  PANEL_CONFIGS.manufacturing,
];
