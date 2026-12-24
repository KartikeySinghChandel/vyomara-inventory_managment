import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Barcode, Printer, Search } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { BarcodeSvg } from '../components/BarcodeSvg';
import { formatINR, getTotalStock } from '../lib/utils';

export const BarcodesPage: React.FC = () => {
  const { state, adjustStock } = useInventory();
  const [scanInput, setScanInput] = useState('');
  const [selectedGodownId, setSelectedGodownId] = useState(state.godowns[0]?.id || '');
  const [feedback, setFeedback] = useState('');
  const [copies, setCopies] = useState(1);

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
    setFeedback(res.ok ? `${delta > 0 ? 'Added' : 'Removed'} 1 ${matchedItem.unit} successfully.` : res.error || '');
    setTimeout(() => setFeedback(''), 2500);
  };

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
                autoFocus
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
          <button onClick={() => window.print()} className="v-btn-primary">
            <Printer className="w-3.5 h-3.5" /> Print Label Sheet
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
                    SKU: {matchedItem.sku} · Barcode: {matchedItem.barcode} · MRP/Sale: {formatINR(matchedItem.salePrice)}
                  </p>
                  <p className="text-[12.5px] text-ink-soft mt-1">
                    In selected godown:{' '}
                    <strong className="font-mono">{matchedItem.stockByGodown[selectedGodownId] || 0}</strong>{' '}
                    {matchedItem.unit} · Total: <strong className="font-mono">{getTotalStock(matchedItem)}</strong>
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

      {/* Label Controls */}
      <div className="flex items-center justify-between no-print">
        <p className="text-[13px] text-muted">
          Scannable Code128 labels ready for thermal or A4 sticker sheets.
        </p>
        <div className="flex items-center gap-2 text-[12.5px]">
          <span className="text-muted">Copies per item:</span>
          <select
            value={copies}
            onChange={(e) => setCopies(Number(e.target.value))}
            className="v-input w-auto py-1 font-mono"
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </div>
      </div>

      {/* Printable Label Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {state.items.flatMap((item) =>
          Array.from({ length: copies }).map((_, cIdx) => (
            <div
              key={`${item.id}-${cIdx}`}
              onClick={() => setScanInput(item.barcode)}
              className="v-card p-3.5 flex flex-col items-center text-center cursor-pointer hover:border-accent/60 transition"
            >
              <div className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                {state.settings.companyName}
              </div>
              <div className="text-[12.5px] font-semibold text-ink truncate w-full mt-0.5">
                {item.name}
              </div>
              <div className="mt-2 bg-white">
                <BarcodeSvg value={item.barcode} height={42} width={1.45} fontSize={10.5} />
              </div>
              <div className="flex items-center justify-between w-full mt-1.5 pt-1.5 border-t border-line text-[11px] font-mono">
                <span className="text-muted">{item.sku}</span>
                <span className="font-semibold text-ink">{formatINR(item.salePrice)}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
