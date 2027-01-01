import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBarLayout } from '../public/shared/js/chart.js';

test('computeBarLayout handles empty data', () => {
  assert.deepEqual(computeBarLayout([]), { posHeight: 180, negHeight: 0, bars: [] });
});

test('computeBarLayout splits positive and negative zones around zero line', () => {
  const layout = computeBarLayout(
    [
      { label: 'Sun', value: 32 },
      { label: 'Mon', value: 91 },
      { label: 'Wed', value: -43 },
      { label: 'Thu', value: 0 },
    ],
    { height: 180 },
  );
  assert.equal(layout.posHeight + layout.negHeight, 180);
  assert.ok(layout.posHeight > layout.negHeight);
  assert.equal(layout.showValues, true);
  assert.equal(layout.bars[0].kind, 'gain');
  assert.equal(layout.bars[1].kind, 'gain');
  assert.ok(layout.bars[1].heightPx > layout.bars[0].heightPx);
  assert.equal(layout.bars[2].kind, 'loss');
  assert.ok(layout.bars[2].heightPx > 0);
  assert.equal(layout.bars[3].kind, 'zero');
});

test('computeBarLayout hides value labels automatically for dense charts', () => {
  const data = Array.from({ length: 26 }, (_, i) => ({ label: String(i + 1), value: i === 5 ? -20 : 50 }));
  const layout = computeBarLayout(data, { height: 180 });
  assert.equal(layout.showValues, false);
  assert.equal(layout.bars.length, 26);
});

test('computeBarLayout collapses negative zone when all days are gains or zero', () => {
  const layout = computeBarLayout([{ label: 'A', value: 10 }, { label: 'B', value: 0 }], { height: 160 });
  assert.equal(layout.posHeight, 160);
  assert.equal(layout.negHeight, 0);
});

test('computeBarLayout handles all-loss data', () => {
  const layout = computeBarLayout([{ label: 'A', value: -10 }, { label: 'B', value: -40 }], { height: 160 });
  assert.equal(layout.posHeight, 0);
  assert.equal(layout.negHeight, 160);
  assert.equal(layout.bars[0].kind, 'loss');
  assert.equal(layout.bars[1].kind, 'loss');
  assert.ok(layout.bars[1].heightPx > layout.bars[0].heightPx);
});
