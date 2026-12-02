'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawn } = require('child_process');
const mllp = require('../src/hl7/mllp.js');
const ems = require('../src/sim/ems.js');
const { createReceiver } = require('../src/hl7/receiver.js');
const { tmpDir, freePort } = require('./helpers.js');

const ROOT = path.resolve(__dirname, '..');
const CALL = { signalId: 'S001', red: 2, yellow: 3, green: 1, cause: 'FIRE', etaMin: 30 };

async function withListener(fn) {
  const seen = [];
  const r = createReceiver({ inboxPath: path.join(tmpDir(), 'inbox.hl7'), onResult: (x) => seen.push(x) });
  const l = await mllp.listen({ port: 0, handle: r.handle });
  try { await fn({ r, l, seen }); } finally { await l.close(); r.close(); }
}

function run(args) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['src/sim/ems.js', ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ code, out, err }));
  });
}

test('8 hl7: simulator end to end gives 6 AA and counts them once', { timeout: 15000 }, async () => {
  await withListener(async ({ r, l, seen }) => {
    const res = await ems.sendPrealert(CALL, { port: l.port });
    assert.equal(res.signal_id, 'S001');
    assert.equal(res.acks.length, 6);
    assert.ok(res.acks.every((a) => a.code === 'AA'));
    assert.deepEqual(res.acks.map((a) => a.control_id), ['S001-1', 'S001-2', 'S001-3', 'S001-4', 'S001-5', 'S001-6']);
    assert.deepEqual(seen.map((s) => s.triage), ['red', 'red', 'yellow', 'yellow', 'yellow', 'green']);
    assert.equal(r.stats().counted, 6);
    const again = await ems.sendPrealert(CALL, { port: l.port });
    assert.ok(again.acks.every((a) => a.code === 'AA'));
    assert.equal(r.stats().counted, 6);
  });
});

test('8 hl7: validateCall rejects bad input with an Arabic reason', () => {
  const bad = [
    Object.assign({}, CALL, { red: 61 }),
    Object.assign({}, CALL, { red: 1.5 }),
    Object.assign({}, CALL, { red: 0, yellow: 0, green: 0 }),
    Object.assign({}, CALL, { cause: 'X' }),
    Object.assign({}, CALL, { etaMin: 20 }),
    Object.assign({}, CALL, { signalId: 'Ahmad' })
  ];
  for (const c of bad) {
    const v = ems.validateCall(c);
    assert.equal(v.ok, false);
    assert.match(v.reason_ar, /[؀-ۿ]/);
  }
  assert.equal(ems.validateCall(CALL).ok, true);
});

test('9 feed cut: the simulator gets connection refused (client side)', { timeout: 15000 }, async () => {
  const port = await freePort();
  await assert.rejects(ems.sendPrealert(CALL, { port }), (e) => e.code === 'ECONNREFUSED');
});

test('8 hl7: simulator CLI exit codes', { timeout: 30000 }, async () => {
  await withListener(async ({ l }) => {
    const ok = await run(['--red', '1', '--cause', 'FIRE', '--eta', '30', '--port', String(l.port)]);
    assert.equal(ok.code, 0, ok.err);
    assert.ok(ok.out.includes('AA'));
    const bad = await run(['--red', '1', '--cause', 'BAD', '--eta', '30', '--port', String(l.port)]);
    assert.equal(bad.code, 2);
    assert.match(bad.err, /[؀-ۿ]/);
  });
  const badSig = await run(['--red', '1', '--cause', 'FIRE', '--eta', '30', '--signal', 'Ahmad']);
  assert.equal(badSig.code, 2);
  const port = await freePort();
  const closed = await run(['--red', '1', '--cause', 'FIRE', '--eta', '30', '--port', String(port)]);
  assert.equal(closed.code, 3);
  assert.ok(closed.err.includes('connection refused'));
});
