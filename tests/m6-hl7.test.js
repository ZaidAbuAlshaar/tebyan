'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const msg = require('../src/hl7/message.js');
const mllp = require('../src/hl7/mllp.js');
const hakeem = require('../src/sim/hakeem.js');
const { createReceiver } = require('../src/hl7/receiver.js');
const { tmpDir, freePort } = require('./helpers.js');

const ROOT = path.resolve(__dirname, '..');
const AT = new Date('2026-11-26T09:30:00+03:00');
const OR = { controlId: 'L001-1', listId: 'L001', index: 1, total: 4, opType: 'CARDIAC', start: '202611270800', durationMin: 240 };
const SIU = msg.siu(Object.assign({ at: AT }, OR));
const SIU_EXPECTED = 'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|20261126093000||SIU^S12^SIU_S12|L001-1|P|2.5\rZOR|L001|1/4|CARDIAC|202611270800|240';
const ADM = { controlId: 'C001-1', batchId: 'C001', index: 1, total: 3, event: 'ADMIT' };
const A01 = msg.adt(Object.assign({ at: AT }, ADM));
const A01_EXPECTED = 'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|20261126093000||ADT^A01^ADT_A01|C001-1|P|2.5\rEVN|A01|20261126093000\rPV1|1|I|ICU\rZCN|C001|1/3|ADMIT';
const A03 = msg.adt(Object.assign({ at: AT }, ADM, { controlId: 'C001-2', index: 2, event: 'DISCHARGE' }));
const A03_EXPECTED = 'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|20261126093000||ADT^A03^ADT_A03|C001-2|P|2.5\rEVN|A03|20261126093000\rPV1|1|I|ICU\rZCN|C001|2/3|DISCHARGE';
const A14 = msg.a14({ at: AT, controlId: 'S001-1', signalId: 'S001', index: 1, total: 1, triage: 'red', cause: 'FIRE', etaMin: 30 });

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
const siu = (o) => msg.siu(Object.assign({ at: AT }, OR, o));
const adt = (o) => msg.adt(Object.assign({ at: AT }, ADM, o));
const msa = (ack) => ack.split('\r')[1];

test('M6 hl7: SIU^S12 builds the exact message and parses back field by field', () => {
  assert.equal(SIU, SIU_EXPECTED);
  const m = msg.parse(SIU);
  assert.equal(m.ok, true);
  assert.deepEqual(m.segments, ['MSH', 'ZOR']);
  assert.equal(m.sendApp, 'HAKEEM-SIM');
  assert.equal(m.sendFac, 'EHS-SIM');
  assert.equal(m.recvApp, 'TEBYAN');
  assert.equal(m.recvFac, 'ICU-DEMO');
  assert.equal(m.type, 'SIU^S12^SIU_S12');
  assert.equal(m.controlId, 'L001-1');
  assert.deepEqual(m.zor, { listId: 'L001', index: 1, total: 4, opType: 'CARDIAC', start: '202611270800', durationMin: 240 });
  assert.equal(m.zpa, undefined);
  assert.equal(msg.kindOf(m.type), 'orlist');
  assert.deepEqual(msg.validate(m), { ok: true, code: 'OK', reason: '' });
  // ZOR-4 is Amman wall time, whatever the machine's zone
  assert.equal(msg.parseWall('202611270800').toISOString(), '2026-11-27T05:00:00.000Z');
  assert.equal(msg.wallStamp(new Date('2026-11-27T08:00:00+03:00')), '202611270800');
  for (const bad of ['202611310800', '202602300800', '202611272400', '202611270860', '2026112708', 'x']) assert.equal(msg.parseWall(bad), null, bad);
});

test('M6 hl7: ADT^A01 and ADT^A03 build exactly and parse back field by field', () => {
  assert.equal(A01, A01_EXPECTED);
  assert.equal(A03, A03_EXPECTED);
  for (const [raw, event, type] of [[A01, 'ADMIT', 'ADT^A01^ADT_A01'], [A03, 'DISCHARGE', 'ADT^A03^ADT_A03']]) {
    const m = msg.parse(raw);
    assert.deepEqual(m.segments, ['MSH', 'EVN', 'PV1', 'ZCN']);
    assert.equal(m.type, type);
    assert.equal(m.zcn.batchId, 'C001');
    assert.equal(m.zcn.total, 3);
    assert.equal(m.zcn.event, event);
    assert.equal(msg.kindOf(m.type), 'census');
    assert.equal(msg.censusEventOf(m.type), event);
    assert.deepEqual(msg.validate(m), { ok: true, code: 'OK', reason: '' });
  }
});

test('M6 hl7: valid OR and census messages get AA, each with its own ACK type', () => {
  const { results, r } = setup();
  for (const [raw, id, ackType] of [[SIU, 'L001-1', 'ACK^S12^ACK'], [A01, 'C001-1', 'ACK^A01^ACK'], [A03, 'C001-2', 'ACK^A03^ACK'], [A14, 'S001-1', 'ACK^A14^ACK']]) {
    const a = r.handle(raw);
    assert.equal(msa(a), 'MSA|AA|' + id);
    assert.ok(a.split('\r')[0].includes(ackType), ackType);
  }
  assert.deepEqual(results.map((x) => x.kind), ['orlist', 'census', 'census', 'prealert']);
  assert.deepEqual([results[0].listId, results[0].index, results[0].total, results[0].opType, results[0].start, results[0].durationMin],
    ['L001', 1, 4, 'CARDIAC', '202611270800', 240]);
  assert.deepEqual([results[1].batchId, results[1].event, results[2].event], ['C001', 'ADMIT', 'DISCHARGE']);
  assert.equal(results[0].triage, undefined);
  r.close();
});

test('M6 hl7: identity segments are refused in every kind, and none of their data is stored or reported', () => {
  for (const raw of [SIU, A01, A03]) {
    for (const seg of ['PID|1||123456789^^^NID||Fakename^Test', 'NK1|1|Fakename', 'GT1|1|Fakename', 'IN1|1|Fakename', 'DG1|1|Fakename', 'OBX|1|Fakename']) {
      const { inbox, results, r } = setup();
      const a = r.handle(withSeg(raw, 1, seg));
      assert.ok(msa(a).startsWith('MSA|AR|'), seg);
      assert.ok(msa(a).includes(seg.slice(0, 3)), seg);
      assert.equal(results[0].reason_code, 'IDENTITY');
      const file = fs.existsSync(inbox) ? fs.readFileSync(inbox, 'utf8') : '';
      assert.ok(!file.includes('Fakename') && !file.includes('123456789'));
      assert.ok(!JSON.stringify(results).includes('Fakename') && !JSON.stringify(results).includes('123456789'));
      r.close();
    }
  }
});

test('M6 hl7: a sender is valid only for its own kinds', () => {
  const EMS = 'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|';
  const HAK = 'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|';
  const cases = [
    [SIU.replace(HAK, EMS), 'جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل (MSH-3/MSH-4).'],
    [A01.replace(HAK, EMS), 'جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل (MSH-3/MSH-4).'],
    [A03.replace(HAK, EMS), 'جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل (MSH-3/MSH-4).'],
    [A14.replace(EMS, HAK), 'جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل (MSH-3/MSH-4).'],
    [SIU.replace('|HAKEEM-SIM|', '|Ahmad|'), 'جهة الإرسال غير معروفة (MSH-3/MSH-4). تبيان يقبل التنبيهات من جهات مسجّلة فقط.'],
    [A01.replace('|EHS-SIM|', '|OTHER-HOSPITAL|'), 'جهة الإرسال غير معروفة (MSH-3/MSH-4). تبيان يقبل التنبيهات من جهات مسجّلة فقط.']
  ];
  for (const [raw, reason] of cases) {
    const { results, r } = setup();
    assert.ok(msa(r.handle(raw)).startsWith('MSA|AR|'));
    assert.equal(results[0].reason_code, 'SENDER');
    assert.equal(results[0].reason_ar, reason);
    r.close();
  }
});

test('M6 hl7: ZCN must match the message type, and an unknown event or operation type is never guessed', () => {
  const cases = [
    ['EVENT', adt({ event: 'DISCHARGE' }).replace('ADT^A03^ADT_A03', 'ADT^A01^ADT_A01').replace('EVN|A03|', 'EVN|A01|'),
      'حركة الإشغال (ZCN-3) لا تطابق نوع الرسالة: ADT^A01 للدخول وADT^A03 للخروج.'],
    ['EVENT', A03.replace('|DISCHARGE', '|ADMIT'), 'حركة الإشغال (ZCN-3) لا تطابق نوع الرسالة: ADT^A01 للدخول وADT^A03 للخروج.'],
    ['EVENT', A01.replace('|ADMIT', '|TRANSFER'), 'حركة الإشغال (ZCN-3) غير معروفة. تبيان لا يخمّنها.'],
    ['OP_TYPE', siu({ opType: 'ORTHO' }), 'نوع العملية غير معروف. تبيان لا يخمّنه.'],
    ['OP_TYPE', siu({ opType: 'cardiac' }), 'نوع العملية غير معروف. تبيان لا يخمّنه.']
  ];
  for (const [code, raw, reason] of cases) {
    const { results, r } = setup();
    const a = r.handle(raw);
    assert.ok(msa(a).startsWith('MSA|AR|'), code);
    assert.equal(results[0].reason_code, code);
    assert.equal(results[0].reason_ar, reason);
    r.close();
  }
});

test('M6 hl7: other refusals give AR with the matching code', () => {
  const OUT_72 = 'موعد العملية خارج الساعات الـ 72 القادمة.';
  const cases = [
    ['START', siu({ start: '202611260900' }), OUT_72],                       // before the clock
    ['START', siu({ start: '202611260930' }), OUT_72],                       // exactly the clock: not after it
    ['START', siu({ start: '202611290931' }), OUT_72],                       // 72 h and 1 minute ahead
    ['START', siu({ start: '202611310800' }), 'موعد العملية (ZOR-4) غير صالح.'],
    ['DURATION', siu({ durationMin: 29 })], ['DURATION', siu({ durationMin: 721 })], ['DURATION', siu({ durationMin: 'x' })],
    ['INDEX', siu({ index: 5, total: 4, controlId: 'L001-5' })], ['INDEX', siu({ index: 1, total: 21 })],
    ['LIST', siu({ listId: 'X001', controlId: 'X001-1' })], ['LIST', siu({ listId: 'L01', controlId: 'L01-1' })],
    ['CONTROL_ID', siu({ controlId: 'L001-2' })],
    ['FIELD', SIU + '|free text'],
    ['SEGMENT', withSeg(SIU, 1, 'EVN|S12|20261126093000')],
    ['SEGMENT', withSeg(SIU, 1, 'PV1|1|I|ICU')],
    ['NO_ZOR', SIU.split('\r')[0]],
    ['TYPE', SIU.replace('SIU^S12^SIU_S12', 'SIU^S12')],
    ['TYPE', A01.replace('ADT^A01^ADT_A01', 'ADT^A01')],
    ['TYPE', A01.replace('ADT^A01^ADT_A01', 'ADT^A08^ADT_A01')],
    ['NO_ZCN', A01.split('\r').slice(0, 3).join('\r')],
    ['SEGMENT', A01.replace('\rPV1|1|I|ICU', ''), 'مقطع ناقص (PV1).'],
    ['SEGMENT', A01.replace('\rEVN|A01|20261126093000', ''), 'مقطع ناقص (EVN).'],
    ['SEGMENT', withSeg(A01, 3, 'ZPA|S001|1/1|RED|FIRE|30')],
    ['BATCH', adt({ batchId: 'D001', controlId: 'D001-1' })],
    ['INDEX', adt({ index: 41, total: 41, controlId: 'C001-41' })], ['INDEX', adt({ index: 4, total: 3, controlId: 'C001-4' })],
    ['CONTROL_ID', adt({ controlId: 'C002-1' })],
    ['FIELD', A01.replace('EVN|A01|', 'EVN|A14|')],
    ['FIELD', A01 + '|note'],
    ['RECEIVER', A01.replace('|ICU-DEMO|', '|OTHER-ICU|')]
  ];
  for (const [code, raw, reason] of cases) {
    const { inbox, results, r } = setup();
    const a = r.handle(raw);
    assert.ok(msa(a).startsWith('MSA|AR'), code + ': ' + msa(a));
    assert.equal(results[0].reason_code, code, raw.replace(/\r/g, ' / '));
    assert.equal(results[0].code, 'AR');
    if (reason) assert.equal(results[0].reason_ar, reason);
    assert.match(results[0].reason_ar, /[؀-ۿ]/);
    assert.ok(!fs.existsSync(inbox) || fs.readFileSync(inbox, 'utf8') === '', 'a refused message is never stored');
    r.close();
  }
  // the edge of the window is inside it
  const { r } = setup();
  assert.equal(msa(r.handle(siu({ start: '202611290930' }))), 'MSA|AA|L001-1');
  r.close();
});

test('M6 hl7: the OR window follows the simulation clock the receiver is given', () => {
  const later = setup({ clock: () => new Date('2026-11-28T09:30:00+03:00') });
  later.r.handle(SIU);
  assert.equal(later.results[0].reason_code, 'START');
  later.r.close();
  const fixed = setup();
  assert.equal(msa(fixed.r.handle(SIU)), 'MSA|AA|L001-1');
  fixed.r.close();
});

test('M6 hl7: resends are not counted twice, in every kind, and ids are rebuilt from the inbox after a restart', () => {
  const dir = tmpDir();
  const inbox = path.join(dir, 'inbox.hl7');
  const res = [];
  let r = createReceiver({ inboxPath: inbox, onResult: (x) => res.push(x), now: () => AT });
  const L2 = siu({ listId: 'L002', controlId: 'L002-1' });
  const C7 = adt({ batchId: 'C007', controlId: 'C007-1' });
  const BIG = siu({ listId: 'L483920', controlId: 'L483920-1' });
  for (const raw of [SIU, SIU, A01, A01, L2, C7, BIG]) assert.ok(r.handle(raw).includes('MSA|AA|'));
  assert.deepEqual(res.map((x) => x.counted), [true, false, true, false, true, true, true]);
  assert.equal(r.stats().counted, 5);
  assert.equal(r.stats().duplicates, 2);
  assert.equal(r.maxNumber('L'), 2, 'a 6-digit simulator id does not move the server numbering');
  assert.equal(r.maxNumber('C'), 7);
  r.close();
  r = createReceiver({ inboxPath: inbox, onResult: (x) => res.push(x), now: () => AT });
  assert.equal(r.maxNumber('L'), 2);
  assert.equal(r.maxNumber('C'), 7);
  assert.equal(r.maxNumber('S'), 0);
  assert.equal(r.maxSignalNumber(), 0);
  const n = res.length;
  for (const raw of [SIU, A01, L2, BIG]) assert.ok(r.handle(raw).includes('MSA|AA|'));
  assert.deepEqual(res.slice(n).map((x) => x.duplicate), [true, true, true, true]);
  r.close();
});

test('M6 sim: the scripted OR list is four operations on the day after the clock', () => {
  assert.deepEqual(hakeem.scriptedOps(AT), [
    { type: 'CARDIAC', start: '202611270800', durationMin: 240 },
    { type: 'NEURO', start: '202611270830', durationMin: 180 },
    { type: 'CARDIAC', start: '202611271000', durationMin: 240 },
    { type: 'NEURO', start: '202611271100', durationMin: 180 }
  ]);
  // month rollover
  assert.equal(hakeem.scriptedOps(new Date('2026-11-30T09:30:00+03:00'))[0].start, '202612010800');
});

async function withListener(fn) {
  const seen = [];
  const r = createReceiver({ inboxPath: path.join(tmpDir(), 'inbox.hl7'), onResult: (x) => seen.push(x) });
  const l = await mllp.listen({ port: 0, handle: r.handle });
  try { await fn({ r, l, seen }); } finally { await l.close(); r.close(); }
}

test('M6 sim: the Hakeem simulator sends a list and a census batch over MLLP, all AA, counted once', { timeout: 15000 }, async () => {
  await withListener(async ({ r, l, seen }) => {
    const list = { listId: 'L001', ops: hakeem.scriptedOps(AT) };
    const res = await hakeem.sendOrList(list, { port: l.port });
    assert.equal(res.list_id, 'L001');
    assert.deepEqual(res.acks.map((a) => [a.control_id, a.code]), [['L001-1', 'AA'], ['L001-2', 'AA'], ['L001-3', 'AA'], ['L001-4', 'AA']]);
    assert.deepEqual(seen.map((s) => s.opType), ['CARDIAC', 'NEURO', 'CARDIAC', 'NEURO']);
    const c = await hakeem.sendCensus({ batchId: 'C001', admit: 1, discharge: 2 }, { port: l.port });
    assert.equal(c.batch_id, 'C001');
    assert.ok(c.acks.every((a) => a.code === 'AA'));
    assert.deepEqual(seen.slice(4).map((s) => [s.type, s.event, s.index, s.total]),
      [['ADT^A01^ADT_A01', 'ADMIT', 1, 3], ['ADT^A03^ADT_A03', 'DISCHARGE', 2, 3], ['ADT^A03^ADT_A03', 'DISCHARGE', 3, 3]]);
    assert.equal(r.stats().counted, 7);
    const again = await hakeem.sendOrList(list, { port: l.port });
    assert.ok(again.acks.every((a) => a.code === 'AA'));
    assert.equal(r.stats().counted, 7);
  });
  const port = await freePort();
  await assert.rejects(hakeem.sendCensus({ batchId: 'C001', admit: 1, discharge: 0 }, { port }), (e) => e.code === 'ECONNREFUSED');
});

test('M6 sim: bad input is refused before sending, with an Arabic reason', async () => {
  const ops = hakeem.scriptedOps(AT);
  const badLists = [
    { listId: 'X1', ops }, { listId: 'L001', ops: [] }, { listId: 'L001', ops: new Array(21).fill(ops[0]) },
    { listId: 'L001', ops: [Object.assign({}, ops[0], { type: 'ORTHO' })] },
    { listId: 'L001', ops: [Object.assign({}, ops[0], { start: '20261127' })] },
    { listId: 'L001', ops: [Object.assign({}, ops[0], { durationMin: 20 })] }
  ];
  for (const l of badLists) {
    const v = hakeem.validateOrList(l);
    assert.equal(v.ok, false);
    assert.match(v.reason_ar, /[؀-ۿ]/);
  }
  const badCensus = [
    { batchId: 'X1', admit: 1, discharge: 0 }, { batchId: 'C001', admit: 0, discharge: 0 }, { batchId: 'C001', admit: 21, discharge: 0 },
    { batchId: 'C001', admit: 1.5, discharge: 0 }, { batchId: 'C001', admit: '1', discharge: 0 }, { batchId: 'C001', admit: -1, discharge: 2 }
  ];
  for (const c of badCensus) {
    const v = hakeem.validateCensus(c);
    assert.equal(v.ok, false);
    assert.match(v.reason_ar, /[؀-ۿ]/);
  }
  await assert.rejects(hakeem.sendCensus(badCensus[1], { port: 1 }), (e) => e.code === 'EINVAL');
  assert.equal(hakeem.validateOrList({ listId: 'L001', ops }).ok, true);
  assert.equal(hakeem.validateCensus({ batchId: 'C001', admit: 1, discharge: 2 }).ok, true);
});

function run(args) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, ['src/sim/hakeem.js', ...args], { cwd: ROOT });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => resolve({ code, out, err }));
  });
}

test('M6 sim: Hakeem CLI exit codes (npm run orlist / npm run census)', { timeout: 30000 }, async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.orlist, 'node src/sim/hakeem.js orlist');
  assert.equal(pkg.scripts.census, 'node src/sim/hakeem.js census');
  await withListener(async ({ l, seen }) => {
    const list = await run(['orlist', '--port', String(l.port)]);
    assert.equal(list.code, 0, list.err);
    assert.match(list.out, /AA: 4 of 4/);
    const custom = await run(['orlist', '--op', 'NEURO,202611271300,120', '--port', String(l.port), '--list', 'L900001']);
    assert.equal(custom.code, 0, custom.err);
    assert.match(custom.out, /L900001-1  AA/);
    const census = await run(['census', '--admit', '1', '--discharge', '2', '--port', String(l.port)]);
    assert.equal(census.code, 0, census.err);
    assert.match(census.out, /AA: 3 of 3/);
    assert.ok(seen.every((s) => s.code === 'AA'));
    const late = await run(['orlist', '--op', 'CARDIAC,202612050800,240', '--port', String(l.port)]);
    assert.equal(late.code, 1, 'a refused message gives exit code 1');
    assert.ok(late.out.includes('AR'));
  });
  for (const args of [[], ['transfer'], ['census', '--admit', 'x'], ['census', '--note', 'Ahmad'], ['census'], ['orlist', '--op', 'CARDIAC'], ['census', '--admit', '1', '--batch', 'Ahmad']]) {
    const bad = await run(args);
    assert.equal(bad.code, 2, args.join(' '));
    assert.match(bad.err, /[؀-ۿ]/);
    assert.ok(!bad.err.includes('Ahmad'));
  }
  const port = await freePort();
  const closed = await run(['census', '--admit', '1', '--port', String(port)]);
  assert.equal(closed.code, 3);
  assert.ok(closed.err.includes('connection refused'));
});
