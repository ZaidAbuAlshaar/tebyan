'use strict';
/* التقارير (fix plan §7 of Wed 2/12):
   - ملخص المناوبة (ICU): one printable A4 page for the handover: tonight's numbers (need, roster, gap and risk apart),
     the planning level in plain words, every source that changed the number (state.contrib), the data times
     (state.times: scenario, last engine run, last data), the requests and alerts, and one handover line.
   - سجل الموثوقية (nursing): how Tebyan learns which signals come true (ambulance arrivals, operation cancellations),
     the prior and now, each chart with an axis, its issue time and a table alternative. Forecast-versus-actual
     accuracy needs real data and is not shown; the page says so.
   The curves are drawn from the a and b the server keeps; only their shape is computed here, for pixels.
   Helpers: TebyanAP (pages-admin.js). */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  var S = function (t, a, c) { return root.TebyanCharts.S(t, a, c); };
  function AP() { return root.TebyanAP; }
  function H() { return h.H(); }
  function T(k, v, n) { return H().t(k, v, n); }
  function L(o, base) { return AP().L(o, base); }
  function has(o, k) { return o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k); }
  function known(k) { var d = H().dict(); return d && Object.prototype.hasOwnProperty.call(d, k); }
  function word(prefix, k, fallback) { return known(prefix + k) ? T(prefix + k) : (fallback || String(k)); }

  /* ---------- ملخص المناوبة ---------- */
  function signedPts(c, x) { return typeof x === 'number' ? T('ap.br.pts', { d: c.signed(x) }) : '—'; }
  V.page('briefing', {
    build: function (main) { return AP().frame(main, 'briefing'); },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.c = card('ap-card ap-brief');
        o.c.setAttribute('data-film', 'briefing');
        o.body = el('div');
        o.foot = el('div', 'ap-acts no-print');
        o.print = btn('btn-go', '', function () { root.print(); }, 'printer');
        o.gen = el('p', 'ap-sub');
        o.foot.append(o.print);
        o.c.append(o.body, o.gen, o.foot);
        box.append(o.c);
        return o;
      });
      if (!b) return;
      var ap = AP(), c = ap.C(), st = H().state(), fc = st.forecast, times = st.times || {};
      h.label(b.print, T('br.print'));
      clear(b.body);
      if (!fc || !st.feed || !st.feed.connected) {
        b.body.append(h.stopBlock({ title: T('stop.title'), text: L(st, 'stop_message') || T('feed.cut'), hidden: T('stop.hidden') }));
        txt(b.gen, '');
        return;
      }
      var i = 0;
      fc.shifts.forEach(function (s, k) { if (s.is_tonight) i = k; });
      var sh = fc.shifts[i];
      // the head: hospital, unit, tonight with its date
      var head = el('div', 'ap-brief-h');
      head.append(el('h2', 'ap-brief-t', T('ap.br.title', { hospital: L(st.hospital, 'name') || T('ap.thisHospital'), unit: L(st.unit, 'name') || L(st.unit, 'label') })),
        el('p', 'ap-lead', L(times, 'tonight_label') ? L(times, 'tonight_label') + ' · ' + T('ap.br.hours', { start: sh.start, end: sh.end }) : T('tonight.when', { weekday: c.L(sh, 'weekday'), date: sh.date_dmy, start: sh.start, end: sh.end })));
      b.body.append(head);
      // tonight's numbers: the gap and the risk are two lines
      var planned = typeof sh.roster_planned === 'number' && sh.roster_planned !== sh.roster;
      var roster = el('span', 'ap-inline');
      roster.append(el('span', null, c.nurses(sh.roster)));
      if (planned) roster.append(el('span', 'ap-tag', T('ap.br.planned', { n: sh.roster_planned })));
      var risk = el('span', 'ap-inline');
      risk.append(ap.pctNode(sh.p_short, 'ap-big'));
      if (planned && typeof sh.p_short_planned === 'number') risk.append(el('span', 'ap-sub', T('ap.br.ifConfirmed', { pct: ap.pct(sh.p_short_planned) })));
      var sec1 = el('section', 'ap-bsec');
      sec1.append(el('h3', 'ap-h3', T('ap.br.numbers')), ap.facts([
        [T('ap.br.need', { level: fc.level_label }), c.nurses(sh.nurses_needed)],
        [T('ap.br.roster'), roster],
        [T('ap.br.gap'), sh.gap > 0 ? T('ap.br.gapN', { n: c.nurses(sh.gap) }) : T('ap.br.noGap')],
        [T('ap.br.risk'), risk],
        [T('br.range'), ap.ltr(c.range(sh.p10, sh.p90))]
      ], T('ap.br.numbers')));
      sec1.append(el('p', 'ap-sub', T('ap.br.apart')));
      // the planning level in plain words
      var lv = String(fc.level_label || '').replace(/^P/, '');
      var sec2 = el('section', 'ap-bsec');
      var lvLine = el('p', 'ap-lead');
      lvLine.append(h.ltr(fc.level_label || ''), document.createTextNode(' · ' + word('ap.pl.p', lv, '')));
      sec2.append(el('h3', 'ap-h3', T('ap.br.level')), lvLine);
      // every source that changed tonight's number
      var sec3 = el('section', 'ap-bsec');
      sec3.append(el('h3', 'ap-h3', T('ap.br.sources')));
      var cb = st.contrib, j = cb && cb.shift_keys ? cb.shift_keys.indexOf(sh.shift_key) : -1;
      if (j < 0 && cb) j = i;
      var rows = [];
      if (cb && cb.base && cb.base[j]) rows.push([T('ap.br.base'), T('ap.br.kind.base'), ap.pctNode(cb.base[j].p_short)]);
      (cb && cb.items || []).forEach(function (x) {
        var d = x.d && x.d[j] ? x.d[j].p_short : null;
        rows.push([L(x, 'label'), word('ap.br.kind.', x.kind), ap.ltr(signedPts(c, d))]);
      });
      if (cb && cb.interaction && cb.interaction[j] && cb.interaction[j].p_short) rows.push([T('ap.br.inter'), T('ap.br.kind.inter'), ap.ltr(signedPts(c, cb.interaction[j].p_short))]);
      rows.push([T('ap.br.nowRow'), T('ap.br.kind.now'), ap.pctNode(sh.p_short)]);
      sec3.append(ap.table([T('ap.br.src'), T('ap.br.kind'), T('ap.br.effect')], rows, { rowHead: true, caption: T('ap.br.sources') }));
      if (!(cb && cb.items && cb.items.length)) sec3.append(el('p', 'ap-sub', T('ap.br.noSources')));
      // the data times (fix plan §1.6: scenario time, last engine run, last data received)
      var sec4 = el('section', 'ap-bsec');
      sec4.append(el('h3', 'ap-h3', T('ap.br.times')), ap.facts([
        [T('ap.br.scenario'), L(times, 'scenario_label') || L(st, 'clock_label')],
        [T('ap.br.engineAt'), ap.ltr(ap.when(times.engine_run_at || fc.computed_at))],
        [T('ap.br.dataAt'), times.data_at ? ap.ltr(ap.when(times.data_at)) : T('ap.br.noData')]
      ], T('ap.br.times')));
      // requests and alerts for tonight
      var sec5 = el('section', 'ap-bsec');
      sec5.append(el('h3', 'ap-h3', T('ap.br.open')));
      var qs = (st.requests || []).filter(function (q) { return q.shift_key === sh.shift_key; });
      var al = (st.alerts || []).filter(function (a) { return a.shift_key === sh.shift_key && a.status !== 'closed'; });
      // r2: what it is leads the row; the internal number (R003, N038) is the last, quiet column
      var r2 = qs.map(function (q) { return [T('ap.br.req', { n: q.extra || 1 }), word('ap.br.st.', q.status), ap.ltr(q.id, 'mono ap-id')]; })
        .concat(al.map(function (a) {
          var p = typeof a.p_now === 'number' ? a.p_now : a.p_short;
          return [T('ap.br.alert', { pct: ap.pct(p) }), word('ap.br.al.', a.status || 'new'), ap.ltr(a.id, 'mono ap-id')];
        }));
      sec5.append(ap.table([T('ap.br.item'), T('ap.br.status'), T('ap.br.id')], r2, { caption: T('ap.br.open'), empty: T('ap.br.noOpen') }));
      // one handover line
      var hand = el('p', 'ap-hand');
      var last = qs[qs.length - 1];
      hand.append(el('strong', null, T('ap.br.handover') + ' '), document.createTextNode(L(sh, 'action_line') +
        (last ? ' ' + T('ap.br.handReq', { id: c.ltr(last.id), status: word('ap.br.st.', last.status) }) : '') +
        ' ' + T('ap.br.handRisk', { pct: ap.pct(sh.p_short) })));
      var grid = el('div', 'ap-2 ap-2-tight');
      grid.append(sec1, sec2);
      b.body.append(hand, grid, sec3, el('div', 'ap-2 ap-2-tight'));
      b.body.lastChild.append(sec4, sec5);
      txt(b.gen, T('ap.br.generated', { t: ap.iso(ap.when(times.engine_run_at || fc.computed_at)) }));
    }
  });

  /* ---------- سجل الموثوقية ---------- */
  // The shape of Beta(a, b) on [0, 1], scaled to its own top: only pixels, from the server's a and b.
  function betaPath(a, b, W, Hh) {
    var pts = [], m = 0, ys = [];
    for (var i = 1; i < 100; i++) {
      var x = i / 100, y = Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x));
      ys.push([x, y]); if (y > m) m = y;
    }
    ys.forEach(function (p) { pts.push((p[0] * W).toFixed(1) + ' ' + (Hh - 4 - p[1] / m * (Hh - 12)).toFixed(1)); });
    return 'M' + pts.join(' L');
  }
  function curve(title, led, prior, facts, axis, asOf) {
    var ap = AP();
    var c = card('ap-card ap-ledger');
    c.append(el('h2', 'card-t', title));
    var leg = el('div', 'legend');
    leg.append(h.legendItem('lg-prev', T('lg.before')), h.legendItem('lg-p80', T('lg.after')));
    var W = 600, Hh = 150;
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, preserveAspectRatio: 'none', role: 'img', 'aria-label': title }, 'beta');
    svg.style.direction = 'ltr';
    svg.append(S('path', { d: betaPath(prior.a, prior.b, W, Hh) }, 'b-prior'), S('path', { d: betaPath(led.a, led.b, W, Hh) }, 'b-now'));
    if (typeof led.mean === 'number') { var mx = led.mean * W; svg.append(S('path', { d: 'M' + mx.toFixed(1) + ' 6 V' + (Hh - 2) }, 'b-mean')); }
    var ax = el('div', 'beta-ax ap-ax');
    ['0%', '25%', '50%', '75%', T('ap.lg.all')].forEach(function (t) { ax.append(el('span', null, t)); });
    var axT = el('p', 'ap-axt', axis);
    var meta = el('p', 'ap-sub', asOf);
    // the table alternative: the same two curves as numbers from the server
    var tbl = ap.table([T('ap.lg.curve'), T('ap.lg.shape'), T('ap.lg.mean')], [
      [T('lg.before'), ap.ltr('Beta(' + prior.a + ', ' + prior.b + ')'), '—'],
      [T('lg.after'), ap.ltr('Beta(' + led.a + ', ' + led.b + ')'), ap.ltr(led.mean_pct + '%')]
    ], { rowHead: true, caption: title, wrap: 'ap-tw-sm' });
    c.append(leg, svg, ax, axT, el('p', 't2', facts), tbl, meta);
    return c;
  }
  V.page('ledger', {
    build: function (main) { return AP().frame(main, 'ledger'); },
    render: function (refs, vm) {
      var b = AP().gate(refs, vm, function (box) {
        var o = {};
        o.top = AP().note('', 'ap-note-strong');
        o.two = el('div', 'ap-2');
        o.how = el('p', 'ap-sub');
        box.append(o.top, o.two, o.how);
        return o;
      });
      if (!b) return;
      var ap = AP(), st = H().state(), times = st.times || {};
      txt(b.top.lastChild, T('ap.lg.accuracy'));
      clear(b.two);
      if (!st.ledger || !st.ledger_priors) { b.two.append(el('p', 'empty', T('state.notYet'))); return; }
      // the engine run is stamped with the real clock, not the scenario clock in the top bar: say so (QA 3/12)
      var asOf = T('ap.lg.asOf', { t: ap.iso(ap.when(times.engine_run_at)) || '—' }) + ' · ' + T('v9.t.device');
      var a = st.ledger;
      b.two.append(curve(T('lg.amb'), a, st.ledger_priors.amb, T('lg.ambFacts', { pct: '⁦' + a.mean_pct + '%⁩', calls: a.calls, rep: a.reported, arr: a.arrived }), T('ap.lg.axAmb'), asOf));
      var o = st.or_ledger;
      if (o && st.ledger_priors.or) b.two.append(curve(T('lg.or'), o, st.ledger_priors.or, T('lg.orFacts', { pct: '⁦' + o.mean_pct + '%⁩', lists: o.lists, booked: o.booked, cancelled: o.cancelled }), T('ap.lg.axOr'), asOf));
      txt(b.how, T('lg.how'));
    }
  });
})(this);
