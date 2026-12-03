'use strict';
/* The adapter (console v6, night build §4–§5 and the art direction swap of Wed 2/12): pure functions from the
   server's state, the session and the small UI state to what each page shows.
   - Every number is copied from the state: the browser does no forecast arithmetic (§4.2), so there is no Math here.
   - Every word comes from console/i18n/{ar,en}.json, or from the server's own _ar/_en twin of a text.
   - Rich lines are segments [text, kind]: 0 text, 1 a number, 2 a strong number, 3 strong text. The view prints
     each segment with textContent, numbers isolated left to right so «+19», «13–18» and «31%» read the same in
     Arabic and English.
   - Data colours (swap §2) are levels, never brand colours: stable, warning, critical (and info for signals). */
(function (root) {
  var I = typeof module === 'object' && module.exports ? require('./i18n.js') : root.TebyanI18n;
  var NUMERIC = /^[\d\s.,:%+−–⁠⁦-⁩-]+$/;
  var RISK_BANDS = [10, 20, 30];     // kept for the older tests; the colours now follow level() below

  function has(o, k) { return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k); }

  /* Swap §2, the one mapping from a shift to a data colour: enough at P80 → stable; need above the roster by 1, or
     a risk of 25–39% → warning; need above by 2 or more, or a risk of 40% or more → critical. The two risk lines are
     the alert thresholds (25 and 40 by default), so a pill and an alert never disagree. */
  function level(p, gap, settings) {
    var warn = settings && typeof settings.warn === 'number' ? settings.warn : 25;
    var urgent = settings && typeof settings.urgent === 'number' ? settings.urgent : 40;
    var g = typeof gap === 'number' ? gap : 0;
    if (g >= 2 || p >= urgent) return 'critical';
    if (g >= 1 || p >= warn) return 'warning';
    return 'stable';
  }

  // Splits a template into segments; {x} fills a value, {*x} a strong one. Numbers become kind 1 or 2.
  function rich(tpl, vars) {
    var out = [], re = /\{(\*?)([\w.:-]+)\}/g, last = 0, m;
    tpl = String(tpl);
    while ((m = re.exec(tpl))) {
      if (m.index > last) out.push([tpl.slice(last, m.index), 0]);
      var v = vars && vars[m[2]] !== undefined && vars[m[2]] !== null ? String(vars[m[2]]) : m[0];
      var numeric = NUMERIC.test(v);
      out.push([v, m[1] ? (numeric ? 2 : 3) : (numeric ? 1 : 0)]);
      last = re.lastIndex;
    }
    if (last < tpl.length) out.push([tpl.slice(last), 0]);
    return out;
  }
  function plain(segs) { return segs.map(function (s) { return s[0]; }).join(''); }

  // The helpers every page uses, bound to one language.
  function ctx(dict) {
    var lang = dict['app.lang'] || 'ar';
    var c = {
      lang: lang,
      dir: dict['app.dir'] || 'rtl',
      T: function (key, vars, count) { return I.t(dict, key, vars, count); },
      R: function (key, vars, count) { return rich(I.pick(dict, key, count), vars); },
      L: function (o, base) { return o ? (has(o, base + '_' + lang) && o[base + '_' + lang] !== null ? o[base + '_' + lang] : o[base + '_ar']) : ''; },
      num: function (n) { return I.num(n); },
      // A share from the engine (one decimal) printed as a whole percent: 31.1 → «31%».
      // Fix plan §7: never «100%»; above 99.5 the share prints as «>99.5%» (c.T('pct.over') is the long form).
      pct: function (x) { return typeof x === 'number' ? (x > 99.5 ? '⁦>99.5%⁩' : x.toFixed(0) + '%') : '—'; },
      // Addendum §2: one decimal under 10% («9.1%»), whole percents from 10 up («31%»).
      pct1: function (x) { return typeof x === 'number' ? (x < 10 ? x.toFixed(1) + '%' : c.pct(x)) : '—'; },
      /* Fix plan §1.5: a before/after pair of shares. When both whole percents would print the same but the shares
         differ, both get one decimal («4.6% ← 5.1%»), so a real change never reads as none. same: no change at all. */
      pair: function (now, before) {
        var a = c.pct(now), b = c.pct(before);
        if (a === b && now !== before && typeof now === 'number' && typeof before === 'number') { a = now.toFixed(1) + '%'; b = before.toFixed(1) + '%'; }
        return { now: a, before: b, same: now === before, text: c.T('chg.pair', { before: b, now: a }) };
      },
      // Fix plan §3 bidi: P80, times and ids read left to right inside Arabic text.
      ltr: function (s) { return '⁦' + s + '⁩'; },
      nurses: function (n) { return c.T('n.nurses', { n: n }, n); },
      beds: function (n) { return c.T('n.beds', { n: n }, n); },
      ord: function (n) { var k = 'ord.' + n; return has(dict, k) ? dict[k] : String(n); },
      // A range that never breaks and always reads low to high: «13–18».
      range: function (lo, hi) { return '⁦' + lo + '⁠–⁠' + hi + '⁩'; },
      signed: function (x) {
        var s = String(x);
        if (x > 0) s = '+' + s; else if (x < 0) s = '−' + s.slice(1); else s = '±0';
        return '⁦' + s + '⁩';
      },
      hhmm: function (iso) { return String(iso || '').slice(11, 16); },
      when: function (s) {
        return s.is_tonight ? c.T('h72.tonight', { start: s.start }) : c.T('h72.when', { weekday: c.L(s, 'weekday'), start: s.start });
      },
      band: function (p) { return p >= RISK_BANDS[2] ? 3 : p >= RISK_BANDS[1] ? 2 : p >= RISK_BANDS[0] ? 1 : 0; }
    };
    return c;
  }

  function cutModel(state, c) {
    return { title: c.T('stop.title'), text: c.L(state, 'stop_message') || c.L(state.feed, 'reason'), hidden: c.T('stop.hidden') };
  }
  function tonightOf(fc) {
    for (var i = 0; i < fc.shifts.length; i++) if (fc.shifts[i].is_tonight) return i;
    return 0;
  }
  function changeLabel(fc, c) { return fc.change ? c.T('change.' + fc.change.kind) : null; }
  // Swap §6: every forecast panel says when it was updated (the simulation clock) and where the data came from.
  function metaOf(state, c) { return c.T('meta.updated', { t: c.hhmm(state.clock) }) + ' · ' + c.T('meta.source'); }
  // The change in whole points between the two printed percents (the server's p_short_delta), as «+19 نقطة».
  function deltaOf(d, c) {
    if (typeof d !== 'number' || d === 0) return null;
    return c.T('delta.points', { d: c.signed(d) }, d < 0 ? -d : d);
  }

  /* ---------- the frame (fix plan §2.3) ----------
     The role's own menu (no sections, no «للاطّلاع» stamps), the top bar's context (the hospital and the unit, the
     shift, the three times of §1.6, the feed), the account menu and the demo bar. The state may belong to another
     role for a moment after a switch, or carry only the frame (EMS), so every key is read with care. */
  // A real date and time from the server's ISO stamp («2026-12-02T12:31:05+02:00» → «2/12 12:31»), isolated LTR.
  function realTime(c, iso) {
    var s = String(iso || '');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s)) return null;
    return c.ltr(String(Number(s.slice(8, 10))) + '/' + String(Number(s.slice(5, 7))) + ' ' + s.slice(11, 16));
  }
  function nameOf(c, x) { return !x ? null : typeof x === 'string' ? x : c.L(x, 'name') || null; }
  function shellOrg(state, ses, c) {
    var hosp = nameOf(c, state && state.hospital) || nameOf(c, ses.hospital) || nameOf(c, ses.account && ses.account.hospital);
    // pill: the sidebar's hospital pill (the target images): the receiving hospital for EMS, all hospitals for super
    if (ses.role === 'ems') { var to = hosp ? c.T('sh.org.to', { h: hosp }) : null; return { big: c.T('sh.org.ems'), small: to, pill: to }; }
    if (ses.role === 'super') return { big: c.T('sh.org.platform'), small: c.T('sh.org.all'), pill: c.T('sh.org.all') };
    var unit = state && state.unit ? c.L(state.unit, 'name') || null : null;
    return { big: hosp || unit || c.T('app.name'), small: hosp ? unit : null, pill: hosp };
  }
  // The menu's count badges (the target images): what waits for this role, counted from the state's own lists
  // (entries of a list, never a forecast number). Only lists the role's own state carries are counted.
  var OPEN_REQ = ['pending', 'approved', 'assigned'];
  function countOf(list, fn) { var n = 0; (Array.isArray(list) ? list : []).forEach(function (x) { if (x && fn(x)) n++; }); return n; }
  function menuCount(state, p) {
    if (!state) return 0;
    if (p === 'requests' || p === 'myrequests') return countOf(state.requests, function (q) { return OPEN_REQ.indexOf(q.status) >= 0; });
    if (p === 'transfers') return countOf(state.transfers, function (x) { return x.planned === true; });
    if (p === 'incoming') return countOf(state.signals, function (x) { return x.status === 'active' && x.arrived === null; });
    if (p === 'ems-sent') return countOf(state.signals, function (x) { return x.status === 'active'; });
    return 0;
  }
  function shellShift(state, c) {
    var n = state && state.unit && state.unit.now;
    if (!n) return null;
    var label = c.L(n, 'label') || '';
    if (n.start && n.end && label.indexOf(n.start) < 0) return c.T('sh.shift.span', { label: label, span: c.range(n.start, n.end) });
    return label ? c.T('sh.shift', { label: label }) : null;
  }
  // Fix plan §1.6: three separate times. The scenario time is the simulation clock; the other two are real.
  function shellTimes(state, c) {
    if (!state) return [];
    var tm = state.times || {}, fc = state.forecast, feed = state.feed;
    // the frame's clock label is the scenario time without a prefix («الخميس 26/11 · 09:30»); times.scenario_label
    // carries its own «وقت السيناريو:» and is the fallback
    var scen = state.clock_label_ar ? c.L(state, 'clock_label') : c.L(tm, 'scenario_label');
    var run = realTime(c, tm.engine_run_at || (fc && fc.computed_at));
    var data = realTime(c, has(tm, 'data_at') ? tm.data_at : feed && feed.last_message_at);
    return [
      { id: 'scenario', k: c.T('sh.t.scenario'), v: scen || '—', hint: c.T('sh.t.sim') },
      { id: 'engine', k: c.T('sh.t.engine'), v: run || c.T('sh.t.none'), hint: c.T('sh.t.real') },
      { id: 'data', k: c.T('sh.t.data'), v: data || c.T('sh.t.noData'), hint: c.T('sh.t.real') }
    ];
  }
  // The target images group the menu under the rbac sections («التوقع», «الإشارات», «القرارات», …). The session's
  // sections say which page sits where; this map (config/rbac.json, sections) stands in before the server sends them.
  var SECTION_OF = {
    risk: 'forecast', tonight: 'forecast', hours72: 'forecast', whatif: 'forecast',
    'ems-new': 'signals', 'ems-sent': 'signals', incoming: 'signals',
    requests: 'decisions', myrequests: 'decisions', network: 'decisions', transfers: 'decisions', capacity: 'decisions',
    briefing: 'reports', ledger: 'reports', units: 'admin', planning: 'admin', users: 'admin',
    health: 'platform', hakeem: 'platform', hospitals: 'platform', assumptions: 'platform', audit: 'platform'
  };
  var SECTION_ORDER = ['forecast', 'signals', 'decisions', 'reports', 'admin', 'platform'];
  // The menu's groups, in the sections' order; inside a group the workspace's own order stays. One group only (EMS,
  // beds, the platform) is drawn without a heading, as in the target images.
  function menuGroups(menu, ses, c) {
    var of = {}, order = SECTION_ORDER.slice();
    (ses.sections || []).forEach(function (s) {
      if (!s || !Array.isArray(s.pages)) return;
      if (order.indexOf(s.id) < 0) order.push(s.id);
      s.pages.forEach(function (p) { if (!of[p]) of[p] = s.id; });
    });
    menu.forEach(function (x) { x.group = of[x.id] || SECTION_OF[x.id] || 'other'; x.groupLabel = x.group === 'other' ? '' : c.T('section.' + x.group); });
    if (order.indexOf('other') < 0) order.push('other');
    var out = [];
    order.forEach(function (g) {
      var items = menu.filter(function (x) { return x.group === g; });
      if (items.length) out.push({ id: g, label: g === 'other' ? '' : c.T('section.' + g), items: items });
    });
    return out;
  }
  function shell(state, ses, ui, dict) {
    var c = ctx(dict);
    ses = ses || {};
    ui = ui || {};
    var page = ui.page;
    var role = ses.role || null;
    // the role's workspace (fix plan §2.1): the session's own menu; before the server sends one, its sections' pages
    var ids = Array.isArray(ses.menu) ? ses.menu : [];
    if (!ids.length) (ses.sections || []).forEach(function (s) { s.pages.forEach(function (p) { if (ids.indexOf(p) < 0) ids.push(p); }); });
    var menu = ids.map(function (p) {
      var n = menuCount(state, p);
      return { id: p, label: c.T('page.' + p + '.name'), current: p === page, count: n > 0 ? String(n) : null, countLabel: n > 0 ? c.T('sh.badge', { n: n }) : null };
    });
    var groups = menuGroups(menu, ses, c);
    var feed = state && state.feed ? state.feed : null;
    var feedOk = !feed || feed.connected;
    var fc = state && state.forecast;
    // Swap §6, stale data: the feed is cut (the simulation clock does not move on its own), so the badge says so
    // and gives the time of the last update; nothing is replaced silently.
    var stale = !!(feed && feed.stale);
    var short = role ? c.T('role.' + role + '.short') : '';
    var org = shellOrg(state, ses, c);
    return {
      lang: c.lang, dir: c.dir, other: c.lang === 'ar' ? 'en' : 'ar',
      title: c.T('sh.title', { page: page ? c.T('page.' + page + '.name') : c.T('app.name') }),
      titleGate: c.T('sh.title.gate'), titleRoles: c.T('sh.title', { page: c.T('roles.title') }),
      app: c.T('app.name'), appOther: c.T('sh.brand.other'),
      menu: menu,
      groups: groups,
      search: { label: c.T('sh.search'), none: c.T('sh.search.none') },
      current: page ? c.T('page.' + page + '.name') : '',
      org: org,
      shift: shellShift(state, c),
      times: shellTimes(state, c),
      feed: feed ? { ok: feedOk, text: c.T(feedOk ? 'feed.ok' : 'feed.cut') } : null,
      feedPill: c.T(feedOk ? 'sh.feed.ok' : 'sh.feed.cut'),
      footPill: c.T('sh.foot.pill'),
      stale: stale ? c.T('stale.badge', { t: feed.updated_clock || c.hhmm(state.clock) }) : null,
      offline: ui.offline ? c.T('state.offline') : null,
      badge: c.T('sim.badge'),
      role: role ? { id: role, name: c.T('role.' + role + '.name'), short: short } : null,
      transport: ses.cloud ? c.T('transport.cloud') : c.T('transport.local', { endpoint: ses.mllp || '' }),
      // «26 ms» is one LTR run, isolated, so Arabic does not flip it to «ms 26»
      compute: fc ? (fc.ms > 0 ? c.T('sh.compute', { n: c.num(fc.futures), ms: c.ltr(fc.ms + ' ms') }) : c.T('compute.plain', { n: c.num(fc.futures) })) : '',
      foot: c.T('foot.note'),
      langSwitch: c.T('app.switchShort'), langName: c.T('app.switchLang'),
      nav: { label: c.T('sh.nav'), open: c.T('nav.menu'), close: c.T('drawer.close'), skip: c.T('sh.skip'), loading: c.T('sh.loading') },
      account: {
        title: c.T('role.menu'), roleK: c.T('sh.acc.role'), orgK: c.T('sh.acc.hospital'), org: org.big,
        langK: c.T('sh.acc.lang'), density: c.T('menu.density'), comfortable: c.T('menu.comfortable'), compact: c.T('menu.compact'), signout: c.T('roles.signout')
      },
      demo: {
        title: c.T('sh.demo'), note: c.T('drawer.note'), tools: c.T('sh.demo.tools'), roles: c.T('sh.demo.roles'),
        role: role ? c.T('sh.demo.role', { role: short }) : c.T('sh.demo.roles'),
        choices: (ses.roles || []).map(function (r) { return { id: r.id, label: c.T('role.' + r.id + '.short'), current: r.id === role }; }),
        reset: c.T('drawer.reset'), feedCut: c.T('drawer.feedCut'), feedRestore: c.T('drawer.feedRestore'), story: c.T('drawer.story'),
        // the dock's short words (the full words stay as each button's name and tooltip)
        short: { reset: c.T('sh.demo.resetShort'), feedCut: c.T('sh.demo.feedCutShort'), feedRestore: c.T('sh.demo.feedRestoreShort'), story: c.T('sh.demo.storyShort') }
      }
    };
  }

  /* ---------- Tonight, decision first (stream C: fix plan §4, its addendum, the owner's floor plan) ----------
     Every number is a field of the state, never worked out here: the gap is the server's gap, the risk p_short, the
     effect p_short_plus1 (p_short_planned once a nurse is approved), each bed's odds bed_odds[k]. The decision
     panel reads bed_odds at the coverage edge, which the server keeps equal to p_short (S1's test), so the panel and
     the beds can never disagree. Only array positions are counted (bed k, nurse n), never a forecast number. */
  // The newest request for a shift that is still open, else the newest closed one, else null.
  function shiftReq(state, key) {
    var all = (state.requests || []).filter(function (q) { return q.shift_key === key; });
    var open = all.filter(function (q) { return q.status !== 'declined' && q.status !== 'cancelled'; });
    return open[0] || all[0] || null;   // the server lists the newest request first
  }
  // pending → asked; approved, assigned → planned; confirmed, on_shift → confirmed; declined, cancelled → closed
  function reqStage(q) {
    if (!q) return null;
    return { pending: 'pending', approved: 'planned', assigned: 'planned', confirmed: 'confirmed', on_shift: 'confirmed' }[q.status] || 'closed';
  }
  function nurseOf(q, c) { return q && q.nurse && q.nurse.id ? c.ltr(q.nurse.id) : c.T('tn.nurse.any'); }
  // bed_odds[k] is the share of the futures needing at least k beds; at the coverage edge it is the shortage risk.
  function edgeOdds(sh, beds, fallback) {
    var o = sh.bed_odds;
    return o && typeof beds === 'number' && typeof o[beds + 1] === 'number' ? o[beds + 1] : fallback;
  }
  function planOf(fc, c) {
    var k = 'tn.plan.' + fc.level_label;
    return c.T(c.T(k) === k ? 'tn.plan.P80' : k);
  }
  // The live calls (a cancelled or replaced call no longer moves the forecast).
  function liveSignals(state) {
    return (state.signals || []).filter(function (s) { return !s.status || s.status === 'active'; });
  }
  /* Balances (fix contract §7 item 9): the server's nurse_balance (roster − needed) and bed_balance (staffed − P80),
     printed signed («−1», «0», «+2»), «—» until the server sends them. Their colour (item 6): a surplus is stable,
     exactly enough is neutral, one short is a warning, two or more short critical. */
  function bal(c, x) {
    if (typeof x !== 'number') return '—';
    return c.ltr(x > 0 ? '+' + x : x < 0 ? '−' + String(x).slice(1) : '0');
  }
  // The target images (2/12) colour the balances: +1 or more green, 0 amber (at the limit), one or more short red.
  function balLevel(x) {
    if (typeof x !== 'number') return 'none';
    return x >= 1 ? 'stable' : x >= 0 ? 'warning' : 'critical';
  }
  // The target images colour a shortage risk as a value: at or over the warning threshold red, under it green. An
  // alert keeps its own severity pill («تحذير» amber, «عاجل» red); this is only the number's colour.
  function riskLevel(p, settings) {
    var warn = settings && typeof settings.warn === 'number' ? settings.warn : 25;
    return typeof p === 'number' && p >= warn ? 'critical' : 'stable';
  }
  // the tail of the 2,000 futures (the nights over the staffed beds): red once the risk reaches the threshold, else amber
  function tailLevel(p, settings) { return riskLevel(p, settings) === 'critical' ? 'critical' : 'warning'; }
  // «كان 12% قبل إشارة الإسعاف S001»: tonight's odds before the last change, named by its call when a call made it.
  function beforeLine(state, c, i) {
    var fc = state.forecast, sh = fc.shifts[i], prev = fc.previous ? fc.previous.shifts[i] : null;
    if (!prev || prev.p_short === sh.p_short) return null;
    var before = c.ltr(c.pair(sh.p_short, prev.p_short).before);
    var sigs = liveSignals(state), s = sigs.length ? sigs[sigs.length - 1] : null;
    var kind = fc.change ? fc.change.kind : null;
    if (s && kind === 'call') return c.T('tn.was.sig', { before: before, id: c.ltr(s.id) });
    var ch = kind ? c.T('change.' + kind) : null;
    return c.T('tn.was', { before: before, change: !ch || ch === 'change.' + kind ? c.T('tn.change.other') : ch });
  }
  function unitLine(c, unit) {
    var label = c.L(unit, 'label') || '', name = c.L(unit, 'name') || '';
    return name && label.indexOf(name + ' · ') === 0 ? label.slice(name.length + 3) : label || name;
  }
  function shiftName(sh) { return sh.start === '23:00' ? 'night' : sh.start === '07:00' ? 'day' : 'eve'; }

  /* The floor plan (fix contract §7 item 2, the owner's screen 2, drawn as the image): beds 1–20 in need order, the
     occupied ones now (unit.now.census) and tonight's odds and coverage at once. One bracket per nurse over each bed
     pair (solid when confirmed, dashed «مخطط» once approved); the beds no nurse covers tonight hatched «بلا ممرض
     الليلة». A bed shows its odds where they are uncertain (under 95%, as the image); the table lists every bed. Only
     array positions are counted (bed k, nurse n, the hatched beds), never a forecast number. */
  function floorModel(state, ses, c, i, lv) {
    var fc = state.forecast, sh = fc.shifts[i], unit = state.unit, now = unit.now || {};
    var cap = unit.capacity, ratio = unit.ratio || 2;
    var odds = sh.bed_odds || null;
    var edge = sh.staffed_beds;
    var planned = typeof sh.staffed_beds_planned === 'number' && sh.staffed_beds_planned > edge ? sh.staffed_beds_planned : edge;
    var census = typeof now.census === 'number' ? now.census : 0;
    var q = shiftReq(state, sh.shift_key), stage = reqStage(q);
    var beds = [], hatched = 0, k;
    for (k = 1; k <= cap; k++) {
      var cover = k <= edge ? 'covered' : k <= planned ? 'planned' : 'short';
      var o = odds && typeof odds[k] === 'number' ? odds[k] : null;
      var occ = k <= census;
      var text = o === null ? '—' : o < 1 ? c.T('tn.lt1') : c.pct(o);
      if (cover === 'short') hatched++;
      beds.push({
        n: k, occ: occ, cover: cover, odds: o,
        pill: o !== null && o < 95 ? text : '',
        // the target image: occupied grey, a free covered bed amber (it may be needed), a bed with no nurse in
        // tonight's risk colour, a bed the planned nurse covers teal
        tone: occ ? 'occ' : cover === 'short' ? lv : cover === 'planned' ? 'cov' : 'warning',
        label: occ ? null : cover === 'short' ? c.T('tn.bed.short') : cover === 'planned' ? c.T('tn.bed.planned') : null,
        aria: c.T('tn.bed.aria2', { n: k, occ: c.T(occ ? 'tn.occ.occupied' : 'tn.occ.free'), pct: text, cover: c.T('tn.cover.' + cover) })
      });
    }
    var nurses = [], n = 0, first;
    for (first = 1; first <= cap; first += ratio) {
      n++;
      var last = first + ratio - 1;
      if (last > cap) last = cap;
      var kind = last <= edge ? 'confirmed' : last <= planned ? 'planned' : null;
      if (!kind) continue;
      var label = null;
      if (kind === 'planned') label = [c.T('tn.nurse.planned'), q && q.nurse && q.nurse.id ? q.nurse.id : null];
      else if (stage === 'confirmed' && n === sh.roster) label = [c.T('tn.nurse.confirmed'), q.nurse && q.nurse.id ? q.nurse.id : null];
      nurses.push({ n: n, from: first, to: last, kind: kind, label: label, aria: c.T('tn.nurse.aria', { n: n, range: c.range(first, last), kind: c.T('tn.nurse.' + kind) }) });
    }
    var items = [
      { id: 'occ', text: c.T('tn.key.occ', { n: census }) },
      { id: 'nurse', text: c.T('tn.key.nurse', { n: edge }) }
    ];
    if (planned > edge) items.push({ id: 'planned', text: c.T('tn.key.planned') });
    items.push({ id: 'short', text: c.T('tn.key.hatched', { n: hatched }) }, { id: 'pct', text: c.T('tn.key.pct') }, { id: 'station', text: c.T('tn.key.station') });
    return {
      key: fc.computed_at + '|' + sh.shift_key,
      title: c.T('tn.floor.title'),
      sub: c.T('tn.floor.sub', { hospital: state.hospital ? c.L(state.hospital, 'name') : '', unit: c.L(unit, 'name') }),
      aria: c.T('tn.floor.aria', { n: c.beds(cap) }),
      tableToggle: c.T('tn.floor.table'),
      beds: beds, nurses: nurses,
      key2: { title: c.T('tn.key.title'), items: items, sim: c.T('tn.key.sim') },
      table: {
        caption: c.T('tn.tbl.caption2'),
        head: [c.T('tn.tbl.bed'), c.T('tn.tbl.now'), c.T('tn.tbl.odds'), c.T('tn.tbl.cover')],
        rows: beds.map(function (b) {
          return [String(b.n), c.T(b.occ ? 'tn.occ.occupied' : 'tn.occ.free'), b.odds === null ? '—' : b.odds < 1 ? c.T('tn.lt1') : c.pct1(b.odds), c.T('tn.cover.' + b.cover)];
        })
      },
      meta: metaOf(state, c)
    };
  }

  // The alerts card (screen 1): the open alerts, tonight's first, each with its level, its odds now, the threshold it
  // crossed and its status; the row opens the role's alerts (or risk) page.
  function alertsModel(state, ses, c) {
    var open = (state.alerts || []).filter(function (a) { return (a.status || 'new') !== 'closed'; });
    var fc = state.forecast, tk = fc.shifts[tonightOf(fc)].shift_key;
    // The target images list the alerts of the next 24 hours here («التنبيهات (2)»): the shifts that start within a
    // day of the scenario clock. The server keeps its 72-hour scope; the later alerts are one muted line.
    var soon = {};
    fc.shifts.forEach(function (s) { if (typeof s.off_min === 'number' && s.off_min < 24 * 60) soon[s.shift_key] = true; });
    var near = open.filter(function (a) { return soon[a.shift_key]; });
    var later = open.length - near.length;
    var list = near.filter(function (a) { return a.shift_key === tk; }).concat(near.filter(function (a) { return a.shift_key !== tk; }));
    var pages = (ses && ses.pages) || {};
    var href = pages.alerts ? '#/alerts' : pages.risk ? '#/risk' : null;
    return {
      title: c.T('tn.al.title', { n: near.length }),
      empty: near.length ? null : c.T('tn.al.none24'),
      more: later > 0 ? { text: c.T('tn.al.later', { n: later }), href: pages.hours72 ? '#/hours72' : href } : null,
      rows: list.slice(0, 3).map(function (a) {
        var sev = a.severity === 'critical' || a.level === 'urgent' ? 'critical' : 'warning';
        var pNow = typeof a.p_now === 'number' ? a.p_now : a.p_short;
        return {
          id: a.id, level: sev, pill: c.T('tn.al.pill.' + sev),
          title: c.T('tn.al.row', { pct: c.ltr(c.pct(pNow)), shift: c.L(a, 'weekday') + ' ' + a.start }),
          line: c.T('tn.al.rowline', { th: c.ltr(c.pct(typeof a.threshold === 'number' ? a.threshold : (state.settings || {}).warn)), status: c.T('tn.al.status.' + (a.status || 'new')) }),
          href: href
        };
      })
    };
  }

  // «ليش تغيّر الرقم؟» (screen 1's card): the call that moved tonight's odds, from what to what, and what one more
  // nurse does; the card holds the page's one primary button.
  function whyCard(state, c, i, stage, plus1, planned) {
    var fc = state.forecast, sh = fc.shifts[i], prev = fc.previous ? fc.previous.shifts[i] : null;
    var sigs = liveSignals(state), s = sigs.length ? sigs[sigs.length - 1] : null;
    var kind = fc.change ? fc.change.kind : null;
    var m = { title: c.T('tn.why.title'), sending: false, text: '', signal: null };
    if (s && s.acks_aa < s.total) { m.sending = true; m.text = c.T('strip.sending'); return m; }
    var parts = [];
    if (prev && prev.p_short !== sh.p_short) {
      var p = c.pair(sh.p_short, prev.p_short);
      var up = sh.p_short > prev.p_short;
      if (s && kind === 'call') {
        var cause = c.T('tn.why.sig', { id: c.ltr(s.id), cause: c.T('cause.' + s.cause), injured: c.T('n.injured', { n: s.total }, s.total), min: c.T('n.min', { n: s.eta_min }, s.eta_min) });
        parts.push(c.T(up ? 'tn.why.upc' : 'tn.why.downc', { cause: cause, before: c.ltr(p.before), now: c.ltr(p.now) }));
      } else {
        var ch = kind ? c.T('change.' + kind) : null;
        parts.push(c.T('tn.why.move', { before: c.ltr(p.before), now: c.ltr(p.now), change: !ch || ch === 'change.' + kind ? c.T('tn.change.other') : ch }));
      }
    } else parts.push(c.T('tn.why.flat', { now: c.ltr(c.pct(sh.p_short)) }));
    if (stage === 'ask' || stage === 'pending') parts.push(c.T('tn.why.plus1', { after: c.ltr(c.pct(plus1)) }));
    else if (stage === 'planned') parts.push(c.T('tn.why.planned', { after: c.ltr(c.pct(planned)) }));
    else if (stage === 'confirmed') parts.push(c.T('tn.why.confirmed', { now: c.ltr(c.pct(sh.p_short)) }));
    else parts.push(c.T('tn.answer.ok'));
    m.text = parts.join(' ');
    if (s) m.signal = { text: c.T('tn.why.signal', { id: c.ltr(s.id) }), href: '#/incoming' };
    return m;
  }

  // The demand sources (screen 1's sankey, fix contract §7 item 9): the server's per-shift means over the same
  // futures — the patients there now, the routine admissions, each call — into tonight's expected beds.
  function sankeyModel(state, c, sh) {
    var src = sh.sources || null;
    var m = { title: c.T('tn.sk.title'), ok: !!src, empty: c.T('tn.sk.wait'), key: state.forecast.computed_at };
    if (!src) return m;
    var sigs = state.signals || [];
    m.total = { k: c.T('tn.sk.total'), v: String(src.total), unit: c.T('tn.sk.unit'), value: src.total };
    m.items = [
      { id: 'current', k: c.T('tn.sk.current'), v: String(src.current), value: src.current },
      { id: 'routine', k: c.T('tn.sk.routine'), v: String(src.routine), value: src.routine }
    ];
    (src.signals || []).forEach(function (x) {
      var s = sigs.filter(function (y) { return y.id === x.id; })[0];
      m.items.push({ id: x.id, k: c.T('tn.sk.signal', { id: c.ltr(x.id), cause: s ? c.T('cause.' + s.cause) : '' }), v: String(x.mean), value: x.mean });
    });
    // the Hakeem OR list is a fourth source, drawn only when it brings anyone (contract §3.6)
    if (src.or_list > 0) m.items.push({ id: 'or', k: c.T('tn.sk.or'), v: String(src.or_list), value: src.or_list });
    m.foot = c.T('tn.sk.foot', { beds: c.beds(src.staffed) });
    return m;
  }

  // The shift heatmap (screen 1): the nine shifts in time order (right to left in Arabic, as every chart), with the
  // bed balance at the planning level, the nurse balance and the shortage risk, each cell coloured by its level.
  function heatModel(state, c) {
    var fc = state.forecast, st = state.settings || {};
    function row(id, k, sub, cell) { return { id: id, k: k, sub: sub, cells: fc.shifts.map(cell) }; }
    return {
      title: c.T('tn.heat.title'), open: c.T('tn.heat.open'),
      cols: fc.shifts.map(function (s, k) {
        return { k: k, key: s.shift_key, day: c.L(s, 'weekday'), date: s.date_dmy, start: s.start, first: !k || s.date_dmy !== fc.shifts[k - 1].date_dmy, tonight: !!s.is_tonight, when: c.when(s) };
      }),
      rows: [
        row('beds', c.T('tn.heat.beds'), c.T('tn.heat.beds.sub', { level: fc.level_label }), function (s) { return { v: bal(c, s.bed_balance), level: balLevel(s.bed_balance) }; }),
        row('nurses', c.T('tn.heat.nurses'), null, function (s) { return { v: bal(c, s.nurse_balance), level: balLevel(s.nurse_balance) }; }),
        row('risk', c.T('tn.heat.risk'), null, function (s) { return { v: c.pct(s.p_short), level: riskLevel(s.p_short, st) }; })
      ],
      legend: [
        { level: 'stable', text: c.T('tn.heat.lg.plus') }, { level: 'warning', text: c.T('tn.heat.lg.zero') },
        { level: 'critical', text: c.T('tn.heat.lg.short') }
      ],
      riskNote: typeof st.warn === 'number' ? c.T('tn.heat.lg.risk', { warn: c.ltr(c.pct(st.warn)), urgent: c.ltr(c.pct(st.urgent)) }) : null
    };
  }

  // «ليش تغيّر الرقم» (the old why page, now a panel in Tonight and the 72 hours): the server's contrib for one shift.
  // The rows carry the server's own values; the view only turns them into bar positions.
  function whyModel(state, c, k) {
    var cb = state.contrib, fc = state.forecast;
    if (!cb || !cb.base || !cb.base[k] || !cb.total || !cb.total[k]) return null;
    var sh = fc.shifts[k];
    var whenTxt = sh.is_tonight ? c.T('why.whenTonight') : c.T('why.when', { when: c.when(sh) });
    var top = null, topD = 0;
    (cb.items || []).forEach(function (it) {
      var d = it.d[k].p_short;
      if (d > topD || -d > topD) { top = it; topD = d > 0 ? d : -d; }
    });
    var lead;
    if (top && topD >= 0.1) {
      var name = c.L(top, 'label');
      if (top.kind === 'call') {
        var s = (state.signals || []).filter(function (x) { return x.id === top.id; })[0];
        name = c.T('why.lead.call', { cause: c.T('cause.' + (s ? s.cause : 'OTHER')) });
      }
      var dk = top.d[k].p_short;
      lead = c.R(dk > 0 ? 'why.up' : 'why.down', { item: name, when: whenTxt, n: String(dk).replace('-', '') });
    } else lead = [[c.T('why.flat', { when: whenTxt }), 0]];
    function rows(key, whole, part) {
      var out = [{ label: c.T('why.base'), v: cb.base[k][key], text: whole(cb.base[k][key]), kind: 'base' }];
      (cb.items || []).forEach(function (it) {
        out.push({ label: c.L(it, 'label') + ' · ' + c.T('why.' + it.group), v: it.d[k][key], text: part(it.d[k][key]), kind: 'item' });
      });
      var inter = cb.interaction && cb.interaction[k] ? cb.interaction[k][key] : 0;
      if (inter >= 0.05 || inter <= -0.05) out.push({ label: c.T('why.inter'), v: inter, text: part(inter), kind: 'item' });
      out.push({ label: c.T('why.total'), v: cb.total[k][key], text: whole(cb.total[k][key]), kind: 'total' });
      return out;
    }
    return {
      title: c.T('tn.whyp.title'), lead: lead, key: fc.computed_at + '|' + k,
      points: { title: c.T('why.points'), rows: rows('p_short', function (v) { return v.toFixed(1) + '%'; }, c.signed) },
      beds: { title: c.T('why.beds', { level: fc.level_label }), rows: rows('p80', String, c.signed) }
    };
  }

  function distModel(fc, i, prevShift, c, capKey, capacity) {
    var sh = fc.shifts[i];
    var change = changeLabel(fc, c);
    return {
      title: c.T('dist.title', { n: c.num(fc.futures) }),
      sub: c.T('dist.sub'),
      legend: {
        before: prevShift ? c.T('dist.before', { change: change || c.T('change.settings') }) : null,
        series: c.T('dist.series'),
        short1: c.T('dist.short1', { nurses: c.nurses(sh.roster) }),
        short2: sh.staffed_beds_plus1 !== sh.staffed_beds ? c.T('dist.short2', { ord: c.ord(sh.roster_plus1) }) : null,
        // kept for the older tests and the compact chart
        enough: c.T('dist.enough', { nurses: c.nurses(sh.roster) }),
        short: c.T('dist.short')
      },
      hist: sh.hist, prevHist: prevShift ? prevShift.hist : null,
      staffed: sh.staffed_beds, plus1: sh.staffed_beds_plus1, capacity: capacity,
      staffLabel: c.T('dist.staff', { beds: c.beds(sh.staffed_beds), nurses: c.nurses(sh.roster) }),
      plus1Label: c.T('dist.plus1', { n: sh.staffed_beds_plus1, ord: c.ord(sh.roster_plus1) }),
      tail: c.T('dist.tail', { n: c.num(sh.short_count), nurses: c.nurses(sh.roster) }, sh.short_count),
      cap: c.T(capKey || 'dist.cap', { n: c.num(fc.futures) }),
      key: fc.computed_at + '|' + sh.shift_key
    };
  }

  function fanModel(state, c) {
    var fc = state.forecast;
    var prev = fc.previous && fc.previous.shifts;
    var change = changeLabel(fc, c);
    // Spec §7: at most 12 background futures (lighter than the planning line); today's shifts and each new day marked.
    var paths = (fc.paths || []).slice(0, 12);
    var clock = String(state.clock || '');
    var today = clock.slice(8, 10) + '/' + clock.slice(5, 7);
    var days = [];
    fc.shifts.forEach(function (s, k) {
      if (k && s.date_dmy === fc.shifts[k - 1].date_dmy) return;
      days.push({ off: s.off_min, today: s.date_dmy === today, label: c.L(s, 'weekday') + ' ' + s.date_dmy + (s.date_dmy === today ? ' · ' + c.T('tn.h72.today') : '') });
    });
    return {
      shifts: fc.shifts.map(function (s) {
        return {
          key: s.shift_key, off: s.off_min, p10: s.p10, p50: s.p50, p80: s.p80, p90: s.p90, staffed: s.staffed_beds,
          p_short: s.p_short, band: c.band(s.p_short), level: level(s.p_short, s.gap, state.settings), pct: c.pct(s.p_short), short: s.gap > 0, tonight: s.is_tonight,
          need: c.R('h72.need', { need: s.nurses_needed, roster: s.roster }), when: c.when(s), today: s.date_dmy === today
        };
      }),
      prev: prev ? prev.map(function (s) { return s.p80; }) : null,
      paths: paths, prevPaths: fc.previous && fc.previous.paths ? fc.previous.paths.slice(0, 12) : null,
      days: days,
      capacity: state.unit.capacity,
      labels: {
        cap: c.T('h72.cap', { n: state.unit.capacity }), now: c.T('h72.now', { time: c.hhmm(state.clock) }),
        aria: c.T('h72.aria')
      },
      legend: {
        band: c.T('h72.band'), p80: fc.level_label, prev: prev ? c.T('h72.prev', { level: fc.level_label, change: change || c.T('change.settings') }) : null,
        staff: c.T('h72.staff'), cap: c.T('h72.cap', { n: state.unit.capacity }), paths: c.T('tn.h72.paths', { n: c.num(paths.length), total: c.num(fc.futures) })
      },
      compute: fc.ms > 0 ? c.T('sh.compute', { n: c.num(fc.futures), ms: c.ltr(fc.ms + ' ms') }) : c.T('compute.plain', { n: c.num(fc.futures) }),
      meta: metaOf(state, c),
      key: fc.computed_at
    };
  }

  // Tonight's 72 hours as the target image draws it (screen 1): the P10–P90 band, the median, the beds with a nurse,
  // the capacity and the beds occupied now. Every value is a shift's own field; the tip repeats them for one shift.
  function lineModel(state, c, i) {
    var fc = state.forecast, unit = state.unit, now = unit.now || {};
    var census = typeof now.census === 'number' ? now.census : null;
    return {
      key: fc.computed_at, sel: i, capacity: unit.capacity, census: census,
      shifts: fc.shifts.map(function (s) {
        return {
          key: s.shift_key, off: s.off_min, p10: s.p10, p50: s.p50, p90: s.p90, staffed: s.staffed_beds,
          day: c.L(s, 'weekday'), time: s.start, tonight: !!s.is_tonight, level: riskLevel(s.p_short, state.settings),
          tip: {
            title: c.L(s, 'weekday') + ' ' + s.start,
            lines: [c.T('tn.l72.tip1', { p50: s.p50, range: c.range(s.p10, s.p90) }), c.T('tn.l72.tip2', { staffed: s.staffed_beds, risk: c.ltr(c.pct(s.p_short)) })]
          }
        };
      }),
      labels: { cap: c.T('tn.l72.cap', { beds: c.beds(unit.capacity) }), now: census === null ? null : c.T('tn.l72.now', { beds: c.beds(census) }), aria: c.T('h72.aria') },
      legend: [
        { id: 'cap', text: c.T('tn.l72.lg.cap') }, { id: 'staff', text: c.T('tn.l72.lg.staff') },
        { id: 'p50', text: c.T('tn.l72.lg.p50') }, { id: 'band', text: c.T('tn.l72.lg.band') }
      ]
    };
  }

  /* ---------- decision cards (swap §7): Tonight, Nursing management, Network ----------
     The decision, its reason, the data used, the uncertainty (P10–P90), and the options with their effect, every one
     from the engine (state.decisions: do nothing = the current odds, +1 nurse = p_short_plus1, move one patient =
     a pure run with the census −1). Approve or decline goes to POST /decisions and is logged. No LLM. */
  function decisionModel(state, ses, dict, cardId) {
    var c = ctx(dict);
    if (!state || !state.feed.connected || !state.forecast) return null;
    var d = state.decisions;
    if (!d) return { notYet: c.T('state.notYet') };
    var fc = state.forecast, sh = fc.shifts[tonightOf(fc)];
    var acts = (ses && ses.acts) || [];
    var can = function (a) { return acts.indexOf(a) >= 0; };
    var reqs = (state.requests || []).filter(function (q) { return q.shift_key === d.shift_key; });
    var pending = reqs.filter(function (q) { return q.status === 'pending'; }).pop() || null;
    // approved, then assigned, confirmed and on shift: the decision is taken (spec §5's steps)
    var approved = reqs.filter(function (q) { return ['approved', 'assigned', 'confirmed', 'on_shift'].indexOf(q.status) >= 0; }).pop() || null;
    var sugg = state.network ? state.network.suggestion : null;
    var lastTr = (state.transfers || [])[0] || null;   // the server lists the newest transfer first
    var ord = c.ord(sh.roster_plus1);
    var owner = { tonight: 'icu', nursing: 'nursing', network: 'beds' }[cardId];
    var ownerWhy = c.T('dc.why.role', { role: c.T('role.' + owner + '.short') });
    var rec = cardId === 'network' ? (sugg ? 'move' : 'none') : (pending || d.recommended === 'nurse' ? 'nurse' : 'none');
    var m = {
      card: cardId,
      key: fc.computed_at + '|' + cardId,
      kicker: c.T('dc.kicker', { when: c.T('h72.tonight', { start: sh.start }) }),
      title: '', option: cardId === 'network' ? 'move' : 'nurse',
      approve: null, decline: null, why: null, done: null, doneLevel: 'stable',
      rows: [
        { k: c.T('dc.k.reason'), v: c.R('dc.reason', { nurses: c.nurses(d.roster), pct: c.pct(d.p_short) }) },
        { k: c.T('dc.k.data'), v: c.R('dc.data', {
          census: c.T('n.patients', { n: d.census_now }, d.census_now), roster: c.nurses(d.roster),
          signals: d.signals.length ? c.T('dc.signals', { ids: d.signals.join('، ') }) : c.T('dc.signals.none') }) },
        { k: c.T('dc.k.range'), v: c.R('dc.range', { range: c.range(d.p10, d.p90) }) }
      ],
      optsTitle: c.T('dc.opts'),
      options: d.options.map(function (o) {
        return {
          id: o.id, label: c.T('dc.opt.' + o.id, { ord: ord }), pct: c.pct(o.p_short),
          width: typeof o.p_short === 'number' ? o.p_short : 0,
          level: typeof o.p_short === 'number' ? level(o.p_short, 0, state.settings) : 'stable',
          rec: o.id === rec, recLabel: c.T('dc.rec')
        };
      }),
      owner: c.T('dc.owner')
    };
    if (cardId === 'tonight') {
      if (approved) { m.title = c.T('dc.q.approved', { id: approved.id, nurses: c.nurses(sh.roster) }); m.done = c.T('dc.done.logged'); }
      else if (pending) { m.title = c.T('dc.q.pending', { ord: ord, id: pending.id }); m.why = c.T('dc.why.pending'); }
      else if (d.recommended === 'nurse') { m.title = c.T('dc.q.ask', { ord: ord }); if (!can('requests:create')) m.why = ownerWhy; }
      else { m.title = c.T('dc.q.ok'); m.why = c.T('dc.why.none'); }
      m.approve = c.T('dc.approve.ask'); m.decline = c.T('dc.decline.later');
    } else if (cardId === 'nursing') {
      if (pending) { m.title = c.T('dc.q.request', { id: pending.id, ord: ord }); if (!can('requests:decide')) m.why = ownerWhy; }
      else if (approved) { m.title = c.T('dc.q.approved', { id: approved.id, nurses: c.nurses(sh.roster) }); m.done = c.T('dc.done.logged'); }
      else if (d.recommended === 'nurse') { m.title = c.T('dc.q.noRequest'); m.why = c.T('dc.why.noRequest'); }
      else { m.title = c.T('dc.q.ok'); m.why = c.T('dc.why.none'); }
      m.approve = c.T('dc.approve'); m.decline = c.T('dc.decline');
    } else {
      if (sugg) {
        m.title = c.T('dc.q.move', { n: c.T('n.patients', { n: sugg.count }, sugg.count), to: c.L(sugg, 'to_name'), min: sugg.travel_min });
        m.rows.unshift({ k: c.T('dc.k.why'), v: [[c.L(sugg, 'reason'), 0]] });
        if (!can('network')) m.why = ownerWhy;
      } else if (lastTr) {
        m.title = c.T('net.done', { status: c.T('tr.' + lastTr.status), id: lastTr.id, n: c.T('n.patients', { n: lastTr.count }, lastTr.count), to: c.L(lastTr, 'to_name'), min: lastTr.travel_min });
        m.done = c.T('dc.done.logged');
        m.doneLevel = lastTr.status === 'approved' ? 'stable' : 'none';
      } else { m.title = c.T('dc.q.noMove'); m.why = c.T('dc.why.noMove'); }
      m.approve = c.T('dc.approve.move'); m.decline = c.T('dc.decline');
    }
    m.showActs = !m.done;
    // once decided, the options stay as the new odds, but nothing is "suggested" any more
    if (m.done) m.options.forEach(function (o) { o.rec = false; });
    return m;
  }

  /* Tonight (fix contract §7: the owner's screens 1 and 2). Two views in one page, kept in the UI state (ui.tnView):
     «لوحة الليلة» — the question, the answer, the KPI row (occupancy, staffed beds free now, tonight's nurse balance,
     tonight's risk with its before), the 2,000 futures, the 72 hours, the alerts, «ليش تغيّر الرقم؟» with the one
     primary button, the demand sources and the shift heatmap; «توزيع الأسرّة» — the floor plan with its decision
     panel. The panel's numbers: bed_odds at the coverage edge (= p_short), at the +1 edge (= p_short_plus1), and at
     the planned edge once nursing management approves (= p_short_planned, «إذا تأكّد التكليف»). */
  function tonight(state, ses, ui, dict) {
    var c = ctx(dict);
    if (!state) return { loading: c.T('state.loading') };
    if (!state.feed || !state.feed.connected || !state.forecast) return { cut: cutModel(state, c) };
    var fc = state.forecast, i = tonightOf(fc), sh = fc.shifts[i];
    var acts = (ses && ses.acts) || [];
    var tm = state.times || {}, unit = state.unit, now = unit.now || {};
    var q = shiftReq(state, sh.shift_key), stage = reqStage(q);
    var gap = sh.gap > 0 ? sh.gap : 0;
    // the number's colour (the target images): tonight's risk red at or over the threshold, green under it
    var lv = riskLevel(sh.p_short, state.settings);
    var risk = edgeOdds(sh, sh.staffed_beds, sh.p_short);
    var plus1 = edgeOdds(sh, sh.staffed_beds_plus1, sh.p_short_plus1);
    var planned = edgeOdds(sh, sh.staffed_beds_planned, typeof sh.p_short_planned === 'number' ? sh.p_short_planned : plus1);
    var stale = !!(state.feed && state.feed.stale);
    var fresh = stale ? c.T('stale.badge', { t: state.feed.updated_clock || c.hhmm(state.clock) })
      : tm.data_at ? c.T('tn.ctx.data', { t: realTime(c, tm.data_at) })
      : c.T('tn.ctx.nodata', { t: realTime(c, tm.engine_run_at || fc.computed_at) || c.hhmm(state.clock) });
    // the action: ask (gap and no open request), else the request's own step; nothing to do when the roster is enough
    var action = { stage: 'none', label: c.T('tn.act.ask'), show: false, why: null, status: null, note: null, request: q ? q.id : null, shift_key: sh.shift_key };
    if (stage && stage !== 'closed') {
      action.stage = stage;
      action.status = c.T('tn.req.' + q.status, { id: c.ltr(q.id), nurse: nurseOf(q, c) });
    } else if (gap > 0) {
      action.stage = 'ask'; action.show = true; action.note = c.T('tn.act.note');
      if (acts.indexOf('requests:create') < 0) action.why = c.T('dc.why.role', { role: c.T('role.icu.short') });
      if (stage === 'closed') action.status = c.T('tn.req.' + q.status, { id: c.ltr(q.id), nurse: nurseOf(q, c) });
    } else action.status = c.T('tn.none');
    // its effect: one more nurse (asked or not yet asked), or the planned coverage once approved; none once confirmed
    var effect = null;
    if (action.stage === 'ask' || action.stage === 'pending') effect = { k: c.T('tn.after'), v: c.pct(plus1), odds: plus1, level: level(plus1, 0, state.settings), kind: 'plus1' };
    else if (action.stage === 'planned') effect = { k: c.T('tn.after.planned'), v: c.pct(planned), odds: planned, level: level(planned, 0, state.settings), kind: 'planned' };
    var was = beforeLine(state, c, i);
    var name = shiftName(sh);
    var census = typeof now.census === 'number' ? now.census : null;
    var fan = fanModel(state, c);
    return {
      key: fc.computed_at,
      view: ui && ui.tnView === 'floor' ? 'floor' : 'dash',
      tabs: { label: c.T('tn.tabs'), dash: c.T('tn.view.dash'), floor: c.T('tn.view.floor') },
      head: {
        title: c.T('tn.title'),
        // the unit's name is in the sidebar's hospital box; the line keeps its beds and its ratio (the target image)
        sub: c.T('tn.sub', { shift: c.T('tn.shiftn.' + name), weekday: c.L(sh, 'weekday'), date: sh.date_dmy, hours: c.range(sh.start, sh.end), unit: unitLine(c, unit) }),
        answer: gap > 0 ? c.T('tn.answer.need', { n: gap }, gap) : c.T('tn.answer.ok'), need: gap > 0, level: lv,
        fresh: fresh, stale: stale
      },
      kpis: [
        { id: 'occ', icon: 'bed-double', k: c.T('tn.kpi.occ'), v: c.pct(now.occupancy_pct), ring: typeof now.occupancy_pct === 'number' ? now.occupancy_pct : null, level: 'none',
          sub: census === null ? null : c.T('tn.kpi.occ.sub', { n: census, cap: unit.capacity }) },
        { id: 'free', icon: 'bed', k: c.T('tn.kpi.free'), v: typeof now.free_staffed === 'number' ? String(now.free_staffed) : '—', level: 'none', sub: null },
        { id: 'nurses', icon: 'users', k: c.T('tn.kpi.nurses'), v: bal(c, sh.nurse_balance), level: balLevel(sh.nurse_balance),
          sub: c.T('tn.kpi.nurses.sub', { roster: sh.roster, need: sh.nurses_needed }) },
        { id: 'risk', icon: 'triangle-alert', k: c.T('tn.kpi.risk'), v: c.pct(risk), level: lv, sub: was }
      ],
      hist: {
        title: c.T('tn.hist.title', { n: c.num(fc.futures) }),
        hist: sh.hist, staffed: sh.staffed_beds, level: tailLevel(sh.p_short, state.settings),
        staffLabel: c.T('tn.hist.staff', { beds: c.beds(sh.staffed_beds) }),
        foot: c.T('tn.hist.foot', { n: c.num(sh.short_count), total: c.num(fc.futures), beds: sh.staffed_beds, pct: c.ltr(c.pct(sh.p_short)) }),
        p80: c.T('tn.details.p80', { level: c.ltr(fc.level_label), beds: c.beds(sh.p80), plan: planOf(fc, c), need: c.nurses(sh.nurses_needed) }),
        aria: c.T('tn.hist.aria', { n: c.num(fc.futures) }),
        key: fc.computed_at + '|' + sh.shift_key
      },
      fan: fan,
      line: lineModel(state, c, i),
      fanHead: { title: c.T('tn.fan.title'), sub: c.T('tn.h72.sub', { level: fc.level_label, n: c.num(fan.paths.length) }) },
      alerts: alertsModel(state, ses, c),
      why: whyCard(state, c, i, action.stage, plus1, planned),
      effect: effect,
      action: action,
      sankey: sankeyModel(state, c, sh),
      heat: heatModel(state, c),
      floor: floorModel(state, ses, c, i, lv),
      panel: {
        head: c.T('tn.panel.head2', { shift: c.T('tn.shiftn.' + name), unit: c.L(unit, 'name') }),
        date: c.T('tn.panel.date', { weekday: c.L(sh, 'weekday'), date: sh.date_dmy, hours: c.range(sh.start, sh.end) }),
        roster: { k: c.T('tn.roster'), v: String(sh.roster) },
        need: { k: c.T('tn.need'), v: String(sh.nurses_needed) },
        risk: { k: c.T('tn.risk'), v: c.pct(risk), odds: risk, level: lv, line: was }
      },
      meta: metaOf(state, c),
      sel: i
    };
  }

  /* ---------- 72 hours (§5.2) ---------- */
  function hours72(state, ses, ui, dict) {
    var c = ctx(dict);
    if (!state) return { loading: c.T('state.loading') };
    if (!state.feed.connected || !state.forecast) return { cut: cutModel(state, c) };
    var fc = state.forecast;
    var sel = typeof ui.shift === 'number' && ui.shift >= 0 && ui.shift < fc.shifts.length ? ui.shift : tonightOf(fc);
    var sh = fc.shifts[sel];
    var prev = fc.previous ? fc.previous.shifts[sel] : null;
    var d = distModel(fc, sel, prev, c, 'dist.capShift', state.unit.capacity);
    d.title = c.when(sh) + ' · ' + sh.date_dmy;
    var fan = fanModel(state, c);
    var acts = (ses && ses.acts) || [], pages = (ses && ses.pages) || {};
    // Spec §7: an action for the selected shift. ICU: ask for a nurse (or the request's step); nursing: open the risk view.
    var q = shiftReq(state, sh.shift_key), stage = reqStage(q), action = null;
    if (acts.indexOf('requests:create') >= 0) {
      if (stage && stage !== 'closed') action = { kind: 'status', text: c.T('tn.req.' + q.status, { id: c.ltr(q.id), nurse: nurseOf(q, c) }) };
      else action = { kind: 'ask', label: c.T('tn.h72.ask'), why: sh.gap > 0 ? null : c.T('tn.h72.noneed') };
    } else if (pages.risk || acts.indexOf('requests:decide') >= 0) action = { kind: 'risk', label: c.T('tn.h72.risk') };
    if (action) action.key = sh.shift_key;
    return {
      key: fc.computed_at,
      head: { title: c.T('h72.title'), sub: c.T('tn.h72.sub', { level: fc.level_label, n: c.num(fan.paths.length) }), scrub: c.T('h72.scrub') },
      fan: fan,
      sel: sel,
      action: action,
      issued: c.T('tn.issued', { t: realTime(c, (state.times && state.times.engine_run_at) || fc.computed_at) || c.hhmm(state.clock) }),
      tableToggle: c.T('tn.h72.table'),
      table: {
        caption: c.T('tn.h72.tableCap'),
        cols: fc.shifts.map(function (s, k) { return { k: k, when: c.when(s), date: s.date_dmy, today: fan.shifts[k].today, sel: k === sel }; }),
        rows: [
          { k: c.T('tn.h72.th.range'), cells: fc.shifts.map(function (s) { return { v: c.range(s.p10, s.p90) }; }) },
          { k: fc.level_label, cells: fc.shifts.map(function (s) { return { v: String(s.p80) }; }) },
          { k: c.T('tn.h72.th.staffed'), cells: fc.shifts.map(function (s) { return { v: String(s.staffed_beds) }; }) },
          { k: c.T('tn.h72.th.need'), cells: fc.shifts.map(function (s) { return { v: String(s.nurses_needed) + ' · ' + String(s.roster) }; }) },
          { k: c.T('tn.h72.th.risk'), cells: fc.shifts.map(function (s, k) { return { v: c.pct(s.p_short), level: fan.shifts[k].level }; }) }
        ]
      },
      why: whyModel(state, c, sel),
      side: {
        dist: d,
        level: level(sh.p_short, sh.gap, state.settings),
        kv: [
          { k: c.T('h72.side.odds'), v: c.pct(sh.p_short) },
          { k: c.T('h72.side.need', { level: fc.level_label }), v: c.nurses(sh.nurses_needed) },
          { k: c.T('h72.side.roster'), v: c.nurses(sh.roster) },
          { k: c.T('h72.side.range'), v: c.T('h72.range', { range: c.range(sh.p10, sh.p90) }) },
          { k: c.T('h72.side.free'), v: c.pct(sh.p_no_free) }
        ]
      }
    };
  }

  // The EMS page draws itself from console/audio/calls.json (pages-ems.js); it shows no forecast (§3.4: EMS has none).
  function emsNew(state, ses, ui, dict) { return { ready: true }; }

  // Pages drawn by pages-*.js from /state: the adapter decides only loading and the feed-cut stop.
  function forecastGate(state, ses, ui, dict) {
    var c = ctx(dict);
    if (!state) return { loading: c.T('state.loading') };
    if (!state.feed.connected || !state.forecast) return { cut: cutModel(state, c) };
    return { ready: true };
  }
  function listGate(state, ses, ui, dict) { return state ? { ready: true } : { loading: ctx(dict).T('state.loading') }; }

  var api = { ctx: ctx, rich: rich, plain: plain, shell: shell, level: level, riskLevel: riskLevel, balLevel: balLevel, decision: decisionModel, meta: metaOf,
    pages: { tonight: tonight, hours72: hours72, 'ems-new': emsNew, risk: forecastGate, why: forecastGate, requests: listGate, alerts: listGate, network: forecastGate, transfers: listGate, whatif: forecastGate,
      units: listGate, planning: listGate, health: listGate, assumptions: listGate, audit: listGate, hakeem: listGate, hospitals: listGate, briefing: listGate, ledger: listGate,
      incoming: listGate, 'ems-sent': listGate, orlist: listGate, census: listGate, users: listGate },
    RISK_BANDS: RISK_BANDS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TebyanAdapter = api;
})(this);
