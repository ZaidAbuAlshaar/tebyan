'use strict';
/* Night build, block B (TEBYAN_NIGHT_BUILD.md §4.2–§4.3): the forecast's odds, its futures and its explanation.
   §4.3's values are cross-checks of the port, not targets: the engine is never tuned to them. */
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const { startServer, http } = require('./helpers.js');
const { CLOCK, SCRIPTED_CALL } = require('./scenarios.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const before = engine.forecast({}, [], null, CLOCK, {});
const after = engine.forecast({}, [SCRIPTED_CALL], null, CLOCK, {});
const TONIGHT = 1;
const bins = (r) => { const h = r.shifts[TONIGHT].hist, out = []; for (let b = 7; b <= 25; b++) { const i = b - h.min; out.push(i >= 0 && i < h.counts.length ? h.counts[i] : 0); } return out; };

test('night B §4.3: tonight\'s odds of a shortfall, before and after the scripted call', () => {
  const t0 = before.shifts[TONIGHT], t1 = after.shifts[TONIGHT];
  assert.deepEqual([t0.roster, t0.staffedBeds], [8, 16]);
  assert.deepEqual([t0.pShort, t0.pShortPlus1, t0.shortCount], [12.1, 2.0, 241]);
  assert.deepEqual([t1.pShort, t1.pShortPlus1, t1.shortCount], [31.1, 9.1, 623]);
});

test('night B §4.3: p_short on all 9 shifts, and tonight\'s histogram bed by bed', () => {
  assert.deepEqual(before.shifts.map((s) => s.pShort), [4.3, 12.1, 4.7, 22.2, 25.8, 12.0, 28.9, 30.4, 14.3]);
  assert.deepEqual(after.shifts.map((s) => s.pShort), [26.6, 31.1, 11.7, 35.6, 36.6, 18.4, 38.3, 37.6, 19.9]);
  assert.deepEqual(bins(before), [2, 6, 16, 37, 110, 208, 337, 396, 386, 261, 141, 60, 28, 8, 2, 2, 0, 0, 0]);
  assert.deepEqual(bins(after), [2, 2, 2, 15, 50, 100, 179, 292, 389, 346, 262, 180, 114, 37, 18, 8, 3, 0, 1]);
  // every histogram holds all 2,000 futures, and p_short is the share above the staffed beds
  for (const r of [before, after]) for (const s of r.shifts) {
    assert.equal(s.hist.counts.reduce((a, b) => a + b, 0), 2000);
    const over = s.hist.counts.reduce((a, c, i) => a + (s.hist.min + i > s.staffedBeds ? c : 0), 0);
    assert.equal(over, s.shortCount);
  }
});

test('night B §4.2: 24 fixed futures as paths (indices 0, 83, … 1909), and the shares never change a locked number', () => {
  assert.equal(after.paths.length, 24);
  after.paths.forEach((p, k) => p.forEach((v, s) => assert.equal(v, after.totals[s][k * 83])));
  assert.equal(after.paths[23].length, 9);
  // the futures stay off the output (they are not in JSON)
  assert.ok(!('totals' in JSON.parse(JSON.stringify(after))));
  assert.equal(engine.shortShare(after.totals[TONIGHT], 16), 31.1);
  assert.equal(engine.shortShare(after.totals[TONIGHT], 18), 9.1);
});

test('night B §4.2: why it changed, alerts, a nurse, and what-if on the server', async () => {
  const srv = await startServer();
  const p = srv.httpPort;
  try {
    await http(p, 'POST', '/reset', {});
    let s = (await http(p, 'GET', '/state')).json;
    const t0 = s.forecast.shifts[TONIGHT];
    assert.deepEqual([t0.p_short, t0.p_short_plus1, t0.short_count], [12.1, 2.0, 241]);
    // fix plan §1.4: the alerts cover all 9 shifts in the 72 hours, so the morning already has three (25% and over)
    assert.deepEqual(s.alerts.map((a) => [a.shift_key, a.severity, a.status, a.p_now]).sort(),
      [['27/11 23:00', 'warning', 'new', 25.8], ['28/11 15:00', 'warning', 'new', 28.9], ['28/11 23:00', 'warning', 'new', 30.4]]);
    assert.equal(s.contrib.items.length, 0);
    assert.equal(s.settings.level_label, 'P80');
    // what-if: the fire call, tried before it happens, gives what the real call gives; nothing is kept
    const v0 = s.version;
    let w = (await http(p, 'POST', '/whatif', { add_call: 1 })).json;
    assert.equal(w.scenario[TONIGHT].p_short, 31.1);
    assert.equal(w.current[TONIGHT].p_short, 12.1);
    assert.equal(w.scenario[TONIGHT].d_p_short, 19);
    s = (await http(p, 'GET', '/state')).json;
    assert.equal(s.version, v0, 'what-if changes no state');
    assert.equal(s.signals.length, 0);
    // the real call
    assert.equal((await http(p, 'POST', '/prealert', CALL)).status, 200);
    s = (await http(p, 'GET', '/state')).json;
    const t1 = s.forecast.shifts[TONIGHT];
    assert.deepEqual([t1.p_short, t1.p_short_plus1], [31.1, 9.1]);
    assert.equal(s.forecast.previous.shifts[TONIGHT].p_short, 12.1);
    assert.equal(s.forecast.paths.length, 24);
    assert.equal(s.forecast.previous.paths.length, 24);
    // «نداء الحريق زاد احتمال النقص الليلة 19 نقطة»
    const c = s.contrib;
    assert.equal(c.base[TONIGHT].p_short, 12.1);
    assert.equal(c.items.length, 1);
    assert.equal(c.items[0].kind, 'call');
    assert.equal(c.items[0].d[TONIGHT].p_short, 19);
    assert.equal(c.interaction[TONIGHT].p_short, 0);
    assert.equal(c.total[TONIGHT].p_short, 31.1);
    // every shift adds up: base + items + interaction = total, in beds and in points
    c.total.forEach((tot, i) => {
      for (const k of ['p_short', 'p80', 'mean']) {
        const sum = c.base[i][k] + c.items.reduce((a, x) => a + x.d[i][k], 0) + c.interaction[i][k];
        assert.ok(Math.abs(sum - tot[k]) < 0.11, i + ' ' + k + ' ' + sum + ' vs ' + tot[k]);
      }
    });
    // alerts (fix plan §1.4): every shift in the 72 hours at 25% and over tells nursing management; the call opens
    // three (15:00 at 26.6, tonight at 31.1, Fri 15:00 at 35.6) and raises the three from the morning
    assert.deepEqual(s.alerts.map((a) => [a.shift_key, a.level, a.p_short, a.status]).sort(), [
      ['26/11 15:00', 'warn', 26.6, 'new'], ['26/11 23:00', 'warn', 31.1, 'new'], ['27/11 15:00', 'warn', 35.6, 'new'],
      ['27/11 23:00', 'warn', 36.6, 'rising'], ['28/11 15:00', 'warn', 38.3, 'rising'], ['28/11 23:00', 'warn', 37.6, 'rising']]);
    assert.ok(s.alerts.every((a) => a.to === 'nursing' && a.owner_role === 'nursing' && a.acked_at === null && a.acked === null));
    assert.ok(s.alerts.filter((a) => a.status === 'new').every((a) => a.cause === s.signals[0].id && a.p_at_trigger === a.p_now));
    assert.deepEqual(s.alerts.find((a) => a.shift_key === '27/11 23:00').history.map((h) => [h.p, h.status]), [[25.8, 'new'], [36.6, 'rising']]);
    const tonightAlert = s.alerts.find((a) => a.shift_key === '26/11 23:00');
    let r = await http(p, 'POST', '/alerts/ack', { alert_id: tonightAlert.id });
    assert.equal(r.status, 200);
    assert.ok(r.json.alert.acked_at);
    assert.equal((await http(p, 'POST', '/alerts/ack', { alert_id: tonightAlert.id })).status, 409);
    // what-if: a ninth nurse tonight → 9.1
    w = (await http(p, 'POST', '/whatif', { nurse: { shift_key: '26/11 23:00', delta: 1 } })).json;
    assert.equal(w.scenario[TONIGHT].p_short, 9.1);
    assert.equal(w.scenario[TONIGHT].roster, 9);
    w = (await http(p, 'POST', '/whatif', { census_delta: -2 })).json;
    assert.ok(w.scenario[TONIGHT].p_short < 31.1);
    assert.equal((await http(p, 'POST', '/whatif', { census_delta: 3 })).status, 400);
    assert.equal((await http(p, 'POST', '/whatif', { add_call: 7 })).status, 400);
    assert.equal((await http(p, 'POST', '/whatif', { colour: 'red' })).status, 400);
    // the real decision: request, approve (planned 9.1), assign and confirm one nurse tonight → 9.1, and the waterfall shows it
    r = await http(p, 'POST', '/requests', { shift_key: '26/11 23:00', extra: 1 });
    const rid = r.json.request.id;
    await http(p, 'POST', '/requests/decide', { request_id: rid, decision: 'approve' });
    s = (await http(p, 'GET', '/state')).json;
    assert.deepEqual([s.forecast.shifts[TONIGHT].p_short, s.forecast.shifts[TONIGHT].p_short_planned], [31.1, 9.1]);
    assert.equal(s.contrib.items.filter((x) => x.kind === 'nurse').length, 0, 'planned cover is not in the waterfall');
    await http(p, 'POST', '/requests/assign', { request_id: rid, nurse_id: 'N-014' });
    await http(p, 'POST', '/requests/confirm', { request_id: rid });
    s = (await http(p, 'GET', '/state')).json;
    assert.equal(s.forecast.shifts[TONIGHT].p_short, 9.1);
    // the confirmation brings tonight below 25%: its alert closes and keeps its times
    const closed = s.alerts.find((a) => a.id === tonightAlert.id);
    assert.deepEqual([closed.status, closed.p_at_trigger, closed.p_now], ['closed', 31.1, 9.1]);
    assert.ok(closed.closed_at);
    const nurse = s.contrib.items.find((x) => x.kind === 'nurse');
    assert.equal(nurse.group, 'decision');
    assert.equal(nurse.d[TONIGHT].p_short, -22);
    assert.equal(s.contrib.items.find((x) => x.kind === 'call').d[TONIGHT].p_short, 19, 'the call is still measured at the roster it met');
    // the log holds the what-ifs and the alerts, as counts
    const log = (await http(p, 'GET', '/log')).json;
    assert.ok(log.some((e) => e.event === 'whatif') && log.some((e) => e.event === 'alert') && log.some((e) => e.event === 'alert_ack'));
  } finally { await srv.close(); }
});

test('night B §4.2: planning level and units per session; defaults (and /reset) bring the lock back', async () => {
  const srv = await startServer();
  const p = srv.httpPort;
  try {
    await http(p, 'POST', '/reset', {});
    assert.equal((await http(p, 'POST', '/prealert', CALL)).status, 200);
    const p80 = async () => (await http(p, 'GET', '/state')).json.forecast.shifts.map((x) => x.p80).join(' ');
    const locked = await p80();
    assert.equal(locked, '17 17 18 18 18 18 18 18 18');
    let r = await http(p, 'POST', '/settings/planning', { level: 0.9 });
    assert.equal(r.status, 200);
    assert.equal(r.json.settings.level_label, 'P90');
    assert.notEqual(await p80(), locked);
    assert.equal((await http(p, 'POST', '/settings/planning', { level: 0.85 })).status, 400);
    assert.equal((await http(p, 'POST', '/settings/planning', { warn: 50, urgent: 40 })).status, 400);
    r = await http(p, 'POST', '/settings/planning', { restore: true });
    assert.equal(r.json.settings.is_default, true);
    assert.equal(await p80(), locked);
    r = await http(p, 'POST', '/settings/units', { rosterNight: 9 });
    assert.equal(r.status, 200);
    let s = (await http(p, 'GET', '/state')).json;
    assert.equal(s.forecast.shifts[TONIGHT].roster, 9);
    assert.equal(s.forecast.shifts[TONIGHT].p_short, 9.1);
    assert.equal((await http(p, 'POST', '/settings/units', { capacity: 5 })).status, 400, 'below the patients now');
    await http(p, 'POST', '/reset', {});
    assert.equal((await http(p, 'POST', '/prealert', CALL)).status, 200);
    s = (await http(p, 'GET', '/state')).json;
    assert.equal(s.settings.is_default, true);
    assert.equal(s.forecast.shifts.map((x) => x.p80).join(' '), locked);
    // the network carries the spread and the odds of no free bed
    for (const h of s.network.hospitals) for (const c of h.cells) {
      assert.ok(c.free_p10 >= c.free_p50 && c.free_p50 >= c.free_p80 && c.free_p80 === c.free, h.id + ' ' + c.key);
      assert.ok(c.p_no_free >= 0 && c.p_no_free <= 100);
    }
  } finally { await srv.close(); }
});
