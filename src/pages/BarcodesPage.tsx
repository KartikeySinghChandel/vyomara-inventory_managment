import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Barcode,
  CheckSquare,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Square,
} from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { BarcodeSvg } from '../components/BarcodeSvg';
import { formatINR, getTotalStock } from '../lib/utils';

interface LabelConfig {
  selected: boolean;
  qty: number;
  customPrice: string; // empty = use item.salePrice
}

export const BarcodesPage: React.FC = () => {
  const { state, adjustStock } = useInventory();
  const [scanInput, setScanInput] = useState('');
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedGodownId, setSelectedGodownId] = useState(state.godowns[0]?.id || '');
  const [feedback, setFeedback] = useState('');

  // Per-item barcode print configuration
  const [configs, setConfigs] = useState<Record<string, LabelConfig>>({});

  const getConfig = (itemId: string): LabelConfig =>
    configs[itemId] || { selected: true, qty: 1, customPrice: '' };

  const updateConfig = (itemId: string, patch: Partial<LabelConfig>) => {
    setConfigs((prev) => {
      const current = prev[itemId] || { selected: true, qty: 1, customPrice: '' };
      return { ...prev, [itemId]: { ...current, ...patch } };
    });
  };

  const matchedItem = state.items.find(
    (i) =>
      i.barcode.toLowerCase() === scanInput.trim().toLowerCase() ||
      i.sku.toLowerCase() === scanInput.trim().toLowerCase()
  );

  const handleQuickAdjust = (delta: number) => {
    if (!matchedItem) return;
    const res = adjustStock(
      matchedItem.id,
      selectedGodownId,
      delta,
      delta > 0 ? 'Barcode quick stock-in' : 'Barcode quick stock-out'
    );
    setFeedback(
      res.ok
        ? `${delta > 0 ? 'Added' : 'Removed'} 1 ${matchedItem.unit} successfully.`
        : res.error || ''
    );
    setTimeout(() => setFeedback(''), 2500);
  };

  const filteredItems = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return state.items;
    return state.items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q)
    );
  }, [state.items, filterQuery]);

  // Bulk helpers
  const selectAll = () => {
    const next: Record<string, LabelConfig> = {};
    for (const it of state.items) {
      const cur = getConfig(it.id);
      next[it.id] = { ...cur, selected: true, qty: Math.max(1, cur.qty) };
    }
    setConfigs(next);
  };

  const clearAll = () => {
    const next: Record<string, LabelConfig> = {};
    for (const it of state.items) {
      const cur = getConfig(it.id);
      next[it.id] = { ...cur, selected: false };
    }
    setConfigs(next);
  };

  const resetPrices = () => {
    const next: Record<string, LabelConfig> = {};
    for (const it of state.items) {
      const cur = getConfig(it.id);
      next[it.id] = { ...cur, customPrice: '' };
    }
    setConfigs(next);
  };

  // Build printable label instances from selected items
  const printLabels = useMemo(() => {
    const list: {
      key: string;
      name: string;
      sku: string;
      barcode: string;
      price: number;
    }[] = [];
    for (const item of state.items) {
      const cfg = getConfig(item.id);
      if (!cfg.selected || cfg.qty <= 0) continue;
      const count = Math.min(200, Math.max(0, Math.floor(cfg.qty)));
      const priceNum =
        cfg.customPrice.trim() !== '' && Number.isFinite(Number(cfg.customPrice))
          ? Math.max(0, Number(cfg.customPrice))
          : item.salePrice;
      for (let i = 0; i < count; i++) {
        list.push({
          key: `${item.id}-${i}`,
          name: item.name,
          sku: item.sku,
          barcode: item.barcode,
          price: priceNum,
        });
      }
    }
    return list;
  }, [state.items, configs]);

  const selectedProductCount = state.items.filter(
    (it) => getConfig(it.id).selected && getConfig(it.id).qty > 0
  ).length;

  return (
    <div className="space-y-5">
      {/* Interactive Scanner Bar */}
      <div className="v-card p-5 no-print">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="v-label">Barcode / SKU Quick Scanner (USB & Keyboard-Wedge Ready)</label>
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Scan or type barcode (e.g., 8901234000011) or SKU..."
                className="v-input pl-9 font-mono"
              />
            </div>
          </div>
          <div className="w-full md:w-56">
            <label className="v-label">Target Godown</label>
            <select
              value={selectedGodownId}
              onChange={(e) => setSelectedGodownId(e.target.value)}
              className="v-input"
            >
              {state.godowns.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => window.print()}
            disabled={printLabels.length === 0}
            className="v-btn-primary"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Selected ({printLabels.length})
          </button>
        </div>

        {/* Matched Result */}
        {scanInput.trim() && (
          <div className="mt-4 pt-4 border-t border-line">
            {matchedItem ? (
              <div className="flex flex-wrap items-center justify-between gap-4 bg-accent-soft/60 border border-accent/20 rounded-xl p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Barcode className="w-4 h-4 text-accent" />
                    <span className="text-[14px] font-semibold text-ink">{matchedItem.name}</span>
                  </div>
                  <p className="text-[12px] text-muted font-mono mt-0.5">
                    SKU: {matchedItem.sku} · Barcode: {matchedItem.barcode} · Sale: {formatINR(matchedItem.salePrice)}
                  </p>
                  <p className="text-[12.5px] text-ink-soft mt-1">
                    In selected godown:{' '}
                    <strong className="font-mono">
                      {matchedItem.stockByGodown[selectedGodownId] || 0}
                    </strong>{' '}
                    {matchedItem.unit} · Total:{' '}
                    <strong className="font-mono">{getTotalStock(matchedItem)}</strong>
                  </p>
                  {feedback && <p className="text-[12px] text-ok font-medium mt-1">{feedback}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleQuickAdjust(1)} className="v-btn-accent">
                    <ArrowUp className="w-3.5 h-3.5" /> Stock In (+1)
                  </button>
                  <button onClick={() => handleQuickAdjust(-1)} className="v-btn-secondary">
                    <ArrowDown className="w-3.5 h-3.5" /> Stock Out (-1)
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-muted">
                No item found matching <span className="font-mono text-ink">{scanInput}</span>.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Per-Product Selection, Quantity & Custom Print Price Table */}
      <div className="v-card overflow-hidden no-print">
        <div className="px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-ink">
              Select Products, Print Quantity & Label Price
            </h2>
            <p className="text-[12px] text-muted">
              Choose which products to print, set exact number of barcodes, and optionally override the printed amount (₹).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter product..."
                className="v-input pl-8 py-1.5 text-[12px] w-44"
              />
            </div>
            <button onClick={selectAll} className="v-btn-secondary py-1.5 px-2.5 text-[12px]">
              Select All
            </button>
            <button onClick={clearAll} className="v-btn-secondary py-1.5 px-2.5 text-[12px]">
              Clear All
            </button>
            <button
              onClick={resetPrices}
              title="Reset all custom prices back to default sale price"
              className="v-btn-ghost py-1.5 px-2 text-[12px] text-muted"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Prices
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-paper z-10">
              <tr>
                <th className="v-th w-10">Print</th>
                <th className="v-th">Product / SKU</th>
                <th className="v-th text-right">Stock</th>
                <th className="v-th">Barcode Qty</th>
                <th className="v-th">Label Price (₹)</th>
                <th className="v-th text-right">Quick Fill</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const cfg = getConfig(item.id);
                const stock = getTotalStock(item);
                return (
                  <tr
                    key={item.id}
                    className={cfg.selected ? 'bg-accent-soft/20 hover:bg-accent-soft/35' : 'hover:bg-paper/60 opacity-75'}
                  >
                    <td className="v-td py-2.5">
                      <button
                        type="button"
                        onClick={() => updateConfig(item.id, { selected: !cfg.selected })}
                        className="p-0.5 text-accent"
                        aria-label={`Toggle ${item.name}`}
                      >
                        {cfg.selected ? (
                          <CheckSquare className="w-4 h-4 text-accent" />
                        ) : (
                          <Square className="w-4 h-4 text-muted" />
                        )}
                      </button>
                    </td>
                    <td className="v-td py-2.5">
                      <div className="font-medium text-ink text-[13px]">{item.name}</div>
                      <div className="text-[11px] font-mono text-muted">
                        {item.sku} · {item.barcode}
                      </div>
                    </td>
                    <td className="v-td py-2.5 text-right font-mono text-[12px] text-muted tabular-nums whitespace-nowrap">
                      {stock} {item.unit}
                    </td>
                    <td className="v-td py-2.5">
                      <div className="inline-flex items-center border border-line-strong rounded-lg bg-surface overflow-hidden">
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig(item.id, {
                              qty: Math.max(0, cfg.qty - 1),
                              selected: cfg.qty - 1 > 0,
                            })
                          }
                          className="px-2 py-1.5 hover:bg-well text-ink-soft"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          max="200"
                          value={cfg.qty}
                          onChange={(e) => {
                            const val = Math.max(0, Math.min(200, Number(e.target.value) || 0));
                            updateConfig(item.id, { qty: val, selected: val > 0 });
                          }}
                          className="w-12 text-center font-mono text-[12.5px] font-semibold text-ink focus:outline-none py-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateConfig(item.id, {
                              qty: Math.min(200, cfg.qty + 1),
                              selected: true,
                            })
                          }
                          className="px-2 py-1.5 hover:bg-well text-ink-soft"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="v-td py-2.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={cfg.customPrice}
                          onChange={(e) =>
                            updateConfig(item.id, { customPrice: e.target.value })
                          }
                          placeholder={String(item.salePrice)}
                          className="v-input font-mono py-1 px-2 text-[12.5px] w-28"
                        />
                        {cfg.customPrice && (
                          <span className="text-[10.5px] text-accent font-medium">Custom</span>
                        )}
                      </div>
                    </td>
                    <td className="v-td py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={stock <= 0}
                        onClick={() =>
                          updateConfig(item.id, {
                            selected: stock > 0,
                            qty: Math.min(200, stock),
                          })
                        }
                        className="text-[11.5px] font-medium text-accent hover:underline disabled:opacity-40 disabled:no-underline"
                      >
                        Match Stock ({stock})
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-2.5 bg-paper/70 border-t border-line flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="text-muted">
            Selected: <strong className="font-mono text-ink">{selectedProductCount}</strong> product(s) ·{' '}
            <strong className="font-mono text-ink">{printLabels.length}</strong> total barcode label(s)
          </span>
          <button
            onClick={() => window.print()}
            disabled={printLabels.length === 0}
            className="text-accent font-medium hover:underline disabled:opacity-40"
          >
            Print Preview Below →
          </button>
        </div>
      </div>

      {/* Printable Label Grid */}
      {printLabels.length === 0 ? (
        <div className="v-card p-10 text-center text-[13px] text-muted no-print">
          No barcodes selected. Tick one or more products above and set their print quantity.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {printLabels.map((lbl) => (
            <div
              key={lbl.key}
              onClick={() => setScanInput(lbl.barcode)}
              className="v-card p-3.5 flex flex-col items-center text-center cursor-pointer hover:border-accent/60 transition break-inside-avoid"
            >
              <div className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                {state.settings.companyName}
              </div>
              <div className="text-[12.5px] font-semibold text-ink truncate w-full mt-0.5">
                {lbl.name}
              </div>
              <div className="mt-2 bg-white">
                <BarcodeSvg value={lbl.barcode} height={42} width={1.45} fontSize={10.5} />
              </div>
              <div className="flex items-center justify-between w-full mt-1.5 pt-1.5 border-t border-line text-[11px] font-mono">
                <span className="text-muted">{lbl.sku}</span>
                <span className="font-semibold text-ink">{formatINR(lbl.price)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
