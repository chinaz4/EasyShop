import { startPage } from '/shared/js/layout.js';
import { api } from '/shared/js/api.js';
import { round, saleTotal, stockFlags } from '/shared/js/calc.js';
import { money } from '/shared/js/format.js';
import { itemPicture } from '/shared/js/item-picture.js';

const user = startPage('sell');
const $ = (id) => document.querySelector(`#sell-${id}`);
const phone = matchMedia('(width < 768px)');

let products = [];
let category = 'All';
let payment = 'cash';
let exact = false; // "Exact" follows the total when the sale changes
let saving = false;
const basket = new Map(); // product id -> { product, quantity }

// ---------- Small helpers ----------

function element(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(className, text, key, onClick) {
  const node = element('button', className, text);
  node.type = 'button';
  node.dataset.key = key;
  node.addEventListener('click', onClick);
  return node;
}

// Redrawing a list replaces its buttons, so give the keyboard its place back.
function redraw(parent, children, fallback) {
  const key = parent.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  parent.replaceChildren(...children);
  if (!key) return;
  const same = [...parent.querySelectorAll('[data-key]')].find((node) => node.dataset.key === key);
  (same ?? fallback).focus({ preventScroll: true });
}

const shortMoney = (amount) => money(amount).replace('GH₵ ', '₵');
const lines = () => [...basket.values()];
const saleItems = () => lines().map(({ product, quantity }) => ({
  productId: product.id,
  name: product.name,
  quantity,
  price: product.sellPrice,
  cost: product.costPrice,
}));
const total = () => saleTotal(saleItems());
const stockMessage = ({ name, quantity }) => (quantity > 0 ? `Only ${quantity} ${name} left` : `${name} is finished`);

let toastTimer;
function toast(text, warning = false) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').classList.toggle('sell-toast--warning', warning);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 4000);
}

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
  if (text) $('error').scrollIntoView({ block: 'nearest' });
}

// When the screen changes under the finger, the second half of a double tap could press
// whatever appeared there, such as "Save sale". Ignore taps for a moment.
let ignoreTapsUntil = 0;
const ignoreSecondTap = () => { ignoreTapsUntil = performance.now() + 400; };
window.addEventListener('click', (event) => {
  const fromKeyboard = event.detail === 0;
  if (fromKeyboard || performance.now() > ignoreTapsUntil) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

// ---------- S1: items ----------

function drawCategories() {
  const names = ['All', ...new Set(products.map((product) => product.category))];
  if (!names.includes(category)) category = 'All';
  redraw($('categories'), names.map((name) => {
    const node = button('', name, name, () => {
      category = name;
      drawCategories();
      drawTiles();
    });
    node.setAttribute('aria-pressed', name === category);
    return node;
  }), $('search'));
}

function tile(product) {
  const chosen = basket.get(product.id)?.quantity ?? 0;
  const { finished, low } = stockFlags(product);

  const node = button('sell-tile', '', `tile-${product.id}`, () => changeQuantity(product, 1));
  node.disabled = finished;
  node.classList.toggle('sell-tile--chosen', chosen > 0);

  const left = element('span', 'sell-tile__left', finished ? 'Finished' : `${product.quantity} left`);
  left.classList.toggle('sell-tile__left--low', finished || low);
  if (chosen) left.append(` · ${chosen} in sale`);

  const text = element('span', 'sell-tile__text');
  text.append(
    element('span', 'sell-tile__name', product.name),
    element('span', 'sell-tile__price', money(product.sellPrice)),
    left,
  );
  const count = element('span', 'sell-tile__count', chosen || '+');
  count.setAttribute('aria-hidden', 'true');
  node.append(itemPicture(product), text, count);
  return node;
}

function drawTiles() {
  const search = $('search').value.trim().toLowerCase();
  const found = products.filter((product) =>
    (category === 'All' || product.category === category) && product.name.toLowerCase().includes(search));
  redraw($('tiles'), found.map(tile), $('title'));
  $('empty').hidden = found.length > 0;
  $('empty').textContent = products.length ? 'No item found. Try another name or press All.' : 'No items in the shop yet.';
}

async function loadProducts() {
  products = await api.get('/products');
  // Lines already in the sale must use the latest price and stock.
  for (const line of basket.values()) {
    line.product = products.find(({ id }) => id === line.product.id) ?? { ...line.product, quantity: 0 };
  }
  drawCategories();
  draw();
}

async function openShop() {
  $('load-error').hidden = true;
  $('empty').hidden = false;
  $('empty').textContent = 'Loading items…';
  try {
    await loadProducts();
  } catch (error) {
    $('empty').hidden = true;
    $('load-message').textContent = error.message;
    $('load-error').hidden = false;
  }
}

// ---------- S2: this sale ----------

function changeQuantity(product, change) {
  if (saving) return;
  const quantity = (basket.get(product.id)?.quantity ?? 0) + change;
  if (change > 0 && quantity > product.quantity) {
    toast(stockMessage(product), true);
    return;
  }
  if (quantity > 0) basket.set(product.id, { product, quantity });
  else basket.delete(product.id);
  showError('');
  draw();
}

function basketLine({ product, quantity }) {
  const text = element('div', 'sell-line__text');
  text.append(
    element('div', 'sell-line__name', product.name),
    element('div', 'muted', `${shortMoney(product.sellPrice)} each · ${shortMoney(round(product.sellPrice * quantity))}`),
  );
  const less = button('sell-step', '−', `less-${product.id}`, () => changeQuantity(product, -1));
  less.setAttribute('aria-label', `One less ${product.name}`);
  const more = button('sell-step sell-step--more', '+', `more-${product.id}`, () => changeQuantity(product, 1));
  more.setAttribute('aria-label', `One more ${product.name}`);

  const row = element('li', 'sell-line');
  row.append(text, less, element('span', 'sell-line__count', quantity), more);
  return row;
}

function draw() {
  drawTiles();
  const count = lines().reduce((sum, line) => sum + line.quantity, 0);
  redraw($('lines'), lines().map(basketLine), $('panel-title'));
  $('no-lines').hidden = count > 0;
  $('total').textContent = money(total());
  $('bar-total').textContent = `${count} ${count === 1 ? 'item' : 'items'} · ${money(total())}`;
  $('save').textContent = saving ? 'Saving…' : '✓ Save sale';
  for (const id of ['save', 'clear', 'open']) $(id).disabled = saving || count === 0;
  drawPayment();
}

function emptySale() {
  basket.clear();
  payment = 'cash';
  exact = false;
  $('given').value = '';
  $('customer').value = '';
  showError('');
  draw();
}

// ---------- S3: payment and saving ----------

// The typed amount as a number, null when the box is empty, NaN when it is not an amount.
function moneyGiven() {
  const text = $('given').value.trim();
  if (!text) return null;
  return /^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(text) ? Number(text) : NaN;
}

function drawPayment() {
  if (exact) $('given').value = basket.size ? total().toFixed(2) : '';
  for (const node of document.querySelectorAll('[data-payment]')) {
    node.setAttribute('aria-pressed', node.dataset.payment === payment);
  }
  $('cash').hidden = payment !== 'cash';
  $('change').hidden = payment !== 'cash';
  $('credit').hidden = payment !== 'credit';

  const given = moneyGiven();
  for (const node of document.querySelectorAll('[data-given]')) {
    const { given: note } = node.dataset;
    node.setAttribute('aria-pressed', note === 'exact' ? exact : !exact && Number(note) === given);
  }

  const parts = [];
  const change = round(given - total());
  if (Number.isNaN(given)) parts.push('Type the amount in numbers, such as 20 or 12.50');
  else if (given !== null && basket.size) parts.push(change < 0 ? 'Not enough. Still to pay' : 'Give change', money(Math.abs(change)));
  $('change').replaceChildren(...parts.map((text) => element('span', '', text)));
  $('change').classList.toggle('sell-change--short', Number.isNaN(given) || change < 0);
}

// What is stopping this sale from being saved, or null when it is ready.
function findProblem() {
  const tooMany = lines().find(({ product, quantity }) => quantity > product.quantity);
  if (tooMany) return { text: stockMessage(tooMany.product) };
  if (payment === 'credit' && !$('customer').value.trim()) {
    return { text: 'Type the name of the customer taking it on credit.', input: $('customer') };
  }
  const given = moneyGiven();
  if (payment === 'cash' && Number.isNaN(given)) {
    return { text: 'The money the customer gave is not a number.', input: $('given') };
  }
  if (payment === 'cash' && given !== null && given < total()) {
    return { text: 'The customer has not given enough money.', input: $('given') };
  }
  return null;
}

async function saveSale() {
  if (saving || basket.size === 0) return;
  const problem = findProblem();
  if (problem) {
    problem.input?.focus();
    showError(problem.text);
    return;
  }

  const amount = total();
  const sale = { date: new Date().toISOString(), userId: user.id, payment, items: saleItems() };
  if (payment === 'credit') sale.customerName = $('customer').value.trim();

  saving = true;
  showError('');
  draw();
  let failure = null;
  try {
    await api.post('/sales', sale);
  } catch (error) {
    failure = error;
  }
  saving = false;

  if (failure) {
    draw();
    showError(failure.message);
  } else {
    emptySale();
    closePanel();
    ignoreSecondTap();
    $('title').focus({ preventScroll: true });
    toast(`✓ Saved. ${money(amount)} sale recorded.`);
  }
  // Show the new stock. If this fails, the sale itself is still saved.
  await loadProducts().catch(() => {});
}

// ---------- S4: the pop-up on a phone ----------

function setPanel(open) {
  $('panel').classList.toggle('sell-panel--open', open);
  $('backdrop').hidden = !open;
  // Keep the keyboard and screen readers inside the pop-up while it is open.
  for (const node of [$('shop'), $('bar'), document.querySelector('.topbar')]) node.inert = open;
  if (open) {
    $('panel').setAttribute('role', 'dialog');
    $('panel').setAttribute('aria-modal', 'true');
  } else {
    $('panel').removeAttribute('role');
    $('panel').removeAttribute('aria-modal');
  }
}

function openPanel() {
  setPanel(true);
  $('panel').scrollTop = 0;
  $('panel-title').focus({ preventScroll: true });
  ignoreSecondTap();
}

function closePanel() {
  if (!$('panel').classList.contains('sell-panel--open')) return;
  setPanel(false);
  ignoreSecondTap();
  ($('open').disabled ? $('title') : $('open')).focus({ preventScroll: true });
}

// ---------- Start ----------

$('search').addEventListener('input', drawTiles);
$('retry').addEventListener('click', openShop);
$('open').addEventListener('click', openPanel);
$('more').addEventListener('click', closePanel);
$('backdrop').addEventListener('click', closePanel);
$('clear').addEventListener('click', () => {
  emptySale();
  closePanel();
});
$('panel').addEventListener('submit', (event) => {
  event.preventDefault();
  saveSale();
});
for (const node of document.querySelectorAll('[data-payment]')) {
  node.addEventListener('click', () => {
    if (saving) return;
    payment = node.dataset.payment;
    showError('');
    drawPayment();
  });
}
for (const node of document.querySelectorAll('[data-given]')) {
  node.addEventListener('click', () => {
    exact = node.dataset.given === 'exact';
    if (!exact) $('given').value = node.dataset.given;
    showError('');
    drawPayment();
  });
}
$('given').addEventListener('input', () => {
  exact = false;
  showError('');
  drawPayment();
});
$('customer').addEventListener('input', () => showError(''));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closePanel();
});
phone.addEventListener('change', closePanel); // Turning a tablet: the sale moves beside the items

draw();
openShop();
