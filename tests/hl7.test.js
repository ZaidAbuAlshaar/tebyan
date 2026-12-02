'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const msg = require('../src/hl7/message.js');
const { createReceiver } = require('../src/hl7/receiver.js');
const { tmpDir } = require('./helpers.js');

const AT = new Date('2026-11-26T09:30:00+03:00');
const BASE = { controlId: 'S001-2', signalId: 'S001', index: 2, total: 6, triage: 'yellow', cause: 'FIRE', etaMin: 30 };
const RAW = msg.a14(Object.assign({ at: AT }, BASE));
const EXPECTED = 'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|20261126093000||ADT^A14^ADT_A05|S001-2|P|2.5\rEVN|A14|20261126093000\rPV1|1|E|ICU\rZPA|S001|2/6|YELLOW|FIRE|30';

function setup(extra) {
  const dir = tmpDir();
  const inbox = path.join(dir, 'data', 'inbox.hl7');
  const results = [];
  const r = createReceiver(Object.assign({ inboxPath: inbox, onResult: (x) => results.push(x), now: () => AT }, extra));
  return { dir, inbox, results, r };
}
function withSeg(raw, after, seg) {
  const parts = raw.split('\r');
  parts.splice(after, 0, seg);
  return parts.join('\r');
}

test('8 hl7: a14 builds the exact message and parse round-trips every field', () => {
  assert.equal(RAW, EXPECTED);
  const m = msg.parse(RAW);
  assert.equal(m.ok, true);
  assert.deepEqual(m.segments, ['MSH', 'EVN', 'PV1', 'ZPA']);
  assert.equal(m.sendApp, 'EMS-SIM');
  assert.equal(m.sendFac, 'CIVIL-DEFENCE-SIM');
  assert.equal(m.recvApp, 'TEBYAN');
  assert.equal(m.recvFac, 'ICU-DEMO');
  assert.equal(m.time, '20261126093000');
  assert.equal(m.type, 'ADT^A14^ADT_A05');
  assert.equal(m.controlId, 'S001-2');
  assert.equal(m.version, '2.5');
  assert.deepEqual(m.zpa, { signalId: 'S001', index: 2, total: 6, triage: 'yellow', cause: 'FIRE', etaMin: 30 });
  assert.deepEqual(msg.validate(m), { ok: true, code: 'OK', reason: '' });
});

test('8 hl7: ts gives Amman wall time whatever the machine time zone', () => {
  const old = process.env.TZ;
  try {
    const a = msg.ts(AT);
    process.env.TZ = 'UTC';
    assert.equal(msg.ts(AT), a);
    assert.equal(msg.ts(AT), '20261126093000');
    process.env.TZ = 'America/New_York';
    assert.equal(msg.ts(AT), '20261126093000');
  } finally {
    if (old === undefined) delete process.env.TZ; else process.env.TZ = old;
  }
});

test('8 hl7: valid message gets MSA|AA|S001-2', () => {
  const { r } = setup();
  const a = r.handle(RAW);
  const segs = a.split('\r');
  assert.equal(segs[1], 'MSA|AA|S001-2');
  assert.ok(segs[0].includes('ACK^A14^ACK'));
  assert.ok(segs[0].includes('ACK-S001-2'));
  r.close();
});

test('8 hl7: PID segment is refused and no identity is stored or reported', () => {
  const { inbox, results, r } = setup();
  const bad = withSeg(RAW, 1, 'PID|1||123456789^^^NID||Fakename^Test');
  const a = r.handle(bad);
  const segs = a.split('\r');
  assert.ok(segs[1].startsWith('MSA|AR|'));
  assert.ok(segs[1].includes('PID'));
  const file = fs.readFileSync(inbox, 'utf8');
  assert.ok(!file.includes('123456789'));
  assert.ok(!file.includes('Fakename'));
  const rec = JSON.stringify(results);
  assert.ok(!rec.includes('123456789'));
  assert.ok(!rec.includes('Fakename'));
  assert.equal(r.stats().refused, 1);
  assert.equal(results[0].reason_code, 'IDENTITY');
  r.close();
});

test('8 hl7: unknown triage (PURPLE) is refused with the exact reason', () => {
  const { results, r } = setup();
  const a = r.handle(RAW.replace('|YELLOW|', '|PURPLE|'));
  assert.equal(a.split('\r')[1], 'MSA|AR|S001-2|لون الفرز غير معروف. تبيان لا يخمّنه.');
  assert.equal(results[0].reason_code, 'TRIAGE');
  r.close();
});

test('8 hl7: other refusals give AR with the matching code', () => {
  const mk = (o) => msg.a14(Object.assign({ at: AT }, BASE, o));
  const cases = [
    ['CAUSE', mk({ cause: 'EXPLOSION' })],
    ['ETA', mk({ etaMin: 'abc' })],
    ['INDEX', mk({ index: 7, total: 6 })],
    ['IDENTITY', withSeg(RAW, 1, 'NK1|1|X')],
    ['SEGMENT', withSeg(RAW, 1, 'ZZZ|1')],
    ['FIELD', RAW.replace('PV1|1|E|ICU', 'PV1|1|E|ICU||||text')],
    ['CONTROL_ID', mk({ controlId: 'S1 -2' })],
    ['TYPE', RAW.replace('ADT^A14^ADT_A05', 'ADT^A01')],
    ['SENDER', RAW.replace('|EMS-SIM|', '|Ahmad|')],
    ['RECEIVER', RAW.replace('|ICU-DEMO|', '|OTHER-ICU|')],
    ['SIGNAL', mk({ signalId: 'Ahmad', controlId: 'Ahmad-2' })],
    ['CONTROL_ID', mk({ controlId: 'S001-3' })]
  ];
  for (const [code, raw] of cases) {
    const { results, r } = setup();
    const a = r.handle(raw);
    assert.ok(a.split('\r')[1].startsWith('MSA|AR'), code);
    assert.equal(results[0].reason_code, code);
    assert.equal(results[0].code, 'AR');
    r.close();
  }
});

test('8 hl7: duplicates are not counted twice, also across a restart', () => {
  const dir = tmpDir();
  const inbox = path.join(dir, 'inbox.hl7');
  const res = [];
  let r = createReceiver({ inboxPath: inbox, onResult: (x) => res.push(x), now: () => AT });
  assert.ok(r.handle(RAW).includes('MSA|AA|'));
  assert.ok(r.handle(RAW).includes('MSA|AA|'));
  assert.deepEqual(res.map((x) => x.counted), [true, false]);
  const mismatch = msg.a14(Object.assign({ at: AT }, BASE, { controlId: 'S001-9' }));
  assert.ok(r.handle(mismatch).split('\r')[1].startsWith('MSA|AR|'));
  assert.equal(res[2].reason_code, 'CONTROL_ID');
  assert.equal(r.stats().counted, 1);
  assert.equal(r.stats().duplicates, 1);
  r.close();
  const seven = msg.a14(Object.assign({ at: AT }, BASE, { controlId: 'S007-1', signalId: 'S007', index: 1 }));
  r = createReceiver({ inboxPath: inbox, onResult: (x) => res.push(x), now: () => AT });
  assert.ok(r.handle(seven).includes('MSA|AA|'));
  r.close();
  r = createReceiver({ inboxPath: inbox, onResult: (x) => res.push(x), now: () => AT });
  assert.equal(r.maxSignalNumber(), 7);
  const n = res.length;
  assert.ok(r.handle(RAW).includes('MSA|AA|'));
  assert.equal(res[n].counted, false);
  assert.equal(res[n].duplicate, true);
  r.close();
});

test('8 hl7: a failing onResult gives AR and a resend can still be counted', () => {
  const dir = tmpDir();
  let boom = true;
  const res = [];
  const r = createReceiver({
    inboxPath: path.join(dir, 'i.hl7'),
    onResult: (x) => { if (boom) throw new Error('x'); res.push(x); },
    now: () => AT
  });
  assert.ok(r.handle(RAW).split('\r')[1].startsWith('MSA|AR|S001-2|'));
  boom = false;
  assert.ok(r.handle(RAW).includes('MSA|AA|'));
  assert.equal(res[0].counted, true);
  r.close();
});

test('8 hl7: inbox line is written before the ACK is returned (in-process)', () => {
  const dir = tmpDir();
  const inbox = path.join(dir, 'inbox.hl7');
  let seen = null;
  const r = createReceiver({
    inboxPath: inbox,
    onResult: () => { seen = fs.readFileSync(inbox, 'utf8'); },
    now: () => AT
  });
  r.handle(RAW);
  assert.ok(seen && seen.includes(RAW));
  r.close();
});
