'use strict';
/* Charts for the console (night build §4.1, §5.1–§5.2): the 2,000-futures distribution and the fan of futures.
   They draw what the adapter hands them; the only arithmetic here turns beds and minutes into pixels.
   SVG elements are cloned from the inert kit in index.html (<template id="svg-kit">), so nothing is parsed from
   strings and no namespace has to be named. Text goes in with textContent. Motion (art direction swap §5): 250 ms
   ease-out; the futures redraw in steps of 250 ms (4 groups of 6 paths); nothing moves under prefers-reduced-motion.
   Data colours (swap §2): the shortage tail of the distribution is warning, the bars past the +1-nurse line critical. */
(function (root) {
  var doc = root.document;
  var reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var kit = null;
  var uid = 0;

  function S(tag, attrs, cls) {
    if (!kit) kit = doc.getElementById('svg-kit').content.querySelector('svg');
    var proto = tag === 'svg' ? kit : kit.querySelector(tag);
    var e = doc.importNode(proto, false);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (cls) e.setAttribute('class', cls);
    return e;
  }
  function H(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function f(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  function tween(ms, step, done) {
    if (reduce.matches || ms <= 0) { step(1); if (done) done(); return null; }
    var t0 = null, alive = true;
    function frame(ts) {
      if (!alive) return;
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / ms);
      step(ease(t));
      if (t < 1) root.requestAnimationFrame(frame); else if (done) done();
    }
    root.requestAnimationFrame(frame);
    return { stop: function () { alive = false; } };
  }
  function lerpArr(a, b, t) { return b.map(function (v, i) { var s = a && typeof a[i] === 'number' ? a[i] : v; return s + (v - s) * t; }); }

  /* ---------- the distribution of the 2,000 futures (HTML bars, so heights slide with CSS) ---------- */
  function Dist(host, opts) {
    opts = opts || {};
    var plot = H('div', 'dist-plot');
    var bars = H('div', 'bars');
    var xs = H('div', 'bar-x');
    var cap = H('div', 'dist-cap');
    plot.append(bars, xs);
    host.append(plot, cap);
    var cols = [], domain = null, lines = null, lastKey = null;

    function build(lo, hi) {
      clear(bars); clear(xs); cols = [];
      for (var b = lo; b <= hi; b++) {
        var col = H('div', 'bar-col');
        var ghost = H('div', 'bar-ghost');
        var bar = H('div', 'bar');
        ghost.style.height = '0%'; ghost.style.opacity = '0';
        bar.style.height = '0%';
        bar.style.transitionDelay = ((b - lo) * 22) + 'ms';
        col.append(ghost, bar);
        bars.append(col);
        xs.append(H('span', null, String(b)));
        cols.push({ bed: b, ghost: ghost, bar: bar });
      }
      lines = {
        staff: H('div', 'vline staff'), plus1: H('div', 'vline plus1'),
        staffT: H('div', 'vlabel staff'), plus1T: H('div', 'vlabel plus1'), tailT: H('div', 'vlabel tail')
      };
      [lines.staffT, lines.plus1T, lines.tailT].forEach(function (x) { x.dir = 'auto'; });
      bars.append(lines.staff, lines.plus1, lines.staffT, lines.plus1T, lines.tailT);
      domain = [lo, hi];
    }
    function countAt(h, b) {
      if (!h) return 0;
      var i = b - h.min;
      return i >= 0 && i < h.counts.length ? h.counts[i] : 0;
    }
    function maxOf(h) { return h ? h.min + h.counts.length - 1 : -Infinity; }
    function minOf(h) { return h ? h.min : Infinity; }
    return {
      update: function (m) {
        var lo = Math.min(minOf(m.hist), minOf(m.prevHist), m.staffed - 8);
        var hi = Math.max(maxOf(m.hist), maxOf(m.prevHist), m.capacity + 5, m.plus1 + 2);
        lo = Math.max(0, lo);
        if (!domain || domain[0] !== lo || domain[1] !== hi) build(lo, hi);
        var top = 1;
        cols.forEach(function (c) { top = Math.max(top, countAt(m.hist, c.bed), countAt(m.prevHist, c.bed)); });
        var n = cols.length;
        cols.forEach(function (c) {
          var now = countAt(m.hist, c.bed), was = countAt(m.prevHist, c.bed);
          c.bar.style.height = now ? Math.max(0.9, now / top * 100).toFixed(2) + '%' : '0%';
          c.bar.classList.toggle('over', c.bed > m.staffed && c.bed <= m.plus1);
          c.bar.classList.toggle('crit', c.bed > m.plus1);
          c.bar.title = c.bed + ' · ' + now;
          c.ghost.style.height = was ? Math.max(0.9, was / top * 100).toFixed(2) + '%' : '0%';
          c.ghost.style.opacity = m.prevHist ? '1' : '0';
        });
        // The line sits on the right edge of its bed's bar (the bars run left to right, low to high, in both languages).
        var at = function (beds) { return ((beds - domain[0] + 1) / n * 100).toFixed(3); };
        var s = at(m.staffed), p = at(m.plus1);
        lines.staff.style.left = s + '%';
        lines.plus1.style.left = p + '%';
        lines.plus1.hidden = lines.plus1T.hidden = m.plus1 === m.staffed;
        lines.staffT.textContent = opts.compact ? String(m.staffed) : m.staffLabel;
        lines.staffT.style.right = 'calc(' + (100 - s) + '% + 10px)';
        lines.staffT.style.left = 'auto';
        lines.plus1T.textContent = opts.compact ? String(m.plus1) : m.plus1Label;
        lines.plus1T.style.left = 'calc(' + p + '% + 8px)';
        lines.tailT.textContent = m.tail;
        lines.tailT.hidden = !!opts.compact;
        // the tail label sits inside the panel, on the far edge of the tail (swap §8: it was clipped there)
        lines.tailT.style.left = 'auto';
        cap.textContent = m.cap;
        if (lastKey !== m.key) { lines.tailT.classList.remove('roll'); void lines.tailT.offsetWidth; lines.tailT.classList.add('roll'); }
        lastKey = m.key;
      }
    };
  }

  /* ---------- the fan of futures over the 72 hours ---------- */
  function smooth(pts) {
    if (!pts.length) return '';
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], dx = (b[0] - a[0]) / 3;
      d += ' C' + f(a[0] + dx) + ' ' + f(a[1]) + ' ' + f(b[0] - dx) + ' ' + f(b[1]) + ' ' + f(b[0]) + ' ' + f(b[1]);
    }
    return d;
  }
  function poly(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); }).join(' '); }

  function Fan(host, opts) {
    opts = opts || {};
    var id = 'fan' + (++uid);
    var wrap = H('div', 'fan');
    var svg = S('svg', { role: 'img', preserveAspectRatio: 'none' });
    var lead = S('rect', null, 'f-lead');
    var sel = S('rect', null, 'f-sel');
    var grid = S('g');
    var paths = S('g', null, 'f-paths');
    var band = S('path', null, 'f-band');
    var edgeHi = S('path', null, 'f-edge'), edgeLo = S('path', null, 'f-edge');
    var prev = S('path', null, 'f-prev');
    var staff = S('path', null, 'f-staff');
    var cap = S('path', null, 'f-cap');
    var p80 = S('path', null, 'f-p80');
    var now = S('path', null, 'f-now');
    var labels = S('g');
    svg.append(lead, sel, grid, paths, band, edgeHi, edgeLo, prev, staff, cap, p80, now, labels);
    // Fix plan §7 (opts.days): today's span shaded behind everything, and a line and a label where each day starts
    var today = opts.days ? S('rect', null, 'f-today') : null;
    if (today) svg.insertBefore(today, sel);
    var cols = H('div', 'fan-cols');
    var scrub = opts.scrub ? H('div', 'scrub') : null;
    wrap.append(svg);
    if (scrub) wrap.append(scrub);
    wrap.append(cols);
    host.append(wrap);

    var state = { geo: null, key: null, sel: 0, model: null, anim: null, width: 0 };
    var knob = null;
    if (scrub) {
      scrub.append(H('div', 'scrub-track'));
      knob = H('div', 'scrub-knob');
      knob.tabIndex = 0;
      knob.setAttribute('role', 'slider');
      knob.setAttribute('aria-valuemin', '0');
      scrub.append(knob);
      var pick = function (ev) {
        var r = scrub.getBoundingClientRect();
        var x = ev.clientX - r.left;
        if (doc.documentElement.dir === 'rtl') x = r.width - x;
        var g = state.geo;
        if (!g) return;
        var t = x / r.width * g.T;
        var best = 0, bd = Infinity;
        g.mid.forEach(function (m, i) { var d = Math.abs(m - t); if (d < bd) { bd = d; best = i; } });
        if (opts.onSelect) opts.onSelect(best);
      };
      scrub.addEventListener('pointerdown', function (ev) { scrub.setPointerCapture(ev.pointerId); pick(ev); knob.focus({ preventScroll: true }); });
      scrub.addEventListener('pointermove', function (ev) { if (ev.buttons) pick(ev); });
      knob.addEventListener('keydown', function (ev) {
        var rtl = doc.documentElement.dir === 'rtl';
        var later = rtl ? 'ArrowLeft' : 'ArrowRight', sooner = rtl ? 'ArrowRight' : 'ArrowLeft';
        var n = state.model ? state.model.shifts.length : 9, k = state.sel;
        if (ev.key === later || ev.key === 'ArrowUp') k = Math.min(n - 1, k + 1);
        else if (ev.key === sooner || ev.key === 'ArrowDown') k = Math.max(0, k - 1);
        else if (ev.key === 'Home') k = 0;
        else if (ev.key === 'End') k = n - 1;
        else return;
        ev.preventDefault();
        if (opts.onSelect) opts.onSelect(k);
      });
    }

    function geometry(m, width) {
      var hgt = opts.height || 220, padT = 18, padB = 24;
      var S0 = m.shifts;
      var len = S0.length > 1 ? S0[1].off - S0[0].off : 480;
      var T = S0[S0.length - 1].off + len;
      var lo = Infinity, hi = -Infinity;
      S0.forEach(function (s, i) {
        lo = Math.min(lo, s.p10, s.staffed); hi = Math.max(hi, s.p90, s.staffed);
        if (m.prev) { lo = Math.min(lo, m.prev[i]); hi = Math.max(hi, m.prev[i]); }
      });
      (m.paths || []).concat(m.prevPaths || []).forEach(function (p) { p.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); });
      hi = Math.max(hi, m.capacity) + 1; lo = Math.max(0, lo - 1);
      var rtl = doc.documentElement.dir === 'rtl';
      var X = function (t) { var x = t / T * width; return rtl ? width - x : x; };
      var Y = function (b) { return padT + (hi - b) / (hi - lo) * (hgt - padT - padB); };
      var mid = S0.map(function (s) { return s.off + len / 2; });
      return { X: X, Y: Y, T: T, len: len, lo: lo, hi: hi, h: hgt, w: width, mid: mid, rtl: rtl, padB: padB };
    }

    function series(m, g) {
      return {
        p10: m.shifts.map(function (s) { return s.p10; }), p90: m.shifts.map(function (s) { return s.p90; }),
        p80: m.shifts.map(function (s) { return s.p80; }), prev: m.prev, staff: m.shifts.map(function (s) { return s.staffed; })
      };
    }
    function drawLines(m, g, v) {
      var at = function (arr) { return g.mid.map(function (t, i) { return [g.X(t), g.Y(arr[i])]; }); };
      var top = at(v.p90), bottom = at(v.p10).reverse();
      var low = smooth(bottom).replace(/^M/, 'L');
      band.setAttribute('d', smooth(top) + ' ' + low + ' Z');
      edgeHi.setAttribute('d', smooth(top));
      edgeLo.setAttribute('d', smooth(at(v.p10)));
      p80.setAttribute('d', smooth(at(v.p80)));
      prev.setAttribute('d', v.prev ? smooth(at(v.prev)) : '');
      var st = [];
      m.shifts.forEach(function (s, i) {
        var y = g.Y(v.staff[i]);
        st.push([g.X(s.off), y], [g.X(s.off + g.len), y]);
      });
      staff.setAttribute('d', poly(st));
    }
    function drawPaths(m, g, animate) {
      var list = m.paths || [];
      var old = paths;
      var fresh = S('g', null, 'f-paths' + (animate ? ' draw' : ''));
      list.forEach(function (p, k) {
        var e = S('path', { d: poly(g.mid.map(function (t, i) { return [g.X(t), g.Y(p[i])]; })), pathLength: '1' });
        if (animate) e.style.animationDelay = (Math.floor(k / 6) * 250) + 'ms';
        fresh.append(e);
      });
      svg.insertBefore(fresh, band);
      if (old && old.parentNode) {
        if (animate && !reduce.matches) {
          old.setAttribute('class', 'f-paths old');
          setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 300);
        } else old.parentNode.removeChild(old);
      }
      paths = fresh;
    }
    function drawFrame(m, g) {
      svg.setAttribute('viewBox', '0 0 ' + g.w + ' ' + g.h);
      svg.setAttribute('aria-label', m.labels.aria);
      svg.style.height = g.h + 'px';
      var x0 = g.X(0), x1 = g.X(m.shifts[0].off);
      lead.setAttribute('x', f(Math.min(x0, x1))); lead.setAttribute('width', f(Math.abs(x1 - x0)));
      lead.setAttribute('y', '0'); lead.setAttribute('height', String(g.h - g.padB));
      now.setAttribute('d', 'M' + f(x0 + (g.rtl ? -1 : 1)) + ' 4 V' + f(g.h - g.padB));
      cap.setAttribute('d', 'M' + f(x1) + ' ' + f(g.Y(m.capacity)) + ' H' + f(g.X(g.T)));
      clear(grid); clear(labels);
      for (var b = Math.ceil(g.lo / 5) * 5; b <= g.hi; b += 5) {
        if (b === m.capacity) continue;
        grid.append(S('path', { d: 'M' + f(x1) + ' ' + f(g.Y(b)) + ' H' + f(g.X(g.T)) }, 'f-grid'));
        var yl = S('text', { x: f(g.rtl ? x1 - 6 : x1 + 6), y: f(g.Y(b) + 4), 'text-anchor': g.rtl ? 'end' : 'start' }, 'f-y-t');
        yl.textContent = String(b);
        labels.append(yl);
      }
      var ct = S('text', { x: f(g.rtl ? x1 - 6 : x1 + 6), y: f(g.Y(m.capacity) + 4), 'text-anchor': g.rtl ? 'end' : 'start' }, 'f-cap-t');
      ct.textContent = m.labels.cap;
      labels.append(ct);
      if (today && m.days && m.days.length) drawDays(m, g);
    }
    // Today's span runs from now to the start of the next day; every later day starts with a thin line and its name.
    function drawDays(m, g) {
      var next = null;
      m.days.forEach(function (d, i) { if (next === null && i > 0 && !d.today) next = d.off; });
      var a = g.X(0), b = g.X(next === null ? g.T : next);
      var hasToday = m.days.some(function (d) { return d.today; });
      today.setAttribute('x', f(Math.min(a, b))); today.setAttribute('width', hasToday ? f(Math.abs(b - a)) : '0');
      today.setAttribute('y', '0'); today.setAttribute('height', String(g.h - g.padB));
      m.days.forEach(function (d, i) {
        var x = g.X(i ? d.off : 0);
        if (i) grid.append(S('path', { d: 'M' + f(x) + ' 0 V' + f(g.h - g.padB) }, 'f-day'));
        var t = S('text', { x: f(g.rtl ? x - 6 : x + 6), y: '12', 'text-anchor': 'start' }, 'f-day-t' + (d.today ? ' is-today' : ''));
        t.textContent = d.label;
        labels.append(t);
      });
    }
    function drawSel(g, k) {
      var s = state.model.shifts[k];
      var a = g.X(s.off), b = g.X(s.off + g.len);
      sel.setAttribute('x', f(Math.min(a, b))); sel.setAttribute('width', f(Math.abs(b - a)));
      sel.setAttribute('y', '0'); sel.setAttribute('height', String(g.h - g.padB));
      Array.prototype.forEach.call(cols.children, function (c, i) { c.setAttribute('aria-selected', String(i === k)); });
      if (knob) {
        var pctAt = (g.mid[k] / g.T * 100).toFixed(2);
        knob.style.insetInlineStart = pctAt + '%';
        knob.setAttribute('aria-valuemax', String(state.model.shifts.length - 1));
        knob.setAttribute('aria-valuenow', String(k));
        knob.setAttribute('aria-valuetext', state.model.shifts[k].when);
      }
    }
    function drawCols(m, g) {
      clear(cols);
      var place = function (e, t0, t1) {
        var a = g.X(t0) / g.w * 100, b = g.X(t1) / g.w * 100;
        e.style.left = Math.min(a, b).toFixed(3) + '%';
        e.style.width = Math.abs(b - a).toFixed(3) + '%';
      };
      m.shifts.forEach(function (s, i) {
        var c = H('button', 'fan-col' + (s.short ? ' short' : '') + (s.today ? ' today' : ''));
        c.type = 'button';
        c.setAttribute('aria-selected', 'false');
        place(c, s.off, s.off + g.len);
        var p = H('span', 'pill lv-' + s.level, s.pct);
        p.dir = 'ltr';
        var need = H('span', 'need');
        if (opts.segs) opts.segs(need, s.need);
        c.append(p, need, H('span', 'when' + (s.tonight ? ' is-tonight' : ''), s.when));
        c.addEventListener('click', function () { if (opts.onSelect) opts.onSelect(i); });
        cols.append(c);
      });
    }
    function drawTicks(m, g) {
      var len = function (t) { try { return t.getComputedTextLength(); } catch (e) { return 0; } };
      var nowLen = 0;
      for (var h = 0; h <= g.T / 60; h += 8) {
        var x = g.X(h * 60);
        grid.append(S('path', { d: 'M' + f(x) + ' ' + f(g.h - g.padB) + ' v5' }, 'f-tick'));
        var tl = S('text', { x: f(x), y: f(g.h - 2), 'text-anchor': h === 0 ? 'start' : 'middle' }, 'f-axis-t');
        tl.textContent = h ? (opts.tick ? opts.tick(h) : '+' + h) : m.labels.now;
        labels.append(tl);
        // the first hour's label steps aside (its tick stays) when the «now» label already reaches it
        if (h === 0) nowLen = len(tl);
        else if (h === 8 && nowLen && Math.abs(x - g.X(0)) < nowLen + len(tl) / 2 + 8) labels.removeChild(tl);
      }
    }

    return {
      update: function (m, k) {
        var width = Math.max(320, Math.round(wrap.clientWidth || host.clientWidth || 960));
        var g = geometry(m, width);
        var changed = state.key !== null && state.key !== m.key;
        var resized = width !== state.width;
        state.model = m;
        if (state.anim) { state.anim.stop(); state.anim = null; }
        drawFrame(m, g);
        var v1 = series(m, g);
        if (changed && state.v) {
          var v0 = state.v;
          state.anim = tween(250, function (t) {
            drawLines(m, g, {
              p10: lerpArr(v0.p10, v1.p10, t), p90: lerpArr(v0.p90, v1.p90, t), p80: lerpArr(v0.p80, v1.p80, t),
              prev: v1.prev ? lerpArr(v0.p80, v1.prev, 1) : null, staff: lerpArr(v0.staff, v1.staff, t)
            });
          });
        } else drawLines(m, g, v1);
        if (changed || state.key === null || resized) drawPaths(m, g, changed || state.key === null);
        drawCols(m, g);
        drawTicks(m, g);
        state.sel = k;
        drawSel(g, k);
        state.geo = g; state.v = v1; state.key = m.key; state.width = width;
      },
      select: function (k) { if (state.geo && state.model) { state.sel = k; drawSel(state.geo, k); } },
      refresh: function () { if (state.model) { state.key = state.key; this.update(state.model, state.sel); } }
    };
  }

  root.TebyanCharts = { S: S, Dist: Dist, Fan: Fan, tween: tween };

  /* ---------- v10 «توقع الليلة»: the 2,000 nights, built in front of the viewer ----------
     The same drawing as the tonight histogram (one bar per bed count with its count, the beds tonight's nurses cover
     as a dashed line, the bars past it in the night's level colour; beds low to high, left to right, in both
     languages), but its bars persist, so it can move:
       pour(m, o)        every column grows from 0 to its count, low beds first, the columns past the line taking
                         the shortfall colour as they fill (the 2,000 nights being counted);
       morph(from, m, o) from the forecast shown last to the new one: the columns slide and grow to their new heights,
                         the line moves to its new bed;
       update(m)         the forecast at rest (an animation in flight finishes on the newest m).
     o = { delay, ms, onFrame(p), onDone() }; p.over (pour) is the share of the nights past the line counted so far,
     p.t (morph) the eased time. At rest every count drawn is the adapter's; the frames in between are only the way
     there, and the last frame is always the forecast at rest. Under prefers-reduced-motion nothing moves. */
  function Pour(host, opts) {
    opts = opts || {};
    var W = opts.w || 380, Hh = opts.h || 214, L = 30, R = 4, T = 24, B = 20;
    var wrap = H('div', 'th-wrap th-pour');
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', direction: 'ltr' }, 'th-svg');
    var grid = S('g', null, 'th-grid'), ylab = S('g', null, 'th-labels'), bars = S('g', null, 'th-bars'), labs = S('g', null, 'th-labels');
    var line = S('path', { d: '' }, 'th-staff');
    svg.append(grid, ylab, bars, line, labs);
    var tag = H('span', 'th-tag');
    wrap.append(svg, tag);
    host.append(wrap);
    var cols = {}, anim = null, model = null, gridKey = null;
    function r1(x) { return Math.round(x * 10) / 10; }
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    // the forecast's own shape: its beds, its counts, the axis top (the same rounding as the tonight histogram)
    function shape(m) {
      var h = m.hist || { min: m.staffed, counts: [] };
      var lo = Math.min(h.min, m.staffed), hi = Math.max(h.min + h.counts.length - 1, m.staffed + 1);
      var top = 1, c = {};
      for (var b = lo; b <= hi; b++) {
        var v = b >= h.min && b - h.min < h.counts.length ? h.counts[b - h.min] : 0;
        c[b] = v; top = Math.max(top, v);
      }
      var step = top > 600 ? 200 : top > 240 ? 100 : top > 80 ? 50 : 20;
      return { lo: lo, hi: hi, counts: c, ymax: Math.ceil(top / step) * step, step: step, staffed: m.staffed, level: m.level };
    }
    function col(b) {
      if (!cols[b]) {
        cols[b] = { bar: S('rect', { rx: 1.5, ry: 1.5 }, 'th-bar'), n: S('text', { 'text-anchor': 'middle' }, 'th-n'), x: S('text', { 'text-anchor': 'middle' }, 'th-x') };
        bars.append(cols[b].bar); labs.append(cols[b].n, cols[b].x);
      }
      return cols[b];
    }
    // one frame: f = { lo, hi, ymax, step, staffed, beds: [b], val(b), lit(b), level }
    function frame(f) {
      var n = f.hi - f.lo + 1, bw = (W - L - R) / n;
      var X = function (b) { return L + (b - f.lo) * bw; };
      var Y = function (v) { return T + (1 - v / f.ymax) * (Hh - T - B); };
      var gk = r1(f.ymax) + '|' + f.step;
      if (gk !== gridKey) {
        clear(grid); clear(ylab);
        for (var v = 0; v <= f.ymax + 0.01; v += f.step) {
          grid.append(S('path', { d: 'M' + L + ' ' + r1(Y(v)) + ' H' + (W - R) }));
          var yt = S('text', { x: L - 6, y: r1(Y(v) + 4), 'text-anchor': 'end' }, 'th-y'); yt.textContent = String(v); ylab.append(yt);
        }
        gridKey = gk;
      }
      var on = {};
      f.beds.forEach(function (b) {
        var c = col(b), val = Math.max(0, f.val(b)), w = bw * 0.76, x = X(b) + bw * 0.12, y = Y(val);
        // a column sliding out of the plot fades as it leaves
        var vis = Math.min(clamp((x + w - L) / w), clamp((W - R - x) / w));
        on[b] = true;
        c.bar.setAttribute('x', r1(x)); c.bar.setAttribute('y', r1(y));
        c.bar.setAttribute('width', r1(w)); c.bar.setAttribute('height', r1(Math.max(0, Y(0) - y)));
        c.bar.setAttribute('class', f.lit(b) ? 'th-bar th-over lv-' + f.level : 'th-bar');
        c.n.setAttribute('x', r1(x + w / 2)); c.n.setAttribute('y', r1(y - 4)); c.n.textContent = String(Math.round(val));
        c.x.setAttribute('x', r1(x + w / 2)); c.x.setAttribute('y', Hh - 6); c.x.textContent = String(b);
        [c.bar, c.n, c.x].forEach(function (e) { e.style.display = vis > 0 ? '' : 'none'; e.style.opacity = vis < 1 ? String(r1(vis)) : ''; });
      });
      Object.keys(cols).forEach(function (b) { if (!on[b]) [cols[b].bar, cols[b].n, cols[b].x].forEach(function (e) { e.style.display = 'none'; }); });
      var sx = X(f.staffed + 1);
      line.setAttribute('d', 'M' + r1(sx) + ' ' + (T - 6) + ' V' + r1(Y(0)));
      tag.style.left = r1(sx / W * 100) + '%';
    }
    function range(lo, hi) { var a = []; for (var b = lo; b <= hi; b++) a.push(b); return a; }
    function rest(m) {
      var s = shape(m);
      frame({ lo: s.lo, hi: s.hi, ymax: s.ymax, step: s.step, staffed: s.staffed, beds: range(s.lo, s.hi), level: s.level,
        val: function (b) { return s.counts[b] || 0; }, lit: function (b) { return b > s.staffed; } });
      tag.textContent = m.staffLabel;
    }
    function stop() { if (anim) { anim.stop(); anim = null; } }
    // the clock: o.delay ms holding the first frame, then o.ms of motion; the last frame is the forecast at rest
    function run(o, step) {
      var alive = true, t0 = null;
      var me = { stop: function () { alive = false; } };
      function fr(ts) {
        if (!alive) return;
        if (t0 === null) t0 = ts + (o.delay || 0);
        var u = ts < t0 ? 0 : Math.min(1, (ts - t0) / (o.ms || 2000));
        step(u);
        if (u < 1) root.requestAnimationFrame(fr);
        else { alive = false; if (anim === me) anim = null; rest(model); if (o.onDone) o.onDone(); }
      }
      root.requestAnimationFrame(fr);
      return me;
    }
    function still(m, o, p) { model = m; rest(m); if (o.onFrame) o.onFrame(p); if (o.onDone) o.onDone(); }
    return {
      update: function (m) {
        svg.setAttribute('aria-label', m.aria);
        model = m;
        if (!anim) rest(m);
      },
      pour: function (m, o) {
        o = o || {};
        stop();
        svg.setAttribute('aria-label', m.aria);
        if (reduce.matches) return still(m, o, { over: 1, all: 1 });
        model = m;
        var s = shape(m), n = s.hi - s.lo + 1, spread = 0.5, beds = range(s.lo, s.hi);
        var tOver = 0, tAll = 0;
        beds.forEach(function (b) { tAll += s.counts[b]; if (b > s.staffed) tOver += s.counts[b]; });
        var at = function (b, u) { var k = clamp((u - (n > 1 ? (b - s.lo) / (n - 1) * spread : 0)) / (1 - spread)); return 1 - Math.pow(1 - k, 3); };
        tag.textContent = m.staffLabel;
        var draw = function (u) {
          var over = 0, all = 0;
          frame({ lo: s.lo, hi: s.hi, ymax: s.ymax, step: s.step, staffed: s.staffed, beds: beds, level: s.level,
            val: function (b) { var v = s.counts[b] * at(b, u); all += v; if (b > s.staffed) over += v; return v; },
            lit: function (b) { return b > s.staffed && at(b, u) > 0.3; } });
          if (o.onFrame) o.onFrame({ over: tOver ? over / tOver : u, all: tAll ? all / tAll : u, u: u });
        };
        draw(0);
        anim = run(o, draw);
      },
      morph: function (from, m, o) {
        o = o || {};
        stop();
        svg.setAttribute('aria-label', m.aria);
        if (reduce.matches || !from) return still(m, o, { t: 1 });
        model = m;
        var a = shape(from), z = shape(m), beds = range(Math.min(a.lo, z.lo), Math.max(a.hi, z.hi));
        var draw = function (u) {
          var t = inOut(u), stf = lerp(a.staffed, z.staffed, t);
          frame({ lo: lerp(a.lo, z.lo, t), hi: lerp(a.hi, z.hi, t), ymax: lerp(a.ymax, z.ymax, t), step: t < 0.5 ? a.step : z.step,
            staffed: stf, beds: beds, level: t < 0.5 ? a.level : z.level,
            val: function (b) { return lerp(a.counts[b] || 0, z.counts[b] || 0, t); }, lit: function (b) { return b > stf; } });
          tag.textContent = t < 0.5 ? from.staffLabel : m.staffLabel;
          if (o.onFrame) o.onFrame({ t: t, u: u });
        };
        draw(0);
        anim = run(o, draw);
      },
      busy: function () { return !!anim; }
    };
  }
  root.TebyanCharts.Pour = Pour;
})(this);
