'use strict';
/* الإشارات (fix plan §1.3 and §6, work contract §4 D): what came in, and what actually happened.
   - الإشارات الواردة (ICU): every call and OR list that changed the forecast. The ICU records how many injured really
     arrived, and how many booked operations were cancelled. The OR count starts empty («عدد العمليات الملغاة من أصل
     4»), says what it will record before saving («ستسجّل إلغاء N من 4 عمليات»), and can be corrected later with a
     reason (entry_error, or_update, late_cancel); the server logs each correction and keeps it on the list.
   - النداءات المرسلة (EMS): its own calls with their status (active, cancelled, replaced), the hospital's ACK time,
     update and cancel. It reads only the EMS keys of /state (TebyanEms.emsView: no hospital data).
   - قائمة العمليات and تحديثات الإشغال: out of the menus (the super admin sends both from hakeem); kept working.
   (المستخدمون والأدوار moved to pages-admin.js, stream B3.) */
(function (root) {
  var NODE = typeof module === 'object' && module.exports;
  var A = NODE ? require('./adapter.js') : root.TebyanAdapter;

  /* ---------- the pure part (tests/fix-em.test.js) ---------- */
  var REASONS = ['entry_error', 'or_update', 'late_cancel'];
  function choicesOf(total) { var out = []; for (var i = 0; i <= total; i++) out.push(i); return out; }
  // Recording an OR list's cancellations: nothing is picked until someone picks; the sentence says what will be saved.
  function orModel(l, pick, c) {
    var has = typeof pick === 'number' && pick >= 0 && pick <= l.total;
    return {
      label: c.T('em.or.field', { total: l.total }),
      choices: choicesOf(l.total),
      picked: has ? pick : null,
      confirm: has ? c.T('em.or.confirm', { n: pick, total: l.total }, l.total) : c.T('em.or.pick'),
      why: has ? null : c.T('em.or.why'),
      body: has ? { list_id: l.id, cancelled: pick } : null
    };
  }
  // A later correction: the right number and a reason, both picked, and different from what is recorded now.
  function fixModel(l, pick, reason, c) {
    var hasN = typeof pick === 'number' && pick >= 0 && pick <= l.total, hasR = REASONS.indexOf(reason) >= 0;
    var why = !hasN || !hasR ? c.T('em.or.fixWhy') : (pick === l.cancelled ? c.T('em.or.fixSame') : null);
    return {
      label: c.T('em.or.fixField', { total: l.total }),
      now: c.T('em.or.fixNow', { n: l.cancelled, total: l.total }),
      choices: choicesOf(l.total),
      reasons: REASONS.map(function (r) { return { id: r, text: c.T('em.or.r.' + r) }; }),
      confirm: why ? null : c.T('em.or.fixConfirm', { from: l.cancelled, to: pick, total: l.total, reason: c.T('em.or.r.' + reason) }),
      why: why,
      body: why ? null : { list_id: l.id, cancelled: pick, reason: reason }
    };
  }
  function historyOf(l, c) {
    return (l.corrections || []).map(function (k) {
      return c.T('em.or.histRow', { time: c.hhmm(k.at), from: k.from, to: k.to, reason: c.T('em.or.r.' + k.reason) });
    });
  }
  var api = { REASONS: REASONS, orModel: orModel, fixModel: fixModel, historyOf: historyOf };
  if (NODE) { module.exports = api; return; }
  root.TebyanSignals = api;

  /* ---------- the pages ---------- */
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn, card = h.card;
  function H() { return h.H(); }
  function T(k, v, n) { return H().t(k, v, n); }
  function ctx() { return A.ctx(H().dict()); }
  function lang() { return (H().session() || {}).lang || 'ar'; }
  function L(o, base) { return o ? (o[base + '_' + lang()] || o[base + '_ar'] || '') : ''; }
  function act(name) { var s = H().session(); return !!(s && s.acts && s.acts.indexOf(name) >= 0); }
  function frame(main, id) { h.pageHead(main, id); var c = card(); main.append(c); return { c: c, pick: {} }; }
  function E() { return root.TebyanEms; }
  // Rows in a given order; existing nodes move only when the order changed (so focus stays put).
  function place(list, nodes) {
    var cur = Array.prototype.slice.call(list.children);
    if (cur.length === nodes.length && cur.every(function (n, i) { return n === nodes[i]; })) return;
    clear(list);
    nodes.forEach(function (n) { list.append(n); });
  }
  function triLine(e, counts, c) {
    clear(e);
    ['red', 'yellow', 'green'].forEach(function (k) {
      var t = el('span', 'tri');
      var v = el('b', 'v', String(counts[k])); v.dir = 'ltr';
      t.append(el('i', 'em-dot em-dot-' + k), v, el('span', null, c.T('tri.' + k)));
      e.append(t);
    });
  }
  function statusPill(s, c) {
    var st = s.status || 'active';
    if (st === 'cancelled') return el('span', 'pill pill-calm', c.T('em.status.cancelled'));
    if (st === 'replaced') return el('span', 'pill pill-calm', c.T('em.status.replaced', { id: c.ltr(s.replaced_by || '') }));
    return el('span', 'pill pill-info', c.T('em.status.active'));
  }
  function callHead(e, s, c) {
    clear(e);
    // r2: what happened leads the line; the internal code (S009…) closes it, small
    e.append(el('span', null, c.T('v8.ems.sent.sim', { cause: c.T('cause.' + s.cause), injured: c.T('n.injured', { n: s.total }, s.total), eta: c.T('n.min', { n: s.eta_min }, s.eta_min) })), statusPill(s, c), h.ltr(s.id, 'em-id'));
  }
  function stepper(onDec, onInc) {
    var r = { root: el('div', 'sg-step') };
    r.root.setAttribute('role', 'group');
    r.dec = btn('em-sb', '−', onDec);
    r.val = el('b', 'v em-sv'); r.val.dir = 'ltr'; r.val.setAttribute('aria-live', 'polite');
    r.inc = btn('em-sb', '+', onInc);
    r.root.append(r.dec, r.val, r.inc);
    return r;
  }
  // A labelled radio group of numbers or reasons (fix plan §8: single choices as radio groups).
  function radios(name, items, onPick) {
    var box = el('div', 'em-chips');
    box.setAttribute('role', 'radiogroup');
    var list = items.map(function (it) {
      var lab = el('label', 'em-chip');
      var i = el('input'); i.type = 'radio'; i.name = name; i.value = String(it.value);
      i.addEventListener('change', function () { if (i.checked) onPick(it.value); });
      var s = el('span', null, it.text);
      if (typeof it.value === 'number') { s.classList.add('v'); s.dir = 'ltr'; }
      lab.append(i, s);
      box.append(lab);
      return i;
    });
    return { root: box, inputs: list, set: function (v) { list.forEach(function (i) { i.checked = v !== null && v !== undefined && i.value === String(v); }); } };
  }
  var uid = 0;

  /* ---------- الإشارات الواردة (ICU) ---------- */
  V.page('incoming', {
    build: function (main) {
      h.pageHead(main, 'incoming');
      var x = { sig: {}, or: {}, pick: {} };
      x.calls = card('sg-card'); x.callsH = el('h2', 'sg-h'); x.callsS = el('p', 'sg-sub'); x.callsL = el('div', 'sg-list');
      x.calls.append(x.callsH, x.callsS, x.callsL);
      x.ors = card('sg-card'); x.orsH = el('h2', 'sg-h'); x.orsS = el('p', 'sg-sub'); x.orsL = el('div', 'sg-list');
      x.ors.append(x.orsH, x.orsS, x.orsL);
      x.cen = card('sg-card'); x.cenH = el('h2', 'sg-h'); x.cenL = el('div', 'sg-list');
      x.cen.append(x.cenH, x.cenL);
      x.empty = el('p', 'sg-empty'); x.orEmpty = el('p', 'sg-empty');
      main.append(x.calls, x.ors, x.cen);
      return x;
    },
    render: function (x) {
      var st = H().state(), c = ctx();
      if (!st) return;
      var can = act('incoming');
      // the ambulance calls, newest first
      txt(x.callsH, c.T('in.calls')); txt(x.callsS, c.T('em.in.callsSub'));
      var sigs = (st.signals || []).slice().reverse();
      txt(x.empty, c.T('in.none'));
      place(x.callsL, sigs.length ? sigs.map(function (s) { var r = x.sig[s.id] || (x.sig[s.id] = sigRow(x, s)); sigUpdate(x, r, s, c, can); return r.root; }) : [x.empty]);
      // the OR lists from Hakeem, newest first
      txt(x.orsH, c.T('em.or.title')); txt(x.orsS, c.T('em.or.sub'));
      var lists = (st.or_lists || []).slice().reverse();
      txt(x.orEmpty, c.T('em.or.none'));
      place(x.orsL, lists.length ? lists.map(function (l) { var r = x.or[l.id] || (x.or[l.id] = orRow(x, l)); orUpdate(x, r, l, c, can); return r.root; }) : [x.orEmpty]);
      // census updates, where this role receives them
      var cu = (st.census_updates || []).slice().reverse();
      x.cen.hidden = !cu.length;
      txt(x.cenH, c.T('in.census'));
      clear(x.cenL);
      cu.forEach(function (b) { x.cenL.append(el('div', 'li-row', c.T('in.batch', { id: b.id, a: b.admitted, d: b.discharged, aa: b.acks_aa }))); });
    }
  });

  function sigRow(x, s) {
    var r = { root: el('div', 'sg-row'), id: s.id };
    var main = el('div', 'sg-main');
    r.t = el('p', 'sg-t'); r.tri = el('p', 'sg-s'); r.when = el('p', 'sg-s');
    main.append(r.t, r.tri, r.when);
    r.side = el('div', 'sg-side');
    r.done = el('span', 'pill pill-ok');
    r.gone = el('span', 'tm');
    r.rec = el('div', 'sg-rec');
    r.q = el('span', 'sg-rec-l'); r.q.id = 'sg-q-' + (++uid);
    r.step = stepper(function () { bumpArr(x, s.id, -1); }, function () { bumpArr(x, s.id, 1); });
    r.step.root.setAttribute('aria-labelledby', r.q.id);
    r.save = btn('btn-go', '', function () { saveArr(x, r); }, 'check');
    r.err = el('p', 'err sg-full'); r.err.hidden = true;
    r.rec.append(r.q, r.step.root, r.save);
    r.side.append(r.done, r.gone, r.rec);
    r.root.append(main, r.side, r.err);
    return r;
  }
  function bumpArr(x, id, d) {
    var st = H().state(), s = (st && st.signals || []).filter(function (k) { return k.id === id; })[0];
    if (!s) return;
    var n = (typeof x.pick[id] === 'number' ? x.pick[id] : s.total) + d;
    if (n < 0 || n > s.total) return;
    x.pick[id] = n;
    H().render();
  }
  function saveArr(x, r) {
    var st = H().state(), s = (st && st.signals || []).filter(function (k) { return k.id === r.id; })[0];
    if (!s || r.busy) return;
    var n = typeof x.pick[r.id] === 'number' ? x.pick[r.id] : s.total;
    r.busy = true;
    var done = h.busy(r.save, 'save');
    H().post('/reconcile', { signal_id: r.id, arrived: n }).then(function (res) {
      r.busy = false; done();
      r.error = res.status >= 300 ? H().reasonOf(res) : null;
      H().fetchState(); H().render();
    });
  }
  function sigUpdate(x, r, s, c, can) {
    callHead(r.t, s, c);
    triLine(r.tri, s.counts, c);
    clear(r.when);
    if (s.received_at) h.segs(r.when, c.R('em.in.received', { time: c.hhmm(s.received_at) }));
    if (s.replaces) r.when.append(el('span', null, c.T('em.replaces', { id: c.ltr(s.replaces) })));
    var status = s.status || 'active', arrived = s.arrived !== null && s.arrived !== undefined;
    r.root.classList.toggle('is-gone', status !== 'active');
    r.done.hidden = !arrived;
    if (arrived) txt(r.done, c.T('in.arrived', { n: s.arrived, total: s.total }));
    r.gone.hidden = arrived || status === 'active';
    txt(r.gone, c.T('em.in.gone'));
    r.rec.hidden = arrived || status !== 'active' || !can;
    if (!r.rec.hidden) {
      var n = typeof x.pick[s.id] === 'number' ? x.pick[s.id] : s.total;
      txt(r.q, c.T('em.in.arrivedQ', { total: s.total }));
      txt(r.step.val, String(n));
      r.step.dec.setAttribute('aria-label', c.T('em.in.dec')); r.step.dec.title = c.T('em.in.dec');
      r.step.inc.setAttribute('aria-label', c.T('em.in.inc')); r.step.inc.title = c.T('em.in.inc');
      h.disable(r.step.dec, n <= 0 ? c.T('em.why.min') : null);
      h.disable(r.step.inc, n >= s.total ? c.T('em.in.max', { total: s.total }) : null);
      if (!r.busy) h.label(r.save, c.T('in.record'));
    }
    r.err.hidden = !r.error; txt(r.err, r.error || '');
  }

  function orRow(x, l) {
    var r = { root: el('div', 'sg-row'), id: l.id, fix: false, fixN: null, fixR: null, n: ++uid };
    var main = el('div', 'sg-main');
    r.t = el('p', 'sg-t'); r.ops = el('p', 'or-ops'); r.when = el('p', 'sg-s');
    main.append(r.t, r.ops, r.when);
    r.side = el('div', 'sg-side');
    r.done = el('span', 'pill pill-ok');
    r.doneAt = el('span', 'tm');
    r.fixBtn = btn('', '', function () { r.fix = true; r.fixN = null; r.fixR = null; r.error = null; H().render(); r.fixQ.focus(); }, 'refresh-cw');
    r.side.append(r.done, r.doneAt, r.fixBtn);
    // the first count: empty until picked
    r.box = el('div', 'or-box sg-full');
    r.q = el('p', 'or-q'); r.q.id = 'or-q-' + r.n; r.q.tabIndex = -1;
    r.pickG = radios('or-pick-' + r.n, choicesOf(l.total).map(function (n) { return { value: n, text: String(n) }; }), function (v) { x.pick[l.id] = v; H().render(); });
    r.pickG.root.setAttribute('aria-labelledby', r.q.id);
    r.confirm = el('p', 'or-confirm'); r.confirm.setAttribute('role', 'status');
    r.save = btn('btn-go', '', function () { saveOr(x, r); }, 'check');
    var a1 = el('div', 'or-acts'); a1.append(r.save);
    r.box.append(r.q, r.pickG.root, r.confirm, a1);
    // a later correction, with a reason
    r.fixBox = el('div', 'or-box sg-full');
    r.fixQ = el('p', 'or-q'); r.fixQ.id = 'or-fq-' + r.n; r.fixQ.tabIndex = -1;
    r.fixNow = el('p', 'tm');
    r.fixG = radios('or-fix-' + r.n, choicesOf(l.total).map(function (n) { return { value: n, text: String(n) }; }), function (v) { r.fixN = v; H().render(); });
    r.fixG.root.setAttribute('aria-labelledby', r.fixQ.id);
    r.reasonQ = el('p', 'or-q'); r.reasonQ.id = 'or-rq-' + r.n;
    r.reasonG = radios('or-reason-' + r.n, REASONS.map(function (k) { return { value: k, text: k }; }), function (v) { r.fixR = v; H().render(); });
    r.reasonG.root.setAttribute('aria-labelledby', r.reasonQ.id);
    r.fixConfirm = el('p', 'or-confirm'); r.fixConfirm.setAttribute('role', 'status');
    r.fixSave = btn('btn-go', '', function () { saveFix(x, r); }, 'check');
    r.fixBack = btn('btn-quiet', '', function () { r.fix = false; r.error = null; H().render(); r.fixBtn.focus(); });
    var a2 = el('div', 'or-acts'); a2.append(r.fixSave, r.fixBack);
    r.fixBox.append(r.fixQ, r.fixNow, r.fixG.root, r.reasonQ, r.reasonG.root, r.fixConfirm, a2);
    // the correction history
    r.hist = el('div', 'sg-full');
    r.histT = el('p', 'or-hist-t'); r.histL = el('ul', 'or-hist');
    r.hist.append(r.histT, r.histL);
    r.err = el('p', 'err sg-full'); r.err.hidden = true; r.err.setAttribute('role', 'alert');
    r.root.append(main, r.side, r.box, r.fixBox, r.err, r.hist);
    return r;
  }
  function orUpdate(x, r, l, c, can) {
    clear(r.t);
    r.t.append(el('span', null, c.T('em.or.booked', { n: l.total }, l.total)), h.ltr(l.id, 'em-id'));
    txt(r.ops, (l.ops || []).map(function (o) { return L(o, 'type') + ' · ' + L(o, 'start_label'); }).join(' — '));
    clear(r.when);
    if (l.received_at) h.segs(r.when, c.R('em.or.recv', { time: c.hhmm(l.received_at) }));
    var recorded = l.cancelled !== null && l.cancelled !== undefined;
    // recorded: the count, when, and the correction button
    r.done.hidden = !recorded;
    if (recorded) txt(r.done, c.T('in.cancelled', { n: l.cancelled, total: l.total }));
    r.doneAt.hidden = !(recorded && l.reconciled_at);
    if (!r.doneAt.hidden) h.segs(r.doneAt, c.R('em.or.doneAt', { time: c.hhmm(l.reconciled_at) }));
    r.fixBtn.hidden = !(recorded && can) || r.fix;
    h.label(r.fixBtn, c.T('em.or.fix'));
    if (!recorded) r.fix = false;
    // not recorded yet: the empty count, then the sentence it will record
    r.box.hidden = recorded || !can;
    if (!r.box.hidden) {
      var m = orModel(l, x.pick[l.id], c);
      txt(r.q, m.label);
      r.pickG.set(m.picked);
      txt(r.confirm, m.confirm);
      r.confirm.classList.toggle('is-empty', m.picked === null);
      if (!r.busy) { h.label(r.save, c.T('em.or.save')); h.disable(r.save, m.why); }
    }
    if (!recorded && !can) { r.done.hidden = false; txt(r.done, c.T('em.or.notYet')); r.done.className = 'pill pill-calm'; } else r.done.className = 'pill pill-ok';
    // the correction, once opened
    r.fixBox.hidden = !(recorded && can && r.fix);
    if (!r.fixBox.hidden) {
      var f = fixModel(l, r.fixN, r.fixR, c);
      txt(r.fixQ, f.label);
      txt(r.fixNow, f.now);
      r.fixG.set(r.fixN);
      txt(r.reasonQ, c.T('em.or.reason'));
      r.reasonG.inputs.forEach(function (i, k) { txt(i.nextSibling, f.reasons[k].text); });
      r.reasonG.set(r.fixR);
      txt(r.fixConfirm, f.confirm || f.why);
      r.fixConfirm.classList.toggle('is-empty', !f.confirm);
      if (!r.busy) { h.label(r.fixSave, c.T('em.or.fixSave')); h.disable(r.fixSave, f.why); }
      h.label(r.fixBack, c.T('em.back'));
    }
    // the history of corrections
    var hist = historyOf(l, c);
    r.hist.hidden = !hist.length;
    txt(r.histT, c.T('em.or.history'));
    clear(r.histL);
    hist.forEach(function (t) { r.histL.append(el('li', null, t)); });
    r.err.hidden = !r.error; txt(r.err, r.error || '');
  }
  function saveOr(x, r) {
    var st = H().state(), l = (st && st.or_lists || []).filter(function (k) { return k.id === r.id; })[0];
    if (!l || r.busy) return;
    var m = orModel(l, x.pick[l.id], ctx());
    if (!m.body) return;
    r.busy = true;
    var done = h.busy(r.save, 'save');
    H().post('/orlist/reconcile', m.body).then(function (res) {
      r.busy = false; done();
      r.error = res.status >= 300 ? H().reasonOf(res) : null;
      if (!r.error) delete x.pick[l.id];
      H().fetchState(); H().render();
    });
  }
  function saveFix(x, r) {
    var st = H().state(), l = (st && st.or_lists || []).filter(function (k) { return k.id === r.id; })[0];
    if (!l || r.busy) return;
    var f = fixModel(l, r.fixN, r.fixR, ctx());
    if (!f.body) return;
    r.busy = true;
    var done = h.busy(r.fixSave, 'save');
    H().post('/orlist/correct', f.body).then(function (res) {
      r.busy = false; done();
      r.error = res.status >= 300 ? H().reasonOf(res) : null;
      if (!r.error) { r.fix = false; r.fixN = null; r.fixR = null; }
      H().fetchState(); H().render();
      if (!r.error) r.fixBtn.focus();
    });
  }

  /* ---------- النداءات المرسلة (EMS): own calls only, no hospital data ---------- */
  V.page('ems-sent', {
    build: function (main) {
      h.pageHead(main, 'ems-sent');
      var x = { rows: {} };
      x.card = card('sg-card');
      x.h = el('h2', 'sg-h'); x.list = el('div', 'sg-list'); x.empty = el('p', 'sg-empty');
      x.card.append(x.h, x.list);
      main.append(x.card);
      return x;
    },
    render: function (x) {
      var v = E().emsView(H().state()), c = ctx();
      if (!v) return;
      var ses = H().session() || {}, can = ses.role === 'ems' || act('ems-new');
      txt(x.h, c.T('em.sent.h'));
      txt(x.empty, c.T('em.sent.none'));
      var sigs = v.signals.slice().reverse();
      place(x.list, sigs.length ? sigs.map(function (s) { var r = x.rows[s.id] || (x.rows[s.id] = sentRow(x, s)); sentUpdate(x, r, s, c, can); return r.root; }) : [x.empty]);
    }
  });
  function sentRow(x, s) {
    var r = { root: el('div', 'sg-row'), id: s.id, ask: false };
    var main = el('div', 'sg-main');
    r.t = el('p', 'sg-t'); r.tri = el('p', 'sg-s'); r.when = el('p', 'sg-s');
    main.append(r.t, r.tri, r.when);
    r.side = el('div', 'sg-side');
    r.acts = el('div', 'sg-acts');
    r.upd = btn('', '', function () { E().edit(s.id); }, 'refresh-cw');
    r.upd.setAttribute('data-film', 'ems-update');
    r.can = btn('', '', function () { r.ask = true; r.error = null; H().render(); r.no.focus(); }, 'x');
    r.can.setAttribute('data-film', 'ems-cancel');
    r.acts.append(r.upd, r.can);
    r.side.append(r.acts);
    r.askBox = el('div', 'em-ask sg-full'); r.askBox.setAttribute('role', 'group');
    r.q = el('p');
    r.yes = btn('em-danger', '', function () { cancelSent(r); }, 'x');
    r.no = btn('btn-quiet', '', function () { r.ask = false; H().render(); r.can.focus(); });
    var a = el('div', 'em-acts'); a.append(r.yes, r.no);
    r.askBox.append(r.q, a);
    r.err = el('p', 'err sg-full'); r.err.hidden = true; r.err.setAttribute('role', 'alert');
    r.root.append(main, r.side, r.askBox, r.err);
    return r;
  }
  function sentUpdate(x, r, s, c, can) {
    var status = s.status || 'active', ack = E().ackAt(s);
    callHead(r.t, s, c);
    triLine(r.tri, s.counts, c);
    clear(r.when);
    var bits = [];
    if (s.received_at) bits.push(c.R('em.sent.at', { time: c.hhmm(s.received_at) }));
    bits.push(ack ? c.R('em.sent.ack', { time: c.hhmm(ack) }) : [[c.T('em.sent.ackWait'), 0]]);
    if (status === 'cancelled' && s.cancelled_at) bits.push(c.R('em.sent.cancelledAt', { time: c.hhmm(s.cancelled_at) }));
    if (s.replaces) bits.push([[c.T('em.replaces', { id: c.ltr(s.replaces) }), 0]]);
    bits.forEach(function (b) { var sp = el('span'); h.segs(sp, b); r.when.append(sp); });
    r.root.classList.toggle('is-gone', status !== 'active');
    var live = status === 'active' && can;
    r.side.hidden = !live;
    h.label(r.upd, c.T('em.sent.edit')); h.label(r.can, c.T('em.sent.cancel'));
    r.upd.setAttribute('aria-label', c.T('em.update') + ' ' + s.id); r.can.setAttribute('aria-label', c.T('em.cancel') + ' ' + s.id);
    if (!live) r.ask = false;
    r.askBox.hidden = !r.ask;
    txt(r.q, c.T('em.cancel.q', { id: c.ltr(s.id) }));
    if (!r.busy) h.label(r.yes, c.T('em.cancel.yes'));
    h.label(r.no, c.T('em.back'));
    r.err.hidden = !r.error; txt(r.err, r.error || '');
  }
  function cancelSent(r) {
    if (r.busy) return;
    r.busy = true;
    var done = h.busy(r.yes, 'send');
    H().post('/prealert/cancel', { signal_id: r.id }).then(function (res) {
      r.busy = false; done();
      r.error = res.status >= 300 ? H().reasonOf(res) : null;
      if (!r.error) r.ask = false;
      H().fetchState(); H().render();
    });
  }

  /* ---------- قائمة العمليات and تحديثات الإشغال: out of the menus, kept working ---------- */
  V.page('orlist', {
    build: function (main) { return frame(main, 'orlist'); },
    render: function (refs) {
      var st = H().state();
      if (!st) return;
      clear(refs.c);
      refs.c.append(el('h2', 'card-t', T('or.script')));
      var list = el('div', 'list');
      (st.or_script || []).forEach(function (o) { list.append(el('div', 'li-row', T('or.op', { type: L(o, 'type'), start: L(o, 'start_label'), min: o.duration_min }))); });
      refs.c.append(list);
      if (st.or_ledger) refs.c.append(el('p', 't2', T('or.learned', { pct: '⁦' + st.or_ledger.mean_pct + '%⁩' })));
      if ((st.or_lists || []).length) {
        var l2 = el('div', 'list');
        st.or_lists.slice().reverse().forEach(function (l) {
          var t = T('in.list', { id: l.id, n: l.total }) + (l.cancelled !== null && l.cancelled !== undefined ? ' · ' + T('in.cancelled', { n: l.cancelled, total: l.total }) : '');
          l2.append(el('div', 'li-row', t));
        });
        refs.c.append(el('h2', 'card-t', T('in.lists')), l2);
      }
    }
  });

  V.page('census', {
    build: function (main) { return frame(main, 'census'); },
    render: function (refs) {
      var st = H().state();
      if (!st) return;
      clear(refs.c);
      var c = st.census;
      if (c) refs.c.append(el('p', 'why-lead', T('cs.now', { n: c.now, base: c.base, a: c.admitted, d: c.discharged, t: c.transferred_out })));
      var list = el('div', 'list');
      (st.census_updates || []).slice().reverse().forEach(function (b) { list.append(el('div', 'li-row', T('in.batch', { id: b.id, a: b.admitted, d: b.discharged, aa: b.acks_aa }))); });
      if (!(st.census_updates || []).length) list.append(el('p', 'empty', T('in.none')));
      refs.c.append(list);
    }
  });
})(this);
