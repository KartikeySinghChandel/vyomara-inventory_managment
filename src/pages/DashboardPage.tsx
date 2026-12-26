import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  MessageCircle,
  Package,
  Wallet,
  Warehouse,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useInventory } from '../store/inventoryStore';
import {
  buildWhatsAppUrl,
  daysFromNow,
  daysSince,
  formatDate,
  formatINR,
  formatNum,
  getStockStatus,
  getTotalStock,
} from '../lib/utils';
import { Modal } from '../components/Modal';

export const DashboardPage: React.FC = () => {
  const { state, recordPayment } = useInventory();
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [lowStockModalOpen, setLowStockModalOpen] = useState(false);
  const [expiringModalOpen, setExpiringModalOpen] = useState(false);
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [collectAmt, setCollectAmt] = useState('');
  const [collectMsg, setCollectMsg] = useState('');

  const totalUnits = state.items.reduce((s, it) => s + getTotalStock(it), 0);
  const totalValue = state.items.reduce((s, it) => s + getTotalStock(it) * it.purchasePrice, 0);
  const lowStockItems = state.items.filter((it) => getStockStatus(it) !== 'ok');
  const expiringBatches = state.batches
    .filter((b) => daysFromNow(b.expiryDate) <= 60)
    .sort((a, b) => daysFromNow(a.expiryDate) - daysFromNow(b.expiryDate));

  // Pending customer receivables (Sales Invoices with unpaid/partial balance)
  const pendingSales = state.transactions
    .filter((t) => t.type === 'sale')
    .map((t) => {
      const paid =
        t.amountPaid !== undefined
          ? t.amountPaid
          : t.paymentStatus === 'paid'
          ? t.grandTotal
          : 0;
      const pending = Math.max(0, t.grandTotal - paid);
      const savedParty = state.parties.find((p) => p.id === t.partyId);
      const customerName = t.partyName || savedParty?.name || 'Walk-in Customer';
      const customerPhone = t.partyPhone || savedParty?.phone || '';
      return { txn: t, paid, pending, customerName, customerPhone };
    })
    .filter((r) => r.pending > 0.01);

  const totalPendingAmount = pendingSales.reduce((s, r) => s + r.pending, 0);
  const uniquePendingCustomers = new Set(
    pendingSales.map((r) => r.customerName.toLowerCase())
  ).size;

  const handleCollect = (txnId: string) => {
    const res = recordPayment(txnId, Number(collectAmt));
    if (res.ok) {
      setCollectMsg('Payment recorded successfully.');
      setCollectingId(null);
      setCollectAmt('');
      setTimeout(() => setCollectMsg(''), 2500);
    }
  };

  const godownChartData = state.godowns.map((g) => {
    const val = state.items.reduce(
      (s, it) => s + (it.stockByGodown[g.id] || 0) * it.purchasePrice,
      0
    );
    const units = state.items.reduce((s, it) => s + (it.stockByGodown[g.id] || 0), 0);
    return { name: g.code, fullName: g.name, value: Math.round(val), units };
  });

  const categoryMap = new Map<string, number>();
  for (const it of state.items) {
    categoryMap.set(
      it.category,
      (categoryMap.get(it.category) || 0) + getTotalStock(it) * it.purchasePrice
    );
  }
  const categoryData = Array.from(categoryMap.entries())
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  const fastMoving = state.items.filter((i) => daysSince(i.lastSoldAt) <= 14).length;
  const steadyMoving = state.items.filter(
    (i) => daysSince(i.lastSoldAt) > 14 && daysSince(i.lastSoldAt) <= 45
  ).length;
  const slowMoving = state.items.filter((i) => daysSince(i.lastSoldAt) > 45).length;

  const recentMovements = state.movements.slice(0, 7);

  const toneStyles: Record<string, string> = {
    accent: 'bg-accent-soft text-accent',
    ok: 'bg-ok-soft text-ok',
    warn: 'bg-warn-soft text-warn',
    danger: 'bg-danger-soft text-danger',
  };

  const movLabel: Record<string, { label: string; cls: string }> = {
    purchase: { label: 'Purchase', cls: 'v-badge-ok' },
    sale: { label: 'Sale', cls: 'v-badge-accent' },
    transfer_in: { label: 'Transfer In', cls: 'v-badge-neutral' },
    transfer_out: { label: 'Transfer Out', cls: 'v-badge-neutral' },
    adjust: { label: 'Adjustment', cls: 'v-badge-warn' },
    opening: { label: 'Opening', cls: 'v-badge-neutral' },
    build_in: { label: 'Built (FG)', cls: 'v-badge-ok' },
    build_out: { label: 'Used (RM)', cls: 'v-badge-warn' },
  };

  return (
    <div className="space-y-5">
      {/* KPI row (includes clickable Pending Payment to Receive card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="v-card p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-muted">Total Stock Value</p>
            <p className="text-[20px] font-semibold text-ink font-mono tabular-nums tracking-tight mt-1">
              {formatINR(totalValue)}
            </p>
            <p className="text-[11.5px] text-muted mt-1 truncate">At purchase cost</p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneStyles.accent}`}>
            <IndianRupee className="w-4 h-4" />
          </div>
        </div>

        {/* CLICKABLE PENDING RECEIVABLES CARD */}
        <button
          type="button"
          onClick={() => setPendingModalOpen(true)}
          className="v-card p-4 flex items-start justify-between gap-3 text-left hover:border-danger/50 hover:shadow-pop transition cursor-pointer group"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-muted flex items-center gap-1">
              Pending to Receive
              <ArrowRight className="w-3 h-3 text-accent opacity-0 group-hover:opacity-100 transition" />
            </p>
            <p className={`text-[20px] font-semibold font-mono tabular-nums tracking-tight mt-1 ${totalPendingAmount > 0 ? 'text-danger' : 'text-ok'}`}>
              {formatINR(totalPendingAmount)}
            </p>
            <p className="text-[11.5px] text-muted mt-1 truncate">
              {uniquePendingCustomers > 0
                ? `${uniquePendingCustomers} customer(s) · Click for list`
                : 'All invoices paid'}
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${totalPendingAmount > 0 ? toneStyles.danger : toneStyles.ok}`}>
            <Wallet className="w-4 h-4" />
          </div>
        </button>

        <div className="v-card p-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-muted">Total Units in Stock</p>
            <p className="text-[20px] font-semibold text-ink font-mono tabular-nums tracking-tight mt-1">
              {formatNum(totalUnits)}
            </p>
            <p className="text-[11.5px] text-muted mt-1 truncate">
              {state.items.length} SKUs · {state.godowns.length} godowns
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneStyles.ok}`}>
            <Package className="w-4 h-4" />
          </div>
        </div>

        {/* CLICKABLE LOW / OUT OF STOCK CARD */}
        <button
          type="button"
          onClick={() => setLowStockModalOpen(true)}
          className="v-card p-4 flex items-start justify-between gap-3 text-left hover:border-warn/50 hover:shadow-pop transition cursor-pointer group"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-muted flex items-center gap-1">
              Low / Out of Stock
              <ArrowRight className="w-3 h-3 text-warn opacity-0 group-hover:opacity-100 transition" />
            </p>
            <p className="text-[20px] font-semibold text-ink font-mono tabular-nums tracking-tight mt-1">
              {lowStockItems.length}
            </p>
            <p className="text-[11.5px] text-muted mt-1 truncate">
              {state.items.filter((i) => getTotalStock(i) === 0).length} out of stock · Click for list
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${lowStockItems.length > 0 ? toneStyles.warn : toneStyles.ok}`}>
            <AlertTriangle className="w-4 h-4" />
          </div>
        </button>

        {/* CLICKABLE EXPIRING ≤ 60 DAYS CARD */}
        <button
          type="button"
          onClick={() => setExpiringModalOpen(true)}
          className="v-card p-4 flex items-start justify-between gap-3 text-left hover:border-danger/50 hover:shadow-pop transition cursor-pointer group"
        >
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-muted flex items-center gap-1">
              Expiring ≤ 60 Days
              <ArrowRight className="w-3 h-3 text-danger opacity-0 group-hover:opacity-100 transition" />
            </p>
            <p className="text-[20px] font-semibold text-ink font-mono tabular-nums tracking-tight mt-1">
              {expiringBatches.length}
            </p>
            <p className="text-[11.5px] text-muted mt-1 truncate">
              {expiringBatches.filter((b) => daysFromNow(b.expiryDate) < 0).length} expired · Click for list
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${expiringBatches.length > 0 ? toneStyles.danger : toneStyles.ok}`}>
            <Clock className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="v-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[14px] font-semibold text-ink">Godown-Wise Stock Valuation</h2>
              <p className="text-[12px] text-muted">Current value stored at each warehouse location</p>
            </div>
            <Link to="/godowns" className="text-[12px] font-medium text-accent hover:text-accent-strong inline-flex items-center gap-1">
              Manage Godowns <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={godownChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E8EC" vertical={false} />
                <XAxis dataKey="fullName" tick={{ fontSize: 11.5, fill: '#6B7280' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: number) => [formatINR(v), 'Stock Value']}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E6E8EC',
                    boxShadow: '0 8px 30px -12px rgba(16,24,40,.18)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {godownChartData.map((_, idx) => (
                    <Cell key={idx} fill={idx === 0 ? '#1658F0' : idx === 1 ? '#202124' : '#4E7DF2'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="v-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-ink">Movement Velocity</h2>
            <p className="text-[12px] text-muted mt-0.5">Fast vs slow-moving SKU distribution</p>

            <div className="mt-5 space-y-3.5">
              {[
                { label: 'Fast-Moving (≤ 14 days)', count: fastMoving, color: 'bg-ok', pct: (fastMoving / Math.max(state.items.length, 1)) * 100 },
                { label: 'Steady (15–45 days)', count: steadyMoving, color: 'bg-accent', pct: (steadyMoving / Math.max(state.items.length, 1)) * 100 },
                { label: 'Slow / Ageing (> 45 days)', count: slowMoving, color: 'bg-warn', pct: (slowMoving / Math.max(state.items.length, 1)) * 100 },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="text-ink-soft font-medium">{row.label}</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">{row.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-well overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 mt-5 border-t border-line">
            <p className="text-[11.5px] font-medium text-muted mb-2">Top Category Value</p>
            <div className="space-y-1.5">
              {categoryData.slice(0, 3).map((c) => (
                <div key={c.name} className="flex items-center justify-between text-[12.5px]">
                  <span className="text-ink-soft truncate pr-2">{c.name}</span>
                  <span className="font-mono text-ink tabular-nums">{formatINR(c.value)}</span>
                </div>
              ))}
            </div>
            <Link
              to="/reports"
              className="mt-3 text-[12px] font-medium text-accent hover:text-accent-strong inline-flex items-center gap-1"
            >
              Open Stock Ageing Report <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom row: Low Stock Alerts + Recent Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="v-card lg:col-span-2 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-warn" />
              <h2 className="text-[14px] font-semibold text-ink">Low Stock Alerts</h2>
            </div>
            <Link to="/items" className="text-[12px] font-medium text-accent hover:text-accent-strong">
              View All
            </Link>
          </div>
          <div className="divide-y divide-line flex-1">
            {lowStockItems.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-muted">All items are above minimum stock levels.</div>
            ) : (
              lowStockItems.slice(0, 6).map((item) => {
                const qty = getTotalStock(item);
                const isOut = qty <= 0;
                return (
                  <div key={item.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-paper/70">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-ink truncate">{item.name}</p>
                      <p className="text-[11.5px] text-muted font-mono">
                        {item.sku} · Min {item.minStock} {item.unit}
                      </p>
                    </div>
                    <span className={isOut ? 'v-badge-danger font-mono' : 'v-badge-warn font-mono'}>
                      {qty} {item.unit}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="v-card lg:col-span-3 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Warehouse className="w-4 h-4 text-muted" />
              <h2 className="text-[14px] font-semibold text-ink">Recent Stock Movements</h2>
            </div>
            <Link to="/reports" className="text-[12px] font-medium text-accent hover:text-accent-strong">
              Full Ledger
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Date</th>
                  <th className="v-th">Item</th>
                  <th className="v-th">Type</th>
                  <th className="v-th">Reference</th>
                  <th className="v-th text-right">Delta</th>
                </tr>
              </thead>
              <tbody>
                {recentMovements.map((mov) => {
                  const item = state.items.find((i) => i.id === mov.itemId);
                  const meta = movLabel[mov.type] || { label: mov.type, cls: 'v-badge-neutral' };
                  const positive = mov.qtyDelta > 0;
                  return (
                    <tr key={mov.id} className="hover:bg-paper/60">
                      <td className="v-td whitespace-nowrap text-muted text-[12px]">{formatDate(mov.date)}</td>
                      <td className="v-td font-medium text-ink max-w-[200px] truncate">{item?.name || 'Item'}</td>
                      <td className="v-td">
                        <span className={meta.cls}>{meta.label}</span>
                      </td>
                      <td className="v-td font-mono text-[12px] text-muted">{mov.reference}</td>
                      <td className="v-td text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        <span className={positive ? 'text-ok inline-flex items-center gap-0.5' : 'text-danger inline-flex items-center gap-0.5'}>
                          {positive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {positive ? `+${mov.qtyDelta}` : mov.qtyDelta}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pending Customer Payments Modal */}
      <Modal
        open={pendingModalOpen}
        onClose={() => {
          setPendingModalOpen(false);
          setCollectingId(null);
        }}
        title="Pending Customer Payments"
        subtitle={`Total pending to receive: ${formatINR(totalPendingAmount)} from ${uniquePendingCustomers} customer(s)`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-3.5">
          {collectMsg && (
            <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[12.5px] font-medium px-3.5 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> {collectMsg}
            </div>
          )}

          {pendingSales.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-muted">
              No pending customer payments. All sales invoices are paid in full!
            </div>
          ) : (
            <div className="border border-line rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="v-th">Customer</th>
                      <th className="v-th">Invoice / Date</th>
                      <th className="v-th text-right">Total</th>
                      <th className="v-th text-right">Paid</th>
                      <th className="v-th text-right">Pending Due</th>
                      <th className="v-th text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingSales.map(({ txn, paid, pending, customerName, customerPhone }) => (
                      <React.Fragment key={txn.id}>
                        <tr className="hover:bg-paper/60">
                          <td className="v-td">
                            <div className="font-medium text-ink">{customerName}</div>
                            {customerPhone && (
                              <div className="text-[11px] font-mono text-muted">{customerPhone}</div>
                            )}
                          </td>
                          <td className="v-td">
                            <div className="font-mono text-[12px] text-ink">{txn.number}</div>
                            <div className="text-[11px] text-muted">{formatDate(txn.date)}</div>
                          </td>
                          <td className="v-td text-right font-mono tabular-nums">
                            {formatINR(txn.grandTotal)}
                          </td>
                          <td className="v-td text-right font-mono text-ok tabular-nums">
                            {formatINR(paid)}
                          </td>
                          <td className="v-td text-right font-mono font-semibold text-danger tabular-nums">
                            {formatINR(pending)}
                          </td>
                          <td className="v-td text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {customerPhone && (
                                <button
                                  type="button"
                                  title="Send WhatsApp reminder"
                                  onClick={() => {
                                    const msg = `Namaste ${customerName},\nFriendly reminder from *${state.settings.companyName}* regarding pending balance for Invoice *${txn.number}* (${formatDate(txn.date)}).\n\nTotal: ${formatINR(txn.grandTotal)}\nPaid: ${formatINR(paid)}\n*Pending Due: ${formatINR(pending)}*\n\nThank you!`;
                                    window.open(buildWhatsAppUrl(customerPhone, msg), '_blank', 'noopener,noreferrer');
                                  }}
                                  className="p-1.5 rounded-lg text-ok hover:bg-ok-soft"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setCollectingId(collectingId === txn.id ? null : txn.id);
                                  setCollectAmt(String(Math.round(pending * 100) / 100));
                                }}
                                className="v-btn-accent py-1 px-2.5 text-[11.5px]"
                              >
                                Collect
                              </button>
                            </div>
                          </td>
                        </tr>
                        {collectingId === txn.id && (
                          <tr className="bg-accent-soft/40">
                            <td colSpan={6} className="px-4 py-2.5 border-b border-line">
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                <span className="text-[12px] text-ink-soft">
                                  Record payment received (₹):
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  max={pending}
                                  step="0.01"
                                  value={collectAmt}
                                  onChange={(e) => setCollectAmt(e.target.value)}
                                  className="v-input font-mono py-1 px-2 text-[12.5px] w-32"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleCollect(txn.id)}
                                  className="v-btn-primary py-1 px-3 text-[12px]"
                                >
                                  Save Payment
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Low / Out of Stock Items Modal */}
      <Modal
        open={lowStockModalOpen}
        onClose={() => setLowStockModalOpen(false)}
        title="Low / Out of Stock Items"
        subtitle={`${lowStockItems.length} item(s) at or below minimum stock level (${lowStockItems.filter((i) => getTotalStock(i) <= 0).length} out of stock)`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          {lowStockItems.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-muted">
              All items are healthy and above minimum stock levels!
            </div>
          ) : (
            <div className="border border-line rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="v-th">Item / SKU</th>
                      <th className="v-th">Category</th>
                      <th className="v-th text-right">Current</th>
                      <th className="v-th text-right">Min Stock</th>
                      <th className="v-th text-right">Shortfall</th>
                      <th className="v-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...lowStockItems]
                      .sort((a, b) => getTotalStock(a) - getTotalStock(b))
                      .map((item) => {
                        const qty = getTotalStock(item);
                        const shortfall = Math.max(0, item.minStock - qty);
                        return (
                          <tr key={item.id} className="hover:bg-paper/60">
                            <td className="v-td">
                              <div className="font-medium text-ink">{item.name}</div>
                              <div className="text-[11px] font-mono text-muted">{item.sku}</div>
                            </td>
                            <td className="v-td text-muted text-[12px]">{item.category}</td>
                            <td className="v-td text-right font-mono font-semibold tabular-nums">
                              {qty} {item.unit}
                            </td>
                            <td className="v-td text-right font-mono text-muted tabular-nums">
                              {item.minStock} {item.unit}
                            </td>
                            <td className="v-td text-right font-mono text-danger font-semibold tabular-nums">
                              -{shortfall} {item.unit}
                            </td>
                            <td className="v-td">
                              {qty <= 0 ? (
                                <span className="v-badge-danger">Out of Stock</span>
                              ) : (
                                <span className="v-badge-warn">Low Stock</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-line">
            <Link
              to="/items"
              onClick={() => setLowStockModalOpen(false)}
              className="v-btn-secondary"
            >
              Open Items & Catalog
            </Link>
            <Link
              to="/purchase-orders"
              onClick={() => setLowStockModalOpen(false)}
              className="v-btn-primary"
            >
              Create PO to Restock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Modal>

      {/* Expiring ≤ 60 Days Batches Modal */}
      <Modal
        open={expiringModalOpen}
        onClose={() => setExpiringModalOpen(false)}
        title="Expiring ≤ 60 Days & Expired Batches"
        subtitle={`${expiringBatches.length} batch(es) need attention (${expiringBatches.filter((b) => daysFromNow(b.expiryDate) < 0).length} already expired)`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          {expiringBatches.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-muted">
              No batches are expiring within the next 60 days!
            </div>
          ) : (
            <div className="border border-line rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="v-th">Batch / Item</th>
                      <th className="v-th">Godown</th>
                      <th className="v-th">Expiry Date</th>
                      <th className="v-th text-right">Qty</th>
                      <th className="v-th text-right">Batch Value</th>
                      <th className="v-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expiringBatches.map((b) => {
                      const item = state.items.find((i) => i.id === b.itemId);
                      const godown = state.godowns.find((g) => g.id === b.godownId);
                      const days = daysFromNow(b.expiryDate);
                      return (
                        <tr key={b.id} className="hover:bg-paper/60">
                          <td className="v-td">
                            <div className="font-medium text-ink">{item?.name || 'Item'}</div>
                            <div className="text-[11px] font-mono text-muted">Batch: {b.batchNo}</div>
                          </td>
                          <td className="v-td text-muted text-[12px]">{godown?.code || '—'}</td>
                          <td className="v-td text-[12px] font-medium text-ink whitespace-nowrap">
                            {formatDate(b.expiryDate)}
                          </td>
                          <td className="v-td text-right font-mono font-semibold tabular-nums">
                            {b.quantity} {item?.unit || ''}
                          </td>
                          <td className="v-td text-right font-mono tabular-nums">
                            {formatINR(b.quantity * b.purchasePrice)}
                          </td>
                          <td className="v-td">
                            {days < 0 ? (
                              <span className="v-badge-danger">Expired ({Math.abs(days)}d ago)</span>
                            ) : days <= 30 ? (
                              <span className="v-badge-danger">In {days}d</span>
                            ) : (
                              <span className="v-badge-warn">In {days}d</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Link
              to="/batches"
              onClick={() => setExpiringModalOpen(false)}
              className="v-btn-primary"
            >
              Open Batches & Expiry <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
};
