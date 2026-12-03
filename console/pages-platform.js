'use strict';
/* المنصة (fix plan §1.7, §2.1, §7 of Wed 2/12): the super admin's workspace, with no clinical page in it.
   - صحة النظام (home): three separate states («الخدمة تعمل» / «البيانات حديثة» / «المحرك صالح لإنتاج توقع»), the
     measured engine time («<1 ms» under one millisecond), the app and model versions, the last check with its date,
     build id and a link to the test report (console/test-report.txt). No internal paths, no fixed sentences.
   - التكامل مع حكيم: the feed, the simulated sends (OR list, census update), clearly marked as simulation, and the
     HL7 traffic with «نوع الرسالة» and «تصنيف الحدث» as two named columns.
   - المستشفيات: one row per hospital (units, data freshness, integration status) and a detail view per hospital.
   - الافتراضات: every parameter with a readable name and a source type (علمي / افتراض الفريق / إعداد المستشفى);
     every role opens it through «مصادر الأرقام».
   - سجل التدقيق: a readable summary first (who, role, hospital, what, when), the technical detail on expand.
   Helpers: TebyanAP (pages-admin.js). Every number is the server's. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  function AP() { return root.TebyanAP; }
  function H() { return h.H(); }
  function T(k, v, n) { return H().t(k, v, n); }
  function L(o, base) { return AP().L(o, base); }
  function has(o, k) { return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k); }
  function num(n) { return root.TebyanI18n.num(n); }

  /* ---------- صحة النظام ---------- */
  function tile(box) {
    var s = el('section', 'ap-st');
    var top = el('div', 'ap-st-top');
    var ic = el('span', 'ap-st-ic');
    var t = el('h3', 'ap-st-t');
    top.append(ic, t);
    var lv = el('span');
    var p = el('p', 'ap-st-d');
    s.append(top, lv, p);
    box.append(s);
    var shown = null;
    return {
      set: function (level, title, word, detail) {
        if (shown !== level) { clear(ic); ic.append(h.icon(level === 'stable' ? 'check' : level === 'warning' ? 'hourglass' : 'x')); shown = level; }
        s.className = 'ap-st ap-st-' + level;
        txt(t, title);
        clear(lv); lv.append(AP().pill(level, word));
        txt(p, detail);
      }
    };
  }
  V.page('health', {
    build: function (main) { return AP().frame(main, 'health'); },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.states = card('ap-card ap-states');
        o.states.setAttribute('data-film', 'health-states');
        o.statesT = el('h2', 'card-t');
        var grid = el('div', 'ap-st3');
        o.states.append(o.statesT, grid);
        o.svc = tile(grid); o.data = tile(grid); o.eng = tile(grid);
        o.wait = el('p', 'ap-sub');
        o.states.append(o.wait);
        var two = el('div', 'ap-2');
        o.info = AP().section(''); o.infoBox = el('div'); o.info.root.append(o.infoBox);
        o.check = AP().section(''); o.checkBox = el('div'); o.check.root.append(o.checkBox);
        two.append(o.info.root, o.check.root);
        o.runs = AP().section(''); o.runsSub = el('p', 'ap-sub'); o.runsBox = el('div'); o.runs.root.append(o.runsSub, o.runsBox);
        box.append(o.states, two, o.runs.root);
        return o;
      });
      if (!b) return;
      var ap = AP(), st = H().state(), hl = st.health || null, times = st.times || {};
      txt(b.statesT, T('ap.h.states'));
      var svcOk = !!(hl && hl.service && hl.service.ok);
      var fresh = !!(hl && hl.data && hl.data.fresh);
      var dataAt = (hl && hl.data && hl.data.data_at) || times.data_at || null;
      var engOk = !!(hl && hl.engine && hl.engine.ok);
      var engMs = hl && hl.engine ? hl.engine.ms : null;
      var futures = hl && hl.engine && typeof hl.engine.futures === 'number' ? hl.engine.futures : null;
      b.wait.hidden = !!hl;
      txt(b.wait, T('ap.h.notYet'));
      var feedOk = !!(st.feed && st.feed.connected);
      b.svc.set(svcOk ? 'stable' : 'critical', T(svcOk ? 'ap.h.svc.ok' : 'ap.h.svc.bad'), T(svcOk ? 'ap.h.ok' : 'ap.h.down'),
        T(svcOk ? 'ap.h.svc.okD' : 'ap.h.svc.badD') + ' · ' + T(feedOk ? 'v9.ap.feed.ok' : 'v9.ap.feed.cut'));
      b.data.set(fresh ? 'stable' : 'warning', T(fresh ? 'ap.h.data.ok' : 'ap.h.data.bad'), T(fresh ? 'ap.h.ok' : 'ap.h.stale'),
        dataAt ? T('ap.h.data.at', { t: ap.iso(ap.when(dataAt)) }) : T(fresh ? 'ap.h.data.none' : 'ap.h.data.cutNone'));
      b.eng.set(engOk ? 'stable' : 'critical', T(engOk ? 'ap.h.eng.ok' : 'ap.h.eng.bad'), T(engOk ? 'ap.h.ok' : 'ap.h.down'),
        typeof engMs === 'number' ? T('ap.h.eng.d', { ms: ap.iso(ap.ms(engMs)), n: futures === null ? '—' : num(futures) }) : T('ap.h.eng.none'));
      // the versions and the times
      txt(b.info.title, T('ap.h.info'));
      clear(b.infoBox);
      b.infoBox.append(ap.facts([
        [T('ap.h.ms'), ap.ltr(ap.ms(engMs))],
        [T('ap.h.futures'), ap.ltr(futures === null ? null : num(futures))],
        [T('ap.h.app'), ap.ltr(hl && hl.app_version, 'mono')],
        [T('ap.h.model'), ap.ltr(hl && hl.model_version, 'mono')],
        [T('ap.br.engineAt'), ap.ltr(ap.when((hl && hl.engine && hl.engine.run_at) || times.engine_run_at))],
        [T('ap.br.dataAt'), dataAt ? ap.ltr(ap.when(dataAt)) : T('ap.h.data.noneShort')],
        [T('ap.h.mode'), T('ap.h.sim')]
      ], T('ap.h.info')));
      // the last check, linked to its report
      txt(b.check.title, T('ap.h.check'));
      clear(b.checkBox);
      var lc = hl && hl.last_check;
      if (!lc) b.checkBox.append(el('p', 'ap-sub', T('ap.h.noCheck')));
      else {
        var res = el('span', 'ap-inline');
        res.append(AP().pill(lc.fail ? 'critical' : 'stable', lc.fail ? T('ap.h.failN', { n: lc.fail }, lc.fail) : T('ap.h.allPass')),
          el('span', null, T('ap.h.passOf', { pass: num(lc.pass), tests: num(lc.tests) })));
        b.checkBox.append(ap.facts([
          [T('v9.t.devAt'), ap.ltr(ap.when(lc.at))],
          [T('ap.h.build'), ap.ltr(lc.build_id, 'mono')],
          [T('ap.h.result'), res]
        ], T('ap.h.check')));
        if (lc.report) {
          var a = el('a', 'ap-link');
          a.href = lc.report; a.target = '_blank'; a.rel = 'noopener';
          a.append(h.icon('file-text', 'ic-sm'), el('span', null, T('ap.h.report')));
          b.checkBox.append(a);
        } else b.checkBox.append(el('p', 'ap-sub', T('ap.h.noReport')));
      }
      // the last engine runs, from the audit trail (measured times)
      txt(b.runs.title, T('ap.h.runs'));
      txt(b.runsSub, T('ap.h.runsSub'));
      clear(b.runsBox);
      var runs = (st.log_recent || []).filter(function (e) { return e.event === 'forecast'; }).slice(0, 8);
      b.runs.root.hidden = !st.log_recent;
      b.runsBox.append(ap.table([T('v9.t.devAt'), T('ap.h.runWhy'), T('ap.h.ms')], runs.map(function (e) {
        return [ap.ltr(ap.when(e.at)), T('ap.why.' + e.reason) === 'ap.why.' + e.reason ? String(e.reason || '') : T('ap.why.' + e.reason), ap.ltr(ap.ms(e.ms))];
      }), { caption: T('ap.h.runs'), empty: T('ap.h.noRuns') }));
    }
  });

  /* ---------- الافتراضات ---------- */
  // The source type of each parameter (fix plan §7). A key not listed falls back on its kind in the config.
  var SRC = { capacity: 'hosp', ratio: 'sci', rosterDay: 'hosp', rosterEve: 'hosp', rosterNight: 'hosp', level: 'hosp',
    census: 'team', admitsPerDay: 'team', meanLosDays: 'team', priorA: 'team', priorB: 'team', qRed: 'team', qYellow: 'team',
    qGreen: 'team', edDelayMinH: 'team', edDelayMaxH: 'team', futures: 'team', seed: 'team', orCancelA: 'sci', orCancelB: 'sci',
    qCardiac: 'team', qNeuro: 'team', networkFutures: 'team' };
  var KIND = { given: 'hosp', example: 'hosp', choice: 'team', assumption: 'team', team: 'team' };
  var PCT = { qRed: 1, qYellow: 1, qGreen: 1, qCardiac: 1, qNeuro: 1 };
  function srcType(p) { return SRC[p.key] || KIND[p.kind] || 'team'; }
  function pval(p) {
    if (typeof p.value !== 'number') return String(p.value);
    if (p.key === 'level') return 'P' + Math.round(p.value * 100);
    if (PCT[p.key]) return Math.round(p.value * 100) + '%';
    if (p.key === 'seed') return String(p.value);
    return num(p.value);
  }
  function known(k) { var d = H().dict(); return d && Object.prototype.hasOwnProperty.call(d, k); }
  V.page('assumptions', {
    build: function (main) { var r = AP().frame(main, 'assumptions'); r.show = 'all'; return r; },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.top = AP().note('');
        o.sec = AP().section('');
        o.rg = AP().radios('ap-src', ['all', 'sci', 'team', 'hosp'], function (v) { refs.show = v; H().render(); }, 'ap-rg-seg');
        o.legend = el('dl', 'ap-types');
        o.box = el('div');
        o.sec.root.append(o.rg.root, o.legend, o.box);
        box.append(o.top, o.sec.root);
        return o;
      });
      if (!b) return;
      var ap = AP(), st = H().state();
      txt(b.top.lastChild, T('ap.as.note'));
      txt(b.sec.title, T('ap.as.title'));
      ap.keepFocus(b.sec.root, function () {
        b.rg.update(T('ap.as.filter'), refs.show, function (v, node) { node.append(el('span', null, T('ap.as.type.' + v))); });
      });
      clear(b.legend);
      ['sci', 'team', 'hosp'].forEach(function (k) { b.legend.append(el('dt', null, T('ap.as.type.' + k)), el('dd', null, T('ap.as.def.' + k))); });
      clear(b.box);
      var list = (st.params || []).filter(function (p) { return refs.show === 'all' || srcType(p) === refs.show; });
      b.box.append(ap.table([T('pl.param'), T('pl.value'), T('ap.as.type'), T('pl.source')], list.map(function (p) {
        var ty = srcType(p);
        var name = known('ap.prm.' + p.key) ? T('ap.prm.' + p.key) : (L(p, 'label') || p.key);
        var src = known('ap.psrc.' + p.key) ? T('ap.psrc.' + p.key) : (L(p, 'source') || '');
        return [name, ap.ltr(pval(p)), ap.pill(ty === 'sci' ? 'info' : ty === 'hosp' ? 'line' : 'none', T('ap.as.type.' + ty)), src];
      }), { rowHead: true, caption: T('ap.as.title'), empty: st.params ? T('ap.none') : T('ap.as.notYet') }));
    }
  });

  /* ---------- سجل التدقيق: the readable line first, the technical detail on expand ---------- */
  var IDS = ['signal_id', 'request_id', 'list_id', 'batch_id', 'transfer_id', 'alert_id', 'control_id', 'user_id'];
  function evName(ev) { var k = 'ap.ev.' + ev; return known(k) ? T(k) : String(ev || ''); }
  function auditWho(e) {
    var r = e.role || (e.actor && typeof e.actor === 'object' ? e.actor.role : null);
    return r ? T('role.' + r + '.short') : T('ap.au.system');
  }
  function auditHospital(e, st) {
    var x = e.hospital;
    if (x === null && has(e, 'hospital')) return T('ap.au.platform');
    if (x && typeof x === 'object') return L(x, 'name') || x.id;
    if (L(e, 'hospital_name')) return L(e, 'hospital_name');
    var list = st.hospitals || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === x) return L(list[i], 'name');
    if (st.hospital && x === st.hospital.id) return L(st.hospital, 'name');
    return x || '—';
  }
  function auditWhat(e) {
    if (L(e, 'action')) return L(e, 'action');
    if (L(e, 'summary')) return L(e, 'summary');
    var id = null;
    for (var i = 0; i < IDS.length && !id; i++) if (e[IDS[i]]) id = e[IDS[i]];
    return evName(e.event) + (id ? ' · ' + id : '');
  }
  function detailOf(e) {
    var d = el('dl', 'ap-dl');
    var src = e.detail && typeof e.detail === 'object' ? e.detail : e;
    Object.keys(src).forEach(function (k) {
      if (/^(summary|action)_/.test(k) || k === 'detail') return;
      var v = src[k];
      var dd = el('dd', 'mono', typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v));
      dd.dir = 'ltr';
      d.append(el('dt', 'mono', k), dd);
    });
    return d;
  }
  V.page('audit', {
    build: function (main) { var r = AP().frame(main, 'audit'); r.show = 'all'; r.open = {}; return r; },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.sec = AP().section('');
        o.sub = el('p', 'ap-sub');
        o.kinds = el('div', 'ap-kinds');
        o.box = el('div');
        o.sec.root.append(o.sub, o.kinds, o.box);
        box.append(o.sec.root);
        return o;
      });
      if (!b) return;
      var ap = AP(), st = H().state();
      var log = Array.isArray(st.audit) ? st.audit : (Array.isArray(st.log_recent) ? st.log_recent : []);
      txt(b.sec.title, T('ap.au.title'));
      txt(b.sub, T(st.hospital && !st.hospitals ? 'ap.au.subOne' : 'ap.au.sub', { hospital: L(st.hospital, 'name') }));
      // one filter: the kind of event (a single choice, so a radio group); rebuilt only when the kinds change
      var kinds = ['all'];
      log.forEach(function (e) { if (kinds.indexOf(e.event) < 0) kinds.push(e.event); });
      if (kinds.indexOf(refs.show) < 0) refs.show = 'all';
      if (b.kindsKey !== kinds.join('|')) {
        b.kindsKey = kinds.join('|');
        clear(b.kinds);
        b.rg = ap.radios('ap-audit', kinds, function (v) { refs.show = v; H().render(); }, 'ap-rg-seg');
        b.kinds.append(b.rg.root);
      }
      ap.keepFocus(b.kinds, function () {
        b.rg.update(T('ap.au.filter'), refs.show, function (v, node) { node.append(el('span', null, v === 'all' ? T('pl.all') : evName(v))); });
      });
      var rows = log.filter(function (e) { return refs.show === 'all' || e.event === refs.show; });
      ap.keepFocus(b.box, function () {
        clear(b.box);
        b.box.append(ap.table([T('v9.t.devAt'), T('ap.au.who'), T('ap.au.hospital'), T('ap.au.what'), T('ap.au.more')], rows.map(function (e) {
          var k = String(e.seq !== undefined ? e.seq : e.id);
          var open = !!refs.open[k];
          var tg = btn('btn-sm btn-quiet ap-tg', T(open ? 'ap.au.less' : 'ap.au.detail'), function () { refs.open[k] = !open; H().render(); }, 'chevron-down');
          tg.setAttribute('aria-expanded', String(open));
          tg.setAttribute('data-k', 'au-' + k);
          tg.classList.toggle('open', open);
          return { cells: [ap.ltr(ap.when(e.at)), auditWho(e), auditHospital(e, st), auditWhat(e), tg], after: open ? detailOf(e) : null };
        }), { caption: T('ap.au.title'), empty: T('ap.au.none') }));
      });
    }
  });

  /* ---------- التكامل مع حكيم ---------- */
  function kindName(k) { var key = 'ap.hk.kind.' + k; return k ? (known(key) ? T(key) : String(k)) : '—'; }
  V.page('hakeem', {
    build: function (main) { var r = AP().frame(main, 'hakeem'); r.admit = 1; r.discharge = 2; return r; },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.feed = AP().section(''); o.feedBox = el('div'); o.feed.root.append(o.feedBox);
        o.sim = card('ap-card ap-sim');
        o.simT = el('h2', 'card-t');
        o.simTag = el('p', 'ap-simtag');
        var two = el('div', 'ap-2 ap-2-tight');
        // the OR list
        o.or = el('section', 'ap-task');
        o.orT = el('h3'); o.orSub = el('p', 'ap-sub'); o.orBox = el('div');
        o.orGo = btn('btn-go', '', function () {
          AP().send('/orlist', {}, o.orGo, 'send').then(function (r) {
            if (r.status < 300 && r.json) H().toast(T('ap.hk.orSent', { id: AP().iso(r.json.list_id), aa: (r.json.acks || []).filter(function (a) { return a.code === 'AA'; }).length, n: (r.json.acks || []).length }));
          });
        }, 'send');
        o.orGo.setAttribute('data-k', 'hk-or');
        o.orNote = el('p', 'ap-sub');
        o.or.append(o.orT, o.orSub, o.orBox, o.orGo, o.orNote);
        // the census update
        o.cs = el('section', 'ap-task');
        o.csT = el('h3'); o.csSub = el('p', 'ap-sub');
        o.adm = AP().stepper('admit'); o.dis = AP().stepper('discharge');
        o.csGo = btn('btn-go', '', function () {
          AP().send('/census', { admit: refs.admit, discharge: refs.discharge }, o.csGo, 'send').then(function (r) {
            if (r.status < 300 && r.json) H().toast(T('ap.hk.csSent', { id: AP().iso(r.json.batch_id), aa: (r.json.acks || []).filter(function (a) { return a.code === 'AA'; }).length, n: (r.json.acks || []).length }));
          });
        }, 'send');
        o.csGo.setAttribute('data-k', 'hk-cs');
        o.cs.append(o.csT, o.csSub, o.adm.root, o.dis.root, o.csGo);
        two.append(o.or, o.cs);
        o.sim.append(o.simT, o.simTag, two);
        o.sent = AP().section(''); o.sentBox = el('div'); o.sent.root.append(o.sentBox);
        o.msgs = AP().section(''); o.msgsSub = el('p', 'ap-sub'); o.msgsBox = el('div'); o.msgs.root.append(o.msgsSub, o.msgsBox);
        box.append(o.feed.root, o.sim, o.sent.root, o.msgs.root);
        return o;
      });
      if (!b) return;
      var ap = AP(), st = H().state(), feed = st.feed || {};
      var ok = ap.can('hakeem') || ap.can('orlist') || ap.can('census');
      var why = !ok ? T('ap.hk.superOnly') : (!feed.connected ? T('ap.hk.cut') : null);
      // the feed
      txt(b.feed.title, T('ap.hk.feed'));
      clear(b.feedBox);
      b.feedBox.append(ap.facts([
        [T('pl.feed'), ap.pill(feed.connected ? 'stable' : 'critical', T(feed.connected ? 'v9.ap.feed.ok' : 'v9.ap.feed.cut'))],
        // r2: two different clocks, said so: any HL7 message since the server started, and the last figures that
        // entered the forecast since the scenario started (what «صحة النظام» and «المستشفيات» show)
        [T('ap.hk.lastMsg'), feed.last_message_at ? ap.ltr(ap.when(feed.last_message_at)) : T('ap.hk.noMsg')],
        [T('ap.br.dataAt'), (st.times || {}).data_at ? ap.ltr(ap.when(st.times.data_at)) : T('ap.h.data.noneShort')],
        [T('ap.hk.link'), T('ap.hk.linkV')]
      ], T('ap.hk.feed')));
      // the simulated sends
      txt(b.simT, T('ap.hk.sim'));
      txt(b.simTag, T('ap.hk.simTag'));
      txt(b.orT, T('ap.hk.or'));
      txt(b.orSub, T('ap.hk.orSub'));
      clear(b.orBox);
      b.orBox.append(ap.table([T('ap.hk.opType'), T('ap.hk.opStart'), T('ap.hk.opMin')], (st.or_script || []).map(function (op) {
        return [L(op, 'type'), L(op, 'start_label'), ap.ltr(op.duration_min)];
      }), { caption: T('ap.hk.or'), empty: T('ap.hk.noOps') }));
      h.label(b.orGo, T('ap.hk.orGo'));
      h.disable(b.orGo, why);
      txt(b.orNote, T('ap.hk.orNote'));
      txt(b.csT, T('ap.hk.cs'));
      txt(b.csSub, T('ap.hk.csSub'));
      ap.keepFocus(b.cs, function () {
        b.adm.update({ label: T('ap.hk.admit'), value: refs.admit, less: T('ap.hk.less.admit'), more: T('ap.hk.more.admit'), why: !ok ? T('ap.hk.superOnly') : null,
          min: refs.admit <= 0, max: refs.admit >= 10, on: function (d) { refs.admit += d; H().render(); } });
        b.dis.update({ label: T('ap.hk.discharge'), value: refs.discharge, less: T('ap.hk.less.discharge'), more: T('ap.hk.more.discharge'), why: !ok ? T('ap.hk.superOnly') : null,
          min: refs.discharge <= 0, max: refs.discharge >= 10, on: function (d) { refs.discharge += d; H().render(); } });
      });
      h.label(b.csGo, T('ap.hk.csGo', { a: refs.admit, d: refs.discharge }));
      h.disable(b.csGo, why || (refs.admit + refs.discharge === 0 ? T('ap.hk.csZero') : null));
      // what was sent in this session
      txt(b.sent.title, T('ap.hk.sent'));
      clear(b.sentBox);
      var sent = [];
      (st.or_lists || []).slice().reverse().forEach(function (l) {
        var c = l.cancelled === null || l.cancelled === undefined ? T('ap.hk.orOpen') : T('in.cancelled', { n: l.cancelled, total: l.total });
        sent.push([ap.ltr(l.id, 'mono'), T('ap.hk.kind.orlist'), T('ap.hk.orLine', { n: l.total }), ap.ltr(ap.when(l.received_at)), ap.ltr(l.acks_aa + ' / ' + l.total + ' AA'), c]);
      });
      (st.census_updates || []).slice().reverse().forEach(function (u) {
        sent.push([ap.ltr(u.id, 'mono'), T('ap.hk.kind.census'), T('ap.hk.csLine', { a: u.admitted, d: u.discharged }), ap.ltr(ap.when(u.received_at)), ap.ltr(u.acks_aa + ' / ' + (u.total === undefined ? u.admitted + u.discharged : u.total) + ' AA'), '—']);
      });
      b.sentBox.append(ap.table([T('ap.hk.batch'), T('ap.hk.kind'), T('ap.hk.content'), T('v9.t.devAt'), T('ap.hk.acks'), T('ap.hk.icu')], sent, { caption: T('ap.hk.sent'), empty: T('ap.hk.noneSent') }));
      // the HL7 traffic: «نوع الرسالة» and «تصنيف الحدث» are two different things, named so
      txt(b.msgs.title, T('pl.hl7'));
      txt(b.msgsSub, T('ap.hk.msgsSub'));
      clear(b.msgsBox);
      b.msgsBox.append(ap.table([T('pl.control'), T('ap.hk.msgType'), T('ap.hk.event'), T('v9.t.devTime'), T('pl.ack')], (st.hl7_recent || []).map(function (m) {
        var ack = el('span', 'ap-inline');
        ack.append(ap.pill(m.ack === 'AA' ? 'stable' : 'critical', m.ack === 'AA' ? T('ap.hk.aa') : T('ap.hk.ar')));
        if (m.duplicate) ack.append(el('span', 'ap-tag', T('ap.hk.dup')));
        return [ap.ltr(m.control_id, 'mono'), ap.ltr(m.type, 'mono'), kindName(m.kind), ap.ltr(ap.hms(m.at)), ack];
      }), { caption: T('pl.hl7'), empty: T('ap.hk.noMsgs') }));
    }
  });

  /* ---------- المستشفيات, and one hospital in detail ---------- */
  // S2's hospitals (src/server/health.js): units, data { kind, fresh, data_at }, integration { status, status_ar/en, message_at }.
  function hUnits(x) { return Array.isArray(x.units) ? x.units : []; }
  function hFresh(x) {
    if (x.data && typeof x.data === 'object') return { fresh: x.data.fresh, at: x.data.data_at || null, kind: x.data.kind || null };
    return { fresh: has(x, 'fresh') ? x.fresh : null, at: x.data_at || null, kind: null };
  }
  function hIntegration(x) {
    var g = x.integration || {};
    if (typeof g === 'string') g = { status: g };
    return { status: g.status || null, label: L(g, 'status') || null, at: g.message_at || null, g: g };
  }
  function intLevel(s) { return s === 'connected' || s === 'live' ? 'stable' : s === 'cut' || s === 'down' ? 'critical' : 'none'; }
  function intShort(i) { var k = 'ap.ho.int.' + i.status; return i.status ? (known(k) ? T(k) : i.status) : '—'; }
  function unitName(u) { return L(u, 'label') || L(u, 'name') || u.id || ''; }
  function rosterOf(u) {
    var r = u.roster;
    if (Array.isArray(r)) return r;
    if (r && typeof r === 'object') return [r.day, r.eve, r.night];
    return u.rosterDay !== undefined ? [u.rosterDay, u.rosterEve, u.rosterNight] : null;
  }
  function freshCell(f) {
    var s = el('span', 'ap-inline');
    if (f.kind === 'assumption') { s.append(AP().pill('none', T('ap.ho.assumed'))); return s; }
    if (f.fresh === true && !f.at) { s.append(AP().pill('none', T('ap.ho.waiting'))); return s; }
    if (f.fresh === true) s.append(AP().pill('stable', T('ap.ho.fresh')));
    else if (f.fresh === false) s.append(AP().pill('warning', T('ap.ho.stale')));
    if (f.at) s.append(AP().ltr(AP().when(f.at)));
    else s.append(el('span', 'tm', T('ap.ho.noData')));
    return s;
  }
  V.page('hospitals', {
    build: function (main) { return AP().frame(main, 'hospitals'); },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) { var o = { box: el('div', 'ap-ho') }; box.append(o.box); return o; });
      if (!b) return;
      var ap = AP(), st = H().state(), ui = H().ui ? H().ui() : refs;
      var list = Array.isArray(st.hospitals) ? st.hospitals : null;
      var sel = list && ui.hospital ? list.filter(function (x) { return x.id === ui.hospital; })[0] : null;
      if (ui.hospital && list && !sel) ui.hospital = null;
      var key = sel ? 'd:' + sel.id : 'list';
      if (refs.view !== key) { refs.view = key; clear(b.box); }
      ap.keepFocus(b.box, function () {
        clear(b.box);
        if (!list) { b.box.append(el('p', 'empty', T('ap.ho.notYet'))); return; }
        if (!sel) {
          var s = ap.section(T('ap.ho.title'));
          s.root.append(el('p', 'ap-sub', T('ap.ho.sub')));
          s.root.append(ap.table([T('ap.ho.name'), T('ap.ho.units'), T('ap.ho.data'), T('ap.ho.int'), ''], list.map(function (x) {
            var name = el('span', 'ap-inline');
            name.append(el('strong', null, L(x, 'name') || x.id));
            if (x.self) name.append(el('span', 'ap-tag', T('ap.ho.self')));
            var us = hUnits(x).map(unitName).join(' · ');
            var it = hIntegration(x);
            var open = btn('btn-sm', T('ap.ho.open'), function () { ui.hospital = x.id; H().render(); }, 'chevron-down');
            open.setAttribute('data-k', 'ho-' + x.id);
            open.setAttribute('aria-label', T('ap.ho.openOf', { name: L(x, 'name') || x.id }));
            return { cells: [name, us || '—', freshCell(hFresh(x)), ap.pill(intLevel(it.status), intShort(it)), open], film: 'hospital-' + x.id };
          }), { rowHead: true, caption: T('ap.ho.title') }));
          b.box.append(s.root);
          return;
        }
        // one hospital: its units, the freshness of its data, its integration
        var d = card('ap-card ap-ho-d');
        d.setAttribute('data-film', 'hospital-' + sel.id);
        var top = el('div', 'ap-ho-top');
        var back = btn('btn-sm btn-quiet', T('ap.ho.back'), function () { ui.hospital = null; H().render(); }, 'arrow-left-right');
        back.setAttribute('data-k', 'ho-back');
        var t = el('h2', 'card-t');
        t.append(el('span', null, L(sel, 'name') || sel.id));
        if (sel.self) t.append(el('span', 'ap-tag', T('ap.ho.self')));
        top.append(t, back);
        d.append(top);
        d.append(el('p', 'ap-sub', T(sel.self ? 'ap.ho.selfNote' : 'ap.ho.demoNote')));
        var units = hUnits(sel);
        d.append(el('h3', 'ap-h3', T('ap.ho.units')));
        // the roster as three named columns (day, evening, night), so the order never depends on the text direction
        d.append(ap.table([T('ap.ho.unit'), T('ap.ho.cap'), T('ap.ho.ratio'), T('ap.ho.rDay'), T('ap.ho.rEve'), T('ap.ho.rNight'), T('ap.ho.censusNow')], units.map(function (u) {
          var r = rosterOf(u) || [];
          return [unitName(u), ap.ltr(u.capacity), ap.ltr(u.ratio), ap.ltr(r[0]), ap.ltr(r[1]), ap.ltr(r[2]), ap.ltr(has(u, 'census_now') ? u.census_now : u.census)];
        }), { rowHead: true, caption: T('ap.ho.units'), empty: T('ap.ho.noUnits') }));
        var f = hFresh(sel), it = hIntegration(sel), g = it.g || {};
        var two = el('div', 'ap-2 ap-2-tight');
        var fs = el('section');
        fs.append(el('h3', 'ap-h3', T('ap.ho.data')), ap.facts([
          [T('ap.ho.state'), freshCell(f)],
          [T('ap.br.dataAt'), f.at ? ap.ltr(ap.when(f.at)) : T('ap.ho.noData')],
          [T('ap.ho.kind'), T(f.kind === 'assumption' ? 'ap.ho.kind.assumption' : 'ap.ho.kind.live')]
        ], T('ap.ho.data')));
        var is = el('section');
        var rows = [[T('ap.ho.state'), ap.pill(intLevel(it.status), intShort(it))], [T('ap.ho.note'), it.label || '—'],
          [T('ap.hk.lastMsg'), it.at ? ap.ltr(ap.when(it.at)) : T('ap.hk.noMsg')]];
        is.append(el('h3', 'ap-h3', T('ap.ho.int')), ap.facts(rows, T('ap.ho.int')));
        two.append(fs, is);
        d.append(two);
        b.box.append(d);
      });
    }
  });
})(this);
