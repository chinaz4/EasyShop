import test from 'node:test';
import assert from 'node:assert/strict';
import { saleTotal, summarise, stockFlags } from '../public/shared/js/calc.js';

test('the sale in the mockup comes to GH₵ 8.50', () => {
  assert.equal(saleTotal([{ price: 2, quantity: 2 }, { price: 4.5, quantity: 1 }]), 8.5);
});

test('totals have no stray decimals', () => {
  assert.equal(saleTotal([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }]), 0.3);
});

test('summarise splits money by how the customer paid', () => {
  const sale = (payment, price, cost) => ({ payment, items: [{ price, cost, quantity: 2 }] });
  const result = summarise([sale('cash', 5, 3), sale('momo', 4, 3), sale('credit', 1, 3)]);
  assert.deepEqual(result, { count: 3, sold: 20, cost: 18, made: 2, cash: 10, momo: 8, credit: 2 });
});

test('selling below cost is a loss', () => {
  assert.equal(summarise([{ payment: 'cash', items: [{ price: 18, cost: 27, quantity: 6 }] }]).made, -54);
});

test('stock flags', () => {
  const now = new Date('2026-12-28T10:00:00');
  const flags = (quantity, expiryDate = null) => stockFlags({ quantity, warnAt: 5, expiryDate }, now);
  assert.equal(flags(0).finished, true);
  assert.equal(flags(0).low, false);
  assert.equal(flags(5).low, true);
  assert.equal(flags(6).low, false);
  assert.equal(flags(9, '2027-01-03').daysLeft, 6);
  assert.equal(flags(9, '2027-01-03').expiring, true);
  assert.equal(flags(9, '2027-03-01').expiring, false);
});
