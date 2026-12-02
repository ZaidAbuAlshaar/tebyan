'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const mllp = require('../src/hl7/mllp.js');
const msg = require('../src/hl7/message.js');
const { createReceiver } = require('../src/hl7/receiver.js');
const { tmpDir, freePort } = require('./helpers.js');

test('8 hl7: MLLP framing round-trips ASCII and Arabic, split, joined and noisy', () => {
  for (const text of ['MSH|abc\rZPA|x', 'MSH|رسالة عربية\rZPA|حريق']) {
    const f = mllp.frame(text);
    assert.deepEqual(new mllp.Deframer().push(f), [text]);
    const d = new mllp.Deframer();
    const got = [];
    for (let i = 0; i < f.length; i++) got.push(...d.push(f.subarray(i, i + 1)));
    assert.deepEqual(got, [text]);
  }
  const a = mllp.frame('one'), b = mllp.frame('ثاني');
  assert.deepEqual(new mllp.Deframer().push(Buffer.concat([a, b])), ['one', 'ثاني']);
  assert.deepEqual(new mllp.Deframer().push(Buffer.concat([Buffer.from('garbage\r\n'), a])), ['one']);
  const big = Buffer.concat([Buffer.from([mllp.VT]), Buffer.alloc(mllp.MAX_FRAME + 10, 0x61)]);
  assert.throws(() => new mllp.Deframer().push(big), /frame too large/);
});

test('8 hl7: inbox holds the message by the time the ACK arrives over TCP', async () => {
  const dir = tmpDir();
  const inbox = path.join(dir, 'inbox.hl7');
  const r = createReceiver({ inboxPath: inbox });
  const l = await mllp.listen({ port: 0, handle: r.handle });
  try {
    const raw = msg.a14({ at: new Date(), controlId: 'S002-1', signalId: 'S002', index: 1, total: 1, triage: 'red', cause: 'RTA', etaMin: 15 });
    const [ackText] = await mllp.request([raw], { port: l.port });
    assert.equal(msg.parseAck(ackText).code, 'AA');
    assert.ok(fs.readFileSync(inbox, 'utf8').includes(raw));
  } finally { await l.close(); r.close(); }
});

test('rule 3: the listener binds to 127.0.0.1 only', async () => {
  const l = await mllp.listen({ port: 0, handle: () => 'x' });
  try {
    assert.equal(l.address(), '127.0.0.1');
    assert.ok(l.port > 0);
  } finally { await l.close(); }
});

test('8 hl7: after close(), request() is refused', { timeout: 15000 }, async () => {
  const l = await mllp.listen({ port: 0, handle: () => 'x' });
  const port = l.port;
  await l.close();
  await assert.rejects(mllp.request(['MSH|x'], { port }), (e) => e.code === 'ECONNREFUSED');
});
