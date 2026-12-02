'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, http } = require('./helpers.js');

test('15 speed: 20 recomputes with the scripted call, p95 under 200 ms', async (t) => {
  const srv = await startServer();
  try {
    const c = await http(srv.httpPort, 'POST', '/prealert', { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 });
    assert.equal(c.status, 200);
    const times = [];
    for (let i = 0; i < 20; i++) {
      const t0 = process.hrtime.bigint();
      srv.state.recompute('speed');
      times.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    const sorted = times.slice().sort((a, b) => a - b);
    const p50 = sorted[Math.ceil(0.5 * sorted.length) - 1];
    const p95 = sorted[Math.ceil(0.95 * sorted.length) - 1];
    const line = '15 speed: 20 recomputes with the scripted call: p50 ' + p50.toFixed(1) + ' ms, p95 ' + p95.toFixed(1) + ' ms';
    t.diagnostic(line);
    console.log(line);
    assert.ok(p95 < 200, 'p95 ' + p95 + ' ms');
  } finally { await srv.close(); }
});
