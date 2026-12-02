'use strict';
/* The audit page's entries (fix plan §2.1 and §7), built from the log: a readable line first (Arabic and English),
   the technical record behind it, the role that acted and the hospital. Pure: entries(records, hospitalId) → list.
   - The log holds codes and counts only, so every line here is made of codes and counts too.
   - The role comes from what happened: each logged action belongs to exactly one role's page in config/rbac.json
     (a call is Civil Defence's, an approval nursing management's...); what the system does on its own (HL7 messages,
     forecast runs, alerts) has no role.
   - Platform events (server start and stop, errors) belong to no hospital: an admin sees this hospital's lines only,
     the super admin sees all. */
const ROLES = ['ems', 'icu', 'nursing', 'beds', 'admin', 'super'];
const PLATFORM = ['server_start', 'server_stop', 'error'];
const ROLE_OF = {
  prealert: 'ems', prealert_cancel: 'ems', prealert_update: 'ems',
  reconcile: 'icu', or_reconcile: 'icu', or_correct: 'icu', request: 'icu', request_start: 'icu', request_cancel: 'icu',
  request_assign: 'nursing', request_confirm: 'nursing', whatif: 'nursing', alert_ack: 'nursing',
  transfer: 'beds', transfer_stage: 'beds',
  settings: 'admin', user_role: 'admin', user_active: 'admin',
  orlist: 'super', census: 'super'
};
const CARD_ROLE = { tonight: 'icu', nursing: 'nursing', network: 'beds' };
const TECH = ['seq', 'at', 'actor', 'mode'];
const network = require('../../config/network.json');
const i18n = { ar: require('../../console/i18n/ar.json'), en: require('../../console/i18n/en.json') };
// Fix plan §5: the transfer stages, and the reasons for an OR-list correction (work contract §3.2).
const STAGE = {
  proposed: ['مقترح', 'proposed'], awaiting_receiver: ['بانتظار قبول المستشفى المستقبل', 'awaiting the receiving hospital'],
  accepted: ['مقبول ومحجوز', 'accepted and booked'], awaiting_transport: ['بانتظار النقل', 'awaiting transport'],
  departed: ['غادر', 'departed'], arrived: ['وصل', 'arrived'], complete: ['مكتمل', 'complete'], cancelled: ['ملغى', 'cancelled']
};
const OR_REASON = { entry_error: ['خطأ إدخال', 'entry error'], or_update: ['تحديث من غرفة العمليات', 'update from the OR'], late_cancel: ['إلغاء متأخر', 'late cancellation'] };
const stage = (v, k) => (STAGE[v] ? STAGE[v][k] : '—');
const hosp = (v, k) => { const h = network.hospitals.find((x) => x.id === v); return h ? (k === 0 ? h.name_ar : (h.name_en || 'Hospital ' + h.id)) : '—'; };
const roleName = (v, k) => (ROLES.includes(v) ? i18n[k === 0 ? 'ar' : 'en']['role.' + v + '.name'] || v : '—');

function roleOf(r) {
  if (r.event === 'decision') return r.request_id ? 'nursing' : (CARD_ROLE[r.card] || null);
  if (ROLE_OF[r.event]) return ROLE_OF[r.event];
  if (ROLES.includes(r.role)) return r.role;
  if (/^prealert|^signal_/.test(r.event)) return 'ems';
  if (/^request_/.test(r.event)) return 'nursing';
  if (/^transfer/.test(r.event)) return 'beds';
  if (/^or_/.test(r.event)) return 'icu';
  return null;
}

const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : '—');
const id = (v) => (typeof v === 'string' && /^[A-Z]{1,2}-?\d{1,6}$/.test(v) ? v : '—');
const pct = (v) => (typeof v === 'number' && Number.isFinite(v) ? v + '%' : '—');
const sum = (c) => (c && typeof c === 'object' ? ['red', 'yellow', 'green'].reduce((a, k) => a + (typeof c[k] === 'number' ? c[k] : 0), 0) : null);
const yes = (d) => d === 'approve';

// [Arabic, English] for one record. Unknown events still get a line, with their code.
function words(r) {
  switch (r.event) {
    case 'prealert': {
      const c = r.counts || {};
      return ['نداء من الدفاع المدني: ' + n(sum(c)) + ' مصابين (أحمر ' + n(c.red) + '، أصفر ' + n(c.yellow) + '، أخضر ' + n(c.green) + ')، الوصول خلال ' + n(r.eta_min) + ' دقيقة · ' + id(r.signal_id),
        'Civil Defence call: ' + n(sum(c)) + ' casualties (red ' + n(c.red) + ', yellow ' + n(c.yellow) + ', green ' + n(c.green) + '), arriving in ' + n(r.eta_min) + ' min · ' + id(r.signal_id)];
    }
    case 'prealert_cancel': return ['ألغى الدفاع المدني النداء ' + id(r.signal_id), 'Civil Defence cancelled call ' + id(r.signal_id)];
    case 'prealert_update': return ['حدّث الدفاع المدني النداء ' + id(r.replaces || r.signal_id) + ' بنداء جديد ' + id(r.signal_id), 'Civil Defence updated call ' + id(r.replaces || r.signal_id) + ' with a new call ' + id(r.signal_id)];
    case 'reconcile': return ['سُجّل وصول ' + n(r.arrived) + ' من ' + n(r.total) + ' · ' + id(r.signal_id), 'Arrivals recorded: ' + n(r.arrived) + ' of ' + n(r.total) + ' · ' + id(r.signal_id)];
    case 'or_reconcile': return ['سُجّل إلغاء ' + n(r.cancelled) + ' من ' + n(r.total) + ' عمليات · ' + id(r.list_id), 'OR cancellations recorded: ' + n(r.cancelled) + ' of ' + n(r.total) + ' · ' + id(r.list_id)];
    case 'or_correct': {
      const why = OR_REASON[r.reason];
      return ['تصحيح إلغاءات العمليات من ' + n(r.from) + ' إلى ' + n(r.to) + ' من ' + n(r.total) + (why ? ' (' + why[0] + ')' : '') + ' · ' + id(r.list_id),
        'OR cancellations corrected from ' + n(r.from) + ' to ' + n(r.to) + ' of ' + n(r.total) + (why ? ' (' + why[1] + ')' : '') + ' · ' + id(r.list_id)];
    }
    case 'request': return ['طلب ممرض إضافي (' + n(r.extra) + ') لمناوبة ' + (r.shift_key || '—') + ' · ' + id(r.request_id), 'Extra nurse requested (' + n(r.extra) + ') for the ' + (r.shift_key || '—') + ' shift · ' + id(r.request_id)];
    case 'decision':
      if (r.request_id) return [(yes(r.decision) ? 'الموافقة على الطلب ' : 'رفض الطلب ') + id(r.request_id), 'Request ' + id(r.request_id) + (yes(r.decision) ? ' approved' : ' declined')];
      return [(yes(r.decision) ? 'موافقة' : 'رفض') + ' على بطاقة القرار', 'Decision card ' + (yes(r.decision) ? 'approved' : 'declined')];
    case 'request_assign': return ['تخصيص الممرض ' + id(r.nurse_id) + ' للطلب ' + id(r.request_id), 'Nurse ' + id(r.nurse_id) + ' assigned to request ' + id(r.request_id)];
    case 'request_confirm': return ['تأكيد التكليف للطلب ' + id(r.request_id), 'Assignment confirmed for request ' + id(r.request_id)];
    case 'request_start': return ['مباشرة المناوبة للطلب ' + id(r.request_id), 'Shift started for request ' + id(r.request_id)];
    case 'request_cancel': return ['إلغاء الطلب ' + id(r.request_id), 'Request ' + id(r.request_id) + ' cancelled'];
    case 'alert': {
      const hot = r.level === 'critical' || r.level === 'urgent', p = typeof r.p_short === 'number';
      return [(hot ? 'تنبيه حرج' : 'تنبيه') + ' لمناوبة ' + (r.shift_key || '—') + (p ? ': احتمال النقص ' + pct(r.p_short) : ''), (hot ? 'Critical alert' : 'Alert') + ' for the ' + (r.shift_key || '—') + ' shift' + (p ? ': shortfall odds ' + pct(r.p_short) : '')];
    }
    case 'alert_close': return ['أُغلق التنبيه ' + id(r.alert_id) + (typeof r.p_short === 'number' ? ': احتمال النقص ' + pct(r.p_short) : ''), 'Alert ' + id(r.alert_id) + ' closed' + (typeof r.p_short === 'number' ? ': shortfall odds ' + pct(r.p_short) : '')];
    case 'alert_ack': return ['استلام التنبيه ' + id(r.alert_id), 'Alert ' + id(r.alert_id) + ' acknowledged'];
    case 'whatif': return ['تجربة «ماذا لو»: لا يتغيّر شيء في الخطة', 'What-if run: nothing in the plan changes'];
    case 'settings':
      if (r.what === 'units') {
        const ro = Array.isArray(r.roster) ? r.roster.map(n).join('/') : '—';
        return ['تعديل الوحدات والجداول: ' + n(r.capacity) + ' سريرًا، ممرض لكل ' + n(r.ratio) + '، الجداول ' + ro, 'Units and rosters changed: ' + n(r.capacity) + ' beds, 1 nurse per ' + n(r.ratio) + ', rosters ' + ro];
      }
      return ['تعديل التخطيط والتنبيهات' + (typeof r.level === 'number' ? ' (P' + Math.round(r.level * 100) + ')' : ''), 'Planning and alerts changed' + (typeof r.level === 'number' ? ' (P' + Math.round(r.level * 100) + ')' : '')];
    case 'transfer': return [(yes(r.decision) ? 'الموافقة على نقل ' + n(r.count) + ' إلى ' : 'رفض النقل إلى ') + hosp(r.to, 0) + ' · ' + id(r.transfer_id), (yes(r.decision) ? 'Transfer of ' + n(r.count) + ' to ' : 'Transfer to ') + hosp(r.to, 1) + (yes(r.decision) ? ' approved' : ' declined') + ' · ' + id(r.transfer_id)];
    case 'transfer_stage': return ['النقل إلى ' + hosp(r.to, 0) + ': ' + stage(r.stage, 0) + ' · ' + id(r.transfer_id), 'Transfer to ' + hosp(r.to, 1) + ': ' + stage(r.stage, 1) + ' · ' + id(r.transfer_id)];
    case 'orlist': return ['قائمة عمليات من حكيم (محاكاة): ' + n(r.ops) + ' عمليات · ' + id(r.list_id), 'OR list from Hakeem (simulated): ' + n(r.ops) + ' operations · ' + id(r.list_id)];
    case 'census': return ['تحديث إشغال من حكيم (محاكاة): دخول ' + n(r.admitted) + '، خروج ' + n(r.discharged) + ' · ' + id(r.batch_id), 'Census update from Hakeem (simulated): ' + n(r.admitted) + ' in, ' + n(r.discharged) + ' out · ' + id(r.batch_id)];
    case 'hl7': return ['رسالة HL7 واردة (' + (r.type || '—') + ')، الرد ' + (r.ack || '—'), 'HL7 message in (' + (r.type || '—') + '), answered ' + (r.ack || '—')];
    case 'forecast': return ['حُسب التوقع من جديد' + (r.tonight ? ': احتمال النقص الليلة ' + pct(r.tonight.p_short) : ''), 'Forecast recomputed' + (r.tonight ? ': tonight\'s shortfall odds ' + pct(r.tonight.p_short) : '')];
    case 'feed': return r.connected ? ['عاد خط حكيم', 'Hakeem feed restored'] : ['قُطع خط حكيم (تجربة الأدوار)', 'Hakeem feed cut (demo)'];
    case 'reset': return ['أُعيدت المحاكاة إلى بدايتها', 'Simulation reset'];
    case 'user_role': return ['تغيير دور الحساب ' + id(r.user_id) + ' من «' + roleName(r.from, 0) + '» إلى «' + roleName(r.to, 0) + '» (هذه الجلسة فقط)', 'Account ' + id(r.user_id) + ' role changed from ' + roleName(r.from, 1) + ' to ' + roleName(r.to, 1) + ' (this session only)'];
    case 'user_active': return [(r.active ? 'تفعيل الحساب ' : 'تعطيل الحساب ') + id(r.user_id) + ' (هذه الجلسة فقط)', 'Account ' + id(r.user_id) + (r.active ? ' activated' : ' deactivated') + ' (this session only)'];
    case 'server_start': return ['بدء تشغيل خادم تبيان', 'Tebyan server started'];
    case 'server_stop': return ['إيقاف خادم تبيان', 'Tebyan server stopped'];
    case 'error': return ['خطأ في النظام (' + (r.code || '—') + ')', 'System error (' + (r.code || '—') + ')'];
    default: return ['حدث في النظام: ' + String(r.event), 'System event: ' + String(r.event)];
  }
}

// The platform team's view of a log record (fix plan §2.1: the super admin sees no shift forecast detail): the
// forecast numbers a record carries (tonight's P80, need, roster, gap, shortfall odds) are left out; the event, its
// codes, counts of messages and the measured times stay.
const FORECAST_KEYS = ['tonight', 'p_short', 'p10', 'p50', 'p80', 'p90', 'nurses_needed', 'roster', 'gap', 'needed', 'staffed_beds', 'p_at_trigger', 'p_now', 'p_prev', 'bed_odds'];
function platformView(r) {
  if (!r || typeof r !== 'object') return r;
  const out = {};
  for (const k of Object.keys(r)) if (!FORECAST_KEYS.includes(k)) out[k] = r[k];
  return out;
}

// Newest first. hospitalId: only that hospital's lines (the admin); null: every line (the super admin).
// opts.platform: the platform team's view (platformView) of every record.
function entries(records, hospitalId, selfId, opts) {
  const self = selfId || 'A';
  const out = [];
  for (const r0 of (records || []).slice().reverse()) {
    const r = opts && opts.platform ? platformView(r0) : r0;
    if (!r || typeof r !== 'object' || typeof r.event !== 'string') continue;
    const hospital = PLATFORM.includes(r.event) ? null : self;
    if (hospitalId && hospital !== hospitalId) continue;
    const w = words(r);
    const detail = {};
    for (const k of Object.keys(r)) if (!TECH.includes(k)) detail[k] = r[k];
    out.push({ seq: r.seq, at: r.at, role: roleOf(r), hospital, event: r.event, action_ar: w[0], action_en: w[1], detail });
  }
  return out;
}

module.exports = { entries, roleOf, words, platformView, FORECAST_KEYS };
