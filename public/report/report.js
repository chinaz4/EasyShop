import { startPage } from '/shared/js/layout.js';
import { api } from '/shared/js/api.js';
import { summarise, groupByDay, rankItems } from '/shared/js/calc.js';
import { money, dayKey, longDate } from '/shared/js/format.js';
import { drawBars } from '/shared/js/chart.js';

startPage('report');

const PERIOD_LABELS = {
  today: 'Today',
  week: 'This week',
  month: 'This month',
};

const els = {
  error: document.getElementById('report-error'),
  loading: document.getElementById('report-loading'),
  content: document.getElementById('report-content'),
  printMeta: document.getElementById('report-print-meta'),
  printBtn: document.getElementById('report-print'),
  pills: [...document.querySelectorAll('.report-pill[data-period]')],
  sentence: document.getElementById('report-sentence'),
  sold: document.getElementById('report-sold'),
  cost: document.getElementById('report-cost'),
  madeCard: document.getElementById('report-made-card'),
  madeLabel: document.getElementById('report-made-label'),
  made: document.getElementById('report-made'),
  chartHeading: document.getElementById('report-chart-heading'),
  chart: document.getElementById('report-chart'),
  dayDetail: document.getElementById('report-day-detail'),
  dayNav: document.getElementById('report-day-nav'),
  dayBefore: document.getElementById('report-day-before'),
  dayAfter: document.getElementById('report-day-after'),
  sellersList: document.getElementById('report-sellers-list'),
};

let allSales = [];
let shop = null;
let currentPeriod = 'month';
let chart = null;
let selectedDay = 0; // place of the chosen day in the chart
let lastDay = 0; // place of today in the chart

function periodRange(period, now = new Date()) {
  if (period === 'today') {
    const days = 1;
    const phrase = 'Today';
    const chartHeading = 'Gain or loss today';
    return { days, phrase, chartHeading, labelFor: (d) => `${weekdayShort(d)} ${dayNumber(d)}` };
  }
  if (period === 'week') {
    // The shop's week runs from Sunday to Saturday.
    const days = 7;
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6 - now.getDay());
    const phrase = 'This week';
    const chartHeading = 'Gain or loss each day';
    return { days, end, phrase, chartHeading, labelFor: (d) => weekdayShort(d) };
  }
  const days = now.getDate();
  const monthName = now.toLocaleDateString('en-GB', { month: 'long' });
  return {
    days,
    phrase: `In ${monthName}`,
    chartHeading: 'Gain or loss each day',
    labelFor: (d) => {
      const n = dayNumber(d);
      return n === 1 || n % 5 === 1 ? String(n) : '';
    },
  };
}

function dayNumber(isoDay) {
  return Number(isoDay.slice(8, 10));
}

function weekdayShort(isoDay) {
  return new Date(`${isoDay}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
}

function renderSentence(phrase, totals) {
  els.sentence.replaceChildren();
  if (totals.count === 0) {
    els.sentence.textContent = `${phrase} there are no sales recorded yet.`;
    return;
  }

  const bold = (text, className = '') => {
    const strong = document.createElement('strong');
    if (className) strong.className = className;
    strong.textContent = text;
    return strong;
  };

  const isLoss = totals.made < 0;
  const resultWord = isLoss ? 'So you lost ' : 'So you made ';
  const resultText = money(Math.abs(totals.made));
  const resultClass = isLoss ? 'report-sentence__loss' : 'report-sentence__gain';

  els.sentence.append(
    `${phrase} you sold `,
    bold(money(totals.sold)),
    ' of goods. They cost you ',
    bold(money(totals.cost)),
    `. ${resultWord}`,
    bold(resultText, resultClass),
    '.',
  );
}

function renderCards(totals) {
  els.sold.textContent = money(totals.sold);
  els.cost.textContent = money(totals.cost);

  const isLoss = totals.made < 0;
  els.madeCard.classList.toggle('report-stat--made', !isLoss);
  els.madeCard.classList.toggle('report-stat--loss', isLoss);
  els.madeLabel.textContent = isLoss ? '▼ Money you lost' : '▲ Money you made';

  if (totals.made > 0) {
    els.made.textContent = `+ ${money(totals.made)}`;
  } else if (totals.made < 0) {
    els.made.textContent = `− ${money(Math.abs(totals.made))}`;
  } else {
    els.made.textContent = money(0);
  }
}

function updateDayButtons() {
  els.dayBefore.disabled = selectedDay <= 0;
  els.dayAfter.disabled = selectedDay >= lastDay;
}

function resetDayDetail() {
  els.dayDetail.className = 'report-day-detail report-day-detail--idle muted';
  els.dayDetail.textContent = lastDay > 0
    ? 'Tap a bar to see that day, or use the buttons below.'
    : 'Tap the bar to see that day.';
}

function showDayDetail(row) {
  els.dayDetail.className = 'report-day-detail report-day-detail--active';
  const title = document.createElement('p');
  title.className = 'report-day-detail__title';
  title.textContent = longDate(`${row.day}T12:00:00`);

  const meta = document.createElement('p');
  meta.className = 'report-day-detail__meta';

  if (row.count === 0) {
    meta.textContent = 'No sales recorded on this day.';
    els.dayDetail.replaceChildren(title, meta);
    return;
  }

  const salesLabel = row.count === 1 ? '1 sale' : `${row.count} sales`;
  const result = document.createElement('span');
  const isLoss = row.made < 0;
  result.className = isLoss ? 'report-day-detail__loss' : 'report-day-detail__gain';
  result.textContent = isLoss
    ? `▼ Lost ${money(Math.abs(row.made))}`
    : `▲ Made ${money(row.made)}`;

  const parts = [
    salesLabel,
    `Sold ${money(row.sold)}`,
    `Cost ${money(row.cost)}`,
  ];
  const payments = [];
  if (row.cash > 0) payments.push(`Cash ${money(row.cash)}`);
  if (row.momo > 0) payments.push(`MoMo ${money(row.momo)}`);
  if (row.credit > 0) payments.push(`Credit ${money(row.credit)}`);
  if (payments.length) parts.push(payments.join(' · '));

  meta.append(...parts.map((text) => {
    const span = document.createElement('span');
    span.textContent = text;
    return span;
  }), result);

  els.dayDetail.replaceChildren(title, meta);
}

function renderBestSellers(periodSales) {
  const ranked = rankItems(periodSales)
    .filter((item) => item.quantity > 0)
    .sort((a, b) => b.made - a.made || b.quantity - a.quantity || a.name.localeCompare(b.name));

  els.sellersList.replaceChildren();

  if (!ranked.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = 'No items sold in this period yet.';
    els.sellersList.append(li);
    return;
  }

  const top = ranked.slice(0, 5);
  const maxAbs = Math.max(1, ...top.map((item) => Math.abs(item.made)));

  for (const item of top) {
    const isLoss = item.made < 0;
    const li = document.createElement('li');
    li.className = 'report-sellers__row';

    const topRow = document.createElement('div');
    topRow.className = 'report-sellers__top';

    const name = document.createElement('span');
    name.className = 'report-sellers__name';
    name.textContent = item.name;

    const amount = document.createElement('span');
    amount.className = `report-sellers__amount ${isLoss ? 'report-sellers__amount--loss' : 'report-sellers__amount--gain'}`;
    amount.textContent = isLoss ? `▼ −${money(Math.abs(item.made))}` : money(item.made);

    const track = document.createElement('div');
    track.className = 'report-sellers__track';
    track.setAttribute('aria-hidden', 'true');

    const fill = document.createElement('div');
    fill.className = `report-sellers__fill ${isLoss ? 'report-sellers__fill--loss' : ''}`.trim();
    const widthPct = item.made === 0 ? 0 : Math.max(4, Math.round((Math.abs(item.made) / maxAbs) * 100));
    fill.style.width = `${widthPct}%`;

    track.append(fill);
    topRow.append(name, amount);
    li.append(topRow, track);
    els.sellersList.append(li);
  }
}

function renderPeriod(period) {
  currentPeriod = period;
  const now = new Date();
  const { days, end = now, phrase, chartHeading, labelFor } = periodRange(period, now);

  els.pills.forEach((pill) => {
    pill.setAttribute('aria-pressed', pill.dataset.period === period ? 'true' : 'false');
  });

  const today = dayKey(now);
  const daily = groupByDay(allSales, days, end);
  const validDays = new Set(daily.map((row) => row.day).filter((day) => day <= today));
  const periodSales = allSales.filter((sale) => validDays.has(dayKey(sale.date)));
  const totals = summarise(periodSales);

  const shopLabel = shop ? `${shop.name}, ${shop.place}` : 'EasyShop';
  els.printMeta.textContent = `${shopLabel} · ${PERIOD_LABELS[period]} · Printed ${longDate(now)}`;

  renderSentence(phrase, totals);
  renderCards(totals);
  els.chartHeading.textContent = chartHeading;

  // Until a bar is chosen, "Day before" starts from today.
  lastDay = validDays.size - 1;
  selectedDay = lastDay;
  els.dayNav.hidden = lastDay < 1;
  resetDayDetail();
  updateDayButtons();

  const chartData = daily.map((row) => {
    const isFuture = row.day > today;
    const status = isFuture ? 'not here yet' : row.made < 0 ? `Loss ${money(Math.abs(row.made))}` : row.made > 0 ? `Gain ${money(row.made)}` : 'No gain or loss';
    return {
      ...row,
      label: labelFor(row.day),
      value: isFuture ? null : row.made,
      ariaLabel: `${longDate(`${row.day}T12:00:00`)}: ${status}`,
    };
  });

  chart = drawBars(els.chart, chartData, {
    showValues: days <= 10,
    onSelect: (item, index) => {
      selectedDay = index;
      updateDayButtons();
      showDayDetail(item);
    },
  });

  renderBestSellers(periodSales);
}

els.pills.forEach((pill) => {
  pill.addEventListener('click', () => renderPeriod(pill.dataset.period));
});

els.dayBefore.addEventListener('click', () => chart.select(selectedDay - 1));
els.dayAfter.addEventListener('click', () => chart.select(selectedDay + 1));

els.printBtn.addEventListener('click', () => window.print());

// When Cyril adds /report/debts.js (task B3), load it here into #report-debts.

async function load() {
  try {
    const [salesData, shopData] = await Promise.all([
      api.get('/sales'),
      api.get('/shop').catch(() => null),
    ]);
    allSales = salesData;
    shop = shopData;
    els.loading.hidden = true;
    els.content.hidden = false;
    renderPeriod(currentPeriod);
  } catch (err) {
    els.loading.hidden = true;
    els.error.textContent = err.message || 'Could not load the Money report.';
    els.error.hidden = false;
  }
}

load();
