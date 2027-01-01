import { DatabaseSync } from 'node:sqlite'; // built into Node.js
import type { Invoice } from './checks';

const db = new DatabaseSync('invoices.db');

// One invoice has many items. SQLite checks foreign keys only if we ask for it.
db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS invoices (
    id             INTEGER PRIMARY KEY,
    supplier       TEXT NOT NULL,
    invoice_number TEXT NOT NULL,
    duplicate_key  TEXT NOT NULL UNIQUE,
    date           TEXT NOT NULL,
    subtotal       REAL NOT NULL,
    tax            REAL NOT NULL,
    total          REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS items (
    id         INTEGER PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id),
    name       TEXT NOT NULL,
    quantity   REAL NOT NULL,
    unit_price REAL NOT NULL,
    line_total REAL NOT NULL
  );
`);

const findByKey = db.prepare('SELECT id FROM invoices WHERE duplicate_key = ?');

const insertInvoice = db.prepare(`
  INSERT INTO invoices (supplier, invoice_number, duplicate_key, date, subtotal, tax, total)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const insertItem = db.prepare(`
  INSERT INTO items (invoice_id, name, quantity, unit_price, line_total)
  VALUES (?, ?, ?, ?, ?)
`);

const selectInvoices = db.prepare(`
  SELECT invoices.id, supplier, invoice_number AS invoiceNumber, date, total,
         COUNT(items.id) AS itemCount
  FROM invoices
  JOIN items ON items.invoice_id = invoices.id
  GROUP BY invoices.id
  ORDER BY invoices.id DESC
`);

// "Agri Sud" and " agri  sud" must count as the same supplier.
function makeKey(invoice: Invoice): string {
  const simplify = (text: string | null) => (text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  return `${simplify(invoice.supplier)}|${simplify(invoice.invoiceNumber)}`;
}

export function isAlreadySaved(invoice: Invoice): boolean {
  return findByKey.get(makeKey(invoice)) !== undefined;
}

// A transaction saves the invoice and all its items, or nothing.
export function saveInvoice(invoice: Invoice): void {
  db.exec('BEGIN');
  try {
    insertRows(invoice);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function insertRows(invoice: Invoice): void {
  const { supplier, invoiceNumber, date, subtotal, tax, total } = invoice;
  const result = insertInvoice.run(supplier, invoiceNumber, makeKey(invoice), date, subtotal, tax, total);
  for (const item of invoice.items) {
    insertItem.run(result.lastInsertRowid, item.name, item.quantity, item.unitPrice, item.lineTotal);
  }
}

export function listInvoices() {
  return selectInvoices.all();
}
