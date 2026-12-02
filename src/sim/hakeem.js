'use strict';
/* Simulated Hakeem (the hospital information system) sender: a real MLLP client, counts only.
   - OR list: one SIU^S12 per booked operation (ZOR), no PID.
   - Census update: one ADT^A01 per admission and one ADT^A03 per discharge (ZCN), no PID.
   Also runs alone:
     npm run orlist                                   the scripted list for tomorrow
     npm run orlist -- --op CARDIAC,202611270800,240  your own operations (repeat --op)
     npm run census -- --admit 1 --discharge 2 */
const crypto = require('crypto');
const msg = require('../hl7/message.js');
const mllp = require('../hl7/mllp.js');
const { CLOCK } = require('./clock.js');

// The scripted OR list: four booked heart and brain operations for the day after the simulation clock (Fri 27/11).
const SCRIPT = [
  { n: 1, type: 'CARDIAC', hour: 8, minute: 0, duration_min: 240 },
  { n: 2, type: 'NEURO', hour: 8, minute: 30, duration_min: 180 },
  { n: 3, type: 'CARDIAC', hour: 10, minute: 0, duration_min: 240 },
  { n: 4, type: 'NEURO', hour: 11, minute: 0, duration_min: 180 }
];
const MAX_EVENTS = 20;

function pad(n) { return (n < 10 ? '0' : '') + n; }

// The scripted operations as { type, start: YYYYMMDDHHMM (Amman), durationMin }, for the day after `clock`.
function scriptedOps(clock) {
  const c = clock instanceof Date ? clock : CLOCK;
  const day = msg.wallStamp(c).slice(0, 8);
  const y = Number(day.slice(0, 4)), mo = Number(day.slice(4, 6)), d = Number(day.slice(6, 8));
  const next = new Date(Date.UTC(y, mo - 1, d + 1));
  const ymd = '' + next.getUTCFullYear() + pad(next.getUTCMonth() + 1) + pad(next.getUTCDate());
  return SCRIPT.map((o) => ({ type: o.type, start: ymd + pad(o.hour) + pad(o.minute), durationMin: o.duration_min }));
}

function validateOrList(list) {
  const l = list || {};
  if (!msg.LIST_ID.test(String(l.listId))) return { ok: false, reason_ar: 'رقم قائمة العمليات غير صالح.' };
  if (!Array.isArray(l.ops) || l.ops.length < 1 || l.ops.length > 20) return { ok: false, reason_ar: 'القائمة يجب أن تحمل من عملية واحدة إلى 20 عملية.' };
  for (const op of l.ops) {
    if (!op || !msg.OR_TYPES.some((t) => t.code === op.type)) return { ok: false, reason_ar: 'نوع العملية غير معروف.' };
    if (!msg.parseWall(op.start)) return { ok: false, reason_ar: 'موعد العملية غير صالح: YYYYMMDDHHMM بتوقيت عمّان.' };
    if (!Number.isInteger(op.durationMin) || op.durationMin < 30 || op.durationMin > 720) {
      return { ok: false, reason_ar: 'مدة العملية يجب أن تكون من 30 إلى 720 دقيقة.' };
    }
  }
  return { ok: true, reason_ar: '' };
}

function buildOrList({ listId, ops, at }) {
  const total = ops.length;
  return ops.map((op, k) => {
    const index = k + 1;
    const controlId = listId + '-' + index;
    return { controlId, index, raw: msg.siu({ at, controlId, listId, index, total, opType: op.type, start: op.start, durationMin: op.durationMin }) };
  });
}

function validateCensus(c) {
  c = c || {};
  if (!msg.BATCH_ID.test(String(c.batchId))) return { ok: false, reason_ar: 'رقم دفعة الإشغال غير صالح.' };
  if (![c.admit, c.discharge].every((n) => Number.isInteger(n) && n >= 0 && n <= MAX_EVENTS)) {
    return { ok: false, reason_ar: 'عدد الدخول وعدد الخروج يجب أن يكون كل منهما رقمًا صحيحًا من 0 إلى 20.' };
  }
  if (c.admit + c.discharge < 1) return { ok: false, reason_ar: 'أدخل حركة واحدة على الأقل: دخولًا أو خروجًا.' };
  return { ok: true, reason_ar: '' };
}

// Admissions first, then discharges, numbered 1..total within the batch.
function buildCensus({ batchId, admit, discharge, at }) {
  const events = [];
  for (let i = 0; i < admit; i++) events.push('ADMIT');
  for (let i = 0; i < discharge; i++) events.push('DISCHARGE');
  const total = events.length;
  return events.map((event, k) => {
    const index = k + 1;
    const controlId = batchId + '-' + index;
    return { controlId, index, event, raw: msg.adt({ at, controlId, batchId, index, total, event }) };
  });
}

async function sendBuilt(built, { port, timeoutMs }) {
  const replies = await mllp.request(built.map((b) => b.raw), { port, timeoutMs });
  return replies.map((r, i) => {
    const a = msg.parseAck(r);
    const o = { control_id: built[i].controlId, code: a.code };
    if (a.code === 'AR') o.reason_ar = a.reason;
    return o;
  });
}

function invalid(v) { const e = new Error(v.reason_ar); e.code = 'EINVAL'; e.reason_ar = v.reason_ar; return e; }

async function sendOrList(list, { port = 2575, timeoutMs = 5000, at = new Date() } = {}) {
  const v = validateOrList(list);
  if (!v.ok) throw invalid(v);
  const acks = await sendBuilt(buildOrList({ listId: list.listId, ops: list.ops, at }), { port, timeoutMs });
  return { list_id: list.listId, acks };
}

async function sendCensus(c, { port = 2575, timeoutMs = 5000, at = new Date() } = {}) {
  const v = validateCensus(c);
  if (!v.ok) throw invalid(v);
  const acks = await sendBuilt(buildCensus({ batchId: c.batchId, admit: c.admit, discharge: c.discharge, at }), { port, timeoutMs });
  return { batch_id: c.batchId, acks };
}

// Command-line ids have 6 digits, so they never collide with the server's L001/C001 numbering or move it.
function cliId(prefix) { return prefix + String(crypto.randomInt(100000, 1000000)); }

function cli(argv) {
  const usage = (m) => { process.stderr.write(m + '\n'); process.exit(2); };
  const mode = argv[0];
  if (mode !== 'orlist' && mode !== 'census') usage('الاستخدام: hakeem.js orlist [--op TYPE,YYYYMMDDHHMM,MIN]... | hakeem.js census --admit N --discharge N  (--port, --list, --batch)');
  const known = mode === 'orlist' ? ['--op', '--port', '--list'] : ['--admit', '--discharge', '--port', '--batch'];
  const o = { port: 2575, admit: 0, discharge: 0, ops: [], list: undefined, batch: undefined };
  for (let i = 1; i < argv.length; i += 2) {
    const k = argv[i], val = argv[i + 1];
    if (!known.includes(k)) usage('خيار غير معروف. الخيارات: ' + known.join(' '));
    if (val === undefined) usage('الخيار ' + k + ' يحتاج قيمة.');
    if (k === '--op') {
      const p = /^([A-Z]+),(\d{12}),(\d{1,4})$/.exec(val);
      if (!p) usage('العملية تُكتب TYPE,YYYYMMDDHHMM,MIN مثل CARDIAC,202611270800,240');
      o.ops.push({ type: p[1], start: p[2], durationMin: Number(p[3]) });
    } else if (k === '--list' || k === '--batch') {
      o[k.slice(2)] = val;
    } else {
      if (!/^\d+$/.test(val)) usage('القيمة يجب أن تكون رقمًا صحيحًا: ' + k);
      o[k.slice(2)] = Number(val);
    }
  }
  if (!(o.port >= 1 && o.port <= 65535)) usage('رقم المنفذ غير صالح.');
  const at = new Date();
  let job;
  if (mode === 'orlist') {
    const list = { listId: o.list || cliId('L'), ops: o.ops.length ? o.ops : scriptedOps(CLOCK) };
    const v = validateOrList(list);
    if (!v.ok) usage(v.reason_ar);
    job = sendOrList(list, { port: o.port, at });
  } else {
    const c = { batchId: o.batch || cliId('C'), admit: o.admit, discharge: o.discharge };
    const v = validateCensus(c);
    if (!v.ok) usage(v.reason_ar);
    job = sendCensus(c, { port: o.port, at });
  }
  job.then((r) => {
    let aa = 0;
    for (const a of r.acks) {
      if (a.code === 'AA') aa++;
      process.stdout.write(a.control_id + '  ' + a.code + (a.reason_ar ? '  ' + a.reason_ar : '') + '\n');
    }
    process.stdout.write('AA: ' + aa + ' of ' + r.acks.length + '\n');
    process.exitCode = aa === r.acks.length ? 0 : 1;
  }, (e) => {
    if (e.code === 'ECONNREFUSED') {
      process.stderr.write('connection refused (127.0.0.1:' + o.port + ') · تعذّر الاتصال: خط حكيم مقطوع أو تبيان لا يعمل.\n');
    } else process.stderr.write(String(e.message) + '\n');
    process.exitCode = 3;
  });
}

module.exports = {
  SCRIPT, scriptedOps, validateOrList, buildOrList, sendOrList, validateCensus, buildCensus, sendCensus
};

if (require.main === module) cli(process.argv.slice(2));
