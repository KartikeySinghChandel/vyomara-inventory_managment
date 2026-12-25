export type TrackingType = 'standard' | 'batch' | 'serial';
export type PartyType = 'customer' | 'supplier';
export type TransactionType = 'purchase' | 'sale';
export type PaymentStatus = 'paid' | 'partial' | 'unpaid';
export type MovementType =
  | 'opening'
  | 'purchase'
  | 'sale'
  | 'transfer_in'
  | 'transfer_out'
  | 'adjust'
  | 'build_in'
  | 'build_out';

export interface Godown {
  id: string;
  code: string;
  name: string;
  location: string;
  manager: string;
  phone: string;
  capacityUnits: number;
  isDefault?: boolean;
}

export interface Item {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  hsn: string;
  unit: string;
  purchasePrice: number;
  salePrice: number;
  gstRate: number;
  minStock: number;
  trackingType: TrackingType;
  stockByGodown: Record<string, number>;
  lastSoldAt: string | null;
  lastPurchasedAt: string | null;
  createdAt: string;
  isActive: boolean;
}

export interface Batch {
  id: string;
  itemId: string;
  godownId: string;
  batchNo: string;
  mfgDate: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
}

export interface SerialUnit {
  id: string;
  itemId: string;
  godownId: string;
  serialNo: string;
  status: 'in_stock' | 'sold' | 'returned';
  invoiceRef?: string;
  updatedAt: string;
}

export interface Party {
  id: string;
  type: PartyType;
  name: string;
  gstin: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  address: string;
}

export interface TransactionLine {
  itemId: string;
  qty: number;
  rate: number;
  gstRate: number;
  batchNo?: string;
  mfgDate?: string;
  expiryDate?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  number: string;
  date: string;
  partyId: string;
  partyName?: string;
  partyPhone?: string;
  godownId: string;
  lines: TransactionLine[];
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  amountPaid?: number;
  paymentStatus: PaymentStatus;
  notes?: string;
}

export interface TransferLine {
  itemId: string;
  qty: number;
}

export interface StockTransfer {
  id: string;
  number: string;
  date: string;
  fromGodownId: string;
  toGodownId: string;
  lines: TransferLine[];
  status: 'completed';
  notes?: string;
}

export interface BOMComponent {
  itemId: string;
  qty: number;
}

export interface BOM {
  id: string;
  name: string;
  finishedItemId: string;
  outputQty: number;
  defaultGodownId: string;
  components: BOMComponent[];
  laborCost: number;
  notes?: string;
}

export interface WorkOrder {
  id: string;
  number: string;
  date: string;
  bomId: string;
  bomName: string;
  finishedItemId: string;
  godownId: string;
  batchesBuilt: number;
  outputUnits: number;
  totalMaterialCost: number;
  laborCost: number;
  notes?: string;
}

export interface StockMovement {
  id: string;
  date: string;
  type: MovementType;
  itemId: string;
  godownId: string;
  qtyDelta: number;
  balanceAfter: number;
  reference: string;
  note?: string;
}

export type POStatus = 'draft' | 'sent' | 'confirmed' | 'partial' | 'rejected' | 'converted';

export interface POLine {
  itemId?: string;
  name: string;
  sku?: string;
  qty: number;
  unit: string;
  expectedRate: number;
}

export interface PurchaseOrder {
  id: string;
  number: string;
  date: string;
  expectedDate?: string;
  distributorId?: string;
  distributorName: string;
  distributorPhone: string;
  godownId: string;
  lines: POLine[];
  status: POStatus;
  notes?: string;
}

export interface AppSettings {
  companyName: string;
  legalName: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  invoicePrefix: string;
  purchasePrefix: string;
  poPrefix?: string;
  transferPrefix: string;
  workOrderPrefix: string;
  defaultLowStock: number;
  currency: string;
}

export interface InventoryState {
  godowns: Godown[];
  items: Item[];
  batches: Batch[];
  serials: SerialUnit[];
  parties: Party[];
  transactions: Transaction[];
  purchaseOrders?: PurchaseOrder[];
  transfers: StockTransfer[];
  boms: BOM[];
  workOrders: WorkOrder[];
  movements: StockMovement[];
  settings: AppSettings;
}
