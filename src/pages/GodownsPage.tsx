import React, { useState } from 'react';
import { ArrowLeftRight, MapPin, Plus, User, Warehouse } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { formatDate, formatINR, formatNum, todayISO } from '../lib/utils';
import { Modal } from '../components/Modal';

export const GodownsPage: React.FC = () => {
  const { state, addGodown, createTransfer } = useInventory();
  const [gdnOpen, setGdnOpen] = useState(false);
  const [trfOpen, setTrfOpen] = useState(false);
  const [trfError, setTrfError] = useState('');

  const [gForm, setGForm] = useState({
    code: `GDN-0${state.godowns.length + 1}`,
    name: '',
    location: '',
    manager: '',
    phone: '',
    capacityUnits: '3000',
  });

  const [trfForm, setTrfForm] = useState({
    fromGodownId: state.godowns[0]?.id || '',
    toGodownId: state.godowns[1]?.id || state.godowns[0]?.id || '',
    date: todayISO(),
    itemId: state.items[0]?.id || '',
    qty: '1',
    notes: '',
  });

  const handleAddGodown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gForm.name.trim()) return;
    addGodown({
      code: gForm.code.trim(),
      name: gForm.name.trim(),
      location: gForm.location.trim(),
      manager: gForm.manager.trim(),
      phone: gForm.phone.trim(),
      capacityUnits: Number(gForm.capacityUnits) || 1000,
    });
    setGdnOpen(false);
    setGForm({
      code: `GDN-0${state.godowns.length + 2}`,
      name: '',
      location: '',
      manager: '',
      phone: '',
      capacityUnits: '3000',
    });
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setTrfError('');
    const res = createTransfer({
      fromGodownId: trfForm.fromGodownId,
      toGodownId: trfForm.toGodownId,
      date: trfForm.date,
      lines: [{ itemId: trfForm.itemId, qty: Number(trfForm.qty) || 0 }],
      notes: trfForm.notes,
    });
    if (!res.ok) {
      setTrfError(res.error || 'Transfer failed.');
      return;
    }
    setTrfOpen(false);
    setTrfForm((f) => ({ ...f, qty: '1', notes: '' }));
  };

  const selectedItemAvail =
    state.items.find((i) => i.id === trfForm.itemId)?.stockByGodown[trfForm.fromGodownId] || 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          Track location-wise balances and move stock atomically between warehouses.
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setTrfError('');
              setTrfOpen(true);
            }}
            className="v-btn-accent"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Stock
          </button>
          <button onClick={() => setGdnOpen(true)} className="v-btn-primary">
            <Plus className="w-3.5 h-3.5" /> Add Godown
          </button>
        </div>
      </div>

      {/* Godown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.godowns.map((g) => {
          const skuCount = state.items.filter((i) => (i.stockByGodown[g.id] || 0) > 0).length;
          const totalUnits = state.items.reduce((s, i) => s + (i.stockByGodown[g.id] || 0), 0);
          const totalValue = state.items.reduce(
            (s, i) => s + (i.stockByGodown[g.id] || 0) * i.purchasePrice,
            0
          );
          const pct = Math.min(100, Math.round((totalUnits / Math.max(g.capacityUnits, 1)) * 100));

          return (
            <div key={g.id} className="v-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Warehouse className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-[14px] font-semibold text-ink truncate">{g.name}</h3>
                    </div>
                    <p className="text-[11.5px] font-mono text-muted">{g.code}</p>
                  </div>
                </div>
                {g.isDefault && <span className="v-badge-accent">Default</span>}
              </div>

              <div className="space-y-1.5 text-[12.5px] text-ink-soft">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">{g.location || '—'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">
                    {g.manager || 'Unassigned'} {g.phone ? `· ${g.phone}` : ''}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line">
                <div>
                  <p className="text-[11px] text-muted">SKUs</p>
                  <p className="text-[15px] font-semibold font-mono text-ink tabular-nums">{skuCount}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Units</p>
                  <p className="text-[15px] font-semibold font-mono text-ink tabular-nums">{formatNum(totalUnits)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted">Value</p>
                  <p className="text-[13.5px] font-semibold font-mono text-ink tabular-nums truncate">
                    {formatINR(totalValue)}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-muted mb-1">
                  <span>Capacity utilization</span>
                  <span className="font-mono">{pct}% of {formatNum(g.capacityUnits)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-well overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transfer History */}
      <div className="v-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h2 className="text-[14px] font-semibold text-ink">Godown Transfer History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="v-th">Transfer #</th>
                <th className="v-th">Date</th>
                <th className="v-th">From</th>
                <th className="v-th">To</th>
                <th className="v-th">Items Moved</th>
                <th className="v-th">Notes</th>
              </tr>
            </thead>
            <tbody>
              {state.transfers.map((trf) => {
                const fromG = state.godowns.find((g) => g.id === trf.fromGodownId);
                const toG = state.godowns.find((g) => g.id === trf.toGodownId);
                return (
                  <tr key={trf.id} className="hover:bg-paper/60">
                    <td className="v-td font-mono font-medium text-ink">{trf.number}</td>
                    <td className="v-td text-muted text-[12px]">{formatDate(trf.date)}</td>
                    <td className="v-td">{fromG?.name || '—'}</td>
                    <td className="v-td">{toG?.name || '—'}</td>
                    <td className="v-td">
                      {trf.lines.map((l, idx) => {
                        const it = state.items.find((x) => x.id === l.itemId);
                        return (
                          <div key={idx} className="text-[12.5px]">
                            <span className="font-medium text-ink">{it?.name || 'Item'}</span>{' '}
                            <span className="font-mono text-muted">× {l.qty}</span>
                          </div>
                        );
                      })}
                    </td>
                    <td className="v-td text-muted">{trf.notes || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Godown Modal */}
      <Modal open={gdnOpen} onClose={() => setGdnOpen(false)} title="Add New Godown / Warehouse" maxWidth="max-w-md">
        <form onSubmit={handleAddGodown} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">Godown Code</label>
              <input value={gForm.code} onChange={(e) => setGForm({ ...gForm, code: e.target.value })} className="v-input font-mono" required />
            </div>
            <div>
              <label className="v-label">Capacity (Units)</label>
              <input type="number" value={gForm.capacityUnits} onChange={(e) => setGForm({ ...gForm, capacityUnits: e.target.value })} className="v-input font-mono" />
            </div>
          </div>
          <div>
            <label className="v-label">Godown Name *</label>
            <input required value={gForm.name} onChange={(e) => setGForm({ ...gForm, name: e.target.value })} placeholder="e.g., Nashik Distribution Center" className="v-input" />
          </div>
          <div>
            <label className="v-label">Location / Address</label>
            <input value={gForm.location} onChange={(e) => setGForm({ ...gForm, location: e.target.value })} className="v-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">Manager</label>
              <input value={gForm.manager} onChange={(e) => setGForm({ ...gForm, manager: e.target.value })} className="v-input" />
            </div>
            <div>
              <label className="v-label">Phone</label>
              <input value={gForm.phone} onChange={(e) => setGForm({ ...gForm, phone: e.target.value })} className="v-input font-mono" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setGdnOpen(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-primary">Create Godown</button>
          </div>
        </form>
      </Modal>

      {/* Stock Transfer Modal */}
      <Modal
        open={trfOpen}
        onClose={() => setTrfOpen(false)}
        title="Godown-to-Godown Stock Transfer"
        subtitle="Atomically moves inventory between locations without altering total stock"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleTransfer} className="space-y-3.5">
          {trfError && (
            <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
              {trfError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">From Godown</label>
              <select
                value={trfForm.fromGodownId}
                onChange={(e) => setTrfForm({ ...trfForm, fromGodownId: e.target.value })}
                className="v-input"
              >
                {state.godowns.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="v-label">To Godown</label>
              <select
                value={trfForm.toGodownId}
                onChange={(e) => setTrfForm({ ...trfForm, toGodownId: e.target.value })}
                className="v-input"
              >
                {state.godowns.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="v-label">Item to Transfer</label>
            <select
              value={trfForm.itemId}
              onChange={(e) => setTrfForm({ ...trfForm, itemId: e.target.value })}
              className="v-input"
            >
              {state.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.stockByGodown[trfForm.fromGodownId] || 0} {i.unit} avail)
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">Quantity (Avail: {selectedItemAvail})</label>
              <input
                type="number"
                min="1"
                required
                value={trfForm.qty}
                onChange={(e) => setTrfForm({ ...trfForm, qty: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Transfer Date</label>
              <input
                type="date"
                value={trfForm.date}
                onChange={(e) => setTrfForm({ ...trfForm, date: e.target.value })}
                className="v-input"
              />
            </div>
          </div>
          <div>
            <label className="v-label">Notes</label>
            <input
              value={trfForm.notes}
              onChange={(e) => setTrfForm({ ...trfForm, notes: e.target.value })}
              placeholder="e.g., Retail replenishment"
              className="v-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setTrfOpen(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-accent">Execute Transfer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
