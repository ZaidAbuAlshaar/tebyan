'use strict';
/* Tebyan HL7 v2 layer. Counts only: no names, IDs or free text.
   Three kinds of message, each from its own registered sender:
     prealert  ADT^A14 + ZPA          from EMS-SIM / CIVIL-DEFENCE-SIM  (one per reported patient)
     orlist    SIU^S12 + ZOR          from HAKEEM-SIM / EHS-SIM         (one per booked operation)
     census    ADT^A01 / ADT^A03 + ZCN from HAKEEM-SIM / EHS-SIM        (one per admission or discharge)
   and, fix plan §6, the cancel of a pre-alert:
     prealert_cancel  ADT^A27^ADT_A21 + ZPC  from EMS-SIM / CIVIL-DEFENCE-SIM  (one per call: ZPC|signal|CANCEL or UPDATE|new signal) */
const { TZ_OFFSET_MIN } = require('../engine/engine.js');
const { CLOCK } = require('../sim/clock.js');

const SEG = '\r';
const TRIAGES = ['red', 'yellow', 'green'];
const TRIAGE_CODE = { red: 'RED', yellow: 'YELLOW', green: 'GREEN' };
const CODE_TRIAGE = { RED: 'red', YELLOW: 'yellow', GREEN: 'green' };
const IDENTITY_SEGMENTS = ['PID', 'NK1', 'GT1', 'IN1', 'DG1', 'OBX'];
const ALLOWED_SEGMENTS = ['MSH', 'EVN', 'PV1', 'ZPA'];
const ALL_SEGMENTS = ['MSH', 'EVN', 'PV1', 'ZPA', 'ZOR', 'ZCN', 'ZPC'];
// Why a pre-alert is cancelled: withdrawn, or replaced by a corrected call (ZPC-3 names the new signal).
const CANCEL_REASONS = ['CANCEL', 'UPDATE'];
const CAUSES = [
  { code: 'FIRE', label_ar: 'حريق' },
  { code: 'RTA', label_ar: 'حادث سير' },
  { code: 'COLLAPSE', label_ar: 'انهيار مبنى' },
  { code: 'HAZMAT', label_ar: 'مواد خطرة' },
  { code: 'OTHER', label_ar: 'غير ذلك' }
];
const ETAS = [
  { min: 15, label_ar: '15 دقيقة' },
  { min: 30, label_ar: '30 دقيقة' },
  { min: 45, label_ar: '45 دقيقة' },
  { min: 60, label_ar: 'ساعة أو أكثر' }
];
// Operation types on an OR list. q_key names the ICU probability in config/m6.json.
const OR_TYPES = [
  { code: 'CARDIAC', label_ar: 'عملية قلب', q_key: 'qCardiac' },
  { code: 'NEURO', label_ar: 'عملية دماغ', q_key: 'qNeuro' }
];
const CENSUS_EVENTS = ['ADMIT', 'DISCHARGE'];
const SAFE_ID = /^[A-Za-z0-9_.-]{1,40}$/;
const EMS_SENDER = { app: 'EMS-SIM', fac: 'CIVIL-DEFENCE-SIM' };
const HAKEEM_SENDER = { app: 'HAKEEM-SIM', fac: 'EHS-SIM' };
const SENDERS = [EMS_SENDER];
const ALL_SENDERS = [EMS_SENDER, HAKEEM_SENDER];
const RECEIVER = { app: 'TEBYAN', fac: 'ICU-DEMO' };
const SIGNAL_ID = /^(S\d{3,6}|EMS-\d{12}-[0-9A-F]{4})$/;
const LIST_ID = /^L\d{3,6}$/;
const BATCH_ID = /^C\d{3,6}$/;
const SAFE_APP = /^[A-Za-z0-9_.-]{0,40}$/;
const OR_WINDOW_MIN = 72 * 60;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// What each kind may carry: its exact MSH-9 values, its segments, its sender, and the EVN-1 it allows.
const KIND_RULES = {
  prealert: { segments: ['MSH', 'EVN', 'PV1', 'ZPA'], senders: [EMS_SENDER] },
  orlist: { segments: ['MSH', 'ZOR'], senders: [HAKEEM_SENDER] },
  census: { segments: ['MSH', 'EVN', 'PV1', 'ZCN'], senders: [HAKEEM_SENDER] },
  prealert_cancel: { segments: ['MSH', 'EVN', 'PV1', 'ZPC'], senders: [EMS_SENDER] }
};

function pad(n) { return (n < 10 ? '0' : '') + n; }

// YYYYMMDDHHMMSS in Asia/Amman wall time, whatever the machine's time zone.
function ts(d) {
  const x = new Date(d.getTime() + TZ_OFFSET_MIN * 60000);
  return '' + x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) +
    pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + pad(x.getUTCSeconds());
}
// YYYYMMDDHHMM, Amman wall time: the operation start in ZOR-4.
function wallStamp(d) { return ts(d).slice(0, 12); }
// The instant for a YYYYMMDDHHMM Amman wall time, or null if it is not a real date and time.
function parseWall(s) {
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = Number(m[4]), mi = Number(m[5]);
  if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59) return null;
  const utc = Date.UTC(y, mo - 1, d, h, mi);
  const back = new Date(utc);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  return new Date(utc - TZ_OFFSET_MIN * 60000);
}

// The kind for an MSH-9 value, or null. A14 keeps its milestone-2 rule (structure optional);
// the milestone-6 kinds must carry the exact message structure.
function kindOf(type) {
  const t = String(type || '');
  if (/^ADT\^A14(\^ADT_A05)?$/.test(t)) return 'prealert';
  if (t === 'SIU^S12^SIU_S12') return 'orlist';
  if (t === 'ADT^A01^ADT_A01' || t === 'ADT^A03^ADT_A03') return 'census';
  if (t === 'ADT^A27^ADT_A21') return 'prealert_cancel';
  return null;
}
// ADMIT for an A01, DISCHARGE for an A03, else null.
function censusEventOf(type) {
  const t = String(type || '');
  if (t === 'ADT^A01^ADT_A01') return 'ADMIT';
  if (t === 'ADT^A03^ADT_A03') return 'DISCHARGE';
  return null;
}
function triggerOf(type) {
  const k = kindOf(type);
  if (k === 'orlist') return 'S12';
  if (k === 'census') return censusEventOf(type) === 'ADMIT' ? 'A01' : 'A03';
  if (k === 'prealert_cancel') return 'A27';
  return 'A14';
}

function a14(o) {
  return [
    'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|' + ts(o.at) + '||ADT^A14^ADT_A05|' + o.controlId + '|P|2.5',
    'EVN|A14|' + ts(o.at),
    'PV1|1|E|ICU',
    'ZPA|' + o.signalId + '|' + o.index + '/' + o.total + '|' + TRIAGE_CODE[o.triage] + '|' + o.cause + '|' + o.etaMin
  ].join(SEG);
}

// One booked operation: ZOR|list id|n/total|type|start YYYYMMDDHHMM (Amman)|duration minutes
function siu(o) {
  return [
    'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|' + ts(o.at) + '||SIU^S12^SIU_S12|' + o.controlId + '|P|2.5',
    'ZOR|' + o.listId + '|' + o.index + '/' + o.total + '|' + o.opType + '|' + o.start + '|' + o.durationMin
  ].join(SEG);
}

// One admission (A01, ADMIT) or discharge (A03, DISCHARGE): ZCN|batch id|n/total|event
function adt(o) {
  const trig = o.event === 'DISCHARGE' ? 'A03' : 'A01';
  return [
    'MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|' + ts(o.at) + '||ADT^' + trig + '^ADT_' + trig + '|' + o.controlId + '|P|2.5',
    'EVN|' + trig + '|' + ts(o.at),
    'PV1|1|I|ICU',
    'ZCN|' + o.batchId + '|' + o.index + '/' + o.total + '|' + o.event
  ].join(SEG);
}

// The cancel of one pre-alert (fix plan §6): ZPC|signal id|CANCEL, or ZPC|signal id|UPDATE|the new signal id.
function a27(o) {
  return [
    'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|' + ts(o.at) + '||ADT^A27^ADT_A21|' + o.signalId + '-X|P|2.5',
    'EVN|A27|' + ts(o.at),
    'PV1|1|E|ICU',
    'ZPC|' + o.signalId + '|' + o.reason + (o.reason === 'UPDATE' ? '|' + o.replacedBy : '')
  ].join(SEG);
}

function nOfTotal(v) {
  const nt = String(v || '').split('/');
  return { index: Number(nt[0]), total: Number(nt[1]) };
}

function parse(msg) {
  const lines = String(msg).split(/\r\n|\r|\n/).filter((l) => l.length > 0);
  const segs = lines.map((l) => l.split('|'));
  const out = { segments: segs.map((s) => s[0]), segs, ok: false };
  let msh = null, zpa = null, zor = null, zcn = null, zpc = null;
  for (let i = 0; i < segs.length; i++) {
    if (segs[i][0] === 'MSH') msh = segs[i];
    if (segs[i][0] === 'ZPA') zpa = segs[i];
    if (segs[i][0] === 'ZOR') zor = segs[i];
    if (segs[i][0] === 'ZCN') zcn = segs[i];
    if (segs[i][0] === 'ZPC') zpc = segs[i];
  }
  if (!msh) return out;
  out.sendApp = msh[2] || ''; out.sendFac = msh[3] || '';
  out.recvApp = msh[4] || ''; out.recvFac = msh[5] || '';
  out.time = msh[6] || ''; out.type = msh[8] || ''; out.controlId = msh[9] || ''; out.version = msh[11] || '';
  if (zpa) {
    const nt = nOfTotal(zpa[2]);
    out.zpa = {
      signalId: zpa[1] || '', index: nt.index, total: nt.total,
      triage: has(CODE_TRIAGE, zpa[3] || '') ? CODE_TRIAGE[zpa[3]] : null,
      cause: zpa[4] || '', etaMin: Number(zpa[5])
    };
  }
  if (zor) {
    const nt = nOfTotal(zor[2]);
    out.zor = { listId: zor[1] || '', index: nt.index, total: nt.total, opType: zor[3] || '', start: zor[4] || '', durationMin: Number(zor[5]) };
  }
  if (zcn) {
    const nt = nOfTotal(zcn[2]);
    out.zcn = { batchId: zcn[1] || '', index: nt.index, total: nt.total, event: zcn[3] || '' };
  }
  if (zpc) out.zpc = { signalId: zpc[1] || '', reason: zpc[2] || '', replacedBy: zpc[3] || '' };
  out.ok = true;
  return out;
}

function fieldLabel(seg, idx) { return seg + '-' + (seg === 'MSH' ? idx + 1 : idx); }

// First field that fails the free-text guard, as 'SEG-N', or null. evn1 lists the EVN-1 values the kind allows.
function badField(segs, evn1) {
  for (const s of segs) {
    const n = s[0];
    const f = (i) => (s[i] === undefined ? '' : s[i]);
    const tailEmpty = (from) => { for (let i = from; i < s.length; i++) if (s[i] !== '') return i; return -1; };
    let bad = -1;
    if (n === 'MSH') {
      for (let i = 2; i <= 5; i++) if (!/^[A-Za-z0-9_.-]{0,40}$/.test(f(i))) { bad = i; break; }
      if (bad < 0 && !/^\d{8,14}$/.test(f(6))) bad = 6;
      if (bad < 0 && f(7) !== '') bad = 7;
      if (bad < 0 && !/^[PDT]?$/.test(f(10))) bad = 10;
      if (bad < 0 && !/^[0-9.]{0,8}$/.test(f(11))) bad = 11;
      if (bad < 0) bad = tailEmpty(12);
    } else if (n === 'EVN') {
      if (evn1.indexOf(f(1)) < 0) bad = 1;
      if (bad < 0 && !/^(\d{8,14})?$/.test(f(2))) bad = 2;
      if (bad < 0) bad = tailEmpty(3);
    } else if (n === 'PV1') {
      if (!/^\d{0,4}$/.test(f(1))) bad = 1;
      if (bad < 0 && !/^[A-Z]{0,2}$/.test(f(2))) bad = 2;
      if (bad < 0 && !/^[A-Za-z0-9_.-]{0,40}$/.test(f(3))) bad = 3;
      if (bad < 0) bad = tailEmpty(4);
    } else if (n === 'ZPA' || n === 'ZOR') {
      bad = tailEmpty(6);
    } else if (n === 'ZCN' || n === 'ZPC') {
      bad = tailEmpty(4);
    }
    if (bad >= 0) return fieldLabel(n, bad);
  }
  return null;
}

const fail = (code, reason) => ({ ok: false, code, reason });
const OK = () => ({ ok: true, code: 'OK', reason: '' });
const FIELD_REASON = (bf) => 'حقل غير متوقع (' + bf + '). تبيان يقبل أعدادًا ورموزًا محددة فقط.';

function validatePrealert(segs, msh) {
  const z = segs.find((s) => s[0] === 'ZPA');
  if (!z) return fail('NO_ZPA', 'مقطع ZPA ناقص.');
  if (!SIGNAL_ID.test(z[1] || '')) return fail('SIGNAL', 'رقم الإشارة (ZPA-1) غير صالح.');
  if (!has(CODE_TRIAGE, z[3] || '')) return fail('TRIAGE', 'لون الفرز غير معروف. تبيان لا يخمّنه.');
  if (!CAUSES.some((c) => c.code === z[4])) return fail('CAUSE', 'سبب الحادث غير معروف. تبيان لا يخمّنه.');
  if (!/^\d{1,4}$/.test(z[5] || '') || Number(z[5]) > 1440) return fail('ETA', 'وقت الوصول غير صالح.');
  const mi = /^(\d{1,3})\/(\d{1,3})$/.exec(z[2] || '');
  if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 180)) {
    return fail('INDEX', 'ترقيم المريض (n/total) غير صالح.');
  }
  if (msh[9] !== z[1] + '-' + mi[1]) return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) لا يطابق رقم الإشارة وترقيم المريض.');
  const bf = badField(segs, ['A14', '']);
  if (bf) return fail('FIELD', FIELD_REASON(bf));
  return OK();
}

function validateOrList(segs, msh, clock) {
  const z = segs.find((s) => s[0] === 'ZOR');
  if (!z) return fail('NO_ZOR', 'مقطع ZOR ناقص.');
  if (!LIST_ID.test(z[1] || '')) return fail('LIST', 'رقم قائمة العمليات (ZOR-1) غير صالح.');
  if (!OR_TYPES.some((t) => t.code === z[3])) return fail('OP_TYPE', 'نوع العملية غير معروف. تبيان لا يخمّنه.');
  const start = parseWall(z[4]);
  if (!start) return fail('START', 'موعد العملية (ZOR-4) غير صالح.');
  const ahead = (start.getTime() - clock.getTime()) / 60000;
  if (!(ahead > 0 && ahead <= OR_WINDOW_MIN)) return fail('START', 'موعد العملية خارج الساعات الـ 72 القادمة.');
  if (!/^\d{1,4}$/.test(z[5] || '') || Number(z[5]) < 30 || Number(z[5]) > 720) {
    return fail('DURATION', 'مدة العملية يجب أن تكون من 30 إلى 720 دقيقة.');
  }
  const mi = /^(\d{1,2})\/(\d{1,2})$/.exec(z[2] || '');
  if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 20)) {
    return fail('INDEX', 'ترقيم العملية (n/total) غير صالح.');
  }
  if (msh[9] !== z[1] + '-' + mi[1]) return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) لا يطابق رقم القائمة وترقيم العملية.');
  const bf = badField(segs, []);
  if (bf) return fail('FIELD', FIELD_REASON(bf));
  return OK();
}

function validateCensus(segs, msh, names) {
  const z = segs.find((s) => s[0] === 'ZCN');
  if (!z) return fail('NO_ZCN', 'مقطع ZCN ناقص.');
  for (const n of ['EVN', 'PV1']) if (names.indexOf(n) < 0) return fail('SEGMENT', 'مقطع ناقص (' + n + ').');
  if (!BATCH_ID.test(z[1] || '')) return fail('BATCH', 'رقم دفعة الإشغال (ZCN-1) غير صالح.');
  const event = censusEventOf(msh[8]);
  if (CENSUS_EVENTS.indexOf(z[3]) < 0) return fail('EVENT', 'حركة الإشغال (ZCN-3) غير معروفة. تبيان لا يخمّنها.');
  if (z[3] !== event) return fail('EVENT', 'حركة الإشغال (ZCN-3) لا تطابق نوع الرسالة: ADT^A01 للدخول وADT^A03 للخروج.');
  const mi = /^(\d{1,2})\/(\d{1,2})$/.exec(z[2] || '');
  if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 40)) {
    return fail('INDEX', 'ترقيم الحركة (n/total) غير صالح.');
  }
  if (msh[9] !== z[1] + '-' + mi[1]) return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) لا يطابق رقم الدفعة وترقيم الحركة.');
  const bf = badField(segs, [event === 'ADMIT' ? 'A01' : 'A03']);
  if (bf) return fail('FIELD', FIELD_REASON(bf));
  return OK();
}

function validateCancel(segs, msh, names) {
  const z = segs.find((s) => s[0] === 'ZPC');
  if (!z) return fail('NO_ZPC', 'مقطع ZPC ناقص.');
  for (const n of ['EVN', 'PV1']) if (names.indexOf(n) < 0) return fail('SEGMENT', 'مقطع ناقص (' + n + ').');
  if (!SIGNAL_ID.test(z[1] || '')) return fail('SIGNAL', 'رقم الإشارة (ZPC-1) غير صالح.');
  if (CANCEL_REASONS.indexOf(z[2]) < 0) return fail('CANCEL_REASON', 'سبب الإلغاء (ZPC-2) غير معروف. تبيان لا يخمّنه.');
  const by = z[3] === undefined ? '' : z[3];
  if (z[2] === 'UPDATE' ? !(SIGNAL_ID.test(by) && by !== z[1]) : by !== '') return fail('REPLACED_BY', 'رقم الإشارة البديلة (ZPC-3) غير صالح.');
  if (msh[9] !== z[1] + '-X') return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) لا يطابق رقم الإشارة الملغاة.');
  const bf = badField(segs, ['A27']);
  if (bf) return fail('FIELD', FIELD_REASON(bf));
  return OK();
}

// Checks one parsed message. opts.clock is the simulation clock (the OR-list time window); it defaults to the fixed demo clock.
function validate(m, opts) {
  if (!m || !m.ok) return fail('NO_MSH', 'رسالة غير مفهومة: لا يوجد مقطع MSH.');
  const segs = m.segs || [];
  const names = m.segments || [];
  if (!segs.length || segs[0][0] !== 'MSH') return fail('NO_MSH', 'رسالة غير مفهومة: يجب أن تبدأ بمقطع MSH.');
  for (const n of names) {
    if (IDENTITY_SEGMENTS.indexOf(n) >= 0) return fail('IDENTITY', 'الرسالة فيها بيانات هوية (' + n + '). تبيان يقبل أعدادًا فقط.');
  }
  const unexpected = (n) => fail('SEGMENT', 'الرسالة فيها مقطع غير متوقع (' + (/^[A-Z0-9]{3}$/.test(n) ? n : '؟') + '). تبيان يقبل أعدادًا فقط.');
  for (const n of names) if (ALL_SEGMENTS.indexOf(n) < 0) return unexpected(n);
  for (const n of ALL_SEGMENTS) {
    if (names.filter((x) => x === n).length > 1) return fail('SEGMENT', 'مقطع مكرر (' + n + ').');
  }
  const msh = segs[0];
  if (msh[1] !== '^~\\&') return fail('FIELD', FIELD_REASON('MSH-2'));
  const kind = kindOf(msh[8]);
  if (!kind) {
    return fail('TYPE', 'نوع الرسالة غير مقبول. تبيان يقبل التنبيه المسبق (ADT^A14) وإلغاءه (ADT^A27^ADT_A21) وقائمة العمليات (SIU^S12^SIU_S12) وتحديث الإشغال (ADT^A01^ADT_A01 وADT^A03^ADT_A03) فقط.');
  }
  const rules = KIND_RULES[kind];
  for (const n of names) if (rules.segments.indexOf(n) < 0) return unexpected(n);
  if (!rules.senders.some((x) => x.app === msh[2] && x.fac === msh[3])) {
    const known = ALL_SENDERS.some((x) => x.app === msh[2] && x.fac === msh[3]);
    return fail('SENDER', known
      ? 'جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل (MSH-3/MSH-4).'
      : 'جهة الإرسال غير معروفة (MSH-3/MSH-4). تبيان يقبل التنبيهات من جهات مسجّلة فقط.');
  }
  if (msh[4] !== RECEIVER.app || msh[5] !== RECEIVER.fac) return fail('RECEIVER', 'جهة الاستقبال غير صحيحة (MSH-5/MSH-6).');
  if (!msh[9]) return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) ناقص.');
  if (!SAFE_ID.test(msh[9])) return fail('CONTROL_ID', 'رقم الرسالة (MSH-10) غير صالح.');
  if (kind === 'prealert') return validatePrealert(segs, msh);
  if (kind === 'orlist') {
    const clock = opts && opts.clock instanceof Date ? opts.clock : CLOCK;
    return validateOrList(segs, msh, clock);
  }
  if (kind === 'prealert_cancel') return validateCancel(segs, msh, names);
  return validateCensus(segs, msh, names);
}

function ack(m, ok, at, reason) {
  const id = m && typeof m.controlId === 'string' && SAFE_ID.test(m.controlId) ? m.controlId : 'UNKNOWN';
  const app = (v) => (typeof v === 'string' && SAFE_APP.test(v) ? v : '');
  return [
    'MSH|^~\\&|TEBYAN|ICU-DEMO|' + app(m && m.sendApp) + '|' + app(m && m.sendFac) + '|' + ts(at) + '||ACK^' + triggerOf(m && m.type) + '^ACK|ACK-' + id + '|P|2.5',
    'MSA|' + (ok ? 'AA' : 'AR') + '|' + id + (ok ? '' : '|' + String(reason || '').replace(/[|\r\n^~\\&]/g, ' '))
  ].join(SEG);
}

function parseAck(text) {
  const lines = String(text).split(/\r\n|\r|\n/);
  for (const l of lines) {
    if (l.startsWith('MSA|')) {
      const f = l.split('|');
      return { code: f[1] || null, controlId: f[2] || '', reason: f[3] || '' };
    }
  }
  return { code: null, controlId: '', reason: '' };
}

function safeSegmentNames(m) {
  return ((m && m.segments) || []).map((n) => (/^[A-Z0-9]{3}$/.test(n) ? n : '???'));
}

module.exports = {
  SEG, TRIAGES, TRIAGE_CODE, IDENTITY_SEGMENTS, ALLOWED_SEGMENTS, ALL_SEGMENTS, CAUSES, ETAS, OR_TYPES, CENSUS_EVENTS,
  SAFE_ID, SIGNAL_ID, LIST_ID, BATCH_ID, SENDERS, ALL_SENDERS, EMS_SENDER, HAKEEM_SENDER, RECEIVER, KIND_RULES, OR_WINDOW_MIN,
  CANCEL_REASONS, ts, wallStamp, parseWall, kindOf, censusEventOf, a14, a27, siu, adt, parse, validate, ack, parseAck, safeSegmentNames
};
