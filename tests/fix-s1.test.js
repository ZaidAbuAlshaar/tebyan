'use strict';
/* Stream S1 (server data), fix plan Wed 2/12 and docs/FIX-CONTRACT.md §3: bed_odds, the nurse steps with planned and
   confirmed cover, alerts after every input, transfer stages, the OR count and its correction, the EMS cancel and
   update over HL7, and the times. Cross-check numbers are printed, never asserted, and nothing is tuned. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const engine = require('../src/engine/engine.js');
const msg = require('../src/hl7/message.js');
const mllp = require('../src/hl7/mllp.js');
const { createReceiver } = require('../src/hl7/receiver.js');
const { CLOCK, SCRIPTED_CALL } = require('./scenarios.js');
const { startServer, http, waitFor, tmpDir } = require('./helpers.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const KEY = '26/11 23:00';
const TONIGHT = 1;
const FEED = 'خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.';
// tests/lock.json, byte for byte (the lock never changes; tests/update-lock.js is never run)
const LOCK_SHA256 = 'acc2e14212bd22b00b31f8deca3a75667adf0b7ba4e37f1243db7b08ce843a7f';
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+03:00$/;

async function withServer(fn) {
  const srv = await startServer();
  try { return await fn(srv.httpPort, srv); } finally { await srv.close(); }
}
const stateOf = async (p) => (await http(p, 'GET', '/state')).json;
async function fireCall(p) {
  assert.equal((await http(p, 'POST', '/prealert', CALL)).status, 200);
  return waitFor(async () => { const s = await stateOf(p); const g = s.signals[s.signals.length - 1]; return g && g.acks_aa === g.total && s.forecast ? s : null; });
}

test('S1 bed_odds: at least k beds on the same futures; the edges are p_short and p_short_plus1; the lock is unchanged', (t) => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'lock.json'))).digest('hex'), LOCK_SHA256);
  for (const sigs of [[], [SCRIPTED_CALL]]) {
    const r = engine.forecast({}, sigs, null, CLOCK, {});
    r.shifts.forEach((s, i) => {
      assert.equal(s.bedOdds.length, 21);
      assert.equal(s.bedOdds[0], null);
      assert.equal(s.bedOdds[s.staffedBeds + 1], s.pShort, 'p_short, shift ' + i);
      // ratio 2: one more nurse covers two more beds (inside 1..20; the day shifts' 18 + 3 is past the unit)
      if (s.staffedBeds + 3 <= 20) assert.equal(s.bedOdds[s.staffedBeds + 3], s.pShortPlus1, 'p_short_plus1, shift ' + i);
      for (let k = 1; k <= 20; k++) {
        if (k > 1) assert.ok(s.bedOdds[k] <= s.bedOdds[k - 1], 'never rises with k');
        const c = s.hist.counts.reduce((a, n, j) => a + (s.hist.min + j >= k ? n : 0), 0);
        assert.equal(s.bedOdds[k], engine.share(c, 2000), 'the histogram counted the other way, k ' + k);
      }
    });
  }
  // addendum 1 cross-check, printed only (never tuned)
  const tn = engine.forecast({}, [SCRIPTED_CALL], null, CLOCK, {}).shifts[TONIGHT];
  const ref = { 15: 67.9, 16: 48.5, 17: 31.1, 18: 18.1, 19: 9.1, 20: 3.4 };
  const line = 'S1 bed_odds tonight after the fire call, engine vs addendum: ' + Object.keys(ref).map((k) => k + ': ' + tn.bedOdds[k] + ' vs ' + ref[k]).join(' · ');
  t.diagnostic(line);
  console.log(line);
});

test('S1 /state: bed_odds per shift, the three times, unit.now, hospital, planning_preview', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    let s = await stateOf(p);
    assert.deepEqual(s.hospital, { id: 'A', name_ar: 'مستشفى أ', name_en: 'Hospital A' });
    assert.deepEqual(s.unit.now, { label_ar: 'الخميس 26/11 · من 07:00 حتى 15:00', label_en: 'Thursday 26/11 · 07:00 to 15:00', date_dmy: '26/11', start: '07:00', end: '15:00', roster: 9, staffed_beds: 18, census: 14, free_staffed: 4, occupancy_pct: 70 });
    const tm = s.times;
    assert.deepEqual(Object.keys(tm).sort(), ['data_at', 'engine_run_at', 'scenario', 'scenario_label_ar', 'scenario_label_en', 'tonight_label_ar', 'tonight_label_en']);
    assert.equal(tm.scenario, '2026-11-26T09:30:00+03:00');
    assert.equal(tm.scenario_label_ar, 'وقت السيناريو: الخميس 26/11 · 09:30');
    assert.equal(tm.scenario_label_en, 'Scenario time: Thu 26/11 · 09:30');
    assert.equal(tm.tonight_label_ar, 'الليلة · الخميس 26/11');
    assert.equal(tm.tonight_label_en, 'Tonight · Thu 26/11');
    assert.match(tm.engine_run_at, ISO);
    assert.equal(tm.engine_run_at, s.forecast.computed_at);
    assert.equal(tm.data_at, null, 'no data received yet');
    s = await fireCall(p);
    assert.match(s.times.data_at, ISO);
    const e = engine.forecast({}, [SCRIPTED_CALL], engine.ledgerInit({}), CLOCK, {});
    s.forecast.shifts.forEach((x, i) => {
      assert.deepEqual(x.bed_odds, e.shifts[i].bedOdds);
      assert.equal(x.bed_odds[x.staffed_beds + 1], x.p_short);
      if (x.staffed_beds + 3 <= 20) assert.equal(x.bed_odds[x.staffed_beds + 3], x.p_short_plus1);
    });
    assert.deepEqual(s.forecast.shifts[TONIGHT].bed_odds.slice(15), [67.9, 48.5, 31.1, 18.1, 9.1, 3.4]);
    // planning preview: P75/P80/P90 on the same futures; P80 is the forecast's own, and each level is the engine's
    assert.deepEqual(s.planning_preview.map((x) => [x.level, x.label]), [[0.75, 'P75'], [0.8, 'P80'], [0.9, 'P90']]);
    const cur = s.forecast.shifts.map((x) => x.nurses_needed);
    s.planning_preview.forEach((row) => {
      const at = engine.forecast({ level: row.level }, [SCRIPTED_CALL], engine.ledgerInit({}), CLOCK, {}).shifts.map((x) => x.nurses);
      assert.deepEqual(row.nurses, at, row.label);
      assert.equal(row.changed, at.filter((n, i) => n !== cur[i]).length, row.label);
    });
    assert.equal(s.planning_preview[1].changed, 0);
  });
});

test('S1 nurse steps: approve plans, assign from the pool, confirm raises the roster; second approval and double assignment get 409', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    let s = await fireCall(p);
    const tn = (x) => x.forecast.shifts.find((y) => y.shift_key === KEY);
    // the pool: 8-10 fictional nurses, ids and qualifications only
    assert.ok(s.nurse_pool.length >= 8 && s.nurse_pool.length <= 10);
    for (const n of s.nurse_pool) {
      assert.match(n.id, /^N-\d{3}$/);
      assert.deepEqual(Object.keys(n).sort(), ['assigned', 'eligible', 'id', 'pool_ar', 'pool_en', 'qual', 'qual_ar', 'qual_en']);
      assert.ok(['icu', 'general'].includes(n.qual));
      assert.equal(n.eligible, n.qual === 'icu');
      assert.deepEqual(n.assigned, []);
    }
    assert.ok(s.nurse_pool.filter((n) => n.eligible).length > s.nurse_pool.length / 2 && s.nurse_pool.filter((n) => !n.eligible).length >= 2);

    let r = await http(p, 'POST', '/requests', { shift_key: KEY, extra: 1 });
    assert.equal(r.status, 201);
    const q = r.json.request;
    assert.deepEqual([q.status, q.unit_ar, q.unit_en, q.requester_role, q.owner_role, q.nurse, q.extra], ['pending', 'العناية المركزة', 'ICU', 'icu', 'nursing', null, 1]);
    assert.match(q.reason_ar, /31\.1%/);
    assert.match(q.created_at, ISO);
    assert.deepEqual(q.history.map((h) => [h.status, h.role]), [['pending', 'icu']]);
    assert.ok(q.history[0].note_ar && q.history[0].note_en);

    r = await http(p, 'POST', '/requests/confirm', { request_id: q.id });
    assert.equal(r.status, 409, 'nothing to confirm before an approval');
    r = await http(p, 'POST', '/requests/decide', { request_id: q.id, decision: 'approve' });
    assert.equal(r.status, 200);
    r = await http(p, 'POST', '/requests/decide', { request_id: q.id, decision: 'approve' });
    assert.equal(r.status, 409, 'a second approval');
    assert.equal(r.json.reason_ar, 'اتُّخذ القرار في هذا الطلب من قبل.');
    s = await stateOf(p);
    // approve raises planned cover only, and the planned odds sit at the planned edge of bed_odds
    let t = tn(s);
    assert.deepEqual([t.roster, t.staffed_beds, t.p_short, t.confirmed_extra, t.planned_extra, t.roster_planned, t.staffed_beds_planned, t.p_short_planned], [8, 16, 31.1, 0, 1, 9, 18, 9.1]);
    assert.equal(t.bed_odds[t.staffed_beds_planned + 1], t.p_short_planned);
    s.forecast.shifts.filter((x) => x.shift_key !== KEY).forEach((x) => assert.deepEqual([x.planned_extra, x.roster_planned, x.p_short_planned], [0, x.roster, x.p_short]));

    // the assignment: eligible nurses only, one shift at a time
    assert.equal((await http(p, 'POST', '/requests/confirm', { request_id: q.id })).status, 409, 'confirm needs an assigned nurse');
    r = await http(p, 'POST', '/requests/assign', { request_id: q.id, nurse_id: 'N-047' });
    assert.equal(r.status, 400, 'a general nurse is not eligible');
    assert.equal(r.json.reason_ar, 'هذا الممرض غير مؤهل للعناية الحثيثة.');
    assert.equal((await http(p, 'POST', '/requests/assign', { request_id: q.id, nurse_id: 'N-999' })).status, 404);
    assert.equal((await http(p, 'POST', '/requests/assign', { request_id: 'R999', nurse_id: 'N-014' })).status, 404);
    assert.equal((await http(p, 'POST', '/requests/assign', { request_id: q.id, nurse_id: 'N-014', note: 'Ahmad' })).status, 400);
    r = await http(p, 'POST', '/requests/assign', { request_id: q.id, nurse_id: 'N-014' });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.json.request.status, 'assigned');
    assert.deepEqual(r.json.request.nurse, { id: 'N-014', qual: 'icu', qual_ar: 'تمريض عناية حثيثة', qual_en: 'ICU nursing', pool_ar: 'مجمع التمريض', pool_en: 'Nursing pool' });
    assert.equal(tn(await stateOf(p)).roster, 8, 'assigned is still planned');

    // a second request on the same shift cannot take the same nurse
    r = await http(p, 'POST', '/requests', { shift_key: KEY, extra: 1 });
    const q2 = r.json.request;
    await http(p, 'POST', '/requests/decide', { request_id: q2.id, decision: 'approve' });
    r = await http(p, 'POST', '/requests/assign', { request_id: q2.id, nurse_id: 'N-014' });
    assert.equal(r.status, 409, 'one nurse, two requests on the same shift');
    assert.equal(r.json.reason_ar, 'هذا الممرض مكلّف بمناوبة في الوقت نفسه.');
    assert.equal((await http(p, 'POST', '/requests/assign', { request_id: q2.id, nurse_id: 'N-021' })).status, 200);
    s = await stateOf(p);
    assert.deepEqual([tn(s).planned_extra, tn(s).roster_planned], [2, 10]);
    assert.deepEqual(s.nurse_pool.filter((n) => n.assigned.length).map((n) => [n.id, n.assigned]), [['N-014', [KEY]], ['N-021', [KEY]]]);
    // cancel before confirmation frees the nurse and the planned cover
    r = await http(p, 'POST', '/requests/cancel', { request_id: q2.id });
    assert.equal(r.status, 200);
    assert.equal(r.json.request.status, 'cancelled');
    s = await stateOf(p);
    assert.deepEqual([tn(s).planned_extra, tn(s).p_short_planned], [1, 9.1]);
    assert.deepEqual(s.nurse_pool.find((n) => n.id === 'N-021').assigned, []);
    assert.equal((await http(p, 'POST', '/requests/cancel', { request_id: q2.id })).status, 409);

    // confirm: the roster rises and the forecast is recomputed; then the shift starts
    assert.equal((await http(p, 'POST', '/requests/start', { request_id: q.id })).status, 409, 'start needs a confirmation');
    const v0 = s.version;
    r = await http(p, 'POST', '/requests/confirm', { request_id: q.id });
    assert.equal(r.status, 200);
    s = await stateOf(p);
    assert.ok(s.version > v0);
    t = tn(s);
    assert.deepEqual([t.roster, t.roster_extra, t.confirmed_extra, t.planned_extra, t.roster_planned, t.p_short, t.p_short_planned, t.gap], [9, 1, 1, 0, 9, 9.1, 9.1, 0]);
    assert.equal(s.forecast.previous.shifts[TONIGHT].p_short, 31.1);
    assert.equal(s.forecast.change.kind, 'nurse');
    assert.equal((await http(p, 'POST', '/requests/cancel', { request_id: q.id })).status, 409, 'no cancel after confirmation');
    r = await http(p, 'POST', '/requests/start', { request_id: q.id });
    assert.equal(r.status, 200);
    assert.equal(r.json.request.status, 'on_shift');
    s = await stateOf(p);
    const h = s.requests.find((x) => x.id === q.id).history;
    assert.deepEqual(h.map((x) => [x.status, x.role]), [['pending', 'icu'], ['approved', 'nursing'], ['assigned', 'nursing'], ['confirmed', 'nursing'], ['on_shift', 'icu']]);
    assert.ok(h.every((x) => ISO.test(x.at) && x.note_ar && x.note_en));
    assert.match(h[2].note_ar, /N-014/);
    assert.deepEqual(s.nurse_pool.find((n) => n.id === 'N-014').assigned, [KEY], 'still on that shift');
    const log = (await http(p, 'GET', '/log')).json;
    for (const ev of ['request', 'decision', 'request_assign', 'request_cancel', 'request_confirm', 'request_start']) assert.ok(log.some((x) => x.event === ev), ev);

    // the feed cut stops every step
    await http(p, 'POST', '/feed/disconnect', {});
    for (const [route, body] of [['/requests/assign', { request_id: q2.id, nurse_id: 'N-021' }], ['/requests/confirm', { request_id: q.id }], ['/requests/start', { request_id: q.id }], ['/requests/cancel', { request_id: q.id }]]) {
      r = await http(p, 'POST', route, body);
      assert.equal(r.status, 503, route);
      assert.equal(r.json.reason_ar, FEED, route);
    }
  });
});

test('S1 alerts: every input re-evaluates the 9 shifts; new, rising, falling, ongoing, closed; policy, history, ack', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    let s = await stateOf(p);
    assert.deepEqual(Object.keys(s.alert_policy).sort(), ['scope_h', 'text_ar', 'text_en', 'urgent', 'warn']);
    assert.deepEqual([s.alert_policy.warn, s.alert_policy.urgent, s.alert_policy.scope_h], [25, 40, 72]);
    // the invariants after any input: one open alert per shift at or over the threshold, with the odds now
    const check = (x, label) => {
      const pol = x.alert_policy;
      for (const sh of x.forecast.shifts) {
        const open = x.alerts.filter((a) => a.shift_key === sh.shift_key && a.status !== 'closed');
        if (sh.p_short >= pol.warn) {
          assert.equal(open.length, 1, label + ' ' + sh.shift_key);
          assert.equal(open[0].p_now, sh.p_short, label + ' ' + sh.shift_key);
          assert.equal(open[0].severity, sh.p_short >= pol.urgent ? 'critical' : 'warning', label + ' ' + sh.shift_key);
          assert.equal(open[0].p_planned, sh.p_short_planned);
        } else assert.equal(open.length, 0, label + ' ' + sh.shift_key);
      }
      for (const a of x.alerts) {
        assert.ok(['new', 'ongoing', 'rising', 'falling', 'closed'].includes(a.status));
        assert.ok(a.history.length >= 1 && a.history.length <= 8);
        assert.equal(a.owner_role, 'nursing');
        assert.ok(a.cause_ar && a.cause_en && a.weekday_ar && a.weekday_en && a.date_dmy && a.start);
        assert.match(a.triggered_at, ISO);
        if (a.status === 'closed') assert.match(a.closed_at, ISO); else assert.equal(a.closed_at, null);
        if (a.status === 'rising') assert.ok(a.p_now > a.p_prev);
        if (a.status === 'falling') assert.ok(a.p_now < a.p_prev);
      }
    };
    check(s, 'morning');
    assert.ok(s.alerts.every((a) => a.status === 'new' && a.p_prev === null && a.cause_ar === 'توقع بداية العرض'));
    s = await fireCall(p);
    check(s, 'call');
    const rising = s.alerts.filter((a) => a.status === 'rising');
    assert.equal(rising.length, 3);
    assert.ok(rising.every((a) => a.p_at_trigger < a.p_now && a.cause_ar === 'توقع بداية العرض'));
    assert.ok(s.alerts.filter((a) => a.status === 'new').every((a) => /^نداء حريق S\d{3}/.test(a.cause_ar)));
    // ack, once
    const fri = s.alerts.find((a) => a.shift_key === '28/11 15:00');
    let r = await http(p, 'POST', '/alerts/ack', { alert_id: fri.id });
    assert.equal(r.status, 200);
    assert.equal(r.json.alert.acked.role, 'nursing');
    assert.equal((await http(p, 'POST', '/alerts/ack', { alert_id: fri.id })).status, 409);
    // settings: a lower critical threshold turns three warnings critical (asks for a new acknowledgement); unchanged odds = ongoing
    assert.equal((await http(p, 'POST', '/settings/planning', { urgent: 36 })).status, 200);
    s = await stateOf(p);
    check(s, 'urgent 36');
    assert.deepEqual(s.alerts.filter((a) => a.severity === 'critical').map((a) => a.shift_key).sort(), ['27/11 23:00', '28/11 15:00', '28/11 23:00']);
    assert.equal(s.alerts.find((a) => a.id === fri.id).acked, null);
    assert.ok(s.alerts.filter((a) => a.status !== 'closed').every((a) => a.status === 'ongoing'));
    // a higher warning threshold closes the shifts under it; back to the defaults, a shift over 25% opens a new alert
    assert.equal((await http(p, 'POST', '/settings/planning', { restore: true })).status, 200);
    assert.equal((await http(p, 'POST', '/settings/planning', { warn: 30 })).status, 200);
    s = await stateOf(p);
    check(s, 'warn 30');
    const closed = s.alerts.find((a) => a.shift_key === '26/11 15:00');
    assert.deepEqual([closed.status, closed.p_now], ['closed', 26.6]);
    assert.equal((await http(p, 'POST', '/settings/planning', { restore: true })).status, 200);
    s = await stateOf(p);
    check(s, 'restore');
    const again = s.alerts.filter((a) => a.shift_key === '26/11 15:00');
    assert.deepEqual(again.map((a) => a.status).sort(), ['closed', 'new']);
    assert.notEqual(again[0].id, again[1].id);
    // a census update (two discharges) lowers every shift: open alerts fall or close
    assert.equal((await http(p, 'POST', '/census', { admit: 0, discharge: 2 })).status, 200);
    s = await waitFor(async () => { const x = await stateOf(p); return x.census.now === 12 && x.forecast ? x : null; });
    check(s, 'census');
    const open = s.alerts.filter((a) => a.status !== 'closed');
    assert.ok(open.every((a) => a.status === 'falling' || a.status === 'ongoing'));
    assert.ok(open.some((a) => a.status === 'falling'));
    assert.ok(open.filter((a) => a.status === 'falling').every((a) => a.history[a.history.length - 1].p === a.p_now));
  });
});

test('S1 transfers: approval waits for the receiver; the census moves at «غادر» only; a cancel before it frees the suggestion', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    let s = await fireCall(p);
    const sug = s.network.suggestion;
    assert.ok(sug && sug.proposed_at);
    // the network card approves → awaiting_receiver
    let r = await http(p, 'POST', '/decisions', { card: 'network', option: 'move', decision: 'approve' }, { as: 'beds' });
    assert.equal(r.status, 200, r.text);
    const tr = r.json.effect.transfer;
    assert.deepEqual([tr.id, tr.stage, tr.status, tr.planned], [sug.id, 'awaiting_receiver', 'approved', true]);
    assert.deepEqual(tr.history.map((h) => h.stage), ['proposed', 'awaiting_receiver']);
    assert.deepEqual([tr.stage_ar, tr.stage_en], ['بانتظار قبول المستشفى المستقبل', 'Awaiting the receiving hospital']);
    s = await stateOf(p);
    assert.deepEqual([s.census.now, s.census.transferred_out, s.census.planned_out], [14, 0, 1]);
    assert.equal(s.network.suggestion, null, 'no second suggestion while one is under way');
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id, to: 'complete' })).status, 409);
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id, to: 'teleport' })).status, 400);
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: 'T999', to: 'accepted' })).status, 404);
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id })).status, 400);
    for (const to of ['accepted', 'awaiting_transport']) assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id, to })).status, 200);
    s = await stateOf(p);
    assert.deepEqual([s.census.now, s.census.planned_out, s.transfers[0].stage, s.transfers[0].next.join(',')], [14, 1, 'awaiting_transport', 'departed,cancelled']);
    // cancelled before leaving: nothing moved, the suggestion comes back with a new id
    r = await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id, to: 'cancelled' });
    assert.equal(r.status, 200);
    assert.deepEqual([r.json.transfer.stage, r.json.transfer.status, r.json.transfer.next.length], ['cancelled', 'cancelled', 0]);
    s = await stateOf(p);
    assert.deepEqual([s.census.now, s.census.transferred_out, s.census.planned_out], [14, 0, 0]);
    assert.ok(s.network.suggestion);
    assert.notEqual(s.network.suggestion.id, tr.id);
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: tr.id, to: 'accepted' })).status, 409, 'a cancelled transfer stays cancelled');
    // the next one goes all the way; after «غادر» it cannot be cancelled
    const id2 = s.network.suggestion.id;
    assert.equal((await http(p, 'POST', '/transfers/decide', { transfer_id: id2, decision: 'approve' })).status, 200);
    for (const to of ['accepted', 'awaiting_transport', 'departed']) assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: id2, to })).status, 200, to);
    s = await stateOf(p);
    assert.deepEqual([s.census.now, s.census.transferred_out, s.census.planned_out], [13, 1, 0]);
    assert.equal(s.forecast.change.kind, 'transfer');
    assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: id2, to: 'cancelled' })).status, 409);
    for (const to of ['arrived', 'complete']) assert.equal((await http(p, 'POST', '/transfers/advance', { transfer_id: id2, to })).status, 200, to);
    s = await stateOf(p);
    const done = s.transfers.find((x) => x.id === id2);
    assert.deepEqual(done.history.map((h) => h.stage), ['proposed', 'awaiting_receiver', 'accepted', 'awaiting_transport', 'departed', 'arrived', 'complete']);
    assert.ok(done.history.slice(1).every((h) => h.role === 'beds' && ISO.test(h.at)));
    assert.equal(s.census.now, 13, 'arrival and completion move nothing more');
    const log = (await http(p, 'GET', '/log')).json;
    assert.ok(log.filter((x) => x.event === 'transfer_stage').length >= 8);
    await http(p, 'POST', '/feed/disconnect', {});
    r = await http(p, 'POST', '/transfers/advance', { transfer_id: id2, to: 'complete' });
    assert.equal(r.status, 503);
  });
});

test('S1 OR list: the count is explicit, null until recorded, and a later correction needs a reason and is logged', async () => {
  const dataDir = tmpDir();
  const srv = await startServer({ dataDir });
  const p = srv.httpPort;
  try {
    assert.equal((await http(p, 'POST', '/orlist', {})).status, 200);
    let s = await waitFor(async () => { const x = await stateOf(p); return x.or_lists.length && x.or_lists[0].acks_aa === 4 ? x : null; });
    assert.deepEqual([s.or_lists[0].cancelled, s.or_lists[0].reconciled_at, s.or_lists[0].corrections], [null, null, []]);
    let r = await http(p, 'POST', '/orlist/reconcile', { list_id: 'L001' });
    assert.equal(r.status, 400, 'no count, no record');
    assert.equal(r.json.reason_ar, 'حقل ناقص في الطلب.');
    assert.equal((await http(p, 'POST', '/orlist/reconcile', { list_id: 'L001', cancelled: null })).status, 400);
    r = await http(p, 'POST', '/orlist/correct', { list_id: 'L001', cancelled: 1, reason: 'entry_error' });
    assert.equal(r.status, 409, 'nothing to correct yet');
    assert.equal((await http(p, 'POST', '/orlist/reconcile', { list_id: 'L001', cancelled: 1 })).status, 200);
    s = await stateOf(p);
    assert.equal(s.or_lists[0].cancelled, 1);
    assert.match(s.or_lists[0].reconciled_at, ISO);
    const addedAt1 = s.forecast.or_effect.added_mean;
    for (const [body, status] of [
      [{ list_id: 'L001', cancelled: 2, reason: 'oops' }, 400], [{ list_id: 'L001', cancelled: 2 }, 400], [{ list_id: 'L001', cancelled: 5, reason: 'entry_error' }, 400],
      [{ list_id: 'L001', cancelled: 1, reason: 'entry_error' }, 409], [{ list_id: 'L404', cancelled: 1, reason: 'entry_error' }, 404],
      [{ list_id: 'L001', cancelled: 2, reason: 'late_cancel', note: 'Ahmad' }, 400]
    ]) {
      r = await http(p, 'POST', '/orlist/correct', body);
      assert.equal(r.status, status, JSON.stringify(body));
      assert.ok(!r.text.includes('Ahmad'));
    }
    r = await http(p, 'POST', '/orlist/correct', { list_id: 'L001', cancelled: 2, reason: 'late_cancel' });
    assert.equal(r.status, 200, r.text);
    assert.deepEqual(r.json.or_ledger, { a: 2.93, b: 11.07, mean: 0.2093, mean_pct: 20.9, lists: 1, booked: 4, cancelled: 2 });
    s = await stateOf(p);
    const l = s.or_lists[0];
    assert.equal(l.cancelled, 2);
    assert.deepEqual(l.corrections.map((c) => [c.from, c.to, c.reason, c.role]), [[1, 2, 'late_cancel', 'icu']]);
    assert.match(l.corrections[0].at, ISO);
    // the forecast uses the corrected count: two of four cancelled leave fewer OR patients than one of four
    assert.ok(s.forecast.or_effect.added_mean < addedAt1, s.forecast.or_effect.added_mean + ' vs ' + addedAt1);
    assert.equal(s.forecast.change.kind, 'cancellations');
    const log = (await http(p, 'GET', '/log')).json;
    const ev = log.find((x) => x.event === 'or_correct');
    assert.deepEqual([ev.list_id, ev.from, ev.to, ev.reason, ev.or_ledger], ['L001', 1, 2, 'late_cancel', { a: 2.93, b: 11.07 }]);
  } finally { await srv.close(); }
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dataDir, 'or-ledger.json'), 'utf8')), { a: 2.93, b: 11.07, lists: 1, booked: 4, cancelled: 2 });
});

/* ---- EMS cancel and update over HL7 (fix plan §6) ---- */
const AT = new Date('2026-11-26T09:30:00+03:00');
function setup() {
  const dir = tmpDir();
  const results = [];
  const r = createReceiver({ inboxPath: path.join(dir, 'inbox.hl7'), onResult: (x) => results.push(x), now: () => AT });
  return { r, results };
}
const msa = (ack) => ack.split('\r')[1];

test('S1 hl7: ADT^A27 cancels a pre-alert (ZPC); the whitelist stays strict', () => {
  const cancel = msg.a27({ at: AT, signalId: 'S001', reason: 'CANCEL' });
  assert.equal(cancel, 'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|20261126093000||ADT^A27^ADT_A21|S001-X|P|2.5\rEVN|A27|20261126093000\rPV1|1|E|ICU\rZPC|S001|CANCEL');
  const update = msg.a27({ at: AT, signalId: 'S001', reason: 'UPDATE', replacedBy: 'S002' });
  let { r, results } = setup();
  let a = r.handle(cancel);
  assert.equal(msa(a), 'MSA|AA|S001-X');
  assert.ok(a.split('\r')[0].includes('ACK^A27^ACK'));
  assert.deepEqual([results[0].kind, results[0].signalId, results[0].cancelReason, results[0].replacedBy, results[0].counted], ['prealert_cancel', 'S001', 'CANCEL', null, true]);
  assert.equal(msa(r.handle(cancel)), 'MSA|AA|S001-X');
  assert.equal(results[1].counted, false, 'a resent cancel is a duplicate');
  r.close();
  ({ r, results } = setup());
  r.handle(update);
  assert.deepEqual([results[0].cancelReason, results[0].replacedBy], ['UPDATE', 'S002']);
  r.close();
  const cases = [
    ['CANCEL_REASON', cancel.replace('ZPC|S001|CANCEL', 'ZPC|S001|MAYBE')],
    ['REPLACED_BY', cancel.replace('ZPC|S001|CANCEL', 'ZPC|S001|CANCEL|S002')],
    ['REPLACED_BY', update.replace('|UPDATE|S002', '|UPDATE|S001')],
    ['REPLACED_BY', update.replace('|UPDATE|S002', '|UPDATE|Ahmad')],
    ['SIGNAL', cancel.replace('ZPC|S001|', 'ZPC|Ahmad|').replace('|S001-X|', '|Ahmad-X|')],
    ['CONTROL_ID', cancel.replace('|S001-X|', '|S001-1|')],
    ['NO_ZPC', cancel.split('\r').slice(0, 3).join('\r')],
    ['SEGMENT', cancel.replace('\rPV1|1|E|ICU', '')],
    ['IDENTITY', cancel.replace('\rPV1|', '\rPID|1||Ahmad\rPV1|')],
    ['SEGMENT', cancel + '\rZPA|S001|1/1|RED|FIRE|30'],
    ['FIELD', update + '|note'],
    ['FIELD', cancel.replace('EVN|A27|', 'EVN|A14|')],
    ['SENDER', cancel.replace('|EMS-SIM|CIVIL-DEFENCE-SIM|', '|HAKEEM-SIM|EHS-SIM|')],
    ['TYPE', cancel.replace('ADT^A27^ADT_A21', 'ADT^A27')],
    ['TYPE', cancel.replace('ADT^A27^ADT_A21', 'ADT^A11^ADT_A09')]
  ];
  for (const [code, raw] of cases) {
    ({ r, results } = setup());
    assert.ok(msa(r.handle(raw)).startsWith('MSA|AR'), code);
    assert.equal(results[0].reason_code, code, raw.replace(/\r/g, ' / '));
    assert.match(results[0].reason_ar, /[؀-ۿ]/);
    r.close();
  }
});

test('S1 EMS: /prealert/cancel sends ADT^A27 over MLLP and the forecast drops the call; /prealert/update replaces it', async () => {
  await withServer(async (p, srv) => {
    await http(p, 'POST', '/reset', {});
    let s = await fireCall(p);
    const id1 = s.signals[0].id;
    assert.deepEqual([s.signals[0].status, s.signals[0].replaces, s.signals[0].replaced_by, s.signals[0].cancelled_at], ['active', null, null, null]);
    assert.match(s.signals[0].ack_at, ISO);
    assert.equal(s.forecast.shifts[TONIGHT].p_short, 31.1);
    // update: a cancel (UPDATE) then a new call with `replaces`; one recompute with the new call only
    let r = await http(p, 'POST', '/prealert/update', { signal_id: id1, red: 1, yellow: 1, green: 0, cause: 'RTA', eta_min: 15 });
    assert.equal(r.status, 200, r.text);
    const id2 = r.json.signal_id;
    assert.deepEqual([r.json.replaces, r.json.cancel.code, r.json.acks.length], [id1, 'AA', 2]);
    s = await waitFor(async () => { const x = await stateOf(p); const g = x.signals.find((y) => y.id === id2); return g && g.acks_aa === 2 && x.forecast.shifts[TONIGHT].p_short !== 31.1 ? x : null; });
    const old = s.signals.find((x) => x.id === id1), neu = s.signals.find((x) => x.id === id2);
    assert.deepEqual([old.status, old.replaced_by, neu.status, neu.replaces, neu.cause, neu.total], ['replaced', id2, 'active', id1, 'RTA', 2]);
    assert.match(old.cancelled_at, ISO);
    const e = engine.forecast({}, [{ counts: { red: 1, yellow: 1, green: 0 }, total: 2, etaMin: 15, atMin: 0, arrived: null }], engine.ledgerInit({}), CLOCK, {});
    s.forecast.shifts.forEach((x, i) => assert.equal(x.p_short, e.shifts[i].pShort, 'shift ' + i));
    assert.deepEqual(s.decisions.signals, [id2]);
    assert.deepEqual(s.contrib.items.map((x) => x.id), [id2]);
    // cancel: the forecast is back to the morning
    r = await http(p, 'POST', '/prealert/cancel', { signal_id: id2 });
    assert.equal(r.status, 200, r.text);
    assert.deepEqual([r.json.signal_id, r.json.status, r.json.ack.code], [id2, 'cancelled', 'AA']);
    s = await stateOf(p);
    assert.equal(s.signals.find((x) => x.id === id2).status, 'cancelled');
    assert.equal(s.forecast.shifts[TONIGHT].p_short, 12.1);
    assert.equal(s.forecast.change.kind, 'call');
    const rows = s.hl7_recent.filter((x) => x.kind === 'prealert_cancel');
    assert.deepEqual(rows.map((x) => [x.type, x.ack, x.counted, x.signal_id]), [['ADT^A27^ADT_A21', 'AA', true, id2], ['ADT^A27^ADT_A21', 'AA', true, id1]]);
    // refusals: twice, unknown, arrivals on a cancelled call, unknown fields
    assert.equal((await http(p, 'POST', '/prealert/cancel', { signal_id: id2 })).status, 409);
    assert.equal((await http(p, 'POST', '/prealert/update', { signal_id: id1, red: 1, yellow: 0, green: 0, cause: 'FIRE', eta_min: 30 })).status, 409);
    assert.equal((await http(p, 'POST', '/prealert/cancel', { signal_id: 'S999' })).status, 404);
    assert.equal((await http(p, 'POST', '/reconcile', { signal_id: id2, arrived: 1 })).status, 409);
    r = await http(p, 'POST', '/prealert/cancel', { signal_id: id2, note: 'Ahmad' });
    assert.equal(r.status, 400);
    assert.ok(!r.text.includes('Ahmad'));
    s = await fireCall(p);
    const id3 = s.signals[s.signals.length - 1].id;
    assert.equal((await http(p, 'POST', '/prealert/update', { signal_id: id3, red: 0, yellow: 0, green: 0, cause: 'FIRE', eta_min: 30 })).status, 400);
    assert.equal((await stateOf(p)).signals.find((x) => x.id === id3).status, 'active', 'a refused update cancels nothing');
    // a cancel straight over MLLP for a call Tebyan never had is refused by the state (AR)
    const replies = await mllp.request([msg.a27({ at: new Date(), signalId: 'S900', reason: 'CANCEL' })], { port: srv.mllpPort });
    assert.ok(msa(replies[0]).startsWith('MSA|AR|S900-X'));
    const log = (await http(p, 'GET', '/log')).json;
    assert.ok(log.some((x) => x.event === 'prealert_update' && x.signal_id === id1 && x.replaced_by === id2));
    assert.ok(log.some((x) => x.event === 'prealert_cancel' && x.signal_id === id2));
    await http(p, 'POST', '/feed/disconnect', {});
    assert.equal((await http(p, 'POST', '/prealert/cancel', { signal_id: id3 })).status, 503);
  });
});

test('S1 units preview: the per-shift effect of a change, applied nowhere', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    let s = await fireCall(p);
    const v0 = s.version;
    let r = await http(p, 'POST', '/settings/units/preview', { rosterNight: 9 });
    assert.equal(r.status, 200, r.text);
    const pv = r.json.preview;
    assert.equal(pv.applied, false);
    assert.deepEqual(pv.settings, { capacity: 20, ratio: 2, rosterDay: 9, rosterEve: 8, rosterNight: 9 });
    assert.equal(pv.shifts.length, 9);
    const t = pv.shifts[TONIGHT];
    assert.deepEqual([t.shift_key, t.roster_now, t.roster_new, t.p_short_now, t.p_short_new, t.gap_now, t.gap_new, t.changed], [KEY, 8, 9, 31.1, 9.1, 1, 0, true]);
    assert.equal(pv.changed, pv.shifts.filter((x) => x.changed).length);
    assert.ok(pv.shifts.filter((x) => x.start !== '23:00').every((x) => !x.changed), 'only the night shifts change');
    s = await stateOf(p);
    assert.equal(s.version, v0, 'nothing applied');
    assert.equal(s.settings.rosterNight, 8);
    assert.equal(s.forecast.shifts[TONIGHT].roster, 8);
    assert.equal((await http(p, 'POST', '/settings/units/preview', { rosterNight: 99 })).status, 400);
    assert.equal((await http(p, 'POST', '/settings/units/preview', { capacity: 5 })).status, 400);
    assert.equal((await http(p, 'POST', '/settings/units/preview', { colour: 'red' })).status, 400);
    r = await http(p, 'POST', '/settings/units/preview', { restore: true });
    assert.equal(r.json.preview.changed, 0);
  });
});

/* ---- Contract §3.6 (visual targets §7 item 9): the numbers the pages print, so the browser never subtracts or divides ---- */
const sumOf = (a) => { let x = 0; for (let i = 0; i < a.length; i++) x += a[i]; return x; };
const OR_MORE = { orLists: [{ total: 4, cancelled: null, ops: [{ n: 1, endMin: 600, q: 0.6 }, { n: 2, endMin: 780, q: 0.6 }, { n: 3, endMin: 1500, q: 0.25 }, { n: 4, endMin: 1700, q: 0.25 }] }], orLedger: { a: 2, b: 8 } };

test('S1 §3.6 sources: each shift\'s mean census by origin on the same futures; bookkeeping only, the lock holds', (t) => {
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'lock.json'))).digest('hex'), LOCK_SHA256);
  const N = 2000, S1 = Object.assign({ id: 'S001' }, SCRIPTED_CALL);
  const base = engine.forecast({}, [], null, CLOCK, {});
  const call = engine.forecast({}, [S1], null, CLOCK, {});
  const both = engine.forecast({}, [S1], null, CLOCK, {}, OR_MORE);
  for (const r of [base, call, both]) {
    r.shifts.forEach((s, i) => {
      const src = s.sources;
      assert.equal(src.total, engine.mean1(sumOf(r.totals[i]), N), 'total = the mean census of the same futures, shift ' + i);
      assert.equal(src.staffed, s.staffedBeds);
      const parts = src.current + src.routine + src.signals.reduce((a, x) => a + x.mean, 0) + src.orList;
      assert.ok(Math.abs(parts - src.total) <= 0.2 + 1e-9, 'the parts add up to the total within rounding, shift ' + i);
      if (i > 0) assert.ok(src.current <= r.shifts[i - 1].sources.current, 'the patients here now only leave');
    });
  }
  // separate random streams: a call or an OR list only adds, future by future, so its part is exactly the difference
  call.shifts.forEach((s, i) => {
    assert.deepEqual([s.sources.current, s.sources.routine], [base.shifts[i].sources.current, base.shifts[i].sources.routine]);
    assert.deepEqual(base.shifts[i].sources.signals, []);
    assert.deepEqual(s.sources.signals, [{ id: 'S001', mean: engine.mean1(sumOf(call.totals[i]) - sumOf(base.totals[i]), N) }]);
    assert.equal(s.sources.orList, 0);
    assert.equal(both.shifts[i].sources.orList, engine.mean1(sumOf(both.totals[i]) - sumOf(call.totals[i]), N));
  });
  assert.ok(both.shifts.some((s) => s.sources.orList > 0));
  // a call that brings nobody (0 arrived) is not a source, so the forecast stays exactly the one without it
  engine.forecast({}, [Object.assign({}, S1, { arrived: 0 })], null, CLOCK, {}).shifts.forEach((s, i) => assert.deepEqual(s.sources, base.shifts[i].sources));
  // no admissions: everyone at the shift was here now; an empty unit now: everyone came in later
  engine.forecast({ admitsPerDay: 0 }, [], null, CLOCK, {}).shifts.forEach((s) => assert.deepEqual([s.sources.current, s.sources.routine], [s.sources.total, 0]));
  engine.forecast({ census: 0 }, [], null, CLOCK, {}).shifts.forEach((s) => assert.deepEqual([s.sources.current, s.sources.routine], [0, s.sources.total]));
  const tn = call.shifts[TONIGHT].sources;
  const line = 'S1 sources tonight after the fire call (engine): current ' + tn.current + ' + routine ' + tn.routine + ' + S001 ' + tn.signals[0].mean +
    ' = ' + tn.total + ' vs ' + tn.staffed + ' staffed (screen 1, an illustration: 11.8 + 2.4 + 1.3 = 15.5 vs 16)';
  t.diagnostic(line);
  console.log(line);
});

test('S1 §3.6 /state: nurse and bed balance per shift, free staffed beds and occupancy now, sources per call, the network cells', async () => {
  await withServer(async (p) => {
    await http(p, 'POST', '/reset', {});
    const check = (x, label) => {
      for (const sh of x.forecast.shifts) {
        const at = label + ', ' + sh.shift_key;
        assert.ok(Number.isInteger(sh.nurse_balance) && Number.isInteger(sh.bed_balance), at);
        assert.equal(sh.nurse_balance, sh.roster - sh.nurses_needed, at);
        assert.equal(sh.nurse_balance, 0 - sh.gap, at);
        assert.equal(sh.bed_balance, sh.staffed_beds - Math.ceil(sh.p80 - 1e-9), at);
        assert.deepEqual(Object.keys(sh.sources), ['current', 'routine', 'signals', 'or_list', 'total', 'staffed'], at);
        assert.equal(sh.sources.staffed, sh.staffed_beds, at);
        assert.ok(Math.abs(sh.sources.total - sh.mean) <= 0.1 + 1e-9, at + ': the mean census (toFixed vs round only at an exact half)');
        assert.deepEqual(sh.sources.signals.map((g) => g.id), x.signals.filter((g) => g.status === 'active').map((g) => g.id), at);
      }
      const u = x.unit.now;
      assert.ok(Number.isInteger(u.free_staffed) && Number.isInteger(u.occupancy_pct), label);
      assert.equal(u.free_staffed, u.staffed_beds - u.census, label);
      assert.equal(u.occupancy_pct, Math.round(u.census * 100 / x.unit.capacity), label);
      // the network: now / +24 / +48 / +72 per hospital; free staffed beds at P80 and the odds of none
      assert.deepEqual(x.network.horizons.map((h) => h.key), ['now', 'h24', 'h48', 'h72'], label);
      assert.equal(x.network.hospitals.length, 6);
      for (const h of x.network.hospitals) {
        assert.deepEqual(h.cells.map((c) => c.key), ['now', 'h24', 'h48', 'h72'], label + ', ' + h.id);
        for (const c of h.cells) {
          assert.ok(Number.isInteger(c.free_p80), label);
          assert.equal(c.free_p80, c.staffed_beds - Math.ceil(c.p80 - 1e-9), label + ', ' + h.id + ' ' + c.key);
          assert.equal(c.free, c.free_p80);
          assert.ok(c.p_no_free >= 0 && c.p_no_free <= 100);
          assert.equal(c.band, c.free_p80 >= 2 ? 'room' : (c.free_p80 >= 0 ? 'tight' : 'short'));
        }
        const now = h.cells[0];
        assert.equal(now.free_p80, now.staffed_beds - h.census_now, 'now is the measured count, ' + h.id);
        assert.equal(now.p_no_free, now.free_p80 <= 0 ? 100 : 0);
      }
      const self = x.network.hospitals.find((h) => h.self);
      assert.equal(self.cells[0].free_p80, u.free_staffed, 'this ICU now = unit.now');
      x.network.horizons.slice(1).forEach((hz, k) => {
        const sh = x.forecast.shifts.find((y) => y.shift_key === hz.shift_key);
        assert.equal(self.cells[k + 1].free_p80, sh.bed_balance, 'this ICU at ' + hz.key + ' = that shift\'s bed balance');
        assert.equal(self.cells[k + 1].p_no_free, sh.p_no_free);
      });
    };
    let s = await stateOf(p);
    check(s, 'morning');
    assert.deepEqual([s.unit.now.free_staffed, s.unit.now.occupancy_pct, s.unit.now.staffed_beds, s.unit.now.census, s.unit.capacity], [4, 70, 18, 14, 20]);
    s = await fireCall(p);
    check(s, 'call');
    const tn = (x) => x.forecast.shifts[TONIGHT];
    assert.deepEqual([tn(s).shift_key, tn(s).nurse_balance, tn(s).bed_balance, tn(s).sources.staffed], [KEY, -1, -1, 16]);
    assert.deepEqual(tn(s).sources.signals.map((g) => g.id), ['S001']);
    // a confirmed nurse moves the balances (the planned one does not)
    let r = await http(p, 'POST', '/requests', { shift_key: KEY, extra: 1 });
    const q = r.json.request;
    assert.equal((await http(p, 'POST', '/requests/decide', { request_id: q.id, decision: 'approve' })).status, 200);
    s = await stateOf(p);
    assert.deepEqual([tn(s).nurse_balance, tn(s).bed_balance], [-1, -1], 'approved is planned only');
    assert.equal((await http(p, 'POST', '/requests/assign', { request_id: q.id, nurse_id: 'N-014' })).status, 200);
    assert.equal((await http(p, 'POST', '/requests/confirm', { request_id: q.id })).status, 200);
    s = await waitFor(async () => { const x = await stateOf(p); return tn(x).roster === 9 ? x : null; });
    check(s, 'confirmed');
    assert.deepEqual([tn(s).nurse_balance, tn(s).bed_balance, tn(s).sources.staffed], [0, 18 - Math.ceil(tn(s).p80 - 1e-9), 18]);
    // a census update moves «now»
    assert.equal((await http(p, 'POST', '/census', { admit: 1, discharge: 0 })).status, 200);
    s = await waitFor(async () => { const x = await stateOf(p); return x.unit.now.census === 15 && x.forecast ? x : null; });
    check(s, 'census');
    assert.deepEqual([s.unit.now.free_staffed, s.unit.now.occupancy_pct], [3, 75]);
    // an updated call: its replacement is the source; a cancelled call is none
    r = await http(p, 'POST', '/prealert/update', { signal_id: 'S001', red: 1, yellow: 1, green: 0, cause: 'RTA', eta_min: 15 });
    assert.equal(r.status, 200, r.text);
    const id2 = r.json.signal_id;
    s = await waitFor(async () => { const x = await stateOf(p); return tn(x).sources.signals.length === 1 && tn(x).sources.signals[0].id === id2 ? x : null; });
    check(s, 'updated');
    assert.equal((await http(p, 'POST', '/prealert/cancel', { signal_id: id2 })).status, 200);
    s = await waitFor(async () => { const x = await stateOf(p); return tn(x).sources.signals.length === 0 ? x : null; });
    check(s, 'cancelled');
  });
});
