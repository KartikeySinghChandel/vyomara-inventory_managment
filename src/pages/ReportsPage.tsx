import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import {
  daysSince,
  downloadCSV,
  formatDate,
  formatINR,
  formatNum,
  getStockStatus,
  getTotalStock,
} from '../lib/utils';

type ReportTab = 'summary' | 'ageing' | 'velocity' | 'low_stock' | 'ledger';

export const ReportsPage: React.FC = () => {
  const { state } = useInventory();
  const [tab, setTab] = useState<ReportTab>('summary');

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'summary', label: 'Stock Summary' },
    { id: 'ageing', label: 'Stock Ageing' },
    { id: 'velocity', label: 'Fast vs Slow-Moving' },
    { id: 'low_stock', label: 'Low Stock Report' },
    { id: 'ledger', label: 'Movement Ledger' },
  ];

  const handleExport = () => {
    if (tab === 'summary') {
      downloadCSV(
        'stock-summary.csv',
        ['SKU', 'Item', 'Category', 'Qty', 'Unit', 'Purchase Rate', 'Stock Value'],
        state.items.map((i) => {
          const qty = getTotalStock(i);
          return [i.sku, i.name, i.category, qty, i.unit, i.purchasePrice, qty * i.purchasePrice];
        })
      );
    } else if (tab === 'ageing') {
      downloadCSV(
        'stock-ageing.csv',
        ['SKU', 'Item', 'Days Since Last Sale', 'Bucket', 'Qty', 'Tied-Up Value'],
        state.items.map((i) => {
          const d = daysSince(i.lastSoldAt);
          const bucket = d <= 30 ? '0-30 Days' : d <= 60 ? '31-60 Days' : d <= 90 ? '61-90 Days' : '90+ Days';
          const qty = getTotalStock(i);
          return [i.sku, i.name, d, bucket, qty, qty * i.purchasePrice];
        })
      );
    } else if (tab === 'velocity') {
      downloadCSV(
        'fast-slow-moving.csv',
        ['SKU', 'Item', 'Days Since Sale', 'Velocity', 'Stock Qty', 'Value'],
        state.items.map((i) => {
          const d = daysSince(i.lastSoldAt);
          const vel = d <= 14 ? 'Fast-Moving' : d <= 45 ? 'Steady' : 'Slow-Moving';
          const qty = getTotalStock(i);
          return [i.sku, i.name, d, vel, qty, qty * i.purchasePrice];
        })
      );
    } else if (tab === 'low_stock') {
      const low = state.items.filter((i) => getStockStatus(i) !== 'ok');
      downloadCSV(
        'low-stock-report.csv',
        ['SKU', 'Item', 'Current Stock', 'Min Stock', 'Shortfall', 'Suggested Order Cost'],
        low.map((i) => {
          const qty = getTotalStock(i);
          const need = Math.max(0, i.minStock * 2 - qty);
          return [i.sku, i.name, qty, i.minStock, Math.max(0, i.minStock - qty), need * i.purchasePrice];
        })
      );
    } else {
      downloadCSV(
        'stock-movement-ledger.csv',
        ['Date', 'Type', 'Item', 'Godown', 'Delta', 'Balance After', 'Reference', 'Note'],
        state.movements.map((m) => [
          m.date,
          m.type,
          state.items.find((i) => i.id === m.itemId)?.name || '',
          state.godowns.find((g) => g.id === m.godownId)?.name || '',
          m.qtyDelta,
          m.balanceAfter,
          m.reference,
          m.note || '',
        ])
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-lg bg-well p-1 gap-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition whitespace-nowrap ${
                tab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button onClick={handleExport} className="v-btn-secondary">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="v-card overflow-hidden">
        <div className="overflow-x-auto">
          {tab === 'summary' && (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">SKU</th>
                  <th className="v-th">Item</th>
                  <th className="v-th">Category</th>
                  {state.godowns.map((g) => (
                    <th key={g.id} className="v-th text-right">{g.code}</th>
                  ))}
                  <th className="v-th text-right">Total Qty</th>
                  <th className="v-th text-right">Stock Value</th>
                </tr>
              </thead>
              <tbody>
                {state.items.map((i) => {
                  const qty = getTotalStock(i);
                  return (
                    <tr key={i.id} className="hover:bg-paper/60">
                      <td className="v-td font-mono text-[12px] text-muted">{i.sku}</td>
                      <td className="v-td font-medium text-ink">{i.name}</td>
                      <td className="v-td text-muted">{i.category}</td>
                      {state.godowns.map((g) => (
                        <td key={g.id} className="v-td text-right font-mono tabular-nums text-muted">
                          {i.stockByGodown[g.id] || 0}
                        </td>
                      ))}
                      <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                        {formatNum(qty)}
                      </td>
                      <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                        {formatINR(qty * i.purchasePrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'ageing' && (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Item / SKU</th>
                  <th className="v-th">Last Sold</th>
                  <th className="v-th text-right">Age (Days)</th>
                  <th className="v-th">Ageing Bucket</th>
                  <th className="v-th text-right">Qty</th>
                  <th className="v-th text-right">Tied-Up Value</th>
                </tr>
              </thead>
              <tbody>
                {[...state.items]
                  .sort((a, b) => daysSince(b.lastSoldAt) - daysSince(a.lastSoldAt))
                  .map((i) => {
                    const age = daysSince(i.lastSoldAt);
                    const qty = getTotalStock(i);
                    const bucket =
                      age <= 30
                        ? { label: '0–30 Days', cls: 'v-badge-ok' }
                        : age <= 60
                        ? { label: '31–60 Days', cls: 'v-badge-accent' }
                        : age <= 90
                        ? { label: '61–90 Days', cls: 'v-badge-warn' }
                        : { label: '90+ Days (Dead Risk)', cls: 'v-badge-danger' };
                    return (
                      <tr key={i.id} className="hover:bg-paper/60">
                        <td className="v-td">
                          <div className="font-medium text-ink">{i.name}</div>
                          <div className="text-[11px] font-mono text-muted">{i.sku}</div>
                        </td>
                        <td className="v-td text-muted text-[12px]">{formatDate(i.lastSoldAt)}</td>
                        <td className="v-td text-right font-mono tabular-nums">{age}d</td>
                        <td className="v-td">
                          <span className={bucket.cls}>{bucket.label}</span>
                        </td>
                        <td className="v-td text-right font-mono tabular-nums">{qty}</td>
                        <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                          {formatINR(qty * i.purchasePrice)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'velocity' && (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Item / SKU</th>
                  <th className="v-th">Velocity Class</th>
                  <th className="v-th text-right">Days Since Sale</th>
                  <th className="v-th text-right">Stock Qty</th>
                  <th className="v-th text-right">Sale Price</th>
                  <th className="v-th text-right">Inventory Value</th>
                </tr>
              </thead>
              <tbody>
                {[...state.items]
                  .sort((a, b) => daysSince(a.lastSoldAt) - daysSince(b.lastSoldAt))
                  .map((i) => {
                    const age = daysSince(i.lastSoldAt);
                    const qty = getTotalStock(i);
                    const cls =
                      age <= 14
                        ? { label: 'Fast-Moving', badge: 'v-badge-ok' }
                        : age <= 45
                        ? { label: 'Steady', badge: 'v-badge-accent' }
                        : { label: 'Slow-Moving', badge: 'v-badge-warn' };
                    return (
                      <tr key={i.id} className="hover:bg-paper/60">
                        <td className="v-td">
                          <div className="font-medium text-ink">{i.name}</div>
                          <div className="text-[11px] font-mono text-muted">{i.sku}</div>
                        </td>
                        <td className="v-td">
                          <span className={cls.badge}>{cls.label}</span>
                        </td>
                        <td className="v-td text-right font-mono tabular-nums">{age}d</td>
                        <td className="v-td text-right font-mono tabular-nums">{qty}</td>
                        <td className="v-td text-right font-mono tabular-nums">{formatINR(i.salePrice)}</td>
                        <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                          {formatINR(qty * i.purchasePrice)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'low_stock' && (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Item / SKU</th>
                  <th className="v-th text-right">Current</th>
                  <th className="v-th text-right">Min Level</th>
                  <th className="v-th text-right">Suggested Reorder</th>
                  <th className="v-th text-right">Est. Reorder Cost</th>
                  <th className="v-th">Urgency</th>
                </tr>
              </thead>
              <tbody>
                {state.items
                  .filter((i) => getStockStatus(i) !== 'ok')
                  .map((i) => {
                    const qty = getTotalStock(i);
                    const reorder = Math.max(0, i.minStock * 2 - qty);
                    return (
                      <tr key={i.id} className="hover:bg-paper/60">
                        <td className="v-td">
                          <div className="font-medium text-ink">{i.name}</div>
                          <div className="text-[11px] font-mono text-muted">{i.sku}</div>
                        </td>
                        <td className="v-td text-right font-mono font-semibold tabular-nums">
                          {qty} {i.unit}
                        </td>
                        <td className="v-td text-right font-mono text-muted tabular-nums">{i.minStock}</td>
                        <td className="v-td text-right font-mono font-semibold text-accent tabular-nums">
                          +{reorder} {i.unit}
                        </td>
                        <td className="v-td text-right font-mono tabular-nums">
                          {formatINR(reorder * i.purchasePrice)}
                        </td>
                        <td className="v-td">
                          {qty <= 0 ? (
                            <span className="v-badge-danger">Critical (Out)</span>
                          ) : (
                            <span className="v-badge-warn">Reorder Soon</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}

          {tab === 'ledger' && (
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Date</th>
                  <th className="v-th">Type</th>
                  <th className="v-th">Item</th>
                  <th className="v-th">Godown</th>
                  <th className="v-th">Reference</th>
                  <th className="v-th text-right">Delta</th>
                  <th className="v-th text-right">Balance</th>
                  <th className="v-th">Note</th>
                </tr>
              </thead>
              <tbody>
                {state.movements.map((m) => {
                  const it = state.items.find((x) => x.id === m.itemId);
                  const g = state.godowns.find((x) => x.id === m.godownId);
                  return (
                    <tr key={m.id} className="hover:bg-paper/60">
                      <td className="v-td text-muted text-[12px] whitespace-nowrap">{formatDate(m.date)}</td>
                      <td className="v-td">
                        <span className="v-badge-neutral capitalize">{m.type.replace('_', ' ')}</span>
                      </td>
                      <td className="v-td font-medium text-ink">{it?.name || '—'}</td>
                      <td className="v-td text-muted">{g?.code || '—'}</td>
                      <td className="v-td font-mono text-[12px] text-muted">{m.reference}</td>
                      <td className={`v-td text-right font-mono font-semibold tabular-nums ${m.qtyDelta > 0 ? 'text-ok' : 'text-danger'}`}>
                        {m.qtyDelta > 0 ? `+${m.qtyDelta}` : m.qtyDelta}
                      </td>
                      <td className="v-td text-right font-mono tabular-nums">{m.balanceAfter}</td>
                      <td className="v-td text-muted text-[12px]">{m.note || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
