// Normal code, no AI: these functions decide if an invoice is correct.

export type Item = {
  name: string | null;
  quantity: number | null;
  unitPrice: number | null;
  lineTotal: number | null;
};

export type Invoice = {
  supplier: string | null;
  invoiceNumber: string | null;
  date: string | null; // YYYY-MM-DD
  items: Item[];
  subtotal: number | null;
  tax: number | null;
  total: number | null;
};

// Returns a list of errors. An empty list means the invoice is correct.
export function checkInvoice(invoice: Invoice, alreadySaved: boolean, today = getToday()): string[] {
  const errors = [
    ...checkMissing(invoice),
    ...checkDate(invoice.date, today),
    ...checkLines(invoice.items),
    ...checkSubtotal(invoice),
    ...checkTotal(invoice),
  ];
  if (alreadySaved) errors.push('This invoice is already saved (same supplier and number).');
  return errors;
}

function checkMissing(invoice: Invoice): string[] {
  const errors: string[] = [];
  const { items, ...fields } = invoice;
  for (const [name, value] of Object.entries(fields)) {
    if (value === null) errors.push(`${name} is missing.`);
  }
  if (items.length === 0) errors.push('There are no items.');
  items.forEach((item, i) => {
    for (const [name, value] of Object.entries(item)) {
      if (value === null) errors.push(`Item ${i + 1}: ${name} is missing.`);
    }
  });
  return errors;
}

function checkDate(date: string | null, today: string): string[] {
  if (date === null) return [];
  if (!isRealDate(date)) return ['The date is not a real date (use YYYY-MM-DD).'];
  if (date > today) return ['The date is in the future.'];
  return [];
}

function checkLines(items: Item[]): string[] {
  const errors: string[] = [];
  items.forEach(({ quantity, unitPrice, lineTotal }, i) => {
    if (quantity === null || unitPrice === null || lineTotal === null) return;
    const expected = quantity * unitPrice;
    if (!isSame(expected, lineTotal)) {
      errors.push(`Item ${i + 1}: ${quantity} x ${unitPrice} = ${expected.toFixed(2)}, not ${lineTotal}.`);
    }
  });
  return errors;
}

function checkSubtotal({ items, subtotal }: Invoice): string[] {
  if (subtotal === null || items.length === 0) return [];
  let sum = 0;
  for (const item of items) {
    if (item.lineTotal === null) return []; // already reported as missing
    sum += item.lineTotal;
  }
  return isSame(sum, subtotal) ? [] : [`The items add up to ${sum.toFixed(2)}, not ${subtotal}.`];
}

function checkTotal({ subtotal, tax, total }: Invoice): string[] {
  if (subtotal === null || tax === null || total === null) return [];
  const expected = subtotal + tax;
  return isSame(expected, total) ? [] : [`Subtotal + tax = ${expected.toFixed(2)}, not ${total}.`];
}

// 0.01 is allowed for rounding. The tiny extra is because 0.1 + 0.2 is not exactly 0.3 in JavaScript.
function isSame(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.01 + 1e-6;
}

// JavaScript turns "2026-02-30" into March 2, so we compare the result with the original text.
function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function getToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Data from Claude or the browser can have any shape. This gives it the Invoice shape;
// anything wrong becomes null, and the checks then report it as missing.
export function cleanInvoice(data: any): Invoice {
  const items = Array.isArray(data?.items) ? data.items : [];
  return {
    supplier: cleanText(data?.supplier),
    invoiceNumber: cleanText(data?.invoiceNumber),
    date: cleanText(data?.date),
    items: items.map((item: any) => ({
      name: cleanText(item?.name),
      quantity: cleanNumber(item?.quantity),
      unitPrice: cleanNumber(item?.unitPrice),
      lineTotal: cleanNumber(item?.lineTotal),
    })),
    subtotal: cleanNumber(data?.subtotal),
    tax: cleanNumber(data?.tax),
    total: cleanNumber(data?.total),
  };
}

function cleanText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function cleanNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
