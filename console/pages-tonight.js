'use strict';
/* الليلة and الـ 72 ساعة (stream C; fix contract §7: the owner's screens 1 and 2).
   Tonight has two views, switched by two tabs at the top and kept in the UI state (ui.tnView), no page id of its own:
   «لوحة الليلة» (screen 1) — the question and its answer, the KPI row, the 2,000 futures, the 72 hours, the alerts,
   «ليش تغيّر الرقم؟» with the one primary button, the demand sources, the shift heatmap; «توزيع الأسرّة» (screen 2) —
   the floor plan with its decision panel and key, or the same beds as a table.
   Every number is the adapter's, copied from the server; this file only lays it out. Numbers never fade in: a value
   changes at once and only the change highlight (an info outline for 1.5 s) animates. Elements are built once and
   updated in place, so a new state from another role (SSE) changes the page without a skeleton and keyboard focus
   survives. data-film hooks: fix contract §5 and §7 item 10. */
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
  function head2(cls, ic, title) {
    var hd = el('div', 'tn-ch ' + (cls || ''));
    var t = el('h2', null, title || '');
    if (ic) hd.append(icon(ic, 'tn-ch-ic'));
    hd.append(t);
    return { root: hd, title: t };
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

  /* ---------- «لوحة الليلة» (screen 1), v8 (3/12): one answer first, then the numbers behind it ----------
     Top to bottom: the photo hero (the question small, the answer large in its level colour, the shift line, the risk
     and the nurses as two chips; the two tabs at its top corner), the four key numbers on one calm row, the coming
     shifts as a sky ribbon (the heatmap: one tinted column per shift, tonight dark), the decision («ليش تغيّر الرقم؟»,
     its effect, the one primary button and the alerts of the next 24 hours) beside the 2,000 futures, then the 72
     hours beside the demand sources. Every number is the adapter's. The hero has no number of its own, so nothing counts up. */
  function chip(cls) {
    var c = el('span', 'v8-chip tn8-chip' + (cls ? ' ' + cls : ''));
    var dot = el('i', 'tn8-dot'); dot.setAttribute('aria-hidden', 'true');
    var k = el('span', 'tn8-chip-k'), v = el('b', 'tn8-chip-v num'); v.dir = 'ltr';
    c.append(dot, k, v);
    return { root: c, k: k, v: v };
  }
  function buildDash(x) {
    var dash = el('div', 'tnd tn8');
    // the hero: the page's one answer on the photo's dark side
    x.hero = V8.hero(null, { photo: 'tonight', caption: H().t('v8.tonight.caption') });
    x.hero.root.classList.add('tn8-hero');
    x.title = x.hero.kicker; x.title.classList.add('tn-title');
    x.answer = film(x.hero.title, 'tn-answer'); x.answer.classList.add('tn-answer');
    x.answerT = el('span'); x.answer.append(x.answerT);
    x.sub = film(x.hero.sub, 'tn-context'); x.sub.classList.add('tn-sub');
    x.fresh = el('span', 'tn-fresh');
    x.cRisk = chip('tn8-chip-risk'); x.cNurse = chip('tn8-chip-nurse');
    x.hero.chips.append(x.cRisk.root, x.cNurse.root);
    x.tabSlot = el('div', 'tn-tabslot tn8-tabslot');
    x.hero.root.append(x.tabSlot);

    // the four key numbers on one row, hairlines between them
    x.kpis = film(el('div', 'tn-kpis tn8-kpis'), 'tn-kpis');
    x.kpi = {};
    ['occ', 'free', 'nurses', 'risk'].forEach(function (id) {
      var k = { root: el('section', 'tn-kpi tn8-kpi tn-kpi-' + id) };
      k.ic = el('span', 'tn-kpi-ic');
      k.k = el('h2', 'tn-kpi-k');
      var top = el('div', 'tn-kpi-top'); top.append(k.ic, k.k);
      var body = el('div', 'tn-kpi-body');
      k.v = el('b', 'tn-kpi-v num'); k.v.dir = 'ltr';
      if (id === 'risk') film(k.v, 'tn-risk');
      body.append(k.v);
      if (id === 'occ') { k.ringBox = el('span', 'tn-kpi-ring'); k.ring = F.Ring(k.ringBox); body.append(k.ringBox); }
      k.sub = el('p', 'tn-kpi-sub');
      k.root.append(top, body, k.sub);
      x.kpi[id] = k;
      x.kpis.append(k.root);
    });

    // the coming shifts as a sky ribbon (the heatmap's own table; a column opens the 72 hours at that shift)
    x.heat = film(el('section', 'tn-heat-card tn8-sky'), 'strip');
    x.hh = head2('tn8-h', 'calendar');
    x.heatT = film(el('table', 'st tn-heat tn8-ribbon'), 'tn-heat');
    var heatWrap = el('div', 'st-wrap'); heatWrap.append(x.heatT);
    var heatFoot = el('div', 'tn8-sky-foot');
    x.heatLeg = el('div', 'legend tn-heat-lg');
    x.heatNote = el('p', 'tn-csub');
    heatFoot.append(x.heatLeg, x.heatNote);
    x.heat.append(x.hh.root, heatWrap, heatFoot);

    // «ليش تغيّر الرقم؟» with its effect and the one primary button
    x.why = film(el('section', 'tn-why-card tn8-why'), 'why-panel');
    x.wh = head2('tn8-h', 'sparkles');
    x.wave = el('span', 'wave'); x.wave.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 5; i++) x.wave.append(el('i'));
    x.wText = film(el('p', 'tn-why-t'), 'tn-why');
    x.wSig = el('a', 'tn-sig');
    var wl = el('div', 'tn8-why-text'); wl.append(x.wh.root, x.wave, x.wText, x.wSig);
    x.eff = film(el('div', 'tn-eff'), 'tn-effect');
    x.effK = el('span', 'tn-eff-k'); x.effV = el('b', 'tn-eff-v num'); x.effV.dir = 'ltr';
    x.eff.append(x.effK, x.effV);
    x.act = film(btn('btn-go btn-lg tn-go', '', function () { askTonight(x.act); }), 'tn-action');
    x.act.append(icon('arrow-right', 'tn-go-ic'));
    x.status = el('p', 'tn-status'); x.status.setAttribute('role', 'status');
    x.note = el('p', 'tn-note');
    var go = el('div', 'tn8-why-go'); go.append(x.act, x.status, x.note);
    var wr = el('div', 'tn8-why-act'); wr.append(x.eff, go);
    // the alerts of the next 24 hours sit under the reason, the decision's own context
    x.al = film(el('div', 'tn-al-card tn8-al'), 'tn-banner');
    x.alh = head2('tn8-h tn8-h-sm', 'bell');
    x.alList = el('ul', 'tn-al-list');
    x.alEmpty = el('p', 'tn-csub');
    x.alMore = el('a', 'tn-al-more');
    x.al.append(x.alh.root, x.alList, x.alEmpty, x.alMore);
    x.why.append(wl, wr, x.al);

    // the 2,000 futures and the plain-word P80
    x.hist = film(el('section', 'tn-hist-card tn8-panel'), 'dist');
    x.histH = head2('tn8-h', null);
    x.histBox = film(el('div', 'tn-hist'), 'tn-hist');
    x.histChart = F.Hist(x.histBox);
    x.histFoot = el('p', 'tn-pill tn-hist-foot');
    var det = film(el('div', 'tn-hist-det'), 'tn-details');
    x.p80 = el('p', 'tn-p80');
    det.append(x.p80);
    var src = h.sourcesLink();
    if (src) { src.classList.add('tn-src'); x.histH.root.append(src); }
    x.hmeta = meta();
    x.hist.append(x.histH.root, x.histBox, x.histFoot, det, x.hmeta);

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

    var rowA = el('div', 'tn8-row tn8-row-a'); rowA.append(x.why, x.hist);
    var rowB = el('div', 'tn8-row tn8-row-b'); rowB.append(fanCard, x.sk);
    dash.append(x.hero.root, x.kpis, x.heat, rowA, rowB);
    V8.stagger(dash);
    return dash;
  }

  function renderDash(x, vm) {
    var hd = vm.head;
    txt(x.hero.cap, H().t('v8.tonight.caption'));
    // the answer in its level colour: red above the threshold, amber when a nurse is missing, teal when it is enough
    var tone = hd.level === 'critical' ? 'bad' : hd.need ? 'warn' : 'ok';
    txt(x.title, hd.title);
    x.answer.setAttribute('data-level', hd.level);
    x.answerT.className = tone;
    x.answer.className = 'v8-hero-t tn-answer ' + (hd.need ? 'is-need' : 'is-ok');
    txt(x.answerT, hd.answer);
    // the data's freshness lives in the top bar; a stale feed still says so here
    txt(x.sub, hd.sub);
    if (hd.stale) {
      x.fresh.className = 'tn-fresh is-stale';
      txt(x.fresh, hd.fresh);
      x.sub.append(' · ', x.fresh);
    }
    var kr = null, kn = null;
    vm.kpis.forEach(function (m) {
      if (m.id === 'risk') kr = m; if (m.id === 'nurses') kn = m;
      var k = x.kpi[m.id];
      if (!k.ic.firstChild) k.ic.append(icon(m.icon));
      txt(k.k, m.k);
      k.root.setAttribute('data-level', m.level);
      setNum(k.v, m.v, k.root);
      if (k.ring) k.ring.update(m.ring);
      k.sub.hidden = !m.sub; txt(k.sub, m.sub);
    });
    // the hero's two chips: tonight's risk and its nurses, the same values as the row under it
    if (kr) { x.cRisk.root.setAttribute('data-level', kr.level); txt(x.cRisk.k, kr.k); txt(x.cRisk.v, kr.v); }
    if (kn) { x.cNurse.root.setAttribute('data-level', kn.level); txt(x.cNurse.k, kn.k); txt(x.cNurse.v, kn.v); x.cNurse.root.title = kn.sub || ''; }
    // the 72 hours
    txt(x.fh.title, vm.fanHead.title);
    var lsig = vm.line.legend.map(function (l) { return l.text; }).join('|');
    if (x.fleg._sig !== lsig) {
      x.fleg._sig = lsig;
      clear(x.fleg);
      vm.line.legend.forEach(function (l) { var s = el('span', 'l72-lg-i'); s.append(el('i', 'l72-key l72-key-' + l.id), el('span', null, l.text)); x.fleg.append(s); });
    }
    x.fan.update(vm.line);
    // the sky ribbon (the heatmap)
    var ht = vm.heat;
    txt(x.hh.title, ht.title);
    shiftTable(x.heatT, ht, { days: true, sky: true, now: H().t('v8.tonight.now'), title: ht.open, onPick: open72 });
    clear(x.heatLeg);
    ht.legend.forEach(function (l) { var s = el('span'); var i = el('i', 'lg lg-lv'); i.setAttribute('data-level', l.level); s.append(i, el('span', null, l.text)); x.heatLeg.append(s); });
    x.heatNote.hidden = !ht.riskNote; txt(x.heatNote, ht.riskNote);
    // the demand sources
    var sk = vm.sankey;
    txt(x.skh.title, sk.title);
    x.skChart.update(sk);
    x.skBox.hidden = !sk.ok; x.skFoot.hidden = !sk.ok; x.skEmpty.hidden = sk.ok;
    txt(x.skEmpty, sk.empty); txt(x.skFoot, sk.foot || '');
    // the 2,000 futures
    var hs = vm.hist;
    txt(x.histH.title, hs.title);
    x.histChart.update(hs);
    x.histFoot.setAttribute('data-level', hs.level);
    txt(x.histFoot, hs.foot);
    txt(x.p80, hs.p80);
    setMeta(x.hmeta, vm.meta);
    // the alerts
    var al = vm.alerts;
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
    // why, its effect and the button
    var w = vm.why;
    txt(x.wh.title, w.title);
    x.wave.hidden = !w.sending;
    txt(x.wText, w.text);
    x.wSig.hidden = !w.signal;
    if (w.signal) { txt(x.wSig, w.signal.text); x.wSig.href = w.signal.href; }
    var e = vm.effect;
    x.eff.hidden = !e;
    if (e) { x.eff.setAttribute('data-level', e.level); x.eff.setAttribute('data-kind', e.kind); txt(x.effK, e.k); setNum(x.effV, e.v, x.eff); }
    var a2 = vm.action;
    x.act.hidden = !a2.show;
    if (a2.show && !x.act.classList.contains('is-busy')) { label(x.act, a2.label); h.disable(x.act, a2.why); }
    x.status.hidden = !a2.status; txt(x.status, a2.status);
    x.note.hidden = !a2.note || !a2.show; txt(x.note, a2.note);
    // with nothing to decide, the decision column is only the quiet status line
    x.why.classList.toggle('is-quiet', !e && !a2.show);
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
    x.risk.setAttribute('data-level', p.risk.level);
    txt(x.riskK, p.risk.k); setNum(x.riskV, p.risk.v, x.risk);
    x.riskLine.hidden = !p.risk.line; txt(x.riskLine, p.risk.line);
    var e = vm.effect;
    x.arrow.hidden = x.pEff.hidden = !e;
    if (e) { x.pEff.setAttribute('data-level', e.level); x.pEff.setAttribute('data-kind', e.kind); txt(x.pEffK, e.k); setNum(x.pEffV, e.v, x.pEff); }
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
