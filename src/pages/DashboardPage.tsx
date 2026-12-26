import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  MessageCircle,
  Package,
  TrendingUp,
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
  const [payableModalOpen, setPayableModalOpen] = useState(false);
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
  const openPOs = (state.purchaseOrders || []).filter(
    (p) => p.status !== 'converted' && p.status !== 'rejected'
  ).length;

  const mapPending = (type: 'sale' | 'purchase') =>
    state.transactions
      .filter((t) => t.type === type)
      .map((t) => {
        const paid =
          t.amountPaid !== undefined
            ? t.amountPaid
            : t.paymentStatus === 'paid'
            ? t.grandTotal
            : 0;
        const pending = Math.max(0, t.grandTotal - paid);
        const savedParty = state.parties.find((p) => p.id === t.partyId);
        const partyName =
          t.partyName || savedParty?.name || (type === 'sale' ? 'Walk-in Customer' : 'Supplier');
        const partyPhone = t.partyPhone || savedParty?.phone || '';
        return { txn: t, paid, pending, partyName, partyPhone };
      })
      .filter((r) => r.pending > 0.01);

  const pendingSales = mapPending('sale');
  const pendingPurchases = mapPending('purchase');

  const totalReceivable = pendingSales.reduce((s, r) => s + r.pending, 0);
  const totalPayable = pendingPurchases.reduce((s, r) => s + r.pending, 0);
  const totalSalesAmount = state.transactions
    .filter((t) => t.type === 'sale')
    .reduce((s, t) => s + t.grandTotal, 0);

  const uniqueReceivableCount = new Set(pendingSales.map((r) => r.partyName.toLowerCase())).size;
  const uniquePayableCount = new Set(pendingPurchases.map((r) => r.partyName.toLowerCase())).size;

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
    return { name: g.code, fullName: g.name, value: Math.round(val) };
  });

  const fastMoving = state.items.filter((i) => daysSince(i.lastSoldAt) <= 14).length;
  const steadyMoving = state.items.filter(
    (i) => daysSince(i.lastSoldAt) > 14 && daysSince(i.lastSoldAt) <= 45
  ).length;
  const slowMoving = state.items.filter((i) => daysSince(i.lastSoldAt) > 45).length;

  const recentMovements = state.movements.slice(0, 7);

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

  const renderPendingTable = (
    rows: ReturnType<typeof mapPending>,
    mode: 'receive' | 'pay'
  ) => (
    <div className="space-y-3.5">
      {collectMsg && (
        <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[12.5px] font-medium px-3.5 py-2 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {collectMsg}
        </div>
      )}
      {rows.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-muted">
          {mode === 'receive'
            ? 'No pending customer payments. All sales invoices are paid!'
            : 'No pending supplier payments. All purchase bills are settled!'}
        </div>
      ) : (
        <div className="border border-line rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">{mode === 'receive' ? 'Customer' : 'Supplier'}</th>
                  <th className="v-th">Bill / Date</th>
                  <th className="v-th text-right">Total</th>
                  <th className="v-th text-right">Paid</th>
                  <th className="v-th text-right">Pending Due</th>
                  <th className="v-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ txn, paid, pending, partyName, partyPhone }) => (
                  <React.Fragment key={txn.id}>
                    <tr className="hover:bg-paper/60">
                      <td className="v-td">
                        <div className="font-medium text-ink">{partyName}</div>
                        {partyPhone && (
                          <div className="text-[11px] font-mono text-muted">{partyPhone}</div>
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
                          {mode === 'receive' && partyPhone && (
                            <button
                              type="button"
                              title="Send WhatsApp reminder"
                              onClick={() => {
                                const msg = `Namaste ${partyName},\nFriendly reminder from *${state.settings.companyName}* for pending balance on Invoice *${txn.number}* (${formatDate(txn.date)}).\n\nTotal: ${formatINR(txn.grandTotal)}\nPaid: ${formatINR(paid)}\n*Pending Due: ${formatINR(pending)}*\n\nThank you!`;
                                window.open(buildWhatsAppUrl(partyPhone, msg), '_blank', 'noopener,noreferrer');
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
                            {mode === 'receive' ? 'Collect' : 'Pay'}
                          </button>
                        </div>
                      </td>
                    </tr>
                    {collectingId === txn.id && (
                      <tr className="bg-accent-soft/40">
                        <td colSpan={6} className="px-4 py-2.5 border-b border-line">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <span className="text-[12px] text-ink-soft">
                              Record payment (₹):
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
  );

  return (
    <div className="space-y-5">
      {/* VYAPAR SIGNATURE TOP ROW: Total Receivable | Total Payable | Total Sale */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setPendingModalOpen(true)}
          className="v-card p-5 text-left hover:border-ok/50 hover:shadow-pop transition cursor-pointer group border-l-4 border-l-ok"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-medium text-muted flex items-center gap-1.5">
                <ArrowDownLeft className="w-4 h-4 text-ok" />
                Total Receivable
                <span className="text-[11px] text-muted font-normal">(You’ll Get)</span>
              </p>
              <p className="text-[26px] font-semibold font-mono text-ink tabular-nums tracking-tight mt-1.5">
                {formatINR(totalReceivable)}
              </p>
              <p className="text-[12px] text-muted mt-1 flex items-center gap-1">
                {uniqueReceivableCount > 0
                  ? `${uniqueReceivableCount} customer(s) pending · Click to view`
                  : 'All invoices paid in full'}
                <ArrowRight className="w-3 h-3 text-ok opacity-0 group-hover:opacity-100 transition" />
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-ok-soft text-ok flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setPayableModalOpen(true)}
          className="v-card p-5 text-left hover:border-danger/50 hover:shadow-pop transition cursor-pointer group border-l-4 border-l-danger"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-medium text-muted flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4 text-danger" />
                Total Payable
                <span className="text-[11px] text-muted font-normal">(You’ll Pay)</span>
              </p>
              <p className="text-[26px] font-semibold font-mono text-ink tabular-nums tracking-tight mt-1.5">
                {formatINR(totalPayable)}
              </p>
              <p className="text-[12px] text-muted mt-1 flex items-center gap-1">
                {uniquePayableCount > 0
                  ? `${uniquePayableCount} supplier(s) pending · Click to view`
                  : 'All supplier bills settled'}
                <ArrowRight className="w-3 h-3 text-danger opacity-0 group-hover:opacity-100 transition" />
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-danger-soft text-danger flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
        </button>

        <Link
          to="/transactions"
          className="v-card p-5 text-left hover:border-accent/50 hover:shadow-pop transition group border-l-4 border-l-accent"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12.5px] font-medium text-muted flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-accent" />
                Total Sales
              </p>
              <p className="text-[26px] font-semibold font-mono text-ink tabular-nums tracking-tight mt-1.5">
                {formatINR(totalSalesAmount)}
              </p>
              <p className="text-[12px] text-muted mt-1 flex items-center gap-1">
                {state.transactions.filter((t) => t.type === 'sale').length} invoice(s) recorded
                <ArrowRight className="w-3 h-3 text-accent opacity-0 group-hover:opacity-100 transition" />
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </Link>
      </div>

      {/* INVENTORY SUMMARY STRIP (Clickable cards like Vyapar!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link to="/items" className="v-card p-4 flex items-center justify-between gap-3 hover:border-line-strong transition">
          <div>
            <p className="text-[11.5px] font-medium text-muted">Stock Value</p>
            <p className="text-[19px] font-semibold font-mono text-ink tabular-nums mt-0.5">
              {formatINR(totalValue)}
            </p>
            <p className="text-[11px] text-muted mt-0.5">{formatNum(totalUnits)} units · {state.items.length} SKUs</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setLowStockModalOpen(true)}
          className="v-card p-4 flex items-center justify-between gap-3 text-left hover:border-warn/50 hover:shadow-pop transition cursor-pointer group"
        >
          <div>
            <p className="text-[11.5px] font-medium text-muted flex items-center gap-1">
              Low / Out of Stock
              <ArrowRight className="w-3 h-3 text-warn opacity-0 group-hover:opacity-100 transition" />
            </p>
            <p className="text-[19px] font-semibold font-mono text-ink tabular-nums mt-0.5">
              {lowStockItems.length}
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              {state.items.filter((i) => getTotalStock(i) === 0).length} out of stock · Click for list
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${lowStockItems.length > 0 ? 'bg-warn-soft text-warn' : 'bg-ok-soft text-ok'}`}>
            <AlertTriangle className="w-4 h-4" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setExpiringModalOpen(true)}
          className="v-card p-4 flex items-center justify-between gap-3 text-left hover:border-danger/50 hover:shadow-pop transition cursor-pointer group"
        >
          <div>
            <p className="text-[11.5px] font-medium text-muted flex items-center gap-1">
              Expiring ≤ 60 Days
              <ArrowRight className="w-3 h-3 text-danger opacity-0 group-hover:opacity-100 transition" />
            </p>
            <p className="text-[19px] font-semibold font-mono text-ink tabular-nums mt-0.5">
              {expiringBatches.length}
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              {expiringBatches.filter((b) => daysFromNow(b.expiryDate) < 0).length} expired · Click for list
            </p>
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${expiringBatches.length > 0 ? 'bg-danger-soft text-danger' : 'bg-ok-soft text-ok'}`}>
            <Clock className="w-4 h-4" />
          </div>
        </button>

        <Link to="/purchase-orders" className="v-card p-4 flex items-center justify-between gap-3 hover:border-line-strong transition">
          <div>
            <p className="text-[11.5px] font-medium text-muted">Open Purchase Orders</p>
            <p className="text-[19px] font-semibold font-mono text-ink tabular-nums mt-0.5">
              {openPOs}
            </p>
            <p className="text-[11px] text-muted mt-0.5">Pending distributor confirmation</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-well text-ink-soft flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
        </Link>
      </div>

      {/* Charts Row */}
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
          <div className="h-[230px]">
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
            <p className="text-[12px] text-muted mt-0.5">Fast vs slow-moving SKU breakdown</p>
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

          <Link
            to="/reports"
            className="mt-5 pt-4 border-t border-line text-[12px] font-medium text-accent hover:text-accent-strong inline-flex items-center gap-1"
          >
            Open Stock Ageing Report <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Bottom Recent Stock Movements */}
      <div className="v-card overflow-hidden">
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
                    <td className="v-td font-medium text-ink max-w-[260px] truncate">{item?.name || 'Item'}</td>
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

      {/* Modals */}
      <Modal
        open={pendingModalOpen}
        onClose={() => {
          setPendingModalOpen(false);
          setCollectingId(null);
        }}
        title="Total Receivable — Pending Customer Payments"
        subtitle={`Total to receive: ${formatINR(totalReceivable)} from ${uniqueReceivableCount} customer(s)`}
        maxWidth="max-w-3xl"
      >
        {renderPendingTable(pendingSales, 'receive')}
      </Modal>

      <Modal
        open={payableModalOpen}
        onClose={() => {
          setPayableModalOpen(false);
          setCollectingId(null);
        }}
        title="Total Payable — Pending Supplier Bills"
        subtitle={`Total to pay: ${formatINR(totalPayable)} to ${uniquePayableCount} supplier(s)`}
        maxWidth="max-w-3xl"
      >
        {renderPendingTable(pendingPurchases, 'pay')}
      </Modal>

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
            <Link to="/items" onClick={() => setLowStockModalOpen(false)} className="v-btn-secondary">
              Open Items & Catalog
            </Link>
            <Link to="/purchase-orders" onClick={() => setLowStockModalOpen(false)} className="v-btn-primary">
              Create PO to Restock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Modal>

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
            <Link to="/batches" onClick={() => setExpiringModalOpen(false)} className="v-btn-primary">
              Open Batches & Expiry <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
};
