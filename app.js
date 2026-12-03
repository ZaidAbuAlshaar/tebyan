'use strict';
/* The controller (console v7, fix plan of Wed 2/12): the session (role and language), the state, the route; it
   calls the API. No DOM building (TebyanView) and no forecast math (the server; TebyanAdapter only selects and words).
   - Fix plan §1.1: the server scopes /state per role, so a state belongs to the role it was fetched for. After any
     role switch (sign-in, the demo bar, story mode) the state is fetched again, and until this role's state is on
     hand every page shows a skeleton; a failed load shows «أعد المحاولة», never a blank area. The guard lives here
     and in the frame, so every page gets it.
   - Fix plan §1.2: a language switch re-renders the whole page in the same frame, document.title included.
   - Fix plan §2.3: the demo bar «تجربة الأدوار · محاكاة» holds the role switch, reset, the feed cut and the story;
     TebyanApp.drawer(open) stays as its alias (the film tooling calls it). */
(function () {
  var A = TebyanAdapter, V = TebyanView, I = TebyanI18n;
  var app = document.getElementById('app');
  var dicts = {};
  var ses = null;
  var state = null;
  var stateFor;                 // the role the state on hand was fetched for (state.role wins once the server sends it)
  var loadErr = null;           // why loading this role's state failed (shown with «أعد المحاولة»)
  var mode = 'loading';         // signin · roles · app
  var ui = { page: null, shift: null, demo: false, toasts: [], offline: false };
  var fetching = false, waiting = [], toastNo = 0, lost = false;
  var resyncs = 0;              // session re-reads in a row (the role changed behind this page: another tab, a tool)
  var calls = null;      // console/audio/calls.json: the Civil Defence side's radio calls
  var film = /[?&]film=1(&|$)/.test(location.search);

  function lang() { return (ses && ses.lang) || 'ar'; }
  function dict() { return dicts[lang()] || dicts.ar || {}; }
  function t(key, vars, count) { return I.t(dict(), key, vars, count); }

  function asJson(r) {
    return r.text().then(function (s) { var j = null; try { j = s ? JSON.parse(s) : null; } catch (e) { j = null; } return { status: r.status, json: j }; });
  }
  function getJson(url) { return fetch(url, { credentials: 'same-origin', cache: 'no-store' }).then(asJson); }
  function post(url, body) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
    }).then(asJson, function () { return { status: 0, json: null }; }).then(function (r) {
      // QA 3/12: remember that this session did something a reset would wipe (a call sent, a request, a decision)
      var ok = r.status >= 200 && r.status < 300;
      if (ok && /^\/reset/.test(url)) worked = false;
      else if (ok && !/^\/(session|feed|whatif|ems\/parse)|\/preview$/.test(url)) worked = true;   // not the reads
      return r;
    });
  }
  var worked = false;
  // Is there work in this session that a reset (or the story, which starts with one) would wipe?
  function dirty() {
    if (worked) return true;
    return !!(state && ((state.requests && state.requests.length) || (state.signals && state.signals.length)));
  }
  function reasonOf(r) {
    var j = r && r.json;
    if (!j) return t('state.error');
    return j.reason || j['reason_' + lang()] || j.reason_ar || t('state.error');
  }

  function toast(text, action) {
    var id = ++toastNo;
    ui.toasts = ui.toasts.concat([{ id: id, text: text, action: action || null }]).slice(-3);
    V.toasts(ui.toasts);
    setTimeout(function () {
      var n = ui.toasts.length;
      ui.toasts = ui.toasts.filter(function (x) { return x.id !== id; });
      if (n !== ui.toasts.length) V.toasts(ui.toasts);
    }, 4000);   // QA r3: small, at the bottom, gone within 4 s
  }

  /* ---------- the state belongs to one role (fix plan §1.1) ---------- */
  function roleOfState() { return !state ? undefined : state.role !== undefined ? state.role : stateFor; }
  function ready() { return !!(state && ses && roleOfState() === ses.role); }
  // What stands in for the page while this role's state is not on hand: a skeleton, or the error with «أعد المحاولة».
  function holdOf() {
    if (ready()) return null;
    return loadErr ? { kind: 'error', text: loadErr } : { kind: 'loading', text: t('state.loading') };
  }

  // Fetches /state; resolves once a load that started after this call has ended and the page shows its result.
  function fetchState() {
    var p = new Promise(function (res) { waiting.push(res); });
    if (!fetching) load();
    return p;
  }
  function load() {
    fetching = true;
    var forRole = ses ? ses.role : null;
    var mine = waiting;
    waiting = [];
    getJson('/state').then(function (r) {
      var other = r.status === 200 && r.json && ses && r.json.role !== undefined && r.json.role !== ses.role;
      // A sign-in on this page crossed this load: the answer is the old role's, fetch this role's now.
      if (other && forRole !== ses.role) { waiting = mine.concat(waiting); return load(); }
      if (other && resyncs < 4) {
        // The session's role changed behind this page (another tab, a tool that signs in for a moment). Keep what is
        // on screen and fetch again shortly; if the session still has another role, the server is the truth: take
        // its session and open that role's page.
        resyncs++;
        waiting = mine.concat(waiting);
        return setTimeout(function () {
          if (resyncs < 2) return load();
          getJson('/session').then(function (s) {
            if (s.status === 200 && s.json && 'signed_in' in s.json && s.json.role !== ses.role) { refreshSession(s); route(); }
            load();
          }, load);
        }, 300);
      }
      fetching = false;
      resyncs = 0;
      if (r.status === 200 && r.json) {
        state = r.json; stateFor = forRole; loadErr = null;
        lost = false; ui.offline = false;
        if (!ready() && !waiting.length) loadErr = t('state.error');
      } else if (!ready()) loadErr = reasonOf(r);
      settle(mine);
    }, function () {
      fetching = false;
      // swap §6, offline: the header says so until /state answers again; nothing on screen is replaced silently
      if (!lost) { lost = true; ui.offline = true; toast(t('state.lost')); }
      if (!ready()) loadErr = t('state.lost');
      settle(mine);
    });
  }
  function settle(mine) {
    if (waiting.length) load();          // a role switch or a server event came in meanwhile: fetch again
    render();
    mine.forEach(function (f) { f(); });
  }

  function hashPage() { return (location.hash || '').replace(/^#\/?/, ''); }
  // v9 (3/12): features first. #/start (and any address before signing in) is the front door; a page of another
  // role opens by signing in as that role first (become), so the visitor never has to pick a role.
  var crossing = null;
  function route() {
    if (!ses) return;
    var was = mode + '|' + ui.page;
    var h = hashPage();
    var V9 = window.TebyanV9;
    // v9 (QA 3/12): roles stay behind the scenes, so #/roles (the story's first stop) shows the front door; a shared
    // link to a feature opens that feature for a fresh visitor too (signed in as the role that owns it)
    if (h === 'roles' && !V9) mode = 'roles';
    else if (!ses.signed_in && V9 && V9.known(h) && crossing !== h) {
      crossing = h;
      H.become(V9.roleOf(h, ses), h).then(function () { crossing = null; }, function () { crossing = null; });
      return;
    } else if (!ses.signed_in || h === 'start' || h === 'roles') mode = 'signin';
    else if (V9 && !(ses.pages && ses.pages[h]) && V9.known(h) && V9.roleOf(h, ses) !== ses.role && crossing !== h) {
      crossing = h;
      H.become(V9.roleOf(h, ses), h).then(function () { crossing = null; }, function () { crossing = null; });
      return;
    } else {
      mode = 'app';
      var p = ses.pages && ses.pages[h] ? h : homeOf();
      if (p !== ui.page) ui.shift = null;
      ui.page = p;
      if (h !== p) history.replaceState(null, '', '#/' + p);
    }
    // QA r2: the demo tools close on every page change (the film opens and closes them itself)
    if (!film && was !== mode + '|' + ui.page) ui.demo = false;
    render();
  }
  function homeOf() { return (ses.menu && ses.menu[0]) || ses.home; }
  function go(p) { if (location.hash !== '#/' + p) location.hash = '#/' + p; route(); }

  function render() {
    if (!ses) return;
    var d = dict();
    var shell = A.shell(state, ses, ui, d);
    if (mode === 'signin') { document.title = shell.titleGate; V.signin(app, shell); V.toasts(ui.toasts); return; }
    if (mode === 'roles') { document.title = shell.titleRoles; V.roles(app, shell, ses.roles); V.toasts(ui.toasts); return; }
    var hold = holdOf(), vm = null;
    if (!hold) {
      var fn = A.pages[ui.page];
      try { vm = fn ? fn(state, ses, ui, d) : { empty: t('state.empty') }; } catch (e) {
        if (window.console) console.error(e);
        hold = { kind: 'error', text: t('state.failed') };
      }
    }
    document.title = shell.title;
    V.render({ shell: shell, id: ui.page, page: vm, hold: hold, demo: demoModel() });
    V.toasts(ui.toasts);
  }
  // The demo bar: in film mode it shows only when the film opens it (TebyanApp.drawer(true)).
  function demoModel() {
    return { open: ui.demo, film: film, feedOk: !state || !state.feed || state.feed.connected, role: ses.role, roles: (ses.roles || []).map(function (x) { return x.id; }) };
  }

  function refreshSession(r) { if (r && r.status === 200 && r.json && 'signed_in' in r.json) ses = r.json; }
  function done(r, okText) {
    if (r.status >= 200 && r.status < 300) { if (okText) toast(okText); return true; }
    toast(reasonOf(r));
    return false;
  }
  // After a sign-in as another role: the state on hand is that other role's, so fetch this role's and open the page.
  function switched(r, page) {
    refreshSession(r);
    loadErr = null;
    ui.shift = null;
    var p = fetchState();
    go(page || homeOf());
    return p;
  }

  var H = {
    t: t,
    pagesOf: function (sec) { var s = (ses.sections || []).filter(function (x) { return x.id === sec; })[0]; return s ? s.pages : []; },
    nav: function (p) { if (location.hash !== '#/' + p) location.hash = '#/' + p; else route(); },
    home: function () { H.nav(ses.signed_in ? homeOf() : ''); },
    // v9: the front door, and opening any feature from anywhere (its role is chosen here, not by the visitor)
    door: function () { H.nav('start'); },
    open: function (p) {
      var V9 = window.TebyanV9, r = V9 && V9.roleOf(p, ses);
      if (ses.signed_in && ses.pages && ses.pages[p]) return H.nav(p);
      if (r) return H.become(r, p);
      return H.nav(p);
    },
    lang: function () {
      return post('/session/lang', { lang: lang() === 'ar' ? 'en' : 'ar' }).then(function (r) { refreshSession(r); render(); });
    },
    roles: function () { H.nav('roles'); },
    chooseRole: function () { H.nav('roles'); },
    signin: function (role) {
      return post('/session/signin', { role: role }).then(function (r) {
        if (!done(r)) return null;
        ui.page = null;
        return switched(r);
      });
    },
    signout: function () {
      return post('/session/signout', {}).then(function (r) {
        refreshSession(r); ui.demo = false; loadErr = null;
        if (location.hash !== '#/') location.hash = '#/'; else route();
        fetchState();
      });
    },
    // the demo bar's role switch: the new role's home page, with the new role's state
    switchRole: function (role) { return H.signin(role); },
    // story mode: sign in as a role and open one page; resolves when that page is on screen with this role's state
    become: function (role, page) {
      return post('/session/signin', { role: role }).then(function (r) { return switched(r, page); })
        .then(function () { return new Promise(function (res) { setTimeout(res, 50); }); });
    },
    // «أعد المحاولة»: load this role's state again and build the page anew
    retry: function () { loadErr = null; V.reset(); render(); return fetchState(); },
    hold: function () { if (!ses || mode !== 'app') return null; var x = holdOf(); return x ? x.kind : V.failed() ? 'error' : null; },
    // the story starts with a reset: when this session has work to lose, ask first (never in film mode)
    story: function () {
      var S = window.TebyanStory;
      if (!S || S.playing()) return;
      if (film || !dirty()) return S.play();
      V.ask({ title: t('v9.ask.story.t'), text: t('v9.ask.story.s'), ok: t('v9.ask.story.ok'), back: document.activeElement })
        .then(function (yes) { if (yes) S.play(); });
    },
    dirty: dirty,
    // kept for the film tooling: opens (or closes) the demo bar's controls
    drawer: function (open) { ui.demo = !!open; if (ses && mode === 'app') render(); },
    reset: function () {
      return post('/reset', {}).then(function (r) {
        if (done(r, t('drawer.resetDone'))) { ui.shift = null; if (film) ui.demo = false; return fetchState(); }
        return null;
      });
    },
    feed: function (on) {
      return post(on ? '/feed/reconnect' : '/feed/disconnect', {}).then(function (r) { done(r); if (film) ui.demo = false; return fetchState(); });
    },
    ask: function (shiftKey) {
      post('/requests', { shift_key: shiftKey, extra: 1 }).then(function (r) {
        if (done(r)) toast(t('toast.requested', { id: r.json.request.id }), { label: t('page.requests.name'), page: 'requests' });
        fetchState();
      });
    },
    // a decision card (art direction swap §7): approve or decline, logged by the server and applied through the
    // same action a person would take (a nurse request, its decision, a transfer)
    decide: function (cardId, option, decision) {
      post('/decisions', { card: cardId, option: option, decision: decision }).then(function (r) {
        if (done(r)) {
          var q = r.json && r.json.effect && r.json.effect.request;
          if (q && cardId === 'tonight') toast(t('toast.requested', { id: q.id }), { label: t('page.requests.name'), page: 'requests' });
          else toast(t('dc.logged'));
        }
        fetchState();
      });
    },
    select: function (k) { ui.shift = k; render(); },
    post: post, fetchState: fetchState, toast: toast, reasonOf: reasonOf,
    session: function () { return ses; }, state: function () { return state; }, ui: function () { return ui; }, render: render,
    calls: function () { return calls; },
    dict: function () { return dict(); }
  };
  window.TebyanApp = H;

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.demo && !document.querySelector('dialog[open]')) H.drawer(false);
  });
  var rt = null;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(V.resized, 150); });
  window.addEventListener('hashchange', route);

  // Film mode (?film=1): the raw takes for the film (night build §9) hide the demo bar and the toasts; the
  // simulation badge stays on every frame.
  if (film) document.documentElement.classList.add('film');
  V.mount(app, H);
  // v8 (the calm redesign, 3/12): each redesigned area keeps its words in console/i18n/v8/<area>.<lang>.json,
  // merged over the base dictionaries (a missing file is skipped).
  var V8_AREAS = ['shell', 'tonight', 'whatif', 'network', 'ems'];
  function v8Words(lng) {
    return Promise.all(V8_AREAS.map(function (a) { return getJson('i18n/v8/' + a + '.' + lng + '.json').then(function (x) { return x.status === 200 && x.json ? x.json : {}; }, function () { return {}; }); }));
  }
  Promise.all([getJson('i18n/ar.json'), getJson('i18n/en.json'), getJson('/session'), getJson('audio/calls.json'), v8Words('ar'), v8Words('en')]).then(function (r) {
    dicts.ar = Object.assign.apply(null, [{}, r[0].json].concat(r[4])); dicts.en = Object.assign.apply(null, [{}, r[1].json].concat(r[5])); ses = r[2].json; calls = r[3].json;
    route();
    fetchState();
    var es = new EventSource('/events');
    es.addEventListener('state', function () { fetchState(); });
    es.onopen = function () { if (lost) { lost = false; fetchState(); } };
  }, function () {
    app.textContent = 'تعذّر الاتصال بخادم تبيان. · Could not reach the Tebyan server.';
  });
})();
