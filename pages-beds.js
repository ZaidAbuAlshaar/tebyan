'use strict';
/* Nursing and beds (fix plan of Wed 2/12 §1.4, §1.5, §5, §7, §8; work contract §3, §4 B2).
   1. TebyanNB: the pure view models of the nursing and beds pages: the shifts by risk, the request rows and their
      steps, the alerts, the transfer stages, the network table and the capacity panel. State, session and words in,
      rows out, no DOM, so tests/fix-nb.test.js reads them in node. Every number is copied from /state; the only
      arithmetic here is the sort order and the minutes before a shift starts written as h:mm.
   2. The pieces those pages draw with (a request card with its steps, the nurse picker, the alert table, a radio
      group, a table that turns into cards on a phone) and the two new pages: «السعة والإشغال» (capacity, beds) and
      «طلباتي» (myrequests, ICU). pages-decide.js and pages-network.js load before this file and reach TebyanNB only
      while they render, after every script has loaded. */
(function (root) {
  var NODE = typeof module === 'object' && module.exports;
  var A = NODE ? require('./adapter.js') : root.TebyanAdapter;

  var REQ_STEPS = ['pending', 'approved', 'assigned', 'confirmed', 'on_shift'];
  var REQ_OPEN = ['pending', 'approved', 'assigned', 'confirmed'];
  var TR_STAGES = ['proposed', 'awaiting_receiver', 'accepted', 'awaiting_transport', 'departed', 'arrived', 'complete'];
  var TR_SIM = { accepted: true, arrived: true };     // the receiving hospital's own steps: simulated in this demo
  var AL_RANK = { new: 0, rising: 1, ongoing: 2, falling: 3, closed: 9 };
  // Contract §3.2: who takes each request step (the server checks it again). With the session's acts on hand the act
  // decides; an older session without them falls back to the role.
  var STEP_ACT = { approve: ['requests:decide', 'nursing'], decline: ['requests:decide', 'nursing'], assign: ['requests:assign', 'nursing'],
    confirm: ['requests:confirm', 'nursing'], start: ['requests:start', 'icu'], cancel: ['requests:cancel', 'icu'] };

  function hhmm(iso) { return typeof iso === 'string' && iso.length >= 16 ? iso.slice(11, 16) : ''; }
  // a real date and time, «02/12 12:41»: a time is never shown without its day when the day can differ
  function dmyhm(iso) { return typeof iso === 'string' && iso.length >= 16 ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + ' ' + iso.slice(11, 16) : ''; }
  function has(o, k) { return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k); }
  function num(x) { return typeof x === 'number' ? x : null; }
  function signedBeds(n) { return typeof n !== 'number' ? '—' : (n < 0 ? '−' + String(-n) : String(n)); }
  function roleOf(ses) { return (ses && ses.role) || null; }
  function hasAct(ses, a) { return !!(ses && ses.acts && ses.acts.indexOf(a) >= 0); }
  function can(ses, act, role) { return ses && ses.acts && ses.acts.length ? ses.acts.indexOf(act) >= 0 : roleOf(ses) === role; }
  function mayAct(ses, step) { var a = STEP_ACT[step]; return !!a && can(ses, a[0], a[1]); }
  function roleName(c, r) { return r ? c.T('role.' + r + '.short') : ''; }

  function shiftOf(state, key) {
    var fc = state && state.forecast;
    return fc && fc.shifts ? fc.shifts.filter(function (s) { return s.shift_key === key; })[0] || null : null;
  }
  // «الليلة · الخميس 26/11 · 23:00–07:00»: tonight always carries its date (fix plan §1.6)
  function shiftText(s, c) {
    var v = { weekday: c.L(s, 'weekday'), date: c.ltr(s.date_dmy), time: c.ltr(s.start + '–' + s.end) };
    return c.T(s.is_tonight ? 'nb.shift.tonight' : 'nb.shift', v);
  }
  // the same in two parts for a table cell: the day (with «الليلة») and the hours, so neither breaks inside
  function shiftParts(s, c) {
    var v = { weekday: c.L(s, 'weekday'), date: c.ltr(s.date_dmy) };
    return { day: c.T(s.is_tonight ? 'nb.shift.tonightDay' : 'nb.shift.day', v), time: c.ltr(s.start + '–' + s.end) };
  }
  // the minutes before a shift starts (the server's off_min), as «بعد 13:30 ساعة»; a running shift has started
  function untilStart(min, c) {
    if (typeof min !== 'number') return null;
    if (min <= 0) return c.T('nb.started');
    var hh = Math.floor(min / 60), mm = min % 60;
    return c.T('nb.in', { t: c.ltr(hh + ':' + (mm < 10 ? '0' : '') + mm) });
  }
  // The forecast's issue time (fix plan §7, every chart): the real time of the last engine run, then the scenario time.
  function issued(state, c) {
    var t = state && state.times;
    var iso = (t && t.engine_run_at) || (state && state.forecast && state.forecast.computed_at) || null;
    return iso ? c.T('nb.issued', { t: c.ltr(dmyhm(iso)), s: scenario(state, c) }) : scenario(state, c);
  }
  // «وقت السيناريو: الخميس 26/11 · 09:30» (the server's own label, or the clock with the same words)
  function scenario(state, c) {
    var t = state && state.times;
    return (t && c.L(t, 'scenario_label')) || c.T('nb.issued.scen', { s: c.L(state, 'clock_label') });
  }

  /* ---------- requests (spec §5): طلب ← موافقة ← تخصيص ممرض مؤهل ← تأكيد التكليف ← مباشرة المناوبة ---------- */
  var REQ_PILL = { pending: 'pill-calm', approved: 'pill-info', assigned: 'pill-info', confirmed: 'pill-ok', on_shift: 'pill-ok', declined: 'lv-none', cancelled: 'lv-none' };
  var REQ_NEXT = { pending: ['approved', 'nursing'], approved: ['assigned', 'nursing'], assigned: ['confirmed', 'nursing'], confirmed: ['on_shift', 'icu'] };

  function reqHistory(q) {
    if (q.history && q.history.length) return q.history;
    // before the server keeps a history: the creation and the decision it already records
    var out = [{ status: 'pending', at: q.created_at, role: q.requester_role || 'icu' }];
    if (q.decided_at && q.status !== 'pending') out.push({ status: q.status, at: q.decided_at, role: q.owner_role || 'nursing' });
    return out;
  }
  function effectOf(q, sh, c) {
    if (!sh) return null;
    var planned = num(sh.p_short_planned);
    if (q.status === 'pending') return c.R('nb.eff.pending', { now: c.pct(sh.p_short), plus: c.pct(sh.p_short_plus1) });
    if (q.status === 'approved' || q.status === 'assigned') {
      return planned === null ? c.R('nb.eff.now', { now: c.pct(sh.p_short) }) : c.R('nb.eff.planned', { now: c.pct(sh.p_short), planned: c.pct(planned) });
    }
    if (q.status === 'confirmed' || q.status === 'on_shift') return c.R('nb.eff.confirmed', { now: c.pct(sh.p_short), roster: c.nurses(sh.roster) });
    return null;
  }
  function actionsOf(q, ses, c, nurses) {
    var out = [];
    if (q.status === 'pending' && mayAct(ses, 'approve')) {
      out.push({ kind: 'approve', label: c.T('nb.act.approve'), primary: true, film: 'req-approve' });
      if (mayAct(ses, 'decline')) out.push({ kind: 'decline', label: c.T('nb.act.decline') });
    } else if (q.status === 'approved' && mayAct(ses, 'assign')) {
      var free = (nurses || []).filter(function (n) { return !n.why; }).length;
      out.push({ kind: 'assign', label: c.T('nb.act.assign'), primary: true, film: 'req-assign', why: free ? null : c.T('nb.why.noNurse') });
    } else if (q.status === 'assigned' && mayAct(ses, 'confirm')) out.push({ kind: 'confirm', label: c.T('nb.act.confirm'), primary: true, film: 'req-confirm' });
    else if (q.status === 'confirmed' && mayAct(ses, 'start')) out.push({ kind: 'start', label: c.T('nb.act.start'), primary: true, film: 'req-start' });
    // the charge nurse may withdraw a request until it is confirmed (contract §3.2)
    if ((q.status === 'pending' || q.status === 'approved' || q.status === 'assigned') && mayAct(ses, 'cancel')) out.push({ kind: 'cancel', label: c.T('nb.act.cancel') });
    return out;
  }
  // Nurses for the assignment step: the eligible ones from the pool; one already on that shift says so and stays off.
  function nurseOptions(state, q, c) {
    return (state.nurse_pool || []).filter(function (n) { return n.eligible; }).map(function (n) {
      var busy = (n.assigned || []).indexOf(q.shift_key) >= 0;
      return { id: n.id, text: c.L(n, 'qual') + ' · ' + c.L(n, 'pool'), why: busy ? c.T('nb.why.onShift') : null };
    });
  }
  function requestRow(q, state, ses, c) {
    var sh = shiftOf(state, q.shift_key);
    var idx = REQ_STEPS.indexOf(q.status);
    var hist = reqHistory(q);
    var atOf = function (s) { var e = hist.filter(function (x) { return x.status === s; }).pop(); return e ? hhmm(e.at) : ''; };
    var nurses = q.status === 'approved' ? nurseOptions(state, q, c) : [];
    var next = REQ_NEXT[q.status];
    return {
      id: q.id, status: q.status, shiftKey: q.shift_key, open: REQ_OPEN.indexOf(q.status) >= 0,
      statusText: c.T('nb.req.st.' + q.status), pill: REQ_PILL[q.status] || 'pill-calm',
      step: idx,
      steps: REQ_STEPS.map(function (s, i) { return { key: s, label: c.T('nb.step.' + s), done: idx >= i, current: idx === i, at: idx >= i ? atOf(s) : '' }; }),
      shift: sh ? shiftText(sh, c) : c.L(q, 'shift_label'),
      what: c.T('nb.req.what', { n: c.nurses(q.extra), shift: sh ? c.T('nb.shift.wt', { weekday: c.L(sh, 'weekday'), time: c.ltr(sh.start) }) : c.L(q, 'shift_label') }),
      day: sh ? shiftParts(sh, c).day : c.L(q, 'shift_label'), time: sh ? shiftParts(sh, c).time : '',
      count: q.extra, countText: c.nurses(q.extra),
      requester: roleName(c, q.requester_role || 'icu'), owner: roleName(c, q.owner_role || 'nursing'),
      unit: c.L(q, 'unit') || c.L(state.unit, 'name'),
      reason: isoPcts(c.L(q, 'reason')) || '',
      created: hhmm(q.created_at), createdFull: dmyhm(q.created_at),
      history: hist.map(function (e) {
        return { status: e.status, label: c.T('nb.req.h.' + e.status), at: hhmm(e.at), role: roleName(c, e.role), note: c.L(e, 'note') || '' };
      }),
      nurse: q.nurse ? { id: q.nurse.id, text: c.L(q.nurse, 'qual') + ' · ' + c.L(q.nurse, 'pool') } : null,
      more: (q.nurses || []).filter(function (n) { return !q.nurse || n.id !== q.nurse.id; }).map(function (n) { return n.id; }),
      toAct: sh && REQ_OPEN.indexOf(q.status) >= 0 ? untilStart(sh.off_min, c) : null,
      effect: effectOf(q, sh, c),
      nurses: nurses,
      actions: actionsOf(q, ses, c, nurses),
      next: next ? c.T('nb.next', { step: c.T('nb.step.' + next[0]), role: roleName(c, next[1]) }) : null
    };
  }
  // Newest first; with open: only the requests still on their way (pending to confirmed).
  function requestRows(state, ses, c, opts) {
    opts = opts || {};
    var list = (state && state.requests || []).slice();
    if (opts.open) list = list.filter(function (q) { return REQ_OPEN.indexOf(q.status) >= 0; });
    if (opts.mine) list = list.filter(function (q) { return (q.requester_role || 'icu') === roleOf(ses) || roleOf(ses) !== 'icu'; });
    list.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')) || String(b.id).localeCompare(String(a.id)); });
    return list.map(function (q) { return requestRow(q, state, ses, c); });
  }

  /* ---------- alerts (spec §1.4): «جديد، مستمر، تصاعد، انخفض، أُغلق»; an old alert never looks current ---------- */
  function alertOf(a) {
    // the contract's shape, with the older one (level, p_short, at, at_clock, acked_at) read the same way
    return {
      id: a.id, shift_key: a.shift_key, raw: a,
      severity: a.severity || (a.level === 'urgent' ? 'critical' : 'warning'),
      status: a.status || 'new',
      p_at_trigger: num(has(a, 'p_at_trigger') ? a.p_at_trigger : a.p_short),
      p_now: num(has(a, 'p_now') ? a.p_now : a.p_short),
      triggered_at: a.triggered_at || a.at || null, updated_at: a.updated_at || null, closed_at: a.closed_at || null,
      owner_role: a.owner_role || a.to || 'nursing',
      acked: a.acked || (a.acked_at ? { at: a.acked_at, role: a.acked_by } : null),
      history: a.history || []
    };
  }
  function alertRows(state, ses, c) {
    var list = (state && state.alerts || []).map(alertOf);
    list.sort(function (x, y) {
      var cx = x.status === 'closed', cy = y.status === 'closed';
      if (cx !== cy) return cx ? 1 : -1;
      if (cx) return String(y.closed_at || '').localeCompare(String(x.closed_at || ''));
      if (x.severity !== y.severity) return x.severity === 'critical' ? -1 : 1;
      return (y.p_now || 0) - (x.p_now || 0) || (AL_RANK[x.status] || 0) - (AL_RANK[y.status] || 0);
    });
    var canAck = can(ses, 'alerts', 'nursing');
    return list.map(function (a) {
      var r = a.raw, sh = shiftOf(state, a.shift_key);
      var closed = a.status === 'closed';
      var pair = c.pair(a.p_now, a.p_at_trigger);
      var shift = sh ? shiftText(sh, c) : (r.weekday_ar ? c.T('nb.shift.short', { weekday: c.L(r, 'weekday'), date: c.ltr(r.date_dmy), time: c.ltr(r.start) }) : c.L(r, 'shift_label'));
      var parts = sh ? shiftParts(sh, c) : { day: shift, time: '' };
      var short = c.T('nb.shift.wt', { weekday: sh ? c.L(sh, 'weekday') : c.L(r, 'weekday'), time: c.ltr(sh ? sh.start : (r.start || '')) });
      return {
        id: a.id, closed: closed, shiftKey: a.shift_key, shift: shift, day: parts.day, time: parts.time, short: short, pNow: a.p_now,
        severity: a.severity, sevText: c.T('nb.al.sev.' + a.severity), sevPill: closed ? 'lv-none' : (a.severity === 'critical' ? 'lv-critical' : 'lv-warning'),
        status: a.status, statusText: c.T('nb.al.st.' + a.status),
        trigger: pair.before, now: pair.now, nowLabel: c.T(closed ? 'nb.al.below' : 'nb.al.now'),
        triggered: hhmm(a.triggered_at), updated: hhmm(a.updated_at), closedAt: hhmm(a.closed_at),
        when: closed ? c.T('nb.al.closedAt', { t: c.ltr(hhmm(a.closed_at)) }) : c.T('nb.al.since', { t: c.ltr(hhmm(a.triggered_at)) }),
        owner: roleName(c, a.owner_role),
        cause: c.L(r, 'cause') || (typeof r.cause === 'string' ? r.cause : ''),
        history: a.history.slice(-8).map(function (e) { return { at: hhmm(e.at), p: c.pct(e.p), status: e.status ? c.T('nb.al.st.' + e.status) : '' }; }),
        acked: a.acked ? c.T('nb.al.acked', { role: roleName(c, a.acked.role) || roleName(c, 'nursing'), t: c.ltr(hhmm(a.acked.at)) }) : null,
        canAck: canAck && !a.acked && !closed
      };
    });
  }
  // the server's sentences carry bare shares («31.1%»): after Arabic words the «%» would print on the wrong side of
  // the digits, so each share is isolated for display; no number changes
  function isoPcts(s) { return typeof s === 'string' ? s.replace(/[<>]?[0-9]+(?:[.][0-9]+)?%/g, function (m) { return '⁦' + m + '⁩'; }) : s; }
  function alertPolicy(state, c) {
    var p = state && state.alert_policy;
    if (p && c.L(p, 'text')) return isoPcts(c.L(p, 'text'));
    var s = (p || (state && state.settings) || {});
    return c.T('nb.al.policy', { warn: c.ltr((s.warn || 25) + '%'), urgent: c.ltr((s.urgent || 40) + '%'), h: (p && p.scope_h) || 72 });
  }

  /* ---------- the shifts by risk (fix plan §7 نظرة الخطر): riskiest first, with open requests and time to act ---------- */
  function riskRows(state, ses, c) {
    var fc = state && state.forecast;
    if (!fc) return [];
    var reqs = (state.requests || []).filter(function (q) { return REQ_OPEN.indexOf(q.status) >= 0; });
    var als = (state.alerts || []).map(alertOf).filter(function (a) { return a.status !== 'closed'; });
    var list = fc.shifts.slice().sort(function (a, b) { return (b.p_short - a.p_short) || (a.off_min - b.off_min); });
    return list.map(function (s, i) {
      var planned = (num(s.planned_extra) > 0 || (num(s.roster_planned) !== null && s.roster_planned !== s.roster)) && num(s.p_short_planned) !== null;
      var al = als.filter(function (a) { return a.shift_key === s.shift_key; })[0] || null;
      return {
        key: s.shift_key, rank: i + 1, tonight: !!s.is_tonight, shift: shiftText(s, c), day: shiftParts(s, c).day, time: shiftParts(s, c).time,
        p: s.p_short, pct: c.pct(s.p_short), level: A.level(s.p_short, s.gap, state.settings),
        need: s.nurses_needed, roster: s.roster, gap: s.gap,
        needText: c.T('nb.risk.need', { need: s.nurses_needed, roster: s.roster }),
        planned: planned ? c.T('nb.risk.planned', { roster: s.roster_planned, pct: c.pct(s.p_short_planned) }) : null,
        toAct: untilStart(s.off_min, c),
        reqs: reqs.filter(function (q) { return q.shift_key === s.shift_key; }).map(function (q) { return { id: q.id, text: c.T('nb.req.st.' + q.status), pill: REQ_PILL[q.status] }; }),
        alert: al ? { id: al.id, text: c.T('nb.al.sev.' + al.severity) + ' · ' + c.T('nb.al.st.' + al.status), pill: al.severity === 'critical' ? 'lv-critical' : 'lv-warning' } : null
      };
    });
  }

  /* ---------- transfers (spec §5): مقترح ← بانتظار قبول المستشفى المستقبل ← مقبول ومحجوز ← بانتظار النقل ← غادر ← وصل ← مكتمل / ملغى ---------- */
  function stageOf(t) { return t.stage || (t.status === 'declined' ? 'cancelled' : (t.status === 'approved' ? 'awaiting_receiver' : 'proposed')); }
  function transferRows(state, ses, c) {
    var mine = can(ses, 'transfers', 'beds');
    var list = (state && state.transfers || []).slice();
    list.sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
    var dep = TR_STAGES.indexOf('departed');
    return list.map(function (t) {
      var st = stageOf(t), idx = TR_STAGES.indexOf(st), cancelled = st === 'cancelled';
      var hist = t.history && t.history.length ? t.history : [{ stage: st, at: t.decided_at || null, role: 'beds' }];
      var reach = cancelled ? hist.reduce(function (m, e) { return Math.max(m, TR_STAGES.indexOf(e.stage)); }, 0) : idx;
      var atOf = function (s) { var e = hist.filter(function (x) { return x.stage === s; }).pop(); return e ? hhmm(e.at) : ''; };
      // the server lists the stages allowed next (contract §3.2); without the list, the next one in order
      var allowed = Array.isArray(t.next) ? t.next : null;
      var nextKey = allowed ? (allowed.filter(function (x) { return x !== 'cancelled'; })[0] || null) : (!cancelled && idx >= 0 && idx < TR_STAGES.length - 1 ? TR_STAGES[idx + 1] : null);
      var canCancel = allowed ? allowed.indexOf('cancelled') >= 0 : (!cancelled && idx >= 0 && idx < dep);
      return {
        id: t.id, stage: st, idx: idx, cancelled: cancelled, done: st === 'complete',
        title: c.T('nb.tr.title', { n: c.T('n.patients', { n: t.count }, t.count), to: c.L(t, 'to_name'), min: t.travel_min }),
        stageText: c.T('nb.tr.st.' + st), pill: cancelled ? 'lv-none' : (st === 'complete' ? 'pill-ok' : 'pill-info'),
        steps: TR_STAGES.map(function (s, i) {
          return { key: s, label: c.T('nb.tr.st.' + s), done: reach >= i && !(cancelled && i > reach), current: !cancelled && idx === i, at: reach >= i ? atOf(s) : '', sim: !!TR_SIM[s] };
        }),
        history: hist.map(function (e) { return { label: c.T('nb.tr.st.' + e.stage), at: hhmm(e.at), role: e.role ? roleName(c, e.role) : (TR_SIM[e.stage] ? c.T('nb.tr.receiver') : '') }; }),
        // the census moves only at «غادر» (contract §3.1); before that the effect is planned, «مشروط بالتنفيذ»
        conditional: !cancelled && idx >= 0 && idx < dep,
        next: nextKey ? { to: nextKey, label: c.T('nb.tr.do.' + nextKey), sim: !!TR_SIM[nextKey], why: mine ? null : c.T('dc.why.role', { role: roleName(c, 'beds') }) } : null,
        cancel: canCancel && mine
      };
    });
  }

  /* ---------- the network (spec §7): beds free now first, sortable; each chart has its numbers ---------- */
  var NET_SORT = {
    now: function (h) { return -h.nowFree; },
    h24: function (h) { return -(h.cells[1] ? h.cells[1].p50 : 0); },
    nofree: function (h) { return h.cells[1] ? h.cells[1].noFreeP : 0; },
    travel: function (h) { return h.travel; }
  };
  function networkRows(state, c, sort) {
    var net = state && state.network;
    if (!net) return [];
    sort = sort || { key: 'now', dir: 1 };
    var rows = net.hospitals.map(function (x) {
      var now = x.cells[0] || {};
      return {
        id: x.id, name: c.L(x, 'name'), self: !!x.self, travel: x.travel_min,
        where: x.self ? c.T('net.here') : c.T('net.far', { min: x.travel_min }),
        capacity: x.capacity, census: x.census_now, nowFree: now.free, nowText: signedBeds(now.free), nowStaffed: now.staffed_beds,
        cells: x.cells.map(function (cell, i) {
          var hz = net.horizons[i] || {};
          var bd = (net.bands || []).filter(function (b) { return b.key === cell.band; })[0];
          return {
            key: cell.key, label: c.L(hz, 'label'), shift: c.L(hz, 'shift_label') || '',
            p10: cell.free_p10, p50: cell.free_p50, p80: cell.free_p80,
            p50Text: signedBeds(cell.free_p50),
            range: c.T('nb.net.range', { lo: c.ltr(signedBeds(cell.free_p80)), hi: c.ltr(signedBeds(cell.free_p10)) }),
            noFreeP: cell.p_no_free, noFree: c.pct(cell.p_no_free), band: cell.band, bandText: bd ? c.L(bd, 'label') : '',
            level: cell.band === 'room' ? 'stable' : (cell.band === 'tight' ? 'warning' : 'critical')
          };
        })
      };
    });
    var f = NET_SORT[sort.key] || NET_SORT.now;
    rows.sort(function (a, b) { return ((f(a) - f(b)) * (sort.dir || 1)) || (a.travel - b.travel); });
    return rows;
  }
  // One scale for every small chart, so the hospitals compare: from the lowest P80 (or 0) to the highest P10.
  function netScale(rows) {
    var lo = 0, hi = 1;
    rows.forEach(function (r) { r.cells.forEach(function (x) { lo = Math.min(lo, x.p80); hi = Math.max(hi, x.p10); }); });
    return { lo: lo, hi: hi };
  }

  /* ---------- capacity and census (beds) ---------- */
  function capacityModel(state, c) {
    var cen = state.census || {}, u = state.unit || {}, now = u.now || null;
    var net = state.network, self = net ? net.hospitals.filter(function (x) { return x.self; })[0] : null;
    var selfNow = self ? self.cells[0] : null;
    var staffed = now && num(now.staffed_beds) !== null ? now.staffed_beds : (selfNow ? selfNow.staffed_beds : null);
    var rows = [
      { k: c.T('nb.cap.now'), v: cen.now, strong: true },
      { k: c.T('nb.cap.base'), v: cen.base },
      { k: c.T('nb.cap.in'), v: cen.admitted },
      { k: c.T('nb.cap.out'), v: cen.discharged },
      { k: c.T('nb.cap.moved'), v: cen.transferred_out },
      { k: c.T('nb.cap.planned'), v: num(cen.planned_out) === null ? 0 : cen.planned_out, note: c.T('nb.cond') },
      { k: c.T('nb.cap.capacity'), v: u.capacity },
      { k: c.T('nb.cap.staffed'), v: staffed, note: now ? c.T('nb.cap.shift', { label: c.L(now, 'label') || '', roster: c.nurses(now.roster) }) : '' },
      { k: c.T('nb.cap.free'), v: selfNow ? selfNow.free : null, strong: true }
    ];
    return {
      rows: rows.filter(function (r) { return typeof r.v === 'number'; }),
      census: cen.now, capacity: u.capacity, staffed: staffed, planned: num(cen.planned_out) || 0,
      batches: (state.census_updates || []).slice().reverse().map(function (b) { return { id: b.id, at: dmyhm(b.received_at), admitted: b.admitted, discharged: b.discharged, done: b.acks_aa === b.total }; })
    };
  }

  /* ---------- screen 3, the risk chart: every shift in time order, the risk now and before the signals ---------- */
  function warnOf(state) {
    var p = state && state.alert_policy, s = state && state.settings;
    return p && typeof p.warn === 'number' ? p.warn : (s && typeof s.warn === 'number' ? s.warn : 25);
  }
  // «قبلها» is the server's own run without the signals (contrib.base, the why panel's first row)
  function riskBars(state, c) {
    var fc = state && state.forecast;
    if (!fc) return null;
    var cb = state.contrib || null, items = (cb && cb.items) || [];
    var sig = items.filter(function (x) { return x.group === 'signal'; }).map(function (x) { return x.id; });
    var dec = items.some(function (x) { return x.group === 'decision'; });
    var ids = c.ltr(sig.join(c.lang === 'ar' ? '، ' : ', '));
    var warn = warnOf(state);
    var rows = fc.shifts.map(function (s, i) {
      var b = sig.length && cb.base && cb.base[i] && (!cb.shift_keys || cb.shift_keys[i] === s.shift_key) ? num(cb.base[i].p_short) : null;
      return {
        key: s.shift_key, tonight: !!s.is_tonight, weekday: c.L(s, 'weekday'), time: s.start,
        label: c.T('nb.shift.wt', { weekday: c.L(s, 'weekday'), time: c.ltr(s.start) }),
        now: s.p_short, nowText: c.pct(s.p_short), before: b, beforeText: b === null ? '—' : c.pct(b),
        // the target image: at or over the alert threshold is red, under it is calm (2/12)
        level: A.riskLevel(s.p_short, { warn: warn })
      };
    });
    return {
      rows: rows, warn: warn, warnText: c.ltr(warn + '%'),
      nowLabel: sig.length ? c.T(dec ? 'nb.rc.afterDec' : (sig.length > 1 ? 'nb.rc.afterMany' : 'nb.rc.after'), { ids: ids }) : c.T('nb.rc.now'),
      beforeLabel: sig.length ? c.T('nb.rc.before') : null
    };
  }
  // a whole number with its sign, as the server gave it: «−1», «0», «+1»
  function signedN(n) { return typeof n !== 'number' ? '—' : (n > 0 ? '+' + n : String(n).replace('-', '−')); }
  // screen 3, «الجدول مقابل الحاجة (P80)»: rostered, needed and the server's nurse_balance (contract §3.6) per shift
  function rosterRows(state, c) {
    var fc = state && state.forecast;
    if (!fc) return null;
    return fc.shifts.map(function (s) {
      var planned = num(s.roster_planned) !== null && s.roster_planned !== s.roster;
      return {
        key: s.shift_key, tonight: !!s.is_tonight, weekday: c.L(s, 'weekday'), time: s.start,
        roster: s.roster, need: s.nurses_needed, balance: num(s.nurse_balance), balanceText: signedN(num(s.nurse_balance)),
        planned: planned ? c.T('nb.mx.planned', { n: s.roster_planned }) : null,
        // the balance cell carries the balance's own level, as on Tonight: +1 calm, 0 amber, −1 red (the target image)
        level: A.balLevel(num(s.nurse_balance))
      };
    });
  }
  // screen 3, «ماذا لو» for tonight: a nurse absent and one more, each the server's own trial (POST /whatif)
  function whatifRows(state, c, trials) {
    var fc = state && state.forecast;
    var t = fc ? fc.shifts.filter(function (s) { return s.is_tonight; })[0] : null;
    if (!t) return null;
    var row = function (kind, r) {
      var label = c.T(kind === -1 ? 'nb.wi.absent' : 'nb.wi.extra');
      var p = r ? num(r.p_short) : null;
      return { kind: kind, label: label, p: p, text: p === null ? '—' : c.pct(p), level: p === null ? 'none' : A.level(p, r.gap, state.settings),
        aria: c.T('nb.wi.aria', { what: label, p: p === null ? '—' : c.pct(p) }) };
    };
    return { shiftKey: t.shift_key, rows: [row(-1, trials && trials[-1]), row(1, trials && trials[1])] };
  }

  /* ---------- screen 4, the network table: each hospital × now/+24/+48/+72 (contract §3.6 cells) ---------- */
  var NET_COLS = { now: 1, h24: 1, h48: 1, h72: 1 };
  // a share after Arabic words keeps its «%» on the right side of the digits only inside an isolate
  function iso(t) { return t.charAt(0) === '⁦' ? t : '⁦' + t + '⁩'; }
  function netMatrix(state, c, sort) {
    var net = state && state.network;
    if (!net) return null;
    var sugg = net.suggestion || null;
    var cols = net.horizons.map(function (x) { return { key: x.key, label: NET_COLS[x.key] ? c.T('nb.net.col.' + x.key) : c.L(x, 'label'), shift: c.L(x, 'shift_label') || '' }; });
    var rows = net.hospitals.map(function (x, j) {
      return {
        id: x.id, order: j, name: c.L(x, 'name'), self: !!x.self, travel: x.travel_min, travelText: c.T('nb.net.min', { m: x.travel_min }),
        cap: c.ltr(x.capacity + '/' + x.census_now), target: !!(sugg && sugg.to === x.id),
        cells: x.cells.map(function (cell, k) {
          var p = num(cell.p_no_free), v = num(cell.free_p80);
          // «أقل من 1%» for a share above 0 that prints as 0 (fix plan: never «أقل 1%», never a false 0)
          var pt = p === null ? '—' : (p > 0 && p < 0.5 ? c.T('nb.net.lt1', { p: c.ltr('1%') }) : iso(c.pct(p)));
          return {
            key: cell.key, v: v, text: v === null ? '—' : signedBeds(v), p: p, nobed: c.T('nb.net.nobed', { p: pt }),
            band: cell.band || 'none', bandText: cell.band ? c.T('nb.net.band.' + cell.band) : '',
            from: !!(sugg && x.self && sugg.horizon === cell.key), to: !!(sugg && sugg.to === x.id && sugg.horizon === cell.key),
            aria: c.T('nb.net.cellAria', { h: (cols[k] || {}).label || '', n: v === null ? '—' : signedBeds(v), p: pt })
          };
        })
      };
    });
    if (sort && sort.key && sort.key !== 'list') {
      var f = sort.key === 'travel' ? function (r) { return r.travel; } : function (r) {
        var cell = r.cells.filter(function (x) { return x.key === sort.key; })[0];
        return cell && cell.v !== null ? -cell.v : 0;
      };
      rows.sort(function (a, b) { return ((f(a) - f(b)) * (sort.dir || 1)) || (a.order - b.order); });
    }
    return { cols: cols, rows: rows, count: net.hospitals.length };
  }
  /* screen 4, the transfer proposal card, in three states (coordinator, after the validation takes):
     - the server's suggestion: what moves where, within when, why; yes or no;
     - else the newest transfer while it is in flight (approved, before «مكتمل»), or the one just declined on this card
       (recentId): what was decided, the stage now and the next step, so a yes never looks like the proposal vanished;
     - else nothing proposed: «لا اقتراح», with the last transfer if there is one. */
  function proposal(state, ses, c, recentId) {
    var net = state && state.network;
    if (!net) return null;
    var s = net.suggestion, self = net.hospitals.filter(function (x) { return x.self; })[0];
    var may = can(ses, 'network', 'beds');
    if (s) {
      return {
        kind: 'proposal', id: s.id, title: c.T('nb.np.title', { id: c.ltr(s.id) }),
        move: c.T('nb.np.move', { n: c.T('n.patients', { n: s.count }, s.count), from: self ? c.L(self, 'name') : '', to: c.L(s, 'to_name') }),
        when: c.T('nb.np.when', { min: s.travel_min, within: c.T('nb.np.within.' + (NET_COLS[s.horizon] ? s.horizon : 'h24')) }),
        reason: c.L(s, 'reason'), may: may, why: may ? null : c.T('dc.why.role', { role: roleName(c, 'beds') })
      };
    }
    // the newest transfer: the highest id (the server lists the newest first; the order here does not rely on it)
    var t = (state.transfers || []).slice().sort(function (x, y) { return String(y.id).localeCompare(String(x.id)); })[0] || null;
    var st = t ? stageOf(t) : null;
    var live = !!t && st !== 'proposed' && st !== 'complete' && st !== 'cancelled';
    if (t && (live || (st === 'cancelled' && t.id === recentId))) {
      var row = transferRows(state, ses, c).filter(function (r) { return r.id === t.id; })[0];
      var from = net.hospitals.filter(function (x) { return x.id === t.from; })[0] || self;
      var names = { id: c.ltr(t.id), from: from ? c.L(from, 'name') : '', to: c.L(t, 'to_name') };
      return {
        kind: 'decided', id: null, tid: t.id, live: live, stage: st,
        title: c.T(live ? 'nb.np.approvedT' : (t.status === 'declined' ? 'nb.np.declinedT' : 'nb.np.cancelledT'), names),
        move: row ? row.title : '', stageText: c.T('nb.tr.st.' + st),
        next: live && row && row.next ? c.T('nb.next', { step: row.next.label, role: row.next.sim ? c.T('nb.tr.receiver') : roleName(c, 'beds') }) : null
      };
    }
    return { kind: 'none', id: null, none: c.T('nb.np.none'), noneWhy: c.T('nb.np.noneWhy'), last: t ? c.T('nb.np.last', { id: c.ltr(t.id), stage: c.T('nb.tr.st.' + st) }) : null };
  }

  var NB = {
    scenario: scenario, REQ_STEPS: REQ_STEPS, TR_STAGES: TR_STAGES, hhmm: hhmm, dmyhm: dmyhm, issued: issued, untilStart: untilStart, shiftText: shiftText, shiftParts: shiftParts,
    requestRows: requestRows, requestRow: requestRow, nurseOptions: nurseOptions, alertRows: alertRows, alertPolicy: alertPolicy,
    riskRows: riskRows, transferRows: transferRows, networkRows: networkRows, netScale: netScale, capacityModel: capacityModel,
    mayAct: mayAct, riskBars: riskBars, rosterRows: rosterRows, whatifRows: whatifRows, netMatrix: netMatrix, proposal: proposal, signedN: signedN, warnOf: warnOf
  };
  if (NODE) { module.exports = NB; return; }
  root.TebyanNB = NB;

  /* ================= the DOM side ================= */
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  var doc = root.document;
  function H() { return h.H(); }
  function C() { return A.ctx(H().dict()); }
  var picked = {};     // the nurse chosen per request, kept across re-renders

  // Rebuilding a list keeps the keyboard focus where it was (fix plan §8): elements carry data-k.
  function keepFocus(box, fn) {
    var a = doc.activeElement, key = a && box.contains(a) ? a.getAttribute('data-k') : null;
    fn();
    if (!key) return;
    var all = box.querySelectorAll('[data-k]');
    for (var i = 0; i < all.length; i++) if (all[i].getAttribute('data-k') === key) { all[i].focus(); return; }
  }
  // Only rebuild when the rows changed: no flicker, no lost focus, on every state event.
  function same(refs, key, model) { var s = JSON.stringify(model); if (refs[key] === s) return true; refs[key] = s; return false; }

  // A single choice as a radio group (fix plan §8): role=radio buttons, arrow keys move and choose, one tab stop.
  function radioGroup(label, items, cur, on, cls) {
    var g = el('div', 'nb-radios' + (cls ? ' ' + cls : ''));
    g.setAttribute('role', 'radiogroup');
    g.setAttribute('aria-label', label);
    var list = [];
    items.forEach(function (it) {
      var b = el('button', 'nb-radio'); b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(it.value === cur));
      b.setAttribute('data-k', 'r:' + label + ':' + String(it.value));
      if (it.aria) b.setAttribute('aria-label', it.aria);
      b.append(el('span', 'nb-dot'));
      var t = el('span', 'nb-rl');
      if (it.ltr) t.append(h.ltr(it.ltr));
      if (it.text) { if (it.ltr) t.append(doc.createTextNode(' · ')); t.append(doc.createTextNode(it.text)); }
      b.append(t);
      if (it.why) h.disable(b, it.why);
      b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') === 'true') return; on(it.value); });
      list.push(b);
      g.append(b);
    });
    var live = list.filter(function (b) { return b.getAttribute('aria-disabled') !== 'true'; });
    var stop = list.filter(function (b) { return b.getAttribute('aria-checked') === 'true'; })[0] || live[0] || list[0];
    list.forEach(function (b) { b.tabIndex = b === stop ? 0 : -1; });
    g.addEventListener('keydown', function (e) {
      var rtl = doc.documentElement.dir === 'rtl';
      var nextK = ['ArrowDown', rtl ? 'ArrowLeft' : 'ArrowRight'], prevK = ['ArrowUp', rtl ? 'ArrowRight' : 'ArrowLeft'];
      var d = nextK.indexOf(e.key) >= 0 ? 1 : prevK.indexOf(e.key) >= 0 ? -1 : 0;
      if (!d || !live.length) return;
      e.preventDefault();
      var i = live.indexOf(doc.activeElement);
      var n = live[(i + d + live.length) % live.length];
      n.focus(); n.click();
    });
    return g;
  }

  // A real table; under 768px each row becomes a card, every cell with its column name (data-label).
  function table(cls, head, film) {
    var wrap = el('div', 'nb-tw');
    var t = el('table', 'nb-tbl' + (cls ? ' ' + cls : ''));
    if (film) wrap.setAttribute('data-film', film);
    var thead = el('thead'), tr = el('tr'), tb = el('tbody');
    head.forEach(function (x) {
      var th = el('th', x.cls || null); th.scope = 'col';
      if (x.node) th.append(x.node); else th.textContent = x.text;
      if (x.sort) th.setAttribute('aria-sort', x.sort);
      tr.append(th);
    });
    thead.append(tr); t.append(thead, tb); wrap.append(t);
    return { root: wrap, table: t, body: tb, head: head };
  }
  function td(tw, i, cls) { var c = el('td', cls || null); c.setAttribute('data-label', tw.head[i].text || ''); return c; }

  // A shift's hours under its day: a line in the page's direction holding the isolated LTR hours.
  function timeLine(t) { var s = el('span', 'nb-time tm'); s.append(h.ltr(t)); return s; }

  // The steps of a request or a transfer as an ordered list: done, current, and the time each was reached.
  function steps(list, cls) {
    var ol = el('ol', 'nb-steps n' + list.length + (cls ? ' ' + cls : ''));
    list.forEach(function (s) {
      var li = el('li', (s.done ? 'done' : '') + (s.current ? ' current' : '') + (s.sim ? ' sim' : ''));
      if (s.current) li.setAttribute('aria-current', 'step');
      li.append(el('span', 'nb-sl', s.label));
      if (s.sim) li.append(el('span', 'nb-simtag', C().T('nb.sim')));
      if (s.at) li.append(h.ltr(s.at, 'nb-st'));
      ol.append(li);
    });
    return ol;
  }

  // Every action: busy at once («جارٍ الإرسال…»), the server's reason on a refusal (a 409 says why), then the state.
  function send(b, url, body, ok) {
    if (b && b.getAttribute('aria-disabled') === 'true') return;
    var done = b ? h.busy(b, 'send') : function () {};
    H().post(url, body).then(function (r) {
      done();
      if (r.status >= 300 || r.status === 0) H().toast(H().reasonOf(r)); else if (ok) H().toast(ok);
      H().fetchState();
    });
  }
  var REQ_URL = { approve: '/requests/decide', decline: '/requests/decide', assign: '/requests/assign', confirm: '/requests/confirm', start: '/requests/start', cancel: '/requests/cancel' };
  function reqBody(kind, row) {
    var b = { request_id: row.id };
    if (kind === 'approve' || kind === 'decline') b.decision = kind;
    if (kind === 'assign') b.nurse_id = picked[row.id];
    return b;
  }
  function pickedNurse(row) {
    var ok = row.nurses.filter(function (n) { return !n.why; });
    if (!ok.some(function (n) { return n.id === picked[row.id]; })) picked[row.id] = ok.length ? ok[0].id : null;
    return picked[row.id];
  }
  function nursePicker(row, rerender) {
    var c = C();
    pickedNurse(row);
    var box = el('div', 'nb-pick');
    var lab = c.T('nb.pick', { id: row.id });
    box.append(el('p', 'nb-pick-h', lab));
    box.append(radioGroup(lab, row.nurses.map(function (n) { return { value: n.id, ltr: n.id, text: n.text, why: n.why }; }), picked[row.id],
      function (v) { picked[row.id] = v; rerender(); }, 'nb-nurses'));
    return box;
  }
  function actionButtons(row, opts) {
    var wrap = el('div', 'nb-acts acts');
    var quiet = !!(opts && opts.quiet);
    row.actions.forEach(function (a) {
      var b = btn(a.primary && !quiet ? 'btn-go' : (a.kind === 'cancel' ? 'btn-quiet' : ''), a.label, function () {
        if (a.kind === 'assign' && opts && opts.panel) { assignPanel(row); return; }
        send(b, REQ_URL[a.kind], reqBody(a.kind, row));
      });
      b.setAttribute('data-k', 'req:' + row.id + ':' + a.kind);
      if (a.film) b.setAttribute('data-film', a.film);
      if (a.why) h.disable(b, a.why);
      if (a.kind === 'assign' && !(opts && opts.panel) && !picked[row.id]) h.disable(b, C().T('nb.why.noNurse'));
      wrap.append(b);
    });
    return wrap;
  }
  // The requests table assigns in a side panel: the request, the qualified nurses as a radio group, one button.
  function assignPanel(row) {
    var c = C();
    var body = el('div', 'nb-panel');
    function draw() {
      clear(body);
      var head = el('p', 'nb-req-line');
      head.append(h.ltr(row.id), doc.createTextNode(' · ' + row.countText + ' · ' + row.shift));
      body.append(head);
      if (row.effect) { var e = el('p', 'nb-eff'); h.segs(e, row.effect); body.append(e); }
      body.append(nursePicker(row, draw));
      var go = btn('btn-go', c.T('nb.act.assign'), function () { send(go, REQ_URL.assign, reqBody('assign', row)); V.panel(null); });
      go.setAttribute('data-film', 'req-assign-ok');
      if (!picked[row.id]) h.disable(go, c.T('nb.why.noNurse'));
      body.append(go);
    }
    draw();
    V.panel(c.T('nb.assign.title', { id: row.id }), [body]);
  }

  // A request as a card: what, why, the five steps, the effect on the risk, the nurse, and the next action.
  function requestCard(row, rerender, opts) {
    var c = C();
    // a pending request is the decision of this card: «.decide .acts .btn-go» stays a way to press it (the film)
    var box = el('div', 'nb-req' + (row.open ? '' : ' is-closed') + (row.status === 'pending' ? ' decide' : ''));
    box.setAttribute('data-film', 'req-' + row.id);
    var hd = el('div', 'nb-req-h');
    var t = el('p', 'nb-req-line');
    t.append(h.ltr(row.id, 'nb-id'), doc.createTextNode(' · ' + c.T('nb.req.from', { who: row.requester, unit: row.unit })));
    hd.append(t, el('span', 'pill ' + row.pill, row.statusText));
    box.append(hd);
    var what = el('p', 'nb-req-what', row.what);
    if (row.toAct) what.append(el('span', 'tm', ' · ' + c.T('nb.req.starts') + ' ' + row.toAct));
    box.append(what);
    if (row.effect) { var e = el('p', 'nb-eff'); h.segs(e, row.effect); box.append(e); }
    box.append(steps(row.steps));
    if (row.nurse) {
      var n = el('p', 'nb-nurse');
      n.append(doc.createTextNode(c.T('nb.req.nurse') + ' '), h.ltr(row.nurse.id), doc.createTextNode(' · ' + row.nurse.text));
      row.more.forEach(function (id) { n.append(doc.createTextNode(' · '), h.ltr(id)); });
      box.append(n);
    }
    if (row.status === 'approved' && row.actions.some(function (a) { return a.kind === 'assign'; })) box.append(nursePicker(row, rerender));
    if (row.actions.length) box.append(actionButtons(row, opts));
    if (row.next && !row.actions.some(function (a) { return a.primary; })) box.append(el('p', 'nb-next tm', row.next));
    if (row.step >= 0 && row.step < 3) box.append(el('p', 'nb-req-note tm', c.T('nb.req.note')));
    var meta = el('p', 'nb-req-meta tm');
    meta.append(h.ltr(row.createdFull || row.created));
    if (row.reason) meta.append(doc.createTextNode(' · ' + row.reason));
    box.append(meta);
    return box;
  }

  // The alerts table (spec §1.4): status, shift, risk at trigger and now, history, owner and time, action.
  function alertTable(rows) {
    var c = C();
    var tw = table('nb-alerts', [{ text: c.T('nb.al.h.state') }, { text: c.T('nb.al.h.shift') }, { text: c.T('nb.al.h.trigger') }, { text: c.T('nb.al.h.now') },
      { text: c.T('nb.al.h.hist') }, { text: c.T('nb.al.h.owner') }, { text: c.T('nb.al.h.act') }]);
    rows.forEach(function (a) {
      var tr = el('tr', a.closed ? 'is-closed' : null);
      tr.setAttribute('data-film', 'al-' + a.id);
      var s = td(tw, 0); s.append(el('span', 'pill ' + a.sevPill, a.sevText), el('span', 'nb-alst' + (a.closed ? ' closed' : ''), a.statusText));
      var sh = td(tw, 1); sh.append(el('span', 'nb-day', a.day));
      if (a.time) sh.append(timeLine(a.time));
      sh.append(el('span', 'nb-sub tm', a.when));
      var tg = td(tw, 2, 'num'); tg.append(h.ltr(a.trigger, 'v'));
      var nw = td(tw, 3, 'num'); nw.append(h.ltr(a.now, 'v strong'));
      if (a.closed) nw.append(el('span', 'nb-sub tm', a.nowLabel));
      var hs = td(tw, 4);
      if (a.history.length) {
        var ol = el('ol', 'nb-hist nb-inline');
        a.history.forEach(function (e) {
          var li = el('li'); li.append(h.ltr(e.at, 'tm'), doc.createTextNode(' '), h.ltr(e.p, 'v strong'));
          if (e.status) li.append(doc.createTextNode(' ' + e.status));
          ol.append(li);
        });
        hs.append(ol);
      } else hs.append(el('span', 'tm', '—'));
      var ow = td(tw, 5); ow.append(el('span', null, a.owner));
      if (a.cause) ow.append(el('span', 'nb-sub tm', c.T('nb.al.cause', { c: a.cause })));
      var ac = td(tw, 6);
      if (a.acked) ac.append(el('span', 'nb-sub tm', a.acked));
      else if (a.canAck) {
        var b = btn('', c.T('al.ack'), function () { send(b, '/alerts/ack', { alert_id: a.id }); }, 'check');
        b.setAttribute('data-k', 'al:' + a.id); ac.append(b);
      } else ac.append(el('span', 'tm', a.closed ? '—' : c.T('al.open.state')));
      tr.append(s, sh, tg, nw, hs, ow, ac);
      tw.body.append(tr);
    });
    return tw;
  }

  // A chart's own footnote: the issue time of the forecast and «مصادر الأرقام» (fix plan §2.1, §7).
  function footnote(state) {
    var p = el('p', 'meta nb-foot');
    p.append(h.icon('clock'), el('span', null, issued(state, C())), h.sourcesLink());
    return p;
  }
  // The pages gate themselves when the adapter has no entry for them (myrequests, capacity): loading, or ready.
  function gate(vm) {
    if (vm && !vm.empty) return vm;
    return H().state() ? { ready: true } : { loading: C().T('state.loading') };
  }
  if (A && A.pages) {
    // the adapter's page table is shared; these two only say "loading" or "ready" (listGate), like requests and transfers
    if (!A.pages.myrequests) A.pages.myrequests = A.pages.requests;
    if (!A.pages.capacity) A.pages.capacity = A.pages.transfers;
  }

  NB.ui = { keepFocus: keepFocus, same: same, radioGroup: radioGroup, table: table, td: td, steps: steps, send: send, requestCard: requestCard, timeLine: timeLine,
    alertTable: alertTable, actionButtons: actionButtons, footnote: footnote, gate: gate, ctx: C };

  /* ---------- «طلباتي» (ICU): own requests, their steps, cancel before confirmation, start the shift ---------- */
  V.page('myrequests', {
    build: function (main) { h.pageHead(main, 'myrequests'); var b = el('div'); b.style.display = 'contents'; main.append(b); return { box: b }; },
    render: function (refs, vm) {
      var b = h.guard(refs, gate(vm), function (bx) {
        var x = {};
        x.c = card('nb-mine');
        x.hh = h.cardHead('', '');
        x.list = el('div', 'nb-reqs');
        x.c.append(x.hh.root, x.list);
        bx.append(x.c);
        return x;
      });
      if (!b) return;
      var st = H().state(), ses = H().session(), c = C();
      var rows = requestRows(st, ses, c, { mine: true });
      txt(b.hh.title, c.T('nb.mine.title'));
      txt(b.hh.sub, c.T('nb.mine.sub'));
      if (same(refs, 'sig', [rows, c.lang])) return;
      keepFocus(b.list, function () {
        clear(b.list);
        if (!rows.length) { b.list.append(el('p', 'empty', c.T('nb.mine.none'))); return; }
        rows.forEach(function (r) { b.list.append(requestCard(r, function () { refs.sig = null; H().render(); })); });
      });
    }
  });

  /* ---------- «السعة والإشغال» (beds): census now, in, out, moved, planned out, capacity, staffed beds ---------- */
  V.page('capacity', {
    build: function (main) { h.pageHead(main, 'capacity'); var b = el('div'); b.style.display = 'contents'; main.append(b); return { box: b }; },
    render: function (refs, vm) {
      var b = h.guard(refs, gate(vm), function (bx) {
        var x = {};
        var row = el('div', 'grid12');
        x.main = card('c7 nb-cap');
        x.main.setAttribute('data-film', 'capacity');
        x.side = card('c5');
        row.append(x.main, x.side);
        bx.append(row);
        return x;
      });
      if (!b) return;
      var st = H().state(), c = C();
      var m = capacityModel(st, c);
      if (same(refs, 'sig', [m, c.lang, st.times])) return;
      clear(b.main);
      var hh = h.cardHead(c.T('nb.cap.title'), c.T('nb.cap.sub'));
      b.main.append(hh.root);
      b.main.append(bedStrip(m, c));
      var kv = el('dl', 'nb-kv');
      m.rows.forEach(function (r) {
        var dt = el('dt', null, r.k), dd = el('dd', r.strong ? 'strong' : null);
        dd.append(h.ltr(String(r.v), 'v'));
        if (r.note) dd.append(el('span', 'nb-sub tm', r.note));
        kv.append(dt, dd);
      });
      b.main.append(kv);
      var foot = el('p', 'meta nb-foot');
      foot.append(h.icon('clock'), el('span', null, scenario(st, c)));
      b.main.append(foot);
      clear(b.side);
      b.side.append(el('h2', 'card-t', c.T('nb.cap.batches')));
      if (!m.batches.length) b.side.append(el('p', 'empty', c.T('nb.cap.noBatch')));
      else {
        var tw = table('', [{ text: c.T('nb.cap.h.id') }, { text: c.T('nb.cap.h.at') }, { text: c.T('nb.cap.h.in') }, { text: c.T('nb.cap.h.out') }]);
        m.batches.forEach(function (x) {
          var tr = el('tr');
          var a = td(tw, 0); a.append(h.ltr(x.id));
          var t = td(tw, 1); t.append(h.ltr(x.at));
          var i = td(tw, 2, 'num'); i.append(h.ltr(String(x.admitted), 'v'));
          var o = td(tw, 3, 'num'); o.append(h.ltr(String(x.discharged), 'v'));
          tr.append(a, t, i, o); tw.body.append(tr);
        });
        b.side.append(tw.root);
      }
      b.side.append(el('p', 'tm small-note nb-cap-note', c.T('nb.cap.note')));
    }
  });

  // The unit's beds as one row of squares with a numeric axis: occupied, free with a nurse, without a nurse; the
  // list of numbers next to it is the table alternative. Pure counts from /state, nothing forecast.
  function bedStrip(m, c) {
    var wrap = el('figure', 'nb-beds');
    if (typeof m.capacity !== 'number') return wrap;
    var grid = el('div', 'nb-bedrow');
    grid.setAttribute('aria-hidden', 'true');
    grid.style.gridTemplateColumns = 'repeat(' + m.capacity + ', minmax(0, 1fr))';
    for (var i = 1; i <= m.capacity; i++) {
      var k = i <= m.census ? 'occ' : (typeof m.staffed === 'number' && i <= m.staffed ? 'free' : 'unstaffed');
      grid.append(el('i', 'nb-bed ' + k + (i > m.census - m.planned && i <= m.census ? ' planned' : '')));
    }
    var axis = el('div', 'nb-axis');
    axis.setAttribute('aria-hidden', 'true');
    for (var t = 0; t <= m.capacity; t += 5) { var s = el('span', null, String(t)); s.style.insetInlineStart = (t / m.capacity * 100) + '%'; axis.append(s); }
    var leg = el('figcaption', 'legend');
    leg.append(h.legendItem('nb-lg occ', c.T('nb.cap.lg.occ')), h.legendItem('nb-lg free', c.T('nb.cap.lg.free')), h.legendItem('nb-lg unstaffed', c.T('nb.cap.lg.unstaffed')));
    if (m.planned) leg.append(h.legendItem('nb-lg planned', c.T('nb.cap.lg.planned')));
    wrap.append(grid, axis, leg);
    return wrap;
  }
})(this);
