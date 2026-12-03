'use strict';
/* The view (console v6, art direction swap of Wed 2/12): builds the frame and each page once, then updates them in
   place from the adapter's models, so charts move instead of being redrawn. State text reaches the DOM only through
   textContent; icons are Lucide element lists (icons.js) cloned through the SVG kit. Pages register here
   (TebyanView.page) from this file and from pages-*.js.
   The look (fix plan §3, contract §7.4): a petrol sidebar at the reading start with a teal pill on the current page,
   a light top bar, the petrol hero panel with the number in white, white cards (16px, a soft shadow), data colours
   only as levels; the teal-and-orange double line on the sign-in page only. */
(function (root) {
  var doc = root.document;
  var reduce = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var NUMERIC = /^[\d\s.,:%+−–⁠⁦-⁩-]+$/;
  // Per-viewer conveniences only (the density); a blocked storage never breaks the page.
  var store = {
    get: function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { root.localStorage.setItem(k, v); } catch (e) { /* the page works without it */ } }
  };

  /* ---------- small DOM helpers (shared with pages-*.js through TebyanView.h) ---------- */
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function txt(e, t) { t = t === null || t === undefined ? '' : String(t); if (e.textContent !== t) e.textContent = t; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  // Rich segments from the adapter: [text, kind] with 0 text, 1 number, 2 strong number, 3 strong text.
  function segs(e, list) {
    clear(e);
    (list || []).forEach(function (s) {
      if (!s[1]) { e.append(doc.createTextNode(s[0])); return; }
      var x = el(s[1] === 1 ? 'span' : s[1] === 2 ? 'b' : 'strong', s[1] === 3 ? null : 'v', s[0]);
      if (s[1] !== 3 && NUMERIC.test(s[0])) x.dir = 'ltr';
      e.append(x);
    });
  }
  function segsText(list) { return (list || []).map(function (s) { return s[0]; }).join(''); }
  function roll(e, t) {
    t = String(t);
    if (e.textContent === t) return;
    e.textContent = t;
    if (reduce.matches) return;
    e.classList.remove('roll'); void e.offsetWidth; e.classList.add('roll');
  }
  // A Lucide icon (24×24, 1.75px stroke, drawn at 20px), aria-hidden: the label next to it carries the meaning.
  function icon(name, cls) {
    var S = root.TebyanCharts.S;
    var svg = S('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, 'ic' + (cls ? ' ' + cls : ''));
    (root.TebyanIcons[name] || []).forEach(function (n) { svg.append(S(n[0], n[1])); });
    return svg;
  }
  function btn(cls, label, onClick, ic) {
    var b = el('button', 'btn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    if (ic) b.append(icon(ic));
    var l = el('span', 'bl', label);
    b.append(l);
    b.label = l;
    if (onClick) b.addEventListener('click', function (e) { if (b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; } onClick(e); });
    return b;
  }
  function label(b, t) { txt(b.label || b, t); }
  // Swap §6: a disabled action stays focusable and says why on hover and on focus (data-why, drawn by the CSS).
  function disable(b, why) {
    if (why) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('data-why', why); b.title = why; }
    else { b.removeAttribute('aria-disabled'); b.removeAttribute('data-why'); b.removeAttribute('title'); }
  }
  /* Fix plan §3: one primary button per task; pressing it shows «جارٍ الإرسال…» or «جارٍ الحفظ…» at once and holds
     the button until the work ends. busy(b, 'send'|'save') returns done(), which puts the label back. */
  function busy(b, kind) {
    var was = (b.label || b).textContent;
    txt(b.label || b, H.t('busy.' + (kind || 'send')));
    b.setAttribute('aria-busy', 'true');
    b.setAttribute('aria-disabled', 'true');
    b.classList.add('is-busy');
    return function done() {
      txt(b.label || b, was);
      b.removeAttribute('aria-busy');
      if (!b.getAttribute('data-why')) b.removeAttribute('aria-disabled');
      b.classList.remove('is-busy');
    };
  }
  // Fix plan §2.1: «مصادر الأرقام» under every forecast opens the assumptions page (in the menu only for super).
  function sourcesLink() {
    var a = el('a', 'src-link', H.t('src.link'));
    a.href = '#/assumptions';
    return a;
  }
  // Fix plan §3 bidi: P80, times, and request, call and transfer ids as an isolated left-to-right run.
  function ltr(text, cls) { var b = el('bdi', 'ltr' + (cls ? ' ' + cls : ''), text); b.dir = 'ltr'; return b; }
  function card(cls) { return el('article', 'card' + (cls ? ' ' + cls : '')); }
  function cardHead(title, sub) {
    var h = el('div', 'card-h'), t = el('div');
    var h2 = el('h2', null, title), p = el('p', null, sub);
    t.append(h2, p); h.append(t);
    return { root: h, title: h2, sub: p, text: t };
  }
  function meta() { var m = el('p', 'meta'); m.append(icon('clock'), el('span')); return m; }
  function setMeta(m, t) { txt(m.lastChild, t); }
  function logo(cls) { var i = el('img', cls); i.src = 'logo.png'; i.alt = ''; i.decoding = 'async'; return i; }
  function legendItem(cls, text) { var s = el('span'); s.append(el('i', 'lg ' + cls), el('span', null, text)); return s; }
  // A value that just changed: an info outline for 1.5 s (swap §5); the outline is not motion, so it stays under
  // reduced motion too.
  function flash(e) {
    e.classList.add('changed');
    clearTimeout(e._flash);
    e._flash = setTimeout(function () { e.classList.remove('changed'); }, 1500);
  }

  var H = null;        // handlers from app.js
  var R = {};          // the frame
  var shownId = null;  // the page last put on screen (a new one starts at the top of the window)
  var P = null;        // the page on screen: { id, refs, hold, err }
  var PAGES = {};
  var ROLE_ICON = { ems: 'ambulance', icu: 'bed-double', nursing: 'users', beds: 'arrow-left-right', admin: 'settings', super: 'server', visitor: 'eye' };
  var PAGE_ICON = { tonight: 'bed-double', hours72: 'chart-line', incoming: 'radio', myrequests: 'send', briefing: 'printer',
    risk: 'activity', requests: 'list-checks', whatif: 'rows-3', ledger: 'shield-check', network: 'hospital', transfers: 'arrow-left-right',
    capacity: 'bed-double', units: 'settings', planning: 'bell', users: 'users', audit: 'file-text', health: 'server', hakeem: 'database',
    hospitals: 'hospital', assumptions: 'info', 'ems-new': 'siren', 'ems-sent': 'send', why: 'info', alerts: 'bell-ring', orlist: 'list-checks', census: 'users' };

  function page(id, def) { PAGES[id] = def; }
  function density(v) {
    if (v) store.set('tebyan.density', v);
    var d = v || store.get('tebyan.density') || 'comfortable';
    doc.documentElement.classList.toggle('compact', d === 'compact');
    return d;
  }
  // The language switch: its label is in the other language, and says so (lang), so a screen reader reads it right.
  function langButton(cls, s) {
    var b = el('button', cls); b.type = 'button';
    var l = el('span', null, s.langSwitch); l.lang = s.other;
    b.append(icon('languages', 'ic-sm'), l);
    b.setAttribute('aria-label', s.langName);
    b.setAttribute('data-k', 'lang');
    b.addEventListener('click', function () { H.lang(); });
    return b;
  }

  /* ---------- the frame (fix plan §2.3, the target images of contract §7.4) ----------
     The demo bar «تجربة الأدوار · محاكاة» sits above the product, dashed and pale, so it never reads as part of it.
     The petrol sidebar at the reading start (right in Arabic): the logo as is, the role line that opens the account
     menu, the hospital pill, the role's own menu (icons, a teal pill for the current page, count badges). The page
     column: a light top bar (the «HL7 · محاكاة» pill, the three times of §1.6, the hospital and the unit, the shift),
     the page, and the footer pill. Below 768px the sidebar folds to a bar and the menu moves to a bottom sheet. */
  function buildFrame(app, s) {
    clear(app);
    var shell = el('div', 'app');
    var skip = el('a', 'skip', s.nav.skip); skip.href = '#main';
    skip.addEventListener('click', function (e) { e.preventDefault(); R.main.focus(); });
    var demo = buildDemo();
    var side = el('aside', 'side'); side.setAttribute('data-film', 'menu');
    var sideIn = el('div', 'side-in');
    var brand = el('a', 'brand');
    brand.href = '#/';
    var tile = el('span', 'brand-tile'); tile.append(logo('brand-logo'));
    // the name, and under it the name in the other language (the target images: «تبيان» over «Tebyan»)
    var names = el('span', 'brand-names');
    var word = el('span', 'brand-word', s.app);
    var sub = el('span', 'brand-sub');
    names.append(word, sub);
    brand.append(tile, names);
    brand.addEventListener('click', function (e) { e.preventDefault(); H.home(); });
    var who = el('div', 'side-who');
    var acct = el('button', 'acct'); acct.type = 'button';
    acct.setAttribute('data-film', 'account');
    acct.setAttribute('aria-haspopup', 'menu'); acct.setAttribute('aria-expanded', 'false');
    var acctIc = el('span', 'acct-ic'), acctTxt = el('span', 'acct-t');
    acct.append(acctIc, acctTxt, icon('chevron-down', 'ic-sm'));
    acct.addEventListener('click', function (e) { e.stopPropagation(); account(!R.acctOpen); });
    var pop = el('div', 'menu-pop acct-pop'); pop.hidden = true; pop.setAttribute('role', 'menu');
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    var pill = el('p', 'hosp-pill'); pill.append(icon('hospital', 'ic-sm'), el('span'));
    who.append(acct, pop, pill);
    var nav = el('nav', 'side-nav');
    var list = el('ul', 'side-list');
    nav.append(list);
    sideIn.append(brand, who, nav);
    side.append(sideIn, wave());
    var col = el('div', 'col');
    var top = el('header', 'top'); top.setAttribute('data-film', 'topbar');
    var row = el('div', 'tb-row');
    var feed = el('span', 'feed-pill'); feed.setAttribute('role', 'status');
    var feedTxt = el('span', 'feed-t');
    feed.append(el('i', 'dot'), feedTxt);
    var times = el('dl', 'times'); times.setAttribute('data-film', 'times');
    var offline = el('span', 'tb-flag offline'); offline.setAttribute('role', 'status'); offline.append(icon('wifi-off', 'ic-sm'), el('span'));
    var stale = el('span', 'stale'); stale.setAttribute('role', 'status'); stale.append(icon('hourglass', 'ic-sm'), el('span'));
    var lang = langButton('lang tb-btn', s);
    var search = buildSearch();
    // QA r3: the demo tools live in the status row as one small quiet button; they open as a popover under the top
    // bar, so nothing floats over the page any more (they still come after the four features in the tab order)
    row.append(feed, times, offline, stale, search.root, lang, demo.root);
    // v9 (3/12): the top bar leads with the brand and the four features; everything else sits under «المزيد».
    var v9 = buildV9();
    var bar = el('div', 'v9-bar');
    bar.append(v9.brand, v9.nav, row);
    var where = el('div', 'tb-where');
    var org = el('p', 'org'), orgH = el('span', 'org-h'), orgU = el('span', 'org-u');
    org.append(orgH, orgU);
    var shift = el('p', 'ctx-shift');
    where.append(org, shift);
    top.append(bar, where);
    var main = el('main', 'main'); main.id = 'main'; main.tabIndex = -1; main.setAttribute('data-film', 'main');
    var ft = el('footer', 'ft');
    var badge = el('span', 'sim-badge foot-pill');
    var note = el('span', 'grow'), transport = el('span', 'mono'), compute = el('span', 'mono');
    transport.dir = 'ltr'; compute.dir = 'auto';
    ft.append(badge, note, compute, transport);
    col.append(top, main, ft);
    var body = el('div', 'body');
    body.append(side, col);
    // phone: a bottom bar opens the menu as a bottom sheet
    var phone = el('div', 'phone-nav');
    var phoneBtn = el('button', 'phone-btn'); phoneBtn.type = 'button';
    phoneBtn.setAttribute('aria-haspopup', 'dialog');
    var phoneTxt = el('span', 'phone-t');
    phoneBtn.append(icon('menu'), phoneTxt);
    phoneBtn.addEventListener('click', function () { sheet(true); });
    phone.append(phoneBtn);
    var sh = el('dialog', 'sheet');
    sh.addEventListener('click', function (e) { if (e.target === sh) sheet(false); });
    var toasts = el('div', 'toasts'); toasts.setAttribute('aria-live', 'polite');
    shell.append(skip, body, phone);
    app.append(shell, toasts, sh);
    R = { app: app, lang: s.lang, shell: shell, demo: demo, top: top, word: word, sub: sub, search: search, orgH: orgH, orgU: orgU, feed: feed, feedTxt: feedTxt,
      badge: badge, langBtn: lang, acct: acct, acctIc: acctIc, acctTxt: acctTxt, acctRole: null, pop: pop, acctOpen: false, pill: pill,
      shift: shift, times: times, side: side, nav: nav, list: list, main: main, note: note, transport: transport, compute: compute,
      phone: phone, phoneTxt: phoneTxt, sheet: sh, toasts: toasts, panel: null, stale: stale, offline: offline, menuSig: null, timesSig: null,
      v9: v9, v9Sig: null, moreOpen: false };
    measure();
  }
  /* QA r3: nothing floats over the page. The demo tools open under the top bar; a view that fills the screen (the bed
     layout) sizes itself under the top bar from its real height (--v9-top: one line or two, a zoomed page). */
  var sizer = null;
  function setSizes() {
    if (!R.top) return;
    doc.documentElement.style.setProperty('--v9-top', Math.ceil(R.top.getBoundingClientRect().height) + 'px');
  }
  function measure() {
    if (sizer) sizer.disconnect();
    sizer = null;
    if (root.ResizeObserver) {
      sizer = new root.ResizeObserver(setSizes);
      sizer.observe(R.top);
    }
    setSizes();
  }

  /* ---------- v9: the four features and «المزيد» ---------- */
  function buildV9() {
    var brand = el('a', 'v9-brand');
    brand.href = '#/start';
    // the logo, the name, and under it in words where it leads (QA 3/12: a visible way back to the front door)
    var names = el('span', 'v9-names');
    names.append(el('span', 'v9-word'), el('span', 'v9-home'));
    brand.append(logo('v9-logo'), names);
    brand.addEventListener('click', function (e) { e.preventDefault(); closeMenus(); H.door(); });
    var nav = el('nav', 'v9-nav');
    nav.setAttribute('data-film', 'menu');
    var list = el('ul', 'v9-list');
    var more = el('button', 'v9-more'); more.type = 'button';
    more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
    more.append(el('span', 'v9-more-t'), icon('chevron-down', 'ic-sm'));
    more.addEventListener('click', function (e) { e.stopPropagation(); moreMenu(!R.moreOpen); });
    var pop = el('div', 'menu-pop v9-pop'); pop.hidden = true; pop.setAttribute('role', 'menu');
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    var li = el('li', 'v9-li-more'); li.append(more, pop);
    nav.append(list);
    return { brand: brand, word: names.firstChild, home: names.lastChild, nav: nav, list: list, more: more, pop: pop, moreLi: li };
  }
  function moreMenu(open) {
    var X = R.v9;
    if (!X) return;
    R.moreOpen = !!open;
    X.pop.hidden = !open;
    X.more.setAttribute('aria-expanded', String(!!open));
    if (!open) return;
    // one popover at a time: «المزيد» closes the demo tools (its click stops before the outside-click check)
    if (R.demoOpen && !(R.demoModel && R.demoModel.film) && H.drawer) H.drawer(false);
    var V9 = root.TebyanV9, first = null;
    clear(X.pop);
    V9.MORE.forEach(function (g) {
      var sec = el('div', 'v9-grp');
      sec.append(el('h3', null, H.t('v9.more.' + g.key)));
      g.pages.forEach(function (p) {
        var b = btn('menu-item', H.t('page.' + p[0] + '.name'), function () { moreMenu(false); H.nav(p[0]); }, PAGE_ICON[p[0]] || 'info');
        b.setAttribute('role', 'menuitem');
        b.setAttribute('data-page', p[0]);
        if (R.v9Cur === p[0]) b.setAttribute('aria-current', 'page');
        sec.append(b);
        if (!first) first = b;
      });
      X.pop.append(sec);
    });
    if (first) first.focus();
  }
  function renderV9(s, id, counts) {
    var X = R.v9, V9 = root.TebyanV9;
    if (!X || !V9) return;
    R.v9Cur = id;
    txt(X.word, s.app);
    txt(X.home, H.t('v9.home'));
    X.brand.setAttribute('aria-label', H.t('v9.door.back'));
    X.brand.title = H.t('v9.door.back');
    var inMore = !V9.mainOf(id);
    var sig = s.lang + '|' + id + '|' + (counts || '');
    if (R.v9Sig === sig) return;
    R.v9Sig = sig;
    X.nav.setAttribute('aria-label', H.t('v9.nav'));
    clear(X.list);
    V9.MAIN.forEach(function (f) {
      var a = el('a', 'v9-item');
      a.href = '#/' + f.id;
      a.setAttribute('data-page', f.id);
      if (f.id === id) a.setAttribute('aria-current', 'page');
      a.append(icon(f.icon), el('span', null, H.t('v9.f.' + f.key)));
      a.addEventListener('click', function (e) { e.preventDefault(); closeMenus(); H.nav(f.id); });
      var li = el('li'); li.append(a);
      X.list.append(li);
    });
    txt(X.more.firstChild, inMore ? H.t('page.' + id + '.name') : H.t('v9.more'));
    X.more.classList.toggle('is-here', inMore);
    X.list.append(X.moreLi);
  }

  // The sidebar's wave (the target images): flat teal layers, no gradient; decoration only, under the demo dock.
  function wave() {
    var S = root.TebyanCharts.S;
    var svg = S('svg', { viewBox: '0 0 264 200', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' }, 'side-wave');
    [['M0 200V96C64 128 128 132 184 84C220 54 244 26 264 10V200Z', '.22'],
      ['M0 200V128C72 152 144 154 198 112C230 88 250 66 264 54V200Z', '.42'],
      ['M0 200V160C84 176 162 178 214 146C240 130 256 116 264 106V200Z', '.8']].forEach(function (p) {
      svg.append(S('path', { d: p[0], 'fill-opacity': p[1] }));
    });
    return svg;
  }
  /* The search box of the target images («بحث في تبيان»): it finds a page of this role's menu by its name. Enter, or
     choosing a suggestion, opens it; no match says so in place. Nothing leaves the machine. */
  function normName(t) {
    return String(t || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  }
  function buildSearch() {
    var box = el('label', 'tb-search');
    var inp = el('input');
    inp.type = 'search';
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.setAttribute('enterkeyhint', 'go');
    var list = el('datalist');
    list.id = 'tb-search-list';
    inp.setAttribute('list', list.id);
    box.append(icon('search', 'ic-sm'), inp, list);
    function find(q) {
      var m = (R.shellModel && R.shellModel.menu) || [], hit = null;
      q = normName(q);
      if (!q) return null;
      m.forEach(function (x) { if (!hit && normName(x.label) === q) hit = x; });
      m.forEach(function (x) { if (!hit && normName(x.label).indexOf(q) >= 0) hit = x; });
      return hit;
    }
    function go() {
      var x = find(inp.value), typed = !!inp.value.trim();
      inp.setAttribute('aria-invalid', String(!x && typed));
      inp.title = !x && typed ? R.shellModel.search.none : '';
      if (!x) return;
      inp.value = '';
      inp.blur();
      H.nav(x.id);
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    inp.addEventListener('input', function (e) {
      inp.removeAttribute('aria-invalid');
      inp.title = '';
      // a suggestion chosen from the list replaces the text at once: open its page
      if (!e.inputType || e.inputType === 'insertReplacementText') go();
    });
    return { root: box, input: inp, list: list };
  }
  function renderSearch(s) {
    var S = R.search;
    S.input.placeholder = s.search.label;
    S.input.setAttribute('aria-label', s.search.label);
    var sig = s.menu.map(function (x) { return x.label; }).join('|');
    if (S.sig === sig) return;
    S.sig = sig;
    clear(S.list);
    s.menu.forEach(function (x) { var o = el('option'); o.value = x.label; S.list.append(o); });
  }

  /* The demo bar (fix plan §2.3): role switch, reset, the feed cut and the story mode, apart from the product. It
     replaces the drawer «أدوات المحاكاة»; the buttons keep the drawer's words (drawer.reset, drawer.feedCut, …) so the
     film tooling still finds them. In film mode (?film=1) it shows only when TebyanApp.drawer(true) opens it.
     QA r3: it sits in the top bar's status row as one small quiet button (its words show from 1280px up and are always
     its name and tooltip) that opens the tools as a popover under the top bar. Escape, a click outside it and a page
     change close it; the film opens and closes it itself. Nothing of it floats over the page. */
  function buildDemo() {
    var bar = el('div', 'demo');
    bar.setAttribute('data-film', 'demo-bar');
    bar.setAttribute('role', 'region');
    var tag = el('p', 'demo-t'); tag.append(icon('flask-conical', 'ic-sm'), el('span'));
    var note = el('span', 'demo-note');
    var toggle = el('button', 'demo-toggle'); toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'v9-demo-panel');
    var toggleT = el('span', 'demo-toggle-t');
    toggle.append(icon('flask-conical', 'ic-sm'), toggleT, icon('chevron-down', 'ic-sm'));
    toggle.addEventListener('click', function () { H.drawer(!R.demoOpen); });
    var panel = el('div', 'demo-panel'); panel.id = 'v9-demo-panel'; panel.hidden = true;
    var acts = el('div', 'demo-acts');
    function act(film, ic, on) {
      var b = btn('demo-btn', '', on, ic);
      b.setAttribute('data-film', film);
      return b;
    }
    var role = act('demo-role', 'users', function (e) { e.stopPropagation(); roleMenu(!R.roleOpen); });
    role.setAttribute('aria-haspopup', 'menu'); role.setAttribute('aria-expanded', 'false');
    role.append(icon('chevron-down', 'ic-sm'));
    // a demo action shows «جارٍ…» at once, then the bar is drawn again from the new state (the feed button flips)
    function run(b, kind, fn) {
      var d = busy(b, kind);
      var after = function () { d(); if (R.demo && R.demoModel) renderDemo(R.demoModel, R.shellModel); };
      Promise.resolve(fn()).then(after, after);
    }
    // reset wipes what this session sent (calls, requests): ask first when there is something to lose
    var reset = act('demo-reset', 'refresh-cw', function () {
      var go = function () { run(reset, 'save', function () { return H.reset(); }); };
      if (!H.dirty || !H.dirty()) return go();
      ask({ title: H.t('v9.ask.reset.t'), text: H.t('v9.ask.reset.s'), ok: H.t('v9.ask.reset.ok'), back: reset }).then(function (yes) { if (yes) go(); });
    });
    var feed = act('demo-feed', 'wifi-off', function () { run(feed, 'send', function () { return H.feed(!R.demoFeedOk); }); });
    var story = act('demo-story', 'play', function () { H.story(); });
    acts.append(role, reset, feed, story);
    var pop = el('div', 'menu-pop demo-pop'); pop.hidden = true; pop.setAttribute('role', 'menu');
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    panel.append(note, acts, pop);
    bar.append(tag, toggle, panel);
    return { root: bar, tag: tag, note: note, toggle: toggle, toggleT: toggleT, panel: panel, acts: acts, role: role, reset: reset, feed: feed, story: story, pop: pop };
  }
  function renderDemo(m, s) {
    var D = R.demo, x = s.demo, was = R.demoOpen;
    R.demoModel = m;
    R.demoOpen = !!m.open;
    R.demoFeedOk = m.feedOk !== false;
    D.root.hidden = !!m.film && !m.open;
    D.root.classList.toggle('open', !!m.open);
    D.panel.hidden = !m.open;
    // closed while the keyboard was inside it (Escape, a tool): focus goes back to its button, never to <body>
    if (was && !m.open && !m.film && D.panel.contains(doc.activeElement)) D.toggle.focus();
    if (!m.open && R.roleOpen) roleMenu(false);
    D.root.setAttribute('aria-label', x.title);
    txt(D.tag.lastChild, x.title);
    // open, the popover says in one line what its tools do (they are for the presenter, not part of Tebyan)
    txt(D.note, H.t('v9.tools.hint'));
    txt(D.toggleT, x.tools);
    D.toggle.title = x.tools;
    D.toggle.setAttribute('aria-label', x.tools);
    D.toggle.setAttribute('aria-expanded', String(!!m.open));
    label(D.role, x.role);
    // the dock shows the short words; each button keeps the full words as its name and its tooltip
    function named(b, full) { b.title = full; b.setAttribute('aria-label', full); }
    if (!D.reset.classList.contains('is-busy')) label(D.reset, x.short.reset);
    named(D.reset, x.reset);
    if (!D.feed.classList.contains('is-busy')) {
      label(D.feed, R.demoFeedOk ? x.short.feedCut : x.short.feedRestore);
      var ic = D.feed.querySelector('.ic');
      if (D.feed._ok !== R.demoFeedOk) { ic.replaceWith(icon(R.demoFeedOk ? 'wifi-off' : 'wifi')); D.feed._ok = R.demoFeedOk; }
    }
    named(D.feed, R.demoFeedOk ? x.feedCut : x.feedRestore);
    label(D.story, x.short.story);
    named(D.story, x.story);
  }
  // The demo bar's role list: one click signs in as that role and opens its home page with its own state.
  function roleMenu(open) {
    var D = R.demo;
    if (!D) return;
    R.roleOpen = !!open;
    D.pop.hidden = !open;
    D.role.setAttribute('aria-expanded', String(!!open));
    if (!open) return;
    var x = R.shellModel.demo;
    clear(D.pop);
    D.pop.append(el('h3', null, x.roles));
    var first = null;
    x.choices.forEach(function (r) {
      var b = btn('menu-item', r.label, function () { roleMenu(false); D.role.focus(); H.switchRole(r.id); }, ROLE_ICON[r.id]);
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(!!r.current));
      b.setAttribute('data-role', r.id);
      D.pop.append(b);
      if (!first || r.current) first = b;
    });
    if (first) first.focus();
  }

  // The account menu (fix plan §2.3): the role, the hospital, the language, the density, sign out.
  function account(open) {
    if (!R.pop) return;
    R.acctOpen = !!open;
    R.pop.hidden = !open;
    R.acct.setAttribute('aria-expanded', String(!!open));
    if (!open) return;
    var s = R.shellModel, m = s.account;
    clear(R.pop);
    R.pop.append(el('h3', null, m.title));
    var dl = el('dl', 'acct-kv');
    if (s.role) dl.append(el('dt', null, m.roleK), el('dd', null, s.role.name));
    dl.append(el('dt', null, m.orgK), el('dd', null, m.org));
    R.pop.append(dl);
    var lg = btn('menu-item', '', function () { account(false); R.acct.focus(); H.lang(); }, 'languages');
    lg.setAttribute('role', 'menuitem');
    var lgT = el('span', 'tm', m.langK + ' · ');
    var lgV = el('span', null, s.langName); lgV.lang = s.other;
    lg.label.append(lgT, lgV);
    R.pop.append(lg, el('h3', null, m.density));
    var seg = el('div', 'seg');
    var cur = density();
    [['comfortable', m.comfortable], ['compact', m.compact]].forEach(function (d) {
      var b = el('button'); b.type = 'button';
      b.append(el('span', null, d[1]));
      b.setAttribute('aria-pressed', String(cur === d[0]));
      b.addEventListener('click', function () {
        density(d[0]);
        Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (R.main) resized();
      });
      seg.append(b);
    });
    R.pop.append(seg);
    var out = btn('menu-item', m.signout, function () { account(false); H.signout(); }, 'log-out');
    out.setAttribute('role', 'menuitem');
    R.pop.append(out);
    lg.focus();
  }
  function closeMenus() { if (R.acctOpen) account(false); if (R.roleOpen) roleMenu(false); if (R.moreOpen) moreMenu(false); }
  doc.addEventListener('click', closeMenus);
  // QA r3: a click outside the demo tools closes them (not one inside the «متأكد؟» box they opened, not in film mode)
  doc.addEventListener('click', function (e) {
    var D = R.demo, t = e.target;
    if (!D || !R.demoOpen || (R.demoModel && R.demoModel.film) || !t || !t.isConnected || D.root.contains(t)) return;
    if (t.closest && t.closest('dialog')) return;
    if (H && H.drawer) H.drawer(false);
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (R.acctOpen) { account(false); R.acct.focus(); }
    if (R.roleOpen) { roleMenu(false); R.demo.role.focus(); }
    if (R.moreOpen) { moreMenu(false); R.v9.more.focus(); }
  });

  // The bottom sheet (phone): the role's pages, one per row.
  function sheet(open) {
    if (!R.sheet) return;
    if (open && !R.sheet.open) { if (R.sheet.showModal) R.sheet.showModal(); else R.sheet.open = true; }
    if (!open && R.sheet.open) R.sheet.close();
  }

  function menuLink(x, onGo) {
    var a = el('a', 'side-item');
    a.href = '#/' + x.id;
    a.setAttribute('data-page', x.id);
    if (x.current) a.setAttribute('aria-current', 'page');
    a.append(icon(PAGE_ICON[x.id] || 'info'), el('span', 'si-t', x.label));
    if (x.count) {
      var n = el('span', 'count', x.count);
      n.title = x.countLabel;
      a.append(n);
      a.setAttribute('aria-label', x.label + ' · ' + x.countLabel);
    }
    a.addEventListener('click', function (e) { e.preventDefault(); if (onGo) onGo(); H.nav(x.id); });
    var li = el('li'); li.append(a);
    return li;
  }
  function renderFrame(s) {
    R.shellModel = s;
    doc.documentElement.lang = s.lang;
    doc.documentElement.dir = s.dir;
    // the role's own menu (fix plan §2.1), grouped under the rbac sections as in the target images (a heading with a
    // hairline); one group only is drawn without a heading. Rebuilt only when it changes, so focus stays.
    var groups = s.groups && s.groups.length ? s.groups : [{ id: 'all', label: '', items: s.menu }];
    var sig = s.lang + '|' + groups.map(function (g) {
      return g.id + ':' + g.items.map(function (x) { return x.id + (x.current ? '*' : '') + (x.count || ''); }).join(',');
    }).join(';');
    function fill(ul, onGo) {
      groups.forEach(function (g) {
        if (groups.length > 1 && g.label) {
          var h = el('li', 'side-grp');
          h.setAttribute('role', 'presentation');
          h.append(el('span', null, g.label));
          ul.append(h);
        }
        g.items.forEach(function (x) { ul.append(menuLink(x, onGo)); });
      });
    }
    if (R.menuSig !== sig) {
      R.menuSig = sig;
      R.nav.setAttribute('aria-label', s.nav.label);
      clear(R.list);
      fill(R.list);
      clear(R.sheet);
      var head = el('div', 'sheet-h');
      head.append(el('h2', null, s.role ? s.role.name : s.nav.label), btn('btn-quiet', s.nav.close, function () { sheet(false); }, 'x'));
      var ul = el('ul', 'side-list');
      fill(ul, function () { sheet(false); });
      R.sheet.setAttribute('aria-label', s.nav.label);
      R.sheet.append(head, ul);
    }
    txt(R.sub, s.appOther);
    R.sub.lang = s.other;
    renderSearch(s);
    txt(R.phoneTxt, s.current);
    R.phone.querySelector('button').setAttribute('aria-label', s.nav.open + ' · ' + s.current);
    // the top bar: the hospital and the unit, large; the «HL7 · محاكاة» pill (a known feed: green, cut: red)
    txt(R.orgH, s.org.big);
    txt(R.orgU, s.org.small);
    R.orgU.hidden = !s.org.small;
    R.feed.classList.toggle('cut', !!s.feed && !s.feed.ok);
    R.feed.classList.toggle('unknown', !s.feed);
    // QA r2: the chip says «بيانات محاكاة» (or that the line is cut); the HL7 detail is its tooltip and its name only
    txt(R.feedTxt, s.feedPill);
    var feedTip = H.t(s.feed && !s.feed.ok ? 'v9.feed.tip.cut' : 'v9.feed.tip.ok');
    R.feed.title = feedTip;
    R.feed.setAttribute('aria-label', s.feedPill + ' · ' + feedTip);
    R.stale.hidden = !s.stale; txt(R.stale.lastChild, s.stale);
    R.offline.hidden = !s.offline; txt(R.offline.lastChild, s.offline);
    txt(R.badge, s.footPill);
    // the footer shows the pill alone (the target images); the engine's run and the HL7 line stay on hover
    R.badge.title = [s.foot, s.compute, s.transport].filter(Boolean).join('\n');
    // the sidebar: the role line (opens the account menu) and the hospital pill
    R.acct.hidden = !s.role;
    if (s.role) {
      // the role box drops the unit when the hospital box under it already names it («مشرف/ة التمريض» over «مستشفى أ · العناية المركزة»)
      txt(R.acctTxt, s.org.small && s.role.name.indexOf(s.org.small) >= 0 ? s.role.short : s.role.name);
      R.acct.setAttribute('aria-label', s.account.title + ' · ' + s.role.name);
      if (R.acctRole !== s.role.id) { clear(R.acctIc); R.acctIc.append(icon(ROLE_ICON[s.role.id] || 'user-round', 'ic-sm')); R.acctRole = s.role.id; }
    }
    // the hospital box: the hospital and the unit (the target images), once each
    txt(R.pill.lastChild, s.org.pill && s.org.small && s.org.small !== s.org.pill ? s.org.pill + ' · ' + s.org.small : s.org.pill);
    R.pill.hidden = !s.org.pill;
    // the context line: the shift and the three times (fix plan §1.6)
    txt(R.shift, s.shift);
    R.shift.hidden = !s.shift;
    var tsig = s.times.map(function (x) { return x.k + '=' + x.v; }).join('|');
    if (R.timesSig !== tsig) {
      R.timesSig = tsig;
      clear(R.times);
      s.times.forEach(function (x) {
        var g = el('div', 'time');
        g.setAttribute('data-time', x.id);
        g.title = x.hint;
        var dd = el('dd', 'v', x.v);
        var dt = el('dt');
        if (x.id === 'scenario') dt.append(icon('clock', 'ic-sm'));
        dt.append(el('span', null, x.k));
        g.append(dt, dd);
        R.times.append(g);
      });
    }
    R.times.hidden = !s.times.length;
    txt(R.note, s.foot);
    txt(R.transport, s.transport);
    txt(R.compute, s.compute);
  }

  /* ---------- the page frame: title, and why it exists (§3.3) ---------- */
  function pageHead(main, id) {
    var head = el('div', 'page-head');
    var t = el('div');
    t.append(el('h1', null, H.t('page.' + id + '.name')), el('p', null, H.t('page.' + id + '.purpose')));
    head.append(t);
    main.append(head);
    return head;
  }
  function stopBlock(cut) {
    var b = el('section', 'stop');
    b.setAttribute('role', 'alert');
    var h2 = el('h2');
    h2.append(icon('wifi-off'), el('span', null, cut.title));
    b.append(h2, el('p', null, cut.text), el('p', 'hidden-num', cut.hidden));
    return b;
  }
  /* Fix plan §1.1: what stands in for a page that cannot show yet, never a blank area. The error says what failed and
     offers «أعد المحاولة», which loads this role's state again and builds the page anew. */
  function holdError(text) {
    var b = el('section', 'hold-err');
    b.setAttribute('role', 'alert');
    var h2 = el('h2');
    h2.append(icon('wifi-off'), el('span', null, H.t('state.failed')));
    b.append(h2);
    if (text && text !== H.t('state.failed')) b.append(el('p', null, text));
    // the skeleton replaces the block at once while the state loads again
    b.append(btn('btn-go retry', H.t('state.retry'), function () { H.retry(); }, 'refresh-cw'));
    return b;
  }
  // Skeleton loading (swap §5): grey blocks in the page's own grid while /state is on its way.
  function skeleton(text) {
    var s = el('div', 'loading grid12');
    s.setAttribute('aria-busy', 'true');
    s.append(el('span', 'sr', text));
    [['c12', 48], ['c4', 300], ['c8', 300], ['c12', 160]].forEach(function (b) {
      var k = el('i', 'skel ' + b[0]); k.style.height = b[1] + 'px'; s.append(k);
    });
    return s;
  }
  // Every page: loading, the feed-cut stop, denied, empty, or the page itself.
  function guard(refs, vm, build) {
    var state = vm.loading ? 'loading' : vm.cut ? 'cut' : vm.denied ? 'denied' : vm.empty ? 'empty' : 'ok';
    if (refs.mode !== state || (state === 'ok' && !refs.body)) {
      clear(refs.box);
      refs.body = null;
      if (state === 'loading') refs.box.append(skeleton(vm.loading));
      else if (state === 'cut') refs.box.append(stopBlock(vm.cut));
      else if (state === 'denied') refs.box.append(el('div', 'err', vm.denied));
      else if (state === 'empty') refs.box.append(el('div', 'empty', vm.empty));
      else { refs.body = build(refs.box); }
      refs.mode = state;
    }
    return state === 'ok' ? refs.body : null;
  }

  /* ---------- the decision card (swap §7), shared by Tonight, Nursing management and the Network ---------- */
  function DecisionCard(root0, opts) {
    opts = opts || {};
    var c = root0 || card('decide');
    c.classList.add('decide');
    if (opts.wide) c.classList.add('wide');
    var text = el('div', 'd-text'), side = el('div', 'd-side');
    var kicker = el('p', 'd-kicker'), title = el('h2', 'd-title'), dl = el('dl'), owner = el('p', 'owner');
    text.append(kicker, title, dl, owner);
    var oh = el('h3', 'd-oh'), list = el('div', 'opts');
    list.setAttribute('role', 'list');
    var acts = el('div', 'acts');
    var model = null;
    var yes = btn('btn-go', '', function () { if (model) H.decide(model.card, model.option, 'approve'); }, 'check');
    var no = btn('', '', function () { if (model) H.decide(model.card, model.option, 'decline'); }, 'x');
    acts.append(yes, no);
    var result = el('p', 'result'); result.append(icon('check'), el('span'));
    var notYet = el('p', 'empty');
    side.append(oh, list, acts, result);
    c.append(text, side, notYet);
    return {
      root: c,
      update: function (m) {
        model = m && !m.notYet ? m : null;
        notYet.hidden = !(m && m.notYet);
        text.hidden = side.hidden = !model;
        if (m && m.notYet) { txt(notYet, m.notYet); return; }
        if (!model) return;
        txt(kicker, m.kicker);
        txt(title, m.title);
        clear(dl);
        m.rows.forEach(function (r) { var dd = el('dd'); segs(dd, r.v); dl.append(el('dt', null, r.k), dd); });
        txt(owner, m.owner);
        txt(oh, m.optsTitle);
        clear(list);
        m.options.forEach(function (o) {
          var row = el('div', 'opt' + (o.rec ? ' rec' : ''));
          row.setAttribute('role', 'listitem');
          var l = el('span', 'o-l');
          l.append(el('span', null, o.label));
          if (o.rec) l.append(el('span', 'o-rec', o.recLabel));
          var bar = el('span', 'o-bar'); var fill = el('i', 'lv-' + o.level); fill.style.width = o.width + '%'; bar.append(fill);
          var v = el('b', 'o-v v', o.pct); v.dir = 'ltr';
          row.append(l, bar, v);
          list.append(row);
        });
        acts.hidden = !m.showActs;
        label(yes, m.approve); label(no, m.decline);
        disable(yes, m.why); disable(no, m.why);
        result.hidden = !m.done; txt(result.lastChild, m.done);
      }
    };
  }

  function fanLegend(e, l) {
    clear(e);
    e.append(legendItem('lg-band', l.band), legendItem('lg-p80', l.p80));
    if (l.prev) e.append(legendItem('lg-prev', l.prev));
    e.append(legendItem('lg-staff', l.staff), legendItem('lg-cap', l.cap));
  }

  /* ---------- sign-in and roles: hard-edge colour blocks; the teal-and-orange double line is the sign-in page's
     signature and appears nowhere else (fix plan §3) ---------- */
  function gate(app, s, nodes, signature) {
    clear(app);
    R = { app: app, gate: true };
    P = null;
    painted = true;
    doc.documentElement.lang = s.lang; doc.documentElement.dir = s.dir;
    shownId = null;
    var g = el('div', 'gate' + (signature ? ' gate-signin' : ''));
    var top = el('div', 'gate-top');
    var brand = el('span', 'brand');
    brand.append(logo('brand-logo'), el('span', 'brand-word', s.app));
    top.append(brand, el('span', 'grow'), el('span', 'sim-badge', s.badge), langButton('lang hd-btn', s));
    g.append(top);
    if (signature) {
      var band = el('div', 'gate-band'); band.setAttribute('aria-hidden', 'true');
      band.append(el('i', 'gb-teal'), el('i', 'gb-orange'));
      g.append(band);
    }
    var main = el('main', 'gate-main'); main.id = 'main'; main.setAttribute('data-film', 'main');
    nodes.forEach(function (n) { main.append(n); });
    g.append(main);
    app.append(g);
    var toasts = el('div', 'toasts'); toasts.setAttribute('aria-live', 'polite');
    app.append(toasts);
    R.toasts = toasts;
  }
  /* v9 (3/12): the front door. One screen, no scroll: what Tebyan answers, the main feature large, the three that
     feed or follow it beside it, and the two ways in (start with tonight, or watch the two-minute story). The visitor
     picks a feature, never a role: TebyanApp.open() signs in as the role that owns it. */
  function signin(app, s) {
    var focus = focusKey();
    var V9 = root.TebyanV9;
    var door = el('section', 'v9-door');
    var head = el('div', 'v9-door-head');
    var id = el('div', 'v9-door-id');
    id.append(logo('v9-door-logo'), el('h1', 'v9-door-name', H.t('app.name')));
    // QA r3: the main question is the door's h2 and each feature title an h3 (screen-reader headings; the look is unchanged)
    var q = el('h2', 'v9-door-q', H.t('v9.door.q'));
    var line = el('p', 'v9-door-line', H.t('v9.door.line'));
    var acts = el('div', 'v9-door-acts');
    var go = btn('btn-go btn-lg', H.t('v9.door.start'), function () { H.open('tonight'); }, 'bed-double');
    go.setAttribute('data-film', 'door-start');
    var story = btn('btn-lg v9-door-story', H.t('signin.story'), function () { H.story(); }, 'play');
    story.setAttribute('data-film', 'door-story');
    // QA r2: the story starts the demo over, so it says so beside it (and in its tooltip)
    var storyNote = el('span', 'v9-door-note', H.t('v9.door.storyNote'));
    storyNote.id = 'v9-door-note';
    story.title = H.t('v9.door.storyNote');
    story.setAttribute('aria-describedby', storyNote.id);
    acts.append(go, story, storyNote);
    head.append(id, q, line, acts);
    var list = el('ol', 'v9-doors');
    V9.MAIN.forEach(function (f, i) {
      var li = el('li', 'v9-d v9-d-' + f.key + (i === 0 ? ' v9-d-main' : ''));
      // the heading holds the card's button (a heading inside a button would be flattened away); the button is named
      // by the feature's title and described by its tag and line, so the heading list reads the four titles
      var hd = el('h3', 'v9-d-h');
      var b = el('button', 'v9-d-btn'); b.type = 'button';
      b.setAttribute('data-page', f.id);
      b.addEventListener('click', function () { H.open(f.id); });
      var ph = el('span', 'v9-d-photo'); ph.setAttribute('aria-hidden', 'true');
      var body = el('span', 'v9-d-body');
      var tag = el('span', 'v9-d-tag', H.t(i === 0 ? 'v9.door.main' : 'v9.door.tag.' + f.key));
      var t = el('span', 'v9-d-t');
      var name = el('span', null, H.t('v9.f.' + f.key));
      t.append(icon(f.icon, 'v9-d-ic'), name);
      var sub = el('span', 'v9-d-s', H.t('v9.d.' + f.key));
      name.id = 'v9-d-n-' + f.key; tag.id = 'v9-d-g-' + f.key; sub.id = 'v9-d-s-' + f.key;
      b.setAttribute('aria-labelledby', name.id);
      b.setAttribute('aria-describedby', tag.id + ' ' + sub.id);
      body.append(tag, t, sub, el('span', 'v9-d-go', H.t('v9.door.open')));
      b.append(ph, body);
      hd.append(b);
      li.append(hd);
      list.append(li);
    });
    var foot = el('p', 'v9-door-foot');
    foot.append(icon('flask-conical', 'ic-sm'), el('span', null, H.t('v9.door.honest')));
    door.append(head, list, foot);
    gate(app, s, [door], true);
    restoreFocus(focus);
  }
  // Role picker: the first four roles are the demo story in order (numbered steps); the rest are setup/platform roles.
  var ROLE_PATH = ['ems', 'icu', 'nursing', 'beds'];
  function roles(app, s, list) {
    var focus = focusKey();
    var wrap = el('div', 'roles');
    wrap.append(el('h1', null, H.t('roles.title')), el('p', 'role-lead', H.t('roles.lead')));
    function card(r, cls) {
      var c = el('button', 'card role-card ' + cls); c.type = 'button';
      c.setAttribute('data-role', r.id);
      c.addEventListener('click', function () { H.signin(r.id); });
      return c;
    }
    function ic(r) { var i = el('span', 'role-ic'); i.append(icon(ROLE_ICON[r.id] || 'user-round')); return i; }
    var byId = {};
    list.forEach(function (r) { byId[r.id] = r; });
    var path = ROLE_PATH.map(function (id) { return byId[id]; }).filter(Boolean);
    var rest = list.filter(function (r) { return ROLE_PATH.indexOf(r.id) < 0; });
    wrap.append(el('h2', 'role-sec', H.t('roles.path')));
    var ol = el('ol', 'role-path');
    path.forEach(function (r, i) {
      var li = el('li', 'role-li');
      var c = card(r, 'role-step');
      c.append(el('span', 'role-num', String(i + 1)), ic(r), el('h2', null, H.t('role.' + r.id + '.name')),
        el('p', 'who', H.t('role.' + r.id + '.who')), el('p', 'why', H.t('role.' + r.id + '.step')));
      li.append(c);
      if (i < path.length - 1) { var ar = el('span', 'role-arrow'); ar.setAttribute('aria-hidden', 'true'); ar.append(icon('chevron-left')); li.append(ar); }
      ol.append(li);
    });
    wrap.append(ol);
    if (rest.length) {
      wrap.append(el('h2', 'role-sec', H.t('roles.setup')));
      var grid = el('div', 'role-grid');
      rest.forEach(function (r) {
        var c = card(r, 'is-minor');
        c.append(ic(r), el('h2', null, H.t('role.' + r.id + '.name')), el('p', 'who', H.t('role.' + r.id + '.who')));
        grid.append(c);
      });
      wrap.append(grid);
    }
    wrap.append(el('p', 'small', H.t('roles.fine')));
    gate(app, s, [wrap], false);
    restoreFocus(focus);
  }

  /* ---------- the demo bar's alias and the side panel (swap §5: alert details) ----------
     drawer(open) is kept for older callers: the demo bar replaced the drawer, so it only asks the controller to
     open or close the demo bar's controls. */
  function drawer(open) { if (H && H.drawer) H.drawer(!!open); }
  // A side panel on the end edge: title, body nodes from the caller, a close button; Escape and the backdrop close it.
  function panel(title, nodes) {
    if (R.panel) { R.panel.back.remove(); R.panel.box.remove(); R.panel = null; }
    if (!title) return;
    var back = el('div', 'drawer-back');
    var box = el('aside', 'drawer end');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var h = el('h2', null, title);
    var close = btn('btn-quiet btn-sm', H.t('al.close'), function () { panel(null); }, 'x');
    var head = el('div', 'panel-h'); head.append(h, close);
    box.append(head);
    nodes.forEach(function (n) { box.append(n); });
    back.addEventListener('click', function () { panel(null); });
    R.app.append(back, box);
    R.panel = { back: back, box: box };
    h.tabIndex = -1; h.focus();
  }
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && R.panel) panel(null); });

  /* «متأكد؟» (QA 3/12): a small modal before a tool wipes this session's work (reset, the story). Resolves true on the
     go button, false on «إلغاء», Escape or the backdrop. Focus starts on «إلغاء» (the safe choice) and goes back to
     the control that asked. m: { title, text, ok, back } */
  function ask(m) {
    return new Promise(function (res) {
      var d = el('dialog', 'v9-ask');
      d.setAttribute('aria-labelledby', 'v9-ask-t');
      var h = el('h2', null, m.title); h.id = 'v9-ask-t';
      var row = el('div', 'v9-ask-acts');
      var done = false;
      function end(v) {
        if (done) return;
        done = true;
        if (d.open) d.close();
        d.remove();
        if (m.back && m.back.isConnected) m.back.focus();
        res(v);
      }
      var yes = btn('btn-go', m.ok, function () { end(true); }, 'check');
      var no = btn('', H.t('v9.ask.cancel'), function () { end(false); }, 'x');
      yes.setAttribute('data-k', 'ask-ok');
      no.setAttribute('data-k', 'ask-cancel');
      row.append(yes, no);
      d.append(h, el('p', null, m.text), row);
      d.addEventListener('cancel', function (e) { e.preventDefault(); end(false); });
      doc.body.append(d);
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      no.focus();
    });
  }

  /* ---------- toasts ---------- */
  function toasts(list) {
    if (!R.toasts) return;
    clear(R.toasts);
    list.forEach(function (t) {
      var x = el('div', 'toast');
      x.append(icon('info'), el('p', null, t.text));
      if (t.action) x.append(btn('btn-sm', t.action.label, function () { H.nav(t.action.page); }));
      R.toasts.append(x);
    });
  }

  /* ---------- focus survives partial re-renders (fix plan §8) ----------
     Before a render, remember the focused control by its id, data-film, data-page, data-role or data-k, or else by its
     place in the tree; if the render replaced it, focus its successor. */
  function focusKey() {
    var a = doc.activeElement, app = root.TebyanView && root.TebyanView.app;
    if (!a || a === doc.body || !app || !app.contains(a)) return null;
    var k = { el: a, tag: a.tagName };
    var attrs = ['data-film', 'data-page', 'data-role', 'data-k'];
    if (a.id) k.sel = '#' + (root.CSS && root.CSS.escape ? root.CSS.escape(a.id) : a.id);
    for (var i = 0; !k.sel && i < attrs.length; i++) if (a.getAttribute(attrs[i])) k.sel = '[' + attrs[i] + '="' + a.getAttribute(attrs[i]) + '"]';
    if (!k.sel) {
      k.path = [];
      for (var e = a; e && e !== app; e = e.parentElement) {
        var n = 0, x = e;
        while ((x = x.previousElementSibling)) n++;
        k.path.unshift(n);
      }
    }
    return k;
  }
  function restoreFocus(k) {
    if (!k || k.el.isConnected) return;
    var app = root.TebyanView.app, n = null;
    if (k.sel) n = app.querySelector(k.sel);
    else { n = app; for (var i = 0; n && i < k.path.length; i++) n = n.children[k.path[i]]; }
    if (n && n.tagName === k.tag && typeof n.focus === 'function') { try { n.focus({ preventScroll: true }); } catch (e) { n.focus(); } }
  }

  /* ---------- mount and render ---------- */
  function mount(app, handlers) { H = handlers; R = {}; P = null; root.TebyanView.app = app; density(); }
  // A page that threw while building or rendering: the error block with «أعد المحاولة» replaces it, never a blank area.
  function failPage(e) {
    if (root.console) root.console.error(e);
    P.err = true; P.refs = null;
    clear(R.main);
    R.main.append(holdError(H.t('state.failed')));
  }
  /* model: { shell, id, page, hold, demo }. hold ({ kind: 'loading'|'error', text }) stands in for the page while this
     role's state is not on hand (fix plan §1.1). A language switch rebuilds the frame and the page in the same frame
     (fix plan §1.2): every label, head and description is drawn again in the new language. */
  function render(model) {
    var s = model.shell, focus = focusKey();
    if (R.gate || !R.main || R.lang !== s.lang) { buildFrame(root.TebyanView.app, s); P = null; }
    renderFrame(s);
    renderV9(s, model.id);
    renderDemo(model.demo || {}, s);
    // the floor plan stands alone, as the target image draws it: no sidebar, no top bar (desktop only)
    R.shell.classList.toggle('fp-full', model.id === 'tonight' && !model.hold && !!(model.page && model.page.view === 'floor'));
    var hold = model.hold;
    if (hold) {
      if (!P || P.hold !== hold.kind || P.holdText !== hold.text) {
        clear(R.main);
        if (R.panel) panel(null);
        R.main.append(hold.kind === 'error' ? holdError(hold.text) : skeleton(hold.text || s.nav.loading));
        P = { id: model.id, hold: hold.kind, holdText: hold.text, refs: null };
      }
      R.main.setAttribute('aria-busy', String(hold.kind === 'loading'));
    } else {
      R.main.removeAttribute('aria-busy');
      // a page that failed stays on its error block until «أعد المحاولة», another page or another language
      if (!P || P.id !== model.id || P.hold) {
        // QA r2: a page first drawn in the hold state (the skeleton) also counts as just opened, so it starts at the top
        var moved = !P || P.id !== model.id || !!P.hold;
        clear(R.main);
        if (R.panel) panel(null);
        var def = PAGES[model.id];
        P = { id: model.id, refs: null };
        try { P.refs = def ? def.build(R.main) : null; } catch (e) { failPage(e); }
        if (!P.err && !def) R.main.append(el('div', 'empty', H.t('state.empty')));
        if (moved && root.scrollTo) root.scrollTo(0, 0);
      }
      if (!P.err && P.refs && PAGES[model.id]) { try { PAGES[model.id].render(P.refs, model.page); } catch (e) { failPage(e); } }
    }
    restoreFocus(focus);
    // QA 3/12: a page opened from further down another page (the door on a phone) starts at the top, and when the
    // control that opened it is gone, focus lands on the page, not on <body> (the next Tab goes on from there)
    if (shownId !== model.id) {
      shownId = model.id;
      if (root.scrollTo) root.scrollTo(0, 0);
      // QA r2: after a route change the keyboard lands on the page's heading (once the page is on screen). The very
      // first page of a visit keeps the focus where the browser put it, so the first Tab reaches the skip link, the
      // brand and the four features before the demo tools.
      R.wantFocus = painted;
    }
    painted = true;
    if (R.wantFocus) {
      if (!hold) { R.wantFocus = false; focusPage(); }
      else if (doc.activeElement === doc.body || !doc.activeElement) focusOn(R.main);
    }
  }
  var painted = false;   // a page or the front door was already on screen in this visit
  function focusOn(e) { try { e.focus({ preventScroll: true }); } catch (x) { e.focus(); } }
  // The page's main heading (an h1 that shows), else the main area. Focus that sits in an open dialog, a side panel,
  // the demo tools or the story bar stays where it is; so does focus the render already put back (restoreFocus) on
  // a control outside the top bar and the page.
  function focusPage() {
    var a = doc.activeElement;
    if (doc.querySelector('dialog[open]') || R.panel) return;
    if (a && a !== doc.body && a.isConnected && !R.top.contains(a) && !R.main.contains(a)) return;
    var h = null;
    Array.prototype.some.call(R.main.querySelectorAll('h1'), function (x) { if (x.getClientRects().length) { h = x; return true; } return false; });
    if (h && !h.hasAttribute('tabindex')) h.tabIndex = -1;
    focusOn(h || R.main);
  }
  // «أعد المحاولة»: the next render builds the page anew.
  function reset() { P = null; }
  function failed() { return !!(P && P.err); }
  // A page that changes on its own (the radio call) asks for a fresh render through the controller.
  render.again = function () { if (H && H.render) H.render(); };
  function resized() { if (P && P.refs && P.refs.body && P.refs.body.fan) P.refs.body.fan.refresh(); }

  root.TebyanView = {
    app: null, mount: mount, render: render, signin: signin, roles: roles, drawer: drawer, panel: panel, ask: ask, toasts: toasts, resized: resized,
    reset: reset, failed: failed,
    page: page, has: function (id) { return !!PAGES[id]; },
    h: { el: el, txt: txt, clear: clear, segs: segs, segsText: segsText, roll: roll, btn: btn, label: label, disable: disable, icon: icon, card: card, cardHead: cardHead,
      legendItem: legendItem, pageHead: pageHead, guard: guard, stopBlock: stopBlock, fanLegend: fanLegend, meta: meta, setMeta: setMeta, flash: flash,
      DecisionCard: DecisionCard, logo: logo, busy: busy, sourcesLink: sourcesLink, ltr: ltr, H: function () { return H; } }
  };
})(this);
