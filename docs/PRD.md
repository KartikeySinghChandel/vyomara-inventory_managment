# Product Requirements Document (PRD)
## `vyomara-inventory_managment` — Vyomara Inventory Management Software

| Field | Value |
| :--- | :--- |
| **Product Name** | `vyomara-inventory_managment` (UI Brand: **Vyomara Inventory**) |
| **Suite / Organization** | Vyomara ERP — Vyomara Technologies Pvt. Ltd. |
| **Document Version** | 1.0 |
| **Date** | 2026-12-24 |
| **Reference Video** | [Best Free Inventory Management Software for Small Businesses \| Vyapar](https://www.youtube.com/watch?v=jEBUlmxcoMk) (98s, Vyapar App) |
| **Reference Theme** | [Vyomara IntelliCRM](https://intellicrm.vyomaraerp.online/#/) (Exact CSS tokens extracted) |
| **Status** | Approved for V1 Implementation |

---

## 1. Executive Summary & Vision

**Vyomara Inventory** (`vyomara-inventory_managment`) is a fast, GST-ready, multi-godown inventory management web application designed for Indian MSMEs, retailers, wholesalers, distributors, and small manufacturers. Inspired by the workflows highlighted in the Vyapar inventory management reference video and unified visually with **Vyomara IntelliCRM**, it eliminates manual stock counting by automatically updating inventory in real time across every purchase bill, sales invoice, godown transfer, and manufacturing build order.

---

## 2. Reference Video Analysis (`jEBUlmxcoMk`)

| # | Capability Shown in Video | Problem Solved | Vyomara Inventory Implementation |
| :- | :--- | :--- | :--- |
| 1 | **Instant Inventory Setup** | Slow onboarding / paper registers | Quick-add Item modal with category, unit, HSN, GST%, opening stock, min threshold, and barcode. |
| 2 | **Real-Time Stock Updates** | Manual counting errors | Purchase Bills auto-increment stock; Sales Invoices auto-decrement stock with validation & ledger logging. |
| 3 | **Low Stock Alerts** | Stock-outs on best-sellers | Per-item min stock threshold + dashboard KPI + dedicated Low Stock filter & alert badge in sidebar. |
| 4 | **Godown & Multiple Locations** | Unclear stock across warehouses | Unlimited godowns/warehouses, location-wise stock balances, and atomic From → To stock transfers. |
| 5 | **Batch, Serial & Expiry Tracking** | Expired goods & lost warranty units | Standard, Batch/Lot (MFG/EXP with FEFO status), and Serial/IMEI tracking modes. |
| 6 | **Barcode Integration** | Slow billing & manual SKU typos | Real Code128 SVG barcode generation, print-ready label sheets, and keyboard-wedge scanner lookup. |
| 7 | **Manufacturing / BOM** | Disconnected raw material & finished stock | Multi-component Bill of Materials (BOM) with one-click Build Order deducting raw materials & adding finished goods. |
| 8 | **Deep Inventory Insights** | Capital tied up in dead stock | Stock Ageing (0–30/31–60/61–90/90+ days), Fast vs Slow-Moving items, Stock Summary, Godown Valuation, CSV exports. |
| 9 | **WhatsApp Share & Documents** | Slow invoice/challan sharing | Formatted GST-ready print view (IntelliCRM `--color-doc-*` styling) + one-tap `wa.me` share summary. |
| 10 | **Offline-Ready & Data Security** | Internet drops & data loss | Local persistence (`localStorage` repository layer), one-click JSON backup export/restore, ready for cloud sync API. |

---

## 3. Design System & Theme Specification (Matched to Vyomara IntelliCRM)

All visual tokens are extracted directly from `https://intellicrm.vyomaraerp.online/assets/index-DKJU9tSz.css`.

### 3.1 Color Tokens

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-ink` | `#1C1D1F` | Primary headings, active text, high-contrast figures |
| `--color-ink-soft` | `#2E3238` | Secondary body text, table cells, hover fills |
| `--color-muted` | `#6B7280` | Labels, helper text, table headers, timestamps |
| `--color-paper` | `#F8F9FB` | App canvas background |
| `--color-surface` | `#FFFFFF` | Cards, panels, modals, sidebar, topbar |
| `--color-well` | `#F1F2F4` | Input wells, subtle pill backgrounds, zebra hovers |
| `--color-line` | `#E6E8EC` | Default hairlines, card borders, table dividers |
| `--color-line-strong` | `#CAD0D9` | Focused/active borders, secondary button borders |
| `--color-primary` | `#202124` | Primary dark CTA buttons, brand mark |
| `--color-primary-hover` | `#2E3238` | Primary button hover state |
| `--color-accent` | `#1658F0` | Active nav indicator, links, chart primary series |
| `--color-accent-strong` | `#0E45C8` | Accent hover/pressed |
| `--color-accent-soft` | `#EEF3FF` | Active nav background, subtle info chips |
| `--color-ok` / `-soft` | `#087443` / `#EBF9F1` | In stock, healthy batch, completed status |
| `--color-warn` / `-soft` | `#9A4B07` / `#FFF7E8` | Low stock, expiring soon (≤ 30–90 days) |
| `--color-danger` / `-soft` | `#C0362C` / `#FEF2F1` | Out of stock, expired batch, destructive actions |
| `--color-doc-*` | `#111111` / `#EEF3FA` / `#B9C9DD` / `#2F64A8` | Printable GST invoices, challans, and reports |

### 3.2 Typography & Motion

- **Body Font**: `"Inter", "InterVariable", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Monospace Font**: `"JetBrains Mono", ui-monospace, "Cascadia Mono", monospace` (SKUs, barcodes, invoice numbers, quantities, INR currency values with `tabular-nums`)
- **Document Font**: `"Aptos", "Segoe UI", "Inter", Arial, sans-serif`
- **Transitions**: `--dur-micro: 0.12s`, `--dur-short: 0.18s`

---

## 4. Information Architecture & Modules

| Route | Module | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Dashboard** | KPI cards, Stock Value Trend chart, Godown Distribution chart, Low Stock Reorder list, Fast vs Slow summary, Recent Movements ledger. |
| `/items` | **Items & Catalog** | CRUD items, filters, search by name/SKU/barcode, inline Stock Adjust, GST% & HSN, tracking mode, CSV export. |
| `/godowns` | **Godowns & Transfers** | Create/edit godowns, per-godown SKU/unit/value summary, atomic Stock Transfer workflow (`From → To`), transfer log. |
| `/transactions` | **Purchase & Sales** | Create Purchase Bills & Sales Invoices with real-time stock updates, GST breakdown, Print view, WhatsApp share link. |
| `/batches` | **Batches & Expiry** | Batch lot tracking with MFG/EXP dates, FEFO priority status, Serial/IMEI unit tracking. |
| `/manufacturing` | **Manufacturing & BOM** | Multi-component BOMs, live max-producible calculation, atomic Build Order execution, Work Order history. |
| `/barcodes` | **Barcode Studio** | Live Code128 SVG barcodes, printable label sheets, interactive Barcode Scanner lookup & quick Stock In/Out. |
| `/parties` | **Parties** | Suppliers & Customers directory with GSTIN, contact info, and transaction summary. |
| `/reports` | **Reports & Insights** | Stock Summary, Low Stock, Stock Ageing, Fast vs Slow-Moving, Godown Valuation, Movement Ledger with CSV export. |
| `/settings` | **Settings & Backup** | Business profile, GSTIN, prefixes, JSON backup export/import, reset demo data. |

---

## 5. V1 Architecture & V2 Cloud Roadmap

- **V1 (Current Codebase)**: React 19 + TypeScript + Vite + Tailwind CSS + `lucide-react` + `recharts` + `jsbarcode`, Hash routing (`/#/`), typed Context store persisted in `localStorage`.
- **V2 Cloud Target**: Node.js REST API + PostgreSQL (`SELECT ... FOR UPDATE` stock transactions) + Shared SSO/RBAC with Vyomara IntelliCRM + IndexedDB offline sync queue.
