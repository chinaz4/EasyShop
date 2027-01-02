// Saving a sale (B1) and adding stock (B2). Each test starts with its own small shop.
import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createApp } from '../server/server.js';

const MILK = 1;
const SOAP = 2;
const MILO = 3;
let folder;
let dbFile;
let server;
let base;

beforeEach(async () => {
  folder = mkdtempSync(path.join(tmpdir(), 'easyshop-'));
  dbFile = path.join(folder, 'db.json');
  writeFileSync(dbFile, JSON.stringify({
    users: [{ id: 2, name: 'Kofi Mensah', role: 'assistant', pin: '5678' }],
    products: [
      { id: MILK, name: 'Peak milk (tin)', quantity: 5, costPrice: 7.8, sellPrice: 9.5 },
      { id: SOAP, name: 'Key soap', quantity: 21, costPrice: 4.8, sellPrice: 6.1 },
      { id: MILO, name: 'Milo sachet', quantity: 0, costPrice: 2.3, sellPrice: 3 },
    ],
    sales: [],
    debts: [],
  }));
  server = createApp(dbFile, { logger: false }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
  rmSync(folder, { recursive: true, force: true });
});

// Read the file itself: this is what is left after the server is stopped and started.
const stored = () => JSON.parse(readFileSync(dbFile, 'utf8'));
const stockOf = (id) => stored().products.find((product) => product.id === id).quantity;

async function post(url, body) {
  const response = await fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

const saleOf = (items, more = {}) => ({
  date: '2026-12-28T09:15:00.000Z', userId: 2, payment: 'cash', items, ...more,
});

test('a sale is saved and lowers the stock of every item in it', async () => {
  const { status, body } = await post('/sales', saleOf([
    { productId: MILK, quantity: 2 },
    { productId: SOAP, quantity: 3 },
  ]));
  assert.equal(status, 201);
  assert.deepEqual(body, {
    id: 1,
    date: '2026-12-28T09:15:00.000Z',
    userId: 2,
    payment: 'cash',
    items: [
      { productId: MILK, name: 'Peak milk (tin)', quantity: 2, price: 9.5, cost: 7.8 },
      { productId: SOAP, name: 'Key soap', quantity: 3, price: 6.1, cost: 4.8 },
    ],
  });
  assert.deepEqual(stored().sales, [body]);
  assert.equal(stockOf(MILK), 3);
  assert.equal(stockOf(SOAP), 18);
  assert.deepEqual(stored().debts, []);
});

test('a sale uses the real name, price and cost, not the ones that were sent', async () => {
  const { body } = await post('/sales', saleOf([
    { productId: MILK, name: 'Free milk', quantity: 1, price: 0.01, cost: 0 },
  ]));
  assert.deepEqual(body.items, [
    { productId: MILK, name: 'Peak milk (tin)', quantity: 1, price: 9.5, cost: 7.8 },
  ]);
});

test('the very last one can be sold', async () => {
  assert.equal((await post('/sales', saleOf([{ productId: MILK, quantity: 5 }]))).status, 201);
  assert.equal(stockOf(MILK), 0);
});

test('a credit sale creates a debt for the full amount', async () => {
  const { status } = await post('/sales', saleOf(
    [{ productId: MILK, quantity: 1 }, { productId: SOAP, quantity: 3 }],
    { payment: 'credit', customerName: '  Maame Efua ' },
  ));
  assert.equal(status, 201);
  assert.deepEqual(stored().debts, [{
    id: 1,
    customerName: 'Maame Efua',
    amount: 27.8,
    date: '2026-12-28T09:15:00.000Z',
    paidDate: null,
    paidWith: null,
  }]);
});

test('not enough stock is refused with a message to show', async () => {
  const tooMany = await post('/sales', saleOf([{ productId: MILK, quantity: 6 }]));
  assert.deepEqual(tooMany, { status: 409, body: { message: 'Only 5 Peak milk (tin) left' } });
  const finished = await post('/sales', saleOf([{ productId: MILO, quantity: 1 }]));
  assert.deepEqual(finished, { status: 409, body: { message: 'Milo sachet is finished' } });
});

test('a refused sale changes nothing', async () => {
  const before = stored();
  const soap = { productId: SOAP, quantity: 1 };
  const refused = {
    'second item is short': saleOf([soap, { productId: MILK, quantity: 6 }]),
    'same item twice is too many': saleOf([{ productId: MILK, quantity: 3 }, { productId: MILK, quantity: 3 }]),
    'unknown item': saleOf([soap, { productId: 99, quantity: 1 }]),
    'item is null': saleOf([soap, null]),
    'zero': saleOf([soap, { productId: MILK, quantity: 0 }]),
    'negative': saleOf([soap, { productId: MILK, quantity: -2 }]),
    'half': saleOf([soap, { productId: MILK, quantity: 0.5 }]),
    'text': saleOf([soap, { productId: MILK, quantity: '2' }]),
    'no items': saleOf([]),
    'items missing': saleOf(undefined),
    'unknown payment': saleOf([soap], { payment: 'cheque' }),
    'unknown user': saleOf([soap], { userId: 99 }),
    'wrong date': saleOf([soap], { date: 'yesterday' }),
    'credit without a name': saleOf([soap], { payment: 'credit' }),
    'credit with an empty name': saleOf([soap], { payment: 'credit', customerName: '   ' }),
  };
  for (const [name, sale] of Object.entries(refused)) {
    const { status, body } = await post('/sales', sale);
    assert.ok(status === 400 || status === 409, `${name}: got ${status}`);
    assert.ok(body.message, `${name}: no message`);
    assert.deepEqual(stored(), before, name);
    // The server also keeps the data in memory, so check that too.
    assert.deepEqual(await (await fetch(`${base}/products`)).json(), before.products, name);
  }
});

test('adding stock raises the quantity', async () => {
  const { status, body } = await post(`/products/${MILK}/add-stock`, { quantity: 24 });
  assert.equal(status, 200);
  assert.equal(body.quantity, 29);
  assert.equal(stockOf(MILK), 29);
});

test('adding 0, less than 0 or something that is not a whole number is refused', async () => {
  for (const quantity of [0, -3, 1.5, '4', null, undefined]) {
    const { status, body } = await post(`/products/${MILK}/add-stock`, { quantity });
    assert.equal(status, 400, `${quantity}`);
    assert.ok(body.message);
  }
  assert.equal(stockOf(MILK), 5);
});

test('adding stock to an item that does not exist is refused', async () => {
  assert.equal((await post('/products/99/add-stock', { quantity: 1 })).status, 404);
});
