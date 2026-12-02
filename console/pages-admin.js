'use strict';
/* الإدارة (fix plan §2.1, §7, §8 of Wed 2/12): the hospital admin's workspace, for this hospital and this session only.
   - الوحدات والجداول: capacity, ratio and the roster of each shift. A change is a draft until it is applied; the
     server's preview (POST /settings/units/preview, applies nothing) shows its effect on every dated shift first.
   - التخطيط والتنبيهات: the planning level as a radio group in plain words, with how many shifts each level changes
     (state.planning_preview), and the two alert thresholds.
   - المستخدمون والأدوار (moved here from pages-signals.js): fictional accounts (ids only) with search and status;
     change a role or deactivate an account, this session only; the access matrix from the session.
   TebyanAP, below, holds the helpers the three B3 files share (pages-admin, pages-platform, pages-reports): the page
   head re-worded at every render (bug §1.2: a language switch changes the title at once), real tables, radio groups,
   a send that shows «جارٍ الحفظ…» at once, real times and ids isolated left to right. Every number is the server's. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  var doc = root.document;
  function H() { return h.H(); }
  function T(k, v, n) { return H().t(k, v, n); }
  function ses() { return H().session() || {}; }
  function lang() { return ses().lang || 'ar'; }
  function L(o, base) { return o ? (o[base + '_' + lang()] || o[base + '_ar'] || '') : ''; }
  function C() { return root.TebyanAdapter.ctx(H().dict()); }
  function has(o, k) { return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k); }

  /* ---------- TebyanAP: shared by the B3 pages ---------- */
  // May this session act on this page? The matrix says A, or the page is one of the session's acts.
  function can(page) { var s = ses(); return (s.pages && s.pages[page] === 'A') || !!(s.acts && s.acts.indexOf(page) >= 0); }
  function frame(main, id) {
    var head = h.pageHead(main, id);
    var box = el('div', 'ap-page');
    main.append(box);
    return { id: id, head: head, box: box, mode: null, body: null };
  }
  // Bug §1.2: the title and the description come from the dictionary at every render, never only when built.
  function retitle(refs) {
    var h1 = refs.head && refs.head.querySelector('h1'), p = refs.head && refs.head.querySelector('p');
    if (h1) txt(h1, T('page.' + refs.id + '.name'));
    if (p) txt(p, T('page.' + refs.id + '.purpose'));
  }
  // Loading, denied, empty or the page (TebyanView.h.guard). A state that is not this role's yet, right after a
  // role switch, counts as loading (bug §1.1): no page draws another role's data.
  function gate(refs, vm, build) {
    retitle(refs);
    var st = H().state(), s = ses();
    var m = vm || {};
    if (!m.loading && !m.denied && !m.cut && (!st || (st.role && s.role && st.role !== s.role))) m = { loading: T('state.loading') };
    return h.guard(refs, m, build);
  }
  // Keyboard focus survives a re-render (§8): the focused control's data-k is found again after fn().
  function keepFocus(box, fn) {
    var a = doc.activeElement, k = a && box.contains(a) ? a.getAttribute('data-k') : null;
    fn();
    if (k) { var n = box.querySelector('[data-k="' + k + '"]'); if (n && n !== doc.activeElement) n.focus(); }
  }
  // One primary button per task: «جارٍ الحفظ…» or «جارٍ الإرسال…» at once, the server's reason on a refusal.
  function send(url, body, b, kind) {
    var done = b ? h.busy(b, kind || 'save') : function () {};
    return H().post(url, body).then(function (r) {
      done();
      if (r.status >= 300) H().toast(H().reasonOf(r));
      H().fetchState();
      return r;
    });
  }
  // A real time (+02:00) as «02/12/2026 12:31»: the date always stays with the time (fix plan §1.6).
  function when(iso) {
    if (!iso) return null;
    var s = String(iso);
    return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) + ' ' + s.slice(11, 16);
  }
  function hms(iso) { return iso ? String(iso).slice(11, 19) : null; }
  // Fix plan §1.7: the measured engine time; «<1 ms» under one millisecond, never «0ms».
  function ms(x) { return typeof x !== 'number' ? null : (x < 1 ? '<1 ms' : Math.round(x) + ' ms'); }
  function ltr(s, cls) { return s === null || s === undefined || s === '' ? doc.createTextNode('—') : h.ltr(String(s), cls); }
  // A value inside a sentence (a time, an id, «25 ms»): isolated left to right, so the Arabic around it keeps its order.
  function iso(s) { return s === null || s === undefined || s === '' ? s : C().ltr(String(s)); }
  /* A share under one percent reads «أقل من 1%» (contract §7 item 8), never «0%»; otherwise the adapter's whole
     percent. «1%» is isolated like the adapter's «>99.5%», so its sign sits where every other percent's does. */
  function under1(x) { return typeof x === 'number' && x < 1; }
  function pct(x) { return under1(x) ? T('ap.pctUnder1', { pct: C().ltr('1%') }) : C().pct(x); }
  function pctNode(x, cls) { return under1(x) ? el('span', cls || null, pct(x)) : ltr(C().pct(x), cls); }
  function pill(level, text) { return el('span', 'ap-pill ap-lv-' + level, text); }
  function cell(x) {
    if (x === null || x === undefined || x === '') return doc.createTextNode('—');
    if (typeof x === 'string' || typeof x === 'number') return doc.createTextNode(String(x));
    return x;
  }
  /* A real table at a reading width (fix plan §3: no single-paragraph cards). rows: arrays of cells (text or nodes),
     or { cells, film, cls, after } where after is a node shown in a full-width row under it (the expanded detail). */
  function table(cols, rows, o) {
    o = o || {};
    var wrap = el('div', 'ap-tw' + (o.wrap ? ' ' + o.wrap : ''));
    var t = el('table', 'ap-t' + (o.cls ? ' ' + o.cls : ''));
    if (o.caption) t.append(el('caption', 'sr', o.caption));
    var hd = el('thead'), hr = el('tr');
    cols.forEach(function (c) { var th = el('th', null, c); th.scope = 'col'; hr.append(th); });
    hd.append(hr);
    var tb = el('tbody');
    rows.forEach(function (r) {
      var cells = Array.isArray(r) ? r : r.cells;
      var tr = el('tr', Array.isArray(r) ? null : (r.cls || null));
      if (!Array.isArray(r) && r.film) tr.setAttribute('data-film', r.film);
      cells.forEach(function (x, i) {
        var td = el(i === 0 && o.rowHead ? 'th' : 'td');
        if (i === 0 && o.rowHead) td.scope = 'row';
        td.append(cell(x));
        tr.append(td);
      });
      tb.append(tr);
      if (!Array.isArray(r) && r.after) {
        var tr2 = el('tr', 'ap-more'), td2 = el('td');
        td2.colSpan = cols.length; td2.append(r.after); tr2.append(td2); tb.append(tr2);
      }
    });
    if (!rows.length) {
      var tr0 = el('tr'), td0 = el('td', 'ap-none', o.empty || T('ap.none'));
      td0.colSpan = cols.length; tr0.append(td0); tb.append(tr0);
    }
    t.append(hd, tb);
    wrap.append(t);
    return wrap;
  }
  // Key and value pairs as a two-column table (a group of facts, not a paragraph).
  function facts(rows, caption) {
    var w = table([T('ap.what'), T('ap.value')], rows.map(function (r) { return [r[0], r[1]]; }), { cls: 'ap-facts', rowHead: true, caption: caption });
    w.querySelector('thead').className = 'sr';  // the column names stay for screen readers only
    return w;
  }
  /* Single choices are radio groups (§8). Built once, so focus stays; update() re-words and re-checks in place.
     draw(value, node) fills each option's text. */
  function radios(name, values, onPick, cls) {
    var fs = el('fieldset', 'ap-rg' + (cls ? ' ' + cls : ''));
    var lg = el('legend', 'ap-rg-l');
    var row = el('div', 'ap-rg-o');
    fs.append(lg, row);
    var items = values.map(function (v) {
      var lab = el('label', 'ap-ro');
      var r = el('input');
      r.type = 'radio'; r.name = name; r.value = String(v);
      r.setAttribute('data-k', name + '-' + v);
      r.addEventListener('change', function () { if (r.checked) onPick(v); });
      var b = el('span', 'ap-ro-b');
      lab.append(r, b);
      row.append(lab);
      return { v: v, r: r, b: b, lab: lab };
    });
    return {
      root: fs,
      update: function (legend, value, draw, disabled) {
        txt(lg, legend);
        items.forEach(function (it) {
          it.r.checked = it.v === value;
          it.r.disabled = !!disabled;
          it.lab.classList.toggle('on', it.v === value);
          clear(it.b);
          if (draw) draw(it.v, it.b); else it.b.append(el('span', null, String(it.v)));
        });
      }
    };
  }
  // A − value + row; both buttons carry a name (§8: «زِد …», «أنقص …»).
  function stepper(k) {
    var row = el('div', 'ap-stp');
    var lab = el('span', 'ap-stp-l');
    var minus = btn('ap-stp-b', '−'), plus = btn('ap-stp-b', '+');
    minus.setAttribute('data-k', 'less-' + k); plus.setAttribute('data-k', 'more-' + k);
    var v = el('b', 'ap-stp-v v'); v.dir = 'ltr';
    var was = el('span', 'ap-stp-was');
    row.append(lab, minus, v, plus, was);
    var on = null;
    minus.addEventListener('click', function () { if (minus.getAttribute('aria-disabled') !== 'true' && on) on(-1); });
    plus.addEventListener('click', function () { if (plus.getAttribute('aria-disabled') !== 'true' && on) on(1); });
    return {
      root: row,
      update: function (o) {
        on = o.on;
        txt(lab, o.label);
        txt(v, String(o.value));
        txt(was, o.was === null || o.was === undefined ? '' : T('ap.was', { v: o.was }));
        row.classList.toggle('changed-draft', o.was !== null && o.was !== undefined);
        minus.setAttribute('aria-label', o.less); plus.setAttribute('aria-label', o.more);
        h.disable(minus, o.why || (o.min ? T('ap.atMin') : null));
        h.disable(plus, o.why || (o.max ? T('ap.atMax') : null));
      }
    };
  }
  function note(text, cls) { var p = el('p', 'ap-note' + (cls ? ' ' + cls : '')); p.append(h.icon('info', 'ic-sm'), el('span', null, text)); return p; }
  function section(title, cls) {
    var c = card('ap-card' + (cls ? ' ' + cls : ''));
    var t = el('h2', 'card-t', title);
    c.append(t);
    return { root: c, title: t };
  }
  root.TebyanAP = {
    T: T, L: L, C: C, lang: lang, can: can, frame: frame, retitle: retitle, gate: gate, keepFocus: keepFocus, send: send,
    when: when, hms: hms, ms: ms, ltr: ltr, iso: iso, pct: pct, pctNode: pctNode, pill: pill, table: table, facts: facts, radios: radios, stepper: stepper,
    note: note, section: section, has: has
  };

  /* ---------- الوحدات والجداول (units): a draft, its preview on every dated shift, then apply ---------- */
  var UNIT_KEYS = ['capacity', 'ratio', 'rosterDay', 'rosterEve', 'rosterNight'];
  function unitBody(st, refs) {
    var s = st.settings, b = {};
    UNIT_KEYS.forEach(function (k) { b[k] = refs.draft && has(refs.draft, k) ? refs.draft[k] : s[k]; });
    return b;
  }
  function draftDiff(st, refs) {
    var s = st.settings, d = {};
    if (!refs.draft) return null;
    UNIT_KEYS.forEach(function (k) { if (has(refs.draft, k) && refs.draft[k] !== s[k]) d[k] = refs.draft[k]; });
    return Object.keys(d).length ? d : null;
  }
  // The server's per-shift effect: one row per dated shift, a value before and after (S1 names, read tolerantly).
  function shiftRows(j) {
    if (!j) return null;
    var list = Array.isArray(j) ? j : (j.shifts || (j.preview && j.preview.shifts) || j.effect || null);
    return Array.isArray(list) ? list : null;
  }
  // S1's rows carry k_now and k_new (the preview of POST /settings/units/preview).
  function pairOf(s, k) {
    var b = has(s, k + '_now') ? s[k + '_now'] : (has(s, k + '_before') ? s[k + '_before'] : undefined);
    var a = has(s, k + '_new') ? s[k + '_new'] : (has(s, k + '_after') ? s[k + '_after'] : s[k]);
    return [b, a];
  }
  function shiftLabel(s) {
    var c = C();
    if (L(s, 'label')) return L(s, 'label');
    if (s.date_dmy) return c.L(s, 'weekday') + ' ' + s.date_dmy + ' · ' + s.start;
    return s.shift_key || '';
  }
  // «قبل ← بعد» is worded for the page's own direction (the arrow follows the reading), so it is not forced left to right.
  function numPair(p) {
    if (p[0] === undefined || p[0] === null || p[0] === p[1]) return ltr(p[1] === undefined ? null : p[1]);
    return el('strong', 'ap-pair', T('chg.pair', { before: p[0], now: p[1] }));
  }
  function pctPair(p) {
    var c = C();
    if (typeof p[1] !== 'number') return ltr(null);
    if (typeof p[0] !== 'number' || p[0] === p[1]) return pctNode(p[1]);
    if (under1(p[0]) || under1(p[1])) return el('strong', 'ap-pair', T('chg.pair', { before: pct(p[0]), now: pct(p[1]) }));
    return el('strong', 'ap-pair', c.pair(p[1], p[0]).text);
  }
  function askPreview(st, refs) {
    var body = unitBody(st, refs);
    var key = JSON.stringify(body) + '|' + st.version;
    if (refs.prevKey === key) return;
    refs.prevKey = key;
    clearTimeout(refs.prevT);
    refs.prevT = setTimeout(function () {
      H().post('/settings/units/preview', body).then(function (r) {
        if (refs.prevKey !== key) return;
        refs.prev = { status: r.status, json: r.json, reason: r.status >= 300 ? H().reasonOf(r) : null };
        H().render();
      });
    }, 150);
  }

  V.page('units', {
    build: function (main) { var r = frame(main, 'units'); r.draft = null; r.prev = null; r.prevKey = null; return r; },
    render: function (refs, vm) {
      var b = gate(refs, vm, function (box) {
        var o = {};
        o.ctx = section('');
        o.ctxBody = el('div', 'ap-ctx');
        o.ctx.root.append(o.ctxBody);
        o.set = section('');
        o.state = el('p', 'ap-state');
        o.steps = {};
        var list = el('div', 'ap-stps');
        UNIT_KEYS.forEach(function (k) { o.steps[k] = stepper(k); list.append(o.steps[k].root); });
        o.restore = btn('btn-quiet', '', function () {
          var st = H().state(); if (!st || !st.settings) return;
          refs.draft = Object.assign({}, st.settings.defaults);
          H().render();
        }, 'refresh-cw');
        var ra = el('div', 'ap-acts');
        ra.append(o.restore);
        o.set.root.append(o.state, list, ra);
        o.eff = section('', 'ap-eff');
        o.effNote = el('p', 'ap-sub');
        o.effBox = el('div');
        o.acts = el('div', 'ap-acts');
        o.apply = btn('btn-go', '', function () {
          var st = H().state(), d = st && draftDiff(st, refs);
          if (!d) return;
          send('/settings/units', d, o.apply, 'save').then(function (r) { if (r.status < 300) { refs.draft = null; H().render(); } });
        }, 'check');
        o.undo = btn('btn-quiet', '', function () { refs.draft = null; H().render(); }, 'x');
        o.acts.append(o.apply, o.undo);
        o.eff.root.append(o.effNote, o.effBox, o.acts);
        o.foot = note('');
        // the context beside the settings; the dated shifts get the full reading width below them
        var top = el('div', 'ap-2');
        top.append(o.ctx.root, o.set.root);
        box.append(top, o.eff.root, o.foot);
        return o;
      });
      if (!b) return;
      var st = H().state(), s = st.settings;
      if (!s) { clear(b.ctxBody); b.ctxBody.append(el('p', 'empty', T('state.notYet'))); return; }
      var ok = can('units'), why = ok ? null : T('ap.viewOnly');
      // the context: hospital, unit, the shift running now
      txt(b.ctx.title, L(st.hospital, 'name') || T('ap.thisHospital'));
      clear(b.ctxBody);
      b.ctxBody.append(el('p', 'ap-lead', L(st.unit, 'label')));
      var now = st.unit && st.unit.now;
      if (now) b.ctxBody.append(el('p', 'ap-sub', T('ap.un.now', { shift: L(now, 'label') || iso(now.start + '–' + now.end), nurses: C().nurses(now.roster), beds: C().beds(now.staffed_beds) })));
      b.ctxBody.append(pill(s.is_default ? 'none' : 'info', T(s.is_default ? 'adm.isDefault' : 'adm.changed')));
      // the settings, as a draft
      var d = draftDiff(st, refs);
      if (!d && refs.draft) refs.draft = null;
      txt(b.set.title, T('ap.un.settings'));
      txt(b.state, d ? T('ap.un.draft') : T('ap.un.applied'));
      var cur = unitBody(st, refs);
      keepFocus(b.set.root, function () {
        UNIT_KEYS.forEach(function (k) {
          var v = cur[k];
          b.steps[k].update({
            label: T('adm.' + k), value: v, was: v !== s[k] ? s[k] : null,
            less: T('ap.un.less.' + k), more: T('ap.un.more.' + k), why: why, min: v <= 1, max: v >= 60,
            on: function (delta) { refs.draft = Object.assign({}, refs.draft || {}); refs.draft[k] = cur[k] + delta; H().render(); }
          });
        });
      });
      h.label(b.restore, T('adm.restore'));
      h.disable(b.restore, why || (s.is_default && !d ? T('ap.un.isDefault') : null));
      // the effect on every dated shift, from the server's preview
      askPreview(st, refs);
      txt(b.eff.title, d ? T('ap.un.effect') : T('ap.un.shifts'));
      var p = refs.prev, rows = p && p.status < 300 ? shiftRows(p.json) : null;
      var pv = p && p.json && p.json.preview ? p.json.preview : null;
      txt(b.effNote, d ? (pv && typeof pv.changed === 'number' && rows ? T('ap.un.changes', { n: pv.changed, total: rows.length }, pv.changed) : T('ap.un.effectNote')) : T('ap.un.shiftsNote'));
      clear(b.effBox);
      if (p && p.status >= 300) b.effBox.append(el('p', 'ap-alert', p.reason || T('state.error')));
      else if (!rows) b.effBox.append(el('p', 'ap-sub', p ? T('ap.un.noPreview') : T('ap.un.loading')));
      else {
        b.effBox.append(table([T('ap.un.shift'), T('ap.un.roster'), T('ap.un.staffed'), T('ap.un.need'), T('ap.un.risk')], rows.map(function (x) {
          return [shiftLabel(x), numPair(pairOf(x, 'roster')), numPair(pairOf(x, 'staffed_beds')), numPair(pairOf(x, 'nurses_needed')), pctPair(pairOf(x, 'p_short'))];
        }), { rowHead: true, cls: 'ap-un-t', caption: b.eff.title.textContent }));
      }
      b.acts.hidden = !d;
      h.label(b.apply, T('ap.un.apply'));
      h.label(b.undo, T('ap.un.undo'));
      h.disable(b.apply, why || (p && p.status >= 300 ? T('ap.un.fix') : null));
      txt(b.foot.lastChild, T('adm.session'));
    }
  });

  /* ---------- التخطيط والتنبيهات (planning): P75/P80/P90 in plain words, the shifts each one changes ---------- */
  var LEVELS = [0.75, 0.8, 0.9];
  function levelKey(v) { return String(Math.round(v * 100)); }
  V.page('planning', {
    build: function (main) { var r = frame(main, 'planning'); r.level = null; r.th = null; return r; },
    render: function (refs, vm) {
      var b = gate(refs, vm, function (box) {
        var o = {};
        o.lv = section('');
        o.lvSub = el('p', 'ap-sub');
        o.rg = radios('ap-level', LEVELS, function (v) { refs.level = v; H().render(); }, 'ap-rg-cards');
        o.lvActs = el('div', 'ap-acts');
        o.save = btn('btn-go', '', function () {
          if (refs.level === null) return;
          send('/settings/planning', { level: refs.level }, o.save, 'save').then(function (r) { if (r.status < 300) { refs.level = null; H().render(); } });
        }, 'check');
        o.lvActs.append(o.save);
        o.lv.root.append(o.lvSub, o.rg.root, o.lvActs);
        o.al = section('');
        o.alSub = el('p', 'ap-sub');
        o.warn = stepper('warn'); o.urgent = stepper('urgent');
        o.alActs = el('div', 'ap-acts');
        o.saveTh = btn('btn-go', '', function () {
          if (!refs.th) return;
          send('/settings/planning', refs.th, o.saveTh, 'save').then(function (r) { if (r.status < 300) { refs.th = null; H().render(); } });
        }, 'check');
        o.undoTh = btn('btn-quiet', '', function () { refs.th = null; H().render(); }, 'x');
        o.alActs.append(o.saveTh, o.undoTh);
        o.al.root.append(o.alSub, o.warn.root, o.urgent.root, o.alActs);
        o.restore = btn('btn-quiet', '', function (e) { send('/settings/planning', { restore: true }, o.restore, 'save'); refs.level = null; refs.th = null; }, 'refresh-cw');
        o.foot = note('');
        var ra = el('div', 'ap-acts');
        ra.append(o.restore);
        box.append(el('div', 'ap-2'), ra, o.foot);
        box.firstChild.append(o.lv.root, o.al.root);
        return o;
      });
      if (!b) return;
      var st = H().state(), s = st.settings;
      if (!s) return;
      var ok = can('planning'), why = ok ? null : T('ap.viewOnly');
      var prev = Array.isArray(st.planning_preview) ? st.planning_preview : [];
      if (refs.level === s.level) refs.level = null;
      var pick = refs.level === null ? s.level : refs.level;
      txt(b.lv.title, T('ap.pl.level'));
      txt(b.lvSub, T('ap.pl.levelSub'));
      keepFocus(b.lv.root, function () {
        b.rg.update(T('ap.pl.choose'), pick, function (v, node) {
          var e = prev.filter(function (x) { return x.level === v; })[0];
          var head = el('span', 'ap-ro-h');
          head.append(h.ltr('P' + levelKey(v), 'ap-ro-p'));
          if (v === s.level) head.append(el('span', 'ap-tag', T('ap.pl.current')));
          node.append(head, el('span', 'ap-ro-t', T('ap.pl.p' + levelKey(v))));
          var ch = el('span', 'ap-ro-n');
          if (v === s.level) ch.textContent = T('ap.pl.same');
          else if (e && typeof e.changed === 'number') ch.textContent = e.changed ? T('ap.pl.changes', { n: e.changed }, e.changed) : T('ap.pl.noChange');
          else ch.textContent = T('ap.pl.noPreview');
          node.append(ch);
        }, !ok);
      });
      b.lvActs.hidden = refs.level === null;
      h.label(b.save, T('ap.pl.save', { level: 'P' + levelKey(pick) }));
      h.disable(b.save, why);
      // the alert thresholds, as a draft
      var th = refs.th || {}, warn = has(th, 'warn') ? th.warn : s.warn, urgent = has(th, 'urgent') ? th.urgent : s.urgent;
      if (warn === s.warn && urgent === s.urgent) refs.th = null;
      txt(b.al.title, T('ap.pl.alerts'));
      txt(b.alSub, T('ap.pl.policy', { warn: warn, urgent: urgent }));
      keepFocus(b.al.root, function () {
        b.warn.update({ label: T('adm.warn'), value: warn, was: warn !== s.warn ? s.warn : null, less: T('ap.pl.less.warn'), more: T('ap.pl.more.warn'), why: why,
          min: warn <= 5, max: warn + 5 >= urgent,
          on: function (dd) { refs.th = Object.assign({}, refs.th || {}); refs.th.warn = warn + 5 * dd; H().render(); } });
        b.urgent.update({ label: T('adm.urgent'), value: urgent, was: urgent !== s.urgent ? s.urgent : null, less: T('ap.pl.less.urgent'), more: T('ap.pl.more.urgent'), why: why,
          min: urgent - 5 <= warn, max: urgent >= 95,
          on: function (dd) { refs.th = Object.assign({}, refs.th || {}); refs.th.urgent = urgent + 5 * dd; H().render(); } });
      });
      b.alActs.hidden = !refs.th;
      h.label(b.saveTh, T('ap.pl.saveTh'));
      h.label(b.undoTh, T('ap.un.undo'));
      h.disable(b.saveTh, why);
      h.label(b.restore, T('adm.restore'));
      h.disable(b.restore, why || (s.level === s.defaults.level && s.warn === s.defaults.warn && s.urgent === s.defaults.urgent ? T('ap.un.isDefault') : null));
      txt(b.foot.lastChild, T('adm.session'));
    }
  });

  /* ---------- المستخدمون والأدوار (users): search, status, change a role, deactivate; this session only ---------- */
  function uActive(u) { return has(u, 'active') ? !!u.active : !(u.status === 'deactivated' || u.status === 'inactive' || u.status === 'disabled'); }
  function uHospital(u, st) {
    var x = u.hospital;
    if (x && typeof x === 'object') return L(x, 'name') || x.id || '';
    if (L(u, 'hospital_name')) return L(u, 'hospital_name');
    if (st.hospital && (!x || x === st.hospital.id)) return L(st.hospital, 'name');
    return x || '';
  }
  V.page('users', {
    build: function (main) { var r = frame(main, 'users'); r.q = ''; r.show = 'all'; r.pick = {}; return r; },
    render: function (refs, vm) {
      var b = gate(refs, vm, function (box) {
        var o = {};
        o.top = note('', 'ap-note-sim');
        o.list = section('');
        var bar = el('div', 'ap-bar');
        var lab = el('label', 'ap-search');
        o.qLabel = el('span', 'ap-search-l');
        o.q = el('input');
        o.q.type = 'search'; o.q.setAttribute('data-k', 'users-q'); o.q.autocomplete = 'off'; o.q.spellcheck = false;
        o.q.addEventListener('input', function () { refs.q = o.q.value; H().render(); });
        lab.append(o.qLabel, o.q);
        o.rg = radios('ap-ustatus', ['all', 'active', 'inactive'], function (v) { refs.show = v; H().render(); }, 'ap-rg-seg');
        bar.append(lab, o.rg.root);
        o.count = el('p', 'ap-sub');
        o.tbl = el('div', 'ap-users');
        o.tbl.setAttribute('data-film', 'users-table');
        o.list.root.append(bar, o.count, o.tbl);
        o.mx = el('details', 'card ap-card ap-mx');
        o.mxS = el('summary', 'ap-mx-s');
        o.mxT = el('span', 'card-t');
        o.mxS.append(o.mxT, h.icon('chevron-down', 'ic-sm'));  // the open/closed mark, turned by CSS
        o.mxBody = el('div');
        o.mx.append(o.mxS, o.mxBody);
        box.append(o.top, o.list.root, o.mx);
        return o;
      });
      if (!b) return;
      var st = H().state(), s = ses(), ok = can('users'), why = ok ? null : T('ap.viewOnly');
      txt(b.top.lastChild, T('ap.us.session'));
      txt(b.list.title, T('us.accounts'));
      txt(b.qLabel, T('ap.us.search'));
      b.q.setAttribute('aria-label', T('ap.us.search'));
      if (b.q.value !== refs.q) b.q.value = refs.q;
      keepFocus(b.list.root, function () {
        b.rg.update(T('ap.us.status'), refs.show, function (v, node) { node.append(el('span', null, T('ap.us.show.' + v))); });
      });
      var users = Array.isArray(st.users) ? st.users : null;
      var roles = (s.roles || []).map(function (r) { return r.id; });
      // an account of this hospital takes a hospital role only (Civil Defence and the platform are not hospital staff)
      var grant = roles.filter(function (r) { return r !== 'ems' && r !== 'super'; });
      keepFocus(b.tbl, function () {
        clear(b.tbl);
        if (!users) { b.tbl.append(el('p', 'empty', T('ap.us.notYet'))); txt(b.count, ''); return; }
        var q = refs.q.trim().toLowerCase();
        var shown = users.filter(function (u) {
          var on = uActive(u);
          if (refs.show === 'active' && !on) return false;
          if (refs.show === 'inactive' && on) return false;
          if (!q) return true;
          var hay = [u.id, T('role.' + u.role + '.name'), T('role.' + u.role + '.short'), uHospital(u, st), T(on ? 'ap.us.active' : 'ap.us.inactive')].join(' ').toLowerCase();
          return hay.indexOf(q) >= 0;
        });
        txt(b.count, T('ap.us.count', { n: shown.length, total: users.length }, users.length));
        b.tbl.append(table([T('ap.us.id'), T('ap.us.role'), T('ap.us.hospital'), T('ap.us.statusCol'), T('ap.us.change'), T('ap.us.access')], shown.map(function (u) {
          var on = uActive(u);
          var sel = el('select', 'ap-sel');
          sel.setAttribute('data-k', 'role-' + u.id);
          sel.setAttribute('aria-label', T('ap.us.roleOf', { id: u.id }));
          grant.concat(grant.indexOf(u.role) < 0 ? [u.role] : []).forEach(function (r) { var op = el('option', null, T('role.' + r + '.name')); op.value = r; sel.append(op); });
          sel.value = refs.pick[u.id] || u.role;
          sel.disabled = !ok;
          sel.addEventListener('change', function () { if (sel.value === u.role) delete refs.pick[u.id]; else refs.pick[u.id] = sel.value; H().render(); });
          var go = btn('btn-sm ap-go', T('ap.us.apply'), function () {
            var role = refs.pick[u.id];
            if (!role) return;
            send('/users/role', { user_id: u.id, role: role }, go, 'save').then(function (r) { if (r.status < 300) { delete refs.pick[u.id]; H().render(); } });
          });
          go.setAttribute('data-k', 'apply-' + u.id);
          h.disable(go, why || (!refs.pick[u.id] ? T('ap.us.pickFirst') : null));
          var chg = el('div', 'ap-inline');
          chg.append(sel, go);
          var tog = btn('btn-sm', T(on ? 'ap.us.deactivate' : 'ap.us.activate'), function () {
            send('/users/active', { user_id: u.id, active: !on }, tog, 'save');
          }, 'user-round');
          tog.setAttribute('data-k', 'active-' + u.id);
          h.disable(tog, why);
          var stc = el('span', 'ap-inline');
          stc.append(pill(on ? 'stable' : 'none', T(on ? 'ap.us.active' : 'ap.us.inactive')));
          if (u.changed || u.session_changed) stc.append(el('span', 'ap-tag', T('ap.us.changed')));
          return { cells: [ltr(u.id, 'mono'), T('role.' + u.role + '.name'), uHospital(u, st), stc, chg, tog], cls: on ? null : 'ap-off' };
        }), { rowHead: true, caption: T('us.accounts'), empty: users.length ? T('ap.us.noMatch') : T('ap.us.none') }));
      });
      // the access matrix the server enforces, from the session (no file paths on screen)
      txt(b.mxT, T('ap.us.matrix'));
      clear(b.mxBody);
      if (!s.matrix) { b.mx.hidden = true; return; }
      b.mx.hidden = false;
      var pages = Object.keys(s.matrix);
      b.mxBody.append(el('p', 'ap-sub', T('ap.us.matrixNote')), table([T('us.page')].concat(roles.map(function (r) { return T('role.' + r + '.short'); })), pages.map(function (p) {
        return [T('page.' + p + '.name')].concat(roles.map(function (r) {
          var a = s.matrix[p][r] || '-';
          return a === 'A' ? pill('stable', T('access.A')) : a === 'V' ? pill('info', T('access.V')) : el('span', 'tm', T('access.-'));
        }));
      }), { cls: 'ap-mxt', rowHead: true, caption: T('ap.us.matrix') }));
    }
  });
})(this);
