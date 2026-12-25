import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { Modal } from './Modal';
import { useInventory } from '../store/inventoryStore';
import { TrackingType } from '../types/inventory';
import { downloadCSV, formatINR } from '../lib/utils';

interface ParsedRow {
  rowNum: number;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  hsn: string;
  unit: string;
  purchasePrice: number;
  salePrice: number;
  gstRate: number;
  openingStock: number;
  minStock: number;
  trackingType: TrackingType;
  error?: string;
  isDuplicate?: boolean;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseCsvText(
  text: string,
  existingSkus: Set<string>,
  defaultLowStock: number
): ParsedRow[] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = clean.split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const rawHeaders = parseCSVLine(lines[0]).map(normalizeHeader);
  const idx = (...candidates: string[]) => {
    for (const c of candidates) {
      const found = rawHeaders.indexOf(normalizeHeader(c));
      if (found !== -1) return found;
    }
    return -1;
  };

  const colSku = idx('sku', 'skucode', 'code', 'itemcode');
  const colBarcode = idx('barcode', 'ean', 'upc');
  const colName = idx('name', 'itemname', 'item', 'product', 'productname');
  const colCat = idx('category', 'group');
  const colHsn = idx('hsn', 'hsnsac', 'sac');
  const colUnit = idx('unit', 'uom');
  const colBuy = idx('purchaseprice', 'purchase', 'cost', 'buyprice', 'rate');
  const colSell = idx('saleprice', 'sellingprice', 'sale', 'price', 'mrp');
  const colGst = idx('gst', 'gstrate', 'gst%', 'tax', 'taxrate');
  const colStock = idx('totalstock', 'openingstock', 'stock', 'qty', 'quantity');
  const colMin = idx('minstock', 'minimumstock', 'reorderlevel', 'min');
  const colTrack = idx('tracking', 'trackingtype', 'mode');

  const rows: ParsedRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.every((c) => !c.trim())) continue;

    const get = (cIdx: number) => (cIdx >= 0 && cIdx < cols.length ? cols[cIdx].trim() : '');
    const name = get(colName);
    const sku = get(colSku) || (name ? `VYO-IMP-${String(100 + i)}` : '');
    const rawTrack = get(colTrack).toLowerCase();
    const trackingType: TrackingType =
      rawTrack === 'batch' || rawTrack === 'serial' ? rawTrack : 'standard';

    const num = (val: string, fallback = 0) => {
      const n = Number(val.replace(/[₹,\s%]/g, ''));
      return Number.isFinite(n) ? n : fallback;
    };

    const row: ParsedRow = {
      rowNum: i + 1,
      sku,
      barcode: get(colBarcode) || `8901234${String(Math.floor(100000 + Math.random() * 899999))}`,
      name,
      category: get(colCat) || 'General',
      hsn: get(colHsn) || '8471',
      unit: (get(colUnit) || 'PCS').toUpperCase(),
      purchasePrice: Math.max(0, num(get(colBuy))),
      salePrice: Math.max(0, num(get(colSell))),
      gstRate: Math.max(0, num(get(colGst), 18)),
      openingStock: Math.max(0, num(get(colStock))),
      minStock: Math.max(0, num(get(colMin), defaultLowStock)),
      trackingType,
      isDuplicate: sku ? existingSkus.has(sku.toLowerCase()) : false,
    };

    if (!name) {
      row.error = 'Missing Item Name';
    } else if (!sku) {
      row.error = 'Missing SKU';
    }

    rows.push(row);
  }

  return rows;
}

interface BulkImportModalProps {
  open: boolean;
  onClose: () => void;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({ open, onClose }) => {
  const { state, bulkImportItems } = useInventory();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [rawCsv, setRawCsv] = useState('');
  const [fileName, setFileName] = useState('');
  const [targetGodownId, setTargetGodownId] = useState(state.godowns[0]?.id || '');
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'update'>('skip');
  const [dragActive, setDragActive] = useState(false);
  const [resultMsg, setResultMsg] = useState('');

  const existingSkus = useMemo(
    () => new Set(state.items.map((i) => i.sku.toLowerCase())),
    [state.items]
  );

  const parsedRows = useMemo(
    () => (rawCsv.trim() ? parseCsvText(rawCsv, existingSkus, state.settings.defaultLowStock) : []),
    [rawCsv, existingSkus, state.settings.defaultLowStock]
  );

  const invalidCount = parsedRows.filter((r) => Boolean(r.error)).length;
  const newCount = parsedRows.filter((r) => !r.error && !r.isDuplicate).length;
  const dupCount = parsedRows.filter((r) => !r.error && r.isDuplicate).length;
  const importableCount = duplicateMode === 'update' ? newCount + dupCount : newCount;

  const resetAll = () => {
    setRawCsv('');
    setFileName('');
    setResultMsg('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleFile = (file: File) => {
    setFileName(file.name);
    setResultMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      setRawCsv(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    downloadCSV(
      'vyomara-items-import-template.csv',
      [
        'SKU',
        'Barcode',
        'Name',
        'Category',
        'HSN',
        'Unit',
        'Purchase Price',
        'Sale Price',
        'GST%',
        'Total Stock',
        'Min Stock',
        'Tracking',
      ],
      [
        ['VYO-CAB-801', '8901234008017', 'USB-C Braided Cable 2m', 'Accessories', '8544', 'PCS', 120, 299, 18, 50, 15, 'standard'],
        ['VYO-PAP-802', '8901234008024', 'A4 Thermal Sticker Sheet (100)', 'Consumables', '4811', 'BOX', 450, 690, 12, 30, 10, 'batch'],
      ]
    );
  };

  const handleCommit = () => {
    const valid = parsedRows.filter((r) => !r.error);
    if (valid.length === 0) return;

    const summary = bulkImportItems(
      valid.map((r) => ({
        sku: r.sku,
        barcode: r.barcode,
        name: r.name,
        category: r.category,
        hsn: r.hsn,
        unit: r.unit,
        purchasePrice: r.purchasePrice,
        salePrice: r.salePrice,
        gstRate: r.gstRate,
        openingStock: r.openingStock,
        minStock: r.minStock,
        trackingType: r.trackingType,
      })),
      targetGodownId,
      duplicateMode
    );

    setResultMsg(
      `Imported ${summary.added} new item(s), updated ${summary.updated}, skipped ${summary.skipped}.`
    );
    setTimeout(() => {
      handleClose();
    }, 1100);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Bulk Import Items (CSV)"
      subtitle="Upload a CSV file or paste rows from Excel/Google Sheets — matches Export CSV format"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {resultMsg && (
          <div className="rounded-lg bg-ok-soft border border-ok/25 text-ok text-[13px] font-medium px-4 py-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {resultMsg}
          </div>
        )}

        {/* Top options bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
          <div className="inline-flex rounded-lg bg-well p-1">
            <button
              type="button"
              onClick={() => setInputMode('upload')}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition ${
                inputMode === 'upload' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Upload CSV File
            </button>
            <button
              type="button"
              onClick={() => setInputMode('paste')}
              className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium inline-flex items-center gap-1.5 transition ${
                inputMode === 'paste' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" /> Paste CSV Data
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="v-btn-secondary text-[12.5px]"
          >
            <Download className="w-3.5 h-3.5" /> Download Sample CSV
          </button>
        </div>

        {/* Upload / Paste Area */}
        {inputMode === 'upload' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-7 text-center cursor-pointer transition ${
              dragActive
                ? 'border-accent bg-accent-soft/50'
                : 'border-line-strong bg-paper/60 hover:border-accent/60'
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv,text/plain"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            <FileSpreadsheet className="w-8 h-8 text-accent mx-auto mb-2" />
            <p className="text-[13.5px] font-medium text-ink">
              {fileName ? fileName : 'Drop your CSV file here, or click to browse'}
            </p>
            <p className="text-[11.5px] text-muted mt-1">
              Columns: SKU, Barcode, Name, Category, HSN, Unit, Purchase Price, Sale Price, GST%, Total Stock, Min Stock, Tracking
            </p>
          </div>
        ) : (
          <div>
            <label className="v-label">Paste CSV with header row</label>
            <textarea
              rows={5}
              value={rawCsv}
              onChange={(e) => setRawCsv(e.target.value)}
              placeholder={`SKU,Barcode,Name,Category,HSN,Unit,Purchase Price,Sale Price,GST%,Total Stock,Min Stock,Tracking\nVYO-CAB-801,8901234008017,USB-C Cable 2m,Accessories,8544,PCS,120,299,18,50,15,standard`}
              className="v-input font-mono text-[12px]"
            />
          </div>
        )}

        {/* Import Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="v-label">Godown for Opening Stock</label>
            <select
              value={targetGodownId}
              onChange={(e) => setTargetGodownId(e.target.value)}
              className="v-input"
            >
              {state.godowns.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="v-label">If SKU Already Exists</label>
            <select
              value={duplicateMode}
              onChange={(e) => setDuplicateMode(e.target.value as 'skip' | 'update')}
              className="v-input"
            >
              <option value="skip">Skip existing SKUs</option>
              <option value="update">Update existing item details</option>
            </select>
          </div>
        </div>

        {/* Preview Table */}
        {parsedRows.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="v-badge-neutral font-mono">{parsedRows.length} rows parsed</span>
                <span className="v-badge-ok font-mono">{newCount} new</span>
                {dupCount > 0 && (
                  <span className="v-badge-warn font-mono">
                    {dupCount} duplicate ({duplicateMode})
                  </span>
                )}
                {invalidCount > 0 && (
                  <span className="v-badge-danger font-mono">{invalidCount} invalid</span>
                )}
              </div>
              <button type="button" onClick={resetAll} className="text-[12px] text-muted hover:text-ink">
                Clear
              </button>
            </div>

            <div className="border border-line rounded-lg overflow-hidden max-h-[240px] overflow-y-auto">
              <table className="w-full text-[12px]">
                <thead className="sticky top-0 bg-paper">
                  <tr>
                    <th className="v-th py-2">#</th>
                    <th className="v-th py-2">Item / SKU</th>
                    <th className="v-th py-2">Category</th>
                    <th className="v-th py-2 text-right">Buy</th>
                    <th className="v-th py-2 text-right">Sale</th>
                    <th className="v-th py-2 text-right">Stock</th>
                    <th className="v-th py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 50).map((r) => (
                    <tr key={r.rowNum} className={r.error ? 'bg-danger-soft/40' : 'hover:bg-paper/60'}>
                      <td className="v-td py-2 font-mono text-muted">{r.rowNum}</td>
                      <td className="v-td py-2">
                        <div className="font-medium text-ink">{r.name || '—'}</div>
                        <div className="font-mono text-[11px] text-muted">{r.sku || '—'}</div>
                      </td>
                      <td className="v-td py-2 text-muted">{r.category}</td>
                      <td className="v-td py-2 text-right font-mono tabular-nums">{formatINR(r.purchasePrice)}</td>
                      <td className="v-td py-2 text-right font-mono tabular-nums">{formatINR(r.salePrice)}</td>
                      <td className="v-td py-2 text-right font-mono tabular-nums">
                        {r.openingStock} {r.unit}
                      </td>
                      <td className="v-td py-2">
                        {r.error ? (
                          <span className="v-badge-danger inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" /> {r.error}
                          </span>
                        ) : r.isDuplicate ? (
                          <span className={duplicateMode === 'update' ? 'v-badge-accent' : 'v-badge-warn'}>
                            {duplicateMode === 'update' ? 'Will Update' : 'Skip'}
                          </span>
                        ) : (
                          <span className="v-badge-ok">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 50 && (
              <p className="text-[11px] text-muted">Showing first 50 of {parsedRows.length} rows.</p>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <button type="button" onClick={handleClose} className="v-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            disabled={importableCount === 0}
            onClick={handleCommit}
            className="v-btn-primary"
          >
            <Upload className="w-3.5 h-3.5" />
            Import {importableCount > 0 ? `${importableCount} Item(s)` : 'Items'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
