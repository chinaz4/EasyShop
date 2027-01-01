// Shared bar chart for Home (7 days) and Money report (week/month).
// Green solid bars rise above the zero line; red striped bars drop below it.
import { money } from './format.js';

const STYLE_ID = 'es-chart-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .es-chart {
      display: grid;
      gap: 12px;
      width: 100%;
      min-width: 0;
    }
    .es-chart__legend {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 12px;
      font-size: 0.875rem;
      font-weight: 700;
    }
    .es-chart__legend-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .es-chart__legend-item--gain { color: var(--color-gain); }
    .es-chart__legend-item--loss { color: var(--color-loss); }
    .es-chart__swatch {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      display: inline-block;
      flex-shrink: 0;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    .es-chart__swatch--gain { background: var(--color-gain); }
    .es-chart__swatch--loss {
      background: repeating-linear-gradient(
        -45deg,
        var(--color-loss) 0,
        var(--color-loss) 3px,
        #e07a72 3px,
        #e07a72 6px
      );
    }
    .es-chart__plot {
      display: flex;
      align-items: stretch;
      width: 100%;
      min-width: 0;
      position: relative;
    }
    .es-chart__zero-line {
      position: absolute;
      left: 0;
      right: 0;
      height: 2px;
      background: var(--color-line);
      pointer-events: none;
      transform: translateY(-1px);
    }
    .es-chart__col {
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      /* The space between bars belongs to the buttons, so a tap there still counts. */
      padding: 0 calc(var(--es-chart-gap, 8px) / 2);
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      border-radius: 8px;
      position: relative;
      z-index: 1;
    }
    .es-chart__col:disabled { cursor: default; }
    .es-chart__col:hover .es-chart__bar { filter: brightness(0.92); }
    .es-chart__col[aria-pressed='true'] {
      background: rgba(242, 183, 5, 0.08);
    }
    .es-chart__col[aria-pressed='true'] .es-chart__bar {
      outline: 2px solid var(--color-gold);
      outline-offset: 2px;
    }
    .es-chart__col[aria-pressed='true'] .es-chart__label {
      color: var(--color-ink);
      font-weight: 700;
    }
    .es-chart__zone {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 0;
    }
    .es-chart__zone--pos { justify-content: flex-end; }
    .es-chart__zone--neg { justify-content: flex-start; }
    .es-chart__val {
      font-size: 0.875rem;
      font-weight: 700;
      line-height: 1.2;
      white-space: nowrap;
      margin-bottom: 4px;
      color: var(--color-gain);
    }
    .es-chart__val--neg {
      margin-bottom: 0;
      margin-top: 4px;
      color: var(--color-loss);
    }
    .es-chart__val--zero { color: var(--color-muted); }
    .es-chart__bar {
      width: 100%;
      max-width: 56px;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
      transition: filter 120ms ease;
    }
    .es-chart__bar--gain {
      background: var(--color-gain);
      border-radius: var(--es-chart-radius, 6px) var(--es-chart-radius, 6px) 0 0;
    }
    .es-chart__bar--today {
      background: var(--color-shop-deep);
    }
    .es-chart__bar--loss {
      background: repeating-linear-gradient(
        -45deg,
        var(--color-loss) 0,
        var(--color-loss) 4px,
        #e07a72 4px,
        #e07a72 8px
      );
      border-radius: 0 0 var(--es-chart-radius, 6px) var(--es-chart-radius, 6px);
    }
    .es-chart__bar--zero {
      height: 3px;
      background: var(--color-line);
      border-radius: 2px;
    }
    .es-chart__label {
      margin-top: 8px;
      font-size: 0.8125rem;
      color: var(--color-muted);
      line-height: 1.2;
      white-space: nowrap;
      min-height: 1em;
    }
    .es-chart__empty {
      margin: 0;
      padding: 24px 0;
      text-align: center;
      color: var(--color-muted);
    }
    @media (max-width: 480px) {
      .es-chart__val { font-size: 0.75rem; }
      .es-chart__label { font-size: 0.75rem; }
    }
    @media print {
      .es-chart__col[aria-pressed='true'] { background: none; }
      .es-chart__col[aria-pressed='true'] .es-chart__bar { outline: none; }
    }
  `;
  document.head.append(style);
}

const MIN_BAR = 4; // px, so a very small day can still be seen
const VALUE_SPACE = 22; // px kept free for the number above or below a bar

// Pure geometry helper so bar proportions can be tested without a browser DOM.
// Gains and losses share one scale, so a loss of 20 is as tall as a gain of 20.
// A value of null means the day has not come yet: it keeps its place but has no bar.
export function computeBarLayout(data, { height = 180, showValues = null } = {}) {
  if (!data.length) {
    return { posHeight: height, negHeight: 0, bars: [] };
  }
  const values = data.map((item) => (item.value === null ? null : Number(item.value) || 0));
  const maxPos = Math.max(0, ...values);
  const maxNeg = Math.max(0, ...values.map((v) => (v < 0 ? -v : 0)));
  const useValues = showValues ?? data.length <= 10;
  const valueSpace = useValues ? VALUE_SPACE : 0;

  const barSpace = height - (maxPos > 0 ? valueSpace : 0) - (maxNeg > 0 ? valueSpace : 0);
  const bigger = Math.max(maxPos, maxNeg);
  const smaller = Math.min(maxPos, maxNeg);
  let pxPerCedi = bigger > 0 ? barSpace / (bigger + smaller) : 0;
  if (smaller > 0 && smaller * pxPerCedi < MIN_BAR) pxPerCedi = (barSpace - MIN_BAR) / bigger;
  const barHeight = (value) => Math.max(MIN_BAR, Math.round(Math.abs(value) * pxPerCedi));

  const negHeight = maxNeg > 0 ? barHeight(maxNeg) + valueSpace : 0;
  const posHeight = height - negHeight;

  const bars = values.map((value) => {
    if (value === null) return { kind: 'future', value: null, heightPx: 0 };
    if (value === 0) return { kind: 'zero', value: 0, heightPx: 0 };
    return { kind: value > 0 ? 'gain' : 'loss', value, heightPx: barHeight(value) };
  });

  return { posHeight, negHeight, showValues: useValues, bars };
}

function defaultFormatValue(value) {
  const rounded = Math.round(value);
  return rounded < 0 ? `-${Math.abs(rounded)}` : String(rounded);
}

function buildLegend() {
  const legend = document.createElement('div');
  legend.className = 'es-chart__legend';

  const makeItem = (modifier, symbol, text) => {
    const span = document.createElement('span');
    span.className = `es-chart__legend-item es-chart__legend-item--${modifier}`;
    const swatch = document.createElement('span');
    swatch.className = `es-chart__swatch es-chart__swatch--${modifier}`;
    swatch.setAttribute('aria-hidden', 'true');
    span.append(swatch, `${symbol} ${text}`);
    return span;
  };

  legend.append(makeItem('gain', '▲', 'gain day'), makeItem('loss', '▼', 'loss day'));
  return legend;
}

/**
 * Draws a responsive gain/loss bar chart inside `container`.
 * Returns { select(index) }, which does the same as tapping that bar.
 * @param {HTMLElement} container
 * @param {Array<{label: string, value: number|null, ariaLabel?: string}>} data
 * @param {object} [options]
 */
export function drawBars(container, data, options = {}) {
  ensureStyles();
  const {
    height = 180,
    showValues = null,
    showLegend = false,
    highlightLast = true,
    selectedIndex = null,
    formatValue = defaultFormatValue,
    onSelect = null,
    emptyMessage = 'No sales recorded yet.',
  } = options;

  const wrapper = document.createElement('div');
  wrapper.className = 'es-chart';

  if (showLegend) wrapper.append(buildLegend());

  if (!data.length) {
    const empty = document.createElement('p');
    empty.className = 'es-chart__empty';
    empty.textContent = emptyMessage;
    wrapper.append(empty);
    container.replaceChildren(wrapper);
    return { select() {} };
  }

  const layout = computeBarLayout(data, { height, showValues });
  const dense = data.length > 14;
  const lastIndex = data.findLastIndex((item) => item.value !== null);

  const plot = document.createElement('div');
  plot.className = 'es-chart__plot';
  plot.style.setProperty('--es-chart-gap', dense ? (data.length > 22 ? '3px' : '5px') : '10px');
  plot.style.setProperty('--es-chart-radius', dense ? '4px' : '6px');

  const zeroLine = document.createElement('div');
  zeroLine.className = 'es-chart__zero-line';
  zeroLine.style.top = `${layout.posHeight}px`;
  zeroLine.setAttribute('aria-hidden', 'true');
  plot.append(zeroLine);

  const buttons = [];
  let activeIndex = selectedIndex;

  const updatePressed = () => {
    buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', i === activeIndex ? 'true' : 'false'));
  };

  const select = (index) => {
    activeIndex = index;
    updatePressed();
    if (onSelect) onSelect(data[index], index);
  };

  data.forEach((item, index) => {
    const info = layout.bars[index];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'es-chart__col';
    btn.setAttribute('aria-pressed', index === activeIndex ? 'true' : 'false');

    btn.disabled = info.kind === 'future';

    const status = info.kind === 'gain' ? 'Gain' : info.kind === 'loss' ? 'Loss' : 'No gain or loss';
    const result = info.kind === 'future' ? 'not here yet' : `${status} ${money(Math.abs(info.value))}`;
    const spokenLabel = item.ariaLabel || `${item.label || `Day ${index + 1}`}: ${result}`;
    btn.setAttribute('aria-label', spokenLabel);

    // Positive zone above zero line
    const posZone = document.createElement('div');
    posZone.className = 'es-chart__zone es-chart__zone--pos';
    posZone.style.height = `${layout.posHeight}px`;

    if (info.kind === 'gain') {
      if (layout.showValues) {
        const val = document.createElement('span');
        val.className = 'es-chart__val';
        val.textContent = formatValue(info.value);
        posZone.append(val);
      }
      const bar = document.createElement('div');
      bar.className = 'es-chart__bar es-chart__bar--gain';
      if (highlightLast && index === lastIndex) bar.classList.add('es-chart__bar--today');
      bar.style.height = `${info.heightPx}px`;
      posZone.append(bar);
    } else if (info.kind === 'zero' && layout.posHeight > 0) {
      if (layout.showValues) {
        const val = document.createElement('span');
        val.className = 'es-chart__val es-chart__val--zero';
        val.textContent = formatValue(0);
        posZone.append(val);
      }
      const bar = document.createElement('div');
      bar.className = 'es-chart__bar es-chart__bar--zero';
      posZone.append(bar);
    }

    // Negative zone below zero line
    const negZone = document.createElement('div');
    negZone.className = 'es-chart__zone es-chart__zone--neg';
    negZone.style.height = `${layout.negHeight}px`;

    if (info.kind === 'loss') {
      const bar = document.createElement('div');
      bar.className = 'es-chart__bar es-chart__bar--loss';
      bar.style.height = `${info.heightPx}px`;
      negZone.append(bar);
      if (layout.showValues) {
        const val = document.createElement('span');
        val.className = 'es-chart__val es-chart__val--neg';
        val.textContent = formatValue(info.value);
        negZone.append(val);
      }
    } else if (info.kind === 'zero' && layout.posHeight === 0) {
      const bar = document.createElement('div');
      bar.className = 'es-chart__bar es-chart__bar--zero';
      negZone.append(bar);
      if (layout.showValues) {
        const val = document.createElement('span');
        val.className = 'es-chart__val es-chart__val--neg es-chart__val--zero';
        val.textContent = formatValue(0);
        negZone.append(val);
      }
    }

    const label = document.createElement('span');
    label.className = 'es-chart__label';
    label.textContent = item.label ?? '';

    btn.append(posZone, negZone, label);
    btn.addEventListener('click', () => select(index));
    buttons.push(btn);
    plot.append(btn);
  });

  wrapper.append(plot);
  container.replaceChildren(wrapper);
  return { select };
}
