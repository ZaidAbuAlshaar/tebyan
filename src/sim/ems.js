'use strict';
const crypto = require('crypto');
const msg = require('../hl7/message.js');
const mllp = require('../hl7/mllp.js');

function validateCall(c) {
  c = c || {};
  const counts = [c.red, c.yellow, c.green];
  if (!counts.every((n) => Number.isInteger(n) && n >= 0 && n <= 60)) {
    return { ok: false, reason_ar: 'عدد المرضى لكل لون يجب أن يكون رقمًا صحيحًا من 0 إلى 60.' };
  }
  if (counts[0] + counts[1] + counts[2] < 1) return { ok: false, reason_ar: 'أدخل مريضًا واحدًا على الأقل.' };
  if (!msg.SIGNAL_ID.test(String(c.signalId))) return { ok: false, reason_ar: 'رقم الإشارة غير صالح.' };
  if (!msg.CAUSES.some((x) => x.code === c.cause)) return { ok: false, reason_ar: 'سبب الحادث غير معروف.' };
  if (![15, 30, 45, 60].includes(c.etaMin)) return { ok: false, reason_ar: 'وقت الوصول يجب أن يكون 15 أو 30 أو 45 أو 60 دقيقة.' };
  return { ok: true, reason_ar: '' };
}

function buildPrealert({ signalId, red, yellow, green, cause, etaMin, at }) {
  const order = [];
  for (let i = 0; i < red; i++) order.push('red');
  for (let i = 0; i < yellow; i++) order.push('yellow');
  for (let i = 0; i < green; i++) order.push('green');
  const total = order.length;
  return order.map((triage, k) => {
    const index = k + 1;
    const controlId = signalId + '-' + index;
    return { controlId, triage, index, raw: msg.a14({ at, controlId, signalId, index, total, triage, cause, etaMin }) };
  });
}

// Fix plan §6: cancel a call (CANCEL), or cancel it because a corrected call follows (UPDATE + the new signal id).
function buildCancel({ signalId, reason, replacedBy, at }) {
  return { controlId: signalId + '-X', raw: msg.a27({ at: at || new Date(), signalId, reason, replacedBy }) };
}
async function sendCancel(o, { port = 2575, timeoutMs = 5000, at = new Date() } = {}) {
  if (!msg.SIGNAL_ID.test(String(o.signalId)) || msg.CANCEL_REASONS.indexOf(o.reason) < 0 ||
      (o.reason === 'UPDATE' && !msg.SIGNAL_ID.test(String(o.replacedBy)))) {
    const e = new Error('bad cancel'); e.code = 'EINVAL'; throw e;
  }
  const built = buildCancel(Object.assign({}, o, { at }));
  const replies = await mllp.request([built.raw], { port, timeoutMs });
  const a = msg.parseAck(replies[0]);
  const ack = { control_id: built.controlId, code: a.code };
  if (a.code === 'AR') ack.reason_ar = a.reason;
  return { signal_id: o.signalId, ack };
}

function defaultSignalId(at) {
  return 'EMS-' + msg.ts(at).slice(2) + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
}

async function sendPrealert(call, { port = 2575, timeoutMs = 5000, at = new Date() } = {}) {
  const v = validateCall(call);
  if (!v.ok) { const e = new Error(v.reason_ar); e.code = 'EINVAL'; e.reason_ar = v.reason_ar; throw e; }
  const built = buildPrealert(Object.assign({}, call, { at }));
  const replies = await mllp.request(built.map((b) => b.raw), { port, timeoutMs });
  const acks = replies.map((r, i) => {
    const a = msg.parseAck(r);
    const o = { control_id: built[i].controlId, code: a.code };
    if (a.code === 'AR') o.reason_ar = a.reason;
    return o;
  });
  return { signal_id: call.signalId, acks };
}

function cli(argv) {
  const usage = (m) => { process.stderr.write(m + '\n'); process.exit(2); };
  const o = { red: 0, yellow: 0, green: 0, cause: undefined, eta: undefined, port: 2575, signal: undefined };
  const known = ['--red', '--yellow', '--green', '--cause', '--eta', '--port', '--signal'];
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i], val = argv[i + 1];
    if (!known.includes(k)) usage('خيار غير معروف. الخيارات: --red --yellow --green --cause --eta --port --signal');
    if (val === undefined) usage('الخيار ' + k + ' يحتاج قيمة.');
    const key = k.slice(2);
    if (['red', 'yellow', 'green', 'eta', 'port'].includes(key)) {
      if (!/^\d+$/.test(val)) usage('القيمة يجب أن تكون رقمًا صحيحًا: ' + k);
      o[key] = Number(val);
    } else o[key] = val;
  }
  if (!(o.port >= 1 && o.port <= 65535)) usage('رقم المنفذ غير صالح.');
  const at = new Date();
  const call = { signalId: o.signal || defaultSignalId(at), red: o.red, yellow: o.yellow, green: o.green, cause: o.cause, etaMin: o.eta };
  const v = validateCall(call);
  if (!v.ok) usage(v.reason_ar);
  sendPrealert(call, { port: o.port, at }).then((r) => {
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

module.exports = { validateCall, buildPrealert, sendPrealert, buildCancel, sendCancel, defaultSignalId };

if (require.main === module) cli(process.argv.slice(2));
