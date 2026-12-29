import test from 'node:test';
import assert from 'node:assert/strict';
import { pointsFor } from '../src/points.js';

test('harder questions are worth more', () => {
  assert.deepEqual(['EASY', 'MEDIUM', 'HARD'].map((d) => pointsFor(d)), [10, 25, 50]);
  assert.equal(pointsFor('UNKNOWN'), 0);
});

test('the first hint is free, later ones cost 20% each, and a solve always earns something', () => {
  assert.deepEqual([0, 1, 2, 3].map((h) => pointsFor('HARD', h)), [50, 50, 40, 30]);
  assert.deepEqual([1, 2, 3].map((h) => pointsFor('MEDIUM', h)), [25, 20, 15]);
  assert.equal(pointsFor('EASY', 50), 2);
});
