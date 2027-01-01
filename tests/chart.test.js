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

test('a gain and a loss of the same size have bars of the same height', () => {
  for (const showValues of [true, false]) {
    const { bars, posHeight, negHeight } = computeBarLayout(
      [{ value: 100 }, { value: 20 }, { value: -20 }],
      { height: 180, showValues },
    );
    assert.equal(bars[1].heightPx, bars[2].heightPx);
    assert.equal(posHeight + negHeight, 180);
  }
});

test('bars never grow past their side of the zero line, even for a tiny loss', () => {
  for (const values of [[1000, -1], [1, -1000], [50, -43], [0, -5], [7, 0]]) {
    for (const showValues of [true, false]) {
      const { bars, posHeight, negHeight } = computeBarLayout(values.map((value) => ({ value })), { height: 180, showValues });
      for (const bar of bars) {
        if (bar.kind === 'gain') assert.ok(bar.heightPx >= 4 && bar.heightPx <= posHeight);
        if (bar.kind === 'loss') assert.ok(bar.heightPx >= 4 && bar.heightPx <= negHeight);
      }
    }
  }
});

test('a day that has not come yet keeps its place but has no bar', () => {
  const { bars } = computeBarLayout([{ label: 'Fri', value: 30 }, { label: 'Sat', value: null }]);
  assert.deepEqual(bars[1], { kind: 'future', value: null, heightPx: 0 });
  assert.equal(bars[0].kind, 'gain');
});
