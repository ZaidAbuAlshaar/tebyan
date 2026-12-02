'use strict';
// Shared scenarios for the lock and the reference checks. Not a test file.
const CLOCK = new Date('2026-11-26T09:30:00+03:00');
const SCRIPTED_CALL = { counts: { red: 2, yellow: 3, green: 1 }, total: 6, etaMin: 30, atMin: 0, arrived: null };

function runScenarios(engine) {
  function run(signals, ledger) {
    const r = engine.forecast({}, signals, ledger, CLOCK);
    return { ledger, signals, futures: r.futures, level: r.level, shifts: r.shifts };
  }
  const init = () => engine.ledgerInit({});
  return {
    clock: '2026-11-26T09:30:00+03:00',
    params: engine.PARAMS,
    scenarios: {
      before: run([], init()),
      after_call: run([SCRIPTED_CALL], init()),
      after_reconcile_4_of_6: run([Object.assign({}, SCRIPTED_CALL, { arrived: 4 })], engine.ledgerUpdate(init(), 4, 6))
    }
  };
}

/* The actual value cut down to the keys the expected value has, at every depth. New features add fields to the
   engine's output (night build §1.2: they never change existing numbers), so the lock compares every locked field
   exactly and ignores only fields the lock never had. */
function pick(actual, shape) {
  if (Array.isArray(shape)) return Array.isArray(actual) ? shape.map((s, i) => pick(actual[i], s)) : actual;
  if (shape && typeof shape === 'object') {
    if (!actual || typeof actual !== 'object') return actual;
    const out = {};
    for (const k of Object.keys(shape)) out[k] = pick(actual[k], shape[k]);
    return out;
  }
  return actual;
}

module.exports = { CLOCK, SCRIPTED_CALL, runScenarios, pick };
