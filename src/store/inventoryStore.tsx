import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppSettings,
  BOM,
  Godown,
  InventoryState,
  Item,
  Party,
  PaymentStatus,
  POLine,
  POStatus,
  PurchaseOrder,
  SerialUnit,
  StockMovement,
  TransactionLine,
  TransactionType,
  TransferLine,
} from '../types/inventory';
import { SEED_STATE } from '../data/seed';
import { todayISO, uid } from '../lib/utils';

const STORAGE_KEY = 'vyomara_inventory_v1';

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface InventoryContextValue {
  state: InventoryState;
  addItem: (item: Omit<Item, 'id' | 'createdAt' | 'lastSoldAt' | 'lastPurchasedAt'>) => string;
  bulkImportItems: (
    rows: {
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
      trackingType: Item['trackingType'];
    }[],
    godownId: string,
    duplicateMode: 'skip' | 'update'
  ) => { added: number; updated: number; skipped: number };
  updateItem: (id: string, patch: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  adjustStock: (itemId: string, godownId: string, qtyDelta: number, note?: string) => ActionResult;
  addGodown: (godown: Omit<Godown, 'id'>) => void;
  updateGodown: (id: string, patch: Partial<Godown>) => void;
  addParty: (party: Omit<Party, 'id'>) => void;
  deleteParty: (id: string) => void;
  createTransaction: (payload: {
    type: TransactionType;
    partyId: string;
    partyName?: string;
    partyPhone?: string;
    godownId: string;
    date: string;
    lines: TransactionLine[];
    paymentStatus: PaymentStatus;
    amountPaid?: number;
    notes?: string;
  }) => ActionResult;
  recordPayment: (txnId: string, amount: number) => ActionResult;
  createPO: (payload: {
    distributorId?: string;
    distributorName: string;
    distributorPhone: string;
    godownId: string;
    date: string;
    expectedDate?: string;
    lines: POLine[];
    notes?: string;
  }) => ActionResult;
  updatePOStatus: (id: string, status: POStatus) => void;
  deletePO: (id: string) => void;
  convertPOToBill: (id: string) => ActionResult;
  createTransfer: (payload: {
    fromGodownId: string;
    toGodownId: string;
    date: string;
    lines: TransferLine[];
    notes?: string;
  }) => ActionResult;
  addSerial: (serial: Omit<SerialUnit, 'id' | 'updatedAt'>) => void;
  updateSerialStatus: (id: string, status: SerialUnit['status'], invoiceRef?: string) => void;
  addBOM: (bom: Omit<BOM, 'id'>) => void;
  deleteBOM: (id: string) => void;
  runWorkOrder: (bomId: string, godownId: string, batchesBuilt: number, notes?: string) => ActionResult;
  updateSettings: (patch: Partial<AppSettings>) => void;
  importState: (json: string) => ActionResult;
  resetDemoData: () => void;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

function loadState(): InventoryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STATE;
    const parsed = JSON.parse(raw) as InventoryState;
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.godowns)) {
      return SEED_STATE;
    }
    return parsed;
  } catch {
    return SEED_STATE;
  }
}

export const InventoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<InventoryState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const addItem: InventoryContextValue['addItem'] = (input) => {
    const id = uid('itm');
    const now = todayISO();
    const newItem: Item = {
      ...input,
      id,
      createdAt: now,
      lastSoldAt: null,
      lastPurchasedAt: now,
    };
    const newMovements: StockMovement[] = Object.entries(input.stockByGodown)
      .filter(([, qty]) => qty > 0)
      .map(([godownId, qty]) => ({
        id: uid('mov'),
        date: now,
        type: 'opening',
        itemId: id,
        godownId,
        qtyDelta: qty,
        balanceAfter: qty,
        reference: 'OPENING',
        note: 'Opening stock on item creation',
      }));
    setState((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
      movements: [...newMovements, ...prev.movements],
    }));
    return id;
  };

  const bulkImportItems: InventoryContextValue['bulkImportItems'] = (
    rows,
    godownId,
    duplicateMode
  ) => {
    const now = todayISO();
    const nextItems = [...state.items];
    const newMovements: StockMovement[] = [];
    const existingKeys = new Set(nextItems.map((it) => it.sku.toLowerCase()));
    let added = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of rows) {
      const key = row.sku.toLowerCase();
      if (existingKeys.has(key)) {
        if (duplicateMode === 'skip') {
          skipped++;
          continue;
        }
        const existingIdx = nextItems.findIndex((it) => it.sku.toLowerCase() === key);
        if (existingIdx !== -1) {
          const existing = nextItems[existingIdx];
          nextItems[existingIdx] = {
            ...existing,
            barcode: row.barcode || existing.barcode,
            name: row.name,
            category: row.category,
            hsn: row.hsn,
            unit: row.unit,
            purchasePrice: row.purchasePrice,
            salePrice: row.salePrice,
            gstRate: row.gstRate,
            minStock: row.minStock,
            trackingType: row.trackingType,
          };
          updated++;
        }
      } else {
        const id = uid('itm');
        const stockByGodown: Record<string, number> =
          row.openingStock > 0 && godownId ? { [godownId]: row.openingStock } : {};
        nextItems.unshift({
          id,
          sku: row.sku,
          barcode: row.barcode,
          name: row.name,
          category: row.category,
          hsn: row.hsn,
          unit: row.unit,
          purchasePrice: row.purchasePrice,
          salePrice: row.salePrice,
          gstRate: row.gstRate,
          minStock: row.minStock,
          trackingType: row.trackingType,
          stockByGodown,
          lastSoldAt: null,
          lastPurchasedAt: now,
          createdAt: now,
          isActive: true,
        });
        existingKeys.add(key);

        if (row.openingStock > 0 && godownId) {
          newMovements.push({
            id: uid('mov'),
            date: now,
            type: 'opening',
            itemId: id,
            godownId,
            qtyDelta: row.openingStock,
            balanceAfter: row.openingStock,
            reference: 'BULK-IMPORT',
            note: 'Opening stock via CSV bulk import',
          });
        }
        added++;
      }
    }

    setState((prev) => ({
      ...prev,
      items: nextItems,
      movements: [...newMovements, ...prev.movements],
    }));

    return { added, updated, skipped };
  };

  const updateItem: InventoryContextValue['updateItem'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const deleteItem: InventoryContextValue['deleteItem'] = (id) => {
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
      batches: prev.batches.filter((b) => b.itemId !== id),
      serials: prev.serials.filter((s) => s.itemId !== id),
    }));
  };

  const adjustStock: InventoryContextValue['adjustStock'] = (itemId, godownId, qtyDelta, note) => {
    if (!qtyDelta) return { ok: false, error: 'Quantity change cannot be zero.' };
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return { ok: false, error: 'Item not found.' };
    const current = item.stockByGodown[godownId] || 0;
    const next = current + qtyDelta;
    if (next < 0) {
      return { ok: false, error: `Insufficient stock in selected godown (Available: ${current} ${item.unit}).` };
    }
    const mov: StockMovement = {
      id: uid('mov'),
      date: todayISO(),
      type: 'adjust',
      itemId,
      godownId,
      qtyDelta,
      balanceAfter: next,
      reference: 'ADJ-MANUAL',
      note: note || 'Manual stock adjustment',
    };
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId
          ? { ...it, stockByGodown: { ...it.stockByGodown, [godownId]: next } }
          : it
      ),
      movements: [mov, ...prev.movements],
    }));
    return { ok: true };
  };

  const addGodown: InventoryContextValue['addGodown'] = (godown) => {
    setState((prev) => ({
      ...prev,
      godowns: [...prev.godowns, { ...godown, id: uid('gdn') }],
    }));
  };

  const updateGodown: InventoryContextValue['updateGodown'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      godowns: prev.godowns.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  };

  const addParty: InventoryContextValue['addParty'] = (party) => {
    setState((prev) => ({
      ...prev,
      parties: [{ ...party, id: uid('pty') }, ...prev.parties],
    }));
  };

  const deleteParty: InventoryContextValue['deleteParty'] = (id) => {
    setState((prev) => ({
      ...prev,
      parties: prev.parties.filter((p) => p.id !== id),
    }));
  };

  const createTransaction: InventoryContextValue['createTransaction'] = (payload) => {
    if (payload.lines.length === 0) return { ok: false, error: 'Add at least one line item.' };

    // Validate stock for sales
    if (payload.type === 'sale') {
      for (const line of payload.lines) {
        if (line.qty <= 0) return { ok: false, error: 'Line quantity must be greater than zero.' };
        const item = state.items.find((i) => i.id === line.itemId);
        if (!item) return { ok: false, error: 'Referenced item not found.' };
        const avail = item.stockByGodown[payload.godownId] || 0;
        if (line.qty > avail) {
          return {
            ok: false,
            error: `Insufficient stock for ${item.name} (Available: ${avail} ${item.unit}, Required: ${line.qty}).`,
          };
        }
      }
    }

    const prefix =
      payload.type === 'purchase' ? state.settings.purchasePrefix : state.settings.invoicePrefix;
    const seq = state.transactions.filter((t) => t.type === payload.type).length + 101;
    const number = `${prefix}${String(seq).padStart(4, '0')}`;

    const subtotal = payload.lines.reduce((s, l) => s + l.qty * l.rate, 0);
    const taxTotal = payload.lines.reduce((s, l) => s + (l.qty * l.rate * l.gstRate) / 100, 0);
    const grandTotal = subtotal + taxTotal;
    let amountPaid = 0;
    if (payload.paymentStatus === 'paid') {
      amountPaid = grandTotal;
    } else if (payload.paymentStatus === 'partial') {
      const entered = Number(payload.amountPaid ?? 0);
      amountPaid = Math.min(grandTotal, Math.max(0, Number.isFinite(entered) ? entered : 0));
    }
    const derivedStatus: PaymentStatus =
      amountPaid >= grandTotal - 0.01 ? 'paid' : amountPaid > 0 ? 'partial' : 'unpaid';

    const txn = {
      id: uid('txn'),
      type: payload.type,
      number,
      date: payload.date,
      partyId: payload.partyId,
      partyName: payload.partyName?.trim() || undefined,
      partyPhone: payload.partyPhone?.trim() || undefined,
      godownId: payload.godownId,
      lines: payload.lines,
      subtotal,
      taxTotal,
      grandTotal,
      amountPaid,
      paymentStatus: derivedStatus,
      notes: payload.notes,
    };

    const partyName =
      payload.partyName?.trim() ||
      state.parties.find((p) => p.id === payload.partyId)?.name ||
      'Walk-in Customer';
    const newMovements: StockMovement[] = [];
    const newBatches = [...state.batches];

    const updatedItems = state.items.map((item) => {
      const matched = payload.lines.filter((l) => l.itemId === item.id);
      if (matched.length === 0) return item;
      let bal = item.stockByGodown[payload.godownId] || 0;
      for (const line of matched) {
        const delta = payload.type === 'purchase' ? line.qty : -line.qty;
        bal += delta;
        newMovements.push({
          id: uid('mov'),
          date: payload.date,
          type: payload.type,
          itemId: item.id,
          godownId: payload.godownId,
          qtyDelta: delta,
          balanceAfter: bal,
          reference: number,
          note: partyName,
        });
        if (payload.type === 'purchase' && line.batchNo && line.expiryDate) {
          newBatches.unshift({
            id: uid('bat'),
            itemId: item.id,
            godownId: payload.godownId,
            batchNo: line.batchNo,
            mfgDate: line.mfgDate || payload.date,
            expiryDate: line.expiryDate,
            quantity: line.qty,
            purchasePrice: line.rate,
          });
        }
      }
      return {
        ...item,
        stockByGodown: { ...item.stockByGodown, [payload.godownId]: bal },
        lastSoldAt: payload.type === 'sale' ? payload.date : item.lastSoldAt,
        lastPurchasedAt: payload.type === 'purchase' ? payload.date : item.lastPurchasedAt,
      };
    });

    setState((prev) => ({
      ...prev,
      items: updatedItems,
      batches: newBatches,
      transactions: [txn, ...prev.transactions],
      movements: [...newMovements, ...prev.movements],
    }));

    return { ok: true };
  };

  const recordPayment: InventoryContextValue['recordPayment'] = (txnId, amount) => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) {
      return { ok: false, error: 'Enter a valid payment amount greater than 0.' };
    }
    const target = state.transactions.find((t) => t.id === txnId);
    if (!target) return { ok: false, error: 'Transaction not found.' };

    const currentPaid =
      target.amountPaid !== undefined
        ? target.amountPaid
        : target.paymentStatus === 'paid'
        ? target.grandTotal
        : 0;
    const nextPaid = Math.min(target.grandTotal, currentPaid + val);
    const nextStatus: PaymentStatus =
      nextPaid >= target.grandTotal - 0.01 ? 'paid' : nextPaid > 0 ? 'partial' : 'unpaid';

    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === txnId ? { ...t, amountPaid: nextPaid, paymentStatus: nextStatus } : t
      ),
    }));
    return { ok: true };
  };

  const createPO: InventoryContextValue['createPO'] = (payload) => {
    if (!payload.distributorName.trim()) {
      return { ok: false, error: 'Please enter or select a distributor name.' };
    }
    if (payload.lines.length === 0) {
      return { ok: false, error: 'Add at least one material/item to the PO list.' };
    }
    const existing = state.purchaseOrders || [];
    const prefix = state.settings.poPrefix || 'PO-2026-';
    const number = `${prefix}${String(existing.length + 1).padStart(4, '0')}`;
    const po: PurchaseOrder = {
      id: uid('po'),
      number,
      date: payload.date,
      expectedDate: payload.expectedDate || undefined,
      distributorId: payload.distributorId || undefined,
      distributorName: payload.distributorName.trim(),
      distributorPhone: payload.distributorPhone.trim(),
      godownId: payload.godownId,
      lines: payload.lines,
      status: 'draft',
      notes: payload.notes?.trim() || undefined,
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [po, ...(prev.purchaseOrders || [])],
    }));
    return { ok: true };
  };

  const updatePOStatus: InventoryContextValue['updatePOStatus'] = (id, status) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: (prev.purchaseOrders || []).map((po) =>
        po.id === id ? { ...po, status } : po
      ),
    }));
  };

  const deletePO: InventoryContextValue['deletePO'] = (id) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: (prev.purchaseOrders || []).filter((po) => po.id !== id),
    }));
  };

  const convertPOToBill: InventoryContextValue['convertPOToBill'] = (id) => {
    const po = (state.purchaseOrders || []).find((p) => p.id === id);
    if (!po) return { ok: false, error: 'Purchase Order not found.' };
    const matchedLines = po.lines.filter((l) => Boolean(l.itemId));
    if (matchedLines.length === 0) {
      return {
        ok: false,
        error: 'This PO only contains custom (non-catalog) items. Create them in Items & Catalog first.',
      };
    }
    const res = createTransaction({
      type: 'purchase',
      partyId: po.distributorId || '',
      partyName: po.distributorName,
      partyPhone: po.distributorPhone,
      godownId: po.godownId,
      date: todayISO(),
      lines: matchedLines.map((l) => {
        const it = state.items.find((x) => x.id === l.itemId);
        return {
          itemId: l.itemId!,
          qty: l.qty,
          rate: l.expectedRate || it?.purchasePrice || 0,
          gstRate: it?.gstRate ?? 18,
        };
      }),
      paymentStatus: 'unpaid',
      notes: `Converted from ${po.number}${po.notes ? ` · ${po.notes}` : ''}`,
    });
    if (!res.ok) return res;
    updatePOStatus(id, 'converted');
    return { ok: true };
  };

  const createTransfer: InventoryContextValue['createTransfer'] = (payload) => {
    if (payload.fromGodownId === payload.toGodownId) {
      return { ok: false, error: 'Source and destination godowns must be different.' };
    }
    if (payload.lines.length === 0) return { ok: false, error: 'Add at least one item to transfer.' };

    for (const line of payload.lines) {
      if (line.qty <= 0) return { ok: false, error: 'Transfer quantity must be greater than zero.' };
      const item = state.items.find((i) => i.id === line.itemId);
      if (!item) return { ok: false, error: 'Item not found.' };
      const avail = item.stockByGodown[payload.fromGodownId] || 0;
      if (line.qty > avail) {
        return {
          ok: false,
          error: `Insufficient stock for ${item.name} in source godown (Available: ${avail}).`,
        };
      }
    }

    const fromName = state.godowns.find((g) => g.id === payload.fromGodownId)?.name || 'Source';
    const toName = state.godowns.find((g) => g.id === payload.toGodownId)?.name || 'Destination';
    const number = `${state.settings.transferPrefix}${String(state.transfers.length + 13).padStart(4, '0')}`;

    const newMovements: StockMovement[] = [];
    const updatedItems = state.items.map((item) => {
      const matched = payload.lines.filter((l) => l.itemId === item.id);
      if (matched.length === 0) return item;
      let fromBal = item.stockByGodown[payload.fromGodownId] || 0;
      let toBal = item.stockByGodown[payload.toGodownId] || 0;
      for (const line of matched) {
        fromBal -= line.qty;
        toBal += line.qty;
        newMovements.push(
          {
            id: uid('mov'),
            date: payload.date,
            type: 'transfer_out',
            itemId: item.id,
            godownId: payload.fromGodownId,
            qtyDelta: -line.qty,
            balanceAfter: fromBal,
            reference: number,
            note: `To ${toName}`,
          },
          {
            id: uid('mov'),
            date: payload.date,
            type: 'transfer_in',
            itemId: item.id,
            godownId: payload.toGodownId,
            qtyDelta: line.qty,
            balanceAfter: toBal,
            reference: number,
            note: `From ${fromName}`,
          }
        );
      }
      return {
        ...item,
        stockByGodown: {
          ...item.stockByGodown,
          [payload.fromGodownId]: fromBal,
          [payload.toGodownId]: toBal,
        },
      };
    });

    setState((prev) => ({
      ...prev,
      items: updatedItems,
      transfers: [
        {
          id: uid('trf'),
          number,
          date: payload.date,
          fromGodownId: payload.fromGodownId,
          toGodownId: payload.toGodownId,
          lines: payload.lines,
          status: 'completed',
          notes: payload.notes,
        },
        ...prev.transfers,
      ],
      movements: [...newMovements, ...prev.movements],
    }));

    return { ok: true };
  };

  const addSerial: InventoryContextValue['addSerial'] = (serial) => {
    setState((prev) => ({
      ...prev,
      serials: [{ ...serial, id: uid('ser'), updatedAt: todayISO() }, ...prev.serials],
    }));
  };

  const updateSerialStatus: InventoryContextValue['updateSerialStatus'] = (id, status, invoiceRef) => {
    setState((prev) => ({
      ...prev,
      serials: prev.serials.map((s) =>
        s.id === id ? { ...s, status, invoiceRef: invoiceRef ?? s.invoiceRef, updatedAt: todayISO() } : s
      ),
    }));
  };

  const addBOM: InventoryContextValue['addBOM'] = (bom) => {
    setState((prev) => ({
      ...prev,
      boms: [{ ...bom, id: uid('bom') }, ...prev.boms],
    }));
  };

  const deleteBOM: InventoryContextValue['deleteBOM'] = (id) => {
    setState((prev) => ({
      ...prev,
      boms: prev.boms.filter((b) => b.id !== id),
    }));
  };

  const runWorkOrder: InventoryContextValue['runWorkOrder'] = (
    bomId,
    godownId,
    batchesBuilt,
    notes
  ) => {
    if (batchesBuilt <= 0) return { ok: false, error: 'Batches to build must be at least 1.' };
    const bom = state.boms.find((b) => b.id === bomId);
    if (!bom) return { ok: false, error: 'BOM not found.' };

    // Check raw materials
    let totalMaterialCost = 0;
    for (const comp of bom.components) {
      const item = state.items.find((i) => i.id === comp.itemId);
      if (!item) return { ok: false, error: 'Component item missing.' };
      const needed = comp.qty * batchesBuilt;
      const avail = item.stockByGodown[godownId] || 0;
      if (avail < needed) {
        return {
          ok: false,
          error: `Not enough ${item.name} in selected godown (Need: ${needed}, Available: ${avail}).`,
        };
      }
      totalMaterialCost += needed * item.purchasePrice;
    }

    const number = `${state.settings.workOrderPrefix}${String(state.workOrders.length + 9).padStart(4, '0')}`;
    const outputUnits = bom.outputQty * batchesBuilt;
    const date = todayISO();
    const newMovements: StockMovement[] = [];

    const updatedItems = state.items.map((item) => {
      const comp = bom.components.find((c) => c.itemId === item.id);
      const isFinished = item.id === bom.finishedItemId;
      if (!comp && !isFinished) return item;
      let bal = item.stockByGodown[godownId] || 0;
      if (comp) {
        const deduct = comp.qty * batchesBuilt;
        bal -= deduct;
        newMovements.push({
          id: uid('mov'),
          date,
          type: 'build_out',
          itemId: item.id,
          godownId,
          qtyDelta: -deduct,
          balanceAfter: bal,
          reference: number,
          note: `Consumed for ${bom.name}`,
        });
      }
      if (isFinished) {
        bal += outputUnits;
        newMovements.push({
          id: uid('mov'),
          date,
          type: 'build_in',
          itemId: item.id,
          godownId,
          qtyDelta: outputUnits,
          balanceAfter: bal,
          reference: number,
          note: `Built via ${bom.name}`,
        });
      }
      return {
        ...item,
        stockByGodown: { ...item.stockByGodown, [godownId]: bal },
      };
    });

    setState((prev) => ({
      ...prev,
      items: updatedItems,
      workOrders: [
        {
          id: uid('wo'),
          number,
          date,
          bomId: bom.id,
          bomName: bom.name,
          finishedItemId: bom.finishedItemId,
          godownId,
          batchesBuilt,
          outputUnits,
          totalMaterialCost,
          laborCost: bom.laborCost * batchesBuilt,
          notes,
        },
        ...prev.workOrders,
      ],
      movements: [...newMovements, ...prev.movements],
    }));
    return { ok: true };
  };

  const updateSettings: InventoryContextValue['updateSettings'] = (patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const importState: InventoryContextValue['importState'] = (json) => {
    try {
      const parsed = JSON.parse(json) as InventoryState;
      if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.godowns)) {
        return { ok: false, error: 'Invalid backup file format.' };
      }
      setState(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup.' };
    }
  };

  const resetDemoData = () => {
    setState(SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <InventoryContext.Provider
      value={{
        state,
        addItem,
        bulkImportItems,
        updateItem,
        deleteItem,
        adjustStock,
        addGodown,
        updateGodown,
        addParty,
        deleteParty,
        createTransaction,
        recordPayment,
        createPO,
        updatePOStatus,
        deletePO,
        convertPOToBill,
        createTransfer,
        addSerial,
        updateSerialStatus,
        addBOM,
        deleteBOM,
        runWorkOrder,
        updateSettings,
        importState,
        resetDemoData,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) throw new Error('useInventory must be used within InventoryProvider');
  return ctx;
}
