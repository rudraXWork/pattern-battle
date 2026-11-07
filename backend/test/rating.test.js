import test from 'node:test';
import assert from 'node:assert/strict';
import { update, rateRoom, inflate, provisional, DEFAULT_RD } from '../src/rating.js';

const near = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, got ${actual}`);

test('matches the worked example in Glickman\'s Glicko-2 paper', () => {
  const next = update({ rating: 1500, rd: 200, volatility: 0.06 }, [
    { rating: 1400, rd: 30, score: 1 },
    { rating: 1550, rd: 100, score: 0 },
    { rating: 1700, rd: 300, score: 0 },
  ]);
  near(next.rating, 1464.06, 0.01, 'rating');
  near(next.rd, 151.52, 0.01, 'deviation');
  near(next.volatility, 0.05999, 0.00001, 'volatility');
});

test('a period without games only widens the deviation', () => {
  const next = update({ rating: 1600, rd: 50, volatility: 0.06 }, []);
  assert.equal(next.rating, 1600);
  // sqrt(50^2 + (0.06 * 173.7178)^2) = 51.07
  near(next.rd, 51.07, 0.01, 'deviation');
});

test('two new players: winner gains what the loser drops and both become more certain', () => {
  const fresh = { rating: 1500, rd: DEFAULT_RD, volatility: 0.06 };
  const out = rateRoom([{ id: 'a', ...fresh, place: 1 }, { id: 'b', ...fresh, place: 2 }]);
  const a = out.get('a'), b = out.get('b');
  assert.ok(a.rating > 1600 && b.rating < 1400, `${a.rating} / ${b.rating}`);
  near(a.rating - 1500, 1500 - b.rating, 0.001, 'symmetry');
  assert.ok(a.rd < DEFAULT_RD && b.rd < DEFAULT_RD);
});

test('ties are draws and leave equal players unchanged', () => {
  const p = { rating: 1500, rd: 80, volatility: 0.06 };
  const out = rateRoom([{ id: 'a', ...p, place: 1 }, { id: 'b', ...p, place: 1 }]);
  near(out.get('a').rating, 1500, 1e-9, 'a');
  near(out.get('b').rating, 1500, 1e-9, 'b');
});

test('upsets move ratings more than expected results', () => {
  const strong = { rating: 1900, rd: 60, volatility: 0.06 };
  const weak = { rating: 1300, rd: 60, volatility: 0.06 };
  const expectedWin = rateRoom([{ id: 's', ...strong, place: 1 }, { id: 'w', ...weak, place: 2 }]);
  const upset = rateRoom([{ id: 's', ...strong, place: 2 }, { id: 'w', ...weak, place: 1 }]);
  const gainExpected = expectedWin.get('s').rating - 1900;
  const lossUpset = 1900 - upset.get('s').rating;
  assert.ok(gainExpected > 0 && gainExpected < 5, `expected win gain ${gainExpected}`);
  assert.ok(lossUpset > 20, `upset loss ${lossUpset}`);
});

test('four-player rooms score each pair, so first beats three and last loses to three', () => {
  const p = { rating: 1500, rd: 100, volatility: 0.06 };
  const out = rateRoom(['a', 'b', 'c', 'd'].map((id, i) => ({ id, ...p, place: i + 1 })));
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => out.get(id).rating);
  assert.ok(a > b && b > 1500 && c < 1500 && d < c);
  near(a - 1500, 1500 - d, 0.001, 'symmetry');
});

test('inactivity widens the deviation up to the starting value', () => {
  const p = { rating: 1700, rd: 60, volatility: 0.06 };
  assert.deepEqual(inflate(p, 0), p);
  assert.ok(inflate(p, 4).rd > 60);
  assert.equal(inflate(p, 1e9).rd, DEFAULT_RD);
});

test('provisional until the deviation drops below 110', () => {
  assert.equal(provisional(350), true);
  assert.equal(provisional(110), false);
});
