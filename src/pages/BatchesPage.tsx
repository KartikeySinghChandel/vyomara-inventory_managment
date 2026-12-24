import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { daysFromNow, formatDate, formatINR } from '../lib/utils';
import { Modal } from '../components/Modal';

export const BatchesPage: React.FC = () => {
  const { state, addSerial, updateSerialStatus } = useInventory();
  const [tab, setTab] = useState<'batches' | 'serials'>('batches');
  const [serModal, setSerModal] = useState(false);
  const [serForm, setSerForm] = useState({
    itemId: state.items.find((i) => i.trackingType === 'serial')?.id || state.items[0]?.id || '',
    godownId: state.godowns[0]?.id || '',
    serialNo: '',
  });

  const sortedBatches = [...state.batches].sort(
    (a, b) => daysFromNow(a.expiryDate) - daysFromNow(b.expiryDate)
  );

  const handleAddSerial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serForm.serialNo.trim()) return;
    addSerial({
      itemId: serForm.itemId,
      godownId: serForm.godownId,
      serialNo: serForm.serialNo.trim().toUpperCase(),
      status: 'in_stock',
    });
    setSerModal(false);
    setSerForm((f) => ({ ...f, serialNo: '' }));
  };

  return (
    <div className="space-y-4">
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-well p-1">
          <button
            onClick={() => setTab('batches')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition ${
              tab === 'batches' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            Batches & Expiry (FEFO)
          </button>
          <button
            onClick={() => setTab('serials')}
            className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition ${
              tab === 'serials' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            Serial / IMEI Numbers
          </button>
        </div>

        {tab === 'serials' && (
          <button onClick={() => setSerModal(true)} className="v-btn-primary">
            <Plus className="w-3.5 h-3.5" /> Register Serial
          </button>
        )}
      </div>

      {tab === 'batches' ? (
        <div className="v-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Batch No</th>
                  <th className="v-th">Item</th>
                  <th className="v-th">Godown</th>
                  <th className="v-th">MFG Date</th>
                  <th className="v-th">Expiry Date</th>
                  <th className="v-th text-right">Qty</th>
                  <th className="v-th text-right">Cost</th>
                  <th className="v-th">FEFO Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedBatches.map((b) => {
                  const item = state.items.find((i) => i.id === b.itemId);
                  const godown = state.godowns.find((g) => g.id === b.godownId);
                  const days = daysFromNow(b.expiryDate);
                  return (
                    <tr key={b.id} className="hover:bg-paper/60">
                      <td className="v-td font-mono font-medium text-ink">{b.batchNo}</td>
                      <td className="v-td font-medium text-ink">{item?.name || '—'}</td>
                      <td className="v-td text-muted">{godown?.code || '—'}</td>
                      <td className="v-td text-muted text-[12px]">{formatDate(b.mfgDate)}</td>
                      <td className="v-td text-[12px] font-medium text-ink">{formatDate(b.expiryDate)}</td>
                      <td className="v-td text-right font-mono font-semibold tabular-nums">{b.quantity}</td>
                      <td className="v-td text-right font-mono tabular-nums">{formatINR(b.purchasePrice)}</td>
                      <td className="v-td">
                        {days < 0 ? (
                          <span className="v-badge-danger">Expired ({Math.abs(days)}d ago)</span>
                        ) : days <= 30 ? (
                          <span className="v-badge-danger">Expiring in {days}d</span>
                        ) : days <= 90 ? (
                          <span className="v-badge-warn">Expiring in {days}d</span>
                        ) : (
                          <span className="v-badge-ok">Healthy ({days}d)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="v-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="v-th">Serial / IMEI</th>
                  <th className="v-th">Item</th>
                  <th className="v-th">Godown</th>
                  <th className="v-th">Status</th>
                  <th className="v-th">Invoice Ref</th>
                  <th className="v-th text-right">Update</th>
                </tr>
              </thead>
              <tbody>
                {state.serials.map((s) => {
                  const item = state.items.find((i) => i.id === s.itemId);
                  const godown = state.godowns.find((g) => g.id === s.godownId);
                  return (
                    <tr key={s.id} className="hover:bg-paper/60">
                      <td className="v-td font-mono font-medium text-ink">{s.serialNo}</td>
                      <td className="v-td font-medium text-ink">{item?.name || '—'}</td>
                      <td className="v-td text-muted">{godown?.code || '—'}</td>
                      <td className="v-td">
                        <span
                          className={
                            s.status === 'in_stock'
                              ? 'v-badge-ok'
                              : s.status === 'sold'
                              ? 'v-badge-accent'
                              : 'v-badge-warn'
                          }
                        >
                          {s.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="v-td font-mono text-[12px] text-muted">{s.invoiceRef || '—'}</td>
                      <td className="v-td text-right">
                        <select
                          value={s.status}
                          onChange={(e) =>
                            updateSerialStatus(s.id, e.target.value as typeof s.status)
                          }
                          className="v-input w-auto py-1 text-[12px]"
                        >
                          <option value="in_stock">In Stock</option>
                          <option value="sold">Sold</option>
                          <option value="returned">Returned</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={serModal} onClose={() => setSerModal(false)} title="Register Serial / IMEI Unit" maxWidth="max-w-md">
        <form onSubmit={handleAddSerial} className="space-y-3.5">
          <div>
            <label className="v-label">Item</label>
            <select value={serForm.itemId} onChange={(e) => setSerForm({ ...serForm, itemId: e.target.value })} className="v-input">
              {state.items.map((i) => (
                <option key={i.id} value={i.id}>{i.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="v-label">Godown</label>
            <select value={serForm.godownId} onChange={(e) => setSerForm({ ...serForm, godownId: e.target.value })} className="v-input">
              {state.godowns.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="v-label">Serial / IMEI Number *</label>
            <input required value={serForm.serialNo} onChange={(e) => setSerForm({ ...serForm, serialNo: e.target.value })} placeholder="e.g., VYO-TRP-88409" className="v-input font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setSerModal(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-primary">Register Unit</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
