import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, standings, formatSec } from '../src/contest.js';

const t0 = new Date('2026-11-08T10:00:00Z');
const at = (sec) => new Date(t0.getTime() + sec * 1000);
const event = (over = {}) => ({ duration_min: 60, extra_min: 0, freeze_min: 15, started_at: t0, paused_at: null, paused_sec: 0, ended_at: null, confirmed_at: null, published_at: null, ...over });

test('clock: scheduled, live, frozen and ended', () => {
  assert.equal(clock(event({ started_at: null }), t0).state, 'SCHEDULED');
  const live = clock(event(), at(600));
  assert.equal(live.state, 'LIVE');
  assert.equal(live.elapsedSec, 600);
  assert.equal(live.remainingSec, 3000);
  assert.equal(live.frozen, false);
  assert.deepEqual(live.endsAt, at(3600));
  assert.equal(clock(event(), at(2700)).frozen, true, 'freeze starts 15 minutes before the end');
  const over = clock(event(), at(4000));
  assert.equal(over.state, 'ENDED');
  assert.equal(over.elapsedSec, 3600);
  assert.equal(over.frozen, true, 'still frozen until results are published');
});

test('clock: pauses stop time and are excluded afterwards', () => {
  const paused = clock(event({ paused_at: at(600) }), at(5000));
  assert.equal(paused.state, 'PAUSED');
  assert.equal(paused.elapsedSec, 600);
  assert.equal(paused.endsAt, null);
  const resumed = clock(event({ paused_sec: 300 }), at(900));
  assert.equal(resumed.elapsedSec, 600);
});

test('clock: extending moves the end and the freeze', () => {
  const c = clock(event({ extra_min: 10 }), at(3600));
  assert.equal(c.state, 'LIVE');
  assert.equal(c.totalSec, 4200);
  assert.equal(c.freezeStartSec, 3300);
});

test('clock: ending early, confirming, publishing', () => {
  assert.equal(clock(event({ ended_at: at(1200) }), at(1300)).elapsedSec, 1200);
  assert.equal(clock(event({ ended_at: at(1200), confirmed_at: at(1500) }), at(1600)).state, 'CONFIRMED');
  const pub = clock(event({ ended_at: at(1200), confirmed_at: at(1500), published_at: at(1600) }), at(1700));
  assert.equal(pub.state, 'PUBLISHED');
  assert.equal(pub.frozen, false);
});

const problems = [{ id: 'a', points: 100 }, { id: 'b', points: 200 }];
const people = ['p1', 'p2', 'p3', 'p4', 'p5'].map((id) => ({ id, status: 'APPROVED' }));
const sub = (user_id, problem_id, verdict, event_sec) => ({ user_id, problem_id, verdict, event_sec });

test('standings: points first, then time of last solve; wrong answers are free', () => {
  const rows = standings(problems, people, [
    sub('p1', 'a', 'WRONG_ANSWER', 100), sub('p1', 'a', 'ACCEPTED', 300),
    sub('p2', 'b', 'ACCEPTED', 900),
    sub('p3', 'a', 'ACCEPTED', 200), sub('p3', 'b', 'ACCEPTED', 1000),
    sub('p4', 'b', 'ACCEPTED', 800),
    sub('p5', 'a', 'COMPILATION_ERROR', 50),
  ]);
  assert.deepEqual(rows.map((r) => [r.id, r.rank, r.score]), [['p3', 1, 300], ['p4', 2, 200], ['p2', 3, 200], ['p1', 4, 100], ['p5', 5, 0]]);
  const p1a = rows.find((r) => r.id === 'p1').cells[0];
  assert.deepEqual(p1a, { problemId: 'a', solvedSec: 300, attempts: 2, pending: 0, frozen: 0 });
  assert.equal(rows.find((r) => r.id === 'p3').lastSolveSec, 1000);
});

test('standings: ties share a rank, repeat accepts count once, judge errors are not attempts', () => {
  const rows = standings(problems, people.slice(0, 3), [
    sub('p1', 'a', 'ACCEPTED', 300), sub('p1', 'a', 'ACCEPTED', 400),
    sub('p2', 'a', 'JUDGE_ERROR', 100), sub('p2', 'a', 'ACCEPTED', 300),
  ]);
  assert.deepEqual(rows.map((r) => [r.id, r.rank, r.score]), [['p1', 1, 100], ['p2', 1, 100], ['p3', 3, 0]]);
  assert.equal(rows[1].cells[0].attempts, 1);
});

test('standings: freeze hides late submissions, disqualified players drop to the bottom unranked', () => {
  const list = [{ id: 'p1', status: 'APPROVED' }, { id: 'p2', status: 'DISQUALIFIED' }, { id: 'p3', status: 'APPROVED' }];
  const subs = [sub('p1', 'a', 'ACCEPTED', 100), sub('p2', 'b', 'ACCEPTED', 50), sub('p3', 'b', 'ACCEPTED', 3000), sub('p3', 'a', 'PENDING', 3100)];
  const frozen = standings(problems, list, subs, { cutoffSec: 2700 });
  assert.deepEqual(frozen.map((r) => [r.id, r.rank, r.score]), [['p1', 1, 100], ['p3', 2, 0], ['p2', null, 200]]);
  assert.equal(frozen[1].cells[1].frozen, 1);
  assert.equal(frozen[1].cells[0].frozen, 1);
  const full = standings(problems, list, subs);
  assert.deepEqual(full.map((r) => [r.id, r.rank]), [['p3', 1], ['p1', 2], ['p2', null]]);
  assert.equal(full[0].cells[0].pending, 1);
});

test('formatSec', () => {
  assert.equal(formatSec(65), '1:05');
  assert.equal(formatSec(3909), '1:05:09');
});
