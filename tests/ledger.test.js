'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const { CLOCK, SCRIPTED_CALL } = require('./scenarios.js');

const FIELDS = ['p10', 'p50', 'plan', 'p90', 'mean'];
const init = () => engine.ledgerInit({});

function shiftsOf(signals, ledger) {
  return engine.forecast({}, signals, ledger, CLOCK).shifts;
}
function assertNeverRises(steps, label) {
  for (let i = 1; i < steps.length; i++) {
    steps[i].forEach((s, j) => FIELDS.forEach((f) => {
      assert.ok(s[f] <= steps[i - 1][j][f], label + ' step ' + i + ' shift ' + j + ' ' + f);
    }));
  }
}

test('7 ledger: Beta(8,2) plus 4 of 6 arrived gives Beta(12,4), mean 0.75', () => {
  const l = engine.ledgerUpdate(init(), 4, 6);
  assert.equal(l.a, 12);
  assert.equal(l.b, 4);
  assert.equal(l.calls, 1);
  assert.equal(l.reported, 6);
  assert.equal(l.arrived, 4);
  assert.equal(engine.ledgerMean(l), 0.75);
});

test('7 ledger: a lower arrival estimate never raises the forecast (reconcile sweep)', () => {
  const steps = [];
  for (let k = 6; k >= 0; k--) {
    steps.push(shiftsOf([Object.assign({}, SCRIPTED_CALL, { arrived: k })], engine.ledgerUpdate(init(), k, 6)));
  }
  assertNeverRises(steps, 'reconcile');
});

test('7 ledger: a lower arrival estimate never raises the forecast (prior sweep)', () => {
  const steps = [2, 3, 4, 6, 8, 12, 20].map((b) => shiftsOf([SCRIPTED_CALL], { a: 8, b }));
  assertNeverRises(steps, 'prior');
});

test('7 ledger: a call where 0 arrived adds nothing', () => {
  const none = shiftsOf([], init());
  const zero = shiftsOf([Object.assign({}, SCRIPTED_CALL, { arrived: 0 })], engine.ledgerUpdate(init(), 0, 6));
  assert.deepStrictEqual(zero, none);
});
