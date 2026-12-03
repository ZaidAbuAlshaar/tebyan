'use strict';
/* Story mode «شاهد العرض» (night build §6): the whole story in the visitor's own session, with captions, in the UI
   language (Arabic with the Arabic call, English with the English call). Pause, skip, exit (and Escape); it ends on
   the front door. Every number on screen is the engine's: the story only clicks what a person would click, and its
   captions carry no figure of their own.
   Round 2 (3/12): the story follows the one question. A soft ring («.story-spot», v9.css) moves to the part the
   caption speaks of, so no frame stands still for long.
   Round 3 (3/12): leaving is final. Each play carries its own run token; every pause, page switch, click and post in
   its chain checks the token first and stops once the story is left (Exit, Escape, or its own end), and every timer
   it started is cleared. If the story cut the Hakeem feed, leaving puts it back before anything else, so the next
   visitor never meets a cut line. The order ends on good news: the request and its approval, the feed cut and
   back, then the nearest free bed and its approved transfer, then the end card. */
(function (root) {
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, btn = h.btn;
  function H() { return h.H(); }
  function T(k, v) { return H().t(k, v); }
  var run = null;
  var GONE = { gone: true };    // the reason a left story's chain stops: not an error, nothing to report

  function calm() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // Fix plan §9.1: the story clicks the same elements the film does, by their data-film hooks (contract §5, §7 item
  // 10), never by their look or their words.
  function find(sel) { return document.querySelector(/^[.[#]/.test(sel) ? sel : '[data-film="' + sel + '"]'); }
  function ready(sel) { var e = find(sel); return !!e && !e.disabled && e.getAttribute('aria-disabled') !== 'true'; }
  // The ring on the part the caption speaks of: one at a time, gone when the story ends.
  function unspot() {
    Array.prototype.forEach.call(document.querySelectorAll('.story-spot'), function (x) { x.classList.remove('story-spot'); });
  }

  // One play's own tools. Each one checks that this play is still the one on screen; once it is not, the chain
  // stops there (a rejected promise), so nothing is clicked, posted or drawn after the visitor left.
  function kit(me) {
    function live() { return run === me && !me.dead; }
    function check() { if (!live()) throw GONE; }
    function later(fn, ms) {
      var id = setTimeout(function () { var n = me.timers.indexOf(id); if (n >= 0) me.timers.splice(n, 1); fn(); }, ms);
      me.timers.push(id);
    }
    // A server call of the story's own: leaving waits for it to land before it signs out (so a late reply never
    // lands on the next visitor's session), and its reply only goes on while the story is still playing.
    function track(p) {
      var q = Promise.resolve(p);
      me.busy = me.busy.then(function () { return q; }).catch(function () { return null; });
      return q.then(function (v) { check(); return v; });
    }
    // A pause of the story's own: it waits while paused, and «التالي» cuts every pause left in the step on screen.
    function sleep(ms) {
      return new Promise(function (res, rej) {
        var left = ms, last = Date.now(), step = me.step;
        (function tick() {
          if (!live()) return rej(GONE);
          if (me.skip === step) return res();
          var now = Date.now();
          if (!me.paused) left -= now - last;
          last = now;
          if (left <= 0) return res();
          later(tick, 50);
        })();
      });
    }
    // Wait for the page to reach a state (a page drawn, a call read): never cut by «التالي», so a skipped step still
    // leaves the scenario where the next one expects it; gives up after max ms of play.
    function until(test, max) {
      return new Promise(function (res, rej) {
        var left = max || 8000, last = Date.now();
        (function tick() {
          if (!live()) return rej(GONE);
          var ok = false;
          try { ok = !!test(); } catch (e) { ok = false; }
          if (ok) return res(true);
          var now = Date.now();
          if (!me.paused) left -= now - last;
          last = now;
          if (left <= 0) return res(false);
          later(tick, 100);
        })();
      });
    }
    function become(role, page) { check(); return track(H().become(role, page)); }
    function as(role, page, rest) { return become(role, page).then(function () { return sleep(rest == null ? 700 : rest); }); }
    function post(url) { check(); return track(H().post(url, {})); }
    function fetchState() { check(); return track(H().fetchState()); }
    function nav(p) { check(); H().nav(p); }
    function pick(sel) {
      check();
      var e = find(sel);
      if (!e || e.disabled || e.getAttribute('aria-disabled') === 'true') return false;
      me.pressed = Date.now();
      e.click();
      return true;
    }
    function show(hook) {
      var e = find(hook);
      if (e) e.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      return e;
    }
    // The ring follows its part through a live re-render (a page draws a card anew when the state comes back).
    function spot(hook, opts) {
      check();
      unspot();
      me.spot = hook;
      var e = opts && opts.stay ? find(hook) : show(hook);
      if (e) e.classList.add('story-spot');
      return e;
    }
    function nospot() { check(); unspot(); me.spot = null; }
    // Bring a part to the top of the page, under the white top bar (so a page's small print above it stays out of view).
    function toTop(hook) {
      check();
      var e = find(hook);
      if (!e) return e;
      var bar = document.querySelector('.top');
      var y = e.getBoundingClientRect().top + root.pageYOffset - ((bar ? bar.getBoundingClientRect().height : 64) + 16);
      root.scrollTo({ top: Math.max(0, y), behavior: 'auto' });   // a jump, so the page's small print never slides by
      return e;
    }
    // A caption change inside a step (only once the screen shows what it says).
    function say(key) { check(); caption(me, key); }
    function tonight() {
      return as('icu', 'tonight').then(function () { pick('tn-view-dash'); return until(function () { return find('tn-answer'); }, 4000); })
        .then(function () { check(); root.scrollTo(0, 0); });
    }
    // The forecast is back on screen: the line is connected and tonight's answer is drawn again.
    function forecastBack() {
      var s = H().state();
      return !!(s && s.feed && s.feed.connected && find('tn-answer'));
    }
    return { live: live, check: check, later: later, sleep: sleep, until: until, as: as, post: post, fetchState: fetchState,
      nav: nav, pick: pick, press: pick, spot: spot, nospot: nospot, toTop: toTop, say: say, tonight: tonight, forecastBack: forecastBack };
  }

  // §6 timeline, round 3. [seconds, caption, action]; a step that runs long only pushes the next one later.
  function steps(k, me) {
    return [
      // the front door: what Tebyan answers
      [0, 'story.c1', function () {
        k.nav('start');
        return k.until(function () { return find('.v9-door-q'); }, 3000)
          .then(function () { k.spot('.v9-door-q'); return k.sleep(2000); })
          .then(function () { k.spot('.v9-d-main'); });
      }],
      // tonight's answer, and the reason under it
      [4, 'story.c2', function () {
        return k.tonight().then(function () { k.spot('tn-answer'); return k.sleep(3200); }).then(function () { k.spot('why-panel'); });
      }],
      // the 2,000 nights behind the answer
      [11, 'story.c3b', function () {
        // v10: the 2,000 nights pour in again on cue, while the eye is on the chart
        k.spot('tn-hist'); k.press('tn-replay');
        return k.sleep(4200).then(function () { k.spot('.tn9-foot'); });
      }],
      // an ambulance call on the radio, played in the visitor's language
      [19, 'story.c4', function () {
        var lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
        return k.as('ems', 'ems-new').then(function () { return k.until(function () { return find('ems-play'); }, 4000); })
          .then(function () { k.pick('[data-film="ems-lang"][data-lang="' + lang + '"]'); return k.sleep(400); })
          .then(function () { k.pick('[data-film="ems-library"] [data-call="0"]'); return k.sleep(500); })
          .then(function () { k.spot('ems-player'); k.press('ems-play'); return k.sleep(2200); })
          // v10: the fields fill as the crew speaks, so the eye goes to them while the call plays
          .then(function () { k.spot('ems-fields'); return k.until(function () { return ready('ems-check'); }, 14000); });
      }],
      // counts only leave: checked by a person, then sent
      [34, 'story.c5', function () {
        k.spot('ems-fields');
        return k.sleep(2600).then(function () { k.press('ems-check'); return k.sleep(900); })
          .then(function () { k.press('ems-send'); return k.until(function () { var a = find('ems-ack'); return a && a.textContent.trim(); }, 5000); })
          .then(function () { k.spot('ems-col3'); });
      }],
      // tonight changed: the answer turns, with its reason
      [42, 'story.c6', function () {
        return k.tonight().then(function () { k.spot('tn-hist'); return k.sleep(2600); }).then(function () { k.spot('tn-answer'); });
      }],
      [47, 'story.c7', function () { k.spot('why-panel'); return Promise.resolve(); }],
      // the one action: one more nurse
      [51, 'story.c8', function () {
        k.spot('tn-action');
        return k.sleep(1800).then(function () { k.press('tn-action'); return k.sleep(1600); }).then(function () { k.spot('why-panel'); });
      }],
      // the head of nursing approves, assigns a pool nurse, confirms: a short beat that rings only the buttons
      // pressed, then straight back to tonight (the slot is short on purpose, so the page does not linger)
      [56, 'story.c11', function () {
        return k.as('nursing', 'risk', 0).then(function () { return k.until(function () { return ready('req-approve'); }, 4000); })
          .then(function () { k.toTop('.nb-open'); k.spot('req-approve', { stay: true }); return k.sleep(650); })
          .then(function () { k.press('req-approve'); return k.until(function () { return ready('req-assign'); }, 4000); })
          .then(function () { k.spot('req-assign', { stay: true }); return k.sleep(350); })
          // the risk page assigns at once; the requests table opens a side panel with its own button first
          .then(function () { k.press('req-assign'); return k.until(function () { return ready('req-assign-ok') || ready('req-confirm'); }, 3000); })
          .then(function () { k.press('req-assign-ok'); return k.until(function () { return ready('req-confirm'); }, 4000); })
          .then(function () { k.spot('req-confirm', { stay: true }); return k.sleep(350); })
          .then(function () { k.press('req-confirm'); return k.until(function () { return !ready('req-confirm'); }, 2000); });
      }],
      // tonight again: the approved nurse is on the answer
      // (the caption waits for tonight to be drawn, so it never sits on the nursing page)
      [58, null, function () {
        return k.tonight().then(function () { k.say('story.c12'); k.spot('.tn9-status'); return k.sleep(2600); }).then(function () { k.spot('tn-answer'); });
      }],
      // the feed cut: no data, no forecast. Then back; the caption says so only once the answer is drawn again.
      [64, 'story.c10', function () {
        return k.tonight().then(function () { me.feedCut = true; return k.post('/feed/disconnect'); })
          .then(function () { return k.fetchState(); }).then(function () { k.nospot(); return k.sleep(2000); })
          .then(function () { k.spot('times', { stay: true }); return k.sleep(1200); })
          .then(function () { return k.post('/feed/reconnect'); })
          .then(function (r) { if (r && r.status >= 200 && r.status < 300) me.feedCut = false; return k.fetchState(); })
          .then(function () { return k.until(k.forecastBack, 6000); })
          .then(function (back) {
            if (!back) return null;
            k.say('story.c14'); k.spot('tn-answer');
            return k.sleep(2400);
          });
      }],
      // nearby hospitals: the map of Amman, then the nearest free bed
      [72, null, function () {
        return k.as('beds', 'network').then(function () { return k.until(function () { return find('net-map'); }, 4000); })
          .then(function () { k.say('story.c9'); k.spot('net-map'); return k.sleep(2600); })
          .then(function () { k.spot('net-list'); });
      }],
      // the transfer: proposed, then approved by a person
      [79, 'story.c13', function () {
        k.spot('net-proposal');
        return k.sleep(2200).then(function () { k.press('net-approve'); return k.sleep(1800); }).then(function () { k.spot('net-proposal'); });
      }],
      [86, '', function () { k.nospot(); endCard(true); return Promise.resolve(); }],
      [93, null, null]
    ];
  }

  function caption(me, key) {
    var cap = me.ui.cap;
    if (key === '') { txt(cap, ''); return; }
    txt(cap, T(key)); cap.classList.remove('roll'); void cap.offsetWidth; cap.classList.add('roll');
  }
  function bar() {
    var b = el('div', 'story-bar');
    var prog = el('div', 'story-prog'); var fill = el('i'); prog.append(fill);
    var cap = el('p', 'story-cap');
    cap.setAttribute('aria-live', 'polite');
    var pause = btn('btn-sm', T('story.pause'), function () { if (!run) return; run.paused = !run.paused; txt(pause, T(run.paused ? 'story.resume' : 'story.pause')); });
    var skip = btn('btn-sm', T('story.skip'), function () { if (run) run.skip = run.step; });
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
  // Escape leaves the story, like every other overlay
  function onKey(e) {
    if (e.key === 'Escape' && run) { e.preventDefault(); stop(); }
  }
  // Leaving (Exit, Escape, or the story's own end): the screen clears at once; then, once the story's last server
  // call has landed (and a click's own post has had a moment to go out), the feed goes back on if the story cut it,
  // and the visitor is signed out to the front door.
  function stop() {
    var me = run;
    if (!me) return;
    me.dead = true;
    run = null;
    me.timers.forEach(clearTimeout); me.timers.length = 0;
    clearInterval(me.tick);
    if (me.ui) me.ui.root.remove();
    document.body.classList.remove('story-on');
    document.removeEventListener('keydown', onKey, true);
    unspot();
    endCard(false);
    var grace = Math.max(0, 400 - (Date.now() - (me.pressed || 0)));
    me.busy.then(function () { return new Promise(function (res) { setTimeout(res, grace); }); })
      .then(function () {
        if (!me.feedCut) return null;
        return H().post('/feed/reconnect', {}).then(function (r) { if (r && r.status >= 200 && r.status < 300) me.feedCut = false; });
      })
      .catch(function () { return null; })
      .then(function () { return H().signout(); });
  }

  function play() {
    if (run) return;
    var me = { paused: false, skip: -2, step: -1, dead: false, spot: null, t0: Date.now(), timers: [], busy: Promise.resolve(),
      feedCut: false, pressed: 0 };
    run = me;
    // v10: still inside the visitor's click: let the call's players sound later in the story (some browsers allow
    // sound only on an element first played inside a click). Film mode stays silent (unlock does nothing there).
    if (root.TebyanEms && root.TebyanEms.unlock) { try { root.TebyanEms.unlock(); } catch (e) { /* the story goes on */ } }
    H().drawer(false);
    me.ui = bar();
    document.addEventListener('keydown', onKey, true);
    var k = kit(me);
    var list = steps(k, me), clock = 0, total = list[list.length - 1][0];
    me.tick = setInterval(function () {
      if (!k.live()) { clearInterval(me.tick); return; }
      if (!me.paused) clock += 0.25;
      if (me.spot) {
        var e = find(me.spot);
        if (e && !e.classList.contains('story-spot')) { unspot(); e.classList.add('story-spot'); }
      }
      me.ui.fill.style.width = Math.min(100, clock / total * 100).toFixed(1) + '%';
    }, 250);
    var i = 0;
    function next() {
      if (!k.live()) return;
      if (i >= list.length - 1) { stop(); return; }
      var s = list[i], left = list[i + 1][0] - s[0];
      me.step = i;
      if (s[1] != null) caption(me, s[1]);
      var started = Date.now();
      Promise.resolve().then(function () { return s[2] ? s[2]() : null; })
        .catch(function (e) { if (e === GONE) throw e; /* any other failure: the story carries on */ })
        .then(function () { return k.sleep(Math.max(0, left * 1000 - (Date.now() - started))); })
        .then(function () { i++; next(); }, function () { /* left: nothing more runs */ });
    }
    k.post('/reset').then(next, function () { /* left before it began */ });
  }

  root.TebyanStory = { play: play, stop: stop, playing: function () { return !!run; } };
})(this);
