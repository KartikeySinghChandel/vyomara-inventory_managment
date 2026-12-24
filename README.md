# vyomara-inventory_managment

**Vyomara Inventory Management Software** — a fast, GST-ready, multi-godown inventory management web application built with the exact design system of [Vyomara IntelliCRM](https://intellicrm.vyomaraerp.online/#/) and inspired by the workflows shown in the reference video ([Vyapar Inventory Management](https://www.youtube.com/watch?v=jEBUlmxcoMk)).

See the full Product Requirements Document at [docs/PRD.md](./docs/PRD.md).

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Features Included

- **Executive Dashboard** — Stock valuation, total units, low-stock alerts, expiring batches, godown valuation chart, movement velocity breakdown, and recent stock ledger.
- **Items & Catalog** — Add/edit/delete SKUs, HSN, GST%, purchase/sale price, min stock alert thresholds, tracking mode (`standard` / `batch` / `serial`), inline stock adjustment, CSV export.
- **Godowns & Transfers** — Multi-warehouse tracking, capacity utilization, atomic From → To stock transfers, transfer history.
- **Purchase Bills & Sales Invoices** — Real-time stock IN/OUT with stock availability checks, GST calculations, printable invoice preview (IntelliCRM `--color-doc-*` styling), and WhatsApp share.
- **Batches, Serials & Expiry** — FEFO expiry prioritization (`Expired`, `≤30d`, `≤90d`, `Healthy`) and unique Serial/IMEI tracking.
- **Manufacturing & BOM** — Bill of Materials recipes, max-buildable calculation, atomic Build Orders deducting raw materials and adding finished goods.
- **Barcode Studio & Scanner** — Real Code128 SVG barcode generation (`jsbarcode`), printable label sheets, and quick scanner lookup with one-click Stock In/Out.
- **Parties & Suppliers** — Customer & supplier directory with GSTIN and transaction summaries.
- **Reports & Insights** — Stock Summary, Stock Ageing (0–30 / 31–60 / 61–90 / 90+ days), Fast vs Slow-Moving, Low Stock Report, and Movement Ledger — all exportable to CSV.
- **Settings & Backup** — Business profile, document prefixes, full JSON Backup Export/Import, and Demo Data reset.

## Theme Tokens

Exact colors extracted from `https://intellicrm.vyomaraerp.online/assets/index-DKJU9tSz.css` (`#F8F9FB` paper, `#FFFFFF` surface, `#202124` primary, `#1658F0` accent, `Inter` + `JetBrains Mono`).
