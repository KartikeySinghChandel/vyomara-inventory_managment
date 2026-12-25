import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  MessageCircle,
  Plus,
  Printer,
  ShoppingCart,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { POLine, POStatus, PurchaseOrder } from '../types/inventory';
import {
  buildWhatsAppUrl,
  formatDate,
  formatINR,
  getStockStatus,
  getTotalStock,
  todayISO,
} from '../lib/utils';
import { Modal } from '../components/Modal';

const STATUS_BADGES: Record<POStatus, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'v-badge-neutral' },
  sent: { label: 'Sent for Confirmation', cls: 'v-badge-accent' },
  confirmed: { label: 'Confirmed', cls: 'v-badge-ok' },
  partial: { label: 'Partial Available', cls: 'v-badge-warn' },
  rejected: { label: 'Unavailable', cls: 'v-badge-danger' },
  converted: { label: 'Converted to Bill', cls: 'v-badge-ok' },
};

export const PurchaseOrdersPage: React.FC = () => {
  const { state, createPO, updatePOStatus, deletePO, convertPOToBill } = useInventory();
  const orders = state.purchaseOrders || [];

  const [filter, setFilter] = useState<'all' | POStatus>('all');
  const [openModal, setOpenModal] = useState(false);
  const [previewPO, setPreviewPO] = useState<PurchaseOrder | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Form state
  const [distMode, setDistMode] = useState<'manual' | 'saved'>('manual');
  const [distId, setDistId] = useState(
    state.parties.find((p) => p.type === 'supplier')?.id || state.parties[0]?.id || ''
  );
  const [distName, setDistName] = useState('');
  const [distPhone, setDistPhone] = useState('');
  const [godownId, setGodownId] = useState(state.godowns[0]?.id || '');
  const [date, setDate] = useState(todayISO());
  const [expectedDate, setExpectedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<POLine[]>([]);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(''), 2800);
  };

  const openCreate = () => {
    setDistMode('manual');
    setDistId(state.parties.find((p) => p.type === 'supplier')?.id || state.parties[0]?.id || '');
    setDistName('');
    setDistPhone('');
    setGodownId(state.godowns[0]?.id || '');
    setDate(todayISO());
    setExpectedDate('');
    setNotes('Please confirm material availability, latest rate, and dispatch date.');
    const first = state.items[0];
    setLines(
      first
        ? [
            {
              itemId: first.id,
              name: first.name,
              sku: first.sku,
              qty: Math.max(10, first.minStock),
              unit: first.unit,
              expectedRate: first.purchasePrice,
            },
          ]
        : []
    );
    setError('');
    setOpenModal(true);
  };

  const autoFillLowStock = () => {
    const low = state.items.filter((i) => getStockStatus(i) !== 'ok');
    if (low.length === 0) {
      setError('All catalog items are currently above minimum stock levels.');
      return;
    }
    setLines(
      low.map((i) => {
        const cur = getTotalStock(i);
        const orderQty = Math.max(5, i.minStock * 2 - cur);
        return {
          itemId: i.id,
          name: i.name,
          sku: i.sku,
          qty: orderQty,
          unit: i.unit,
          expectedRate: i.purchasePrice,
        };
      })
    );
    setError('');
  };

  const addCatalogRow = () => {
    const first = state.items[0];
    setLines((prev) => [
      ...prev,
      {
        itemId: first?.id,
        name: first?.name || '',
        sku: first?.sku,
        qty: 1,
        unit: first?.unit || 'PCS',
        expectedRate: first?.purchasePrice || 0,
      },
    ]);
  };

  const addCustomRow = () => {
    setLines((prev) => [
      ...prev,
      { name: '', qty: 1, unit: 'PCS', expectedRate: 0 },
    ]);
  };

  const updateLine = (idx: number, patch: Partial<POLine>) => {
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        if (patch.itemId) {
          const it = state.items.find((x) => x.id === patch.itemId);
          if (it) {
            return {
              ...l,
              itemId: it.id,
              name: it.name,
              sku: it.sku,
              unit: it.unit,
              expectedRate: it.purchasePrice,
            };
          }
        }
        return { ...l, ...patch };
      })
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const savedSupplier = state.parties.find((p) => p.id === distId);
    const finalName = distMode === 'saved' ? savedSupplier?.name || '' : distName;
    const finalPhone = distMode === 'saved' ? savedSupplier?.phone || '' : distPhone;
    const validLines = lines.filter((l) => l.name.trim() && l.qty > 0);

    const res = createPO({
      distributorId: distMode === 'saved' ? distId : undefined,
      distributorName: finalName,
      distributorPhone: finalPhone,
      godownId,
      date,
      expectedDate,
      lines: validLines,
      notes,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create PO.');
      return;
    }
    setOpenModal(false);
    showToast('Purchase Order created. Ready to send to distributor for confirmation!');
  };

  const buildPOMessage = (po: PurchaseOrder) => {
    const itemsList = po.lines
      .map(
        (l, idx) =>
          `${idx + 1}. ${l.name}${l.sku ? ` (${l.sku})` : ''} — Qty: *${l.qty} ${l.unit}*${
            l.expectedRate > 0 ? ` (Ref: ${formatINR(l.expectedRate)})` : ''
          }`
      )
      .join('\n');

    return `Namaste *${po.distributorName}*,\nPlease confirm material availability for our Purchase Order from *${
      state.settings.companyName
    }*:\n\n*PO No:* ${po.number}\n*Date:* ${formatDate(po.date)}${
      po.expectedDate ? `\n*Required By:* ${formatDate(po.expectedDate)}` : ''
    }\n\n*Materials Required:*\n${itemsList}\n${
      po.notes ? `\nNote: ${po.notes}\n` : ''
    }\nPlease reply confirming which items are available, final rates, and dispatch timeline. Thank you!`;
  };

  const sendWhatsApp = (po: PurchaseOrder) => {
    const msg = buildPOMessage(po);
    if (po.status === 'draft') {
      updatePOStatus(po.id, 'sent');
    }
    window.open(buildWhatsAppUrl(po.distributorPhone, msg), '_blank', 'noopener,noreferrer');
    showToast(`Opened WhatsApp & marked ${po.number} as Sent for Confirmation.`);
  };

  const copyMessage = async (po: PurchaseOrder) => {
    try {
      await navigator.clipboard.writeText(buildPOMessage(po));
      if (po.status === 'draft') updatePOStatus(po.id, 'sent');
      showToast(`PO message copied to clipboard for ${po.distributorName}.`);
    } catch {
      showToast('Could not copy automatically.');
    }
  };

  const filtered = orders.filter((po) => filter === 'all' || po.status === filter);
  const estTotal = lines.reduce((s, l) => s + l.qty * l.expectedRate, 0);

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[13px] font-medium px-4 py-2.5 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {toast}
        </div>
      )}

      {/* Toolbar */}
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap rounded-lg bg-well p-1 gap-0.5">
          {[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'draft', label: 'Draft' },
            { id: 'sent', label: 'Sent' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'converted', label: 'Converted' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id as typeof filter)}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition ${
                filter === t.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button onClick={openCreate} className="v-btn-primary">
          <Plus className="w-3.5 h-3.5" /> Create PO List
        </button>
      </div>

      {/* PO Table */}
      <div className="v-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="v-th">PO Number</th>
                <th className="v-th">Distributor</th>
                <th className="v-th">Date</th>
                <th className="v-th">Items</th>
                <th className="v-th text-right">Est. Value</th>
                <th className="v-th">Status</th>
                <th className="v-th text-right">Send / Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((po) => {
                const badge = STATUS_BADGES[po.status];
                const totalEst = po.lines.reduce((s, l) => s + l.qty * l.expectedRate, 0);
                return (
                  <tr key={po.id} className="hover:bg-paper/60">
                    <td className="v-td font-mono font-medium text-ink">{po.number}</td>
                    <td className="v-td">
                      <div className="font-medium text-ink">{po.distributorName}</div>
                      {po.distributorPhone && (
                        <div className="text-[11px] font-mono text-muted">{po.distributorPhone}</div>
                      )}
                    </td>
                    <td className="v-td text-[12px] text-muted whitespace-nowrap">
                      {formatDate(po.date)}
                      {po.expectedDate && (
                        <div className="text-[11px]">Due {formatDate(po.expectedDate)}</div>
                      )}
                    </td>
                    <td className="v-td text-[12.5px]">
                      <span className="font-mono font-semibold text-ink">{po.lines.length}</span>{' '}
                      <span className="text-muted">item(s)</span>
                    </td>
                    <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                      {totalEst > 0 ? formatINR(totalEst) : '—'}
                    </td>
                    <td className="v-td">
                      {po.status === 'converted' ? (
                        <span className={badge.cls}>{badge.label}</span>
                      ) : (
                        <select
                          value={po.status}
                          onChange={(e) => updatePOStatus(po.id, e.target.value as POStatus)}
                          className="v-input py-1 px-2 text-[12px] w-auto min-w-[155px]"
                        >
                          <option value="draft">Draft</option>
                          <option value="sent">Sent for Confirmation</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="partial">Partial Available</option>
                          <option value="rejected">Unavailable</option>
                        </select>
                      )}
                    </td>
                    <td className="v-td text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => sendWhatsApp(po)}
                          title="Send on WhatsApp for confirmation"
                          className="p-1.5 rounded-lg text-ok hover:bg-ok-soft transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => copyMessage(po)}
                          title="Copy formatted PO list"
                          className="p-1.5 rounded-lg text-ink-soft hover:bg-well transition"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPreviewPO(po)}
                          title="Preview & Print PO"
                          className="p-1.5 rounded-lg text-ink-soft hover:bg-well transition"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {po.status !== 'converted' && (
                          <button
                            onClick={() => {
                              const res = convertPOToBill(po.id);
                              if (!res.ok) alert(res.error);
                              else showToast(`${po.number} converted to Purchase Bill & stock added!`);
                            }}
                            title="Convert confirmed PO into Purchase Bill"
                            className="v-btn-accent py-1 px-2 text-[11px] ml-1"
                          >
                            <ShoppingCart className="w-3 h-3" /> Convert Bill
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${po.number}?`)) deletePO(po.id);
                          }}
                          title="Delete PO"
                          className="p-1.5 rounded-lg text-muted hover:bg-danger-soft hover:text-danger transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="v-td py-12 text-center">
                    <ClipboardCheck className="w-8 h-8 text-muted mx-auto mb-2" />
                    <div className="text-[13.5px] font-medium text-ink">No Purchase Orders yet</div>
                    <p className="text-[12.5px] text-muted mt-0.5">
                      Create a PO list to send to your distributor and confirm material availability.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal */}
      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Create Purchase Order (PO)"
        subtitle="Build a list of required materials and send it to your distributor for confirmation"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
              {error}
            </div>
          )}

          {/* Distributor Toggle */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-well p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => setDistMode('manual')}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    distMode === 'manual' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Manual Distributor
                </button>
                <button
                  type="button"
                  onClick={() => setDistMode('saved')}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    distMode === 'saved' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Saved Supplier
                </button>
              </div>
              <button
                type="button"
                onClick={autoFillLowStock}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:text-accent-strong"
              >
                <Sparkles className="w-3.5 h-3.5" /> Auto-Fill Low Stock Items
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {distMode === 'manual' ? (
                <>
                  <div>
                    <label className="v-label">Distributor Name *</label>
                    <input
                      required
                      value={distName}
                      onChange={(e) => setDistName(e.target.value)}
                      placeholder="e.g., Shree Traders"
                      className="v-input"
                    />
                  </div>
                  <div>
                    <label className="v-label">WhatsApp / Mobile</label>
                    <input
                      type="tel"
                      value={distPhone}
                      onChange={(e) => setDistPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                      placeholder="9876543210"
                      className="v-input font-mono"
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <label className="v-label">Select Supplier</label>
                  <select value={distId} onChange={(e) => setDistId(e.target.value)} className="v-input">
                    {state.parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.type})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="v-label">PO Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="v-input" />
              </div>
              <div>
                <label className="v-label">Required By</label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="v-input"
                />
              </div>
            </div>
          </div>

          {/* Material List */}
          <div className="border border-line rounded-lg overflow-hidden">
            <div className="bg-paper px-3 py-2 border-b border-line flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink-soft">
                Required Materials List ({lines.length})
              </span>
              <div className="flex items-center gap-3 text-[12px] font-medium">
                <button type="button" onClick={addCatalogRow} className="text-accent hover:underline">
                  + Catalog Item
                </button>
                <button type="button" onClick={addCustomRow} className="text-ink-soft hover:underline">
                  + Custom Item
                </button>
              </div>
            </div>

            <div className="p-3 space-y-2.5 max-h-[260px] overflow-y-auto">
              {lines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-5">
                    {idx === 0 && <label className="v-label">Material / Item</label>}
                    {line.itemId !== undefined ? (
                      <select
                        value={line.itemId}
                        onChange={(e) => updateLine(idx, { itemId: e.target.value })}
                        className="v-input"
                      >
                        {state.items.map((it) => (
                          <option key={it.id} value={it.id}>
                            {it.name} (Stock: {getTotalStock(it)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        placeholder="Type custom material name..."
                        value={line.name}
                        onChange={(e) => updateLine(idx, { name: e.target.value })}
                        className="v-input"
                        required
                      />
                    )}
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    {idx === 0 && <label className="v-label">Qty</label>}
                    <input
                      type="number"
                      min="1"
                      value={line.qty}
                      onChange={(e) => updateLine(idx, { qty: Number(e.target.value) || 1 })}
                      className="v-input font-mono"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    {idx === 0 && <label className="v-label">Unit</label>}
                    <input
                      value={line.unit}
                      onChange={(e) => updateLine(idx, { unit: e.target.value.toUpperCase() })}
                      className="v-input font-mono"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    {idx === 0 && <label className="v-label">Ref Rate</label>}
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={line.expectedRate}
                      onChange={(e) => updateLine(idx, { expectedRate: Number(e.target.value) || 0 })}
                      className="v-input font-mono"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-2 rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="v-label">Message / Confirmation Note for Distributor</label>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="v-input" />
            </div>
            <div>
              <label className="v-label">Receiving Godown</label>
              <select value={godownId} onChange={(e) => setGodownId(e.target.value)} className="v-input">
                {state.godowns.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
            <div className="text-[12.5px] text-muted">
              Estimated PO Value:{' '}
              <strong className="font-mono text-ink text-[14px]">{formatINR(estTotal)}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setOpenModal(false)} className="v-btn-secondary">
                Cancel
              </button>
              <button type="submit" className="v-btn-primary">
                Save Purchase Order
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Printable PO Preview */}
      <Modal
        open={Boolean(previewPO)}
        onClose={() => setPreviewPO(null)}
        title={previewPO ? `Purchase Order — ${previewPO.number}` : ''}
        maxWidth="max-w-2xl"
      >
        {previewPO && (
          <div className="space-y-4">
            <div className="border border-doc-line rounded-lg p-6 bg-white text-doc-ink font-doc">
              <div className="flex items-start justify-between border-b-2 border-doc-rule pb-4">
                <div>
                  <h2 className="text-[18px] font-bold">{state.settings.legalName}</h2>
                  <p className="text-[12px] text-muted mt-0.5">{state.settings.address}</p>
                  <p className="text-[12px] font-mono mt-0.5">GSTIN: {state.settings.gstin}</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 bg-doc-head text-doc-rule text-[11px] font-bold uppercase tracking-wider rounded">
                    Purchase Order
                  </span>
                  <p className="font-mono text-[13px] font-semibold mt-1.5">{previewPO.number}</p>
                  <p className="text-[12px] text-muted">{formatDate(previewPO.date)}</p>
                </div>
              </div>

              <div className="py-3 text-[12.5px]">
                <p className="font-semibold text-muted uppercase text-[10.5px]">
                  To Distributor (Confirmation Required)
                </p>
                <p className="font-semibold mt-0.5">{previewPO.distributorName}</p>
                {previewPO.distributorPhone && (
                  <p className="font-mono text-[12px] text-muted">Mob: {previewPO.distributorPhone}</p>
                )}
              </div>

              <table className="w-full text-[12px] border border-doc-line mt-2">
                <thead>
                  <tr className="bg-doc-head text-doc-ink">
                    <th className="text-left px-3 py-2 border-b border-doc-line">#</th>
                    <th className="text-left px-3 py-2 border-b border-doc-line">Material / Item</th>
                    <th className="text-right px-3 py-2 border-b border-doc-line">Required Qty</th>
                    <th className="text-right px-3 py-2 border-b border-doc-line">Ref Rate</th>
                    <th className="text-center px-3 py-2 border-b border-doc-line">Available?</th>
                  </tr>
                </thead>
                <tbody>
                  {previewPO.lines.map((l, i) => (
                    <tr key={i} className="border-b border-doc-line">
                      <td className="px-3 py-2 font-mono">{i + 1}</td>
                      <td className="px-3 py-2">
                        {l.name}
                        {l.sku && <div className="text-[10.5px] font-mono text-muted">{l.sku}</div>}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold">
                        {l.qty} {l.unit}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {l.expectedRate > 0 ? formatINR(l.expectedRate) : '—'}
                      </td>
                      <td className="px-3 py-2 text-center text-muted">☐ Yes / ☐ No</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {previewPO.notes && (
                <p className="text-[12px] text-muted mt-4">
                  <strong className="text-doc-ink">Note:</strong> {previewPO.notes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 no-print">
              <button onClick={() => copyMessage(previewPO)} className="v-btn-secondary">
                <Copy className="w-3.5 h-3.5" /> Copy List
              </button>
              <button onClick={() => sendWhatsApp(previewPO)} className="v-btn-secondary">
                <MessageCircle className="w-3.5 h-3.5 text-ok" /> Send WhatsApp
              </button>
              <button onClick={() => window.print()} className="v-btn-primary">
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
