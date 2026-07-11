import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, isDiagonal } from '../src/stats/stats.js';

test('max/min/sum/average are global over Q and R combined', () => {
  const Q = [[1, 2], [3, 4]];
  const R = [[5, 6], [0, 7]];
  // combined values: 1,2,3,4,5,6,0,7 -> sum 28, count 8, avg 3.5, max 7, min 0
  const s = computeStats({ Q, R }, 1e-9);
  assert.equal(s.sum, 28);
  assert.equal(s.max, 7);
  assert.equal(s.min, 0);
  assert.equal(s.average, 3.5);
});

test('handles negative values in min', () => {
  const Q = [[-3, 2]];
  const R = [[1, 4]];
  const s = computeStats({ Q, R }, 1e-9);
  assert.equal(s.min, -3);
  assert.equal(s.max, 4);
});

test('isDiagonal is true when off-diagonal entries are within epsilon', () => {
  const m = [[2, 1e-12], [1e-12, 3]];
  assert.equal(isDiagonal(m, 1e-9), true);
});

test('isDiagonal is false when an off-diagonal entry exceeds epsilon', () => {
  const m = [[2, 0.5], [0, 3]];
  assert.equal(isDiagonal(m, 1e-9), false);
});

test('diagonal.any is true if either Q or R is diagonal', () => {
  const Q = [[1, 0], [0, 1]]; // diagonal
  const R = [[5, 6], [0, 7]]; // not diagonal (upper-triangular)
  const s = computeStats({ Q, R }, 1e-9);
  assert.equal(s.diagonal.Q, true);
  assert.equal(s.diagonal.R, false);
  assert.equal(s.diagonal.any, true);
});

test('diagonal check tolerates floating-point noise from QR', () => {
  // R that is diagonal except for tiny numerical residue.
  const Q = [[1, 2], [3, 4]];
  const R = [[9, 2e-11], [0, 5]];
  const s = computeStats({ Q, R }, 1e-9);
  assert.equal(s.diagonal.R, true);
});
