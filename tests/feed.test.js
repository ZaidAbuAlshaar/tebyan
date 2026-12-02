'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ems = require('../src/sim/ems.js');
const { startServer, http } = require('./helpers.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const REASON = 'خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.';
const STOP = 'انقطع خط حكيم الساعة 09:30. توقّف التوقع: لا أرقام حتى يعود الخط، ولا يقبل تبيان إشارات جديدة.';

test('9 feed cut: forecast null, entry refused, simulator refused, reconnect restores', async () => {
  const srv = await startServer();
  try {
    const before = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.ok(before.forecast, 'forecast before the cut');
    assert.equal(before.feed.connected, true);
    assert.equal(before.stop_message_ar, null);

    assert.deepEqual((await http(srv.httpPort, 'POST', '/feed/disconnect', {})).json, { ok: true });
    assert.deepEqual((await http(srv.httpPort, 'POST', '/feed/disconnect', {})).json, { ok: true }, 'idempotent');
    const cut = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(cut.forecast, null);
    assert.equal(cut.feed.connected, false);
    assert.equal(cut.stop_message_ar, STOP);
    assert.equal(cut.mode, 'SIMULATION');

    const p = await http(srv.httpPort, 'POST', '/prealert', CALL);
    assert.equal(p.status, 503);
    assert.equal(p.json.reason_ar, REASON);
    const r = await http(srv.httpPort, 'POST', '/reconcile', { signal_id: 'S001', arrived: 1 });
    assert.equal(r.status, 503);
    assert.equal(r.json.reason_ar, REASON);

    await assert.rejects(
      ems.sendPrealert({ signalId: 'S900', red: 1, yellow: 0, green: 0, cause: 'FIRE', etaMin: 30 }, { port: srv.mllpPort }),
      (e) => e.code === 'ECONNREFUSED'
    );

    assert.deepEqual((await http(srv.httpPort, 'POST', '/feed/reconnect', {})).json, { ok: true });
    const back = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.ok(back.forecast, 'forecast is back');
    assert.deepEqual(back.forecast.shifts, before.forecast.shifts);
    assert.equal(back.stop_message_ar, null);
    assert.equal(back.feed.connected, true);
  } finally { await srv.close(); }
});

test('9 feed cut (addendum B): reconcile refused while cut, and the clock never moves', async () => {
  const srv = await startServer();
  try {
    const t0 = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(t0.clock, '2026-11-26T09:30:00+03:00');
    assert.equal(t0.clock_label_ar, 'الخميس 26/11 · 09:30');
    // a real call, so there is something to reconcile
    assert.equal((await http(srv.httpPort, 'POST', '/prealert', CALL)).status, 200);
    const sid = (await http(srv.httpPort, 'GET', '/state')).json.signals[0].id;
    await http(srv.httpPort, 'POST', '/feed/disconnect', {});
    const cut = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(cut.clock, t0.clock, 'clock unchanged by the cut');
    const r = await http(srv.httpPort, 'POST', '/reconcile', { signal_id: sid, arrived: 4 });
    assert.equal(r.status, 503);
    assert.equal(r.json.reason_ar, REASON);
    assert.equal((await http(srv.httpPort, 'GET', '/state')).json.ledger.a, 8, 'the ledger did not move');
    await new Promise((res) => setTimeout(res, 1100));
    await http(srv.httpPort, 'POST', '/feed/reconnect', {});
    const back = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(back.clock, t0.clock, 'clock unchanged after a cut and a reconnect, even a second later');
    assert.equal(back.clock_label_ar, t0.clock_label_ar);
    const ok = await http(srv.httpPort, 'POST', '/reconcile', { signal_id: sid, arrived: 4 });
    assert.equal(ok.status, 200, 'reconcile works again once the feed is back');
  } finally { await srv.close(); }
});
