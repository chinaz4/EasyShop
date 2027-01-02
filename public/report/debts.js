// "Who owes me" on the Money report. Loading this file fills the #report-debts card.
import { api } from '/shared/js/api.js';
import { round } from '/shared/js/calc.js';
import { dayKey, longDate, money } from '/shared/js/format.js';

const card = document.getElementById('report-debts');
const heading = card.querySelector('h2');
heading.tabIndex = -1; // lets us move the keyboard here after a debt leaves the list

let debts = [];
let askingId = null; // the debt we are asking "cash or MoMo?" about
let askedAt = 0;
let saving = false;

function element(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(className, text, onClick) {
  const node = element('button', `button ${className}`, text);
  node.type = 'button';
  node.disabled = saving;
  node.addEventListener('click', onClick);
  return node;
}

const body = element('div', 'grid gap-4');
// Stays on the page while the list is redrawn, so screen readers announce it.
const status = element('p', 'mb-4 text-gain font-bold empty:hidden print:hidden');
status.setAttribute('role', 'status');
const problem = element('p', 'message mb-4 empty:hidden print:hidden');
problem.setAttribute('role', 'alert');

// Counts calendar days, so a debt from last night is "since yesterday" this morning.
function howLong(date) {
  const noon = (day) => new Date(`${dayKey(day)}T12:00:00`);
  const days = Math.round((noon(new Date()) - noon(date)) / 86400000);
  if (days <= 0) return 'Since today';
  if (days === 1) return 'Since yesterday';
  return `${days} days · since ${longDate(date)}`;
}

function ask(id) {
  askingId = id;
  askedAt = performance.now();
  status.textContent = '';
  problem.textContent = '';
  draw();
}

async function markPaid(debt, paidWith) {
  // "Cash" can appear right under the finger, so ignore the second half of a double tap on "Paid".
  if (saving || performance.now() - askedAt < 400) return;
  saving = true;
  problem.textContent = '';
  draw();
  try {
    await api.patch(`/debts/${debt.id}`, { paidDate: new Date().toISOString(), paidWith });
    debts = debts.filter(({ id }) => id !== debt.id);
    askingId = null;
    status.textContent = `✓ ${debt.customerName} paid ${money(debt.amount)} ${paidWith === 'cash' ? 'in cash' : 'by MoMo'}.`;
  } catch (error) {
    problem.textContent = error.message;
  }
  saving = false;
  draw();
  if (askingId === null) heading.focus({ preventScroll: true });
  else focusButton(debt.id);
}

const focusButton = (id) => body.querySelector(`[data-debt="${id}"] button`)?.focus({ preventScroll: true });

function paidQuestion(debt) {
  const question = `How did ${debt.customerName} pay?`;
  const group = element('div', 'grid gap-2 print:hidden');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', question);
  const buttons = element('div', 'flex flex-wrap gap-2');
  buttons.append(
    button('', 'Cash', () => markPaid(debt, 'cash')),
    button('', 'MoMo', () => markPaid(debt, 'momo')),
    button('button--outline', 'Cancel', () => {
      ask(null);
      focusButton(debt.id);
    }),
  );
  group.append(element('p', 'font-bold wrap-anywhere', question), buttons);
  return group;
}

function row(debt) {
  const top = element('div', 'flex items-baseline justify-between gap-3');
  top.append(
    element('span', 'min-w-0 font-bold wrap-anywhere', debt.customerName),
    element('span', 'font-extrabold whitespace-nowrap', money(debt.amount)),
  );
  const details = element('div', 'flex flex-wrap items-center justify-between gap-3');
  details.append(element('span', 'muted text-label', howLong(debt.date)));

  const item = element('li', 'grid gap-2 border-t border-line pt-4');
  item.dataset.debt = debt.id;
  item.append(top, details);
  if (debt.id === askingId) {
    item.append(paidQuestion(debt));
  } else {
    const paid = button('button--outline ml-auto print:hidden', 'Paid', () => {
      ask(debt.id);
      focusButton(debt.id);
    });
    paid.setAttribute('aria-label', `Paid: ${debt.customerName}, ${money(debt.amount)}`);
    details.append(paid);
  }
  return item;
}

function draw() {
  if (debts.length === 0) {
    body.replaceChildren(element('p', 'muted', 'Nobody owes you money.'));
    return;
  }
  const total = element('p', 'flex items-baseline justify-between gap-3 font-bold');
  total.append(
    element('span', '', 'Total owed to you'),
    element('span', 'text-section font-extrabold whitespace-nowrap', money(round(debts.reduce((sum, { amount }) => sum + amount, 0)))),
  );
  const list = element('ul', 'grid gap-4');
  list.append(...debts.map(row));
  body.replaceChildren(total, list);
}

async function load() {
  body.replaceChildren(element('p', 'muted', 'Loading…'));
  card.replaceChildren(heading, problem, status, body);
  try {
    debts = (await api.get('/debts'))
      .filter(({ paidDate }) => !paidDate)
      .sort((a, b) => new Date(a.date) - new Date(b.date)); // owed the longest comes first
    draw();
  } catch (error) {
    body.replaceChildren();
    problem.textContent = error.message;
  }
}

load();
