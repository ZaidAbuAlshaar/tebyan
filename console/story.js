'use strict';
/* Story mode «شاهد العرض» (night build §6): the whole story in the visitor's own session, with captions, in the UI
   language (Arabic with the Arabic call, English with the English call). Pause, skip and exit; it ends on the
   sign-in page. Every number on screen is the engine's: the story only clicks what a person would click. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, btn = h.btn;
  function H() { return h.H(); }
  function T(k, v) { return H().t(k, v); }
  var run = null;

  function sleep(ms) {
    return new Promise(function (res) {
      var left = ms, last = Date.now();
      (function tick() {
        if (!run || run.dead) return res();
        if (run.skip) { run.skip = false; return res(); }
        var now = Date.now();
        if (!run.paused) left -= now - last;
        last = now;
        if (left <= 0) return res();
        setTimeout(tick, 50);
      })();
    });
  }
  function clickText(label) {
    var b = Array.prototype.filter.call(document.querySelectorAll('button'), function (x) { return x.textContent.indexOf(label) >= 0 && !x.disabled && x.getAttribute('aria-disabled') !== 'true'; })[0];
    if (b) b.click();
    return !!b;
  }
  function as(role, page) { return H().become(role, page).then(function () { return sleep(700); }); }
  // Fix plan §9.1: the story clicks the same elements the film does, by their data-film hooks (contract §5, §7 item
  // 10), never by their look or their words.
  function pick(sel) {
    var e = document.querySelector(sel);
    if (!e || e.disabled || e.getAttribute('aria-disabled') === 'true') return false;
    e.click();
    return true;
  }
  function press(hook) { return pick('[data-film="' + hook + '"]'); }
  function show(hook) {
    var e = document.querySelector('[data-film="' + hook + '"]');
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (e) e.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  }

  // §6 timeline, on the new screens (fix plan §9.1): decision-first Tonight and its floor plan, the EMS review and
  // confirm, the request's steps (approve, assign a pool nurse, confirm), the transfer approved, the feed cut.
  // [seconds, caption, action]
  function steps() {
    return [
      [0, 'story.c1', function () { H().nav('roles'); return sleep(2500).then(function () { return as('icu', 'tonight'); }).then(function () { press('tn-view-dash'); }); }],
      [6, 'story.c2', function () { show('dist'); return Promise.resolve(); }],
      [16, 'story.c3', function () { return as('icu', 'hours72').then(function () { H().select(1); }); }],
      [26, 'story.c4', function () {
        var lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
        return as('ems', 'ems-new').then(function () { pick('[data-film="ems-lang"][data-lang="' + lang + '"]'); return sleep(500); })
          .then(function () { pick('[data-film="ems-library"] [data-call="0"]'); return sleep(700); }).then(function () { press('ems-play'); });
      }],
      [44, 'story.c5', function () { press('ems-check'); return sleep(1000).then(function () { press('ems-send'); }); }],
      [52, 'story.c6', function () { return as('icu', 'tonight').then(function () { press('tn-view-dash'); }); }],
      [64, 'story.c7', function () { show('why-panel'); return Promise.resolve(); }],
      [72, 'story.c8', function () {
        return sleep(900).then(function () { press('tn-action'); return sleep(3000); })
          .then(function () { return as('nursing', 'risk'); }).then(function () { show('req-approve'); return sleep(2000); })
          .then(function () { press('req-approve'); return sleep(2400); })
          .then(function () { press('req-assign'); return sleep(400); }).then(function () { press('req-assign-ok'); return sleep(2000); })
          .then(function () { press('req-confirm'); return sleep(2400); })
          .then(function () { return as('icu', 'tonight'); }).then(function () { press('tn-view-floor'); });
      }],
      [96, 'story.c9', function () { return as('beds', 'network').then(function () { show('net-proposal'); return sleep(3000); }).then(function () { press('net-approve'); }); }],
      [108, 'story.c10', function () {
        return as('icu', 'tonight').then(function () { press('tn-view-dash'); return H().post('/feed/disconnect', {}); }).then(function () { H().fetchState(); return sleep(6000); })
          .then(function () { return H().post('/feed/reconnect', {}); }).then(function () { H().fetchState(); });
      }],
      [120, 'story.end', function () { endCard(true); return Promise.resolve(); }],
      [128, null, null]
    ];
  }

  function bar() {
    var b = el('div', 'story-bar');
    var prog = el('div', 'story-prog'); var fill = el('i'); prog.append(fill);
    var cap = el('p', 'story-cap');
    var pause = btn('btn-sm', T('story.pause'), function () { if (!run) return; run.paused = !run.paused; txt(pause, T(run.paused ? 'story.resume' : 'story.pause')); });
    var skip = btn('btn-sm', T('story.skip'), function () { if (run) run.skip = true; });
    var exit = btn('btn-sm btn-quiet', T('story.exit'), function () { stop(); });
    b.append(prog, cap, pause, skip, exit);
    document.body.append(b);
    document.body.classList.add('story-on');
    return { root: b, cap: cap, fill: fill };
  }
  function endCard(on) {
    var old = document.querySelector('.story-end');
    if (old) old.remove();
    if (!on) return;
    // the end card (swap §2): a petrol block with the wordmark and a teal edge, the note on the canvas beside it
    var c = el('div', 'story-end');
    var word = el('div', 'se-word');
    word.append(el('div', 'word', T('app.name')), el('p', 'line', T('story.end')));
    var note = el('div', 'se-note');
    var img = el('img'); img.src = 'logo.png'; img.alt = '';
    note.append(img, el('p', 'small', T('story.note')));
    c.append(word, note);
    document.body.append(c);
  }
  function stop() {
    if (!run) return;
    run.dead = true;
    if (run.ui) run.ui.root.remove();
    document.body.classList.remove('story-on');
    endCard(false);
    run = null;
    H().post('/session/signout', {}).then(function () { H().signout(); });
  }

  function play() {
    if (run) return;
    run = { paused: false, skip: false, dead: false, t0: Date.now() };
    H().drawer(false);
    run.ui = bar();
    var list = steps(), clock = 0, total = list[list.length - 1][0];
    var tick = setInterval(function () {
      if (!run) { clearInterval(tick); return; }
      if (!run.paused) clock += 0.25;
      run.ui.fill.style.width = Math.min(100, clock / total * 100).toFixed(1) + '%';
    }, 250);
    H().post('/reset', {}).then(function () {
      var i = 0;
      (function next() {
        if (!run || run.dead) return;
        if (i >= list.length - 1) { clearInterval(tick); stop(); return; }
        var s = list[i], until = list[i + 1][0] - s[0];
        if (s[1]) { txt(run.ui.cap, T(s[1])); run.ui.cap.classList.remove('roll'); void run.ui.cap.offsetWidth; run.ui.cap.classList.add('roll'); }
        var started = Date.now();
        Promise.resolve(s[2] ? s[2]() : null).catch(function () { /* the story carries on */ }).then(function () {
          var spent = Date.now() - started;
          return sleep(Math.max(0, until * 1000 - spent));
        }).then(function () { i++; next(); });
      })();
    });
  }

  root.TebyanStory = { play: play, stop: stop, playing: function () { return !!run; } };
})(this);
