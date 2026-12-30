import test from 'node:test';
import assert from 'node:assert/strict';
import { saleTotal, summarise, stockFlags, groupByDay, rankItems } from '../public/shared/js/calc.js';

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

test('groupByDay fills empty days with zeros and ignores sales outside the range', () => {
  const endDate = new Date(2026, 11, 30, 15, 0, 0);
  const sales = [
    { date: new Date(2026, 11, 20, 9, 0).toISOString(), payment: 'cash', items: [{ price: 10, cost: 5, quantity: 1 }] },
    { date: new Date(2026, 11, 28, 10, 0).toISOString(), payment: 'momo', items: [{ price: 9.5, cost: 7.8, quantity: 2 }] },
    { date: new Date(2026, 11, 30, 11, 0).toISOString(), payment: 'cash', items: [{ price: 2, cost: 1.4, quantity: 3 }] },
    { date: new Date(2026, 11, 30, 12, 0).toISOString(), payment: 'credit', items: [{ price: 18, cost: 27, quantity: 1 }] },
    { date: new Date(2026, 11, 31, 9, 0).toISOString(), payment: 'cash', items: [{ price: 5, cost: 3, quantity: 1 }] },
  ];

  const grouped = groupByDay(sales, 4, endDate);
  assert.deepEqual(grouped, [
    { day: '2026-12-27', count: 0, sold: 0, cost: 0, made: 0, cash: 0, momo: 0, credit: 0 },
    { day: '2026-12-28', count: 1, sold: 19, cost: 15.6, made: 3.4, cash: 0, momo: 19, credit: 0 },
    { day: '2026-12-29', count: 0, sold: 0, cost: 0, made: 0, cash: 0, momo: 0, credit: 0 },
    { day: '2026-12-30', count: 2, sold: 24, cost: 31.2, made: -7.2, cash: 6, momo: 0, credit: 18 },
  ]);
  assert.deepEqual(groupByDay(sales, 0, endDate), []);
});

test('groupByDay defaults to 7 days and handles empty sales', () => {
  const grouped = groupByDay([], 7, new Date(2026, 11, 30, 12, 0));
  assert.equal(grouped.length, 7);
  assert.equal(grouped[0].day, '2026-12-24');
  assert.equal(grouped[6].day, '2026-12-30');
  assert.ok(grouped.every((row) => row.count === 0 && row.sold === 0 && row.made === 0));
});

test('rankItems ranks best to worst, includes unsold products, and rounds totals', () => {
  const products = [
    { id: 1, name: 'Voltic water 500ml' },
    { id: 2, name: 'Peak milk (tin)' },
    { id: 3, name: 'Geisha soap' },
    { id: 4, name: 'Frytol oil 1L' },
    { id: 5, name: 'Key soap' },
  ];
  const sales = [
    {
      items: [
        { productId: 1, name: 'Voltic water 500ml', quantity: 2, price: 2, cost: 1.4 },
        { productId: 2, name: 'Peak milk (tin)', quantity: 2, price: 9.5, cost: 7.8 },
      ],
    },
    {
      items: [
        { productId: 1, name: 'Voltic water 500ml', quantity: 1, price: 2, cost: 1.4 },
        { productId: 4, name: 'Frytol oil 1L', quantity: 2, price: 18, cost: 27 },
      ],
    },
  ];

  assert.deepEqual(rankItems(sales, products), [
    { productId: 1, name: 'Voltic water 500ml', quantity: 3, sold: 6, cost: 4.2, made: 1.8 },
    { productId: 2, name: 'Peak milk (tin)', quantity: 2, sold: 19, cost: 15.6, made: 3.4 },
    { productId: 4, name: 'Frytol oil 1L', quantity: 2, sold: 36, cost: 54, made: -18 },
    { productId: 3, name: 'Geisha soap', quantity: 0, sold: 0, cost: 0, made: 0 },
    { productId: 5, name: 'Key soap', quantity: 0, sold: 0, cost: 0, made: 0 },
  ]);
});

test('rankItems keeps sold items even if missing from the products list', () => {
  const result = rankItems([
    { items: [{ productId: 99, name: 'Old biscuit', quantity: 4, price: 0.1, cost: 0.05 }] },
  ]);
  assert.deepEqual(result, [
    { productId: 99, name: 'Old biscuit', quantity: 4, sold: 0.4, cost: 0.2, made: 0.2 },
  ]);
});
