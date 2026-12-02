'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const { runScenarios, pick } = require('./scenarios.js');

const result = runScenarios(engine);
const lock = require('./lock.json');

test('lock: engine output equals tests/lock.json', () => {
  // Every field the lock holds must be equal, exactly. Fields added since (night build §4.2: p_short, the
  // histogram, …) are allowed, never a change to a locked one; and the lock itself never changes.
  assert.deepStrictEqual(pick(result, lock), lock,
    'engine output differs from tests/lock.json; if the change is on purpose, run: node tests/update-lock.js');
  for (const name of Object.keys(lock.scenarios)) {
    assert.equal(result.scenarios[name].shifts.length, lock.scenarios[name].shifts.length, name);
    for (const s of result.scenarios[name].shifts) for (const k of Object.keys(lock.scenarios[name].shifts[0])) assert.ok(k in s, name + ' lost ' + k);
  }
});

test('lock reference (brief section 6): P80s and tonight staffing', () => {
  const p80 = (n) => result.scenarios[n].shifts.map((s) => s.plan);
  assert.deepEqual(p80('before'), [15, 16, 16, 17, 17, 17, 17, 18, 18]);
  assert.deepEqual(p80('after_call'), [17, 17, 18, 18, 18, 18, 18, 18, 18]);
  const tonight = (n) => result.scenarios[n].shifts[1];
  assert.equal(tonight('before').nurses, 8);
  assert.equal(tonight('before').roster, 8);
  assert.equal(tonight('after_call').nurses, 9);
  assert.equal(tonight('after_call').roster, 8);
});
