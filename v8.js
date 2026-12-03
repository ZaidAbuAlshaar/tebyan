'use strict';
/* v8 (3/12): the calm redesign's shared pieces. A page's hero (a photo with the page's one-sentence answer on its dark
   side, labelled «صورة توضيحية» because the photos are generated), the sky tint of a shift by its hour, a count-up for
   numbers that change, and a signed number that stays one LTR run. Words come from i18n (v8.*), never from here. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el;
  var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hero(parent, { photo: 'tonight' | 'whatif' | 'ems', kicker, title, sub, tone, chips: [text], caption })
  // Returns { root, title, sub, chips, side } so a page can refresh the words in place.
  function hero(parent, o) {
    var r = el('section', 'v8-hero' + (o.tone ? ' tone-' + o.tone : ''));
    var img = el('img', 'v8-hero-img'); img.src = 'media/hero-' + o.photo + '.jpg'; img.alt = ''; img.decoding = 'async';
    var shade = el('div', 'v8-hero-shade');
    var body = el('div', 'v8-hero-body');
    var k = el('p', 'v8-hero-k', o.kicker || '');
    var t = el('h1', 'v8-hero-t', o.title || '');
    var s = el('p', 'v8-hero-s', o.sub || '');
    var chips = el('div', 'v8-hero-chips');
    (o.chips || []).forEach(function (c) { chips.append(el('span', 'v8-chip', c)); });
    var side = el('div', 'v8-hero-side');
    body.append(k, t, s, chips);
    var cap = el('span', 'v8-hero-cap', o.caption || '');
    r.append(img, shade, body, side, cap);
    if (parent) parent.append(r);
    return { root: r, kicker: k, title: t, sub: s, chips: chips, side: side, cap: cap };
  }

  // The sky behind a shift, by its start hour: morning (07), afternoon (15), night (23).
  function sky(hour) { hour = Number(hour); return hour >= 21 || hour < 5 ? 'sky-night' : hour >= 13 ? 'sky-noon' : 'sky-morning'; }

  // A number with its sign that stays one LTR run: «−2», «+1», «0».
  function signed(n) {
    var s = n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
    return h.ltr(s);
  }

  // Count a number up (or down) to its value in place; the final text is always the exact value given.
  function count(e, to, fmt) {
    fmt = fmt || String;
    var had = e.getAttribute('data-v');
    var from = Number(had);
    e.setAttribute('data-v', String(to));
    if (reduce || had === null || !isFinite(from) || from === to || typeof to !== 'number') { h.txt(e, fmt(to)); return; }
    var t0 = null, dur = 600, token = {};
    e._v8count = token;
    function step(ts) {
      if (e._v8count !== token) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      h.txt(e, k < 1 ? fmt(Math.round(from + (to - from) * ease)) : fmt(to));
      if (k < 1) root.requestAnimationFrame(step);
    }
    root.requestAnimationFrame(step);
  }

  // Stagger an entrance: each child fades up 8px, 40ms apart (CSS does the motion; this only sets the order).
  function stagger(parent) {
    if (reduce || !parent) return;
    Array.prototype.forEach.call(parent.children, function (c, i) { c.style.setProperty('--i', String(i)); c.classList.add('v8-in'); });
  }

  root.TebyanV8 = { hero: hero, sky: sky, signed: signed, count: count, stagger: stagger, reduce: reduce };
})(this);
