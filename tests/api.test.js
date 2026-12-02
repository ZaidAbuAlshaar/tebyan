'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, http } = require('./helpers.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const FORBIDDEN = /(^|_)(name|first|last|full|patient|national|nid|mrn|dob|birth|address|phone|diagnosis|icd)(_|$)/i;
// unit.name_ar is the unit's own name. feed.last_message_at is a field the brief's /state shape requires:
// "last" is a timestamp prefix there, not a person's name. Both are allowed by exact path.
// Milestone 6: the hospital network names hospitals (fictional ones), never people. Allowed by exact path too.
const ALLOWED = new Set(['unit.name_ar', 'feed.last_message_at',
  'network.hospitals.name_ar', 'network.suggestion.to_name_ar', 'transfers.to_name_ar',
  // their English twins (night build §10): the unit's and the fictional hospitals' names, never a person's
  'unit.name_en', 'network.hospitals.name_en', 'network.suggestion.to_name_en', 'transfers.to_name_en',
  // fix plan §1.6, §1.7, §2.1: this hospital's name in the frame, the fictional hospitals and their units on the
  // super admin's Hospitals page, and the health page's last check (a build record, "last" as in feed.last_message_at)
  'hospital.name_ar', 'hospital.name_en', 'hospitals.name_ar', 'hospitals.name_en', 'hospitals.units.name_ar', 'hospitals.units.name_en',
  'health.last_check']);

function scan(v, p, hits) {
  if (Array.isArray(v)) { v.forEach((x) => scan(x, p, hits)); return; }
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) {
      const here = p ? p + '.' + k : k;
      if (FORBIDDEN.test(k)) hits.push(here);
      scan(v[k], here, hits);
    }
  }
}

test('12 API hygiene: unknown fields, no identity keys, mode, headers, traversal', async () => {
  const srv = await startServer();
  const port = srv.httpPort;
  const bodies = [];
  const headerChecks = [];
  const call = async (...a) => { const r = await http(port, ...a); headerChecks.push(r.headers); if (r.json) bodies.push(r.json); return r; };
  try {
    const modes = [];
    const stateNow = async () => { const s = (await call('GET', '/state')).json; modes.push(s.mode); return s; };

    await stateNow();

    // unknown fields and bad bodies
    let r = await call('POST', '/prealert', Object.assign({ note: 'Ahmad Test' }, CALL));
    assert.equal(r.status, 400);
    assert.equal(r.json.reason_ar, 'الطلب فيه حقل غير معروف. الحقول المقبولة: red، yellow، green، cause، eta_min.');
    assert.ok(!r.text.includes('note') && !r.text.includes('Ahmad'));
    r = await call('POST', '/reconcile', { signal_id: 'S001', arrived: 1, note: 'Ahmad Test' });
    assert.equal(r.status, 400);
    r = await call('POST', '/reset', { note: 'Ahmad Test' });
    assert.equal(r.status, 400);
    assert.equal(r.json.reason_ar, 'الطلب فيه حقل غير معروف.');
    r = await call('POST', '/feed/disconnect', { note: 'Ahmad Test' });
    assert.equal(r.status, 400);
    r = await call('POST', '/feed/reconnect', { note: 'Ahmad Test' });
    assert.equal(r.status, 400);
    assert.equal((await stateNow()).feed.connected, true, 'a refused request changed nothing');

    r = await call('POST', '/prealert', '{"red": 1, Ahmad Test');
    assert.equal(r.status, 400);
    assert.equal(r.json.reason_ar, 'الطلب غير مفهوم.');
    r = await call('POST', '/prealert', '[1,2]');
    assert.equal(r.status, 400);
    r = await call('POST', '/prealert', Object.assign({}, CALL, { red: '2' }));
    assert.equal(r.status, 400);
    r = await call('POST', '/prealert', { red: 1 });
    assert.equal(r.status, 400);
    assert.equal(r.json.reason_ar, 'حقل ناقص في الطلب.');
    r = await call('POST', '/prealert', Object.assign({}, CALL, { cause: 'Ahmad Test' }));
    assert.equal(r.status, 400);
    assert.ok(!r.text.includes('Ahmad'));
    r = await call('POST', '/prealert', 'x'.repeat(5000));
    assert.equal(r.status, 400);

    // a good call, then state while connected and while cut
    r = await call('POST', '/prealert', CALL);
    assert.equal(r.status, 200);
    const afterCall = await stateNow();
    assert.equal(afterCall.signals.length, 1);
    r = await call('POST', '/reconcile', { signal_id: 'S001', arrived: 9 });
    assert.equal(r.status, 400);
    assert.equal(r.json.reason_ar, 'عدد الواصلين يجب أن يكون رقمًا صحيحًا من 0 إلى 6.');
    await call('GET', '/log');
    await call('POST', '/feed/disconnect', {});
    assert.equal((await stateNow()).feed.connected, false);
    await call('POST', '/prealert', CALL);
    await call('POST', '/feed/reconnect', {});
    await stateNow();
    assert.ok(modes.length >= 4 && modes.every((m) => m === 'SIMULATION'));

    // nothing the user typed is anywhere
    for (const p of ['/state', '/log']) {
      const t = (await call('GET', p)).text;
      assert.ok(!t.includes('Ahmad') && !t.includes('Test'), p);
    }

    // no identity keys anywhere
    const hits = [];
    bodies.forEach((b) => scan(b, '', hits));
    const bad = hits.filter((h) => !ALLOWED.has(h));
    assert.deepEqual(bad, [], 'forbidden keys: ' + bad.join(', '));
    assert.ok(hits.includes('unit.name_ar'));

    // headers on every response, including errors
    for (const [m, p] of [['GET', '/nope'], ['POST', '/state'], ['GET', '/../package.json']]) headerChecks.push((await http(port, m, p)).headers);
    for (const h of headerChecks) {
      assert.equal(h['x-tebyan-mode'], 'SIMULATION');
      assert.equal(h['cache-control'], 'no-store');
      assert.equal(h['x-content-type-options'], 'nosniff');
      assert.match(h['content-security-policy'], /^default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'$/);
    }

    // traversal, unknown path, wrong method
    for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fpackage.json', '/%2e%2e%2fpackage.json', '/..\\package.json', '/../../package.json']) {
      const x = await http(port, 'GET', p);
      assert.ok(x.status === 404 || x.status === 403 || x.status === 400, p + ' gave ' + x.status);
      assert.ok(!x.text.includes('"name": "tebyan"') && !x.text.includes('"name":"tebyan"'), p);
    }
    r = await http(port, 'GET', '/nope');
    assert.equal(r.status, 404);
    assert.equal(r.json.reason_ar, 'غير موجود.');
    r = await http(port, 'GET', '/');
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /^text\/html/);
    assert.ok(r.text.includes('dir="rtl"'));
    r = await http(port, 'POST', '/state', {});
    assert.equal(r.status, 405);
    assert.equal(r.json.reason_ar, 'الطريقة غير مسموحة.');
    r = await http(port, 'GET', '/prealert');
    assert.equal(r.status, 405);
  } finally { await srv.close(); }
});
