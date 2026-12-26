// Safety net: catches missing files, broken links, typing mistakes in JS and a server that will not start.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createApp } from '../server/server.js';
import { createSeed } from '../server/seed.js';
import { summarise } from '../public/shared/js/calc.js';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const files = readdirSync(publicDir, { recursive: true }).map(String);
let folder;
let server;
let base;

before(async () => {
  folder = mkdtempSync(path.join(tmpdir(), 'easyshop-'));
  const dbFile = path.join(folder, 'db.json');
  writeFileSync(dbFile, JSON.stringify(createSeed()));
  server = createApp(dbFile, { logger: false }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
  rmSync(folder, { recursive: true, force: true });
});

const post = (url, body) =>
  fetch(base + url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

for (const page of ['login', 'home', 'sell', 'items', 'report']) {
  test(`${page} page opens`, async () => {
    assert.equal((await fetch(`${base}/${page}/`)).status, 200);
  });
}

test('every file that a page or script asks for exists', async () => {
  const missing = [];
  for (const file of files.filter((name) => /\.(html|js|css)$/.test(name))) {
    const code = readFileSync(path.join(publicDir, file), 'utf8');
    const links = [...code.matchAll(/(?:href="|src="|from '|import '|url\(')([./][^"'#?]*)/g)];
    for (const [, link] of links) {
      const url = new URL(link, `${base}/${file.replaceAll('\\', '/')}`);
      if ((await fetch(url)).status !== 200) missing.push(`${file} asks for ${link}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('no typing mistakes in the JavaScript files', () => {
  for (const file of files.filter((name) => name.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', path.join(publicDir, file)], { stdio: 'pipe' });
  }
});

test('the right PIN signs in, the wrong one does not, and PINs are never sent out', async () => {
  const good = await post('/api/login', { userId: 1, pin: '1234' });
  assert.equal(good.status, 200);
  assert.deepEqual(await good.json(), { id: 1, name: 'Auntie Ama', role: 'owner' });
  assert.equal((await post('/api/login', { userId: 1, pin: '0000' })).status, 401);
  const users = await (await fetch(`${base}/api/users`)).json();
  assert.ok(users.every((user) => !('pin' in user)));
});

test('starting data has sales today, none in the future, and at least one loss day', async () => {
  for (const now of [new Date(2026, 11, 28, 0, 5), new Date(2026, 11, 28, 15), new Date(2026, 11, 28, 23, 50)]) {
    const { sales } = createSeed(now);
    assert.ok(sales.every((sale) => new Date(sale.date) <= now));
    assert.ok(sales.some((sale) => new Date(sale.date).toDateString() === now.toDateString()));
    const days = Object.groupBy(sales, (sale) => new Date(sale.date).toDateString());
    assert.ok(Object.values(days).some((day) => summarise(day).made < 0));
  }
});
