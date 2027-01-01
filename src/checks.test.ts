import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkInvoice, cleanInvoice, type Invoice } from './checks';

const TODAY = '2027-01-01';

// A correct invoice. Each test changes only what it needs.
function makeInvoice(changes: Partial<Invoice> = {}): Invoice {
  return {
    supplier: 'Agri Sud',
    invoiceNumber: 'F-001',
    date: '2026-12-15',
    items: [
      { name: 'Fertilizer', quantity: 2, unitPrice: 50, lineTotal: 100 },
      { name: 'Pipe', quantity: 3, unitPrice: 10.5, lineTotal: 31.5 },
    ],
    subtotal: 131.5,
    tax: 26.3,
    total: 157.8,
    ...changes,
  };
}

function check(changes: Partial<Invoice>) {
  return checkInvoice(makeInvoice(changes), false, TODAY);
}

test('a correct invoice has no errors', () => {
  assert.deepEqual(check({}), []);
});

test('a missing value is an error, but a tax of 0 is not', () => {
  assert.deepEqual(check({ supplier: null }), ['supplier is missing.']);
  assert.deepEqual(check({ tax: null }), ['tax is missing.']);
  assert.deepEqual(check({ tax: 0, total: 131.5 }), []);
});

test('an invoice without items is an error', () => {
  assert.deepEqual(check({ items: [] }), ['There are no items.']);
});

test('the date must be real and not in the future', () => {
  assert.match(check({ date: '2026-02-30' })[0], /not a real date/);
  assert.match(check({ date: '15/12/2026' })[0], /not a real date/);
  assert.match(check({ date: '2027-01-02' })[0], /future/);
  assert.deepEqual(check({ date: TODAY }), []);
});

test('quantity x unitPrice must equal lineTotal', () => {
  const items = [{ name: 'Pipe', quantity: 2, unitPrice: 50, lineTotal: 131.5 }];
  assert.deepEqual(check({ items }), ['Item 1: 2 x 50 = 100.00, not 131.5.']);
});

test('the items must add up to the subtotal', () => {
  assert.deepEqual(check({ subtotal: 130, total: 156.3 }), ['The items add up to 131.50, not 130.']);
});

test('subtotal + tax must equal total', () => {
  assert.deepEqual(check({ total: 200 }), ['Subtotal + tax = 157.80, not 200.']);
});

test('a difference of 0.01 is allowed, 0.02 is not', () => {
  assert.deepEqual(check({ total: 157.81 }), []);
  assert.equal(check({ total: 157.82 }).length, 1);
});

test('an invoice that is already saved is an error', () => {
  assert.match(checkInvoice(makeInvoice(), true, TODAY)[0], /already saved/);
});

test('values with the wrong type become null', () => {
  const invoice = cleanInvoice({ supplier: '  ', total: '12', items: 'none' });
  assert.equal(invoice.supplier, null);
  assert.equal(invoice.total, null);
  assert.deepEqual(invoice.items, []);
});
