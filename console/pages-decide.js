'use strict';
/* Nursing management (fix plan of Wed 2/12 §1.4, §5, §7; work contract §4 B2):
   - نظرة الخطر (risk, the nursing home): the nine shifts riskiest first, with the confirmed and the planned roster,
     the time left to act and what is open on each; the requests that wait for a step (approve → assign a qualified
     nurse from the pool → confirm), each with its steps and its effect on the risk; the alerts with their policy,
     status, the risk at trigger and now, and a short history; the decision card (art direction swap §7).
   - الطلبات (requests): every request as a table row: requester, unit, shift, count, reason, owner, time, the status
     with its history, and the action of its next step.
   - The old التنبيهات and ليش تغيّر الرقم pages leave the menus (alerts live in risk, the why panel in Tonight) but stay
     registered: «alerts» draws the same alert table, «why» the waterfall.
   Every number is read from /state (the rows come from TebyanNB in pages-beds.js); nothing is computed here but pixels. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  function H() { return h.H(); }
  function T(k, v, n) { return H().t(k, v, n); }
  function lang() { return (H().session() || {}).lang || 'ar'; }
  function L(o, base) { return o ? (o[base + '_' + lang()] || o[base + '_ar'] || '') : ''; }
  function signed(x) { var s = String(Math.abs(Math.round(x * 10) / 10)); return '⁦' + (x > 0 ? '+' : x < 0 ? '−' : '±') + s + '⁩'; }
  function when(s) { return s.is_tonight ? T('h72.tonight', { start: s.start }) : T('h72.when', { weekday: L(s, 'weekday'), start: s.start }); }
  function box(main, id) { h.pageHead(main, id); var b = el('div'); b.style.display = 'contents'; main.append(b); return { box: b }; }
  function NB() { return root.TebyanNB; }
  function C() { return root.TebyanAdapter.ctx(H().dict()); }

  /* ---------- نظرة الخطر = screen 3 (contract §7) ---------- */
  function S(tag, attrs, cls) { return root.TebyanCharts.S(tag, attrs, cls); }
  function px(x) { return String(Math.round(x * 10) / 10); }
  function rtl() { return document.documentElement.dir === 'rtl'; }
  // a small arrow toward the reading end (left in Arabic, right in English)
  function arrow() {
    var svg = S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, 'ic nb-arr');
    svg.append(S('path', { d: rtl() ? 'M20 12H5M11 6l-6 6 6 6' : 'M4 12h15M13 6l6 6-6 6' }));
    return svg;
  }

  /* The bars: before (grey) and now (the level's colour) per shift, the 25% line, the values on the bars. Time runs
     in the reading direction (contract §7.5): the first shift is at the right in Arabic. */
  function riskChart(m, c) {
    var R = rtl(), W = 900, Hh = 330, padS = 50, padE = 48, top = 24, bottom = 54, n = m.rows.length;
    var hiV = 50;
    m.rows.forEach(function (r) { [r.now, r.before].forEach(function (v) { if (typeof v === 'number' && v > hiV) hiV = v; }); });
    var hi = Math.ceil(hiV / 10) * 10, plotW = W - padS - padE, gw = plotW / n, base = Hh - bottom;
    var gx = function (i) { return R ? W - padS - (i + 0.5) * gw : padS + (i + 0.5) * gw; };
    var Y = function (v) { return top + (hi - v) / hi * (base - top); };
    var x0 = R ? padE : padS, x1 = R ? W - padS : W - padE;
    var aria = m.rows.map(function (r) { return r.label + ' ' + r.nowText + (r.before === null ? '' : ' (' + m.beforeLabel + ' ' + r.beforeText + ')'); }).join('؛ ');
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': c.T('nb.rc.aria', { list: aria.replace(/[⁦⁩]/g, '') }) }, 'nb-rchart');
    for (var v = 0; v <= hi; v += 10) {
      svg.append(S('line', { x1: px(x0), x2: px(x1), y1: px(Y(v)), y2: px(Y(v)) }, v === 0 ? 'nb-c-axis' : 'nb-c-grid'));
      var t = S('text', { x: px(R ? W - padS + 10 : padS - 10), y: px(Y(v) + 4), 'text-anchor': R ? 'start' : 'end', direction: 'ltr' }, 'nb-c-y');
      t.textContent = v + '%';
      svg.append(t);
    }
    var bw = Math.min(30, gw * 0.3);
    m.rows.forEach(function (r, i) {
      var cx = gx(i), both = r.before !== null;
      var xb = R ? cx + 2 : cx - 2 - bw, xn = both ? (R ? cx - 2 - bw : cx + 2) : cx - bw / 2;
      if (both) {
        svg.append(S('rect', { x: px(xb), y: px(Y(r.before)), width: px(bw), height: px(Math.max(1, base - Y(r.before))), rx: '2' }, 'nb-b-before'));
        var tb = S('text', { x: px(xb + bw / 2), y: px(Y(r.before) - 6), 'text-anchor': 'middle', direction: 'ltr' }, 'nb-c-vb');
        tb.textContent = r.beforeText;
        svg.append(tb);
      }
      svg.append(S('rect', { x: px(xn), y: px(Y(r.now)), width: px(bw), height: px(Math.max(1, base - Y(r.now))), rx: '2' }, 'nb-b lv-' + r.level));
      var tn = S('text', { x: px(xn + bw / 2), y: px(Y(r.now) - 7), 'text-anchor': 'middle', direction: 'ltr' }, 'nb-c-vn lv-' + r.level);
      tn.textContent = r.nowText.replace(/[⁦⁩]/g, '');
      svg.append(tn);
      var d = S('text', { x: px(cx), y: px(base + 20), 'text-anchor': 'middle' }, 'nb-c-x' + (r.tonight ? ' strong' : ''));
      d.textContent = r.weekday;
      var h2 = S('text', { x: px(cx), y: px(base + 38), 'text-anchor': 'middle', direction: 'ltr' }, 'nb-c-x' + (r.tonight ? ' strong' : ''));
      h2.textContent = r.time;
      svg.append(d, h2);
    });
    // the alert threshold across the plot; its name in a pill at the end of time (the target image), above the line
    // or under it, wherever no bar or value stands; else only its number in the margin
    svg.append(S('line', { x1: px(x0), x2: px(x1), y1: px(Y(m.warn)), y2: px(Y(m.warn)) }, 'nb-c-thr'));
    var label = c.T('nb.rc.thr', { p: m.warnText }).replace(/[⁦⁩]/g, '');
    var pw = Math.round(label.length * 7.4 + 22), ph = 24, pxs = R ? 4 : W - 4 - pw;
    var clear1 = function (py) {
      return m.rows.every(function (r, i) {
        var cx = gx(i), lo = cx - 8 - bw, hiX = cx + 8 + bw;
        if (hiX < pxs || lo > pxs + pw) return true;
        var tops = [r.now, r.before].filter(function (q) { return typeof q === 'number'; }).map(function (q) { return Y(q) - 22; });
        return tops.every(function (yt) { return yt > py + ph; });
      });
    };
    var spots = [Y(m.warn) - ph - 5, Y(m.warn) + 5].filter(clear1);
    if (spots.length) {
      var pill = S('g', null, 'nb-c-thrp');
      pill.append(S('rect', { x: px(pxs), y: px(spots[0]), width: px(pw), height: px(ph), rx: '6' }));
      var pt = S('text', { x: px(pxs + pw / 2), y: px(spots[0] + ph / 2 + 5), 'text-anchor': 'middle', direction: R ? 'rtl' : 'ltr' }, 'nb-c-thrl');
      pt.textContent = label;
      pill.append(pt);
      svg.append(pill);
    } else {
      var tl = S('text', { x: px(R ? padE - 6 : W - padE + 6), y: px(Y(m.warn) + 4), 'text-anchor': R ? 'end' : 'start', direction: 'ltr' }, 'nb-c-thrl');
      tl.textContent = m.warnText.replace(/[⁦⁩]/g, '');
      svg.append(tl);
    }
    return svg;
  }
  // two keys as the image draws them: the bars after the signal (red at or over the threshold, calm under it), before
  function chartLegend(m, c) {
    var p = el('p', 'nb-rleg');
    var now = el('span', 'nb-li');
    ['critical', 'stable'].forEach(function (lv) { now.append(el('i', 'nb-sw nb-swb lv-' + lv)); });
    now.append(el('span', null, m.nowLabel));
    p.append(now);
    if (m.beforeLabel) { var b = el('span', 'nb-li'); b.append(el('i', 'nb-sw nb-sw-before'), el('span', null, m.beforeLabel)); p.append(b); }
    return p;
  }
  // the chart's table alternative (fix plan §7): the same numbers, one row per shift
  function chartTable(m, c) {
    var U = NB().ui;
    var det = el('details', 'nb-alt');
    det.setAttribute('data-film', 'risk-list');   // §5's hook: the shifts as rows now live in the chart's table
    det.append(el('summary', null, c.T('nb.rc.table')));
    var head = [{ text: c.T('nb.rc.h.shift') }];
    if (m.beforeLabel) head.push({ text: m.beforeLabel, cls: 'num' });
    head.push({ text: m.nowLabel, cls: 'num' });
    var tw = U.table('nb-rtab', head);
    m.rows.forEach(function (r) {
      var tr = el('tr', r.tonight ? 'is-tonight' : null), i = 0;
      var a = U.td(tw, i++); a.append(el('span', r.tonight ? 'strong' : null, r.label));
      tr.append(a);
      if (m.beforeLabel) { var b = U.td(tw, i++, 'num'); b.append(h.ltr(r.beforeText, 'tm')); tr.append(b); }
      var n = U.td(tw, i++, 'num'); var pill = el('span', 'pill nb-p lv-' + r.level); pill.append(h.ltr(r.nowText)); n.append(pill); tr.append(n);
      tw.body.append(tr);
    });
    det.append(tw.root);
    return det;
  }

  // «الجدول مقابل الحاجة (P80)»: one column per shift in time order; the balance cell carries the shift's level
  function rosterTable(rows, c) {
    var wrap = el('div', 'nb-tw');
    var t = el('table', 'nb-mx'), thead = el('thead'), hr = el('tr'), tb = el('tbody');
    var corner = el('th'); corner.scope = 'col'; hr.append(corner);
    rows.forEach(function (r) {
      var th = el('th', r.tonight ? 'is-tonight' : null); th.scope = 'col';
      th.append(el('span', 'nb-mx-d', r.tonight ? c.T('nb.mx.tonight') : r.weekday));
      var tm = el('span', 'nb-mx-t'); tm.append(h.ltr(r.time)); th.append(tm);
      hr.append(th);
    });
    thead.append(hr);
    var line = function (label, fill, cls) {
      var tr = el('tr', cls || null), th = el('th', null, label); th.scope = 'row'; tr.append(th);
      rows.forEach(function (r) { var td = el('td', (r.tonight ? 'is-tonight' : '') + ''); fill(td, r); tr.append(td); });
      tb.append(tr);
    };
    line(c.T('nb.mx.roster'), function (td, r) { td.append(h.ltr(String(r.roster), 'v')); if (r.planned) td.append(el('span', 'nb-planned nb-mx-p', r.planned)); });
    line(c.T('nb.mx.need'), function (td, r) { td.append(h.ltr(String(r.need), 'v')); });
    line(c.T('nb.mx.bal'), function (td, r) { td.className = 'nb-bal lvt-' + (r.balance === null ? 'none' : r.level) + (r.tonight ? ' is-tonight' : ''); td.append(h.ltr(r.balanceText, 'v strong')); }, 'nb-mx-bal');
    t.append(thead, tb); wrap.append(t);
    return wrap;
  }

  // «ماذا لو»: tonight with a nurse absent and with one more, each the server's own trial, never applied
  function trials(refs, st, shiftKey) {
    var key = st.forecast.computed_at + '|' + shiftKey;
    if (refs.wiKey === key || refs.wiBusy === key) return;
    var ses = H().session() || {};
    if (!(ses.acts || []).some(function (a) { return a === 'whatif'; })) return;
    refs.wiBusy = key;
    var out = {};
    var one = function (delta) {
      return H().post('/whatif', { nurse: { shift_key: shiftKey, delta: delta } }).then(function (r) {
        var i = st.forecast.shifts.findIndex(function (s) { return s.shift_key === shiftKey; });
        if (r.status === 200 && r.json && r.json.scenario && r.json.scenario[i]) out[delta] = r.json.scenario[i];
      });
    };
    one(-1).then(function () { return one(1); }).then(function () {
      refs.wiBusy = null; refs.wiKey = key; refs.wi = out; H().render();
    });
  }
  function whatifCard(b, m, c) {
    clear(b.wiRows);
    if (!m) { b.wiRows.append(el('p', 'tm', '—')); return; }
    m.rows.forEach(function (r) {
      var row = el('div', 'nb-wi-row');
      row.setAttribute('aria-label', r.aria);
      var v = el('span', 'pill nb-wi-v lv-' + r.level); v.append(h.ltr(r.text));
      row.append(el('span', 'nb-wi-l', r.label), arrow(), v);
      b.wiRows.append(row);
    });
  }

  // the alerts as the image draws them (screen 3): «خطر نقص 31% · الخميس 23:00», «تجاوز العتبة 25%», «تم الاطلاع».
  // The status, the risk at trigger, the short history, owner and cause (spec §1.4) stay on the row as its tooltip.
  function alertItem(a, c, warnText) {
    var U = NB().ui;
    var li = el('li', 'nb-al-i' + (a.closed ? ' is-closed' : ''));
    li.setAttribute('data-film', 'al-' + a.id);
    var more = [a.statusText, c.T('nb.al.at', { p: c.ltr(a.trigger) }), a.when]
      .concat(a.history.map(function (e) { return e.at + ' ' + e.p + (e.status ? ' ' + e.status : ''); }))
      .concat([c.T('nb.al.owner', { who: a.owner }) + (a.cause ? ' · ' + c.T('nb.al.cause', { c: a.cause }) : '')]);
    li.title = more.join(String.fromCharCode(10)).replace(/[⁦-⁩]/g, '');
    var body = el('div', 'nb-al-b');
    var l1 = el('p', 'nb-al-l1');
    var k = el('b', 'nb-al-k');
    k.append(document.createTextNode(c.T('nb.al.line') + ' '), h.ltr(a.now));
    l1.append(k, el('span', 'nb-al-w', '· ' + a.short));
    var l2 = el('p', 'nb-al-l2 tm');
    l2.textContent = a.closed ? a.when + ' · ' + a.nowLabel : c.T('nb.al.over', { p: warnText });
    body.append(l1, l2);
    var act = el('div', 'nb-al-a');
    if (a.acked) act.append(el('span', 'nb-sub tm', a.acked));
    else if (a.canAck) {
      var bt = btn('btn-sm nb-ack', c.T('al.ack'), function () { U.send(bt, '/alerts/ack', { alert_id: a.id }); });
      bt.setAttribute('data-k', 'al:' + a.id); act.append(bt);
    }
    li.append(body, act);
    return li;
  }

  V.page('risk', {
    build: function (main) {
      var r = box(main, 'risk');
      r.purpose = main.querySelector('.page-head p');
      return r;
    },
    render: function (refs, vm) {
      var b = h.guard(refs, vm, function (bx) {
        var x = {};
        var row = el('div', 'grid12 nb-row nb-s3');
        var mainCol = el('div', 'c8 stack');
        x.ch = card('nb-rc');
        x.ch.setAttribute('data-film', 'risk-chart');
        x.chh = h.cardHead('', '');
        x.chh.root.prepend(h.icon('chart-line', 'nb-hic'));
        x.chBox = el('div', 'nb-rc-box');
        x.chRow = el('div', 'nb-rc-row');
        x.chLeg = el('div', 'nb-rc-leg');
        x.chAlt = el('div', 'nb-rc-alt');
        x.chFoot = el('div', 'nb-rc-foot');
        x.chRow.append(x.chLeg, x.chAlt, x.chFoot);
        x.ch.append(x.chh.root, x.chBox, x.chRow);
        x.mx = card('nb-mxc');
        x.mx.setAttribute('data-film', 'risk-table');
        x.mxh = h.cardHead('', '');
        x.mxh.root.prepend(h.icon('rows-3', 'nb-hic'));
        x.mxBox = el('div');
        x.mx.append(x.mxh.root, x.mxBox);
        // the nurse requests (the decision) sit first in the main column; it is built below, appended here
        x.reqs = card('nb-open');
        x.rh = h.cardHead('', '');
        x.rh.root.prepend(h.icon('users', 'nb-hic'));
        x.rl = el('div', 'nb-reqs');
        x.all = btn('btn-quiet btn-sm nb-all', '', function () { H().nav('requests'); }, 'list-checks');
        x.reqs.append(x.rh.root, x.rl, x.all);
        mainCol.append(x.reqs, x.ch, x.mx);
        var side = el('div', 'c4 stack nb-side');
        x.wi = card('nb-wi');
        x.wi.setAttribute('data-film', 'risk-whatif');
        x.wih = h.cardHead('', '');
        x.wih.root.prepend(h.icon('flask-conical', 'nb-hic'));
        x.wiPill = el('p', 'pill pill-calm nb-wi-only');
        x.wiRows = el('div', 'nb-wi-rows');
        x.wiMore = btn('btn-quiet btn-sm nb-all', '', function () { H().nav('whatif'); }, 'flask-conical');
        x.wih.root.append(x.wiPill);     // «تجربة فقط» at the end of the head row: the card stays short (screen 3 in one view)
        x.wi.append(x.wih.root, x.wiRows);
        x.al = card('nb-al');
        x.al.setAttribute('data-film', 'risk-alerts');
        x.ah = h.cardHead('', '');
        x.ah.root.prepend(h.icon('bell', 'nb-hic'));
        x.at = el('div');
        x.pol = el('p', 'nb-policy tm');
        x.al.append(x.ah.root, x.at, x.pol);
        side.append(x.wi, x.al);
        row.append(mainCol, side);
        bx.append(row);
        return x;
      });
      if (!b) return;
      var st = H().state(), ses = H().session(), c = C(), N = NB(), U = N.ui;
      var bars = N.riskBars(st, c);
      if (refs.purpose) txt(refs.purpose, c.T('nb.risk.purpose', { warn: bars.warnText }));
      // the chart and its table alternative
      txt(b.chh.title, c.T('nb.rc.title'));
      txt(b.chh.sub, '');
      if (!U.same(refs, 'sigChart', [bars, c.lang, rtl()])) {
        clear(b.chBox); b.chBox.append(riskChart(bars, c));
        clear(b.chLeg); b.chLeg.append(chartLegend(bars, c));
        clear(b.chAlt); b.chAlt.append(chartTable(bars, c));
        clear(b.chFoot); b.chFoot.append(U.footnote(st));
      }
      // roster against need
      var ros = N.rosterRows(st, c);
      txt(b.mxh.title, c.T('nb.mx.title'));
      txt(b.mxh.sub, '');
      b.mxh.root.title = c.T('nb.mx.sub');
      if (!U.same(refs, 'sigMx', [ros, c.lang])) { clear(b.mxBox); b.mxBox.append(rosterTable(ros, c)); }
      // what if (the server's own trials for tonight)
      var tonight = st.forecast.shifts.filter(function (s) { return s.is_tonight; })[0];
      if (tonight) trials(refs, st, tonight.shift_key);
      var wi = N.whatifRows(st, c, refs.wiKey === st.forecast.computed_at + '|' + (tonight ? tonight.shift_key : '') ? refs.wi : null);
      txt(b.wih.title, c.T('nb.wi.title'));
      txt(b.wih.sub, '');
      txt(b.wiPill, c.T('nb.wi.only'));
      h.label(b.wiMore, c.T('nb.wi.more'));
      if (!U.same(refs, 'sigWi', [wi, c.lang])) whatifCard(b, wi, c);
      // alerts: the next 24 hours in view (as on Tonight), the rest of the 72 hours and the closed ones folded on this page
      var al = N.alertRows(st, ses, c);
      var open = al.filter(function (a) { return !a.closed; }), shut = al.filter(function (a) { return a.closed; });
      var offOf = {};
      st.forecast.shifts.forEach(function (s) { offOf[s.shift_key] = s.off_min; });
      var near = open.filter(function (a) { return !(offOf[a.shiftKey] >= 24 * 60); });
      var later = open.filter(function (a) { return offOf[a.shiftKey] >= 24 * 60; });
      txt(b.ah.title, c.T('nb.al.titleN', { n: c.num(near.length) }));
      txt(b.ah.sub, '');
      txt(b.pol, N.alertPolicy(st, c));
      b.pol.hidden = true;
      b.ah.root.title = N.alertPolicy(st, c).replace(/[⁦-⁩]/g, '');
      if (!U.same(refs, 'sigAl', [al, c.lang, near.map(function (a) { return a.id; })])) {
        U.keepFocus(b.at, function () {
          clear(b.at);
          if (!al.length) { b.at.append(el('p', 'empty', c.T('nb.al.none'))); return; }
          if (near.length) {
            var ul = el('ul', 'nb-alist');
            near.forEach(function (a) { ul.append(alertItem(a, c, bars.warnText)); });
            b.at.append(ul);
          } else b.at.append(el('p', 'empty', c.T('tn.al.none24')));
          if (later.length) {
            var more = el('details', 'nb-alt');
            more.append(el('summary', null, c.T('tn.al.later', { n: c.num(later.length) })));
            var ul3 = el('ul', 'nb-alist');
            later.forEach(function (a) { ul3.append(alertItem(a, c, bars.warnText)); });
            more.append(ul3);
            b.at.append(more);
          }
          if (shut.length) {
            var det = el('details', 'nb-alt');
            det.append(el('summary', null, c.T('nb.al.closedN', { n: c.num(shut.length) })));
            var ul2 = el('ul', 'nb-alist');
            shut.forEach(function (a) { ul2.append(alertItem(a, c, bars.warnText)); });
            det.append(ul2);
            b.at.append(det);
          }
        });
      }
      // nurse requests: approve → assign a qualified nurse (pre-selected) → confirm
      var reqs = N.requestRows(st, ses, c, { open: true });
      txt(b.rh.title, c.T('nb.req.titleN', { n: c.num(reqs.length) }));
      txt(b.rh.sub, '');
      h.label(b.all, c.T('nb.open.all'));
      if (!U.same(refs, 'sigReq', [reqs, c.lang])) {
        U.keepFocus(b.rl, function () {
          clear(b.rl);
          if (!reqs.length) { b.rl.append(el('p', 'empty', c.T('nb.open.none'))); return; }
          reqs.forEach(function (r) { b.rl.append(U.requestCard(r, function () { refs.sigReq = null; H().render(); })); });
        });
      }
    }
  });

  /* ---------- الطلبات: a proper table, one row per request ---------- */
  function requestsTable(rows, c) {
    var U = NB().ui;
    var tw = U.table('nb-reqtbl', [{ text: c.T('nb.rq.h.id') }, { text: c.T('nb.rq.h.who') }, { text: c.T('nb.rq.h.shift') }, { text: c.T('nb.rq.h.count'), cls: 'num' },
      { text: c.T('nb.rq.h.reason') }, { text: c.T('nb.rq.h.owner') }, { text: c.T('nb.rq.h.time') }, { text: c.T('nb.rq.h.status') }, { text: c.T('nb.rq.h.act') }], 'requests-table');
    rows.forEach(function (r) {
      var tr = el('tr', r.open ? null : 'is-closed');
      tr.setAttribute('data-film', 'req-' + r.id);
      var a = U.td(tw, 0); a.append(h.ltr(r.id, 'strong'));
      var w = U.td(tw, 1); w.append(el('span', null, r.requester), el('span', 'nb-sub tm', r.unit));
      var s = U.td(tw, 2); s.append(el('span', 'nb-day', r.day));
      if (r.time) s.append(U.timeLine(r.time));
      if (r.toAct) s.append(el('span', 'nb-sub tm', c.T('nb.req.starts') + ' ' + r.toAct));
      var n = U.td(tw, 3, 'num'); n.append(h.ltr(String(r.count), 'v'));
      var why = U.td(tw, 4); why.append(el('span', null, r.reason || '—'));
      if (r.effect) { var e = el('span', 'nb-sub'); h.segs(e, r.effect); why.append(e); }
      var o = U.td(tw, 5); o.append(el('span', null, r.owner));
      if (r.nurse) { var nu = el('span', 'nb-sub'); nu.append(h.ltr(r.nurse.id), document.createTextNode(' · ' + r.nurse.text)); o.append(nu); }
      var t = U.td(tw, 6); t.append(h.ltr(r.createdFull || r.created));
      var stt = U.td(tw, 7); stt.append(el('span', 'pill ' + r.pill, r.statusText));
      var ol = el('ol', 'nb-hist');
      r.history.forEach(function (x) {
        var li = el('li'); li.append(h.ltr(x.at, 'tm'), document.createTextNode(' ' + x.label + (x.role ? ' · ' + x.role : '')));
        if (x.note) li.append(el('span', 'nb-sub tm', x.note));
        ol.append(li);
      });
      stt.append(ol);
      var ac = U.td(tw, 8);
      if (r.actions.length) ac.append(U.actionButtons(r, { panel: true }));
      else ac.append(el('span', 'tm nb-next', r.next || '—'));
      tr.append(a, w, s, n, why, o, t, stt, ac);
      tw.body.append(tr);
    });
    return tw.root;
  }
  V.page('requests', {
    build: function (main) { return box(main, 'requests'); },
    render: function (refs, vm) {
      var b = h.guard(refs, vm, function (bx) {
        var x = {};
        x.c = card('nb-requests');
        x.hh = h.cardHead('', '');
        x.t = el('div');
        x.c.append(x.hh.root, x.t);
        bx.append(x.c);
        return x;
      });
      if (!b) return;
      var st = H().state(), ses = H().session(), c = C(), U = NB().ui;
      var rows = NB().requestRows(st, ses, c);
      txt(b.hh.title, c.T('nb.rq.title'));
      txt(b.hh.sub, c.T('nb.rq.sub'));
      if (U.same(refs, 'sig', [rows, c.lang])) return;
      U.keepFocus(b.t, function () {
        clear(b.t);
        if (!rows.length) { b.t.append(el('p', 'empty', c.T('req.none'))); return; }
        b.t.append(requestsTable(rows, c));
      });
    }
  });

  /* ---------- التنبيهات (out of the menus; the same table as inside نظرة الخطر) ---------- */
  V.page('alerts', {
    build: function (main) { var r = box(main, 'alerts'); r.c = card('nb-al'); r.c.setAttribute('data-film', 'risk-alerts'); r.box.append(r.c); return r; },
    render: function (refs) {
      var st = H().state(); if (!st) return;
      var c = C(), N = NB(), rows = N.alertRows(st, H().session(), c);
      if (N.ui.same(refs, 'sig', [rows, c.lang])) return;
      N.ui.keepFocus(refs.c, function () {
        clear(refs.c);
        refs.c.append(el('p', 'nb-policy', N.alertPolicy(st, c)));
        refs.c.append(rows.length ? N.ui.alertTable(rows).root : el('p', 'empty', c.T('nb.al.none')));
      });
    }
  });

  /* ---------- ليش تغيّر الرقم: the waterfall (out of the menus; the panel lives in Tonight now) ---------- */
  function waterfall(rows, lo, hi, fmt) {
    var w = el('div', 'wf');
    rows.forEach(function (r) {
      var row = el('div', 'wf-row' + (r.kind ? ' wf-' + r.kind : ''));
      var lab = el('span', 'wf-l', r.label);
      var track = el('span', 'wf-t');
      var seg = el('i', 'wf-s ' + (r.kind === 'base' || r.kind === 'total' ? 'neutral' : r.v > 0 ? 'up' : r.v < 0 ? 'down' : 'zero'));
      var a = (Math.min(r.from, r.to) - lo) / (hi - lo) * 100, z = (Math.max(r.from, r.to) - lo) / (hi - lo) * 100;
      seg.style.left = a.toFixed(2) + '%';
      seg.style.width = Math.max(0.6, z - a).toFixed(2) + '%';
      track.append(seg);
      var val = el('b', 'wf-v v', fmt(r));
      val.dir = 'ltr';
      row.append(lab, track, val);
      w.append(row);
    });
    return w;
  }
  V.page('why', {
    build: function (main) { return box(main, 'why'); },
    render: function (refs, vm) {
      var b = h.guard(refs, vm, function (bx) {
        var x = {};
        x.pick = el('div', 'seg why-pick');
        x.lead = el('p', 'why-lead');
        var two = el('div', 'two-col');
        x.pts = card(); x.beds = card();
        two.append(x.pts, x.beds);
        bx.append(x.pick, x.lead, two);
        return x;
      });
      if (!b) return;
      var st = H().state(), fc = st.forecast, cb = st.contrib, ui = H().ui();
      if (!cb) return;
      var ti = fc.shifts.findIndex(function (s) { return s.is_tonight; });
      var k = typeof ui.whyShift === 'number' ? ui.whyShift : ti;
      clear(b.pick);
      fc.shifts.forEach(function (s, i) {
        var p = el('button', null, when(s)); p.type = 'button';
        p.setAttribute('aria-pressed', String(i === k));
        p.addEventListener('click', function () { ui.whyShift = i; H().render(); });
        b.pick.append(p);
      });
      var sh = fc.shifts[k];
      var whenTxt = sh.is_tonight ? T('why.whenTonight') : T('why.when', { when: when(sh) });
      // the sentence: the item that moved this shift most
      var top = null;
      cb.items.forEach(function (it) { if (!top || Math.abs(it.d[k].p_short) > Math.abs(top.d[k].p_short)) top = it; });
      if (top && Math.abs(top.d[k].p_short) >= 0.1) {
        var name = top.kind === 'call' ? (function () { var s = st.signals.filter(function (x) { return x.id === top.id; })[0]; return T('why.lead.call', { cause: T('cause.' + (s ? s.cause : 'OTHER')) }); })() : L(top, 'label');
        h.segs(b.lead, [[T(top.d[k].p_short > 0 ? 'why.up' : 'why.down', { item: name, when: whenTxt, n: '\u0001' }).split('\u0001')[0], 0], [String(Math.abs(top.d[k].p_short)), 2], [T(top.d[k].p_short > 0 ? 'why.up' : 'why.down', { item: name, when: whenTxt, n: '\u0001' }).split('\u0001')[1], 0]]);
      } else txt(b.lead, T('why.flat', { when: whenTxt }));
      function build(key, fmtv) {
        var rows = [], cum = cb.base[k][key];
        rows.push({ label: T('why.base'), from: 0, to: cum, v: cum, kind: 'base' });
        cb.items.forEach(function (it) {
          var d = it.d[k][key];
          rows.push({ label: L(it, 'label') + ' · ' + T('why.' + it.group), from: cum, to: cum + d, v: d });
          cum = cum + d;
        });
        var inter = cb.interaction[k][key];
        if (Math.abs(inter) >= 0.05) { rows.push({ label: T('why.inter'), from: cum, to: cum + inter, v: inter }); cum += inter; }
        rows.push({ label: T('why.total'), from: 0, to: cb.total[k][key], v: cb.total[k][key], kind: 'total' });
        var lo = 0, hi = 1;
        rows.forEach(function (r) { hi = Math.max(hi, r.from, r.to); });
        if (key === 'p80') { lo = Infinity; rows.forEach(function (r) { if (r.kind !== 'base' && r.kind !== 'total') lo = Math.min(lo, r.from, r.to); }); lo = Math.max(0, Math.min(lo, cb.base[k].p80, cb.total[k].p80) - 3); rows.forEach(function (r) { if (r.kind === 'base' || r.kind === 'total') r.from = lo; }); }
        return waterfall(rows, lo, hi * 1.08, fmtv);
      }
      clear(b.pts);
      b.pts.append(el('h2', 'card-t', T('why.points')), build('p_short', function (r) { return r.kind ? r.v.toFixed(1) + '%' : signed(r.v); }));
      clear(b.beds);
      b.beds.append(el('h2', 'card-t', T('why.beds', { level: fc.level_label })), build('p80', function (r) { return r.kind ? String(r.v) : signed(r.v); }));
    }
  });
})(this);
