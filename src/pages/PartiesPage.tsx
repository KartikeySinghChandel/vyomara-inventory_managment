import React, { useState } from 'react';
import { Mail, MapPin, Phone, Plus, Trash2 } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { PartyType } from '../types/inventory';
import { formatINR } from '../lib/utils';
import { Modal } from '../components/Modal';

export const PartiesPage: React.FC = () => {
  const { state, addParty, deleteParty } = useInventory();
  const [filter, setFilter] = useState<'all' | PartyType>('all');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'customer' as PartyType,
    name: '',
    gstin: '',
    phone: '',
    email: '',
    city: '',
    state: 'Maharashtra',
    address: '',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addParty(form);
    setOpen(false);
    setForm({
      type: 'customer',
      name: '',
      gstin: '',
      phone: '',
      email: '',
      city: '',
      state: 'Maharashtra',
      address: '',
    });
  };

  const filtered = state.parties.filter((p) => filter === 'all' || p.type === filter);

  return (
    <div className="space-y-4">
      <div className="v-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-well p-1">
          {[
            { id: 'all', label: 'All Parties' },
            { id: 'customer', label: 'Customers' },
            { id: 'supplier', label: 'Suppliers' },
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
        <button onClick={() => setOpen(true)} className="v-btn-primary">
          <Plus className="w-3.5 h-3.5" /> Add Party
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const totalBiz = state.transactions
            .filter((t) => t.partyId === p.id)
            .reduce((s, t) => s + t.grandTotal, 0);
          const txnCount = state.transactions.filter((t) => t.partyId === p.id).length;

          return (
            <div key={p.id} className="v-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[14px] font-semibold text-ink truncate">{p.name}</h3>
                  <p className="text-[11.5px] font-mono text-muted mt-0.5">{p.gstin || 'Unregistered'}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={p.type === 'customer' ? 'v-badge-accent capitalize' : 'v-badge-ok capitalize'}>
                    {p.type}
                  </span>
                  <button
                    onClick={() => {
                      if (confirm(`Remove "${p.name}"?`)) deleteParty(p.id);
                    }}
                    className="p-1 rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 text-[12.5px] text-ink-soft">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="font-mono">{p.phone || '—'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">{p.email || '—'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span className="truncate">{p.city ? `${p.city}, ${p.state}` : p.address || '—'}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between text-[12.5px]">
                <span className="text-muted">{txnCount} transaction(s)</span>
                <span className="font-mono font-semibold text-ink tabular-nums">{formatINR(totalBiz)}</span>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Customer or Supplier" maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">Party Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as PartyType })}
                className="v-input"
              >
                <option value="customer">Customer</option>
                <option value="supplier">Supplier</option>
              </select>
            </div>
            <div>
              <label className="v-label">GSTIN</label>
              <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="v-input font-mono" />
            </div>
          </div>
          <div>
            <label className="v-label">Business / Party Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="v-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="v-input font-mono" />
            </div>
            <div>
              <label className="v-label">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="v-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="v-label">City</label>
              <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="v-input" />
            </div>
            <div>
              <label className="v-label">State</label>
              <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="v-input" />
            </div>
          </div>
          <div>
            <label className="v-label">Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="v-input" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setOpen(false)} className="v-btn-secondary">Cancel</button>
            <button type="submit" className="v-btn-primary">Save Party</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
