'use strict';
/* Tonight's drawings (stream C): the unit's floor plan («توزيع الأسرّة», fix contract §7 item 2: the owner's screen 2,
   docs/ui-ux/target-screens/tebyan-screen-2-tawzee-alasirra.png, drawn as the image, no more and no less) and the
   small charts of «لوحة الليلة» (screen 1): the occupancy ring, the 2,000-futures histogram and the demand-sources
   sankey.
   The plan: two rooms of 10 beds either side of a corridor with the nurse station, beds 1–10 in the left room and
   11–20 in the right one, top to bottom, both rooms drawn the same way (the image does not mirror the right room):
   the nurse and the bracket over each bed pair, the bed number, the bed (foot rail, mattress, head box), the odds
   pill. An occupied bed is dark with a person; a free bed is white; a bed no nurse covers tonight is hatched and
   says so. The plan does not mirror with the language. Brackets: solid when confirmed, dashed «مخطط» once approved.
   Motion (functional): a bed whose odds changed shows its before ← after with an info outline for 1.5 s; a new
   bracket draws in; under prefers-reduced-motion nothing moves. Every number is the adapter's; only geometry is
   computed here. SVG nodes come from the inert kit in index.html (charts.js S). */
(function (root) {
  var doc = root.document;
  var reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function S(tag, attrs, cls) { return root.TebyanCharts.S(tag, attrs, cls); }
  function H(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function rect(x, y, w, h, rx, cls) { var a = { x: x, y: y, width: w, height: h }; if (rx) { a.rx = rx; a.ry = rx; } return S('rect', a, cls); }
  function path(d, cls) { return S('path', { d: d }, cls); }
  function text(x, y, s, cls, anchor) { var t = S('text', { x: x, y: y, 'text-anchor': anchor || 'middle' }, cls); t.textContent = s; return t; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function rtl() { return doc.documentElement.dir === 'rtl'; }
  function r1(x) { return Math.round(x * 10) / 10; }

  /* ---------- the floor plan: geometry in the image's own pixels (viewBox = the plan's box in screen 2) ---------- */
  var VB = '262 100 868 805';
  var ROW0 = 230, PITCH = 63.2;                        // bed 1 (and 11) centre, and the bay pitch
  // per room: the nurse, the bracket, the number, the bed's foot rail, the pill (both rooms drawn the same way)
  var ROOM = { L: { nurse: 323, br: 352, num: 388, bed: 420, pill: 546 }, R: { nurse: 828, br: 855, num: 884, bed: 912, pill: 1035 } };

  function person(cx, cy, cls) {
    var g = S('g', null, cls);
    g.append(S('circle', { cx: cx, cy: cy - 6, r: 6.5 }), path('M' + (cx - 12) + ' ' + (cy + 14) + ' a12 10.5 0 0 1 24 0 Z'));
    return g;
  }
  function nurse(cx, cy, cls) {
    var g = S('g', null, cls);
    g.append(S('circle', { cx: cx, cy: cy - 7, r: 8 }), path('M' + (cx - 13) + ' ' + (cy + 15) + ' v-2.5 a9 8.5 0 0 1 9 -8.5 h8 a9 8.5 0 0 1 9 8.5 v2.5 Z'));
    g.append(S('circle', { cx: cx - 3, cy: cy - 7.5, r: 1.3 }, 'fp-eye'), S('circle', { cx: cx + 3, cy: cy - 7.5, r: 1.3 }, 'fp-eye'));
    return g;
  }
  // 45° stripes inside a box (the hatched «بلا ممرض الليلة» bed), clipped to it by hand: the kit has no clipPath
  function hatch(x, y, w, h, step) {
    var d = '';
    for (var t = step; t < w + h; t += step) {
      var x0 = x + Math.max(0, t - h), y0 = y + Math.min(h, t);
      var x1 = x + Math.min(w, t), y1 = y + Math.max(0, t - w);
      d += 'M' + r1(x0) + ' ' + r1(y0) + ' L' + r1(x1) + ' ' + r1(y1) + ' ';
    }
    return path(d.trim(), 'fp-hatch');
  }

  function drawStatic(g) {
    var w = S('g', null, 'fp-walls');
    // the outer walls (thick grey bands), with the door gaps in the middle of the top and the bottom
    [[268, 148, 344, 12], [742, 148, 380, 12], [268, 872, 344, 12], [742, 872, 380, 12], [268, 148, 12, 736], [1110, 148, 12, 736]].forEach(function (r) {
      w.append(rect(r[0], r[1], r[2], r[3], 0, 'fp-wall'));
    });
    // the inner corner blocks and the blocks in the middle of the side walls
    [[280, 160], [1096, 160], [280, 858], [1096, 858]].forEach(function (p) { w.append(rect(p[0], p[1], 14, 14, 0, 'fp-wall')); });
    w.append(rect(280, 518, 10, 30, 0, 'fp-wall'), rect(1100, 518, 10, 30, 0, 'fp-wall'));
    // the double doors: a post either side of each gap and one arc per leaf
    [[108, 160], [836, 892]].forEach(function (p) { w.append(rect(604, p[0], 12, p[1] - p[0], 0, 'fp-wall'), rect(738, p[0], 12, p[1] - p[0], 0, 'fp-wall')); });
    w.append(path('M616 110 A62 62 0 0 1 678 168', 'fp-door'), path('M738 110 A62 62 0 0 0 678 168', 'fp-door'),
      path('M616 890 A62 62 0 0 0 678 832', 'fp-door'), path('M738 890 A62 62 0 0 1 678 832', 'fp-door'));
    g.append(w);
    var r = S('g', null, 'fp-rooms');
    // the left room: its top and bottom, the double corridor wall, the bump into the corridor, the short walls
    r.append(path('M367 192 H570 M367 838 H570 M562 192 V838 M570 192 V838 M570 450 H592 V590 H570 M530 160 V192 M530 838 V872', 'fp-line'));
    // the right room, drawn the same way with its corridor wall on the left
    r.append(path('M790 192 H1096 M790 838 H1096 M790 192 V838 M798 192 V838 M790 450 H768 V590 H790 M845 160 V192 M845 838 V872', 'fp-line'));
    // the small marks on each corridor wall between the bays
    for (var j = 1; j < 10; j++) {
      var y = ROW0 + (j - 0.5) * PITCH;
      r.append(rect(560, y - 2.5, 12, 5, 1, 'fp-tick'), rect(788, y - 2.5, 12, 5, 1, 'fp-tick'));
    }
    g.append(r);
    // the nurse station: a desk with two screens
    var st = S('g', null, 'fp-station');
    st.append(path('M614 503 H748 V544 Q748 552 740 552 H622 Q614 552 614 544 Z', 'fp-line'));
    [636, 694].forEach(function (x) { st.append(rect(x, 480, 32, 22, 2, 'fp-line'), path('M' + (x + 16) + ' 502 V510 M' + (x + 9) + ' 510 H' + (x + 23), 'fp-line')); });
    g.append(st);
  }

  // One bed: number, foot rail, mattress, head box, the occupant or the hatching and its words, the odds pill.
  function bedGlyph(n, j, side) {
    var X = ROOM[side], cy = ROW0 + j * PITCH;
    var g = S('g', { role: 'img', 'data-bed': String(n) }, 'fp-bed');
    var bay = rect(X.num - 26, cy - 28, X.pill + 83 - X.num, 56, 6, 'fp-bay');
    var num = text(X.num, cy + 8, String(n), 'fp-num');
    var rail = rect(X.bed, cy - 15, 7, 30, 2, 'fp-part');
    var mat = rect(X.bed + 6, cy - 20, 92, 40, 8, 'fp-mat');
    var head = S('g', null, 'fp-head');
    head.append(rect(X.bed + 98, cy - 12, 21, 24, 2, 'fp-part'), rect(X.bed + 102, cy - 8, 13, 16, 1, 'fp-screen'));
    var hat = hatch(X.bed + 9, cy - 17, 86, 34, 10);
    var who = person(X.bed + 52, cy, 'fp-who');
    var lab = text(X.bed + 52, cy + 4.5, '', 'fp-lab');
    var pill = S('g', null, 'fp-pill');
    var pr = rect(X.pill, cy - 15, 52, 30, 8);
    var pt = text(X.pill + 26, cy + 5.5, '', 'fp-pt');
    pill.append(pr, pt);
    g.append(bay, num, rail, mat, hat, who, lab, head, pill);
    return { g: g, mat: mat, hat: hat, who: who, lab: lab, pill: pill, pr: pr, pt: pt, cy: cy, side: side, X: X, timer: null };
  }

  function Plan(host) {
    var svg = S('svg', { viewBox: VB, preserveAspectRatio: 'xMidYMid meet', role: 'group', direction: 'ltr' }, 'fp-svg');
    var stat = S('g'), bedsG = S('g'), nursesG = S('g');
    svg.append(stat, bedsG, nursesG);
    drawStatic(stat);
    host.append(svg);
    var beds = [], brackets = {};
    var last = { scope: null, pills: {}, kinds: {} };

    function layout(count) {
      clear(bedsG); beds = [];
      var half = Math.ceil(count / 2);
      for (var i = 0; i < count; i++) {
        var b = bedGlyph(i + 1, i < half ? i : i - half, i < half ? 'L' : 'R');
        bedsG.append(b.g);
        beds.push(b);
      }
    }
    function bracket(n) {
      var g = S('g', { role: 'img', 'data-nurse': String(n) }, 'fp-br');
      var p = path('', 'fp-br-line');
      var ic = S('g');
      var l1 = text(0, 0, '', 'fp-br-t'), l2 = text(0, 0, '', 'fp-br-t fp-br-id');
      g.append(p, ic, l1, l2);
      nursesG.append(g);
      return { g: g, p: p, ic: ic, l1: l1, l2: l2 };
    }
    // the odds pill: the value, or for 1.5 s the before ← after, wider, with an info outline
    function setPill(b, was, now, same) {
      var X = b.X;
      if (same && was && now && was !== now) {
        clearTimeout(b.timer);
        var dict = root.TebyanApp && root.TebyanApp.t ? root.TebyanApp : null;
        b.pt.textContent = dict ? dict.t('chg.pair', { before: was, now: now }) : now;
        b.pt.setAttribute('direction', rtl() ? 'rtl' : 'ltr');
        b.pr.setAttribute('x', X.pill - 26); b.pr.setAttribute('width', 104);
        b.g.classList.add('fp-changed');
        b.timer = setTimeout(function () {
          b.g.classList.remove('fp-changed');
          b.pt.textContent = short(now); b.pt.removeAttribute('direction');
          b.pr.setAttribute('x', X.pill); b.pr.setAttribute('width', 52);
        }, 1500);
      } else if (!b.g.classList.contains('fp-changed')) b.pt.textContent = short(now);
    }
    // «أقل من 1%» does not fit the 52-unit pill: the pill shows it as «<1%»; the bed's name, the table and the
    // before ← after keep the full words
    function short(v) {
      var app = root.TebyanApp && root.TebyanApp.t ? root.TebyanApp : null;
      return app && v && v === app.t('tn.lt1') ? '<1%' : v;
    }

    return {
      root: svg,
      update: function (m) {
        svg.setAttribute('aria-label', m.aria);
        if (beds.length !== m.beds.length) { layout(m.beds.length); last.pills = {}; }
        // the same shift as before: a change in a bed's odds is worth showing
        var scope = m.key.split('|').pop();
        var same = last.scope === scope;
        m.beds.forEach(function (b, i) {
          var x = beds[i];
          x.g.setAttribute('aria-label', b.aria);
          var cls = 'fp-bed ' + (b.occ ? 'is-occ' : 'is-free') + ' cv-' + b.cover + (x.g.classList.contains('fp-changed') ? ' fp-changed' : '');
          x.g.setAttribute('class', cls);
          x.who.style.display = b.occ ? '' : 'none';
          x.hat.style.display = !b.occ && b.cover === 'short' ? '' : 'none';
          x.lab.textContent = b.label || '';
          x.pill.style.display = b.pill ? '' : 'none';
          // colour means coverage (QA 3/12, the clinician's read): a free bed with a nurse is covered (teal); a bed
          // with no nurse is where the shortage would land, so its odds are never green (amber under the threshold,
          // red over it); an occupied bed stays grey
          var tone = b.tone === 'warning' && b.cover === 'covered' ? 'cov' : b.cover === 'short' && b.tone === 'stable' ? 'warning' : b.tone;
          x.pill.setAttribute('class', 'fp-pill tone-' + tone);
          setPill(x, last.pills[b.n], b.pill, same);
          last.pills[b.n] = b.pill;
        });
        var seen = {};
        m.nurses.forEach(function (nu) {
          var br = brackets[nu.n] || (brackets[nu.n] = bracket(nu.n));
          seen[nu.n] = true;
          var a = beds[nu.from - 1], z = beds[nu.to - 1], X = a.X;
          var top = a.cy - 23, bot = (z.side === a.side ? z : a).cy + 23, mid = (top + bot) / 2;
          br.p.setAttribute('d', 'M' + (X.br + 9) + ' ' + top + ' H' + X.br + ' V' + bot + ' H' + (X.br + 9) + ' M' + X.br + ' ' + mid + ' H' + (X.br - 6));
          clear(br.ic); br.ic.append(nurse(X.nurse, mid, 'fp-nurse'));
          br.g.setAttribute('data-kind', nu.kind);
          br.g.setAttribute('aria-label', nu.aria);
          br.g.setAttribute('class', 'fp-br fp-br-' + nu.kind);
          br.g.style.display = '';
          // the planned or the confirmed extra nurse: its word and its id under the nurse
          var lines = nu.label || [null, null];
          br.l1.textContent = lines[0] || ''; br.l2.textContent = lines[1] || '';
          br.l1.setAttribute('x', X.nurse); br.l2.setAttribute('x', X.nurse);
          br.l1.setAttribute('y', mid + 32); br.l2.setAttribute('y', mid + 46);
          var before = last.kinds[nu.n];
          if (same && before !== nu.kind && !reduce.matches) { br.g.classList.remove('fp-draw'); void br.g.getBBox(); br.g.classList.add('fp-draw'); }
          last.kinds[nu.n] = nu.kind;
        });
        Object.keys(brackets).forEach(function (n) { if (!seen[n]) { brackets[n].g.style.display = 'none'; delete last.kinds[n]; } });
        last.scope = scope;
      }
    };
  }

  /* ---------- the key («المفتاح»), as the image: the occupied bed, the nurse's bracket, the hatched bed, the odds
     pill, the nurse station; the planned bracket only while a nurse is planned ---------- */
  function glyph(kind) {
    var svg = S('svg', { viewBox: '0 0 48 36', 'aria-hidden': 'true', focusable: 'false' }, 'fp-glyph');
    if (kind === 'occ') svg.append(rect(4, 4, 40, 28, 5, 'fp-g-occ'), person(24, 19, 'fp-who'));
    else if (kind === 'nurse' || kind === 'planned') {
      var g = S('g', null, 'fp-br fp-br-' + (kind === 'nurse' ? 'confirmed' : 'planned'));
      g.append(path('M12 3 H6 V33 H12', 'fp-br-line'), nurse(28, 18, 'fp-nurse'));
      svg.append(g);
    } else if (kind === 'short') svg.append(rect(4, 4, 40, 28, 5, 'fp-g-short'), hatch(5, 5, 38, 26, 9));
    else if (kind === 'pct') { svg.append(rect(4, 6, 40, 24, 6, 'fp-g-pct'), text(24, 23, '%', 'fp-g-pt')); }
    else {
      svg.append(path('M5 20 H43 V31 Q43 34 40 34 H8 Q5 34 5 31 Z', 'fp-line'));
      [9, 27].forEach(function (x) { svg.append(rect(x, 4, 12, 10, 1, 'fp-line'), path('M' + (x + 6) + ' 14 V20', 'fp-line')); });
    }
    return svg;
  }
  function Key(host) {
    var title = H('h3', 'fp-key-h');
    var list = H('ul', 'fp-key-list');
    var sim = H('p', 'fp-sim');
    host.append(title, list, sim);
    var sig = null;
    return {
      update: function (k) {
        title.textContent = k.title;
        var now = k.items.map(function (x) { return x.id + ':' + x.text; }).join('|');
        if (now !== sig) {
          clear(list);
          k.items.forEach(function (d) { var li = H('li'); li.append(glyph(d.id), H('span', null, d.text)); list.append(li); });
          sig = now;
        }
        sim.textContent = k.sim;
      }
    };
  }

  /* ---------- the occupancy ring (screen 1's first KPI): an arc for the share, from the server ---------- */
  function Ring(host) {
    var svg = S('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' }, 'tn-ring');
    var track = S('circle', { cx: 32, cy: 32, r: 26 }, 'tn-ring-t');
    var arc = S('circle', { cx: 32, cy: 32, r: 26, transform: 'rotate(-90 32 32)' }, 'tn-ring-a');
    svg.append(track, arc);
    host.append(svg);
    var C = 2 * Math.PI * 26;
    return {
      update: function (pct) {
        svg.style.display = typeof pct === 'number' ? '' : 'none';
        if (typeof pct !== 'number') return;
        var on = Math.max(0, Math.min(100, pct)) / 100 * C;
        arc.setAttribute('stroke-dasharray', r1(on) + ' ' + r1(C));
      }
    };
  }

  /* ---------- the 2,000 futures (screen 1): one bar per bed count with its count, the staffed beds as a dashed
     line; bars above it in tonight's level colour. Beds run low to high left to right in both languages. ---------- */
  function Hist(host, opts) {
    opts = opts || {};
    var W = opts.w || 380, Hh = opts.h || 214, L = 30, R = 4, T = 24, B = 20;
    var wrap = H('div', 'th-wrap');
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', direction: 'ltr' }, 'th-svg');
    var grid = S('g', null, 'th-grid'), bars = S('g'), labels = S('g', null, 'th-labels');
    var line = path('', 'th-staff');
    svg.append(grid, bars, line, labels);
    var tag = H('span', 'th-tag');
    wrap.append(svg, tag);
    host.append(wrap);
    var lastKey = null;
    return {
      update: function (m) {
        svg.setAttribute('aria-label', m.aria);
        var h = m.hist || { min: m.staffed, counts: [] };
        var lo = Math.min(h.min, m.staffed), hi = Math.max(h.min + h.counts.length - 1, m.staffed + 1);
        var n = hi - lo + 1, top = 1;
        h.counts.forEach(function (v) { top = Math.max(top, v); });
        var step = top > 600 ? 200 : top > 240 ? 100 : top > 80 ? 50 : 20;
        var ymax = Math.ceil(top / step) * step;
        var bw = (W - L - R) / n;
        var X = function (b) { return L + (b - lo) * bw; };
        var Y = function (v) { return T + (1 - v / ymax) * (Hh - T - B); };
        clear(grid); clear(bars); clear(labels);
        for (var v = 0; v <= ymax; v += step) {
          grid.append(path('M' + L + ' ' + r1(Y(v)) + ' H' + (W - R)));
          labels.append(text(L - 6, r1(Y(v) + 4), String(v), 'th-y', 'end'));
        }
        var fresh = lastKey !== m.key;
        for (var b = lo; b <= hi; b++) {
          var cnt = b >= h.min && b - h.min < h.counts.length ? h.counts[b - h.min] : 0;
          var x = X(b) + bw * 0.12, w = bw * 0.76, y = Y(cnt);
          var bar = rect(r1(x), r1(y), r1(w), r1(Y(0) - y), 1.5, b > m.staffed ? 'th-bar th-over lv-' + m.level : 'th-bar');
          if (fresh && !reduce.matches) bar.style.animationDelay = ((b - lo) * 18) + 'ms';
          bars.append(bar);
          labels.append(text(r1(x + w / 2), r1(y - 4), String(cnt), 'th-n'), text(r1(x + w / 2), Hh - 6, String(b), 'th-x'));
        }
        bars.setAttribute('class', fresh && !reduce.matches ? 'th-grow' : '');
        var sx = X(m.staffed + 1);
        line.setAttribute('d', 'M' + r1(sx) + ' ' + (T - 6) + ' V' + r1(Y(0)));
        tag.textContent = m.staffLabel;
        tag.style.left = r1(sx / W * 100) + '%';
        lastKey = m.key;
      }
    };
  }

  /* ---------- the demand sources (screen 1): each source's mean flows into tonight's expected beds; the total stands
     at the reading start, the sources at the other side, so it mirrors with the language. The names and numbers are
     HTML laid over the drawing, so a long name wraps inside the card instead of running off it ---------- */
  function Sankey(host) {
    var W = 300, bw = 11, GAP = 8;
    var SX = 112, TX = 198;                               // the sources' and the total's bars, from the reading end
    var box = H('div', 'sk-box');
    var svg = S('svg', { viewBox: '0 0 ' + W + ' 220', 'aria-hidden': 'true', focusable: 'false' }, 'sk-svg');
    var labs = H('div', 'sk-labs');
    box.append(svg, labs);
    host.append(box);
    function lab(cls, y, Hh, wide, lines) {
      var d = H('div', 'sk-lab ' + cls);
      d.style.top = r1(y / Hh * 100) + '%';
      d.style.width = r1(wide / W * 100) + '%';
      lines.forEach(function (l) { d.append(H('span', l[1], l[0])); });
      labs.append(d);
    }
    return {
      update: function (m) {
        clear(svg); clear(labs);
        if (!m.ok) return;
        var r = rtl(), n = m.items.length;
        var Hh = Math.max(220, n * 66 + 20);
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
        var top = 12, bottom = Hh - 8, total = m.total.value || 1;
        var tH = 130, tY = (Hh - tH) / 2, slot = (bottom - top) / n;
        var sx = r ? SX : W - SX - bw, tx = r ? TX : W - TX - bw;
        var flows = S('g', null, 'sk-flows'), nodes = S('g');
        var acc = tY;
        m.items.forEach(function (it, k) {
          var h = Math.max(4, it.value / total * tH);
          var cy = top + slot * (k + 0.5), sy = cy - h / 2;
          var ax = r ? sx + bw : sx, bx = r ? tx : tx + bw;
          var c1 = (ax + bx) / 2;
          flows.append(path('M' + r1(ax) + ' ' + r1(sy) + ' C' + r1(c1) + ' ' + r1(sy) + ' ' + r1(c1) + ' ' + r1(acc) + ' ' + r1(bx) + ' ' + r1(acc) +
            ' V' + r1(acc + h) + ' C' + r1(c1) + ' ' + r1(acc + h) + ' ' + r1(c1) + ' ' + r1(sy + h) + ' ' + r1(ax) + ' ' + r1(sy + h) + ' Z', 'sk-flow sk-' + it.id));
          nodes.append(rect(r1(sx), r1(sy), bw, r1(h), 3, 'sk-node'));
          lab('sk-src', cy, Hh, SX - GAP, [[it.k, 'sk-k'], [it.v, 'sk-v']]);
          acc += h;
        });
        nodes.append(rect(r1(tx), r1(tY), bw, tH, 3, 'sk-total'));
        lab('sk-tot', Hh / 2, Hh, W - TX - bw - GAP, [[m.total.k, 'sk-k'], [m.total.v, 'sk-tv'], [m.total.unit, 'sk-k']]);
        svg.append(flows, nodes);
      }
    };
  }

  /* ---------- the few Lucide icons Tonight needs that icons.js lacks (ISC license, as icons.js) ---------- */
  var ICONS = {
    moon: [['path', { d: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z' }]],
    sun: [['circle', { cx: 12, cy: 12, r: 4 }], ['path', { d: 'M12 2v2' }], ['path', { d: 'M12 20v2' }], ['path', { d: 'm4.93 4.93 1.41 1.41' }], ['path', { d: 'm17.66 17.66 1.41 1.41' }], ['path', { d: 'M2 12h2' }], ['path', { d: 'M20 12h2' }], ['path', { d: 'm6.34 17.66-1.41 1.41' }], ['path', { d: 'm19.07 4.93-1.41 1.41' }]],
    'arrow-down': [['path', { d: 'M12 5v14' }], ['path', { d: 'm19 12-7 7-7-7' }]],
    'arrow-right': [['path', { d: 'M5 12h14' }], ['path', { d: 'm12 5 7 7-7 7' }]],
    'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
    bed: [['path', { d: 'M2 4v16' }], ['path', { d: 'M2 8h18a2 2 0 0 1 2 2v10' }], ['path', { d: 'M2 17h20' }], ['path', { d: 'M6 8v9' }]],
    'triangle-alert': [['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }], ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
    sparkles: [['path', { d: 'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z' }]],
    calendar: [['path', { d: 'M8 2v4' }], ['path', { d: 'M16 2v4' }], ['path', { d: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z' }], ['path', { d: 'M3 10h18' }]]
  };
  function icon(name, cls) {
    var svg = S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, 'ic' + (cls ? ' ' + cls : ''));
    (ICONS[name] || (root.TebyanIcons && root.TebyanIcons[name]) || []).forEach(function (n) { svg.append(S(n[0], n[1])); });
    return svg;
  }

  /* ---------- the 72 hours on Tonight (screen 1, as the target image draws it): the P10–P90 band, the median as a
     dashed line, the beds with a nurse as a step line, the capacity as a red dashed line, now as a dot, and one
     shift's values in a tip (tonight's at first; hover moves it, a click opens the 72 hours at that shift). Time
     runs from the reading start, as in every chart and table of the console. Every value is the adapter's. ---------- */
  function sm(pts) {
    if (!pts.length) return '';
    var d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], dx = (b[0] - a[0]) / 3;
      d += ' C' + r1(a[0] + dx) + ' ' + r1(a[1]) + ' ' + r1(b[0] - dx) + ' ' + r1(b[1]) + ' ' + r1(b[0]) + ' ' + r1(b[1]);
    }
    return d;
  }
  function Line72(host, opts) {
    opts = opts || {};
    var wrap = H('div', 'l72');
    var svg = S('svg', { role: 'img', direction: 'ltr' }, 'l72-svg');
    var grid = S('g', null, 'l72-grid'), band = path('', 'l72-band'), p50 = path('', 'l72-p50'), staff = path('', 'l72-staff');
    var cap = path('', 'l72-cap'), selL = path('', 'l72-sel'), labels = S('g', null, 'l72-labels');
    var dot = S('circle', { r: 5 }, 'l72-dot');
    svg.append(grid, band, p50, staff, cap, selL, dot, labels);
    var tip = H('div', 'l72-tip'), tipT = H('b'), tip1 = H('span'), tip2 = H('span');
    tip.append(tipT, tip1, tip2);
    var nowTag = H('span', 'l72-now');
    var capTag = H('span', 'l72-cap-t');
    wrap.append(svg, capTag, nowTag, tip);
    host.append(wrap);
    var st = { m: null, g: null, k: 0 };
    function geo(m, W) {
      var Hh = opts.height || 250, T = 30, B = 44, padS = 34, padE = 10;
      var sh = m.shifts, len = sh.length > 1 ? sh[1].off - sh[0].off : 480;
      var end = sh[sh.length - 1].off + len;
      var lo = Infinity, hi = -Infinity;
      sh.forEach(function (s) { lo = Math.min(lo, s.p10, s.staffed); hi = Math.max(hi, s.p90, s.staffed); });
      if (typeof m.census === 'number') { lo = Math.min(lo, m.census); hi = Math.max(hi, m.census); }
      hi = Math.max(hi, m.capacity);
      lo = Math.max(0, Math.floor((lo - 1) / 2) * 2); hi = Math.ceil((hi + 1) / 2) * 2;
      var r = rtl();
      var X = function (t) { var x = padS + t / end * (W - padS - padE); return r ? W - x : x; };
      var Y = function (b) { return T + (hi - b) / (hi - lo) * (Hh - T - B); };
      return { X: X, Y: Y, W: W, H: Hh, T: T, B: B, lo: lo, hi: hi, len: len, end: end, rtl: r, padS: padS };
    }
    function place(k) {
      var m = st.m, g = st.g;
      if (!m || !g) return;
      st.k = k;
      var s = m.shifts[k], x = g.X(s.off + g.len / 2);
      selL.setAttribute('d', 'M' + r1(x) + ' ' + g.T + ' V' + r1(g.H - g.B));
      tipT.textContent = s.tip.title; tip1.textContent = s.tip.lines[0]; tip2.textContent = s.tip.lines[1];
      tip.setAttribute('data-level', s.level);
      // the tip sits over the line, inside the card
      var w = tip.offsetWidth || 180;
      var left = Math.max(4, Math.min(g.W - w - 4, x - w / 2));
      tip.style.left = r1(left) + 'px';
    }
    function pick(ev) {
      var g = st.g, m = st.m;
      if (!g || !m) return null;
      var r = svg.getBoundingClientRect();
      var x = (ev.clientX - r.left) / r.width * g.W, best = 0, bd = Infinity;
      m.shifts.forEach(function (s, i) { var d = Math.abs(g.X(s.off + g.len / 2) - x); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    svg.addEventListener('pointermove', function (ev) { var k = pick(ev); if (k !== null && k !== st.k) place(k); });
    svg.addEventListener('pointerleave', function () { if (st.m) place(st.m.sel); });
    svg.addEventListener('click', function (ev) { var k = pick(ev); if (k !== null && opts.onSelect) opts.onSelect(k); });
    return {
      update: function (m) {
        var W = Math.max(360, Math.round(wrap.clientWidth || host.clientWidth || 760));
        var g = geo(m, W);
        st.m = m; st.g = g;
        svg.setAttribute('viewBox', '0 0 ' + W + ' ' + g.H);
        svg.style.height = g.H + 'px';
        svg.setAttribute('aria-label', m.labels.aria);
        clear(grid); clear(labels);
        var x0 = g.X(0), x1 = g.X(g.end);
        for (var b = g.lo; b <= g.hi; b += 2) {
          grid.append(path('M' + r1(x0) + ' ' + r1(g.Y(b)) + ' H' + r1(x1)));
          labels.append(text(r1(g.rtl ? x0 + 8 : x0 - 8), r1(g.Y(b) + 4), String(b), 'l72-y', g.rtl ? 'start' : 'end'));
        }
        // x labels: each shift's start, the day over the hour
        m.shifts.forEach(function (s) {
          var x = g.X(s.off);
          grid.append(path('M' + r1(x) + ' ' + r1(g.H - g.B) + ' v5', 'l72-tick'));
          labels.append(text(r1(x), r1(g.H - g.B + 18), s.day, 'l72-x'), text(r1(x), r1(g.H - g.B + 34), s.time, 'l72-x'));
        });
        // the band and the median: a point at each shift's middle, held flat to the first start and the last end
        var mids = m.shifts.map(function (s) { return s.off + g.len / 2; });
        var pts = function (key) {
          var a = m.shifts.map(function (s, i) { return [g.X(mids[i]), g.Y(s[key])]; });
          a.unshift([g.X(m.shifts[0].off), g.Y(m.shifts[0][key])]);
          a.push([g.X(g.end), g.Y(m.shifts[m.shifts.length - 1][key])]);
          return a;
        };
        var top = pts('p90'), bot = pts('p10').reverse();
        band.setAttribute('d', sm(top) + ' ' + sm(bot).replace(/^M/, 'L') + ' Z');
        p50.setAttribute('d', sm(pts('p50')));
        var stp = [];
        m.shifts.forEach(function (s) { var y = r1(g.Y(s.staffed)); stp.push([g.X(s.off), y], [g.X(s.off + g.len), y]); });
        staff.setAttribute('d', stp.map(function (p, i) { return (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); }).join(' '));
        var cy = g.Y(m.capacity);
        cap.setAttribute('d', 'M' + r1(x0) + ' ' + r1(cy) + ' H' + r1(x1));
        capTag.textContent = m.labels.cap;
        capTag.style.top = r1(cy - 24) + 'px';
        // now: today's occupied beds at the reading start
        var hasNow = typeof m.census === 'number';
        dot.style.display = hasNow ? '' : 'none';
        nowTag.hidden = !hasNow || !m.labels.now;
        if (hasNow) {
          dot.setAttribute('cx', r1(x0)); dot.setAttribute('cy', r1(g.Y(m.census)));
          nowTag.textContent = m.labels.now || '';
          nowTag.style.top = r1(g.Y(m.census) + 10) + 'px';
        }
        place(typeof st.k === 'number' && st.key === m.key ? st.k : m.sel);
        st.key = m.key;
      },
      select: function (k) { place(k); },
      refresh: function () { if (st.m) this.update(st.m); }
    };
  }

  root.TebyanFloor = { Plan: Plan, Key: Key, Ring: Ring, Hist: Hist, Sankey: Sankey, Line72: Line72, icon: icon };
})(this);
