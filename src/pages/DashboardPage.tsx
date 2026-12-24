import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Clock,
  IndianRupee,
  Package,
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
  daysFromNow,
  daysSince,
  formatDate,
  formatINR,
  formatNum,
  getStockStatus,
  getTotalStock,
} from '../lib/utils';

export const DashboardPage: React.FC = () => {
  const { state } = useInventory();

  const totalUnits = state.items.reduce((s, it) => s + getTotalStock(it), 0);
  const totalValue = state.items.reduce((s, it) => s + getTotalStock(it) * it.purchasePrice, 0);
  const lowStockItems = state.items.filter((it) => getStockStatus(it) !== 'ok');
  const expiringBatches = state.batches
    .filter((b) => daysFromNow(b.expiryDate) <= 60)
    .sort((a, b) => daysFromNow(a.expiryDate) - daysFromNow(b.expiryDate));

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

  const kpis = [
    {
      label: 'Total Stock Value',
      value: formatINR(totalValue),
      sub: 'At purchase cost',
      icon: IndianRupee,
      tone: 'accent',
    },
    {
      label: 'Total Units in Stock',
      value: formatNum(totalUnits),
      sub: `${state.items.length} active SKUs across ${state.godowns.length} godowns`,
      icon: Package,
      tone: 'ok',
    },
    {
      label: 'Low / Out of Stock',
      value: String(lowStockItems.length),
      sub: `${state.items.filter((i) => getTotalStock(i) === 0).length} out of stock right now`,
      icon: AlertTriangle,
      tone: lowStockItems.length > 0 ? 'warn' : 'ok',
    },
    {
      label: 'Expiring ≤ 60 Days',
      value: String(expiringBatches.length),
      sub: `${expiringBatches.filter((b) => daysFromNow(b.expiryDate) < 0).length} expired batch(es)`,
      icon: Clock,
      tone: expiringBatches.length > 0 ? 'danger' : 'ok',
    },
  ];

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
      {/* KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="v-card p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-muted">{kpi.label}</p>
                <p className="text-[22px] font-semibold text-ink font-mono tabular-nums tracking-tight mt-1">
                  {kpi.value}
                </p>
                <p className="text-[11.5px] text-muted mt-1 truncate">{kpi.sub}</p>
              </div>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${toneStyles[kpi.tone]}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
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
    </div>
  );
};
