'use strict';
/* Stream D (work contract §4 D, fix plan §6 and §1.3, target screen 5): the EMS pages and the OR list in
   «الإشارات الواردة». The pure parts of console/pages-ems.js and console/pages-signals.js run here in Node:
   - the total said on the radio is checked against the three colours, with a clear message when they differ;
   - a zero said as «ولا» / "no" is marked for a person to check (call 4 only);
   - one HL7 row per injured person, in the simulator's order, AA only once the hospital answered;
   - the OR count starts empty, says «ستسجّل إلغاء N من 4 عمليات» before saving, and a correction needs a reason;
   - the EMS pages read no hospital data: only the frame and their own keys of /state. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp } = require('./helpers.js');
const A = require('../console/adapter.js');
const E = require('../console/pages-ems.js');
const S = require('../console/pages-signals.js');
const parser = require('../src/sim/ems/parser.js');
const CALLS = require('../console/audio/calls.json');
const ar = require('../console/i18n/ar.json');
const en = require('../console/i18n/en.json');

const cAr = A.ctx(ar), cEn = A.ctx(en);
const ROOT = path.join(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('EMS: the total is checked against the three colours, with a message that names both', () => {
  const ok = { cause: 'FIRE', red: 2, yellow: 3, green: 1, total: 6, eta_min: 30 };
  assert.deepEqual(E.formCheck(ok, [], cAr), { ok: true, sum: true, why: null });
  const off = Object.assign({}, ok, { red: 1 });
  const r = E.formCheck(off, [], cAr);
  assert.equal(r.ok, false);
  assert.equal(r.sum, false);
  assert.equal(r.why, ar['em.why.sum']);
  for (const n of ['6', '1 + 3 + 1']) assert.ok(r.off.includes(n), r.off);
  assert.ok(E.formCheck(off, [], cEn).off.includes('6'));
  assert.equal(E.formCheck(null, [], cAr).why, ar['em.why.play'], 'nothing to send before the call is heard');
  assert.equal(E.formCheck(Object.assign({}, ok, { red: 0, yellow: 0, green: 0, total: 0 }), [], cAr).why, ar['em.why.none']);
  assert.equal(E.formCheck(Object.assign({}, ok, { eta_min: 20 }), [], cAr).why, ar['em.why.eta']);
  assert.equal(E.formCheck(Object.assign({}, ok, { red: 61 }), [], cAr).why, ar['em.why.counts']);
  const un = E.formCheck(ok, ['red'], cAr);
  assert.equal(un.ok, false);
  assert.ok(un.why.includes(ar['em.f.red']), 'an unsure field blocks sending until a person checks it');
});

test('EMS: «ولا حالة حرجة» / "no critical" is marked for a check; the other calls are not', () => {
  for (const k of CALLS.calls) {
    for (const lang of ['ar', 'en']) {
      const p = parser.parse(k[lang].text, lang);
      assert.ok(p.ok, k.n + ' ' + lang);
      const unsure = E.unsureOf(Object.assign({ ok: true }, p), k[lang].words);
      assert.deepEqual(unsure, k.n === 4 ? ['red'] : [], 'call ' + k.n + ' ' + lang);
    }
  }
  assert.deepEqual(E.unsureOf({ ok: true, unsure: ['eta_min'], spans: {} }, []), ['eta_min'], 'the parser\'s own list wins when it sends one');
  assert.deepEqual(E.unsureOf(null, []), []);
});

test('EMS: one HL7 message per injured person, red first, AA only once the hospital answered', () => {
  const counts = { red: 2, yellow: 3, green: 1 };
  const sent = E.hl7Rows(counts, 6, null, 6);
  assert.deepEqual(sent.map((r) => r.colour), ['red', 'red', 'yellow', 'yellow', 'yellow', 'green']);
  assert.deepEqual(sent.map((r) => r.code), ['AA', 'AA', 'AA', 'AA', 'AA', 'AA']);
  assert.deepEqual(E.hl7Rows(counts, 6, null, 0).map((r) => r.code), [null, null, null, null, null, null], 'nothing sent: no codes');
  const acks = [{ control_id: 'S001-1', code: 'AA' }, { control_id: 'S001-2', code: 'AR' }];
  const two = E.hl7Rows({ red: 1, yellow: 0, green: 1 }, 2, acks, 1);
  assert.deepEqual(two.map((r) => [r.colour, r.code, r.id]), [['red', 'AA', 'S001-1'], ['green', 'AR', 'S001-2']], 'the codes the server returned');
  assert.equal(E.hl7Rows(counts, 7, null, 0)[6].colour, null, 'a total above the colours leaves a row without a colour');
});

test('EMS: the hospital\'s ACK time is the signal\'s ack_at', () => {
  assert.equal(E.ackAt({ ack_at: '2026-12-02T12:22:34+03:00', total: 6, acks_aa: 6 }), '2026-12-02T12:22:34+03:00');
  assert.equal(E.ackAt({ ack_at: null, received_at: 'R', total: 6, acks_aa: 5 }), null, 'not every message acknowledged yet');
  assert.equal(E.statusOf({}), 'active');
  assert.equal(E.statusOf({ status: 'cancelled' }), 'cancelled');
});

test('OR list: the count starts empty, the sentence before saving, a correction needs a number and a reason', () => {
  const l = { id: 'L001', total: 4, cancelled: null, corrections: [] };
  const empty = S.orModel(l, null, cAr);
  assert.equal(empty.picked, null, 'no number is chosen for the person');
  assert.equal(empty.body, null);
  assert.equal(empty.label, 'عدد العمليات الملغاة من أصل 4');
  assert.ok(empty.why, 'saving says why it waits');
  assert.deepEqual(empty.choices, [0, 1, 2, 3, 4]);
  const two = S.orModel(l, 2, cAr);
  assert.equal(two.confirm, 'ستسجّل إلغاء 2 من 4 عمليات');
  assert.deepEqual(two.body, { list_id: 'L001', cancelled: 2 });
  assert.equal(S.orModel(l, 0, cAr).picked, 0, 'zero is a real answer');
  assert.ok(S.orModel(l, 2, cEn).confirm.includes('2') && S.orModel(l, 2, cEn).confirm.includes('4'));

  const rec = Object.assign({}, l, { cancelled: 2 });
  assert.ok(S.fixModel(rec, 1, null, cAr).why, 'a reason is required');
  assert.ok(S.fixModel(rec, null, 'or_update', cAr).why, 'a number is required');
  assert.equal(S.fixModel(rec, 2, 'or_update', cAr).body, null, 'the same number is not a correction');
  const fix = S.fixModel(rec, 1, 'late_cancel', cAr);
  assert.deepEqual(fix.body, { list_id: 'L001', cancelled: 1, reason: 'late_cancel' });
  assert.deepEqual(fix.reasons.map((r) => r.id), ['entry_error', 'or_update', 'late_cancel']);
  const hist = S.historyOf(Object.assign({}, rec, { corrections: [{ at: '2026-12-02T12:28:00+03:00', from: 2, to: 1, reason: 'or_update', role: 'icu' }] }), cAr);
  assert.equal(hist.length, 1);
  for (const part of ['12:28', ar['em.or.r.or_update']]) assert.ok(hist[0].includes(part), hist[0]);
});

test('EMS reads no hospital data: the page view touches only the frame and the EMS keys', () => {
  const seen = new Set();
  const full = {
    version: 'v', mode: 'SIMULATION', role: 'ems', clock: 'C', times: {}, hospital: { id: 'A' }, receiver: { accepting: true },
    calls: [], signals: [], choices: { causes: [{ code: 'FIRE' }], etas: [{ min: 30 }] },
    forecast: {}, unit: {}, feed: {}, census: {}, network: {}, requests: [], alerts: [], decisions: [], params: {}
  };
  const spy = new Proxy(full, { get(t, k) { if (typeof k === 'string') seen.add(k); return t[k]; } });
  E.emsView(spy);
  for (const k of seen) assert.ok(E.READS.includes(k), 'the EMS page read ' + k);
  // and in the source: neither EMS page touches a hospital key of the state
  const ems = src('console/pages-ems.js');
  const sig = src('console/pages-signals.js');
  const from = sig.indexOf("V.page('ems-sent'"), to = sig.indexOf("V.page('orlist'");
  assert.ok(from > 0 && to > from, 'the ems-sent block is where the test expects it');
  const sent = sig.slice(from, to);
  for (const [name, text] of [['pages-ems.js', ems], ['ems-sent', sent]]) {
    for (const k of ['forecast', 'unit', 'feed', 'census', 'network', 'requests', 'alerts', 'decisions', 'or_lists', 'or_ledger', 'params', 'contrib']) {
      assert.ok(!new RegExp('\\b(st|state|s)\\.' + k + '\\b').test(text), name + ' reads state.' + k);
    }
  }
});

test('EMS: the server gives Civil Defence only the frame and its own keys', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const jar = { cookie: null };
    assert.equal((await rawHttp(srv.httpPort, 'POST', '/session/signin', { role: 'ems' }, jar)).status, 200);
    const st = (await rawHttp(srv.httpPort, 'GET', '/state', undefined, jar)).json;
    for (const k of Object.keys(st)) assert.ok(E.READS.includes(k), '/state for ems carries ' + k);
    for (const k of ['signals', 'choices', 'hospital']) assert.ok(k in st, k);
  } finally { await srv.close(); }
});

test('EMS screen 5: the hooks the film clicks, the labels, and no claim that the audio stays on the device', () => {
  const ems = src('console/pages-ems.js');
  for (const hook of ['ems-col1', 'ems-col2', 'ems-col3', 'ems-hl7', 'ems-library', 'ems-lang', 'ems-check', 'ems-pick', 'ems-active',
    'ems-player', 'ems-play', 'ems-words', 'ems-fields', 'ems-send', 'ems-ack', 'ems-update', 'ems-cancel']) {
    assert.ok(ems.includes("'" + hook + "'"), 'data-film ' + hook);
  }
  assert.ok(/setAttribute\('data-call', String\(i\)\)/.test(ems), 'data-call is the index in TebyanApp.calls().calls');
  assert.equal(ar['ems.send'], 'أرسل الأعداد');
  assert.equal(ar['em.check'], 'تأكد من الأعداد قبل الإرسال');
  assert.equal(ar['em.privacy'], 'للمستشفى بتوصل الأعداد بس');
  for (const k of ['em.c1', 'em.c2', 'em.c3', 'em.lib', 'em.legend', 'em.arrived', 'ems.voices']) assert.ok(ar[k] && en[k], k);
  const mine = JSON.parse(src('tools/i18n/strings-em.json'));
  for (const [k, v] of Object.entries(mine)) {
    if (!v) continue;
    assert.ok(!/بيقيان هنا|على جهاز الإسعاف/.test(v[0]), k + ' claims the audio and text stay on the device');
    assert.ok(!/أقل 1%/.test(v[0]), k);
  }
});
