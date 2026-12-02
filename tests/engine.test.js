'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const { CLOCK, SCRIPTED_CALL } = require('./scenarios.js');

function run(params, signals) {
  const r = engine.forecast(params || {}, signals || [], engine.ledgerInit({}), CLOCK);
  delete r.ms;
  return r;
}
const FIELDS = ['p10', 'p50', 'plan', 'p90', 'mean'];

test('2 determinism: same inputs give identical output, with and without the call', () => {
  assert.deepStrictEqual(run({}, []), run({}, []));
  assert.deepStrictEqual(run({}, [SCRIPTED_CALL]), run({}, [SCRIPTED_CALL]));
});

test('2 determinism: a different seed gives different output', () => {
  assert.notDeepStrictEqual(run({ seed: 1 }, []), run({}, []));
});

test('3 signals only add: the call never lowers a shift and raises at least one plan', () => {
  const before = run({}, []);
  const after = run({}, [SCRIPTED_CALL]);
  let raised = false;
  after.shifts.forEach((s, i) => {
    FIELDS.forEach((f) => assert.ok(s[f] >= before.shifts[i][f], f + ' shift ' + i));
    if (s.plan > before.shifts[i].plan) raised = true;
  });
  assert.ok(raised, 'no plan was raised');
});

test('3 signals only add: a second signal never lowers anything', () => {
  const second = { counts: { red: 0, yellow: 0, green: 1 }, total: 1, etaMin: 60, atMin: 0, arrived: null };
  const one = run({}, [SCRIPTED_CALL]);
  const two = run({}, [SCRIPTED_CALL, second]);
  two.shifts.forEach((s, i) => FIELDS.forEach((f) => assert.ok(s[f] >= one.shifts[i][f], f + ' shift ' + i)));
});

test('3 signals only add: a signal with all counts 0 changes nothing', () => {
  const zero = { counts: { red: 0, yellow: 0, green: 0 }, total: 0, etaMin: 30, atMin: 0, arrived: null };
  assert.deepStrictEqual(run({}, [zero]), run({}, []));
});

const CASES = {
  before: () => run({}, []),
  after_call: () => run({}, [SCRIPTED_CALL]),
  high_census: () => run({ census: 30 }, [])
};

test('4 staffing: nurses, gap, roster, staffed beds and over capacity follow the rules', () => {
  for (const [name, fn] of Object.entries(CASES)) {
    const r = fn();
    const p = r.params;
    r.shifts.forEach((s, i) => {
      const w = name + ' shift ' + i;
      assert.equal(s.nurses, Math.ceil(Math.min(s.plan, p.capacity) / p.ratio), w + ' nurses');
      assert.equal(s.gap, s.nurses - s.roster, w + ' gap');
      assert.equal(s.roster, s.hour === 7 ? 9 : 8, w + ' roster');
      assert.equal(s.staffedBeds, Math.min(p.capacity, s.roster * p.ratio), w + ' staffedBeds');
      assert.equal(s.overCapacity, s.plan > p.capacity ? Math.round((s.plan - p.capacity) * 10) / 10 : 0, w + ' overCapacity');
    });
  }
  const hi = CASES.high_census();
  assert.ok(hi.shifts.some((s) => s.plan > hi.params.capacity && s.nurses === 10 && s.overCapacity > 0));
});

test('5 quantiles ordered: p10 <= p50 <= plan <= p90', () => {
  for (const [name, fn] of Object.entries(CASES)) {
    fn().shifts.forEach((s, i) => {
      assert.ok(s.p10 <= s.p50 && s.p50 <= s.plan && s.plan <= s.p90, name + ' shift ' + i);
    });
  }
});

test('6 queue math: baseline mean census is within 0.4 of the analytic value', (t) => {
  const r = run({}, []);
  const p = r.params;
  const ss = p.admitsPerDay * p.meanLosDays;
  const expectedAt = (s) => ss + (p.census - ss) * Math.exp(-(s.offMin / 60) / (p.meanLosDays * 24));
  r.shifts.forEach((s, i) => {
    assert.ok(Math.abs(s.mean - expectedAt(s)) <= 0.4, 'shift ' + i + ' mean ' + s.mean + ' expected ' + expectedAt(s));
  });
  const last = r.shifts[r.shifts.length - 1];
  t.diagnostic('last shift mean ' + last.mean + ', expected ' + expectedAt(last));
});

test('4 staffing: approved extras raise the roster of that shift only', () => {
  const run2 = (extras) => {
    const r = engine.forecast({}, [SCRIPTED_CALL], engine.ledgerInit({}), CLOCK, extras);
    delete r.ms;
    return r;
  };
  const base = run2();
  const withExtra = run2({ '26/11 23:00': 1 });
  const t = withExtra.shifts[1];
  assert.equal(t.dmy + ' ' + t.start, '26/11 23:00');
  assert.equal(t.roster, 9);
  assert.equal(t.staffedBeds, 18);
  assert.equal(t.nurses, 9);
  assert.equal(t.gap, 0);
  withExtra.shifts.forEach((s, i) => {
    ['p10', 'p50', 'plan', 'p90'].forEach((f) => assert.equal(s[f], base.shifts[i][f], f + ' shift ' + i));
    if (i !== 1) assert.deepStrictEqual(s, base.shifts[i], 'shift ' + i);
  });
  [{ '26/11 23:00': -3 }, { x: 5 }, { '26/11 23:00': 1.5 }].forEach((bad) => {
    assert.deepStrictEqual(run2(bad), base);
  });
});
