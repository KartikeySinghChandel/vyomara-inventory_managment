import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Barcode,
  Boxes,
  ChevronDown,
  ClipboardList,
  Factory,
  Home,
  Layers,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { useAuth } from '../store/authStore';
import { daysFromNow, getStockStatus } from '../lib/utils';

interface NavSubItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: 'warn' | 'danger';
  quickAddTo?: string;
}

interface NavSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to?: string;
  quickAddTo?: string;
  children?: NavSubItem[];
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useInventory();
  const { session, activePanel, logout, canAccess } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    items: true,
    sale: true,
    purchase: true,
  });

  const location = useLocation();
  const navigate = useNavigate();

  const lowStockCount = state.items.filter((i) => getStockStatus(i) !== 'ok').length;
  const expiringCount = state.batches.filter((b) => daysFromNow(b.expiryDate) <= 30).length;
  const openPOCount = (state.purchaseOrders || []).filter(
    (p) => p.status !== 'converted' && p.status !== 'rejected'
  ).length;

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Vyapar-style sidebar hierarchy with expandable groups & quick "+" buttons
  const sections: NavSection[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      to: '/',
    },
    {
      id: 'parties',
      label: 'Parties',
      icon: Users,
      to: '/parties',
      quickAddTo: '/parties',
    },
    {
      id: 'items',
      label: 'Items',
      icon: Package,
      children: [
        {
          to: '/items',
          label: 'Items & Catalog',
          icon: Package,
          badge: lowStockCount || undefined,
          badgeTone: 'warn',
          quickAddTo: '/items',
        },
        { to: '/godowns', label: 'Godowns & Transfers', icon: Warehouse },
        {
          to: '/batches',
          label: 'Batches & Expiry',
          icon: Layers,
          badge: expiringCount || undefined,
          badgeTone: 'danger',
        },
        { to: '/barcodes', label: 'Barcode Studio', icon: Barcode },
      ],
    },
    {
      id: 'sale',
      label: 'Sale',
      icon: Receipt,
      children: [
        { to: '/transactions', label: 'Sale Invoices', icon: Receipt, quickAddTo: '/transactions' },
        { to: '/barcodes', label: 'Quick POS Scan', icon: Barcode },
      ],
    },
    {
      id: 'purchase',
      label: 'Purchase & Expense',
      icon: ShoppingBag,
      children: [
        {
          to: '/purchase-orders',
          label: 'Purchase Orders (PO)',
          icon: ClipboardList,
          badge: openPOCount || undefined,
          badgeTone: 'warn',
        },
        {
          to: '/transactions',
          label: 'Purchase Bills',
          icon: ShoppingCart,
          quickAddTo: '/transactions',
        },
        { to: '/manufacturing', label: 'Manufacturing & BOM', icon: Factory },
      ],
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: BarChart3,
      to: '/reports',
    },
    {
      id: 'panels',
      label: 'Panels & Access',
      icon: ShieldCheck,
      to: '/panels',
    },
    {
      id: 'settings',
      label: 'Settings & Backup',
      icon: Settings,
      to: '/settings',
    },
  ];

  const pageTitleMap: Record<string, { title: string; sub: string }> = {
    '/': { title: 'Business Dashboard', sub: 'Receivables, payables, stock valuation, and alerts' },
    '/items': { title: 'Items & Catalog', sub: 'Manage SKUs, pricing, bulk import, and low-stock rules' },
    '/godowns': { title: 'Godowns & Transfers', sub: 'Multi-warehouse balances and atomic stock transfers' },
    '/transactions': { title: 'Sale Invoices & Purchase Bills', sub: 'GST billing, scanner auto-add, partial payments & PDF upload' },
    '/purchase-orders': { title: 'Purchase Orders (PO)', sub: 'Send material lists to distributors for confirmation' },
    '/batches': { title: 'Batches, Serials & Expiry', sub: 'Lot tracking, FEFO expiry status, and unique serials' },
    '/manufacturing': { title: 'Manufacturing & BOM', sub: 'Bill of Materials recipes and one-click build orders' },
    '/barcodes': { title: 'Barcode Studio', sub: 'Custom per-product Code128 label printing & quick scanner' },
    '/parties': { title: 'Parties & Suppliers', sub: 'Customer and vendor directory with GST details' },
    '/reports': { title: 'Reports & Insights', sub: 'Stock summary, ageing, fast vs slow-moving, and ledger' },
    '/panels': { title: 'Panels & Access', sub: 'Create custom panels, assign module permissions, and manage accounts' },
    '/settings': { title: 'Settings & Backup', sub: 'Company profile, prefixes, and JSON backup' },
  };

  const currentMeta = pageTitleMap[location.pathname] || pageTitleMap['/'];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim().toLowerCase();
    if (!q) return;
    if (canAccess('/items') && state.items.some((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q) || i.barcode.toLowerCase().includes(q))) {
      navigate('/items');
    } else if (canAccess('/transactions')) {
      navigate('/transactions');
    }
    setQuickSearch('');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-primary text-white/90">
      {/* Vyapar-style Company Header */}
      <div className="px-4 h-14 flex items-center gap-2.5 border-b border-white/10 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white shrink-0">
          <Boxes className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold text-white tracking-tight leading-tight truncate">
            {state.settings.companyName}
          </div>
          <div className="text-[10.5px] text-white/55 leading-tight truncate">
            {state.settings.gstin || 'Vyomara ERP Suite'}
          </div>
        </div>
      </div>

      {/* Navigation Tree */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {sections.map((section) => {
          const Icon = section.icon;

          // Single direct link
          if (!section.children && section.to) {
            if (!canAccess(section.to)) return null;
            return (
              <div key={section.id} className="flex items-center group">
                <NavLink
                  to={section.to}
                  end={section.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex-1 flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{section.label}</span>
                </NavLink>
                {section.quickAddTo && (
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(section.quickAddTo!);
                    }}
                    title={`Quick add ${section.label}`}
                    className="p-1.5 ml-1 rounded-md text-white/50 hover:text-white hover:bg-white/10"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          }

          // Expandable group
          const allowedChildren = (section.children || []).filter((c) => canAccess(c.to));
          if (allowedChildren.length === 0) return null;
          const isOpen = openGroups[section.id];

          return (
            <div key={section.id} className="pt-1">
              <button
                type="button"
                onClick={() => toggleGroup(section.id)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] font-medium text-white/70 hover:text-white hover:bg-white/5 transition"
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0 opacity-80" />
                  <span className="truncate">{section.label}</span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                    isOpen ? 'rotate-0' : '-rotate-90'
                  }`}
                />
              </button>

              {isOpen && (
                <div className="mt-0.5 ml-3 pl-2.5 border-l border-white/15 space-y-0.5">
                  {allowedChildren.map((child) => {
                    const ChildIcon = child.icon;
                    return (
                      <div key={`${section.id}-${child.label}`} className="flex items-center">
                        <NavLink
                          to={child.to}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors ${
                              isActive
                                ? 'bg-accent text-white font-medium'
                                : 'text-white/70 hover:bg-white/10 hover:text-white'
                            }`
                          }
                        >
                          <span className="flex items-center gap-2 truncate">
                            <ChildIcon className="w-3.5 h-3.5 shrink-0 opacity-85" />
                            <span className="truncate">{child.label}</span>
                          </span>
                          {child.badge !== undefined && (
                            <span
                              className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full ${
                                child.badgeTone === 'danger'
                                  ? 'bg-danger text-white'
                                  : 'bg-warn text-white'
                              }`}
                            >
                              {child.badge}
                            </span>
                          )}
                        </NavLink>
                        {child.quickAddTo && (
                          <button
                            onClick={() => {
                              setMobileOpen(false);
                              navigate(child.quickAddTo!);
                            }}
                            title={`Add ${child.label}`}
                            className="p-1 ml-0.5 rounded text-white/40 hover:text-white hover:bg-white/10"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer User & Trial Card */}
      <div className="p-3 border-t border-white/10 shrink-0">
        {session && activePanel && (
          <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-white truncate">
                {session.displayName}
              </span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-accent/25 text-[#93B4FF] shrink-0">
                {activePanel.shortName}
              </span>
            </div>
            <div className="text-[11px] text-white/55 truncate mt-0.5">{session.designation}</div>
            {session.trialEndsAt && (() => {
              const daysLeft = Math.max(
                0,
                Math.ceil((new Date(session.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              );
              return (
                <div className="mt-2 px-2 py-1 rounded-md bg-accent/20 text-[#B8CEFF] text-[10.5px] font-medium flex items-center justify-between">
                  <span>Free Trial</span>
                  <span className="font-mono font-semibold">{daysLeft}d left</span>
                </div>
              );
            })()}
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
              <span className="flex items-center gap-1.5 text-[11px] text-white/55">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {state.items.length} SKUs · {state.godowns.length} Gd
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 hover:text-rose-200"
              >
                <LogOut className="w-3 h-3" /> Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-paper text-ink">
      {/* Desktop Vyapar-style Dark Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[252px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-line no-print z-20">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[264px] max-w-[85vw] h-full shadow-modal">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 p-1.5 rounded-lg text-white/70 hover:bg-white/10 z-10"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 lg:pl-[252px] flex flex-col min-w-0">
        {/* Vyapar-style Top Action Bar */}
        <header className="sticky top-0 z-10 h-14 bg-surface border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-ink-soft hover:bg-well"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0 hidden xl:block mr-2">
              <h1 className="text-[14.5px] font-semibold text-ink truncate leading-tight">
                {currentMeta.title}
              </h1>
              <p className="text-[11px] text-muted truncate leading-tight">
                {currentMeta.sub}
              </p>
            </div>

            {/* Quick Search Box (Vyapar style) */}
            <form onSubmit={handleQuickSearch} className="relative max-w-xs w-full hidden sm:block">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search items, SKU, barcode..."
                className="w-full bg-paper border border-line rounded-full pl-8 pr-3 py-1.5 text-[12.5px] text-ink placeholder:text-muted focus:outline-none focus:bg-surface focus:border-accent"
              />
            </form>
          </div>

          {/* Signature Vyapar Quick Action Pills */}
          <div className="flex items-center gap-2 shrink-0">
            {canAccess('/transactions') && (
              <>
                <button
                  onClick={() => navigate('/transactions')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft text-danger border border-danger/20 hover:bg-danger hover:text-white text-[12.5px] font-semibold px-3.5 py-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Sale
                </button>
                <button
                  onClick={() => navigate('/transactions')}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-accent-soft text-accent border border-accent/20 hover:bg-accent hover:text-white text-[12.5px] font-semibold px-3.5 py-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Purchase
                </button>
              </>
            )}
            {canAccess('/barcodes') && (
              <button
                onClick={() => navigate('/barcodes')}
                title="Barcode Studio & Scanner"
                className="v-btn-secondary py-1.5 px-2.5 hidden md:inline-flex"
              >
                <Barcode className="w-3.5 h-3.5" />
              </button>
            )}
            {canAccess('/settings') && (
              <button
                onClick={() => navigate('/settings')}
                title="Settings"
                className="v-btn-ghost p-2 text-muted hover:text-ink hidden md:inline-flex"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleLogout}
              title="Sign out"
              className="v-btn-ghost p-2 text-muted hover:text-danger"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
