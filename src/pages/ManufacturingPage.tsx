import React, { useState } from 'react';
import { Factory, Play, Plus, Trash2 } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { BOM } from '../types/inventory';
import { formatDate, formatINR } from '../lib/utils';
import { Modal } from '../components/Modal';

export const ManufacturingPage: React.FC = () => {
  const { state, addBOM, deleteBOM, runWorkOrder } = useInventory();
  const [buildBom, setBuildBom] = useState<BOM | null>(null);
  const [buildGodownId, setBuildGodownId] = useState(state.godowns[0]?.id || '');
  const [batchesCount, setBatchesCount] = useState('1');
  const [buildNotes, setBuildNotes] = useState('');
  const [buildError, setBuildError] = useState('');

  const [newBomOpen, setNewBomOpen] = useState(false);
  const [bomName, setBomName] = useState('');
  const [finishedItemId, setFinishedItemId] = useState(state.items[0]?.id || '');
  const [outputQty, setOutputQty] = useState('1');
  const [laborCost, setLaborCost] = useState('0');
  const [components, setComponents] = useState<{ itemId: string; qty: number }[]>([
    { itemId: state.items[4]?.id || state.items[0]?.id || '', qty: 1 },
  ]);

  const handleRunBuild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buildBom) return;
    setBuildError('');
    const res = runWorkOrder(buildBom.id, buildGodownId, Number(batchesCount) || 0, buildNotes);
    if (!res.ok) {
      setBuildError(res.error || 'Build failed.');
      return;
    }
    setBuildBom(null);
    setBatchesCount('1');
    setBuildNotes('');
  };

  const handleSaveBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bomName.trim() || components.length === 0) return;
    addBOM({
      name: bomName.trim(),
      finishedItemId,
      outputQty: Number(outputQty) || 1,
      defaultGodownId: state.godowns[0]?.id || '',
      components,
      laborCost: Number(laborCost) || 0,
    });
    setNewBomOpen(false);
    setBomName('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          Define Bill of Materials (BOM) recipes to convert raw materials into finished goods atomically.
        </p>
        <button onClick={() => setNewBomOpen(true)} className="v-btn-primary">
          <Plus className="w-3.5 h-3.5" /> New BOM Recipe
        </button>
      </div>

      {/* BOM Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {state.boms.map((bom) => {
          const finished = state.items.find((i) => i.id === bom.finishedItemId);
          const gdnId = bom.defaultGodownId || state.godowns[0]?.id || '';
          const maxProducible = Math.min(
            ...bom.components.map((c) => {
              const it = state.items.find((i) => i.id === c.itemId);
              const avail = it?.stockByGodown[gdnId] || 0;
              return Math.floor(avail / Math.max(c.qty, 1));
            })
          );
          const matCost = bom.components.reduce((s, c) => {
            const it = state.items.find((i) => i.id === c.itemId);
            return s + (it?.purchasePrice || 0) * c.qty;
          }, 0);

          return (
            <div key={bom.id} className="v-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <Factory className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-semibold text-ink">{bom.name}</h3>
                    <p className="text-[12px] text-muted">
                      Output: <span className="font-medium text-ink">{bom.outputQty} × {finished?.name}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => deleteBOM(bom.id)}
                  className="p-1.5 rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-lg border border-line bg-paper/60 p-3 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1">
                  Raw Materials Required (per batch)
                </div>
                {bom.components.map((c, idx) => {
                  const it = state.items.find((i) => i.id === c.itemId);
                  const avail = it?.stockByGodown[gdnId] || 0;
                  return (
                    <div key={idx} className="flex items-center justify-between text-[12.5px]">
                      <span className="text-ink-soft">{it?.name}</span>
                      <span className="font-mono text-muted">
                        Need <strong className="text-ink">{c.qty}</strong> · Avail {avail}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
                <div className="text-[12px] text-muted">
                  Unit Cost: <span className="font-mono font-semibold text-ink">{formatINR(matCost + bom.laborCost)}</span>
                  {' · '}Max buildable: <span className="font-mono font-semibold text-ok">{Number.isFinite(maxProducible) ? maxProducible : 0}</span>
                </div>
                <button
                  onClick={() => {
                    setBuildBom(bom);
                    setBuildGodownId(bom.defaultGodownId || state.godowns[0]?.id || '');
                    setBuildError('');
                  }}
                  className="v-btn-accent"
                >
                  <Play className="w-3.5 h-3.5" /> Run Production
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Work Orders History */}
      <div className="v-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line">
          <h2 className="text-[14px] font-semibold text-ink">Work Orders Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="v-th">Work Order #</th>
                <th className="v-th">Date</th>
                <th className="v-th">BOM Recipe</th>
                <th className="v-th">Godown</th>
                <th className="v-th text-right">Built Qty</th>
                <th className="v-th text-right">Material Cost</th>
                <th className="v-th text-right">Labor Cost</th>
              </tr>
            </thead>
            <tbody>
              {state.workOrders.map((wo) => {
                const g = state.godowns.find((x) => x.id === wo.godownId);
                return (
                  <tr key={wo.id} className="hover:bg-paper/60">
                    <td className="v-td font-mono font-medium text-ink">{wo.number}</td>
                    <td className="v-td text-muted text-[12px]">{formatDate(wo.date)}</td>
                    <td className="v-td font-medium text-ink">{wo.bomName}</td>
                    <td className="v-td text-muted">{g?.code || '—'}</td>
                    <td className="v-td text-right font-mono font-semibold text-ok">{wo.outputUnits}</td>
                    <td className="v-td text-right font-mono tabular-nums">{formatINR(wo.totalMaterialCost)}</td>
                    <td className="v-td text-right font-mono tabular-nums">{formatINR(wo.laborCost)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Run Production Modal */}
      <Modal
        open={Boolean(buildBom)}
        onClose={() => setBuildBom(null)}
        title="Run Production Build Order"
        subtitle={buildBom?.name}
        maxWidth="max-w-md"
      >
        {buildBom && (
          <form onSubmit={handleRunBuild} className="space-y-3.5">
            {buildError && (
              <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
                {buildError}
              </div>
            )}
            <div>
              <label className="v-label">Godown / Factory Floor</label>
              <select value={buildGodownId} onChange={(e) => setBuildGodownId(e.target.value)} className="v-input">
                {state.godowns.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="v-label">Batches to Build</label>
              <input
                type="number"
                min="1"
                required
                value={batchesCount}
                onChange={(e) => setBatchesCount(e.target.value)}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Notes</label>
              <input value={buildNotes} onChange={(e) => setBuildNotes(e.target.value)} placeholder="QA batch note..." className="v-input" />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-line">
              <button type="button" onClick={() => setBuildBom(null)} className="v-btn-secondary">Cancel</button>
              <button type="submit" className="v-btn-primary">Execute Build Order</button>
            </div>
          </form>
        )}
      </Modal>

      {/* New BOM Modal */}
      <Modal open={newBomOpen} onClose={() => setNewBomOpen(false)} title="Create New BOM Recipe" maxWidth="max-w-lg">
        <form onSubmit={handleSaveBom} className="space-y-3.5">
          <div>
            <label className="v-label">BOM Name *</label>
            <input required value={bomName} onChange={(e) => setBomName(e.target.value)} placeholder="e.g., POS Starter Kit Bundle" className="v-input" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="v-label">Finished Good</label>
              <select value={finishedItemId} onChange={(e) => setFinishedItemId(e.target.value)} className="v-input">
                {state.items.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="v-label">Output Qty</label>
              <input type="number" min="1" value={outputQty} onChange={(e) => setOutputQty(e.target.value)} className="v-input font-mono" />
            </div>
          </div>
          <div>
            <label className="v-label">Labor Cost per Batch (₹)</label>
            <input type="number" min="0" value={laborCost} onChange={(e) => setLaborCost(e.target.value)} className="v-input font-mono" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="v-label mb-0">Components</label>
              <button
                type="button"
                onClick={() => setComponents((p) => [...p, { itemId: state.items[0]?.id || '', qty: 1 }])}
                className="text-[12px] text-accent font-medium"
              >
                + Add Component
              </button>
            </div>
            {components.map((c, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={c.itemId}
                  onChange={(e) =>
                    setComponents((p) => p.map((x, i) => (i === idx ? { ...x, itemId: e.target.value } : x)))
                  }
                  className="v-input flex-1"
                >
                  {state.items.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={c.qty}
                  onChange={(e) =>
                    setComponents((p) => p.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 1 } : x)))
                  }
                  className="v-input font-mono w-20"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setNewBomOpen(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-primary">Save BOM</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
