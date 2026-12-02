'use strict';
/* ماذا لو (night build §5.4, fix plan of Wed 2/12 §8): test a decision before taking it. Nothing is saved: POST /whatif
   is pure on the server (logged as a trial, never applied). Each single choice is a radio group with a name, and each
   − and + choice says what it does («زِد الإشغال مريضًا واحدًا»): one of the 4 call presets, a nurse absent or extra
   on one shift, the census ±2. The output is a table: each shift's risk now and in the trial, side by side, the change,
   and the need against the roster, with the forecast's issue time. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, card = h.card;
  function H() { return h.H(); }
  function NB() { return root.TebyanNB; }
  function C() { return root.TebyanAdapter.ctx(H().dict()); }
  // the data colour of a shift (art direction swap §2), the same mapping as every other page
  function level(p, gap) { return root.TebyanAdapter.level(p, gap, (H().state() || {}).settings); }
  function signed(x) { var s = String(Math.abs(x)); return (x > 0 ? '+' : x < 0 ? '−' : '±') + s; }

  function canRun() {
    var s = H().session() || {};
    if (s.pages && s.pages.whatif) return s.pages.whatif === 'A';
    return s.role === 'icu' || s.role === 'nursing';
  }

  V.page('whatif', {
    build: function (main) {
      h.pageHead(main, 'whatif');
      var b = el('div'); b.style.display = 'contents'; main.append(b);
      return { box: b, q: { add_call: null, shift: null, delta: 0, census_delta: 0 }, result: null, key: null };
    },
    render: function (refs, vm) {
      var b = h.guard(refs, vm, function (bx) {
        var x = {};
        x.label = el('p', 'pill pill-calm wi-label');
        var row = el('div', 'grid12 nb-row');
        x.ctl = card('c5 wi-ctl');
        x.out = card('c7 wi-out');
        row.append(x.ctl, x.out);
        bx.append(x.label, row);
        return x;
      });
      if (!b) return;
      var st = H().state(), fc = st.forecast, q = refs.q, c = C(), U = NB().ui;
      var run = canRun();
      txt(b.label, c.T('wi.label'));
      if (q.shift === null) q.shift = fc.shifts.filter(function (s) { return s.is_tonight; })[0].shift_key;
      var redo = function () { go(refs); };
      U.keepFocus(b.ctl, function () {
        clear(b.ctl);
        if (!run) b.ctl.append(el('p', 'tm', c.T('wi.view')));
        var why = run ? null : c.T('wi.view');
        var group = function (title, items, cur, on) {
          b.ctl.append(el('h3', 'wi-h', title));
          b.ctl.append(U.radioGroup(title, items.map(function (it) { return Object.assign({ why: why }, it); }), cur, on, 'wi-radios'));
        };
        var calls = st.calls || [];
        group(c.T('wi.call'), [{ value: null, text: c.T('wi.noCall') }].concat(calls.map(function (k) {
          return { value: k.n, text: c.T('ems.call', { n: k.n, cause: c.T('cause.' + k.cause) }) };
        })), q.add_call, function (v) { q.add_call = v; redo(); });
        group(c.T('nb.wi.shift'), fc.shifts.map(function (s) { return { value: s.shift_key, text: NB().shiftText(s, c) }; }), q.shift, function (v) { q.shift = v; redo(); });
        group(c.T('wi.nurse'), [
          { value: -1, text: c.T('wi.minus'), aria: c.T('nb.wi.minus') },
          { value: 0, text: c.T('wi.zero') },
          { value: 1, text: c.T('wi.plus'), aria: c.T('nb.wi.plus') }], q.delta, function (v) { q.delta = v; redo(); });
        group(c.T('wi.census') + ' · ' + st.census.now, [-2, -1, 0, 1, 2].map(function (d) {
          return { value: d, ltr: d === 0 ? '0' : signed(d), aria: c.T('nb.wi.census.' + (d < 0 ? 'm' : d > 0 ? 'p' : 'z'), { n: c.T('n.patients', { n: Math.abs(d) }, Math.abs(d)) }) };
        }), q.census_delta, function (v) { q.census_delta = v; redo(); });
      });
      clear(b.out);
      b.out.append(el('h2', 'card-t', c.T('wi.out')));
      var r = refs.result;
      if (!r || refs.key !== fc.computed_at + JSON.stringify(q)) {
        if (run && (q.add_call || q.delta || q.census_delta)) go(refs);
        b.out.append(el('p', 'tm', c.T('wi.pick')));
        b.out.append(U.footnote(st));
        return;
      }
      var tw = U.table('wi-tbl', [{ text: c.T('nb.wi.h.shift') }, { text: c.T('wi.now'), cls: 'num' }, { text: c.T('wi.trial'), cls: 'num' }, { text: c.T('wi.change'), cls: 'num' }, { text: c.T('wi.need'), cls: 'num' }]);
      r.scenario.forEach(function (s, i) {
        var cur = r.current[i], sh = fc.shifts[i];
        var tr = el('tr', sh.is_tonight ? 'is-tonight' : null);
        var w = U.td(tw, 0); w.append(el('span', sh.is_tonight ? 'strong' : null, NB().shiftText(sh, c)));
        var a = U.td(tw, 1, 'num'); var pa = el('span', 'pill lv-' + level(cur.p_short, cur.gap)); pa.append(h.ltr(c.pct(cur.p_short))); a.append(pa);
        var z = U.td(tw, 2, 'num'); var pz = el('span', 'pill lv-' + level(s.p_short, s.gap)); pz.append(h.ltr(c.pct(s.p_short))); z.append(pz);
        var d = U.td(tw, 3, 'num'); d.append(h.ltr(c.T('wi.points', { d: signed(s.d_p_short) }), 'v strong'));
        var n = U.td(tw, 4, 'num'); n.append(h.ltr(cur.nurses_needed + ' → ' + s.nurses_needed + ' / ' + s.roster, 'v'));
        tr.append(w, a, z, d, n);
        tw.body.append(tr);
      });
      b.out.append(tw.root, U.footnote(st));
    }
  });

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
