import React, { useRef, useState } from 'react';
import { Barcode, FileText, MessageCircle, Plus, Printer, Trash2, Upload } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { PaymentStatus, Transaction, TransactionLine, TransactionType } from '../types/inventory';
import { buildWhatsAppUrl, formatDate, formatINR, todayISO } from '../lib/utils';
import { ParsedBillLine, parsePurchaseInvoiceFile } from '../lib/invoiceParser';
import { Modal } from '../components/Modal';

export const TransactionsPage: React.FC = () => {
  const { state, createTransaction, addItem } = useInventory();
  const billFileRef = useRef<HTMLInputElement | null>(null);
  const scanInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'all' | 'sale' | 'purchase'>('all');
  const [openModal, setOpenModal] = useState(false);
  const [txnType, setTxnType] = useState<TransactionType>('sale');
  const [partyMode, setPartyMode] = useState<'manual' | 'saved'>('manual');
  const [partyId, setPartyId] = useState('');
  const [manualPartyName, setManualPartyName] = useState('');
  const [manualPartyPhone, setManualPartyPhone] = useState('');
  const [scanCode, setScanCode] = useState('');
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [godownId, setGodownId] = useState(state.godowns[0]?.id || '');
  const [date, setDate] = useState(todayISO());
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<TransactionLine[]>([]);
  const [error, setError] = useState('');
  const [previewTxn, setPreviewTxn] = useState<Transaction | null>(null);
  const [parsingBill, setParsingBill] = useState(false);
  const [billNotice, setBillNotice] = useState('');
  const [extractedRawText, setExtractedRawText] = useState('');
  const [showRawText, setShowRawText] = useState(false);
  const [unmatchedRows, setUnmatchedRows] = useState<ParsedBillLine[]>([]);

  const openNew = (type: TransactionType) => {
    setTxnType(type);
    const matchedParties = state.parties.filter((p) =>
      type === 'sale' ? p.type === 'customer' : p.type === 'supplier'
    );
    setPartyMode(type === 'sale' ? 'manual' : 'saved');
    setPartyId(matchedParties[0]?.id || state.parties[0]?.id || '');
    setManualPartyName('');
    setManualPartyPhone('');
    setScanCode('');
    setScanFeedback(null);
    setGodownId(state.godowns[0]?.id || '');
    setDate(todayISO());
    setPaymentStatus('paid');
    setPaidAmountInput('');
    setNotes('');
    const first = state.items[0];
    setLines(
      type === 'sale'
        ? []
        : first
        ? [
            {
              itemId: first.id,
              qty: 1,
              rate: first.purchasePrice,
              gstRate: first.gstRate,
            },
          ]
        : []
    );
    setError('');
    setBillNotice('');
    setExtractedRawText('');
    setShowRawText(false);
    setUnmatchedRows([]);
    setOpenModal(true);
  };

  const handleScanAdd = (rawValue?: string) => {
    const code = (rawValue ?? scanCode).trim().toLowerCase();
    if (!code) return;

    const item = state.items.find(
      (i) => i.barcode.toLowerCase() === code || i.sku.toLowerCase() === code
    );

    if (!item) {
      setScanFeedback({ ok: false, text: `No item found for barcode/SKU "${rawValue ?? scanCode}".` });
      setScanCode('');
      scanInputRef.current?.focus();
      return;
    }

    if (txnType === 'sale') {
      const avail = item.stockByGodown[godownId] || 0;
      const inCart = lines
        .filter((l) => l.itemId === item.id)
        .reduce((s, l) => s + l.qty, 0);
      if (inCart + 1 > avail) {
        setScanFeedback({
          ok: false,
          text: `Only ${avail} ${item.unit} available in selected godown for "${item.name}".`,
        });
        setScanCode('');
        scanInputRef.current?.focus();
        return;
      }
    }

    const rate = txnType === 'sale' ? item.salePrice : item.purchasePrice;
    let nextQty = 1;
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.itemId === item.id);
      if (existingIdx !== -1) {
        nextQty = prev[existingIdx].qty + 1;
        return prev.map((l, i) => (i === existingIdx ? { ...l, qty: nextQty } : l));
      }
      return [...prev, { itemId: item.id, qty: 1, rate, gstRate: item.gstRate }];
    });

    setScanFeedback({ ok: true, text: `Added "${item.name}" (Qty: ${nextQty})` });
    setScanCode('');
    setError('');
    scanInputRef.current?.focus();
  };

  const handleBillFileUpload = async (file: File) => {
    setParsingBill(true);
    setError('');
    setBillNotice('');
    setUnmatchedRows([]);
    try {
      const result = await parsePurchaseInvoiceFile(file, state.items);
      setExtractedRawText(result.rawText);

      if (result.detectedDate) setDate(result.detectedDate);
      if (result.detectedRef && !notes) {
        setNotes(`Imported from ${file.name} (Ref: ${result.detectedRef})`);
      }

      const matchedLines: TransactionLine[] = [];
      const unmatched: ParsedBillLine[] = [];

      for (const row of result.lines) {
        if (row.matchedItemId) {
          matchedLines.push({
            itemId: row.matchedItemId,
            qty: row.qty,
            rate: row.rate,
            gstRate: row.gstRate,
          });
        } else {
          unmatched.push(row);
        }
      }

      if (matchedLines.length > 0) {
        setLines(matchedLines);
      }
      setUnmatchedRows(unmatched);

      if (result.lines.length === 0) {
        setError(
          `Could not auto-detect item rows from "${file.name}". Click "View extracted text" to inspect what was read, or add rows manually.`
        );
      } else {
        setBillNotice(
          `Fetched ${matchedLines.length} matched item(s) from "${file.name}"${
            unmatched.length > 0 ? ` · ${unmatched.length} new item(s) ready to add below.` : '.'
          }`
        );
      }
    } catch (err) {
      setError(
        `Failed to read "${file.name}". Ensure it is a text-based PDF (not a scanned image) or CSV file.`
      );
    } finally {
      setParsingBill(false);
      if (billFileRef.current) billFileRef.current.value = '';
    }
  };

  const handleCreateAndAttachUnmatched = (row: ParsedBillLine, idx: number) => {
    const rand = String(Math.floor(100000 + Math.random() * 899999));
    const newId = addItem({
      sku: `VYO-PUR-${rand.slice(0, 3)}`,
      barcode: `8901234${rand}`,
      name: row.suggestedName,
      category: 'Purchased Items',
      hsn: '8471',
      unit: 'PCS',
      purchasePrice: row.rate,
      salePrice: Math.round(row.rate * 1.25),
      gstRate: row.gstRate,
      minStock: state.settings.defaultLowStock,
      trackingType: 'standard',
      stockByGodown: {},
      isActive: true,
    });
    setLines((prev) => [
      ...prev,
      { itemId: newId, qty: row.qty, rate: row.rate, gstRate: row.gstRate },
    ]);
    setUnmatchedRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, patch: Partial<TransactionLine>) => {
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        if (patch.itemId) {
          const item = state.items.find((x) => x.id === patch.itemId);
          return {
            ...l,
            ...patch,
            rate: item ? (txnType === 'sale' ? item.salePrice : item.purchasePrice) : l.rate,
            gstRate: item ? item.gstRate : l.gstRate,
          };
        }
        return { ...l, ...patch };
      })
    );
  };

  const addLine = () => {
    const item = state.items[0];
    if (!item) return;
    setLines((prev) => [
      ...prev,
      {
        itemId: item.id,
        qty: 1,
        rate: txnType === 'sale' ? item.salePrice : item.purchasePrice,
        gstRate: item.gstRate,
      },
    ]);
  };

  const subtotal = lines.reduce((s, l) => s + l.qty * l.rate, 0);
  const taxTotal = lines.reduce((s, l) => s + (l.qty * l.rate * l.gstRate) / 100, 0);
  const grandTotal = subtotal + taxTotal;
  const effectivePaid =
    paymentStatus === 'paid'
      ? grandTotal
      : paymentStatus === 'partial'
      ? Math.min(grandTotal, Math.max(0, Number(paidAmountInput) || 0))
      : 0;
  const effectivePending = Math.max(0, grandTotal - effectivePaid);

  const getTxnAmounts = (txn: Transaction) => {
    const paid =
      txn.amountPaid !== undefined
        ? txn.amountPaid
        : txn.paymentStatus === 'paid'
        ? txn.grandTotal
        : 0;
    const pending = Math.max(0, txn.grandTotal - paid);
    return { paid, pending };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (partyMode === 'manual' && !manualPartyName.trim()) {
      setError(`Please enter ${txnType === 'sale' ? 'customer' : 'supplier'} name.`);
      return;
    }
    if (paymentStatus === 'partial') {
      const entered = Number(paidAmountInput);
      if (!Number.isFinite(entered) || entered <= 0) {
        setError('Please enter how much amount the customer paid for Partial payment.');
        return;
      }
      if (entered >= grandTotal) {
        setError('Paid amount equals or exceeds Grand Total — please choose "Paid" instead.');
        return;
      }
    }
    const res = createTransaction({
      type: txnType,
      partyId: partyMode === 'saved' ? partyId : '',
      partyName: partyMode === 'manual' ? manualPartyName : undefined,
      partyPhone: partyMode === 'manual' ? manualPartyPhone : undefined,
      godownId,
      date,
      lines,
      paymentStatus,
      amountPaid: paymentStatus === 'partial' ? Number(paidAmountInput) : undefined,
      notes,
    });
    if (!res.ok) {
      setError(res.error || 'Could not save transaction.');
      return;
    }
    setOpenModal(false);
  };

  const filtered = state.transactions.filter((t) => tab === 'all' || t.type === tab);

  const getPartyDisplay = (txn: Transaction) => {
    const saved = state.parties.find((p) => p.id === txn.partyId);
    return {
      name: txn.partyName || saved?.name || 'Walk-in Customer',
      phone: txn.partyPhone || saved?.phone || '',
      address: saved?.address || '',
      gstin: saved?.gstin || '',
    };
  };

  const shareWhatsApp = (txn: Transaction) => {
    const party = getPartyDisplay(txn);
    const itemsText = txn.lines
      .map((l) => {
        const it = state.items.find((x) => x.id === l.itemId);
        return `• ${it?.name || 'Item'} × ${l.qty} @ ${formatINR(l.rate)}`;
      })
      .join('\n');
    const { paid, pending } = getTxnAmounts(txn);
    const msg = `*${state.settings.companyName}* — ${
      txn.type === 'sale' ? 'Tax Invoice' : 'Purchase Bill'
    }\nNo: ${txn.number}\nDate: ${formatDate(txn.date)}\nCustomer: ${party.name}\n\n${itemsText}\n\nSubtotal: ${formatINR(
      txn.subtotal
    )}\nGST: ${formatINR(txn.taxTotal)}\n*Total: ${formatINR(txn.grandTotal)}*${
      pending > 0.01
        ? `\nPaid: ${formatINR(paid)}\n*Pending Due: ${formatINR(pending)}*`
        : '\nStatus: Paid in full'
    }`;
    window.open(buildWhatsAppUrl(party.phone, msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-well p-1">
          {[
            { id: 'all', label: 'All Transactions' },
            { id: 'sale', label: 'Sales Invoices' },
            { id: 'purchase', label: 'Purchase Bills' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium transition ${
                tab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => openNew('purchase')} className="v-btn-secondary">
            <Plus className="w-3.5 h-3.5" /> New Purchase Bill
          </button>
          <button onClick={() => openNew('sale')} className="v-btn-primary">
            <Plus className="w-3.5 h-3.5" /> New Sales Invoice
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="v-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="v-th">Number</th>
                <th className="v-th">Type</th>
                <th className="v-th">Date</th>
                <th className="v-th">Party</th>
                <th className="v-th">Godown</th>
                <th className="v-th">Status</th>
                <th className="v-th text-right">Amount (Incl. GST)</th>
                <th className="v-th text-right">Share / Print</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((txn) => {
                const party = getPartyDisplay(txn);
                const godown = state.godowns.find((g) => g.id === txn.godownId);
                return (
                  <tr key={txn.id} className="hover:bg-paper/60">
                    <td className="v-td font-mono font-medium text-ink">{txn.number}</td>
                    <td className="v-td">
                      <span className={txn.type === 'sale' ? 'v-badge-accent' : 'v-badge-ok'}>
                        {txn.type === 'sale' ? 'Sales Invoice' : 'Purchase Bill'}
                      </span>
                    </td>
                    <td className="v-td text-muted text-[12px]">{formatDate(txn.date)}</td>
                    <td className="v-td">
                      <div className="font-medium text-ink">{party.name}</div>
                      {party.phone && (
                        <div className="text-[11px] font-mono text-muted">{party.phone}</div>
                      )}
                    </td>
                    <td className="v-td text-muted">{godown?.code || '—'}</td>
                    <td className="v-td">
                      {(() => {
                        const { paid, pending } = getTxnAmounts(txn);
                        return (
                          <div className="space-y-0.5">
                            <span
                              className={
                                txn.paymentStatus === 'paid'
                                  ? 'v-badge-ok capitalize'
                                  : txn.paymentStatus === 'partial'
                                  ? 'v-badge-warn capitalize'
                                  : 'v-badge-danger capitalize'
                              }
                            >
                              {txn.paymentStatus}
                            </span>
                            {pending > 0.01 && (
                              <div className="text-[11px] font-mono leading-tight">
                                <span className="text-ok">Paid {formatINR(paid)}</span>
                                {' · '}
                                <span className="text-danger font-medium">Due {formatINR(pending)}</span>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>
                    <td className="v-td text-right font-mono font-semibold text-ink tabular-nums">
                      {formatINR(txn.grandTotal)}
                    </td>
                    <td className="v-td text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => shareWhatsApp(txn)}
                          title="Share on WhatsApp"
                          className="p-1.5 rounded-lg text-ok hover:bg-ok-soft transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setPreviewTxn(txn)}
                          title="View & Print Invoice"
                          className="p-1.5 rounded-lg text-ink-soft hover:bg-well transition"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Transaction Modal */}
      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title={txnType === 'sale' ? 'New Sales Invoice (Stock OUT)' : 'New Purchase Bill (Stock IN)'}
        subtitle="Stock levels and the movement ledger update automatically on save"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-well p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => setPartyMode('manual')}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    partyMode === 'manual' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  {txnType === 'sale' ? 'Manual Customer' : 'Manual Supplier'}
                </button>
                <button
                  type="button"
                  onClick={() => setPartyMode('saved')}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    partyMode === 'saved' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Saved Party
                </button>
              </div>
              <span className="text-[11px] text-muted">
                {partyMode === 'manual'
                  ? 'Used on invoice print & WhatsApp share'
                  : 'Select from saved directory'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {partyMode === 'manual' ? (
                <>
                  <div className="sm:col-span-1">
                    <label className="v-label">{txnType === 'sale' ? 'Customer Name *' : 'Supplier Name *'}</label>
                    <input
                      value={manualPartyName}
                      onChange={(e) => setManualPartyName(e.target.value)}
                      placeholder="Enter name"
                      className="v-input"
                      required
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="v-label">Mobile Number</label>
                    <input
                      type="tel"
                      value={manualPartyPhone}
                      onChange={(e) => setManualPartyPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                      placeholder="9876543210"
                      className="v-input font-mono"
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <label className="v-label">{txnType === 'sale' ? 'Customer' : 'Supplier'}</label>
                  <select value={partyId} onChange={(e) => setPartyId(e.target.value)} className="v-input" required>
                    {state.parties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.type})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="v-label">Godown</label>
                <select value={godownId} onChange={(e) => setGodownId(e.target.value)} className="v-input">
                  {state.godowns.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="v-label">Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="v-input" />
              </div>
            </div>
          </div>

          {/* Auto-fetch Purchase Bill from PDF / CSV */}
          {txnType === 'purchase' && (
            <div className="rounded-xl border border-dashed border-accent/40 bg-accent-soft/40 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink leading-tight">
                      Bulk Upload Purchase Bill (PDF / CSV)
                    </div>
                    <div className="text-[11.5px] text-muted truncate">
                      Auto-fetch items, Qty, Rate & GST% straight into this bill
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {extractedRawText && (
                    <button
                      type="button"
                      onClick={() => setShowRawText((s) => !s)}
                      className="text-[11.5px] font-medium text-accent hover:underline"
                    >
                      {showRawText ? 'Hide text' : 'View extracted text'}
                    </button>
                  )}
                  <input
                    ref={billFileRef}
                    type="file"
                    accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleBillFileUpload(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={parsingBill}
                    onClick={() => billFileRef.current?.click()}
                    className="v-btn-accent py-1.5 px-3 text-[12.5px]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {parsingBill ? 'Reading Bill...' : 'Upload PDF / CSV'}
                  </button>
                </div>
              </div>

              {billNotice && (
                <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[12px] font-medium px-3 py-2">
                  {billNotice}
                </div>
              )}

              {unmatchedRows.length > 0 && (
                <div className="rounded-lg bg-surface border border-line p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-warn">
                    New Items Detected (Not Yet in Catalog)
                  </div>
                  {unmatchedRows.map((row, idx) => (
                    <div
                      key={`${row.suggestedName}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-[12px] py-1 border-b last:border-b-0 border-line"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-ink">{row.suggestedName}</span>{' '}
                        <span className="font-mono text-muted">
                          × {row.qty} @ {formatINR(row.rate)} ({row.gstRate}% GST)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCreateAndAttachUnmatched(row, idx)}
                        className="text-[11.5px] font-medium text-accent hover:underline shrink-0"
                      >
                        + Create & Add to Bill
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {showRawText && extractedRawText && (
                <textarea
                  readOnly
                  rows={4}
                  value={extractedRawText}
                  className="v-input font-mono text-[11px] bg-surface"
                />
              )}
            </div>
          )}

          {/* Instant Barcode Scanner Auto-Add Bar */}
          <div className="rounded-lg border border-accent/30 bg-accent-soft/40 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Barcode className="w-4 h-4 text-accent absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={scanInputRef}
                  type="text"
                  value={scanCode}
                  onChange={(e) => setScanCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleScanAdd();
                    }
                  }}
                  placeholder="Scan barcode with scanner (auto-adds & increments Qty on repeat scan)..."
                  className="v-input pl-9 font-mono bg-surface"
                  autoFocus={txnType === 'sale'}
                />
              </div>
              <button
                type="button"
                onClick={() => handleScanAdd()}
                className="v-btn-accent shrink-0"
              >
                Add
              </button>
            </div>
            {scanFeedback && (
              <div
                className={`text-[12px] font-medium ${
                  scanFeedback.ok ? 'text-ok' : 'text-danger'
                }`}
              >
                {scanFeedback.text}
              </div>
            )}
          </div>

          {/* Line items */}
          <div className="border border-line rounded-lg overflow-hidden">
            <div className="bg-paper px-3 py-2 border-b border-line flex items-center justify-between">
              <span className="text-[12px] font-semibold text-ink-soft">
                Line Items ({lines.length})
              </span>
              <button type="button" onClick={addLine} className="text-[12px] font-medium text-accent hover:text-accent-strong">
                + Add Row
              </button>
            </div>
            <div className="p-3 space-y-2.5">
              {lines.length === 0 && (
                <div className="text-center py-4 text-[12.5px] text-muted">
                  Scan a product barcode above to auto-add, or click <strong>+ Add Row</strong> to select manually.
                </div>
              )}
              {lines.map((line, idx) => {
                const it = state.items.find((x) => x.id === line.itemId);
                const avail = it?.stockByGodown[godownId] || 0;
                return (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-12 sm:col-span-5">
                      {idx === 0 && <label className="v-label">Item</label>}
                      <select
                        value={line.itemId}
                        onChange={(e) => updateLine(idx, { itemId: e.target.value })}
                        className="v-input"
                      >
                        {state.items.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.stockByGodown[godownId] || 0} {item.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      {idx === 0 && <label className="v-label">Qty ({avail})</label>}
                      <input
                        type="number"
                        min="1"
                        value={line.qty}
                        onChange={(e) => updateLine(idx, { qty: Number(e.target.value) || 0 })}
                        className="v-input font-mono"
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-2">
                      {idx === 0 && <label className="v-label">Rate (₹)</label>}
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.rate}
                        onChange={(e) => updateLine(idx, { rate: Number(e.target.value) || 0 })}
                        className="v-input font-mono"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      {idx === 0 && <label className="v-label">GST %</label>}
                      <input
                        type="number"
                        min="0"
                        value={line.gstRate}
                        onChange={(e) => updateLine(idx, { gstRate: Number(e.target.value) || 0 })}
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
                    {txnType === 'purchase' && it?.trackingType === 'batch' && (
                      <div className="col-span-12 grid grid-cols-2 gap-2 pl-2 border-l-2 border-accent-soft">
                        <input
                          placeholder="Batch No (optional)"
                          value={line.batchNo || ''}
                          onChange={(e) => updateLine(idx, { batchNo: e.target.value })}
                          className="v-input font-mono text-[12px]"
                        />
                        <input
                          type="date"
                          title="Expiry Date"
                          value={line.expiryDate || ''}
                          onChange={(e) => updateLine(idx, { expiryDate: e.target.value })}
                          className="v-input text-[12px]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <div>
                <label className="v-label">Payment Status</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => {
                    const next = e.target.value as PaymentStatus;
                    setPaymentStatus(next);
                    if (next !== 'partial') setPaidAmountInput('');
                  }}
                  className="v-input"
                >
                  <option value="paid">Paid</option>
                  <option value="partial">Partial</option>
                  <option value="unpaid">Unpaid / Credit</option>
                </select>
              </div>
              {paymentStatus === 'partial' && (
                <div>
                  <label className="v-label">Amount Paid Now (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    max={grandTotal}
                    step="0.01"
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    placeholder={`Enter amount less than ${formatINR(grandTotal)}`}
                    className="v-input font-mono"
                    required
                  />
                </div>
              )}
              <div>
                <label className="v-label">Notes</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Shipping, PO ref, etc." className="v-input" />
              </div>
            </div>

            <div className="rounded-lg bg-paper border border-line p-3.5 space-y-1.5 text-[13px]">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>GST (CGST + SGST)</span>
                <span className="font-mono tabular-nums">{formatINR(taxTotal)}</span>
              </div>
              <div className="flex justify-between font-semibold text-ink text-[15px] pt-2 border-t border-line">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">{formatINR(grandTotal)}</span>
              </div>
              {paymentStatus !== 'paid' && (
                <>
                  <div className="flex justify-between text-ok pt-1.5 border-t border-line/70">
                    <span>Paid Amount</span>
                    <span className="font-mono font-medium tabular-nums">
                      {formatINR(effectivePaid)}
                    </span>
                  </div>
                  <div className="flex justify-between text-danger font-semibold">
                    <span>Pending Balance</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(effectivePending)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setOpenModal(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-primary">
              {txnType === 'sale' ? 'Save Invoice & Deduct Stock' : 'Save Bill & Add Stock'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice Preview (styled with Vyomara IntelliCRM --color-doc-* tokens) */}
      <Modal
        open={Boolean(previewTxn)}
        onClose={() => setPreviewTxn(null)}
        title={previewTxn ? `Document Preview — ${previewTxn.number}` : ''}
        maxWidth="max-w-2xl"
      >
        {previewTxn && (() => {
          const party = getPartyDisplay(previewTxn);
          return (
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
                      {previewTxn.type === 'sale' ? 'Tax Invoice' : 'Purchase Bill'}
                    </span>
                    <p className="font-mono text-[13px] font-semibold mt-1.5">{previewTxn.number}</p>
                    <p className="text-[12px] text-muted">{formatDate(previewTxn.date)}</p>
                  </div>
                </div>

                <div className="py-3 text-[12.5px]">
                  <p className="font-semibold text-muted uppercase text-[10.5px]">
                    {previewTxn.type === 'sale' ? 'Billed To' : 'Supplier'}
                  </p>
                  <p className="font-semibold mt-0.5">{party.name}</p>
                  {party.phone && <p className="font-mono text-[12px] text-muted">Mob: {party.phone}</p>}
                  {party.address && <p className="text-muted">{party.address}</p>}
                  {party.gstin && <p className="font-mono text-[11.5px]">GSTIN: {party.gstin}</p>}
                </div>

                <table className="w-full text-[12px] border border-doc-line mt-2">
                  <thead>
                    <tr className="bg-doc-head text-doc-ink">
                      <th className="text-left px-3 py-2 border-b border-doc-line">Item</th>
                      <th className="text-right px-3 py-2 border-b border-doc-line">Qty</th>
                      <th className="text-right px-3 py-2 border-b border-doc-line">Rate</th>
                      <th className="text-right px-3 py-2 border-b border-doc-line">GST</th>
                      <th className="text-right px-3 py-2 border-b border-doc-line">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewTxn.lines.map((l, i) => {
                      const it = state.items.find((x) => x.id === l.itemId);
                      const amt = l.qty * l.rate * (1 + l.gstRate / 100);
                      return (
                        <tr key={i} className="border-b border-doc-line">
                          <td className="px-3 py-2">{it?.name}</td>
                          <td className="px-3 py-2 text-right font-mono">{l.qty}</td>
                          <td className="px-3 py-2 text-right font-mono">{formatINR(l.rate)}</td>
                          <td className="px-3 py-2 text-right font-mono">{l.gstRate}%</td>
                          <td className="px-3 py-2 text-right font-mono font-medium">{formatINR(amt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="flex justify-end mt-4">
                  {(() => {
                    const { paid, pending } = getTxnAmounts(previewTxn);
                    return (
                      <div className="w-64 space-y-1 text-[12.5px]">
                        <div className="flex justify-between">
                          <span className="text-muted">Subtotal</span>
                          <span className="font-mono">{formatINR(previewTxn.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted">GST Total</span>
                          <span className="font-mono">{formatINR(previewTxn.taxTotal)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-[14px] pt-1.5 border-t border-doc-rule">
                          <span>Grand Total</span>
                          <span className="font-mono">{formatINR(previewTxn.grandTotal)}</span>
                        </div>
                        {pending > 0.01 && (
                          <>
                            <div className="flex justify-between text-ok pt-1">
                              <span>Paid</span>
                              <span className="font-mono font-medium">{formatINR(paid)}</span>
                            </div>
                            <div className="flex justify-between text-danger font-bold">
                              <span>Pending Due</span>
                              <span className="font-mono">{formatINR(pending)}</span>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="flex justify-end gap-2 no-print">
                <button onClick={() => shareWhatsApp(previewTxn)} className="v-btn-secondary">
                  <MessageCircle className="w-3.5 h-3.5 text-ok" /> Share WhatsApp
                </button>
                <button onClick={() => window.print()} className="v-btn-primary">
                  <Printer className="w-3.5 h-3.5" /> Print Invoice
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
