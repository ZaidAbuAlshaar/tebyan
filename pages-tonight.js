'use strict';
/* الليلة and الـ 72 ساعة (stream C; fix contract §7: the owner's screens 1 and 2).
   Tonight has two views, switched by two tabs at the top and kept in the UI state (ui.tnView), no page id of its own:
   «لوحة الليلة» (screen 1) — the answer with its reason and its one button (the hero), the 2,000 futures beside the
   four key numbers, and the rest (shifts, alerts, 72 hours, demand sources) in one closed «تفاصيل أكثر»; «توزيع الأسرّة» (screen 2) —
   the floor plan with its decision panel and key, or the same beds as a table.
   Every number is the adapter's, copied from the server; this file only lays it out. Numbers never fade in: a value
   changes at once and only the change highlight (an info outline for 1.5 s) animates; the one exception (v10) is the
   2,000 nights, which are built once in front of the viewer and move with a change (the FX block below). Elements
   are built once and updated in place, so a new state from another role (SSE) changes the page without a skeleton
   and keyboard focus survives. data-film hooks: fix contract §5 and §7 item 10. */
(function (root) {
  var V = root.TebyanView, h = V.h, page = V.page;
  var el = h.el, txt = h.txt, clear = h.clear, segs = h.segs, btn = h.btn, label = h.label, card = h.card, cardHead = h.cardHead;
  var pageHead = h.pageHead, guard = h.guard, fanLegend = h.fanLegend, meta = h.meta, setMeta = h.setMeta, flash = h.flash;
  var F = root.TebyanFloor, V8 = root.TebyanV8;
  var reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function H() { return h.H(); }
  function icon(name, cls) { return F.icon(name, cls); }
  function film(e, name) { e.setAttribute('data-film', name); return e; }
  function ok(r) { return r && r.status >= 200 && r.status < 300; }
  function toast(t, action) { if (H().toast) H().toast(t, action); }
  function mine() { var s = H().session && H().session(); return s && s.pages && s.pages.myrequests ? { label: H().t('page.myrequests.name'), page: 'myrequests' } : null; }
  // A number that changed: the new value at once, an info outline on its box for 1.5 s (no fade, no count-up).
  function setNum(e, v, box) {
    v = String(v);
    if (e.textContent === v) return;
    var first = e.textContent === '';
    e.textContent = v;
    if (!first) flash(box || e);
  }
  // a bare «80%» inside an Arabic line flips to «%80»: keep each number with its percent sign in one left-to-right
  // run (the same isolates the adapter puts around its own figures); text only, no figure changes
  function isoPct(s) { return String(s).replace(/(^|[^⁦\d.,])(\d[\d.,]*%)(?!⁩)/g, '$1⁦$2⁩'); }
  /* r2 bidi: a line of text with its numbers held together. Each isolated run (⁦…⁩, the adapter's own marks) becomes
     a left-to-right span, glued in one no-wrap piece to its closing full stop and, for a percent, to the word before
     it («إلى 29%.»); a bare count keeps its word («20 سريرًا»). Text only: no figure is changed or worked out. */
  // r3: no lookbehind (an older iPad Safari cannot parse one, and the whole file would fail): a bare count must start
  // the text or follow a space, which the loop checks on the character before the match (the same matches as before)
  var BIDI = /(?:([^\s⁦⁩]+)\s+)?⁦([^⁩]*)⁩([.,،؛:؟!)]*)|(\d+(?:[,.]\d+)*)(?=$|[\s.،,؛:](?!\d))([.،,؛:]*)((?:\s+[^\s⁦⁩·.,،؛:\d]+)?)/g;
  function bidi(e, s, key) {
    s = isoPct(s === null || s === undefined ? '' : String(s));
    var k = key === undefined ? s : key;
    if (e._bk === k) return;
    e._bk = k;
    clear(e);
    var at = 0, m;
    BIDI.lastIndex = 0;
    while ((m = BIDI.exec(s))) {
      if (!m[0]) { BIDI.lastIndex++; continue; }
      if (m[2] === undefined && m.index > 0 && !/\s/.test(s.charAt(m.index - 1))) { BIDI.lastIndex = m.index + 1; continue; }
      var start = m.index, nw = el('span', 'tn-nw'), n;
      if (m[2] !== undefined) {
        var pctRun = /%$/.test(m[2]);
        if (m[1] && !pctRun) { start += m[1].length; while (/\s/.test(s.charAt(start))) start++; }
        if (start > at) e.append(s.slice(at, start));
        if (m[1] && pctRun) nw.append(m[1] + ' ');
        n = el('span', 'tn-iso', m[2]); n.dir = 'ltr';
        nw.append(n, m[3]);
      } else {
        if (start > at) e.append(s.slice(at, start));
        n = el('span', 'tn-iso', m[4]); n.dir = 'ltr';
        nw.append(n, m[5] + m[6]);
      }
      e.append(nw);
      at = m.index + m[0].length;
    }
    if (at < s.length) e.append(s.slice(at));
  }
  /* ---------- v10: the forecast built in front of the viewer, and moved by the call ----------
     The page re-renders very often, so the motion is keyed by the forecast's own data in this module's memory (not
     by the page or its time stamp): a forecast never shown on «لوحة الليلة» before pours in once (its 2,000 nights
     counted into the columns, the count past the line and its share counting up with them); a new forecast for the
     same shift moves from the one shown last (columns, line, count, share and tonight's risk), its caption naming
     the call when the server says a call made it and the move starts from what the viewer saw. «شوف الحساب من جديد»
     pours it again on request. The frames in between are only the way there: every number at rest is the
     server's, and the last frame is always the forecast at rest. Under prefers-reduced-motion nothing moves. */
  var FX = { seen: null, last: null, moved: null };
  // a share printed as the adapter prints it (c.pct): whole percents, never «100%»
  function pctOf(x) { return typeof x === 'number' ? (x > 99.5 ? '>99.5%' : x.toFixed(0) + '%') : '—'; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fxNow(vm) {
    var st = H().state ? H().state() : null, fc = st && st.forecast, sh = fc && fc.shifts ? fc.shifts[vm.sel] : null;
    if (!sh || !sh.hist || !sh.hist.counts || typeof sh.short_count !== 'number' || typeof sh.p_short !== 'number') return null;
    var pv = fc.previous && fc.previous.shifts ? fc.previous.shifts[vm.sel] : null;
    return {
      shift: sh.shift_key, staffed: sh.staffed_beds, short: sh.short_count, p: sh.p_short, futures: fc.futures, model: vm.hist,
      sig: [sh.shift_key, sh.staffed_beds, sh.short_count, sh.p_short, sh.hist.min, sh.hist.counts.join(',')].join('|'),
      change: fc.change ? fc.change.kind : null, prevP: pv && typeof pv.p_short === 'number' ? pv.p_short : null
    };
  }
  // What this render shows: nothing new (null), a first build ({ prev: null }) or a move from the last forecast shown
  function fxPlan(x, vm) {
    var cur = vm.view === 'dash' ? fxNow(vm) : null;
    if (cur) x.cur = cur;
    if (!cur || FX.seen === cur.sig) return null;
    var prev = FX.last && FX.last.shift === cur.shift ? FX.last : null;
    // QA v10: a move is shown only for a change the server names (a call, a nurse) whose «before» is what the viewer
    // saw. A reset, a second story run or anything unexplained builds the 2,000 nights afresh, with no caption.
    if (prev && !(cur.change && cur.prevP !== null && pctOf(cur.prevP) === pctOf(prev.p))) prev = null;
    FX.seen = cur.sig;
    FX.moved = null;
    if (prev && pctOf(prev.p) !== pctOf(cur.p)) {
      FX.moved = { sig: cur.sig, from: pctOf(prev.p), to: pctOf(cur.p), up: cur.p > prev.p, cause: cur.change };
    }
    if (reduce.matches) return null;
    if (prev) {
      x.hold = { hero: prev.hero && prev.hero.lang === document.documentElement.lang ? prev.hero : null, risk: prev.risk };
      x.riskRun = true;   // tonight's risk waits for the move (fxMorph counts it, or sets it at once)
    }
    return { prev: prev, cur: cur };
  }
  // the count pill at one frame: n of the nights past the line, its share, the line's bed
  function footAt(x, cur, n, p, beds, level) {
    x.histFoot.setAttribute('data-level', level);
    txt(x.histFoot, H().t('tn.hist.foot', { n: root.TebyanI18n.num(Math.round(n)), total: root.TebyanI18n.num(cur.futures), beds: beds, pct: '⁦' + Math.round(p) + '%⁩' }));
  }
  // the pill keeps the width of its widest text while it counts, so nothing beside it moves
  function footHold(x, texts) {
    x.histFoot.style.minWidth = '';
    var w = 0;
    texts.forEach(function (s) { txt(x.histFoot, s); w = Math.max(w, x.histFoot.getBoundingClientRect().width); });
    if (w) x.histFoot.style.minWidth = Math.ceil(w) + 'px';
  }
  function fxDone(x) {
    x.fxRun = false;
    x.histFoot.style.minWidth = '';
    if (x.footNow) { x.histFoot.setAttribute('data-level', x.footNow.level); txt(x.histFoot, x.footNow.text); }
    if (x.riskRun) {
      x.riskRun = false;
      if (x.riskNow) { txt(x.kpi.risk.v, x.riskNow.v); flash(x.kpi.risk.root); }
    }
  }
  // the answer turns: its new words and tone, risen in gently (the class names are the render's, so the motion is not)
  function fxSwap(x) {
    if (!x.hold) return;
    x.hold = null;
    if (x.heroNow) {
      x.answer.setAttribute('data-level', x.heroNow.level); x.answer.setAttribute('data-stage', x.heroNow.stage);
      x.answerT.className = x.heroNow.tone; x.answer.className = x.heroNow.cls; txt(x.answerT, x.heroNow.text);
    }
    if (x.riskNow) x.kpi.risk.root.setAttribute('data-level', x.riskNow.lv);
    if (x.answerT.animate && !reduce.matches) x.answerT.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
  function fxPour(x, cur, delay) {
    var T0 = H().t;
    x.fxRun = true;
    footHold(x, [x.footNow ? x.footNow.text : '', T0('tn.hist.foot', { n: '0', total: root.TebyanI18n.num(cur.futures), beds: cur.staffed, pct: '⁦0%⁩' })]);
    x.histChart.pour(cur.model, {
      delay: delay, ms: 2300,
      onFrame: function (p) { footAt(x, cur, cur.short * p.over, cur.p * p.over, cur.staffed, cur.model.level); },
      onDone: function () { fxDone(x); }
    });
  }
  function fxMorph(x, prev, cur) {
    var a = prev.risk ? /^(\d+)%$/.exec(prev.risk.v) : null, b = x.riskNow ? /^(\d+)%$/.exec(x.riskNow.v) : null;
    x.riskRun = !!(a && b);
    if (!x.riskRun && x.riskNow) setNum(x.kpi.risk.v, x.riskNow.v, x.kpi.risk.root);
    x.fxRun = true;
    footHold(x, [prev.model.foot, x.footNow ? x.footNow.text : '']);
    x.histChart.morph(prev.model, cur.model, {
      delay: 450, ms: 1800,
      onFrame: function (p) {
        var t = p.t;
        footAt(x, cur, lerp(prev.short, cur.short, t), lerp(prev.p, cur.p, t), t < 0.5 ? prev.staffed : cur.staffed, t < 0.5 ? prev.model.level : cur.model.level);
        if (x.riskRun) txt(x.kpi.risk.v, Math.round(lerp(Number(a[1]), Number(b[1]), t)) + '%');
        if (t >= 0.5) fxSwap(x);
      },
      onDone: function () { fxSwap(x); fxDone(x); }
    });
  }
  function fxStart(x, go) {
    if (go.prev) fxMorph(x, go.prev, go.cur);
    else fxPour(x, go.cur, 300);
  }
  // «شوف الحساب من جديد»: the same forecast, poured again (a move in flight ends on its new words first)
  function replayPour(x) {
    if (!x.cur || reduce.matches) return;
    fxSwap(x);
    if (x.riskRun) { x.riskRun = false; if (x.riskNow) txt(x.kpi.risk.v, x.riskNow.v); }
    fxPour(x, x.cur, 0);
  }

  // THE rule (the server's gap: the nurses needed for the planning level's beds minus the roster): after the one nurse
  // this page asks for (or already asked for), is the roster still short? Only the server's fields are compared.
  function ruleLeft(sh, stage) {
    if (!sh) return false;
    var gap = typeof sh.gap === 'number' ? sh.gap : 0;
    if (stage === 'ask' || stage === 'pending') return gap >= 2;
    if (stage === 'planned') return typeof sh.roster_planned === 'number' && typeof sh.nurses_needed === 'number' && sh.roster_planned < sh.nurses_needed;
    if (stage === 'confirmed') return gap > 0;
    return false;
  }
  function tonightShift(vm) {
    var st = H().state ? H().state() : null, fc = st && st.forecast ? st.forecast : null;
    return fc && fc.shifts ? fc.shifts[vm.sel] || null : null;
  }
  function head2(cls, ic, title) {
    var hd = el('div', 'tn-ch ' + (cls || ''));
    var t = el('h2', null, title || '');
    if (ic) hd.append(icon(ic, 'tn-ch-ic'));
    hd.append(t);
    return { root: hd, title: t };
  }
  // r3: the open alerts on the OTHER shifts of the next 24 hours, counted in the server's own alert list exactly as the
  // alerts card filters it (open, a shift starting within a day of the scenario clock); tonight's own is not counted
  function nearOthers() {
    var st = H().state ? H().state() : null, fc = st && st.forecast ? st.forecast : null;
    if (!fc || !fc.shifts || !st.alerts) return 0;
    var soon = {}, tk = null;
    fc.shifts.forEach(function (s) {
      if (s.is_tonight) tk = s.shift_key;
      if (typeof s.off_min === 'number' && s.off_min < 24 * 60) soon[s.shift_key] = true;
    });
    return st.alerts.filter(function (a) { return (a.status || 'new') !== 'closed' && soon[a.shift_key] && a.shift_key !== tk; }).length;
  }
  // the hero's alert line opens «تفاصيل أكثر» and brings its alerts card into view, focus on it
  function openAlerts(x) {
    x.more.open = true;
    setTimeout(function () {
      x.al.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
      x.al.focus({ preventScroll: true });
    }, 0);
  }

  /* ---------- actions ---------- */
  // Tonight's one primary action: the decision card's approve, which creates the request (logged by the server).
  function askTonight(b) {
    var done = h.busy(b, 'send');
    H().post('/decisions', { card: 'tonight', option: 'nurse', decision: 'approve' }).then(function (r) {
      done();
      var q = ok(r) && r.json && r.json.effect ? r.json.effect.request : null;
      if (q) toast(H().t('toast.requested', { id: q.id }), mine());
      else if (!ok(r)) toast(H().reasonOf(r));
      H().fetchState();
    });
  }
  // A nurse for another shift (the 72 hours): the plain request, one nurse for that shift.
  function askShift(b, key) {
    var done = h.busy(b, 'send');
    H().post('/requests', { shift_key: key, extra: 1 }).then(function (r) {
      done();
      if (ok(r)) toast(H().t('toast.requested', { id: r.json && r.json.request ? r.json.request.id : '' }), mine());
      else toast(H().reasonOf(r));
      H().fetchState();
    });
  }
  // The 72 hours at one shift: the route clears the selection on a page change, so select once the route has run.
  function open72(k) {
    var app = H();
    if ((root.location.hash || '') === '#/hours72') { app.select(k); return; }
    var once = function () { root.removeEventListener('hashchange', once); setTimeout(function () { app.select(k); }, 0); };
    root.addEventListener('hashchange', once);
    app.nav('hours72');
  }

  /* ---------- a shifts-as-columns table (the heatmap and the 72 hours' table): time runs in the reading direction,
     as in every chart (right to left in Arabic), the day over its shifts, a header button per shift ---------- */
  function shiftTable(t, m, opts) {
    clear(t);
    if (m.caption) t.append(el('caption', null, m.caption));
    var thead = el('thead');
    if (opts.days) {
      var dr = el('tr');
      dr.append(el('td', 'st-corner'));
      var span = null;
      m.cols.forEach(function (c) {
        if (c.first || !span) { span = el('th', 'st-day', c.day); span.scope = 'colgroup'; span.colSpan = 1; dr.append(span); }
        else span.colSpan += 1;
      });
      thead.append(dr);
    }
    var hr = el('tr');
    hr.append(el('td', 'st-corner'));
    // v8: the sky ribbon. Each shift's column is tinted by its hour (morning, afternoon, night); tonight stands out.
    var sky = opts.sky ? m.cols.map(function (c) { return V8 ? V8.sky(parseInt(c.start, 10)) : ''; }) : null;
    function skyOf(i, c) { return sky ? ' ' + sky[i] + (c.tonight ? ' is-tonight' : '') : ''; }
    m.cols.forEach(function (c, i) {
      var th = el('th', 'st-col' + (c.today ? ' is-today' : '') + (c.sel ? ' is-sel' : '') + (c.tonight ? ' is-tonight' : '') + (sky ? ' ' + sky[i] : ''));
      th.scope = 'col';
      var b = el('button', 'st-pick');
      b.type = 'button';
      if (sky) b.append(icon(sky[i] === 'sky-night' ? 'moon' : 'sun', 'st-sky-ic'));
      // the time alone stays one LTR run; a weekday with its time may wrap in a narrow column
      var w = el('span', opts.days ? 'v' : 'st-when', opts.days ? c.start : c.when); if (opts.days) w.dir = 'ltr';
      b.append(w);
      if (sky && c.tonight && opts.now) b.append(el('span', 'st-now', opts.now));
      if (!opts.days) { var d = el('span', 'st-date v', c.date); d.dir = 'ltr'; b.append(d); }
      if (opts.title) b.title = opts.title;
      if (c.sel) b.setAttribute('aria-pressed', 'true');
      b.addEventListener('click', function () { opts.onPick(c.k); });
      th.append(b);
      hr.append(th);
    });
    thead.append(hr);
    var tb = el('tbody');
    // the ribbon reads the risk first, then the two balances (the same rows, only their order on screen)
    var rows = sky ? m.rows.filter(function (r) { return r.id === 'risk'; }).concat(m.rows.filter(function (r) { return r.id !== 'risk'; })) : m.rows;
    rows.forEach(function (r) {
      var tr = el('tr', r.id ? 'st-r-' + r.id : null);
      var th = el('th', 'st-row', r.k);
      th.scope = 'row';
      if (r.sub) th.append(el('span', 'st-sub', r.sub));
      tr.append(th);
      r.cells.forEach(function (c, i) {
        var td = el('td', 'st-cell' + (c.level ? ' lv-cell' : '') + (m.cols[i].sel ? ' is-sel' : '') + (m.cols[i].today ? ' is-today' : '') + skyOf(i, m.cols[i]));
        if (c.level) td.setAttribute('data-level', c.level);
        var v = el('span', 'v', c.v); v.dir = 'ltr';
        td.append(v);
        tr.append(td);
      });
      tb.append(tr);
    });
    t.append(thead, tb);
  }

  /* ---------- «لوحة الليلة» (screen 1), v9 (3/12): the answer in one glance ----------
     Three parts, top to bottom, and nothing else on the first screen:
       1. the photo hero: the question, the big answer in its level colour, the one reason line (the vm's why text),
          and, when a decision is needed, the one primary button with its effect («مع ممرض إضافي يصير الخطر 9%»);
          with nothing to decide, the calm «لا قرار مطلوب الليلة»; a request on its way shows its step instead;
       2. one section: the 2,000 futures with a plain caption, beside the four key numbers;
       3. one closed <details> «تفاصيل أكثر»: the coming shifts (sky ribbon), the alerts, the 72 hours, the demand
          sources and the P80 plan line, all still live.
     Every number is the adapter's. Only the 2,000 nights move (v10, the FX block): their count, share and tonight's risk. */
  function buildDash(x) {
    var dash = el('div', 'tnd tn8 tn9');
    // 1. the hero: the page's one answer and its one action on the photo's dark side
    x.hero = V8.hero(null, { photo: 'tonight', caption: H().t('v8.tonight.caption') });
    x.hero.root.classList.add('tn8-hero', 'tn9-hero');
    x.title = x.hero.kicker; x.title.classList.add('tn-title');
    x.answer = film(x.hero.title, 'tn-answer'); x.answer.classList.add('tn-answer');
    x.answerT = el('span'); x.answer.append(x.answerT);
    // the reason, the effect and the button: the decision («ليش تغيّر الرقم؟») in the hero itself
    x.why = film(el('div', 'tn9-why'), 'why-panel');
    x.wave = el('span', 'wave'); x.wave.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 5; i++) x.wave.append(el('i'));
    x.wText = film(el('p', 'tn-why-t tn9-why-t'), 'tn-why');
    // the reason's own heading, read first: «ليش تغيّر الرقم؟» after a change, «شو بنى الجواب؟» when nothing moved
    x.wTitle = el('span', 'tn9-why-h');
    x.wTextT = el('span');
    x.wText.append(x.wTitle, x.wTextT);
    // the secondary line under the reason: the rule behind the answer, and the call's details (its code) as a link
    x.rule = el('p', 'tn9-rule');
    x.ruleT = el('span', 'tn9-rule-t');
    x.wSig = el('a', 'tn-sig tn9-sig');
    x.rule.append(x.ruleT, x.wSig);
    // r3: the other shifts of the next 24 hours that also have an open alert, one small line that opens the details
    x.near = el('p', 'tn9-near');
    x.nearT = el('span', 'tn9-near-t');
    x.nearB = btn('tn9-near-b', '', function () { openAlerts(x); });
    x.near.append(icon('bell', 'tn9-near-ic'), x.nearT, x.nearB);
    x.near.hidden = true;
    var reasonT = el('div', 'tn9-reason-t'); reasonT.append(x.wText, x.rule, x.near);
    var reason = el('div', 'tn9-reason'); reason.append(x.wave, reasonT);
    x.act = film(btn('btn-go btn-lg tn-go tn9-go', '', function () { askTonight(x.act); }), 'tn-action');
    x.act.append(icon('arrow-right', 'tn-go-ic'));
    x.eff = film(el('p', 'tn-eff tn9-eff'), 'tn-effect');
    x.effK = el('span', 'tn-eff-k'); x.effJ = el('span', 'tn9-eff-j'); x.effV = el('b', 'tn-eff-v num'); x.effV.dir = 'ltr';
    x.eff.append(x.effK, ' ', x.effJ, ' ', x.effV);
    x.status = el('p', 'tn-status tn9-status'); x.status.setAttribute('role', 'status');
    x.statusIc = icon('check', 'tn9-status-ic'); x.statusT = el('span');
    x.status.append(x.statusIc, x.statusT);
    x.note = el('p', 'tn-note tn9-note');
    // when one nurse does not bring the risk under the threshold, the page says so in words
    x.short = el('p', 'tn9-short');
    // what one more nurse does, and where the request goes, stacked beside the button
    var effBox = el('div', 'tn9-effbox'); effBox.append(x.eff, x.short, x.note);
    var decide = el('div', 'tn9-decide'); decide.append(x.act, x.status, effBox);
    x.why.append(reason, decide);
    x.sub = film(el('p', 'v8-hero-s tn-sub tn9-sub'), 'tn-context');
    x.fresh = el('span', 'tn-fresh');
    // the question and the shift it is about share one line over the answer
    var top = el('div', 'tn9-top');
    x.title.replaceWith(top); top.append(x.title, x.sub);
    x.hero.title.after(x.why);
    x.hero.chips.remove();
    x.tabSlot = el('div', 'tn-tabslot tn8-tabslot');
    x.hero.root.append(x.tabSlot);

    // 2. one section: the 2,000 futures (how the answer was reached) beside the four key numbers
    var main = el('section', 'tn9-main');
    x.hist = film(el('div', 'tn-hist-card tn9-hist'), 'dist');
    // v10: the kicker line also carries the move's caption («النداء غيّر التوقع: من 12% لـ 31%») and the quiet replay
    x.histK = film(el('p', 'tn9-kick'), 'tn-moved');
    // (hidden by the CSS under prefers-reduced-motion, which follows a change of the setting without a rebuild)
    x.replay = film(btn('tn9-replay', '', function () { replayPour(x); }, 'refresh-cw'), 'tn-replay');
    var krow = el('div', 'tn9-krow'); krow.append(x.histK, x.replay);
    x.histH = head2('tn8-h', 'chart-line');
    var src = h.sourcesLink();
    if (src) { src.classList.add('tn-src'); x.histH.root.append(src); }
    var hhead = el('div', 'tn9-hhead'); hhead.append(krow, x.histH.root);
    x.histBox = film(el('div', 'tn-hist tn9-chart'), 'tn-hist');
    // a wide, low drawing beside the numbers; a phone keeps the taller one so its labels stay readable
    var narrow = root.matchMedia && root.matchMedia('(max-width: 767px)').matches;
    x.histChart = root.TebyanCharts.Pour(x.histBox, narrow ? { w: 380, h: 240 } : { w: 1000, h: 164 });
    // the plain caption: what a bar is, what the dashed line is, and the count that makes the answer
    x.read = el('div', 'tn9-read');
    x.readBar = el('p', 'tn9-read-i'); x.readLine = el('p', 'tn9-read-i');
    x.histFoot = el('p', 'tn-pill tn-hist-foot tn9-foot');
    var readT = el('div', 'tn9-read-t'); readT.append(x.readBar, x.readLine);
    x.read.append(readT, x.histFoot);
    x.hmeta = meta();
    x.hist.append(hhead, x.histBox, x.read, x.hmeta);
    // the four key numbers, the answer's own first: tonight's risk, the nurse balance, then the beds
    x.kpis = film(el('div', 'tn-kpis tn9-kpis'), 'tn-kpis');
    x.kpi = {};
    ['risk', 'nurses', 'free', 'occ'].forEach(function (id) {
      var k = { root: el('section', 'tn-kpi tn9-kpi tn-kpi-' + id) };
      k.ic = el('span', 'tn-kpi-ic');
      k.k = el('h2', 'tn-kpi-k');
      var top = el('div', 'tn-kpi-top'); top.append(k.ic, k.k);
      var body = el('div', 'tn-kpi-body');
      k.v = el('b', 'tn-kpi-v num'); k.v.dir = 'ltr';
      if (id === 'risk') film(k.v, 'tn-risk');
      body.append(k.v);
      if (id === 'occ') { k.ringBox = el('span', 'tn-kpi-ring'); k.ring = F.Ring(k.ringBox); body.append(k.ringBox); }
      k.sub = el('p', 'tn-kpi-sub');
      // a balance of exactly 0 on a night that is enough: its words beside the number, so «0» is not read as no nurses
      if (id === 'nurses') {
        k.w = el('p', 'tn-kpi-w'); k.w.hidden = true;
        var side = el('div', 'tn-kpi-side'); side.append(k.w, k.sub);
        k.root.append(top, body, side);
      } else k.root.append(top, body, k.sub);
      x.kpi[id] = k;
      x.kpis.append(k.root);
    });
    main.append(x.hist, x.kpis);

    // 3. everything else, in one closed <details>
    x.more = el('details', 'tn9-more');
    var sum = el('summary', 'tn9-sum');
    x.moreT = el('span', 'tn9-sum-t'); x.moreHint = el('span', 'tn9-sum-h');
    var st = el('span', 'tn9-sum-tx'); st.append(x.moreT, x.moreHint);
    sum.append(icon('chevron-down', 'tn9-sum-ic'), st);
    var body2 = el('div', 'tn9-more-b');

    // the coming shifts as a sky ribbon (the heatmap's own table; a column opens the 72 hours at that shift)
    x.heat = film(el('section', 'tn-heat-card tn8-sky tn8-panel'), 'strip');
    x.hh = head2('tn8-h', 'calendar');
    x.heatT = film(el('table', 'st tn-heat tn8-ribbon'), 'tn-heat');
    var heatWrap = el('div', 'st-wrap'); heatWrap.append(x.heatT);
    var heatFoot = el('div', 'tn8-sky-foot');
    x.heatLeg = el('div', 'legend tn-heat-lg');
    x.heatNote = el('p', 'tn-csub');
    heatFoot.append(x.heatLeg, x.heatNote);
    x.heat.append(x.hh.root, heatWrap, heatFoot);

    // the 72 hours (a column opens the 72 hours at that shift)
    var fanCard = film(el('section', 'tn-fan-card tn8-panel'), 'tn-fan');
    x.fh = head2('tn8-h', null);
    x.fanBox = el('div', 'tn-fan');
    x.fleg = el('div', 'legend l72-lg');
    fanCard.append(x.fh.root, x.fanBox, x.fleg);
    x.fan = F.Line72(x.fanBox, { height: 236, onSelect: open72 });

    // the demand sources beside the 72 hours
    x.sk = film(el('section', 'tn-sk-card tn8-panel'), 'tn-sankey');
    x.skh = head2('tn8-h', null);
    x.skBox = el('div', 'tn-sk');
    x.skChart = F.Sankey(x.skBox);
    x.skEmpty = el('p', 'tn-csub');
    x.skFoot = el('p', 'tn-pill tn-sk-foot');
    x.sk.append(x.skh.root, x.skBox, x.skEmpty, x.skFoot);

    // the alerts of the next 24 hours, and the P80 plan in plain words
    x.al = film(el('section', 'tn-al-card tn8-al tn8-panel'), 'tn-banner');
    x.al.id = 'tn-alerts'; x.al.tabIndex = -1;
    x.alh = head2('tn8-h', 'bell');
    x.alList = el('ul', 'tn-al-list');
    x.alEmpty = el('p', 'tn-csub');
    x.alMore = el('a', 'tn-al-more');
    x.al.append(x.alh.root, x.alList, x.alEmpty, x.alMore);
    var det = film(el('section', 'tn-hist-det tn8-panel tn9-plan'), 'tn-details');
    x.planH = head2('tn8-h', 'users');
    x.p80 = el('p', 'tn-p80');
    det.append(x.planH.root, x.p80);

    var rowB = el('div', 'tn8-row tn8-row-b'); rowB.append(fanCard, x.sk);
    var rowC = el('div', 'tn8-row tn9-row-c'); rowC.append(x.al, det);
    body2.append(x.heat, rowB, rowC);
    x.more.append(sum, body2);
    // the 72 hours measure their box: draw them again once the details are open
    x.more.addEventListener('toggle', function () { if (x.more.open) x.fan.refresh(); });

    dash.append(x.hero.root, main, x.more);
    V8.stagger(dash);
    return dash;
  }

  function renderDash(x, vm) {
    var hd = vm.head, T = H().t;
    txt(x.hero.cap, T('v8.tonight.caption'));
    // the answer in its level colour: red above the threshold, amber when a nurse is missing, teal when it is enough
    // once the nurse is asked for, the answer says so in words (amber: on its way, not yet on the roster) instead of
    // repeating the alarm; the request's code stays in the small status pill
    var a2 = vm.action, stage = a2.stage;
    var asked = hd.need && (stage === 'pending' || stage === 'planned');
    var tone = asked ? 'wait' : hd.level === 'critical' ? 'bad' : hd.need ? 'warn' : 'ok';
    txt(x.title, hd.title);
    // v10: a forecast not shown here before is built (pour) or moved from the last one shown (morph); while it moves,
    // the answer keeps the words and tone the viewer saw until the columns cross half way, then turns
    var go = fxPlan(x, vm);
    x.heroNow = { level: hd.level, stage: stage, tone: tone, lang: document.documentElement.lang,
      cls: 'v8-hero-t tn-answer ' + (asked ? 'is-asked' : hd.need ? 'is-need' : 'is-ok'),
      text: asked ? T(stage === 'planned' ? 'v8.tonight.planned' : 'v8.tonight.pending') : hd.answer };
    var hero = x.hold && x.hold.hero ? x.hold.hero : x.heroNow;
    x.answer.setAttribute('data-level', hero.level);
    x.answer.setAttribute('data-stage', hero.stage);
    x.answerT.className = hero.tone;
    x.answer.className = hero.cls;
    txt(x.answerT, hero.text);
    // the shift line; the data's freshness lives in the top bar, a stale feed still says so here
    bidi(x.sub, hd.sub, hd.sub + '|' + (hd.stale ? hd.fresh : ''));
    if (hd.stale && x.fresh.parentNode !== x.sub) {
      x.fresh.className = 'tn-fresh is-stale';
      txt(x.fresh, hd.fresh);
      x.sub.append(' · ', x.fresh);
    }
    // tonight's shift as the server sent it (read only: its gap, roster and needed nurses are compared, never worked out)
    var st = H().state ? H().state() : null, fc = st && st.forecast ? st.forecast : null;
    var sh = fc && fc.shifts ? fc.shifts[vm.sel] : null;
    var gap = sh && typeof sh.gap === 'number' ? sh.gap : 0;
    var riskK = vm.kpis.filter(function (m) { return m.id === 'risk'; })[0];
    var moved = !!(riskK && riskK.sub);
    // the reason: its heading says what it is («ليش تغيّر الرقم؟» only when the number moved), the text as sent without
    // the answer it would repeat (the headline already says it), then its signal, the effect and the button
    var w = vm.why;
    x.wTitle.className = w.sending ? 'tn9-sr' : 'tn9-why-h';
    txt(x.wTitle, (moved || w.sending ? w.title : T('v8.tonight.why.base')) + ' ');
    x.wave.hidden = !w.sending;
    var wt = String(w.text || ''), okT = T('tn.answer.ok');
    if (!w.sending && wt.length > okT.length && wt.slice(-okT.length) === okT) wt = wt.slice(0, -okT.length).replace(/\s+$/, '');
    bidi(x.wTextT, wt);
    x.wSig.hidden = !w.signal;
    if (w.signal) { txt(x.wSig, w.signal.text); x.wSig.href = w.signal.href; x.wSig.setAttribute('aria-label', T('v8.tonight.sig.aria') + ' ' + w.signal.text); }
    // THE rule, one for the whole page, as the server decides it: the nurses needed are the ones that cover the
    // planning level's beds (P80: the beds 8 of every 10 possible nights need); a roster under that asks for a nurse.
    // The 25% line is the alert threshold (the risk's colour and the alerts), not the decision.
    var lvl = fc ? fc.level_label : null;
    var share = lvl ? T('v8.tonight.share.' + lvl) : '';
    if (!lvl || share === 'v8.tonight.share.' + lvl) share = T('v8.tonight.share.P80');
    // r3: the planning rule and the alert level, two different lines, said once together: the plan decides «we need a
    // nurse», the alert level (the admin's setting, read from the server's state) only colours and raises alerts
    // (the ICU role reads it in alert_policy, the roles that see the settings in settings)
    var sset = st && st.alert_policy && typeof st.alert_policy.warn === 'number' ? st.alert_policy : st && st.settings ? st.settings : null;
    var warn = sset && typeof sset.warn === 'number' ? sset.warn : null;
    bidi(x.ruleT, w.sending ? '' : warn === null ? T('v8.tonight.rule2.nowarn', { share: share }) : T('v8.tonight.rule2', { share: share, warn: warn + '%' }));
    x.rule.hidden = w.sending;
    var nn = w.sending ? 0 : nearOthers();
    x.near.hidden = !nn;
    if (nn) { txt(x.nearT, T(nn === 1 ? 'v8.tonight.near.one' : 'v8.tonight.near.many', { n: nn })); label(x.nearB, T('v8.tonight.near.open')); }
    // by that same rule: is the roster still short after the nurse this page asks for (or already asked for)?
    var left = ruleLeft(sh, stage);
    var e = vm.effect;
    x.eff.hidden = !e;
    if (e) {
      // the effect's number keeps the adapter's colour, but never reads as «fine» while the rule still says short
      x.eff.setAttribute('data-level', left && e.level === 'stable' ? 'warning' : e.level); x.eff.setAttribute('data-kind', e.kind);
      txt(x.effK, stage === 'pending' ? T('v8.tonight.eff.pending') : e.k); txt(x.effJ, T('v8.tonight.becomes')); setNum(x.effV, e.v, x.eff);
    }
    // the button asks for ONE nurse; when the rule needs two, the page says so plainly and names the real next step
    // (the request carries the whole need to nursing management); no second action is offered that does not exist
    x.short.hidden = !left;
    if (left) bidi(x.short, stage === 'ask' ? T('v8.tonight.two.ask', { n: T('n.nurses', { n: gap }, gap) })
      : stage === 'confirmed' ? T('v8.tonight.two.left', { n: T('n.nurses', { n: gap }, gap) }) : T('v8.tonight.two.wait'));
    x.act.hidden = !a2.show;
    if (a2.show && !x.act.classList.contains('is-busy')) { label(x.act, a2.label); h.disable(x.act, a2.why); }
    x.status.hidden = !a2.status;
    x.status.setAttribute('data-stage', a2.stage);
    x.statusIc.style.display = a2.stage === 'none' || a2.stage === 'confirmed' ? '' : 'none';
    bidi(x.statusT, a2.status);
    // the two-nurse line already says where the request goes: the note would repeat it (a role's owner line stays)
    x.note.hidden = !(a2.show && (a2.why || (a2.note && !(left && stage === 'ask'))));
    txt(x.note, a2.why || a2.note);
    x.why.classList.toggle('is-quiet', !e && !a2.show);

    // the 2,000 futures and their plain caption
    var hs = vm.hist;
    // the kicker: «من وين جاء الجواب؟», or, once the forecast moved while the viewer was here, what moved it and how far
    var mv = FX.moved && FX.moved.sig === FX.seen ? FX.moved : null;
    x.histK.setAttribute('data-moved', mv ? (mv.up ? 'up' : 'down') : 'none');
    x.histK.setAttribute('data-level', hs.level);
    bidi(x.histK, mv ? T('v8.tonight.fx.moved' + (mv.cause === 'call' ? '.call' : mv.cause === 'nurse' ? '.nurse' : ''),
      { from: '⁦' + mv.from + '⁩', to: '⁦' + mv.to + '⁩' }) : T('v8.tonight.how'));
    label(x.replay, T('v8.tonight.fx.replay'));
    txt(x.histH.title, hs.title);
    x.footNow = { text: hs.foot, level: hs.level };
    x.histChart.update(hs);
    txt(x.readBar, T('v8.tonight.read.bar'));
    txt(x.readLine, T('v8.tonight.read.line'));
    if (!x.fxRun) {
      x.histFoot.setAttribute('data-level', hs.level);
      txt(x.histFoot, hs.foot);
    }
    setMeta(x.hmeta, vm.meta);
    // the four key numbers
    vm.kpis.forEach(function (m) {
      var k = x.kpi[m.id];
      if (!k) return;
      if (!k.ic.firstChild) k.ic.append(icon(m.icon));
      txt(k.k, m.k);
      // a balance of exactly 0 on a night that is enough is calm (neutral ink) with its words beside it; amber stays
      // for the adapter's edge only when the answer is not «enough»
      var calm = m.id === 'nurses' && m.level === 'warning' && !hd.need;
      // the one rule again: a risk under the alert threshold is green only while the roster is enough; on a night that
      // is short by the rule it reads amber, never «fine» (the number itself is the adapter's, unchanged)
      var lvK = calm ? 'none' : m.id === 'risk' && hd.need && m.level === 'stable' ? 'warning' : m.level;
      // v10: tonight's risk counts from the value shown before to the new one with the columns (its colour turns
      // with the answer); at rest it is the adapter's value, as always
      if (m.id === 'risk') { x.riskNow = { v: m.v, lv: lvK }; if (x.hold && x.hold.risk) lvK = x.hold.risk.lv; }
      k.root.setAttribute('data-level', lvK);
      k.root.classList.toggle('is-exact', calm);
      if (!(m.id === 'risk' && x.riskRun)) setNum(k.v, m.v, k.root);
      if (k.w) { k.w.hidden = !calm; txt(k.w, calm ? T('v8.tonight.bal.exact') : ''); }
      if (k.ring) k.ring.update(m.ring);
      // the free staffed beds are counted on the shift on duty now (the server's unit.now), not tonight's roster:
      // the line names that shift
      var sub = m.sub;
      if (m.id === 'nurses' && m.level === 'warning' && sub && !calm) sub += ' · ' + T('v8.tonight.bal0');
      if (m.id === 'free' && !sub && m.v !== '—') {
        var un = st && st.unit && st.unit.now ? st.unit.now : null, nk = un ? (un.start === '07:00' ? 'day' : un.start === '15:00' ? 'eve' : un.start === '23:00' ? 'night' : null) : null;
        sub = nk ? T('v8.tonight.free.' + nk) : T('v8.tonight.free.sub');
      }
      k.sub.hidden = !sub; bidi(k.sub, sub);
    });

    // the details: its summary names what is inside (the alerts with their count)
    var al = vm.alerts;
    txt(x.moreT, T('v8.tonight.more'));
    txt(x.moreHint, [T('v8.tonight.more.shifts'), al.title, T('v8.tonight.more.h72'), T('v8.tonight.more.sources')].join(' · '));
    // the 72 hours
    txt(x.fh.title, vm.fanHead.title);
    var lsig = vm.line.legend.map(function (l) { return l.text; }).join('|');
    if (x.fleg._sig !== lsig) {
      x.fleg._sig = lsig;
      clear(x.fleg);
      vm.line.legend.forEach(function (l) { var s = el('span', 'l72-lg-i'); s.append(el('i', 'l72-key l72-key-' + l.id), el('span', null, isoPct(l.text))); x.fleg.append(s); });
    }
    x.fan.update(vm.line);
    // the sky ribbon (the heatmap)
    var ht = vm.heat;
    txt(x.hh.title, ht.title);
    shiftTable(x.heatT, ht, { days: true, sky: true, now: T('v8.tonight.now'), title: ht.open, onPick: open72 });
    clear(x.heatLeg);
    ht.legend.forEach(function (l) { var s = el('span'); var i = el('i', 'lg lg-lv'); i.setAttribute('data-level', l.level); s.append(i, el('span', null, l.text)); x.heatLeg.append(s); });
    x.heatNote.hidden = !ht.riskNote; txt(x.heatNote, ht.riskNote);
    // the demand sources
    var sk = vm.sankey;
    txt(x.skh.title, sk.title);
    x.skChart.update(sk);
    x.skBox.hidden = !sk.ok; x.skFoot.hidden = !sk.ok; x.skEmpty.hidden = sk.ok;
    txt(x.skEmpty, sk.empty); txt(x.skFoot, sk.foot || '');
    // the P80 plan in plain words
    txt(x.planH.title, T('v8.tonight.plan'));
    bidi(x.p80, hs.p80);
    // the alerts
    txt(x.alh.title, al.title);
    clear(x.alList);
    al.rows.forEach(function (r) {
      var li = el('li', 'tn-al-row');
      var a = el(r.href ? 'a' : 'div', 'tn-al-a');
      if (r.href) a.href = r.href;
      a.setAttribute('data-level', r.level);
      var t = el('span', 'tn-al-t');
      t.append(el('strong', null, r.title), el('span', 'tn-al-l', r.line));
      var p = el('span', 'tn-al-pill', r.pill); p.setAttribute('data-level', r.level);
      a.append(t, p);
      if (r.href) a.append(icon('chevron-left', 'tn-chev'));
      li.append(a);
      x.alList.append(li);
    });
    x.alEmpty.hidden = !al.empty; txt(x.alEmpty, al.empty);
    x.alMore.hidden = !al.more;
    if (al.more) { txt(x.alMore, al.more.text); if (al.more.href) x.alMore.href = al.more.href; else x.alMore.removeAttribute('href'); }
    x.alMore.setAttribute('aria-label', al.more ? al.more.text : T('v8.tonight.al.more.aria'));
    // v10: the forecast's motion starts once every part of the page holds this render's words
    if (go) fxStart(x, go);
    if (vm.view === 'dash' && x.cur) FX.last = { shift: x.cur.shift, p: x.cur.p, short: x.cur.short, staffed: x.cur.staffed, model: x.cur.model, hero: x.heroNow, risk: x.riskNow };
  }

  /* ---------- «توزيع الأسرّة» (screen 2): the decision panel, the plan, the key ---------- */
  function buildFloor(x) {
    var fl = el('div', 'fp-view');
    var hd = el('header', 'fp-head');
    x.fTitle = el('h1', 'fp-title'); x.fSub = el('p', 'fp-sub');
    x.tbl = film(btn('btn-sm fp-tbtn', '', function () {
      x.showTable = !x.showTable;
      x.tbl.setAttribute('aria-pressed', String(x.showTable));
      x.table.hidden = !x.showTable; x.drawing.hidden = x.showTable;
    }, 'rows-3'), 'floor-toggle');
    x.tbl.setAttribute('aria-pressed', 'false');
    var ht = el('div', 'fp-ht'); ht.append(x.fTitle, x.fSub);
    x.fTabSlot = el('div', 'tn-tabslot');
    // the logo as is and the name, beside the title (the target image); shown when the floor stands alone
    var brand = el('div', 'fp-brand');
    var logo = el('img', 'fp-logo'); logo.src = 'logo.png'; logo.alt = ''; logo.decoding = 'async';
    x.fBrand = el('span', 'fp-bword');
    brand.append(logo, x.fBrand);
    hd.append(brand, ht, x.fTabSlot, x.tbl);
    var fp = el('div', 'fp');
    // the decision panel, in the image's order
    x.panel = film(el('section', 'fp-panel'), 'floor-panel');
    x.ph = el('h2', 'fp-ph');
    x.pdate = el('p', 'fp-date');
    x.numWrap = film(el('div', 'fp-nums'), 'tn-numbers');
    x.rosterK = el('span', 'fp-num-k'); x.rosterV = el('b', 'fp-num-v num');
    x.needK = el('span', 'fp-num-k'); x.needV = el('b', 'fp-num-v num');
    var n1 = el('div', 'fp-num'), n2 = el('div', 'fp-num');
    n1.append(x.rosterK, x.rosterV); n2.append(x.needK, x.needV);
    x.numWrap.append(n1, el('i', 'fp-sep'), n2);
    x.risk = el('div', 'fp-box fp-risk');
    x.riskK = el('span', 'fp-box-k'); x.riskV = el('b', 'fp-box-v num'); x.riskV.dir = 'ltr';
    x.riskLine = el('p', 'fp-box-line');
    x.risk.append(x.riskK, x.riskV, x.riskLine);
    x.arrow = el('div', 'fp-arrow'); x.arrow.setAttribute('aria-hidden', 'true'); x.arrow.append(icon('arrow-down'));
    x.pEff = el('div', 'fp-box fp-after');
    x.pEffK = el('span', 'fp-box-k'); x.pEffV = el('b', 'fp-box-v num'); x.pEffV.dir = 'ltr';
    x.pEff.append(x.pEffK, x.pEffV);
    x.pAct = btn('btn-go btn-lg fp-go', '', function () { askTonight(x.pAct); });
    x.pAct.append(icon('arrow-right', 'tn-go-ic'));
    x.pStatus = el('p', 'fp-status'); x.pStatus.setAttribute('role', 'status');
    x.pNote = el('p', 'fp-note');
    x.panel.append(x.ph, x.pdate, x.numWrap, x.risk, x.arrow, x.pEff, x.pAct, x.pStatus, x.pNote);
    // the plan, or the same beds as a table
    var plan = film(el('div', 'fp-plan'), 'floor');
    x.drawing = el('div', 'fp-drawing');
    x.plan = F.Plan(x.drawing);
    x.table = el('table', 'fp-table'); x.table.hidden = true;
    var foot = el('div', 'fp-foot');
    x.fmeta = meta();
    foot.append(x.fmeta, h.sourcesLink());
    plan.append(x.drawing, x.table, foot);
    x.keyBox = film(el('aside', 'fp-key'), 'floor-key');
    x.key = F.Key(x.keyBox);
    fp.append(x.panel, plan, x.keyBox);
    fl.append(hd, fp);
    return fl;
  }
  function renderTable(t, m) {
    clear(t);
    t.append(el('caption', null, m.caption));
    var thead = el('thead'), tr = el('tr');
    m.head.forEach(function (x) { var th = el('th', null, x); th.scope = 'col'; tr.append(th); });
    thead.append(tr);
    var tb = el('tbody');
    m.rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (v, i) {
        var c = el(i ? 'td' : 'th', null, v);
        if (!i) c.scope = 'row';
        if (i === 0 || i === 2) c.dir = 'ltr';
        row.append(c);
      });
      tb.append(row);
    });
    t.append(thead, tb);
  }
  function renderFloor(x, vm) {
    var f = vm.floor, p = vm.panel;
    txt(x.fTitle, f.title); txt(x.fSub, f.sub);
    txt(x.fBrand, H().t('app.name'));
    label(x.tbl, f.tableToggle);
    txt(x.ph, p.head); txt(x.pdate, p.date);
    txt(x.rosterK, p.roster.k); setNum(x.rosterV, p.roster.v, x.rosterV.parentNode);
    txt(x.needK, p.need.k); setNum(x.needV, p.need.v, x.needV.parentNode);
    // the same one rule as the board: a night short by the rule never shows a «fine» green risk or effect
    var left = ruleLeft(tonightShift(vm), vm.action.stage);
    x.risk.setAttribute('data-level', vm.head.need && p.risk.level === 'stable' ? 'warning' : p.risk.level);
    txt(x.riskK, p.risk.k); setNum(x.riskV, p.risk.v, x.risk);
    x.riskLine.hidden = !p.risk.line; bidi(x.riskLine, p.risk.line);
    var e = vm.effect;
    x.arrow.hidden = x.pEff.hidden = !e;
    if (e) { x.pEff.setAttribute('data-level', left && e.level === 'stable' ? 'warning' : e.level); x.pEff.setAttribute('data-kind', e.kind); txt(x.pEffK, vm.action.stage === 'pending' ? H().t('v8.tonight.eff.pending') : e.k); setNum(x.pEffV, e.v, x.pEff); }
    var a = vm.action;
    x.pAct.hidden = !a.show;
    if (a.show && !x.pAct.classList.contains('is-busy')) { label(x.pAct, a.label); h.disable(x.pAct, a.why); }
    x.pStatus.hidden = !a.status; txt(x.pStatus, a.status);
    x.pNote.hidden = !a.note || !a.show; txt(x.pNote, a.note);
    x.plan.update(f);
    x.key.update(f.key2);
    renderTable(x.table, f.table);
    setMeta(x.fmeta, f.meta);
  }

  /* ---------- the page: the two tabs and the two views ---------- */
  function buildTonight(box) {
    var x = { view: null };
    x.tabs = el('div', 'tn-tabs');
    x.tabs.setAttribute('role', 'tablist');
    function tab(mode, hook) {
      var b = film(el('button', 'tn-tab'), hook);
      b.type = 'button';
      b.id = 'tn-tab-' + mode;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'tn-panel-' + mode);
      b.append(el('span'));
      b.addEventListener('click', function () { if (H().ui().tnView !== mode) { H().ui().tnView = mode; H().render(); } });
      b.addEventListener('keydown', function (ev) {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(ev.key) < 0) return;
        ev.preventDefault();
        var other = mode === 'dash' ? x.tFloor : x.tDash;
        other.focus(); other.click();
      });
      return b;
    }
    x.tDash = tab('dash', 'tn-view-dash'); x.tFloor = tab('floor', 'tn-view-floor');
    x.tabs.append(x.tDash, x.tFloor);
    x.pDash = el('section', 'tn-panel'); x.pDash.id = 'tn-panel-dash'; x.pDash.setAttribute('role', 'tabpanel'); x.pDash.setAttribute('aria-labelledby', 'tn-tab-dash');
    x.pFloor = el('section', 'tn-panel'); x.pFloor.id = 'tn-panel-floor'; x.pFloor.setAttribute('role', 'tabpanel'); x.pFloor.setAttribute('aria-labelledby', 'tn-tab-floor');
    x.pDash.append(buildDash(x));
    x.pFloor.append(buildFloor(x));
    box.append(x.tabs, x.pDash, x.pFloor);
    return x;
  }
  function renderTonight(x, vm) {
    x.tabs.setAttribute('aria-label', vm.tabs.label);
    [[x.tDash, 'dash', vm.tabs.dash], [x.tFloor, 'floor', vm.tabs.floor]].forEach(function (t) {
      var on = vm.view === t[1];
      t[0].setAttribute('aria-selected', String(on));
      t[0].tabIndex = on ? 0 : -1;
      txt(t[0].firstChild, t[2]);
    });
    var moved = x.view !== vm.view;
    // the tabs sit in the shown view's own header row (the target images have no tab bar); focus follows them
    var slot = vm.view === 'floor' ? x.fTabSlot : x.tabSlot;
    if (x.tabs.parentNode !== slot) {
      var had = x.tabs.contains(document.activeElement);
      slot.append(x.tabs);
      if (had) (vm.view === 'floor' ? x.tFloor : x.tDash).focus({ preventScroll: true });
    }
    x.pDash.hidden = vm.view !== 'dash';
    x.pFloor.hidden = vm.view !== 'floor';
    x.view = vm.view;
    // both views stay current, so a switch shows the latest state at once
    renderDash(x, vm);
    renderFloor(x, vm);
    // the fan measures its box: draw it again once its view is on screen
    if (moved && vm.view === 'dash') x.fan.refresh();
  }

  page('tonight', {
    build: function (main) { var box = el('div', 'tn'); main.append(box); return { box: box }; },
    render: function (refs, vm) {
      var b = guard(refs, vm, buildTonight);
      if (b) renderTonight(b, vm);
    }
  });

  /* ---------- الـ 72 ساعة · 72 hours (spec §7) ---------- */
  function wfRows(box, w, zoom) {
    clear(box);
    box.append(el('h3', 'tn-wf-h', w.title));
    var rows = [], cum = 0;
    w.rows.forEach(function (r) {
      var from, to;
      if (r.kind === 'base') { from = 0; to = r.v; cum = r.v; }
      else if (r.kind === 'total') { from = 0; to = r.v; }
      else { from = cum; to = cum + r.v; cum = to; }
      rows.push({ r: r, from: from, to: to });
    });
    var hi = 1, lo = 0;
    rows.forEach(function (x) { hi = Math.max(hi, x.from, x.to); });
    if (zoom) {
      lo = Infinity;
      rows.forEach(function (x) { lo = Math.min(lo, x.to, x.r.kind === 'item' ? x.from : x.to); });
      lo = Math.max(0, lo - 3);
      rows.forEach(function (x) { if (x.r.kind !== 'item') x.from = lo; });
    }
    hi = hi * 1.08;
    var list = el('div', 'wf');
    rows.forEach(function (x) {
      var r = x.r;
      var row = el('div', 'wf-row' + (r.kind !== 'item' ? ' wf-' + r.kind : ''));
      var track = el('span', 'wf-t');
      var seg = el('i', 'wf-s ' + (r.kind !== 'item' ? 'neutral' : r.v > 0 ? 'up' : r.v < 0 ? 'down' : 'zero'));
      var a = (Math.min(x.from, x.to) - lo) / (hi - lo) * 100, z = (Math.max(x.from, x.to) - lo) / (hi - lo) * 100;
      seg.style.left = a.toFixed(2) + '%';
      seg.style.width = Math.max(0.6, z - a).toFixed(2) + '%';
      track.append(seg);
      var v = el('b', 'wf-v v', r.text); v.dir = 'ltr';
      row.append(el('span', 'wf-l', r.label), track, v);
      list.append(row);
    });
    box.append(list);
  }
  // «ليش تغيّر الرقم» for the selected shift: the server's contrib as two waterfalls
  function WhyPanel() {
    var box = el('details', 'card tn-whyp');
    var sum = el('summary');
    var lead = el('p', 'tn-whyp-lead');
    var two = el('div', 'tn-whyp-two');
    var pts = el('div', 'tn-wf'), beds = el('div', 'tn-wf');
    two.append(pts, beds);
    box.append(sum, lead, two);
    return {
      root: box,
      update: function (m) {
        box.hidden = !m;
        if (!m) return;
        txt(sum, m.title);
        segs(lead, m.lead);
        wfRows(pts, m.points, false);
        wfRows(beds, m.beds, true);
      }
    };
  }

  page('hours72', {
    build: function (main) { pageHead(main, 'hours72'); var box = el('div'); box.style.display = 'contents'; main.append(box); return { box: box }; },
    render: function (refs, vm) {
      var b = guard(refs, vm, function (box) {
        var x = {};
        var grid = el('div', 'h72');
        var fan = film(card('fan-card'), 'h72-chart');
        x.fh = cardHead('', '');
        x.fleg = el('div', 'legend');
        x.tbtn = film(btn('btn-sm h72-tbtn', '', function () {
          x.showTable = !x.showTable;
          x.tbtn.setAttribute('aria-pressed', String(x.showTable));
          x.tableWrap.hidden = !x.showTable; x.chart.hidden = x.showTable;
          if (!x.showTable) x.fan.refresh();
        }, 'rows-3'), 'h72-table-toggle');
        x.tbtn.setAttribute('aria-pressed', 'false');
        var tools = el('div', 'h72-tools'); tools.append(x.fleg, x.tbtn);
        x.fh.root.append(tools);
        fan.append(x.fh.root);
        x.chart = el('div', 'h72-plot');
        x.hint = el('p', 'compute h72-hint');
        fan.append(x.chart, x.hint);
        x.fan = TebyanCharts.Fan(x.chart, {
          height: 270, scrub: true, days: true, segs: segs,
          tick: function (hh) { return H().t('h72.tick', { h: hh }); },
          onSelect: function (k) { H().select(k); }
        });
        x.table = el('table', 'st h72-table');
        x.tableWrap = el('div', 'st-wrap'); x.tableWrap.append(x.table); x.tableWrap.hidden = true;
        fan.append(x.tableWrap);
        x.compute = el('p', 'compute');
        x.meta = meta();
        var foot = el('div', 'fp-foot'); foot.append(x.meta, h.sourcesLink());
        fan.append(x.compute, foot);
        var side = card('side-dist');
        x.sh = cardHead('', '');
        x.spill = el('span', 'pill');
        x.sh.root.append(x.spill);
        side.append(x.sh.root);
        x.dist = TebyanCharts.Dist(side, { compact: true });
        x.kv = el('dl', 'kv');
        x.act = film(btn('btn-go h72-act', '', function () {
          var m = x.action;
          if (!m) return;
          if (m.kind === 'ask') askShift(x.act, m.key);
          else if (m.kind === 'risk') { H().ui().focusShift = m.key; H().nav('risk'); }
        }), 'h72-action');
        x.actStatus = el('p', 'fp-status'); x.actStatus.setAttribute('role', 'status');
        side.append(x.kv, x.act, x.actStatus);
        grid.append(fan, side);
        x.whyp = WhyPanel();
        film(x.whyp.root, 'why-panel');
        box.append(grid, x.whyp.root);
        return x;
      });
      if (!b) return;
      txt(b.fh.title, vm.head.title); txt(b.fh.sub, vm.head.sub); txt(b.hint, vm.head.scrub);
      fanLegend(b.fleg, vm.fan.legend);
      label(b.tbtn, vm.tableToggle);
      b.fan.update(vm.fan, vm.sel);
      // the table alternative: the same numbers with the shifts as columns, as the chart above it
      shiftTable(b.table, vm.table, { days: false, onPick: function (k) { H().select(k); } });
      txt(b.compute, vm.fan.compute + ' · ' + vm.issued);
      setMeta(b.meta, vm.fan.meta);
      txt(b.sh.title, vm.side.dist.title); b.sh.sub.hidden = true;
      b.spill.className = 'pill lv-' + vm.side.level; txt(b.spill, vm.side.kv[0].v);
      b.spill.dir = 'ltr';
      b.dist.update(vm.side.dist);
      clear(b.kv);
      vm.side.kv.forEach(function (r) { b.kv.append(el('dt', null, r.k), el('dd', null, r.v)); });
      b.action = vm.action;
      var a = vm.action;
      b.act.hidden = !a || a.kind === 'status';
      b.actStatus.hidden = !a || a.kind !== 'status';
      if (a && a.kind === 'status') txt(b.actStatus, a.text);
      else if (a && !b.act.classList.contains('is-busy')) { label(b.act, a.label); h.disable(b.act, a.why || null); }
      b.whyp.update(vm.why);
    }
  });
})(this);
