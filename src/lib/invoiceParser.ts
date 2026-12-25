import { Item } from '../types/inventory';

export interface ParsedBillLine {
  rawText: string;
  matchedItemId: string | null;
  suggestedName: string;
  qty: number;
  rate: number;
  gstRate: number;
}

export interface ParsedBillResult {
  lines: ParsedBillLine[];
  detectedDate?: string;
  detectedRef?: string;
  rawText: string;
}

const IGNORE_PATTERNS = [
  /^(sr\.?\s*no|s\.?\s*no|item|product|description|particulars|hsn|sac|qty|quantity|rate|price|amount|total|sub\s*total|subtotal|grand\s*total|taxable|cgst|sgst|igst|gst\s*total|round\s*off|discount|balance|paid|invoice|bill\s*no|po\s*no|date|gstin|pan|phone|mobile|email|bank|ifsc|account|upi|terms|authorized|signature|page\s+\d)/i,
  /(sub\s*total|grand\s*total|total\s*amount|amount\s*in\s*words|net\s*payable|balance\s*due|bank\s*details|authorized\s*signatory)/i,
];

function cleanNum(s: string): number {
  const n = Number(s.replace(/[₹,\s%]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function findBestItemMatch(text: string, items: Item[]): Item | null {
  const lower = text.toLowerCase();
  // 1. Exact SKU or Barcode hit
  for (const it of items) {
    if (it.sku && lower.includes(it.sku.toLowerCase())) return it;
    if (it.barcode && lower.includes(it.barcode.toLowerCase())) return it;
  }
  // 2. Full name hit
  for (const it of items) {
    const nm = it.name.toLowerCase();
    if (nm.length >= 3 && lower.includes(nm)) return it;
  }
  // 3. Token overlap fuzzy match
  const textTokens = new Set(
    lower.replace(/[^a-z0-9]+/g, ' ').split(' ').filter((w) => w.length >= 3)
  );
  let best: Item | null = null;
  let bestScore = 0;
  for (const it of items) {
    const nameTokens = it.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(' ')
      .filter((w) => w.length >= 3);
    if (nameTokens.length === 0) continue;
    let hits = 0;
    for (const t of nameTokens) {
      if (textTokens.has(t)) hits++;
    }
    const score = hits / nameTokens.length;
    if (score >= 0.5 && score > bestScore) {
      bestScore = score;
      best = it;
    }
  }
  return best;
}

function parseLineToBillItem(rawLine: string, items: Item[]): ParsedBillLine | null {
  const line = rawLine.trim().replace(/\s+/g, ' ');
  if (line.length < 4) return null;
  if (IGNORE_PATTERNS.some((re) => re.test(line))) return null;

  // Match GST percentage if present (e.g., 18%, 12%, 5%, 28%)
  const gstMatch = line.match(/\b(0|5|12|18|28)\s*%/);
  const gstRateExplicit = gstMatch ? Number(gstMatch[1]) : null;

  // Extract numbers (skip leading serial number like "1." or "1 ")
  const strippedSerial = line.replace(/^\d{1,3}[\.\)]\s+/, '');
  const numericMatches = strippedSerial.match(/₹?\s*\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?/g) || [];
  const nums = numericMatches
    .map(cleanNum)
    .filter((n) => n > 0 && n < 10000000);

  if (nums.length < 2) return null;

  // Try matching an existing item in the catalog
  const matched = findBestItemMatch(strippedSerial, items);

  // Pull text portion before the first numeric column as the suggested name
  const firstNumIdx = strippedSerial.search(/\s\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?\b/);
  let suggestedName =
    firstNumIdx > 1
      ? strippedSerial.slice(0, firstNumIdx).replace(/[-|:]+$/, '').trim()
      : strippedSerial.replace(/[\d₹.,%]+/g, ' ').replace(/\s+/g, ' ').trim();

  if (matched) {
    suggestedName = matched.name;
  }

  // Filter out pure HSN-like 4/6/8-digit integers when picking qty/rate if more numbers exist
  const withoutHsn = nums.filter((n, idx) => {
    if (idx === 0 && n >= 1000 && n <= 99999999 && Number.isInteger(n) && nums.length >= 3) {
      return false;
    }
    return true;
  });
  const candidates = withoutHsn.length >= 2 ? withoutHsn : nums;

  // Remove trailing GST% value from candidates if it appeared as a bare number
  const filtered =
    gstRateExplicit !== null && candidates.length >= 3
      ? candidates.filter((n, i) => !(n === gstRateExplicit && i >= candidates.length - 2))
      : candidates;
  const cols = filtered.length >= 2 ? filtered : candidates;

  // Heuristic: Qty is usually the smaller integer (1..10000), Rate is the next number
  let qty = 1;
  let rate = matched ? matched.purchasePrice : 0;

  if (cols.length >= 3) {
    // Check if col[0] * col[1] ≈ col[2] (Qty * Rate = Amount)
    if (Math.abs(cols[0] * cols[1] - cols[2]) <= Math.max(2, cols[2] * 0.05)) {
      qty = cols[0];
      rate = cols[1];
    } else if (Math.abs(cols[1] * cols[0] - cols[2]) <= Math.max(2, cols[2] * 0.05)) {
      qty = cols[0];
      rate = cols[1];
    } else {
      qty = cols[0] <= 1000 ? cols[0] : 1;
      rate = cols[1];
    }
  } else if (cols.length === 2) {
    if (cols[0] <= 500 && cols[1] >= cols[0]) {
      qty = cols[0];
      rate = cols[1];
    } else {
      qty = 1;
      rate = cols[0];
    }
  }

  if (!suggestedName || suggestedName.length < 2) return null;
  if (qty <= 0 || rate <= 0) return null;

  return {
    rawText: line,
    matchedItemId: matched?.id || null,
    suggestedName,
    qty: Math.round(qty * 100) / 100,
    rate: Math.round(rate * 100) / 100,
    gstRate: gstRateExplicit ?? matched?.gstRate ?? 18,
  };
}

function detectDate(rawText: string): string | undefined {
  // Match YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY
  const iso = rawText.match(/\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  if (iso) return iso[0];
  const dmy = rawText.match(/\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[0-2])[\/\-](20\d{2})\b/);
  if (dmy) {
    return `${dmy[3]}-${String(dmy[2]).padStart(2, '0')}-${String(dmy[1]).padStart(2, '0')}`;
  }
  return undefined;
}

function detectInvoiceRef(rawText: string): string | undefined {
  const m = rawText.match(/(?:invoice|bill|inv|po)\s*(?:no\.?|#|number)?\s*[:\-]?\s*([A-Z0-9\-\/]{4,24})/i);
  return m ? m[1] : undefined;
}

function parseCsvBill(text: string, items: Item[]): ParsedBillResult {
  const rawLines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  const lines: ParsedBillLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const row = rawLines[i];
    if (i === 0 && /(item|name|sku|qty|rate|gst)/i.test(row)) continue;
    const cols = row.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 2) continue;

    const first = cols[0];
    const matched = findBestItemMatch(cols.slice(0, 2).join(' '), items);
    const qty = cleanNum(cols[1]) || cleanNum(cols[2]) || 1;
    const rate =
      cols.length >= 3 ? cleanNum(cols[2]) || matched?.purchasePrice || 0 : matched?.purchasePrice || 0;
    const gstRate =
      cols.length >= 4 && cols[3] !== ''
        ? cleanNum(cols[3])
        : matched?.gstRate ?? 18;

    lines.push({
      rawText: row,
      matchedItemId: matched?.id || null,
      suggestedName: matched?.name || first,
      qty: qty > 0 ? qty : 1,
      rate: rate > 0 ? rate : 0,
      gstRate,
    });
  }

  return {
    lines,
    detectedDate: detectDate(text),
    detectedRef: detectInvoiceRef(text),
    rawText: text,
  };
}

export async function parsePurchaseInvoiceFile(
  file: File,
  items: Item[]
): Promise<ParsedBillResult> {
  const nameLower = file.name.toLowerCase();

  if (nameLower.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return parseCsvBill(text, items);
  }

  if (nameLower.endsWith('.txt') || file.type === 'text/plain') {
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => parseLineToBillItem(l, items))
      .filter((x): x is ParsedBillLine => Boolean(x));
    return {
      lines,
      detectedDate: detectDate(text),
      detectedRef: detectInvoiceRef(text),
      rawText: text,
    };
  }

  // PDF parsing via pdfjs-dist (client-side, worker from CDN/bundle)
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const reconstructedLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const rows: { y: number; cells: { x: number; str: string }[] }[] = [];

    for (const rawItem of content.items) {
      if (!('str' in rawItem) || !rawItem.str.trim()) continue;
      const x = rawItem.transform[4];
      const y = Math.round(rawItem.transform[5]);
      const existing = rows.find((r) => Math.abs(r.y - y) <= 4);
      if (existing) {
        existing.cells.push({ x, str: rawItem.str.trim() });
      } else {
        rows.push({ y, cells: [{ x, str: rawItem.str.trim() }] });
      }
    }

    rows.sort((a, b) => b.y - a.y);
    for (const row of rows) {
      row.cells.sort((a, b) => a.x - b.x);
      reconstructedLines.push(row.cells.map((c) => c.str).join(' '));
    }
  }

  const fullText = reconstructedLines.join('\n');
  const parsedLines = reconstructedLines
    .map((l) => parseLineToBillItem(l, items))
    .filter((x): x is ParsedBillLine => Boolean(x));

  return {
    lines: parsedLines,
    detectedDate: detectDate(fullText),
    detectedRef: detectInvoiceRef(fullText),
    rawText: fullText,
  };
}
