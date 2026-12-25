import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Barcode,
  Boxes,
  ClipboardList,
  Factory,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { useAuth } from '../store/authStore';
import { daysFromNow, getStockStatus } from '../lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: 'warn' | 'danger' | 'accent';
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useInventory();
  const { session, activePanel, logout, canAccess } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const lowStockCount = state.items.filter((i) => getStockStatus(i) !== 'ok').length;
  const expiringCount = state.batches.filter((b) => daysFromNow(b.expiryDate) <= 30).length;

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Overview',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/reports', label: 'Reports & Insights', icon: BarChart3 },
      ],
    },
    {
      title: 'Inventory',
      items: [
        {
          to: '/items',
          label: 'Items & Catalog',
          icon: Package,
          badge: lowStockCount || undefined,
          badgeTone: 'warn',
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
      title: 'Operations',
      items: [
        { to: '/purchase-orders', label: 'Purchase Orders (PO)', icon: ClipboardList },
        { to: '/transactions', label: 'Purchase & Sales', icon: Receipt },
        { to: '/manufacturing', label: 'Manufacturing & BOM', icon: Factory },
        { to: '/parties', label: 'Parties & Suppliers', icon: Users },
      ],
    },
    {
      title: 'System',
      items: [
        { to: '/panels', label: 'Panels & Access', icon: ShieldCheck },
        { to: '/settings', label: 'Settings & Backup', icon: Settings },
      ],
    },
  ];

  const pageTitleMap: Record<string, { title: string; sub: string }> = {
    '/': { title: 'Dashboard', sub: 'Real-time stock health, movement trends, and alerts' },
    '/items': { title: 'Items & Catalog', sub: 'Manage SKUs, pricing, GST rates, and low-stock rules' },
    '/godowns': { title: 'Godowns & Transfers', sub: 'Multi-warehouse balances and atomic stock transfers' },
    '/transactions': { title: 'Purchase & Sales', sub: 'GST bills & invoices with automatic real-time stock updates' },
    '/purchase-orders': { title: 'Purchase Orders (PO)', sub: 'Create material lists & send to distributors for availability confirmation' },
    '/batches': { title: 'Batches, Serials & Expiry', sub: 'Lot tracking, FEFO expiry status, and unique serials' },
    '/manufacturing': { title: 'Manufacturing & BOM', sub: 'Bill of Materials recipes and one-click build orders' },
    '/barcodes': { title: 'Barcode Studio', sub: 'Code128 label generation, printing, and quick scanner' },
    '/parties': { title: 'Parties & Suppliers', sub: 'Customer and vendor directory with GST details' },
    '/reports': { title: 'Reports & Insights', sub: 'Stock ageing, fast vs slow-moving analysis, and valuation' },
    '/panels': { title: 'Panels & Access', sub: 'Create custom panels, assign module permissions, and manage user accounts' },
    '/settings': { title: 'Settings & Backup', sub: 'Company profile, numbering prefixes, and JSON backup' },
  };

  const currentMeta = pageTitleMap[location.pathname] || pageTitleMap['/'];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand mark */}
      <div className="px-4 h-14 flex items-center gap-2.5 border-b border-line shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white shrink-0">
          <Boxes className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold text-ink tracking-tight leading-tight truncate">
            {state.settings.companyName}
          </div>
          <div className="text-[11px] text-muted leading-tight truncate">Vyomara ERP Suite</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups
          .map((group) => ({
            ...group,
            items: group.items.filter((it) => canAccess(it.to)),
          }))
          .filter((group) => group.items.length > 0)
          .map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
                        isActive
                          ? 'bg-accent-soft text-accent'
                          : 'text-ink-soft hover:bg-well hover:text-ink'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded-full ${
                          item.badgeTone === 'danger'
                            ? 'bg-danger-soft text-danger'
                            : 'bg-warn-soft text-warn'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer user / panel status */}
      <div className="p-3 border-t border-line shrink-0 space-y-2">
        {session && activePanel && (
          <div className="rounded-lg bg-paper border border-line px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink truncate">
                {session.displayName}
              </span>
              <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${activePanel.accentBg} ${activePanel.accentText}`}>
                {activePanel.shortName}
              </span>
            </div>
            <div className="text-[11px] text-muted truncate mt-0.5">{session.designation}</div>
            {session.trialEndsAt && (() => {
              const daysLeft = Math.max(
                0,
                Math.ceil((new Date(session.trialEndsAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              );
              return (
                <div className="mt-2 px-2 py-1 rounded-md bg-accent-soft text-accent text-[10.5px] font-medium flex items-center justify-between">
                  <span>Free Trial</span>
                  <span className="font-mono font-semibold">{daysLeft}d left</span>
                </div>
              );
            })()}
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-line">
              <span className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                {state.items.length} SKUs · {state.godowns.length} Gd
              </span>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-danger hover:underline"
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[244px] lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-line no-print z-20">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-[260px] max-w-[85vw] h-full bg-surface border-r border-line shadow-modal">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 p-1.5 rounded-lg text-muted hover:bg-well"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-[244px] flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-10 h-14 bg-surface/95 backdrop-blur border-b border-line px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-ink-soft hover:bg-well"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold text-ink truncate leading-tight">
                {currentMeta.title}
              </h1>
              <p className="text-[11.5px] text-muted truncate hidden sm:block leading-tight">
                {currentMeta.sub}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canAccess('/barcodes') && (
              <button
                onClick={() => navigate('/barcodes')}
                className="v-btn-secondary hidden sm:inline-flex"
              >
                <Barcode className="w-3.5 h-3.5" />
                Scan Barcode
              </button>
            )}
            {canAccess('/transactions') && (
              <button
                onClick={() => navigate('/transactions')}
                className="v-btn-primary"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Bill / Invoice</span>
                <span className="sm:hidden">New Bill</span>
              </button>
            )}
            <button
              onClick={handleLogout}
              title="Sign out / Switch panel"
              className="v-btn-ghost px-2.5 text-muted hover:text-danger"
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
