'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const mllp = require('../src/hl7/mllp.js');
const message = require('../src/hl7/message.js');
const lock = require('./lock.json');
const { startServer, http, sse, waitFor } = require('./helpers.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };

function matchLock(shifts, locked, label) {
  assert.equal(shifts.length, locked.shifts.length, label + ' length');
  locked.shifts.forEach((l, i) => {
    const s = shifts[i];
    const want = {
      p10: l.p10, p50: l.p50, p80: l.plan, p90: l.p90, roster: l.roster, staffed_beds: l.staffedBeds,
      nurses_needed: l.nurses, gap: l.gap, over_capacity: l.overCapacity, weekday_ar: l.weekday, date_dmy: l.dmy,
      start: l.start, end: l.end
    };
    for (const k of Object.keys(want)) assert.equal(s[k], want[k], label + ' shift ' + i + ' ' + k);
  });
}

test('10 end to end: reset, call, reconcile, partial call', async () => {
  const srv = await startServer();
  const port = srv.httpPort;
  const feedSse = sse(port);
  try {
    await feedSse.ready;
    assert.deepEqual((await http(port, 'POST', '/reset', {})).json, { ok: true });
    const initial = feedSse.versions[0];

    const call = await http(port, 'POST', '/prealert', CALL);
    assert.equal(call.status, 200);
    assert.equal(call.json.signal_id, 'S001');
    assert.equal(call.json.acks.length, 6);
    assert.ok(call.json.acks.every((a) => a.code === 'AA'));

    const st = (await http(port, 'GET', '/state')).json;
    const f = st.forecast;
    const tonight = f.shifts.find((s) => s.is_tonight);
    assert.equal(tonight.p80, 17);
    assert.equal(tonight.nurses_needed, 9);
    assert.equal(tonight.roster, 8);
    assert.equal(f.previous.shifts[f.shifts.indexOf(tonight)].nurses_needed, 8);
    matchLock(f.shifts, lock.scenarios.after_call, 'after_call');
    lock.scenarios.before.shifts.forEach((l, i) => {
      const p = f.previous.shifts[i];
      assert.deepEqual(
        { p10: p.p10, p50: p.p50, p80: p.p80, p90: p.p90, nurses_needed: p.nurses_needed, gap: p.gap },
        { p10: l.p10, p50: l.p50, p80: l.plan, p90: l.p90, nurses_needed: l.nurses, gap: l.gap }, 'previous ' + i
      );
    });
    assert.equal(tonight.action_line_ar, 'العناية المركزة، الخميس 26/11 من 23:00 حتى 07:00: الحاجة 9 ممرضين بمستوى P80، وعلى الجدول 8. ينقص ممرض واحد.');
    assert.equal(st.signals.length, 1);
    assert.deepEqual(st.signals[0].counts, { red: 2, yellow: 3, green: 1 });
    assert.equal(st.signals[0].total, 6);
    assert.equal(st.signals[0].acks_aa, 6);
    assert.equal(st.hl7_recent.length, 6);
    assert.ok(st.hl7_recent.every((r) => r.ack === 'AA' && r.counted === true && typeof r.raw === 'string'));
    assert.equal(st.unit.label_ar, 'العناية المركزة · 20 سريرًا · ممرض لكل سريرين');

    await waitFor(() => Math.max(...feedSse.versions) > initial);
    assert.ok(Math.max(...feedSse.versions) > initial, 'SSE sent a newer version');

    const rec = await http(port, 'POST', '/reconcile', { signal_id: 'S001', arrived: 4 });
    assert.equal(rec.status, 200);
    assert.equal(rec.json.ledger.a, 12);
    assert.equal(rec.json.ledger.b, 4);
    assert.equal(rec.json.ledger.mean_pct, 75);
    const st2 = (await http(port, 'GET', '/state')).json;
    assert.equal(st2.ledger.a, 12);
    matchLock(st2.forecast.shifts, lock.scenarios.after_reconcile_4_of_6, 'after_reconcile');

    const again = await http(port, 'POST', '/reconcile', { signal_id: 'S001', arrived: 4 });
    assert.equal(again.status, 409);
    assert.equal(again.json.reason_ar, 'سُجّل وصول هذه الإشارة من قبل.');
    assert.equal((await http(port, 'POST', '/reconcile', { signal_id: 'S404', arrived: 1 })).status, 404);

    // A call that never completes still shows after the 400 ms timer.
    const v0 = (await http(port, 'GET', '/state')).json.version;
    const at = new Date();
    const msgs = [];
    for (let i = 1; i <= 3; i++) {
      msgs.push(message.a14({ at, controlId: 'S777-' + i, signalId: 'S777', index: i, total: 6, triage: 'red', cause: 'RTA', etaMin: 15 }));
    }
    const replies = await mllp.request(msgs, { port: srv.mllpPort });
    assert.ok(replies.every((r) => /MSA\|AA\|/.test(r)));
    await new Promise((r) => setTimeout(r, 650));
    const st3 = (await http(port, 'GET', '/state')).json;
    const partial = st3.signals.find((s) => s.id === 'S777');
    assert.equal(partial.acks_aa, 3);
    assert.equal(partial.total, 6);
    assert.ok(st3.version > v0);
    assert.ok(st3.log_recent.some((r) => r.event === 'forecast' && r.reason === 'prealert_partial'));
  } finally { feedSse.close(); await srv.close(); }
});
