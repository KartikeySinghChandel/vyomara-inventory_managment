import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { downloadJSON } from '../lib/utils';

export const SettingsPage: React.FC = () => {
  const { state, updateSettings, importState, resetDemoData } = useInventory();
  const [form, setForm] = useState(state.settings);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setMsg('Settings saved locally.');
    setErr('');
    setTimeout(() => setMsg(''), 2500);
  };

  const handleExportBackup = () => {
    downloadJSON(`vyomara-inventory-backup-${new Date().toISOString().slice(0, 10)}.json`, state);
    setMsg('JSON backup downloaded.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importState(String(reader.result || ''));
      if (res.ok) {
        setMsg('Backup restored successfully.');
        setErr('');
      } else {
        setErr(res.error || 'Import failed.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      {msg && (
        <div className="rounded-lg bg-ok-soft text-ok text-[13px] px-4 py-2.5 border border-ok/20 font-medium">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg bg-danger-soft text-danger text-[13px] px-4 py-2.5 border border-danger/20 font-medium">
          {err}
        </div>
      )}

      <form onSubmit={handleSave} className="v-card p-5 space-y-4">
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Business Profile & Document Settings</h2>
          <p className="text-[12px] text-muted">Used across invoices, barcode labels, and printable reports.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="v-label">App Brand Name</label>
            <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="v-input" />
          </div>
          <div>
            <label className="v-label">Legal Company Name</label>
            <input value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} className="v-input" />
          </div>
          <div>
            <label className="v-label">GSTIN</label>
            <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="v-input font-mono" />
          </div>
          <div>
            <label className="v-label">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="v-input font-mono" />
          </div>
          <div className="sm:col-span-2">
            <label className="v-label">Registered Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="v-input" />
          </div>
          <div>
            <label className="v-label">Sales Invoice Prefix</label>
            <input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="v-input font-mono" />
          </div>
          <div>
            <label className="v-label">Purchase Bill Prefix</label>
            <input value={form.purchasePrefix} onChange={(e) => setForm({ ...form, purchasePrefix: e.target.value })} className="v-input font-mono" />
          </div>
          <div>
            <label className="v-label">Transfer Prefix</label>
            <input value={form.transferPrefix} onChange={(e) => setForm({ ...form, transferPrefix: e.target.value })} className="v-input font-mono" />
          </div>
          <div>
            <label className="v-label">Default Low Stock Threshold</label>
            <input type="number" min="0" value={form.defaultLowStock} onChange={(e) => setForm({ ...form, defaultLowStock: Number(e.target.value) || 0 })} className="v-input font-mono" />
          </div>
        </div>
        <div className="flex justify-end pt-3 border-t border-line">
          <button type="submit" className="v-btn-primary">
            <Save className="w-3.5 h-3.5" /> Save Settings
          </button>
        </div>
      </form>

      {/* Backup & Sync */}
      <div className="v-card p-5 space-y-4">
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Data Security, Backup & Restore</h2>
          <p className="text-[12px] text-muted">
            Export your complete inventory database as a JSON backup or restore a previously saved snapshot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={handleExportBackup} className="v-btn-accent">
            <Download className="w-3.5 h-3.5" /> Export JSON Backup
          </button>
          <button onClick={() => fileRef.current?.click()} className="v-btn-secondary">
            <Upload className="w-3.5 h-3.5" /> Restore Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            onClick={() => {
              if (confirm('Reset all data back to the Vyomara demo dataset?')) {
                resetDemoData();
                setMsg('Demo dataset restored.');
              }
            }}
            className="v-btn-danger ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
