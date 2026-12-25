import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Search, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import { useInventory } from '../store/inventoryStore';
import { Item, TrackingType } from '../types/inventory';
import {
  downloadCSV,
  formatINR,
  formatNum,
  getStockStatus,
  getTotalStock,
} from '../lib/utils';
import { Modal } from '../components/Modal';
import { BulkImportModal } from '../components/BulkImportModal';

export const ItemsPage: React.FC = () => {
  const { state, addItem, updateItem, deleteItem, adjustStock } = useInventory();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ok' | 'low' | 'out'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [adjustItem, setAdjustItem] = useState<Item | null>(null);
  const [adjGodownId, setAdjGodownId] = useState(state.godowns[0]?.id || '');
  const [adjDelta, setAdjDelta] = useState('');
  const [adjNote, setAdjNote] = useState('');
  const [adjError, setAdjError] = useState('');

  const [form, setForm] = useState({
    sku: '',
    barcode: '',
    name: '',
    category: 'POS Hardware',
    hsn: '8471',
    unit: 'PCS',
    purchasePrice: '0',
    salePrice: '0',
    gstRate: '18',
    minStock: String(state.settings.defaultLowStock),
    trackingType: 'standard' as TrackingType,
    openingGodownId: state.godowns[0]?.id || '',
    openingQty: '0',
  });

  const categories = useMemo(
    () => Array.from(new Set(state.items.map((i) => i.category))).sort(),
    [state.items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && getStockStatus(item) !== statusFilter) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.barcode.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [state.items, search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    const randCode = String(Math.floor(100000 + Math.random() * 899999));
    setForm({
      sku: `VYO-NEW-${randCode.slice(0, 3)}`,
      barcode: `8901234${randCode}`,
      name: '',
      category: categories[0] || 'General',
      hsn: '8471',
      unit: 'PCS',
      purchasePrice: '',
      salePrice: '',
      gstRate: '18',
      minStock: String(state.settings.defaultLowStock),
      trackingType: 'standard',
      openingGodownId: state.godowns[0]?.id || '',
      openingQty: '0',
    });
    setModalOpen(true);
  };

  const openEdit = (item: Item) => {
    setEditing(item);
    setForm({
      sku: item.sku,
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      hsn: item.hsn,
      unit: item.unit,
      purchasePrice: String(item.purchasePrice),
      salePrice: String(item.salePrice),
      gstRate: String(item.gstRate),
      minStock: String(item.minStock),
      trackingType: item.trackingType,
      openingGodownId: state.godowns[0]?.id || '',
      openingQty: '0',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return;
    if (editing) {
      updateItem(editing.id, {
        sku: form.sku.trim(),
        barcode: form.barcode.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        hsn: form.hsn.trim(),
        unit: form.unit.trim().toUpperCase(),
        purchasePrice: Number(form.purchasePrice) || 0,
        salePrice: Number(form.salePrice) || 0,
        gstRate: Number(form.gstRate) || 0,
        minStock: Number(form.minStock) || 0,
        trackingType: form.trackingType,
      });
    } else {
      const openingQty = Math.max(0, Number(form.openingQty) || 0);
      addItem({
        sku: form.sku.trim(),
        barcode: form.barcode.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        hsn: form.hsn.trim(),
        unit: form.unit.trim().toUpperCase(),
        purchasePrice: Number(form.purchasePrice) || 0,
        salePrice: Number(form.salePrice) || 0,
        gstRate: Number(form.gstRate) || 0,
        minStock: Number(form.minStock) || 0,
        trackingType: form.trackingType,
        stockByGodown: openingQty > 0 && form.openingGodownId ? { [form.openingGodownId]: openingQty } : {},
        isActive: true,
      });
    }
    setModalOpen(false);
  };

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem) return;
    const res = adjustStock(adjustItem.id, adjGodownId, Number(adjDelta), adjNote);
    if (!res.ok) {
      setAdjError(res.error || 'Could not adjust stock.');
      return;
    }
    setAdjustItem(null);
    setAdjDelta('');
    setAdjNote('');
    setAdjError('');
  };

  const exportCsv = () => {
    downloadCSV(
      'vyomara-items-catalog.csv',
      ['SKU', 'Barcode', 'Name', 'Category', 'HSN', 'Unit', 'Purchase Price', 'Sale Price', 'GST%', 'Total Stock', 'Min Stock', 'Tracking'],
      filtered.map((i) => [
        i.sku,
        i.barcode,
        i.name,
        i.category,
        i.hsn,
        i.unit,
        i.purchasePrice,
        i.salePrice,
        i.gstRate,
        getTotalStock(i),
        i.minStock,
        i.trackingType,
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="v-card p-3.5 flex flex-col md:flex-row md:items-center gap-3 justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, SKU, or barcode..."
              className="v-input pl-9"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="v-input w-auto min-w-[150px]"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="v-input w-auto min-w-[140px]"
          >
            <option value="ALL">All Stock Status</option>
            <option value="ok">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button onClick={() => setImportOpen(true)} className="v-btn-secondary">
            <Upload className="w-3.5 h-3.5" /> Bulk Import
          </button>
          <button onClick={exportCsv} className="v-btn-secondary">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button onClick={openCreate} className="v-btn-primary">
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="v-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="v-th">Item / SKU</th>
                <th className="v-th">Category</th>
                <th className="v-th">Tracking</th>
                <th className="v-th text-right">Purchase</th>
                <th className="v-th text-right">Sale Price</th>
                <th className="v-th text-right">GST</th>
                <th className="v-th text-right">Stock</th>
                <th className="v-th">Status</th>
                <th className="v-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const total = getTotalStock(item);
                const status = getStockStatus(item);
                return (
                  <tr key={item.id} className="hover:bg-paper/60 transition-colors">
                    <td className="v-td">
                      <div className="font-medium text-ink">{item.name}</div>
                      <div className="text-[11.5px] text-muted font-mono">
                        {item.sku} · {item.barcode}
                      </div>
                    </td>
                    <td className="v-td text-muted">{item.category}</td>
                    <td className="v-td">
                      <span className="v-badge-neutral capitalize">{item.trackingType}</span>
                    </td>
                    <td className="v-td text-right font-mono tabular-nums">{formatINR(item.purchasePrice)}</td>
                    <td className="v-td text-right font-mono font-medium text-ink tabular-nums">
                      {formatINR(item.salePrice)}
                    </td>
                    <td className="v-td text-right font-mono text-muted">{item.gstRate}%</td>
                    <td className="v-td text-right font-mono font-semibold text-ink tabular-nums whitespace-nowrap">
                      {formatNum(total)} <span className="text-[11px] font-normal text-muted">{item.unit}</span>
                    </td>
                    <td className="v-td">
                      {status === 'out' && <span className="v-badge-danger">Out of Stock</span>}
                      {status === 'low' && <span className="v-badge-warn">Low Stock</span>}
                      {status === 'ok' && <span className="v-badge-ok">Healthy</span>}
                    </td>
                    <td className="v-td text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setAdjustItem(item);
                            setAdjGodownId(state.godowns[0]?.id || '');
                            setAdjDelta('');
                            setAdjNote('');
                            setAdjError('');
                          }}
                          title="Adjust stock"
                          className="p-1.5 rounded-lg text-ink-soft hover:bg-well hover:text-accent transition"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEdit(item)}
                          title="Edit item"
                          className="p-1.5 rounded-lg text-ink-soft hover:bg-well hover:text-ink transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete "${item.name}"?`)) deleteItem(item.id);
                          }}
                          title="Delete item"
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
                  <td colSpan={9} className="v-td text-center py-10 text-muted">
                    No items match your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Item Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Item' : 'Add New Item'}
        subtitle="Configure pricing, GST rate, tracking mode, and low-stock threshold"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="v-label">Item Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Thermal Receipt Printer 80mm"
                className="v-input"
              />
            </div>
            <div>
              <label className="v-label">SKU Code *</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Barcode (Code128 / EAN)</label>
              <input
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Category</label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="v-input"
              />
            </div>
            <div>
              <label className="v-label">HSN / SAC</label>
              <input
                value={form.hsn}
                onChange={(e) => setForm({ ...form, hsn: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Purchase Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.purchasePrice}
                onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Sale Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.salePrice}
                onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="v-input"
              >
                <option value="PCS">PCS</option>
                <option value="BOX">BOX</option>
                <option value="ROLL">ROLL</option>
                <option value="BTL">BTL</option>
                <option value="KG">KG</option>
                <option value="LTR">LTR</option>
                <option value="MTR">MTR</option>
              </select>
            </div>
            <div>
              <label className="v-label">GST Rate (%)</label>
              <select
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
                className="v-input font-mono"
              >
                {[0, 5, 12, 18, 28].map((r) => (
                  <option key={r} value={r}>{r}%</option>
                ))}
              </select>
            </div>
            <div>
              <label className="v-label">Min Stock Alert Threshold</label>
              <input
                type="number"
                min="0"
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Tracking Mode</label>
              <select
                value={form.trackingType}
                onChange={(e) => setForm({ ...form, trackingType: e.target.value as TrackingType })}
                className="v-input"
              >
                <option value="standard">Standard Quantity</option>
                <option value="batch">Batch & Expiry (FEFO)</option>
                <option value="serial">Serial / IMEI Number</option>
              </select>
            </div>

            {!editing && (
              <>
                <div>
                  <label className="v-label">Opening Godown</label>
                  <select
                    value={form.openingGodownId}
                    onChange={(e) => setForm({ ...form, openingGodownId: e.target.value })}
                    className="v-input"
                  >
                    {state.godowns.map((g) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="v-label">Opening Stock Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={form.openingQty}
                    onChange={(e) => setForm({ ...form, openingQty: e.target.value })}
                    className="v-input font-mono"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button type="button" onClick={() => setModalOpen(false)} className="v-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="v-btn-primary">
              {editing ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manual Stock Adjust Modal */}
      <Modal
        open={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title="Adjust Stock Level"
        subtitle={adjustItem ? `${adjustItem.name} (${adjustItem.sku})` : ''}
        maxWidth="max-w-md"
      >
        {adjustItem && (
          <form onSubmit={handleAdjust} className="space-y-4">
            {adjError && (
              <div className="rounded-lg bg-danger-soft text-danger text-[12.5px] px-3 py-2 border border-danger/20">
                {adjError}
              </div>
            )}
            <div>
              <label className="v-label">Godown</label>
              <select
                value={adjGodownId}
                onChange={(e) => setAdjGodownId(e.target.value)}
                className="v-input"
              >
                {state.godowns.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} (Available: {adjustItem.stockByGodown[g.id] || 0} {adjustItem.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="v-label">Quantity Change (use - for reduction)</label>
              <input
                type="number"
                required
                value={adjDelta}
                onChange={(e) => setAdjDelta(e.target.value)}
                placeholder="e.g., 10 or -3"
                className="v-input font-mono"
              />
            </div>
            <div>
              <label className="v-label">Reason / Note</label>
              <input
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
                placeholder="e.g., Physical stock audit correction"
                className="v-input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button type="button" onClick={() => setAdjustItem(null)} className="v-btn-secondary">
                Cancel
              </button>
              <button type="submit" className="v-btn-accent">
                Apply Adjustment
              </button>
            </div>
          </form>
        )}
      </Modal>

      <BulkImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
};
