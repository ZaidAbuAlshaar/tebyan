/* Film time controller (build-time only; injected by tools/film/take.js before the page's own scripts).
   Until __film.freeze() the page runs in real time. After it, the page's clock (performance.now, Date.now), its
   timers, requestAnimationFrame and every CSS animation and transition move only when the recorder calls
   __film.advance(ms), so each captured frame is exactly 1/30 s after the last, however long a screenshot takes.
   Network replies still arrive in real time; they simply land on the next frame. */
(function () {
  if (window.__film) return;
  var perf = performance.now.bind(performance), dnow = Date.now;
  var rRaf = window.requestAnimationFrame.bind(window), rCaf = window.cancelAnimationFrame.bind(window);
  var rSet = window.setTimeout.bind(window), rClr = window.clearTimeout.bind(window);
  var rSetI = window.setInterval.bind(window), rClrI = window.clearInterval.bind(window);
  var frozen = false, vt = 0, base = 0, dbase = 0, next = 1e7;
  var timers = new Map(), rafs = new Map(), born = new WeakMap();
  performance.now = function () { return frozen ? base + vt : perf(); };
  Date.now = function () { return frozen ? dbase + vt : dnow(); };
  window.requestAnimationFrame = function (cb) { if (!frozen) return rRaf(cb); var id = next++; rafs.set(id, cb); return id; };
  window.cancelAnimationFrame = function (id) { if (rafs.has(id)) rafs.delete(id); else rCaf(id); };
  window.setTimeout = function (fn, ms) {
    var args = Array.prototype.slice.call(arguments, 2);
    if (!frozen) return rSet.apply(null, [fn, ms].concat(args));
    var id = next++; timers.set(id, { at: vt + (+ms || 0), fn: fn, args: args, every: 0 }); return id;
  };
  window.clearTimeout = function (id) { if (timers.has(id)) timers.delete(id); else rClr(id); };
  window.setInterval = function (fn, ms) {
    var args = Array.prototype.slice.call(arguments, 2);
    if (!frozen) return rSetI.apply(null, [fn, ms].concat(args));
    var id = next++; timers.set(id, { at: vt + Math.max(1, +ms || 0), fn: fn, args: args, every: Math.max(1, +ms || 0) }); return id;
  };
  window.clearInterval = function (id) { if (timers.has(id)) timers.delete(id); else rClrI(id); };
  function seek() {
    (document.getAnimations ? document.getAnimations() : []).forEach(function (a) {
      try {
        if (!born.has(a)) { born.set(a, vt - (a.currentTime || 0)); a.pause(); }
        a.currentTime = Math.max(0, vt - born.get(a));
      } catch (e) { /* finished or removed */ }
    });
  }
  window.__film = {
    freeze: function () { if (frozen) return; base = perf(); dbase = dnow(); vt = 0; frozen = true; seek(); },
    now: function () { return vt; },
    advance: function (ms) {
      var target = vt + ms, guard = 0;
      for (;;) {
        var due = null;
        timers.forEach(function (t, id) { if (t.at <= target && (!due || t.at < due.t.at)) due = { id: id, t: t }; });
        if (!due || ++guard > 5000) break;
        vt = Math.max(vt, due.t.at);
        if (due.t.every) due.t.at += due.t.every; else timers.delete(due.id);
        try { due.t.fn.apply(window, due.t.args); } catch (e) { console.error(e); }
      }
      vt = target;
      var cbs = Array.from(rafs.values()); rafs.clear();
      var now = base + vt;
      cbs.forEach(function (cb) { try { cb(now); } catch (e) { console.error(e); } });
      seek();
      return vt;
    },
    // resolves after the browser has styled and painted the frame just advanced to
    painted: function () { return new Promise(function (res) { rRaf(function () { rRaf(function () { seek(); res(vt); }); }); }); }
  };
})();
