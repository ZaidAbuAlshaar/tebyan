'use strict';
/* إدارة الأسرّة (night build §5.7, fix plan of Wed 2/12 §5 and §7; work contract §4 B2; v8 calm redesign 3/12): الشبكة and النقلات.
   - الشبكة (network, the beds home): v8 opens on the real map of Amman (map-data.js, media/amman.webp): a pin per
     hospital with its free staffed beds at P80 at the chosen time (now, +24, +48, +72 h), coloured by band; the chosen
     or proposed hospital's real road route from Al Bashir with its drive time; beside it the transfer proposal
     (موافقة/رفض, «لا نقل بدون موافقة · الاقتراح ليس حجزًا») and the hospitals by real drive time. Locations, roads and
     drive times are real; bed numbers are the server's simulation, and the page says both. Under the map, the full
     table (each hospital × now, +24, +48, +72 h, sortable, with the arrow between the proposal's two cells), then the
     same hospitals as small charts, folded.
   - النقلات (transfers): each transfer with its stages (مقترح ← بانتظار قبول المستشفى المستقبل ← مقبول ومحجوز ←
     بانتظار النقل ← غادر ← وصل ← مكتمل / ملغى), its history and its next action; the receiving hospital's steps are
     simulated and say so; the census changes only at «غادر», before that the effect is «مشروط بالتنفيذ».
   Numbers come from /state (rows from TebyanNB in pages-beds.js); the arithmetic here only places pixels. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  var S = function (t, a, c) { return root.TebyanCharts.S(t, a, c); };
  function H() { return h.H(); }
  function NB() { return root.TebyanNB; }
  function C() { return root.TebyanAdapter.ctx(H().dict()); }
  function f(n) { return n.toFixed(1); }
  var sortBy = { key: 'list', dir: 1 };     // the server's order (this ICU first); a column header sorts by it

  /* The bed manager's /state has no forecast (contract §3.3): the network page is ready when the feed runs. */
  function netGate(vm, st) { return vm && vm.cut && st && st.feed && st.feed.connected ? { ready: true } : vm; }

  /* ---------- one hospital as a small chart: P10–P80 band, the P50 line with its values, a numeric axis ---------- */
  function chart(row, scale, c) {
    var W = 300, Hh = 150, padX = 34, top = 18, bottom = 26, n = row.cells.length;
    var rtl = document.documentElement.dir === 'rtl';
    var X = function (i) { var x = padX + i / (n - 1) * (W - 2 * padX); return rtl ? W - x : x; };
    var Y = function (v) { return top + (scale.hi - v) / (scale.hi - scale.lo) * (Hh - top - bottom); };
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': aria(row, c) }, 'nb-chart');
    // the numeric axis: the lowest value, 0, the middle and the top, as whole beds
    var ticks = [scale.lo, 0, Math.round(scale.hi / 2), scale.hi].filter(function (v, i, a) { return a.indexOf(v) === i; });
    ticks.forEach(function (v) {
      svg.append(S('path', { d: 'M' + f(X(0)) + ' ' + f(Y(v)) + ' L' + f(X(n - 1)) + ' ' + f(Y(v)) }, v === 0 ? 'nb-c-zero' : 'nb-c-grid'));
      var t = S('text', { x: f(rtl ? W - 4 : 4), y: f(Y(v) + 4), 'text-anchor': rtl ? 'end' : 'start', direction: 'ltr' }, 'nb-c-y');
      t.textContent = v < 0 ? '−' + (-v) : String(v);
      svg.append(t);
    });
    var up = row.cells.map(function (x, i) { return f(X(i)) + ' ' + f(Y(x.p10)); });
    var dn = row.cells.map(function (x, i) { return f(X(i)) + ' ' + f(Y(x.p80)); }).reverse();
    svg.append(S('path', { d: 'M' + up.join(' L') + ' L' + dn.join(' L') + ' Z' }, 'm-band'));
    svg.append(S('path', { d: 'M' + up.join(' L') }, 'm-edge'), S('path', { d: 'M' + row.cells.map(function (x, i) { return f(X(i)) + ' ' + f(Y(x.p80)); }).join(' L') }, 'm-edge'));
    svg.append(S('path', { d: 'M' + row.cells.map(function (x, i) { return f(X(i)) + ' ' + f(Y(x.p50)); }).join(' L') }, 'm-p50'));
    row.cells.forEach(function (x, i) {
      svg.append(S('circle', { cx: f(X(i)), cy: f(Y(x.p50)), r: '3.5' }, 'm-dot'));
      var v = S('text', { x: f(X(i)), y: f(Y(x.p50) - 8), 'text-anchor': 'middle' }, 'nb-c-v');
      v.textContent = x.p50Text;
      svg.append(v);
      var l = S('text', { x: f(X(i)), y: f(Hh - 6), 'text-anchor': 'middle' }, 'nb-c-x');
      l.textContent = i === 0 ? c.T('nb.net.x.now') : c.T('nb.net.x.h', { h: i * 24 });
      svg.append(l);
    });
    return svg;
  }
  function aria(row, c) {
    return row.name + ': ' + row.cells.map(function (x) { return x.label + ' ' + x.p50Text + (x.key === 'now' ? '' : ' (' + x.range.replace(/[⁦⁩]/g, '') + ')'); }).join('؛ ');
  }

  function sortHead(key, text, c, rerender) {
    var b = el('button', 'nb-sort', text); b.type = 'button';
    b.setAttribute('data-k', 'sort:' + key);
    if (sortBy.key === key) b.append(el('span', 'nb-sort-i', sortBy.dir > 0 ? '▾' : '▴'));
    b.addEventListener('click', function () { sortBy = { key: key, dir: sortBy.key === key ? -sortBy.dir : 1 }; rerender(); });
    return b;
  }

  /* Screen 4: each hospital × now, +24, +48, +72 h; each cell the free staffed beds at P80 and «لا سرير X%», tinted by
     its band. The proposal's two cells are outlined and joined by an arrow. Time runs in the reading direction. */
  function netMatrixTable(m, c, rerender) {
    var wrap = el('div', 'nb-tw');
    wrap.setAttribute('data-film', 'net-table');
    var inner = el('div', 'nb-mxw');
    var t = el('table', 'nb-mx nb-netmx'), thead = el('thead'), hr = el('tr'), tb = el('tbody');
    var th = function (node, cls, sort) { var x = el('th', cls || null); x.scope = 'col'; x.append(node); if (sort) x.setAttribute('aria-sort', sort); hr.append(x); };
    var sorted = function (k) { return sortBy.key === k ? ((sortBy.dir > 0) === (k !== 'travel') ? 'descending' : 'ascending') : null; };
    th(document.createTextNode(c.T('nb.net.h.hosp')), 'nb-mx-name');
    th(sortHead('travel', c.T('nb.net.mx.travel'), c, rerender), null, sorted('travel'));
    th(document.createTextNode(c.T('nb.net.mx.cap')));
    m.cols.forEach(function (k) {
      var box = el('span', 'nb-mx-hc');
      box.append(sortHead(k.key, k.label, c, rerender));
      if (k.shift) { box.append(el('span', 'nb-mx-t', k.shift)); box.title = k.shift.replace(/[⁦-⁩]/g, ''); }
      th(box, 'nb-mx-col', sorted(k.key));
    });
    thead.append(hr);
    m.rows.forEach(function (r) {
      var tr = el('tr', (r.self ? 'is-self' : '') + (r.target ? ' is-target' : ''));
      tr.setAttribute('data-film', 'net-' + r.id);
      var name = el('th'); name.scope = 'row';
      name.append(el('span', 'strong', r.name));
      if (r.self) name.append(el('span', 'nb-mx-self', c.T('nb.net.self')));
      var tv = el('td', 'num'); tv.append(el('span', null, r.travelText));
      var cp = el('td', 'num'); cp.append(h.ltr(r.cap, 'v'));
      tr.append(name, tv, cp);
      r.cells.forEach(function (x) {
        var td = el('td', 'nb-nc band-' + x.band + (x.from ? ' is-from' : '') + (x.to ? ' is-to' : ''));
        td.setAttribute('aria-label', x.aria);
        td.append(h.ltr(x.text, 'nb-nc-v'), el('span', 'nb-nc-p', x.nobed));
        tr.append(td);
      });
      tb.append(tr);
    });
    t.append(thead, tb);
    inner.append(t);
    wrap.append(inner);
    return { root: wrap, inner: inner };
  }
  // The arrow from this ICU's cell to the receiving hospital's cell (pixels only), drawn after layout and on resize.
  function drawArrow(inner) {
    if (!inner || !inner.isConnected) return;
    var old = inner.querySelector('.nb-arrow');
    var a = inner.querySelector('.is-from'), b = inner.querySelector('.is-to'), row = inner.querySelector('tr.is-target');
    if (!a || !b) { if (old) old.remove(); return; }
    var R = document.documentElement.dir === 'rtl', w = inner.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    if (!w.width) return;
    // redrawn only when the layout moved, so a film or a hover never sees it flicker
    var key = [R, w.width, w.height, ra.left - w.left, ra.top - w.top, rb.left - w.left, rb.top - w.top].join(',');
    if (old && inner.nbArrow === key) return;
    if (old) old.remove();
    inner.nbArrow = key;
    var down = rb.top > ra.top;
    var sx = (R ? ra.right - ra.width * 0.2 : ra.left + ra.width * 0.2) - w.left, sy = (down ? ra.bottom - 6 : ra.top + 6) - w.top;
    var ex = (R ? rb.right - rb.width * 0.3 : rb.left + rb.width * 0.3) - w.left, ey = (down ? rb.top + 10 : rb.bottom - 10) - w.top;
    var cx = (R ? Math.max(sx, ex) + 34 : Math.min(sx, ex) - 34), cy = (sy + ey) / 2;
    var svg = S('svg', { width: f(w.width), height: f(w.height), viewBox: '0 0 ' + f(w.width) + ' ' + f(w.height), 'aria-hidden': 'true', focusable: 'false' }, 'nb-arrow');
    var g = S('g', null, 'nb-arrow-g');
    g.setAttribute('data-film', 'net-arrow');
    g.append(S('path', { d: 'M' + f(sx) + ' ' + f(sy) + ' Q' + f(cx) + ' ' + f(cy) + ' ' + f(ex) + ' ' + f(ey) }, 'nb-arrow-l'));
    var ang = Math.atan2(ey - cy, ex - cx), L = 11, s1 = ang + Math.PI * 0.82, s2 = ang - Math.PI * 0.82;
    g.append(S('path', { d: 'M' + f(ex + L * Math.cos(s1)) + ' ' + f(ey + L * Math.sin(s1)) + ' L' + f(ex) + ' ' + f(ey) + ' L' + f(ex + L * Math.cos(s2)) + ' ' + f(ey + L * Math.sin(s2)) }, 'nb-arrow-h'));
    if (row) {
      var rr = row.getBoundingClientRect();
      g.insertBefore(S('rect', { x: f(rr.left - w.left - 3), y: f(rr.top - w.top - 3), width: f(rr.width + 6), height: f(rr.height + 6), rx: '12' }, 'nb-arrow-row'), g.firstChild);
    }
    svg.append(g);
    inner.append(svg);
  }
  var lastInner = null;
  var lastMap = null;
  root.addEventListener && root.addEventListener('resize', function () { drawArrow(lastInner); tidyMap(lastMap); });

  function netKey(c) {
    var box = el('div', 'nb-netkey');
    var lg = el('p', 'nb-rleg');
    ['short', 'tight', 'room'].forEach(function (k) { var i = el('span', 'nb-li'); i.append(el('i', 'nb-sw band-' + k), el('span', null, c.T('nb.net.band.' + k))); lg.append(i); });
    // the reading notes folded under the key (the target image shows the key only)
    var how = el('details', 'nb-alt');
    how.append(el('summary', null, c.T('nb.net.how')), el('p', 'tm nb-key-l', c.T('nb.net.key')));
    var ul = el('ul', 'nb-defs');
    ['nb.net.def.nofree', 'nb.net.def.short'].forEach(function (k) { ul.append(el('li', null, c.T(k))); });
    how.append(ul);
    box.append(lg, how);
    return box;
  }

  // The transfer proposal (screen 4): what moves where, how far and within when, why; yes or no. Not a booking.
  // After a yes the card says what was decided, the stage now and the next step (pages-beds.js proposal()).
  var recentId = null;                        // the transfer decided on this card in this session
  function proposalCard(m, c) {
    var U = NB().ui;
    var box = card('nb-np decide' + (m.kind === 'decided' ? ' is-decided' : ''));   // «.decide .acts .btn-go» presses yes (the film)
    box.setAttribute('data-film', 'net-proposal');
    var hh = el('div', 'nb-np-h');
    hh.append(h.icon('arrow-left-right', 'nb-hic'), el('h2', 'card-t', m.kind === 'none' ? c.T('nb.np.empty') : m.title));
    box.append(hh);
    var follow = function () { return btn('btn-quiet btn-sm nb-all', c.T('nb.np.follow'), function () { H().nav('transfers'); }, 'arrow-left-right'); };
    if (m.kind === 'decided') {
      if (m.move) box.append(el('p', 'nb-np-move', m.move));
      box.append(el('h3', 'nb-np-k', c.T('nb.np.stageNow')));
      var sn = el('p', 'nb-np-when nb-np-stage'); sn.append(h.icon('hourglass'), el('span', null, m.stageText)); box.append(sn);
      if (m.next) box.append(el('p', 'nb-np-next', m.next));
      box.append(follow(), el('p', 'nb-np-note tm', c.T('nb.np.note')));
      return box;
    }
    if (m.kind !== 'proposal') {
      box.append(el('p', 'nb-np-none', m.none), el('p', 'tm', m.noneWhy));
      if (m.last) box.append(el('p', 'nb-np-last', m.last), follow());
      return box;
    }
    box.append(el('p', 'nb-np-move', m.move));
    var w = el('p', 'nb-np-when'); w.append(h.icon('clock'), el('span', null, m.when)); box.append(w);
    box.append(el('h3', 'nb-np-k', c.T('nb.np.why')), el('p', 'nb-np-why', m.reason));
    var acts = el('div', 'nb-acts acts');
    var yes = btn('btn-go', c.T('nb.act.approve'), function () { recentId = m.id; U.send(yes, '/transfers/decide', { transfer_id: m.id, decision: 'approve' }, c.T('dc.logged')); });
    yes.setAttribute('data-film', 'net-approve'); yes.setAttribute('data-k', 'np:yes');
    var no = btn('', c.T('nb.act.decline'), function () { recentId = m.id; U.send(no, '/transfers/decide', { transfer_id: m.id, decision: 'decline' }, c.T('dc.logged')); });
    no.setAttribute('data-k', 'np:no');
    if (m.why) { h.disable(yes, m.why); h.disable(no, m.why); }
    acts.append(yes, no);
    box.append(acts, el('p', 'nb-np-note tm', c.T('nb.np.note')));
    return box;
  }
  /* ---------- v8 (3/12): the real map of Amman ----------
     The server's six simulated hospitals («مستشفى أ» … «مستشفى و») are shown as six real Amman hospitals, at display
     level only: map-data.js names which one each stands for (replaces === name_ar, else the same position in the list).
     Pins, roads and drive times are real (OpenStreetMap, OSRM without traffic); the bed numbers stay the server's
     simulation, and the page says both. Nothing here computes a figure: map units become % of the picture, no more. */
  var CROP = { x: 370, y: 250, w: 940, h: 620 };        // the part of the 1310×1000 picture the card shows
  var SIDE = { bashir: 'e', redcres: 'w', hamza: 'w', jordan: 'w', juh: 'e', khmc: 'e' };   // where each label sits
  var view = { hz: null, pick: null };                  // the time and the hospital chosen here (null = follow the proposal)
  var drawn = null;                                     // the route last drawn on, so a live update does not redraw it
  function MD() { return root.TebyanMapData || { w: 1310, h: 1000, places: [], hospitals: [] }; }
  function realOf(net) {
    var md = MD(), out = {};
    net.hospitals.forEach(function (x, j) {
      var r = md.hospitals.filter(function (m) { return m.replaces === x.name_ar; })[0] || md.hospitals[j] || null;
      if (r) out[x.id] = r;
    });
    return out;
  }
  function realName(c, r, short) { return c.T('v8.hosp.' + r.key + (short ? '.short' : '')); }
  // Every simulated name in a server sentence becomes the real one, in one pass (no name is replaced twice).
  function swapper(net, real, c) {
    var pairs = [];
    net.hospitals.forEach(function (x) {
      var r = real[x.id];
      if (!r) return;
      [x.name_ar, x.name_en, 'Hospital ' + x.id].forEach(function (n) { if (n && !pairs.some(function (p) { return p[0] === n; })) pairs.push([n, realName(c, r)]); });
    });
    if (!pairs.length) return function (s) { return s; };
    pairs.sort(function (a, b) { return b[0].length - a[0].length; });
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var re = new RegExp('(' + pairs.map(function (p) { return esc(p[0]); }).join('|') + ')(?![A-Za-zء-ي])', 'g');
    var to = {}; pairs.forEach(function (p) { to[p[0]] = p[1]; });
    return function (s) { return typeof s === 'string' ? s.replace(re, function (m) { return to[m]; }) : s; };
  }
  // The server's reason ends with its simulated distance («ويبعد 18 دقيقة.» / «18 minutes away.»); the real drive
  // time is on the card's own line, so that last clause is dropped rather than contradicted.
  function dropSimTravel(s) {
    if (typeof s !== 'string') return s;
    return s.replace(/،\s*ويبعد[^،.]*\.\s*$/, '.').replace(/,\s*[^,]*\baway\.\s*$/, '.');
  }
  function driveText(c, r) { return r && typeof r.min === 'number' ? c.T('v8.network.drive', { min: c.ltr(String(r.min)), km: c.ltr(r.km.toFixed(1)) }) : ''; }
  function levelOf(band) { return band === 'room' ? 'is-room' : band === 'tight' ? 'is-tight' : band === 'short' ? 'is-short' : 'is-none'; }
  function pct(v, of) { return (v / of * 100).toFixed(3) + '%'; }

  // The map: the picture, the neighbourhoods, every real route faint, the chosen one drawn on, and a pin per hospital.
  function mapView(o) {
    var c = o.c, md = MD();
    var fig = el('figure', 'v8n-map');
    fig.setAttribute('data-film', 'net-map');
    var frame = el('div', 'v8n-frame');
    frame.setAttribute('role', 'group');
    frame.setAttribute('aria-label', c.T('v8.network.mapAria'));
    frame.style.aspectRatio = CROP.w + ' / ' + CROP.h;
    var inner = el('div', 'v8n-inner');
    inner.style.width = pct(md.w, CROP.w); inner.style.height = pct(md.h, CROP.h);
    inner.style.left = pct(-CROP.x, CROP.w); inner.style.top = pct(-CROP.y, CROP.h);
    var img = el('img', 'v8n-img'); img.src = 'media/amman.webp'; img.alt = ''; img.decoding = 'async'; img.draggable = false;
    inner.append(img);
    var at = function (e, x, y) { e.style.left = pct(x, md.w); e.style.top = pct(y, md.h); return e; };
    md.places.forEach(function (p) { var s = at(el('span', 'v8n-place', c.T('v8.place.' + p.key)), p.x, p.y); s.setAttribute('aria-hidden', 'true'); inner.append(s); });
    // routes: all faint; the chosen one on a white casing, drawn on once when it changes
    var svg = S('svg', { viewBox: '0 0 ' + md.w + ' ' + md.h, preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' }, 'v8n-routes');
    var chosen = null;
    o.rows.forEach(function (r) {
      var m = o.real[r.id];
      if (!m || !m.route) return;
      if (r.id === o.sel) chosen = m;
      else svg.append(S('path', { d: m.route }, 'v8n-r'));
    });
    if (chosen) {
      var g = S('g', null, 'v8n-sel' + (drawn !== chosen.key ? ' is-new' : ''));
      g.setAttribute('data-film', 'net-route');
      g.append(S('path', { d: chosen.route }, 'v8n-rc'), S('path', { d: chosen.route, pathLength: '1' }, 'v8n-rs'));
      svg.append(g);
    }
    drawn = chosen ? chosen.key : null;
    inner.append(svg);
    // the pins: one button each (the label card is part of it), coloured by the beds at the chosen time
    o.rows.forEach(function (r) {
      var m = o.real[r.id];
      if (!m) return;
      var cell = r.cells.filter(function (x) { return x.key === o.hz; })[0] || r.cells[0];
      var lv = levelOf(cell.band);
      var b = el('button', 'v8n-hosp side-' + (SIDE[m.key] || 'e') + ' ' + lv + (r.self ? ' is-self' : '') + (r.id === o.sel ? ' is-sel' : '') + (r.target ? ' is-target' : ''));
      b.type = 'button';
      b.setAttribute('data-k', 'net:pin:' + r.id);
      b.setAttribute('aria-pressed', String(r.id === o.sel));
      b.setAttribute('aria-label', c.T(r.self ? 'v8.network.selfAria' : 'v8.network.pinAria', { name: realName(c, m), drive: driveText(c, m), n: cell.text, h: o.hzLabel, band: cell.bandText }));
      at(b, m.x, m.y);
      var chip = el('span', 'v8n-chip');
      chip.append(el('span', 'v8n-chip-n', realName(c, m, true)));
      if (!r.self && typeof m.min === 'number') chip.append(el('span', 'v8n-chip-m', c.T('nb.net.min', { m: m.min })));
      chip.append(h.ltr(cell.text, 'v8n-v ' + lv));
      b.append(el('span', 'v8n-dot'), chip);
      b.addEventListener('click', function () { o.onSel(r.id); });
      inner.append(b);
    });
    // the drive time of the chosen route, at its middle (placed after layout: the path measures itself)
    var badge = null;
    if (chosen) {
      badge = el('span', 'v8n-badge', driveText(c, chosen));
      badge.setAttribute('aria-hidden', 'true');
      inner.append(badge);
    }
    frame.append(inner);
    var attr = el('p', 'v8n-attr');
    attr.append(el('span', null, c.T('v8.network.osm')), el('span', null, c.T('v8.network.osrm')));
    fig.append(frame, attr);
    return { root: fig, svg: svg, badge: badge, inner: inner };
  }
  // After layout (pixels only): the drive-time badge goes on the chosen route where it covers no label card, as near
  // the route's middle as it can; then a neighbourhood name that would sit under a card, a pin, the badge or an
  // earlier name is hidden.
  function overlap(a, b, m) { return a.left < b.right + m && b.left < a.right + m && a.top < b.bottom + m && b.top < a.bottom + m; }
  function rects(root0, sel) { return Array.prototype.map.call(root0.querySelectorAll(sel), function (e) { return e.getBoundingClientRect(); }); }
  function tidyMap(mv) {
    if (!mv || !mv.root.isConnected) return;
    var md = MD(), cards = rects(mv.root, '.v8n-chip, .v8n-dot');
    var p = mv.badge ? mv.svg.querySelector('.v8n-rs') : null;
    if (p && p.getTotalLength) {
      var L = p.getTotalLength(), box = mv.inner.getBoundingClientRect(), bw = mv.badge.offsetWidth, bh = mv.badge.offsetHeight, best = null;
      for (var i = 0; i <= 12; i++) {
        var t = 0.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.05;                    // 0.5, 0.45, 0.55, 0.4, … 0.2, 0.8
        var pt = p.getPointAtLength(L * t);
        var cx = box.left + pt.x / md.w * box.width, cy = box.top + pt.y / md.h * box.height;
        var r = { left: cx - bw / 2, right: cx + bw / 2, top: cy - bh / 2, bottom: cy + bh / 2 };
        if (!best) best = pt;
        if (!cards.some(function (k) { return overlap(r, k, 6); })) { best = pt; break; }
      }
      mv.badge.style.left = pct(best.x, md.w); mv.badge.style.top = pct(best.y, md.h);
      mv.badge.classList.add('is-on');
    }
    var keep = cards.concat(rects(mv.root, '.v8n-badge.is-on'));
    Array.prototype.forEach.call(mv.root.querySelectorAll('.v8n-place'), function (e) {
      e.style.visibility = '';
      var r = e.getBoundingClientRect();
      if (keep.some(function (k) { return overlap(r, k, 4); })) { e.style.visibility = 'hidden'; return; }
      keep.push(r);
    });
  }

  // Below the map: the time scrubber (now, +24, +48, +72 h) and what the colours mean.
  function mapBar(o) {
    var c = o.c, U = NB().ui;
    var bar = el('div', 'v8n-bar');
    var t = el('div', 'v8n-time-w');
    t.append(el('span', 'v8n-time-l', c.T('v8.network.time')));
    t.append(U.radioGroup(c.T('v8.network.time'), o.cols.map(function (k) { return { value: k.key, text: k.label, aria: k.label + (k.shift ? ' · ' + k.shift.replace(/[⁦-⁩]/g, '') : '') }; }), o.hz, o.onHz, 'v8n-time'));
    var lg = el('p', 'v8n-leg');
    ['room', 'tight', 'short'].forEach(function (k) { var i = el('span', 'v8n-li'); i.append(el('i', 'v8n-sw ' + levelOf(k)), el('span', null, c.T('nb.net.band.' + k))); lg.append(i); });
    bar.append(t, lg);
    return bar;
  }

  // The side list: this unit first, then the others by real drive time; the chosen one opens its four times.
  function nearList(o) {
    var c = o.c;
    var box = card('v8n-list');
    box.setAttribute('data-film', 'net-list');
    var hd = el('div', 'v8n-list-h');
    hd.append(el('h2', 'card-t', c.T('v8.network.listT')), el('p', 'v8n-sub', c.T('v8.network.listS', { h: o.hzLabel })));
    box.append(hd);
    var rows = o.rows.slice().sort(function (a, b) {
      var ra = o.real[a.id] || {}, rb = o.real[b.id] || {};
      if (a.self !== b.self) return a.self ? -1 : 1;
      return ((ra.min || 0) - (rb.min || 0)) || ((ra.km || 0) - (rb.km || 0)) || (a.order - b.order);
    });
    var ul = el('ul', 'v8n-rows');
    rows.forEach(function (r) {
      var m = o.real[r.id];
      if (!m) return;
      var cell = r.cells.filter(function (x) { return x.key === o.hz; })[0] || r.cells[0];
      var on = r.id === o.sel;
      var li = el('li', 'v8n-li-row' + (on ? ' is-sel' : '') + (r.self ? ' is-self' : ''));
      var b = el('button', 'v8n-row'); b.type = 'button';
      b.setAttribute('data-k', 'net:row:' + r.id);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', c.T(r.self ? 'v8.network.selfAria' : 'v8.network.pinAria', { name: realName(c, m), drive: driveText(c, m), n: cell.text, h: o.hzLabel, band: cell.bandText }));
      var nm = el('span', 'v8n-row-t');
      nm.append(el('span', 'v8n-row-n', realName(c, m)), el('span', 'v8n-row-m', r.self ? c.T('v8.network.here') : driveText(c, m)));
      var v = el('span', 'v8n-row-v');
      v.append(h.ltr(cell.text, 'v8n-v ' + levelOf(cell.band)), el('span', 'v8n-row-b', cell.bandText));
      b.append(nm, v);
      b.addEventListener('click', function () { o.onSel(r.id); });
      li.append(b);
      if (on) {
        var d = el('div', 'v8n-detail');
        var strip = el('div', 'v8n-strip');
        r.cells.forEach(function (x, k) {
          var s = el('div', 'v8n-cell ' + levelOf(x.band) + (x.key === o.hz ? ' is-hz' : ''));
          s.setAttribute('aria-label', x.aria);
          s.append(h.ltr(x.text, 'v8n-cell-v'), el('span', 'v8n-cell-k', (o.cols[k] || {}).label || ''));
          strip.append(s);
        });
        var raw = o.raw[r.id] || {};
        d.append(strip, el('p', 'v8n-detail-p', cell.nobed));
        if (typeof raw.capacity === 'number') d.append(el('p', 'v8n-detail-p', c.T('v8.network.cap', { cap: c.ltr(String(raw.capacity)), census: c.ltr(String(raw.census_now)) })));
        li.append(d);
      }
      ul.append(li);
    });
    box.append(ul);
    if (!o.sel) box.append(el('p', 'v8n-pick', c.T('v8.network.pick')));
    return box;
  }

  V.page('network', {
    build: function (main) {
      var head = h.pageHead(main, 'network');
      var pills = el('div', 'v8n-pills');
      (head.firstChild || head).append(pills);
      var b = el('div'); b.style.display = 'contents'; main.append(b);
      return { box: b, h1: head.querySelector('h1'), purpose: head.querySelector('p'), pills: pills };
    },
    render: function (refs, vm) {
      var b = h.guard(refs, netGate(vm, H().state()), function (bx) {
        var x = {};
        var row = el('div', 'v8n-top nb-s4');
        x.map = card('v8n-mapcard');
        x.mapIn = el('div', 'v8n-map-w');
        x.bar = el('div');
        x.map.append(x.mapIn, x.bar);
        x.side = el('div', 'stack nb-side v8n-side');
        x.tbl = card('nb-netcard v8n-tablecard');
        x.tblh = h.cardHead('', '');
        x.tt = el('div');
        x.key = el('div');
        x.foot = el('div');
        x.kr = el('div', 'nb-net-row');
        x.kr.append(x.key, x.foot);
        x.tbl.append(x.tblh.root, x.tt, x.kr);
        row.append(x.map, x.side, x.tbl);             // the table under the map, beside the list
        x.ch = el('details', 'card nb-netcharts v8n-charts');
        x.ch.setAttribute('data-film', 'net-charts');
        x.chs = el('summary', 'v8n-charts-s');
        x.cht = el('span', 'card-t');
        x.chsub = el('span', 'v8n-sub');
        x.chs.append(h.icon('chevron-down', 'v8n-chev'), x.cht, x.chsub);
        x.leg = el('div', 'legend nb-leg');
        x.grid = el('div', 'nb-chartgrid');
        x.alt = el('p', 'tm small-note');
        x.ch.append(x.chs, x.leg, x.grid, x.alt);
        x.ems = el('p', 'note-dashed');
        bx.append(row, x.ch, x.ems);
        return x;
      });
      if (!b) return;
      var st = H().state(), net = st.network, c = C(), N = NB(), U = N.ui;
      if (!net) { txt(b.ems, c.T('state.notYet')); return; }
      var real = realOf(net), swap = swapper(net, real, c);
      var mx = N.netMatrix(st, c, sortBy);
      var sugg = net.suggestion || null;
      var hz = view.hz || (sugg && sugg.horizon) || 'now';
      if (!mx.cols.some(function (k) { return k.key === hz; })) hz = mx.cols[0].key;
      var sel = view.pick === null ? (sugg ? sugg.to : '') : view.pick;
      if (refs.h1) txt(refs.h1, c.T('v8.network.h1'));
      if (refs.purpose) txt(refs.purpose, c.T('v8.network.purpose', { n: c.num(mx.count) }));
      txt(b.tblh.title, c.T('v8.network.tableT'));
      txt(b.tblh.sub, c.T('v8.network.tableS'));
      txt(b.cht, c.T('nb.net.charts'));
      txt(b.chsub, c.T('nb.net.chartsSub'));
      txt(b.alt, c.T('nb.net.alt'));
      txt(b.ems, c.T('net.ems'));
      var pm = N.proposal(st, H().session(), c, recentId);
      var rerender = function () { refs.sig = null; H().render(); };
      if (U.same(refs, 'sig', [mx, pm, c.lang, sortBy, st.times, document.documentElement.dir, hz, sel])) { drawArrow(lastInner); return; }
      // the honesty pills under the title
      clear(refs.pills);
      var p1 = el('span', 'v8n-pill is-real'); p1.append(h.icon('check'), el('span', null, c.T('v8.network.real')));
      var p2 = el('span', 'v8n-pill is-sim'); p2.append(h.icon('flask-conical'), el('span', null, c.T('v8.network.sim')));
      refs.pills.append(p1, p2);
      // the server's simulated names become the real ones; drive times are the real ones from map-data
      mx.rows.forEach(function (r) {
        var m = real[r.id];
        if (!m) return;
        r.name = realName(c, m);
        r.travelText = r.self || typeof m.min !== 'number' ? '—' : c.T('nb.net.min', { m: m.min });
      });
      var hzCol = mx.cols.filter(function (k) { return k.key === hz; })[0] || mx.cols[0];
      var raw = {}; net.hospitals.forEach(function (x) { raw[x.id] = x; });
      var onSel = function (id) { view.pick = sel === id ? '' : id; rerender(); };
      var onHz = function (k) { view.hz = k; rerender(); };
      var o = { c: c, rows: mx.rows, real: real, raw: raw, sel: sel, hz: hz, hzLabel: hzCol.label, cols: mx.cols, onSel: onSel, onHz: onHz };
      var mv = null;
      U.keepFocus(b.map, function () {
        clear(b.mapIn); clear(b.bar);
        mv = mapView(o);
        b.mapIn.append(mv.root);
        b.bar.append(mapBar(o));
      });
      // the proposal card, with the real names and the real drive time
      var pv = pm ? Object.assign({}, pm) : pm;
      if (pv) {
        ['title', 'move', 'reason', 'next', 'last'].forEach(function (k) { if (pv[k]) pv[k] = swap(pv[k]); });
        pv.reason = dropSimTravel(pv.reason);
        var tm = sugg ? real[sugg.to] : null;
        if (pv.kind === 'proposal' && tm && typeof tm.min === 'number') {
          var within = c.T('nb.np.within.' + ({ now: 1, h24: 1, h48: 1, h72: 1 }[sugg.horizon] ? sugg.horizon : 'h24'));
          pv.when = c.T('v8.network.when', { min: c.ltr(String(tm.min)), km: c.ltr(tm.km.toFixed(1)), within: within });
        }
      }
      U.keepFocus(b.side, function () { clear(b.side); b.side.append(proposalCard(pv, c), nearList(o)); });
      var t = null;
      U.keepFocus(b.tt, function () { clear(b.tt); t = netMatrixTable(mx, c, rerender); b.tt.append(t.root); });
      lastInner = t ? t.inner : null;
      clear(b.key); b.key.append(netKey(c));
      clear(b.foot); b.foot.append(U.footnote(st));
      var later = root.requestAnimationFrame || function (fn) { setTimeout(fn, 16); };
      lastMap = mv;
      later(function () { drawArrow(lastInner); tidyMap(mv); });
      clear(b.leg);
      b.leg.append(h.legendItem('lg-band', c.T('nb.net.lg.band')), h.legendItem('lg-p80', c.T('nb.net.lg.p50')), h.legendItem('lg-cap', c.T('nb.net.lg.zero')));
      clear(b.grid);
      var rows = N.networkRows(st, c, { key: 'now', dir: 1 });
      var scale = N.netScale(rows);
      rows.forEach(function (r) {
        var m = real[r.id];
        if (m) r.name = realName(c, m);
        var fig = el('figure', 'nb-fig' + (r.self ? ' is-self' : ''));
        var cap = el('figcaption');
        cap.append(el('strong', null, r.name), el('span', 'tm', r.self ? c.T('net.here') : (m && typeof m.min === 'number' ? c.T('net.far', { min: m.min }) : r.where)));
        fig.append(cap, chart(r, scale, c));
        b.grid.append(fig);
      });
    }
  });

  /* ---------- النقلات: the stages, their history, the next action ---------- */
  function transferCard(r, c) {
    var U = NB().ui;
    var box = el('article', 'card nb-tr' + (r.cancelled || r.done ? ' is-closed' : ''));
    box.setAttribute('data-film', 'tr-' + r.id);
    var hd = el('div', 'nb-req-h');
    var t = el('h2', 'nb-tr-t');
    t.append(h.ltr(r.id, 'nb-id'), document.createTextNode(' · ' + r.title));
    hd.append(t, el('span', 'pill ' + r.pill, r.stageText));
    box.append(hd);
    if (r.conditional) box.append(el('p', 'nb-cond', c.T('nb.tr.cond')));
    box.append(U.steps(r.steps, 'nb-trsteps'));
    if (r.steps.some(function (s) { return s.sim; })) box.append(el('p', 'tm small-note', c.T('nb.tr.simNote')));
    var hl = el('ol', 'nb-hist nb-trhist');
    r.history.forEach(function (e) { var li = el('li'); li.append(h.ltr(e.at || '—', 'tm'), document.createTextNode(' ' + e.label + (e.role ? ' · ' + e.role : ''))); hl.append(li); });
    var hw = el('div', 'nb-trh');
    hw.append(el('h3', 'nb-h3', c.T('nb.tr.history')), hl);
    box.append(hw);
    var acts = el('div', 'nb-acts');
    if (r.next) {
      var go = btn('btn-go', r.next.label, function () { U.send(go, '/transfers/advance', { transfer_id: r.id, to: r.next.to }); });
      go.setAttribute('data-film', 'tr-advance');
      go.setAttribute('data-k', 'tr:' + r.id + ':next');
      if (r.next.why) h.disable(go, r.next.why);
      acts.append(go);
      if (r.next.sim) acts.append(el('span', 'pill pill-calm', c.T('nb.tr.sim')));
    }
    if (r.cancel) {
      var x = btn('btn-quiet', c.T('nb.tr.cancel'), function () { U.send(x, '/transfers/advance', { transfer_id: r.id, to: 'cancelled' }); });
      x.setAttribute('data-k', 'tr:' + r.id + ':cancel');
      acts.append(x);
    }
    if (acts.childNodes.length) box.append(acts);
    return box;
  }

  V.page('transfers', {
    build: function (main) { h.pageHead(main, 'transfers'); var b = el('div'); b.style.display = 'contents'; main.append(b); return { box: b }; },
    render: function (refs, vm) {
      var b = h.guard(refs, NB() ? NB().ui.gate(vm) : vm, function (bx) {
        var x = {};
        x.sum = card('nb-trsum');
        x.list = el('div', 'nb-trlist');
        bx.append(x.sum, x.list);
        return x;
      });
      if (!b) return;
      var st = H().state(), c = C(), N = NB(), U = N.ui;
      var rows = N.transferRows(st, H().session(), c);
      var cen = st.census || {};
      if (U.same(refs, 'sig', [rows, cen, c.lang])) return;
      clear(b.sum);
      var line = el('p', 'nb-trline');
      line.append(document.createTextNode(c.T('nb.tr.census') + ' '), h.ltr(String(cen.now), 'v strong'));
      if (typeof cen.planned_out === 'number') {
        line.append(document.createTextNode(' · ' + c.T('nb.tr.plannedOut') + ' '), h.ltr(String(cen.planned_out), 'v strong'), document.createTextNode(' '), el('span', 'pill pill-calm', c.T('nb.cond')));
      }
      b.sum.append(line, el('p', 'tm small-note', c.T('nb.tr.rule')));
      U.keepFocus(b.list, function () {
        clear(b.list);
        if (!rows.length) { b.list.append(el('p', 'empty card', c.T('nb.tr.none'))); return; }
        rows.forEach(function (r) { b.list.append(transferCard(r, c)); });
      });
    }
  });
})(this);
