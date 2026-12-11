import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateParabola,
  formatParabolaEquation,
  getParabolaHint,
  isParabolaMatch,
} from './parabola';

test('formatParabolaEquation omits a = 1 and handles positive/negative h and k', () => {
  assert.equal(formatParabolaEquation(1, 2, 3), 'y = (x - 2)^2 + 3');
  assert.equal(formatParabolaEquation(0.5, 2, -3), 'y = 0.5(x - 2)^2 - 3');
  assert.equal(formatParabolaEquation(-1, -4, 5), 'y = -(x + 4)^2 + 5');
});

test('formatParabolaEquation handles h = 0 and k = 0 cleanly', () => {
  assert.equal(formatParabolaEquation(1, 0, 0), 'y = x^2');
  assert.equal(formatParabolaEquation(-1, 0, -2), 'y = -x^2 - 2');
  assert.equal(formatParabolaEquation(2, -3, 0), 'y = 2(x + 3)^2');
});

test('formatParabolaEquation handles a = 0 as constant line y = k', () => {
  assert.equal(formatParabolaEquation(0, 3, 4), 'y = 4');
  assert.equal(formatParabolaEquation(0, -2, -5), 'y = -5');
  assert.equal(formatParabolaEquation(0, 0, 0), 'y = 0');
});

test('evaluateParabola computes vertex form accurately', () => {
  assert.equal(evaluateParabola(0.5, 2, -3, 2), -3);
  assert.equal(evaluateParabola(0.5, 2, -3, 4), -1);
  assert.equal(evaluateParabola(-1, -1, 4, 1), 0);
});

test('isParabolaMatch and getParabolaHint behave deterministically', () => {
  assert.equal(
    isParabolaMatch({ a: 1, h: 2, k: -3 }, { a: 1, h: 2, k: -3 }),
    true
  );
  assert.equal(
    isParabolaMatch({ a: 1, h: 1, k: -3 }, { a: 1, h: 2, k: -3 }),
    false
  );
  const hint = getParabolaHint({ a: 1, h: 0, k: 0 }, { a: 1, h: 2, k: 0 }, 'en');
  assert.match(hint, /right/i);
});
