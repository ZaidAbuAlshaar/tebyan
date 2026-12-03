'use strict';
/* ماذا لو (night build §5.4, fix plan of Wed 2/12 §8): test a decision before taking it. Nothing is saved: POST /whatif
   is pure on the server (logged as a trial, never applied). Each single choice is a radio group with a name, and each
   − and + choice says what it does («زِد الإشغال مريضًا واحدًا»): one of the 4 call presets, a nurse absent or extra
   on one shift, the census ±2. The output is a table: each shift's risk now and in the trial, side by side, the change,
   and the need against the roster, with the forecast's issue time.
   v8 (the calm redesign, 3/12): the page opens on a photo hero whose dark side asks the trial's question and gives its
   one-line answer for the chosen shift; under it the choices as segmented controls (still radio groups with arrow
   keys), the nursing balance of the chosen shift (on shift against needed, a beam that tips toward the heavier side),
   then the now-against-trial table. Every number is the server's (/state or /whatif); the page only picks and words. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear;
  var V8 = root.TebyanV8;
  function H() { return h.H(); }
  function NB() { return root.TebyanNB; }
  function C() { return root.TebyanAdapter.ctx(H().dict()); }
  // The colour of a shift's risk (QA 3/12, one rule with «توقع الليلة»): red once the risk reaches the warning line
  // (the adapter's riskLevel, as tonight colours it) or once the need is above the roster; otherwise teal.
  function tone(p, gap) {
    if (typeof p !== 'number') return '';
    var crit = root.TebyanAdapter.riskLevel(p, (H().state() || {}).settings) === 'critical';
    return crit || (typeof gap === 'number' && gap >= 1) ? 'bad' : 'ok';
  }
  // the balance of a shift from the server's gap (needed − roster), as the shared balances colour it (adapter
  // balLevel): one or more short red, exactly enough amber (at the limit), a spare nurse teal
  function balTone(gap) { return typeof gap !== 'number' ? '' : gap >= 1 ? 'bad' : gap === 0 ? 'warn' : 'ok'; }
  function signed(x) { var s = String(Math.abs(x)); return (x > 0 ? '+' : x < 0 ? '−' : '±') + s; }
  function byKey(list, key) { return (list || []).filter(function (s) { return s.shift_key === key; })[0] || null; }

  function canRun() {
    var s = H().session() || {};
    if (s.pages && s.pages.whatif) return s.pages.whatif === 'A';
    return s.role === 'icu' || s.role === 'nursing';
  }

  // «الليلة» or «في مناوبة الجمعة 07:00»: the chosen shift inside a sentence
  function inShift(s, c) {
    return s.is_tonight ? c.T('v8.whatif.in.tonight') : c.T('v8.whatif.in.shift', { weekday: c.L(s, 'weekday'), time: c.ltr(s.start) });
  }
  // The trial as one question: «لو غاب ممرض الليلة، وزاد الإشغال مريضان…» (null when nothing is chosen)
  // r2: the call is named by what happened («لو وصل نداء حريق»), from the same call library the choices use
  function callCause(q, calls, c) {
    var k = (calls || []).filter(function (x) { return x.n === q.add_call; })[0];
    if (!k) return null;
    var w = c.T('cause.' + k.cause);
    return c.lang === 'en' ? w.toLowerCase() : w;
  }
  function question(q, s, c, calls) {
    var parts = [];
    if (q.add_call) {
      var cause = callCause(q, calls, c);
      parts.push(cause ? c.T('v8.whatif.part.callNamed', { cause: cause }) : c.T('v8.whatif.part.call', { n: q.add_call }));
    }
    if (q.delta && s) parts.push(c.T(q.delta < 0 ? 'v8.whatif.part.minus' : 'v8.whatif.part.plus', { 'in': inShift(s, c) }));
    if (q.census_delta) {
      var n = Math.abs(q.census_delta);
      parts.push(c.T(q.census_delta > 0 ? 'v8.whatif.part.census.p' : 'v8.whatif.part.census.m', { n: c.T('n.patients', { n: n }, n) }));
    }
    return parts.length ? c.T('v8.whatif.q', { what: parts.join(c.T('v8.whatif.join')) }) : null;
  }
  // Redraw the visible label of each choice of a shared radio group (same buttons, same order, same semantics).
  function relabel(group, list, draw) {
    Array.prototype.forEach.call(group.querySelectorAll('.nb-radio'), function (btn, i) {
      var rl = btn.querySelector('.nb-rl');
      if (!rl || i >= list.length) return;
      clear(rl);
      draw(rl, list[i]);
    });
  }
  // A worded line whose values are LTR runs; the strong value carries its data colour.
  function rich(parent, segs, cls) {
    segs.forEach(function (sg) {
      if (sg[1] === 0) parent.append(root.document.createTextNode(sg[0]));
      else if (sg[1] === 2 || sg[1] === 3) parent.append(h.ltr(sg[0], 'wi8-strong' + (cls ? ' ' + cls : '')));
      else parent.append(h.ltr(sg[0], 'wi8-was'));
    });
  }

  V.page('whatif', {
    build: function (main) {
      // the page opens at its top (QA 3/12: from the front door it kept the door's scroll and hid the question)
      if (root.scrollTo) root.scrollTo(0, 0);
      var hero = V8.hero(main, {
        photo: 'whatif', kicker: H().t('page.whatif.name'), sub: H().t('page.whatif.purpose'),
        chips: [H().t('wi.label')], caption: H().t('v8.whatif.caption')
      });
      hero.root.classList.add('wi8-hero');
      clear(hero.title);
      var hq = el('span', 'wi8-q'), ha = el('span', 'wi8-a');
      ha.setAttribute('aria-live', 'polite');
      hero.title.append(hq, ha);
      var b = el('div'); b.style.display = 'contents'; main.append(b);
      return { box: b, hero: { q: hq, a: ha }, q: { add_call: null, shift: null, delta: 0, census_delta: 0 }, result: null, key: null, all: false };
    },
    render: function (refs, vm) {
      var b = h.guard(refs, vm, function (bx) {
        var x = {};
        var row = el('div', 'wi8-row');
        x.ctl = el('section', 'wi8-ctl');
        x.bal = balance();
        row.append(x.ctl, x.bal.root);
        x.out = el('section', 'wi8-out');
        bx.append(row, x.out);
        V8.stagger(bx);
        return x;
      });
      if (!b) { heroWords(refs, C(), null); return; }
      var st = H().state(), fc = st.forecast, q = refs.q, c = C(), U = NB().ui;
      var run = canRun();
      if (q.shift === null) { var tn = fc.shifts.filter(function (s) { return s.is_tonight; })[0] || fc.shifts[0]; q.shift = tn ? tn.shift_key : null; }
      var redo = function () { go(refs); };
      U.keepFocus(b.ctl, function () {
        clear(b.ctl);
        var head = el('div', 'wi8-head');
        head.append(el('h2', 'v8-sec-t', c.T('v8.whatif.ctl.t')), el('p', 'v8-sec-s', c.T('v8.whatif.ctl.s')));
        b.ctl.append(head);
        if (!run) b.ctl.append(el('p', 'tm wi8-view', c.T('wi.view')));
        var why = run ? null : c.T('wi.view');
        // v9: the nurse and the census share one row (two short choices), then the shifts, then the calls
        var pair = el('div', 'wi8-pair');
        var group = function (title, items, cur, on, cls, into) {
          var g = el('div', 'wi8-g');
          g.append(el('h3', 'wi-h wi8-gh', title));
          var rg = U.radioGroup(title, items.map(function (it) { return Object.assign({ why: why }, it); }), cur, on, 'wi-radios wi8-seg' + (cls ? ' ' + cls : ''));
          g.append(rg);
          (into || b.ctl).append(g);
          return rg;
        };
        b.ctl.append(pair);
        var nurseGroup = group(c.T('wi.nurse'), [
          { value: -1, text: c.T('wi.minus'), aria: c.T('nb.wi.minus') },
          { value: 0, text: c.T('wi.zero') },
          { value: 1, text: c.T('wi.plus'), aria: c.T('nb.wi.plus') }], q.delta, function (v) { q.delta = v; redo(); }, 'wi8-nurse', pair);
        // «غائب −1»: the word, then the signed one as its own LTR run (so the minus never flips in Arabic)
        relabel(nurseGroup, [-1, 0, 1], function (rl, d) {
          if (!d) { rl.append(root.document.createTextNode(c.T('wi.zero'))); return; }
          rl.append(root.document.createTextNode(c.T(d < 0 ? 'v8.whatif.nurse.m' : 'v8.whatif.nurse.p') + ' '), V8.signed(d));
        });
        var shiftGroup = group(c.T('nb.wi.shift'), fc.shifts.map(function (s) { return { value: s.shift_key, text: NB().shiftText(s, c) }; }), q.shift, function (v) { q.shift = v; redo(); }, 'wi8-shifts');
        // each shift as two lines (its day, then its hours); the button keeps the same name and radio semantics
        relabel(shiftGroup, fc.shifts, function (rl, s) {
          var parts = NB().shiftParts(s, c);
          rl.append(el('span', 'wi8-day', parts.day), h.ltr(parts.time, 'wi8-time'));
        });
        // r2: «عدد المرضى الآن · 14», and each choice says it in words («مريض أقل», «مريضان أكثر») instead of a bare
        // −2…+2; the radio semantics, the names and the values sent are unchanged
        var censusGroup = group(c.T('wi.census') + ' · ' + st.census.now, [-2, -1, 0, 1, 2].map(function (d) {
          return { value: d, ltr: d === 0 ? '0' : signed(d), aria: c.T('nb.wi.census.' + (d < 0 ? 'm' : d > 0 ? 'p' : 'z'), { n: c.T('n.patients', { n: Math.abs(d) }, Math.abs(d)) }) };
        }), q.census_delta, function (v) { q.census_delta = v; redo(); }, 'wi8-census', pair);
        relabel(censusGroup, [-2, -1, 0, 1, 2], function (rl, d) {
          if (!d) { rl.append(root.document.createTextNode(c.T('wi.zero'))); return; }
          rl.append(root.document.createTextNode(c.T('v8.whatif.census.' + (d < 0 ? 'm' : 'p') + Math.abs(d))));
        });
        // The four calls: /state carries them only for Civil Defence, so the nursing and ICU roles take their numbers
        // and causes from the call library every page already loads (TebyanApp.calls()); the server adds the call's
        // counts itself (POST /whatif add_call: 1..4), so only the labels come from here.
        var calls = st.calls && st.calls.length ? st.calls : ((H().calls && H().calls()) || {}).calls || [];
        refs.calls = calls;
        group(c.T('wi.call'), [{ value: null, text: c.T('wi.noCall') }].concat(calls.map(function (k) {
          // the visible «1 · حريق» under «أضف نداءً»; the radio keeps the full name «نداء 1 · حريق»
          return { value: k.n, text: c.T('v8.whatif.call.short', { n: k.n, cause: c.T('cause.' + k.cause) }), aria: c.T('ems.call', { n: k.n, cause: c.T('cause.' + k.cause) }) };
        })), q.add_call, function (v) { q.add_call = v; redo(); }, 'wi8-calls');
      });

      var key = fc.computed_at + JSON.stringify(q);
      var chosen = !!(q.add_call || q.delta || q.census_delta);
      var r = refs.result;
      var fresh = !!(r && refs.key === key);
      if (!fresh && run && chosen) go(refs);
      var pending = refs.pending === key;
      var sh = byKey(fc.shifts, q.shift);
      var cur = fresh ? byKey(r.current, q.shift) : sh, trial = fresh ? byKey(r.scenario, q.shift) : null;

      heroWords(refs, c, { run: run, chosen: chosen, pending: pending, sh: sh, cur: cur, trial: trial });
      drawBalance(b.bal, c, sh, cur, trial);
      U.keepFocus(b.out, function () { drawTable(b.out, st, fc, q, c, U, fresh ? r : null, chosen, pending, refs); });
    }
  });

  // The hero's two lines: the trial as a question, then its answer for the chosen shift (or what to do first).
  function heroWords(refs, c, m) {
    var hq = refs.hero.q, ha = refs.hero.a;
    clear(ha);
    ha.className = 'wi8-a';
    if (!m || !m.chosen || !m.sh) {
      txt(hq, c.T('v8.whatif.q.none'));
      ha.classList.add('is-hint');
      txt(ha, c.T(m && !m.run ? 'v8.whatif.a.view' : 'v8.whatif.a.none'));
      return;
    }
    txt(hq, question(refs.q, m.sh, c, refs.calls));
    if (!m.trial || !m.cur) { ha.classList.add('is-hint'); txt(ha, c.T(m.pending ? 'v8.whatif.a.wait' : 'v8.whatif.a.none')); return; }
    var pr = c.pair(m.trial.p_short, m.cur.p_short);
    var t = tone(m.trial.p_short, m.trial.gap);
    if (m.trial.d_p_short === 0) rich(ha, c.R('v8.whatif.a.same', { 'in': inShift(m.sh, c), now: pr.now }), t);
    else rich(ha, c.R('v8.whatif.a.up', { 'in': inShift(m.sh, c), trial: pr.now, now: pr.before }), t);
  }

  // The nursing balance of the chosen shift, built once so the beam can tip between states.
  function balance() {
    var x = { root: el('section', 'wi8-bal') };
    var head = el('div', 'wi8-head');
    x.title = el('h2', 'v8-sec-t');
    x.shift = el('p', 'v8-sec-s');
    x.state = el('span', 'v8-tag wi8-state');
    var ht = el('div'); ht.append(x.title, x.shift);
    head.append(ht, x.state);
    x.scale = el('div', 'wi8-scale');
    var arm = el('div', 'wi8-arm');
    var pan = function (cls) {
      var p = el('div', 'wi8-pan ' + cls);
      var k = el('span', 'wi8-pk'), n = el('span', 'wi8-pn'), plate = el('span', 'wi8-plate');
      p.append(k, n, plate);
      return { root: p, k: k, n: n };
    };
    x.on = pan('is-on'); x.need = pan('is-need');
    var beam = el('span', 'wi8-beam');
    arm.append(x.on.root, beam, x.need.root);
    var post = el('span', 'wi8-post');
    x.scale.append(arm, post);
    x.scale.setAttribute('aria-hidden', 'true');
    x.read = el('p', 'wi8-read');
    x.res = el('p', 'wi8-res');
    x.before = el('p', 'v8-sec-s wi8-before');
    var body = el('div', 'wi8-balbody');
    body.append(x.scale, x.res, x.read, x.before);
    x.root.append(head, body);
    return x;
  }
  function drawBalance(x, c, sh, cur, trial) {
    var s = trial || cur;
    txt(x.title, c.T('v8.whatif.bal.t'));
    clear(x.shift);
    if (sh) { var sp = NB().shiftParts(sh, c); x.shift.append(root.document.createTextNode(sp.day + ' · '), h.ltr(sp.time, 'wi8-nowrap')); }
    txt(x.state, c.T(trial ? 'v8.whatif.bal.state.trial' : 'v8.whatif.bal.state.now'));
    x.state.classList.toggle('is-trial', !!trial);
    txt(x.on.k, c.T('v8.whatif.bal.on'));
    txt(x.need.k, c.T('v8.whatif.bal.need'));
    if (!s) return;
    V8.count(x.on.n, s.roster);
    V8.count(x.need.n, s.nurses_needed);
    var bt = balTone(s.gap);
    // r2: the beam tips further the bigger the gap (1 short a little, 2 more, 3 or more the most), from the server's gap
    var mag = Math.min(Math.abs(s.gap), 3);
    x.scale.className = 'wi8-scale tilt-' + (bt === 'bad' ? 'need' : bt === 'ok' ? 'on' : 'even') + (mag ? ' mag-' + mag : '');
    clear(x.res);
    var tag = el('span', 'v8-tag wi8-tag ' + bt);
    var n = Math.abs(s.gap);
    tag.append(el('span', null, s.gap > 0 ? c.T('v8.whatif.bal.short', { n: c.nurses(n) }) : s.gap < 0 ? c.T('v8.whatif.bal.spare', { n: c.nurses(n) }) : c.T('v8.whatif.bal.even')));
    x.res.append(tag);
    // the same numbers as words for a screen reader (the beam itself is hidden from it)
    txt(x.read, c.T('v8.whatif.bal.on') + ' ' + s.roster + ' · ' + c.T('v8.whatif.bal.need') + ' ' + s.nurses_needed);
    if (trial && cur) txt(x.before, c.T('v8.whatif.bal.before', { r: cur.roster, n: cur.nurses_needed }));
    else txt(x.before, '');
  }

  // Now against the trial (QA 3/12): by default only the chosen shift's row (the hero already says the answer), and
  // «كل المناوبات» opens every shift. The change is a word («أعلى» / «أقل»), not a re-rounded number, so it never reads
  // against the two percentages beside it; on shift and needed are two named columns, not «9 / 7».
  function drawTable(out, st, fc, q, c, U, r, chosen, pending, refs) {
    clear(out);
    var head = el('div', 'wi8-head');
    var ht = el('div');
    ht.append(el('h2', 'v8-sec-t', c.T('wi.out')));
    if (!r) ht.append(el('p', 'v8-sec-s', c.T(pending ? 'v8.whatif.a.wait' : 'wi.pick')));
    head.append(ht);
    var all = !!refs.all;
    var tog = h.btn('wi8-all', all ? c.T('v8.whatif.all.hide') : c.T('v8.whatif.all.show', { n: fc.shifts.length }), function () {
      refs.all = !refs.all;
      H().render();
    });
    tog.setAttribute('data-k', 'wi-all');
    tog.setAttribute('aria-expanded', String(all));
    head.append(tog);
    out.append(head);
    var tw = U.table('wi-tbl wi8-tbl', [{ text: c.T('nb.wi.h.shift') }, { text: c.T('wi.now'), cls: 'num' }, { text: c.T('wi.trial'), cls: 'num' },
      { text: c.T('v8.whatif.h.change'), cls: 'num' }, { text: c.T('v8.whatif.h.on'), cls: 'num' }, { text: c.T('v8.whatif.h.need'), cls: 'num' }]);
    if (pending) tw.table.setAttribute('aria-busy', 'true');
    // a count that changed in the trial: «7 بدل 8» (both the server's)
    var was = function (cell, now, before, cls) {
      var sp = el('span', 'wi8-n' + (cls ? ' ' + cls : ''));
      if (before === undefined || before === now) sp.append(h.ltr(String(now)));
      else rich(sp, c.R('v8.whatif.was', { v: String(now), w: String(before) }));
      cell.append(sp);
    };
    fc.shifts.forEach(function (sh) {
      if (!all && sh.shift_key !== q.shift) return;
      var cur = r ? byKey(r.current, sh.shift_key) : sh, s = r ? byKey(r.scenario, sh.shift_key) : null;
      if (!cur) return;
      var tr = el('tr', (sh.is_tonight ? 'is-tonight' : '') + (all && sh.shift_key === q.shift ? ' is-focus' : ''));
      var parts = NB().shiftParts(sh, c);
      var w = U.td(tw, 0); w.append(el('span', 'wi8-day' + (sh.is_tonight ? ' strong' : ''), parts.day), U.timeLine(parts.time));
      var a = U.td(tw, 1, 'num'); a.append(h.ltr(c.pct(cur.p_short), 'v8-tag wi8-p ' + tone(cur.p_short, cur.gap)));
      var z = U.td(tw, 2, 'num'), d = U.td(tw, 3, 'num'), on = U.td(tw, 4, 'num'), n = U.td(tw, 5, 'num');
      if (s) {
        z.append(h.ltr(c.pct(s.p_short), 'v8-tag wi8-p ' + tone(s.p_short, s.gap)));
        if (!s.d_p_short) d.append(h.ltr('—', 'wi8-flat'));
        else d.append(el('span', 'wi8-d ' + (s.d_p_short > 0 ? 'up' : 'down'), c.T(s.d_p_short > 0 ? 'v8.whatif.d.up' : 'v8.whatif.d.down')));
        was(on, s.roster, cur.roster);
        was(n, s.nurses_needed, cur.nurses_needed, balTone(s.gap));
      } else {
        z.append(h.ltr('—', 'wi8-flat'));
        d.append(h.ltr('—', 'wi8-flat'));
        was(on, cur.roster);
        was(n, cur.nurses_needed, undefined, balTone(cur.gap));
      }
      tr.append(w, a, z, d, on, n);
      tw.body.append(tr);
    });
    out.append(tw.root, U.footnote(st));
  }

  function go(refs) {
    var q = refs.q, st = H().state();
    var body = {};
    if (q.add_call) body.add_call = q.add_call;
    if (q.delta) body.nurse = { shift_key: q.shift, delta: q.delta };
    if (q.census_delta) body.census_delta = q.census_delta;
    var key = st.forecast.computed_at + JSON.stringify(q);
    if (!Object.keys(body).length) { refs.result = null; refs.key = null; H().render(); return; }
    if (refs.pending === key) return;
    refs.pending = key;
    H().render();
    H().post('/whatif', body).then(function (r) {
      refs.pending = null;
      if (r.status === 200 && r.json) { refs.result = r.json; refs.key = key; }
      else H().toast(H().reasonOf(r));
      H().render();
    });
  }
})(this);
