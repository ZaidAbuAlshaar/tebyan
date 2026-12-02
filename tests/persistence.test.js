'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, http, tmpDir } = require('./helpers.js');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };

test('11 persistence: ledger and log survive a restart, /reset keeps the log', async () => {
  const dataDir = tmpDir();
  let srv = await startServer({ dataDir });
  let firstSeqs;
  try {
    const c = await http(srv.httpPort, 'POST', '/prealert', CALL);
    assert.equal(c.json.signal_id, 'S001');
    assert.equal((await http(srv.httpPort, 'POST', '/reconcile', { signal_id: 'S001', arrived: 4 })).status, 200);
    firstSeqs = (await http(srv.httpPort, 'GET', '/log')).json.map((r) => r.seq);
  } finally { await srv.close(); }

  srv = await startServer({ dataDir });
  try {
    const st = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(st.ledger.a, 12);
    assert.equal(st.ledger.b, 4);
    assert.deepEqual(st.signals, [], 'signals are not restored');

    const log = (await http(srv.httpPort, 'GET', '/log')).json;
    const seqs = log.map((r) => r.seq);
    for (let i = 1; i < seqs.length; i++) assert.equal(seqs[i], seqs[i - 1] + 1, 'seq continuity');
    for (const s of firstSeqs) assert.ok(seqs.includes(s), 'earlier record ' + s + ' kept');
    assert.ok(log.some((r) => r.event === 'reconcile' && r.signal_id === 'S001' && r.arrived === 4));
    assert.ok(log.some((r) => r.event === 'server_stop'));

    const c = await http(srv.httpPort, 'POST', '/prealert', CALL);
    assert.equal(c.json.signal_id, 'S002');

    const before = (await http(srv.httpPort, 'GET', '/log')).json.map((r) => r.seq);
    assert.deepEqual((await http(srv.httpPort, 'POST', '/reset', {})).json, { ok: true });
    const st2 = (await http(srv.httpPort, 'GET', '/state')).json;
    assert.equal(st2.ledger.a, 8);
    assert.equal(st2.ledger.b, 2);
    assert.deepEqual(st2.signals, []);
    const after = (await http(srv.httpPort, 'GET', '/log')).json;
    for (const s of before) assert.ok(after.some((r) => r.seq === s), 'kept after reset');
    assert.ok(after.some((r) => r.event === 'reset'));
    const disk = JSON.parse(fs.readFileSync(path.join(dataDir, 'ledger.json'), 'utf8'));
    assert.equal(disk.a, 8);
    assert.equal(disk.b, 2);
    assert.ok(!fs.existsSync(path.join(dataDir, 'ledger.json.tmp')));
  } finally { await srv.close(); }

  const lines = fs.readFileSync(path.join(dataDir, 'log.jsonl'), 'utf8').split('\n').filter(Boolean);
  assert.ok(lines.length > 10);
  lines.forEach((l, i) => {
    const r = JSON.parse(l);
    assert.equal(typeof r, 'object');
    assert.equal(r.actor, 'unauthenticated (SIMULATION)');
    assert.equal(r.mode, 'SIMULATION');
    assert.equal(r.seq, i + 1);
  });
});
