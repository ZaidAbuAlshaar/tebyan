'use strict';
/* الإسعاف · نداء جديد (fix plan §6, work contract §4 D and §7, target screen 5; v8 calm redesign 3/12, target
   ui_v7/final/4): a photo hero (the ambulance) whose title is the call's one-line state, then the call as a paper
   receipt beside the counts as triage tags, what reaches the hospital under them, and the call library at the foot.
   1 «عند الدفاع المدني»: the active call and its start time; play, pause, replay; the transcript, each word lit as it
     is said, the recognised words marked by their field's colour and an underline (never colour alone).
   2 «يطلع: أعداد فقط»: one tag per injured person in its triage colour and word, a stepper under each colour, the
     cause, the total said on the radio and the arrival time, editable before sending, the total checked against the
     colours; a field the parser was not sure of says «تحقق من هذا»; the privacy line «للمستشفى بتوصل الأعداد بس»
     (never a claim that the audio stays on the device); the checkbox «تأكد من الأعداد قبل الإرسال», then
     «أرسل الأعداد», the one primary button; after sending, update or cancel.
   3 «يصل إلى تبيان»: one HL7 message per injured person with the hospital's AA, then «استلم المستشفى النداء · {time}».
   The library: the 4 calls in two languages (synthetic voices: Gemini in Arabic, Piper in English, simulated calls).
   The parser runs on this side (POST /ems/parse, the EMS simulator): it returns counts and word positions, never words.
   EMS receives no hospital data: from /state this page reads only its own calls (signals), the call choices, the
   receiver, the hospital's name, the times and the frame (READS below; tests/fix-em.test.js checks). The four calls
   and their audio come from console/audio/calls.json (TebyanApp.calls()).
   v10 (3/12) live fill: Play also asks POST /ems/parse at once and keeps the answer unseen; each field then fills at
   the moment its last word is said (spans give the word positions, calls.json gives each word's t1, read generically),
   with a short pop (none under reduced motion), and its words take their field's mark as they are said. Before its
   moment a field says «…». Rewind empties the fields, replay fills them again; the steppers, «تحقق من هذا», the
   checkbox and the send stay locked until the call ends, then behave as before. A failed parse falls back to the
   parse at the end (its error note). Sound: one call player and one desk player for the tab (story.js unlocks them
   inside its click); if the browser refuses the sound, the call goes on by the page clock and «شغّل الصوت» plays it
   again from the start with sound, the words and fields following the voice (see startAudio). Film mode (html.film)
   stays silent. */
(function (root) {
  var NODE = typeof module === 'object' && module.exports;
  var A = NODE ? require('./adapter.js') : root.TebyanAdapter;

  /* ---------- the pure part (tests/fix-em.test.js runs it in Node) ---------- */
  // The frame and the EMS keys of the contract (§3.3): the only parts of /state the EMS pages read.
  var READS = ['version', 'mode', 'role', 'clock', 'clock_label_ar', 'clock_label_en', 'times', 'hospital', 'receiver', 'calls', 'signals', 'choices'];
  var COUNTS = ['red', 'yellow', 'green'];
  var ETAS = [15, 30, 45, 60];
  var CAUSES = ['FIRE', 'RTA', 'COLLAPSE', 'HAZMAT', 'OTHER'];
  // A zero said as "none" («ولا حالة حرجة», "no critical"): the parser reads 0, a person checks it.
  var SOFT = { 'ولا': 1, no: 1, none: 1 };

  function emsView(st) {
    if (!st) return null;
    var ch = st.choices || null;
    return {
      clock: st.clock || null,
      times: st.times || null,
      hospital: st.hospital || null,
      accepting: !(st.receiver && st.receiver.accepting === false),
      signals: Array.isArray(st.signals) ? st.signals : [],
      causes: ch && Array.isArray(ch.causes) ? ch.causes.map(function (x) { return x.code; }) : CAUSES.slice(),
      etas: ch && Array.isArray(ch.etas) ? ch.etas : ETAS.map(function (n) { return { min: n }; })
    };
  }
  function isCount(n) { return typeof n === 'number' && n % 1 === 0 && n >= 0 && n <= 60; }
  // The gate on this side before anything is sent. The total said on the radio must equal the three colours.
  function formCheck(f, open, c) {
    if (!f) return { ok: false, sum: true, why: c.T('em.why.play') };
    if (!COUNTS.concat(['total']).every(function (k) { return isCount(f[k]); })) return { ok: false, sum: true, why: c.T('em.why.counts') };
    if (f.red + f.yellow + f.green !== f.total) {
      return { ok: false, sum: false, why: c.T('em.why.sum'), off: c.T('em.sum.off', { total: f.total, red: f.red, yellow: f.yellow, green: f.green }) };
    }
    if (f.total < 1) return { ok: false, sum: true, why: c.T('em.why.none') };
    if (!f.cause) return { ok: false, sum: true, why: c.T('em.why.cause') };
    if (ETAS.indexOf(f.eta_min) < 0) return { ok: false, sum: true, why: c.T('em.why.eta') };
    if (open && open.length) return { ok: false, sum: true, why: c.T('em.why.unsure', { fields: open.map(function (k) { return c.T('em.f.' + k); }).join(c.lang === 'en' ? ', ' : '، ') }) };
    return { ok: true, sum: true, why: null };
  }
  function clean(w) { return String(w).replace(/[،,.:;!?؟"«»()]/g, '').replace(/[ً-ْٰ]/g, '').toLowerCase(); }
  // The fields the parser was not sure of: its own list when it sends one, else a field said through a soft word.
  function unsureOf(parsed, words) {
    if (!parsed || !parsed.ok) return [];
    if (Array.isArray(parsed.unsure)) return parsed.unsure.slice();
    var out = [];
    Object.keys(parsed.spans || {}).forEach(function (f) {
      var sp = parsed.spans[f];
      for (var i = sp[0]; i <= sp[1]; i++) if (words && words[i] && SOFT[clean(words[i].w)]) { out.push(f); return; }
    });
    return out;
  }
  function statusOf(s) { return s && s.status ? s.status : 'active'; }
  // The hospital's ACK time: the signal's ack_at; before the server sends it, the time the last AA came in.
  function ackAt(s) { return s ? (s.ack_at || (s.total > 0 && s.acks_aa >= s.total ? s.received_at : null)) : null; }
  /* The HL7 messages of a call (column 3): one per injured person in the simulator's order (red, yellow, green), each
     with the hospital's answer once it is in: the codes the server returned to this screen, else AA for as many
     messages as the server counted (acks_aa). */
  function hl7Rows(counts, total, acks, aa) {
    var colours = [], out = [];
    COUNTS.forEach(function (k) { for (var i = 0; i < (counts && counts[k] > 0 ? counts[k] : 0); i++) colours.push(k); });
    for (var j = 0; j < total; j++) {
      var a = acks ? acks[j] || null : null;
      out.push({ colour: colours[j] || null, code: a ? a.code : (!acks && j < (aa || 0) ? 'AA' : null), id: a ? a.control_id : null });
    }
    return out;
  }

  var api = { READS: READS, emsView: emsView, formCheck: formCheck, unsureOf: unsureOf, statusOf: statusOf, ackAt: ackAt, hl7Rows: hl7Rows };
  if (NODE) { module.exports = api; return; }
  root.TebyanEms = api;

  /* ---------- the page ---------- */
  var V = root.TebyanView, h = V.h, el = h.el, txt = h.txt, clear = h.clear, btn = h.btn;
  var FIELD_OF = { cause: 'f-cause', total: 'f-total', red: 'f-red', yellow: 'f-yellow', green: 'f-green', eta_min: 'f-eta' };
  // Lucide shapes the icon set lacks (ISC, as icons.js): pause, rotate-ccw, layers.
  var IC = root.TebyanIcons || {};
  if (!IC.pause) IC.pause = [['rect', { x: '14', y: '4', width: '4', height: '16', rx: '1' }], ['rect', { x: '6', y: '4', width: '4', height: '16', rx: '1' }]];
  if (!IC['rotate-ccw']) IC['rotate-ccw'] = [['path', { d: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' }], ['path', { d: 'M3 3v5h5' }]];
  if (!IC['volume-2']) IC['volume-2'] = [['path', { d: 'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z' }], ['path', { d: 'M16 9a5 5 0 0 1 0 6' }], ['path', { d: 'M19.364 18.364a9 9 0 0 0 0-12.728' }]];
  if (!IC.layers) IC.layers = [['path', { d: 'M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z' }], ['path', { d: 'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12' }], ['path', { d: 'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17' }]];

  function H() { return h.H(); }
  function ctx() { return A.ctx(H().dict()); }
  function V8() { return root.TebyanV8; }
  function filming() { return document.documentElement.classList.contains('film'); }
  // What this page remembers while the person moves between the two EMS pages (this tab only).
  var MEM = { sel: null, form: null, parsed: null, unsure: [], checked: {}, ticked: false, parseErr: null, started: null,
    sentId: null, seen: false, mode: 'compose', acks: null, acksFor: null, error: null, cancelAsk: false, from: {} };
  // r3: every change of the interface language counts, also one made on another page and switched back before this
  // page shows again (followLang below compares the generations, not only the language)
  var langWatch = !NODE && root.MutationObserver && root.document && root.document.documentElement ? new root.MutationObserver(function () {
    var l = root.document.documentElement.lang;
    if (l && l !== MEM.uiLang) { MEM.uiLang = l; MEM.uiGen = (MEM.uiGen || 0) + 1; }
  }) : null;
  if (langWatch) langWatch.observe(root.document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  /* v10: one call player and one desk player for the whole tab. Some browsers let an element make sound later only
     if it was first played inside a click; the story's click unlocks both here (api.unlock), and a page built anew
     keeps the same players. The page that plays the call is its owner: only the owner stops it. */
  var SND = { call: null, desk: null, owner: null, unlocked: false };
  function callAudio() {
    if (!SND.call) {
      SND.call = new Audio();
      SND.call.preload = 'auto';
      SND.call.addEventListener('ended', function () { var x = SND.owner; if (x && x.clock === 'audio' && x.playing) end(x); });
    }
    return SND.call;
  }
  function deskAudio() { if (!SND.desk) { SND.desk = new Audio(); SND.desk.preload = 'auto'; } return SND.desk; }
  function setSrc(a, file) { if (a.getAttribute('src') !== file) a.src = file; }
  // the desk's reply belongs to the call that just ended: a replay or another call silences it
  function deskQuiet() { if (SND.desk && !SND.desk.paused) { try { SND.desk.pause(); } catch (e) { /* not playing */ } } }
  // played and paused at once, inside a click: no sound comes out, and the element may sound later
  function prime(a, file) {
    if (!file) return;
    setSrc(a, file);
    var p = null;
    try { p = a.play(); } catch (e) { p = null; }
    try { a.pause(); } catch (e) { /* nothing playing */ }
    if (p && p.catch) p.catch(function () { /* the pause above cuts it: expected */ });
  }
  api.unlock = function () {
    if (filming() || SND.unlocked || (SND.owner && SND.owner.playing)) return;
    var L = lib(), k = L && L.calls ? (L.calls.filter(function (c) { return c.stage; })[0] || L.calls[0]) : null;
    var v = k ? (k[root.document.documentElement.lang === 'en' ? 'en' : 'ar'] || k.ar) : null;
    if (!v) return;
    prime(callAudio(), v.file);
    if (v.desk) prime(deskAudio(), v.desk.file);
    SND.unlocked = true;
  };

  function setIcon(b, name) {
    var old = b.querySelector('svg.ic');
    var n = h.icon(name);
    if (old) b.replaceChild(n, old); else b.insertBefore(n, b.firstChild);
  }
  function lib() { return H().calls(); }
  function current(m) { var L = lib(); return L ? L.calls.filter(function (k) { return k.n === m.sel.n; })[0] || L.calls[0] : null; }
  function voice(x) { var k = current(x.m); return k ? k[x.m.sel.lang] : null; }
  function findSig(st, id) { return st && id ? st.signals.filter(function (s) { return s.id === id; })[0] || null : null; }
  function openUnsure(m) { return (m.unsure || []).filter(function (k) { return !m.checked[k]; }); }
  function editable(m) { return !!m.form && (m.mode === 'update' || (m.mode === 'compose' && !m.sentId)); }
  // The real clock when Play is first pressed, in the server's own offset (taken from the frame's ISO times).
  function offsetMin(iso) { var r = /([+-])(\d\d):(\d\d)$/.exec(String(iso || '')); return r ? (r[1] === '-' ? -1 : 1) * (Number(r[2]) * 60 + Number(r[3])) : 0; }
  function nowLabel() {
    var st = H().state(), iso = st ? ((st.times && st.times.engine_run_at) || st.clock) : null;
    return new Date(Date.now() + offsetMin(iso) * 60000).toISOString().slice(11, 16);
  }
  function hhmm(iso) { return String(iso || '').slice(11, 16); }
  // «حريق · 6 مصابين · خلال 30 دقيقة»: a call's one line, from its own fields (a form or a sent signal).
  function callLine(c, o) {
    return c.T('em.sent.title', {
      cause: o.cause ? c.T('cause.' + o.cause) : '—',
      injured: isCount(o.total) ? c.T('n.injured', { n: o.total }, o.total) : '—',
      eta: ETAS.indexOf(o.eta_min) >= 0 ? c.T('n.min', { n: o.eta_min }, o.eta_min) : '—'
    });
  }

  /* ---------- building blocks ---------- */
  // A section head: the title and one line under it (no step numbers: the order reads from the layout).
  function colHead(cls) {
    var r = { root: el('div', 'em-ch' + (cls ? ' ' + cls : '')) };
    r.t = el('h2', 'em-ct'); r.sub = el('p', 'em-cs');
    r.root.append(r.t, r.sub);
    return r;
  }
  // A count stepper: − and + at its two ends (44px each, named «أنقص/زِد عدد الأحمر») while it can change.
  function countChip(x, k) {
    var r = { root: el('div', 'em-cc em-cc-' + k), k: k };
    r.root.setAttribute('data-f', k);
    r.root.setAttribute('role', 'group');
    r.dec = btn('em-sb', '−', function () { bump(x, k, -1); });
    r.inc = btn('em-sb', '+', function () { bump(x, k, 1); });
    r.mid = el('span', 'em-cv');
    r.val = el('span'); r.val.setAttribute('aria-live', 'polite');
    r.mid.append(r.val);
    r.root.append(r.dec, r.mid, r.inc);
    return r;
  }
  // A choice (the cause, the arrival time): a native select drawn like the steppers.
  function selectChip(x, k) {
    var r = { root: el('div', 'em-cc em-cc-' + (k === 'eta_min' ? 'eta' : k)), k: k };
    r.root.setAttribute('data-f', k);
    r.sel = el('select', 'em-csel'); r.sel.id = 'em-' + k;
    r.sel.addEventListener('change', function () {
      var m = x.m;
      if (!editable(m)) return;
      m.form[k] = k === 'eta_min' ? Number(r.sel.value) : r.sel.value;
      m.checked[k] = true;
      V.render.again();
    });
    r.root.append(r.sel);
    return r;
  }
  // A labelled field of the meta row: the small label over its chip.
  function metaField(chip, forId) {
    var f = el('div', 'em-mf');
    var l = el(forId ? 'label' : 'span', 'em-ml');
    if (forId) l.htmlFor = forId;
    f.append(l, chip.root);
    return { root: f, l: l };
  }
  /* A triage group: its colour and word, one tag per injured person (the counts as they are, nothing computed), and
     the stepper under them. A zero shows one empty tag that says so, so «ولا حالة حرجة» is seen, not missed. */
  function triGroup(x, k) {
    var g = { root: el('div', 'em-tg em-tg-' + k), k: k, list: [] };
    var hd = el('p', 'em-tgh');
    hd.append(el('i', 'em-dot em-dot-' + k));
    g.name = el('span'); hd.append(g.name);
    g.box = el('div', 'em-tags'); g.box.setAttribute('aria-hidden', 'true');
    g.ghost = el('span', 'em-tag em-tag-none');
    g.box.append(g.ghost);
    g.chip = countChip(x, k);
    g.root.append(hd, g.box, g.chip.root);
    return g;
  }
  function rack(g, n, word, none, show) {
    g.box.hidden = !show;
    if (!show) return;
    var want = isCount(n) ? n : 0;
    g.ghost.hidden = want > 0;
    txt(g.ghost, none);
    while (g.list.length > want) g.box.removeChild(g.list.pop());
    var added = 0;
    while (g.list.length < want) {
      var t = el('span', 'em-tag em-tag-' + g.k);
      t.style.setProperty('--i', String(added++));
      g.box.append(t); g.list.push(t);
    }
    g.list.forEach(function (t) { txt(t, word); });
    g.box.classList.toggle('is-many', want > 8);
  }

  V.page('ems-new', {
    build: function (main) {
      var x = { m: MEM, callBtns: [], langBtns: [], playing: false, pos: 0, ended: false, clock: 'page', raf: null, busy: false,
        pre: null, shown: {}, pop: {}, gen: 0, saidN: -1, muteAsk: false };
      // ---- the hero: the ambulance photo and the call's one-line state ----
      x.hero = V8().hero(main, { photo: 'ems' });
      x.hero.root.classList.add('em-hero');
      x.hero.root.setAttribute('data-film', 'ems-hero');
      var page = el('div', 'em-page');
      // ---- 1 «عند الدفاع المدني»: the call, heard and read, as a paper receipt ----
      var c1 = el('section', 'em-col em-col1 em-receipt'); c1.setAttribute('data-film', 'ems-col1');
      x.h1 = colHead('em-rh');
      x.active = el('div', 'em-active'); x.active.setAttribute('data-film', 'ems-active');
      x.title = el('p', 'em-title'); x.start = el('p', 'em-start');
      x.active.append(x.title, x.start);
      x.player = el('div', 'em-player'); x.player.setAttribute('data-film', 'ems-player');
      x.play = btn('em-play', '', function () { if (x.playing) pause(x); else play(x); }, 'play');
      x.play.setAttribute('data-film', 'ems-play');
      x.wave = el('div', 'em-wave');
      x.waveSvg = TebyanCharts.S('svg', { preserveAspectRatio: 'none', viewBox: '0 0 300 48', 'aria-hidden': 'true', focusable: 'false' });
      x.wave.append(x.waveSvg);
      x.replay = btn('em-replay', '', function () { replay(x); }, 'rotate-ccw');
      // v10: when the browser holds the sound back, one calm button turns it on, in step with the words
      x.sound = btn('em-sound', '', function () { soundOn(x); }, 'volume-2');
      x.sound.setAttribute('data-film', 'ems-sound');
      x.player.append(x.play, x.wave, x.replay);
      x.soundWhy = el('p', 'em-soundwhy'); x.soundWhy.setAttribute('role', 'status');
      x.soundRow = el('div', 'em-soundrow'); x.soundRow.hidden = true;
      x.soundRow.append(x.sound, x.soundWhy);
      x.voiceChip = el('p', 'em-voice');
      x.quote = el('div', 'em-quote');
      x.words = el('p', 'em-words'); x.words.setAttribute('data-film', 'ems-words');
      x.desk = el('p', 'em-desk'); x.desk.hidden = true;
      x.quote.append(x.words, x.desk);
      // v9: the honesty line about the voices and the calls sits under the words it is about
      x.libNote = el('p', 'em-libnote');
      c1.append(x.h1.root, x.player, x.soundRow, x.active, x.voiceChip, x.quote, x.libNote);
      // ---- 2 «يطلع: أعداد فقط»: the counts as triage tags, checked by a person, then sent ----
      var c2 = el('section', 'em-col em-col2 em-panel'); c2.setAttribute('data-film', 'ems-col2');
      x.h2 = colHead();
      x.note = el('p', 'em-note'); x.note.setAttribute('role', 'status');
      x.band = el('p', 'em-band'); x.band.setAttribute('data-film', 'ems-band');
      x.fields = el('div', 'em-fields'); x.fields.setAttribute('data-film', 'ems-fields');
      x.f = { cause: selectChip(x, 'cause'), total: countChip(x, 'total'), eta_min: selectChip(x, 'eta_min') };
      x.tri = {}; COUNTS.forEach(function (k) { x.tri[k] = triGroup(x, k); x.f[k] = x.tri[k].chip; });
      x.meta = el('div', 'em-meta');
      x.mf = { cause: metaField(x.f.cause, 'em-cause'), total: metaField(x.f.total), eta_min: metaField(x.f.eta_min, 'em-eta_min') };
      x.meta.append(x.mf.cause.root, x.mf.total.root, x.mf.eta_min.root);
      x.triBox = el('div', 'em-tri'); x.triBox.setAttribute('data-film', 'ems-tags');
      x.triBox.append(x.tri.red.root, x.tri.yellow.root, x.tri.green.root);
      x.fields.append(x.triBox, x.meta);
      // v10: the honest line once the fields are filled (before that, the note above says it)
      x.how = el('p', 'em-how'); x.how.hidden = true;
      x.sum = el('p', 'em-sum'); x.sum.setAttribute('role', 'status');
      x.unsure = el('p', 'em-unsure-line'); x.unsure.setAttribute('role', 'status');
      x.priv = el('p', 'em-privacy');
      x.privT = el('span');
      x.priv.append(h.icon('shield-check', 'ic-sm'), x.privT);
      x.gate = el('div', 'em-gate');
      x.checkRow = el('label', 'em-check');
      x.check = el('input'); x.check.type = 'checkbox'; x.check.setAttribute('data-film', 'ems-check');
      x.check.addEventListener('change', function () { confirmCounts(x, x.check.checked); });
      x.checkT = el('span');
      x.checkRow.append(x.check, x.checkT);
      x.sendRow = el('div', 'em-sendrow');
      x.send = btn('btn-go btn-lg em-send', '', function () { submit(x); }, 'send');
      x.send.setAttribute('data-film', 'ems-send');
      x.updBack = btn('btn-quiet', '', function () { x.m.mode = 'sent'; x.m.error = null; x.m.ticked = false; V.render.again(); });
      x.sendRow.append(x.send, x.updBack);
      // v9 QA: why the send waits, said under it in words (not only as a hover tooltip)
      x.why = el('p', 'em-why'); x.why.id = 'em-send-why'; x.why.hidden = true;
      // v9: the privacy line is the counts' sub line (it said the same as «بلا أسماء ولا نص ولا صوت»)
      x.h2.root.replaceChild(x.priv, x.h2.sub);
      x.gate.append(x.checkRow, x.sendRow, x.why);
      x.err = el('p', 'err em-err'); x.err.setAttribute('role', 'alert'); x.err.hidden = true;
      x.after = el('div', 'em-after');
      x.sentLine = el('p', 'em-sl');
      x.acts = el('div', 'em-acts');
      x.upd = btn('', '', function () { startUpdate(x); }, 'refresh-cw');
      x.upd.setAttribute('data-film', 'ems-update');
      x.can = btn('', '', function () { x.m.cancelAsk = true; x.m.error = null; V.render.again(); x.askNo.focus(); }, 'x');
      x.can.setAttribute('data-film', 'ems-cancel');
      x.again = btn('btn-quiet', '', function () { newCall(x); }, 'radio');
      x.acts.append(x.upd, x.can, x.again);
      x.ask = el('div', 'em-ask'); x.ask.setAttribute('role', 'group');
      x.askQ = el('p');
      x.askYes = btn('em-danger', '', function () { doCancel(x); }, 'x');
      x.askNo = btn('btn-quiet', '', function () { x.m.cancelAsk = false; V.render.again(); x.can.focus(); });
      var askActs = el('div', 'em-acts'); askActs.append(x.askYes, x.askNo);
      x.ask.append(x.askQ, askActs);
      x.after.append(x.sentLine, x.acts, x.ask);
      c2.append(x.h2.root, x.note, x.band, x.fields, x.how, x.sum, x.unsure, x.gate, x.err, x.after);
      // ---- 3 «يصل إلى تبيان»: the HL7 messages and the hospital's ACK ----
      var c3 = el('section', 'em-col em-col3 em-panel'); c3.setAttribute('data-film', 'ems-col3');
      x.h3 = colHead();
      x.rows = el('ol', 'em-hl7'); x.rows.setAttribute('data-film', 'ems-hl7');
      x.ack = el('div', 'em-ack'); x.ack.setAttribute('data-film', 'ems-ack'); x.ack.setAttribute('role', 'status'); x.ack.tabIndex = -1;
      x.ackT = el('p', 'em-ack-t'); x.ackS = el('p', 'em-ack-s');
      // v9 QA: the receipt's time is the device's clock, said so (the top bar shows the scenario's clock)
      x.ackW = el('p', 'em-ack-w');
      var ackTx = el('div', 'em-ack-x'); ackTx.append(x.ackT, x.ackW, x.ackS);
      x.ack.append(h.icon('check', 'em-ack-ic'), ackTx);
      x.wait = el('p', 'em-wait'); x.wait.setAttribute('role', 'status'); x.wait.tabIndex = -1;
      x.gone = el('p', 'em-gone'); x.gone.setAttribute('role', 'status'); x.gone.tabIndex = -1;
      // before anything is sent: one plain line of what will show here
      x.idle = el('p', 'em-idle');
      // v9: the HL7 rows are the technical proof; they fold under one plain summary (open while filming)
      x.tech = el('details', 'em-tech');
      x.techS = el('summary', 'em-tech-s');
      x.techD = el('p', 'em-tech-d');
      x.tech.append(x.techS, x.techD, x.rows);
      if (filming()) x.tech.open = true;
      // v9 QA: once the hospital has the call, one step to see what it changed in tonight's forecast
      x.next = btn('btn-go em-next', '', function () { H().open('tonight'); }, 'bed-double');
      x.next.setAttribute('data-film', 'ems-tonight'); x.next.hidden = true;
      c3.append(x.h3.root, x.idle, x.ack, x.next, x.wait, x.gone, x.tech);
      // ---- the call library: 4 calls, 2 languages (v9: in the page head, beside the call's state) ----
      var lb = el('section', 'em-lib'); lb.setAttribute('data-film', 'ems-library');
      var lh = el('div', 'em-libh');
      x.libT = el('h2', 'em-libt'); x.libN = el('span', 'em-libn');
      lh.append(x.libT, x.libN);
      x.pick = el('div', 'em-pick');
      x.pickCalls = el('div', 'em-seg em-calls'); x.pickCalls.setAttribute('role', 'group'); x.pickCalls.setAttribute('data-film', 'ems-pick');
      x.pickLang = el('div', 'em-seg em-langs'); x.pickLang.setAttribute('role', 'group');
      // v9 QA: the language switch is the call's language, not the app's: it says so beside it
      x.langL = el('span', 'em-libt em-langl');
      var langBox = el('div', 'em-langbox'); langBox.append(x.langL, x.pickLang);
      x.pick.append(x.pickCalls, langBox);
      lb.append(lh, x.pick);
      x.hero.side.append(lb);
      page.append(c1, c2, c3);
      main.append(page);
      x.root = page;
      x.audio = callAudio();
      return x;
    },
    render: function (x) {
      var L = lib();
      if (!L) return;
      var c = ctx(), m = x.m, st = emsView(H().state());
      if (!m.sel) {
        var stage = L.calls.filter(function (k) { return k.stage; })[0] || L.calls[0];
        m.sel = { n: stage.n, lang: c.lang === 'en' ? 'en' : 'ar' };
      }
      followLang(x, c);
      syncSent(m, st);
      var k = current(m), v = k[m.sel.lang], ul = c.lang;
      var sig = findSig(st, m.sentId);
      picker(x, L, c);
      if (x.wordsKey !== m.sel.n + m.sel.lang) buildCall(x, v);
      // 1 the call: the active call and its start time, play, pause, replay, the transcript
      txt(x.h1.t, c.T('em.c1'));
      txt(x.h1.sub, c.T('v8.ems.c1.sub'));
      // r2: the call says it is a simulated one; its internal code (S009…) follows, small and quiet, never first
      clear(x.title);
      x.title.append(root.document.createTextNode(c.T('v8.ems.call.sim', { n: k.n, cause: c.T('cause.' + k.cause) })));
      // r3: a space between the title and the code, so the text and its name read «… حريق S012», never «حريقS012»
      if (sig) x.title.append(' ', h.ltr(sig.id, 'em-id'));
      h.segs(x.start, m.started ? c.R('v8.ems.start.at', { time: m.started }) : [[c.T('em.start.ready'), 0]]);
      h.label(x.play, x.playing ? c.T('em.pause') : (x.pos > 0 && !x.ended ? c.T('em.resume') : c.T('ems.play')));
      if (x.playIc !== x.playing) { setIcon(x.play, x.playing ? 'pause' : 'play'); x.playIc = x.playing; }
      x.play.setAttribute('aria-pressed', String(x.playing));
      x.player.classList.toggle('is-on', x.playing);
      x.replay.setAttribute('aria-label', c.T('em.replay'));
      x.replay.title = c.T('em.replay');
      var ask = !!x.muteAsk && !filming();
      x.soundRow.hidden = !ask;
      h.label(x.sound, c.T('v10.ems.sound'));
      txt(x.soundWhy, ask ? c.T('v10.ems.sound.why') : '');
      txt(x.voiceChip, v['voice_label_' + ul] || v.voice_label_ar || '');
      x.voiceChip.hidden = !v.voice_label_ar;
      x.words.setAttribute('aria-label', c.T('em.words'));
      marks(x);
      if (x.ended && v.desk) txt(x.desk, c.T('ems.desk', { text: v.desk.text }));
      x.desk.hidden = !(x.ended && v.desk);
      // 2 the counts that go out
      txt(x.h2.t, c.T(m.mode === 'update' && m.sentId ? 'em.update.title' : 'em.c2'));
      txt(x.h2.sub, c.T('em.c2.sub'));
      txt(x.privT, c.T('em.privacy'));
      var chk = fields(x, c, st);
      gate(x, c, st, chk);
      after(x, c, sig);
      // 3 what arrives
      out(x, c, st, sig);
      // the hero: the call's state in one line
      heroState(x, c, st, sig, chk);
      // the library
      txt(x.libT, c.T('em.pick.call'));
      txt(x.langL, c.T('em.pick.lang'));
      txt(x.libN, c.T('em.lib.n', { n: L.calls.length }, L.calls.length));
      txt(x.libNote, c.T('ems.voices'));
    }
  });

  /* The hero says where the call is, in one line: ready, on air, being read, the counts to check, sent, received.
     Its colour follows the meaning: amber while something needs a person's check, teal once the hospital has it. */
  function heroState(x, c, st, sig, chk) {
    var m = x.m, k = current(m), f = m.form, sent = sig && m.mode !== 'update' ? sig : null;
    var call = c.T('ems.call', { n: k.n, cause: c.T('cause.' + k.cause) });
    var s = { tone: '', t: '', s: '' };
    if (sent) {
      var status = statusOf(sent), ack = ackAt(sent);
      s.s = callLine(c, sent);
      var ack0 = ackAt(sent);
      if (ack0 && statusOf(sent) === 'active') s.s += ' · ' + c.T('v8.ems.ack.at', { time: hhmm(ack0) });
      if (status === 'cancelled') s.t = c.T('em.cancelled.line', { id: c.ltr(sent.id) });
      else if (status === 'replaced') s.t = c.T('em.status.replaced', { id: c.ltr(sent.replaced_by || '') });
      else if (ack) { s.tone = 'ok'; s.t = c.T('v8.ems.ack.t'); }
      else s.t = c.T('em.ack.wait');
    } else if (st && !st.accepting) {
      s.tone = 'bad'; s.t = c.T('em.why.receiver'); s.s = call;
    } else if (f) {
      s.tone = chk.ok ? '' : 'warn';
      s.t = callLine(c, f);
      s.s = chk.why || (m.ticked ? c.T('v8.ems.ready') : c.T('em.why.check'));
      if (m.mode === 'update' && m.sentId) s.s = c.T('em.update.note', { id: c.ltr(m.sentId) }) + ' ' + s.s;
    } else if (m.parseErr) {
      s.tone = 'bad'; s.t = c.T('ems.refused', { reason: m.parseErr }); s.s = call;
    } else if (x.parsing) {
      s.t = c.T('em.review.reading'); s.s = call;
    } else if (x.playing) {
      s.t = c.T('ems.playing'); s.s = call;
    } else if (x.pos > 0 && !x.ended) {
      s.t = c.T('v10.ems.paused'); s.s = call;   // QA v10: paused part-way, the filled fields stay
    } else {
      s.t = c.T('v8.ems.idle'); s.s = call + ' · ' + c.T('v8.ems.idle.sub');
    }
    var hr = x.hero;
    txt(hr.kicker, c.T('v8.ems.kicker'));
    var key = s.tone + '|' + s.t;
    if (x.heroKey !== key) {
      x.heroKey = key;
      clear(hr.title);
      hr.title.append(s.tone ? el('span', s.tone, s.t) : document.createTextNode(s.t));
    }
    txt(hr.sub, s.s);
    hr.root.classList.toggle('tone-bad', s.tone === 'bad');
    var hosp = st && st.hospital ? c.L(st.hospital, 'name') : c.T('em.hospital.demo');
    var chips = [c.T(m.sel.lang === 'ar' ? 'ems.langAr' : 'ems.langEn'), c.T('v8.ems.to', { hospital: hosp })];
    if (chips.join('|') !== x.chipsKey) {
      x.chipsKey = chips.join('|');
      clear(hr.chips);
      chips.forEach(function (t) { hr.chips.append(el('span', 'v8-chip', t)); });
    }
    txt(hr.cap, c.T('v8.ems.photo'));
  }

  // The library: the 4 calls (data-call = the index in TebyanApp.calls().calls) and the call's language.
  function picker(x, L, c) {
    var m = x.m;
    if (!x.callBtns.length) {
      L.calls.forEach(function (k, i) {
        var b = el('button', 'em-opt em-callopt'); b.type = 'button';
        b.setAttribute('data-call', String(i));
        if (k.stage) b.setAttribute('data-stage', 'true');
        b.addEventListener('click', function () { select(x, k.n, x.m.sel.lang); });
        x.pickCalls.append(b);
        x.callBtns.push({ b: b, k: k });
      });
      ['ar', 'en'].forEach(function (l) {
        var b = el('button', 'em-opt em-langopt'); b.type = 'button';
        b.setAttribute('data-lang', l);
        b.setAttribute('data-film', 'ems-lang');
        b.addEventListener('click', function () { x.m.langPickGen = x.m.uiGen; select(x, x.m.sel.n, l); });
        x.pickLang.append(b);
        x.langBtns.push({ b: b, l: l });
      });
    }
    x.pickCalls.setAttribute('aria-label', c.T('em.pick.call'));
    x.pickLang.setAttribute('aria-label', c.T('em.pick.lang'));
    x.callBtns.forEach(function (o) {
      // v9: the button shows «1 · حريق» under the visible label «اختر النداء»; its name stays the full «نداء 1 · حريق»
      txt(o.b, c.T('v8.ems.call.short', { n: o.k.n, cause: c.T('cause.' + o.k.cause) }));
      o.b.setAttribute('aria-label', c.T('ems.call', { n: o.k.n, cause: c.T('cause.' + o.k.cause) }));
      o.b.setAttribute('aria-pressed', String(m.sel.n === o.k.n));
      h.disable(o.b, x.busy ? c.T('busy.send') : null);
    });
    x.langBtns.forEach(function (o) {
      txt(o.b, c.T(o.l === 'ar' ? 'ems.langAr' : 'ems.langEn'));
      o.b.setAttribute('aria-pressed', String(m.sel.lang === o.l));
      h.disable(o.b, x.busy ? c.T('busy.send') : null);
    });
  }
  // r3: the call's language follows the interface language each time that changes (here or on another page), unless
  // the call's language was picked on this page after that change. A call in progress (playing, read, being sent or
  // already sent) keeps its words; the change is followed once that call is over (a new call starts from the start).
  function followLang(x, c) {
    var m = x.m, want = c.lang === 'en' ? 'en' : 'ar';
    if (m.uiLang !== c.lang) { m.uiLang = c.lang; m.uiGen = (m.uiGen || 0) + 1; }
    if (m.followGen === m.uiGen) return;
    if (m.langPickGen === m.uiGen || m.sel.lang === want) { m.followGen = m.uiGen; return; }
    if (x.busy || x.playing || x.parsing || x.pos > 0 || m.sentId || m.form || m.parsed || m.started) return;
    stop(x);
    m.sel = { n: m.sel.n, lang: want };
    fresh(x);
    m.followGen = m.uiGen;
  }
  function select(x, n, lang) {
    if (x.busy) return;
    var m = x.m;
    if (m.sel && m.sel.n === n && m.sel.lang === lang) return;
    stop(x);
    m.sel = { n: n, lang: lang };
    fresh(x);
    V.render.again();
  }
  // A new call from the start: nothing heard, nothing read, nothing sent from this screen.
  function fresh(x) {
    var m = x.m;
    m.form = null; m.parsed = null; m.unsure = []; m.checked = {}; m.ticked = false; m.parseErr = null; m.started = null;
    m.sentId = null; m.seen = false; m.mode = 'compose'; m.acks = null; m.acksFor = null; m.error = null; m.cancelAsk = false;
    x.pos = 0; x.ended = false; x.parsing = false;
    x.shown = {}; x.pop = {}; x.gen++; x.saidN = -1; x.muteAsk = false;
    deskQuiet();
    x.wordsKey = null;
  }
  function newCall(x) { stop(x); fresh(x); V.render.again(); x.play.focus(); }
  // The sent call as the server has it now: a reset empties the list; an update elsewhere points to the new call.
  function syncSent(m, st) {
    if (!m.sentId || !st) return;
    var s = findSig(st, m.sentId);
    if (s) {
      m.seen = true;
      if (statusOf(s) === 'replaced' && s.replaced_by && m.mode !== 'update' && findSig(st, s.replaced_by)) m.sentId = s.replaced_by;
    } else if (m.seen) {
      m.sentId = null; m.seen = false; m.mode = 'compose'; m.acks = null; m.acksFor = null; m.cancelAsk = false;
      m.form = null; m.parsed = null; m.unsure = []; m.checked = {}; m.ticked = false;
    }
  }

  // The words of the selected call (its own reading direction) and its waveform.
  function buildCall(x, v) {
    x.wordsKey = x.m.sel.n + x.m.sel.lang;
    clear(x.words);
    x.words.dir = x.m.sel.lang === 'ar' ? 'rtl' : 'ltr';
    x.words.lang = x.m.sel.lang;
    x.wordEls = v.words.map(function (w, i) { var s = el('span', 'w', w.w); if (i) x.words.append(document.createTextNode(' ')); x.words.append(s); return s; });
    if (x.ended) x.wordEls.forEach(function (s) { s.classList.add('said'); });
    var svg = x.waveSvg;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var p = v.peaks && v.peaks.length ? v.peaks : null, n = p ? p.length : 72, w = 300 / n;
    x.bars = [];
    for (var i = 0; i < n; i++) {
      var hv = (p ? (p[i] > 0.06 ? p[i] : 0.06) : 0.12) * 44;
      var r = TebyanCharts.S('rect', { x: (i * w + 0.5).toFixed(2), y: (24 - hv / 2).toFixed(1), width: (w - 1).toFixed(2), height: hv.toFixed(1), rx: '1' }, 'wv');
      svg.append(r);
      x.bars.push(r);
    }
    x.wave.classList.toggle('rtl', x.m.sel.lang === 'ar');
    progress(x, x.ended ? 1 : 0);
  }
  function progress(x, f) { var n = (x.bars || []).length; (x.bars || []).forEach(function (r, i) { r.classList.toggle('on', i < f * n); }); }
  // The words the parser understood, marked by their field: all of them once the call is read; while it plays (v10),
  // each one as it is said, from the answer kept unseen.
  function marks(x) {
    var m = x.m;
    if (!x.wordEls) return;
    x.wordEls.forEach(function (s) { s.className = s.className.replace(/ ?(f-[\w]+|unsure)/g, ''); });
    var j = m.parsed && m.parsed.ok ? m.parsed : livePre(x);
    if (!j) return;
    var live = j !== m.parsed, t = live ? at(x) : Infinity, words = voice(x).words;
    var open = live ? [] : openUnsure(m);
    Object.keys(j.spans || {}).forEach(function (f) {
      var sp = j.spans[f];
      for (var i = sp[0]; i <= sp[1]; i++) {
        if (!x.wordEls[i] || (live && !(words[i] && words[i].t0 <= t))) continue;
        x.wordEls[i].classList.add(FIELD_OF[f]);
        if (open.indexOf(f) >= 0) x.wordEls[i].classList.add('unsure');
      }
    });
  }

  /* ---------- v10: the live fill. The parser's answer is asked for when the call starts and kept unseen; a field shows
     once the audio passes the end (t1) of the last word of its span. Before that it says «…». ---------- */
  function keyOf(m) { return m.sel ? m.sel.n + m.sel.lang : ''; }
  // a call heard to fill a new form (not an update, not a sent call)
  function liveMode(m) { return !m.sentId && m.mode === 'compose'; }
  // the call is under way (playing, or paused part-way) and its counts are not out yet
  function liveOn(x) { var m = x.m; return liveMode(m) && !m.form && !x.ended && (x.playing || x.pos > 0); }
  function livePre(x) {
    var m = x.m, p = x.pre;
    return liveMode(m) && !m.form && p && p.ok && p.key === keyOf(m) ? p.json : null;
  }
  function dueOf(j, v, f) {
    var sp = j.spans && j.spans[f], w = sp && v.words ? v.words[sp[1]] : null;
    return w && typeof w.t1 === 'number' ? w.t1 : v.duration;
  }
  // which fields have been said by time t; a field that just appeared gets its pop
  function reveal(x, t) {
    var j = livePre(x), v = voice(x), changed = false;
    if (!j || !v) return false;
    Object.keys(FIELD_OF).forEach(function (f) {
      var on = t >= dueOf(j, v, f);
      if (!!x.shown[f] !== on) { x.shown[f] = on; changed = true; if (on) x.pop[f] = true; else delete x.pop[f]; }
    });
    if (changed) V.render.again();
    return changed;
  }
  function prefetch(x) {
    var m = x.m, sel = m.sel, key = keyOf(m);
    if (x.pre && x.pre.key === key && (x.pre.ok || x.pre.wait)) return;
    var me = x.pre = { key: key, wait: true, ok: false, json: null, err: null };
    H().post('/ems/parse', { call: sel.n, lang: sel.lang }).then(function (r) {
      me.wait = false;
      if (r.status === 200 && r.json && r.json.ok) { me.ok = true; me.json = r.json; } else me.err = H().reasonOf(r);
      if (x.pre !== me || m.sel !== sel) return;
      if (x.ended) {
        // the call ended before the answer came: it lands now, as the parse at the end would
        x.parsing = false;
        if (!m.form && liveMode(m)) { if (me.ok) apply(x, me.json); else m.parseErr = me.err; }
      } else if (x.playing || x.pos > 0) { reveal(x, at(x)); marks(x); }
      V.render.again();
    });
  }
  function apply(x, j) {
    var m = x.m, k = j.counts;
    m.parsed = j;
    m.form = { cause: k.cause, red: k.red, yellow: k.yellow, green: k.green, total: j.total, eta_min: k.eta_min };
    m.unsure = unsureOf(j, voice(x).words);
    m.checked = {}; m.ticked = false; m.parseErr = null;
  }
  // the short emphasis of a field that just filled (none under reduced motion: the CSS has no animation there)
  function popEl(e) {
    if (!e) return;
    e.classList.remove('is-pop');
    void e.offsetWidth;
    e.classList.add('is-pop');
    clearTimeout(e.popT);
    e.popT = setTimeout(function () { e.classList.remove('is-pop'); }, 900);
  }

  /* ---------- play, pause, replay: the words follow the audio's own clock, or the page clock (film, autoplay off) ---------- */
  function at(x) { return x.clock === 'audio' ? x.audio.currentTime : x.pos + (x.playing ? (performance.now() - x.t0) / 1000 : 0); }
  function play(x) {
    var m = x.m, v = voice(x);
    if (!v) return;
    if (x.ended) rewind(x);
    if (!m.started) m.started = nowLabel();
    x.playing = true; x.clock = 'page'; x.t0 = performance.now(); x.muteAsk = false;
    // v10: the parser's answer is asked for now and kept unseen; the fields show it as the words are said
    if (liveMode(m) && !m.form) prefetch(x);
    if (!filming()) startAudio(x, v, x.pos);
    tick(x);
    V.render.again();
  }
  /* The call's sound, started inside the click that asked for it (so the browser counts the click); the words then
     follow the audio's own clock, so they stay in step with what is heard. It resumes where the player stands (a
     pause); anywhere else it starts from the call's start, with a fresh load: the server sends the call files without
     byte ranges, and a seek into such a file is not reliable (in Chrome it played ~1 s ahead of its reported time).
     So «شغّل الصوت» part-way through a silent call starts the call again with sound, and the words and fields follow
     it back from the start: they never run ahead of the voice. */
  function startAudio(x, v, t) {
    var a = callAudio();
    SND.owner = x;
    // let the desk player sound later too, when the call ends (not while it still speaks)
    if (v.desk && deskAudio().paused) prime(deskAudio(), v.desk.file);
    if (!(a.getAttribute('src') === v.file && Math.abs(a.currentTime - t) <= 0.25)) { t = 0; a.src = v.file; }
    x.pos = t; x.t0 = performance.now(); x.clock = 'audio';
    var p = a.play();
    if (p && p.catch) p.catch(function (e) { held(x, e); });
  }
  /* The browser refused the sound (no click it counts, or a stricter autoplay rule): the call goes on by the page
     clock from where it is, and «شغّل الصوت» is offered. Any other failure (the file did not load) goes on silently. */
  function held(x, e) {
    if (!x.playing || x.clock !== 'audio' || SND.owner !== x) return;
    var now = performance.now();
    x.pos += (now - x.t0) / 1000; x.t0 = now; x.clock = 'page';
    if (e && e.name === 'NotAllowedError') x.muteAsk = true;
    V.render.again();
  }
  // «شغّل الصوت» (a click, so the browser allows it): the call's sound from the word on screen now, or the desk's reply
  function soundOn(x) {
    var v = voice(x);
    x.muteAsk = false;
    if (filming() || !v) { V.render.again(); return; }
    if (x.ended) { if (v.desk) deskPlay(x, v); V.render.again(); return; }
    if (!x.playing) { play(x); return; }
    startAudio(x, v, at(x));
    V.render.again();
  }
  // the hospital desk answers on the radio, in a second voice
  function deskPlay(x, v) {
    var a = deskAudio();
    setSrc(a, v.desk.file);
    try { a.currentTime = 0; } catch (e) { /* not loaded yet */ }
    var p = a.play();
    if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError' && x.ended && x.root.isConnected) { x.muteAsk = true; V.render.again(); } });
  }
  function pause(x) {
    if (!x.playing) return;
    x.pos = at(x);
    stop(x);
    V.render.again();
  }
  function stop(x) {
    x.playing = false;
    if (SND.owner === x) { try { callAudio().pause(); } catch (e) { /* not playing */ } }
    if (x.raf) cancelAnimationFrame(x.raf);
    x.raf = null;
  }
  // Back to the start: nothing said yet. A call not yet sent empties its fields, so a replay fills them again.
  function rewind(x) {
    var m = x.m;
    stop(x);
    x.pos = 0; x.ended = false; x.clock = 'page'; x.shown = {}; x.pop = {}; x.gen++; x.saidN = -1; x.parsing = false;
    deskQuiet();
    if (liveMode(m)) { m.form = null; m.parsed = null; m.unsure = []; m.checked = {}; m.ticked = false; m.parseErr = null; }
    (x.wordEls || []).forEach(function (s) { s.classList.remove('said', 'now'); });
    progress(x, 0);
  }
  function replay(x) { rewind(x); play(x); }
  function tick(x) {
    if (x.raf) cancelAnimationFrame(x.raf);
    function frame() {
      x.raf = null;
      if (!x.playing) return;
      if (!x.root.isConnected) { stop(x); return; }     // the page was left
      var v = voice(x), t = at(x), said = 0;
      v.words.forEach(function (w, i) { var s = x.wordEls[i]; if (w.t0 <= t) said++; if (!s) return; s.classList.toggle('said', w.t0 <= t); s.classList.toggle('now', w.t0 <= t && t < w.t1); });
      progress(x, t / v.duration);
      if (t >= v.duration) { end(x); return; }
      // v10: a new word said: its field mark; a field's last word over: the field fills
      if (said !== x.saidN) { x.saidN = said; marks(x); }
      reveal(x, t);
      x.raf = requestAnimationFrame(frame);
    }
    x.raf = requestAnimationFrame(frame);
  }
  function end(x) {
    if (x.ended) return;
    var m = x.m, v = voice(x);
    stop(x);
    reveal(x, v.duration);     // the fields still unsaid by now fill with the end of the call
    x.ended = true; x.pos = v.duration;
    (x.wordEls || []).forEach(function (s) { s.classList.add('said'); s.classList.remove('now'); });
    progress(x, 1);
    if (v.desk && !filming()) deskPlay(x, v);
    if (!m.form && !m.sentId) {
      var p = x.pre && x.pre.key === keyOf(m) ? x.pre : null;
      if (p && p.ok) apply(x, p.json);
      else if (p && p.wait) x.parsing = true;     // the answer asked for at the start lands in prefetch()
      else parse(x);                              // it failed (or was never asked): read the call again, as before
    }
    V.render.again();
  }
  // The EMS simulator reads the call on this side: counts and word positions come back, never words.
  function parse(x) {
    var m = x.m, sel = m.sel, gen = x.gen;
    x.parsing = true; m.parseErr = null;
    H().post('/ems/parse', { call: sel.n, lang: sel.lang }).then(function (r) {
      if (m.sel !== sel || x.gen !== gen) return;
      x.parsing = false;
      if (r.status === 200 && r.json && r.json.ok) apply(x, r.json);
      else m.parseErr = H().reasonOf(r);
      V.render.again();
    });
  }

  /* ---------- 2. the counts: tags, steppers, the total check, «تحقق من هذا», the checkbox, the one primary button ---------- */
  function bump(x, k, d) {
    var m = x.m;
    if (!editable(m)) return;
    var n = m.form[k] + d;
    if (n < 0 || n > 60) return;
    m.form[k] = n;
    m.checked[k] = true;
    V.render.again();
  }
  function fields(x, c, st) {
    var m = x.m, f = m.form, can = editable(m), open = openUnsure(m);
    // v10: while the call plays, the fields fill one by one from the answer kept unseen (lv), each at its moment
    var on = liveOn(x), lj = on ? livePre(x) : null;
    function val(k) {
      if (f) return f[k];
      if (!lj || !x.shown[k]) return null;
      return k === 'total' ? lj.total : lj.counts[k];
    }
    var notYet = m.sentId && m.mode !== 'update' ? c.T('em.why.sent') : (on ? c.T('v10.ems.why.live') : (x.parsing ? c.T('em.review.reading') : c.T('em.why.play')));
    var note = '';
    if (m.mode === 'update' && m.sentId) note = c.T('em.update.note', { id: c.ltr(m.sentId) });
    else if (!f) note = on ? c.T('v10.ems.how') : (x.parsing ? c.T('em.review.reading') : (m.parseErr ? c.T('ems.refused', { reason: m.parseErr }) : c.T('v10.ems.how')));
    x.note.hidden = !note; txt(x.note, note);
    x.note.classList.toggle('em-note-err', !!(m.parseErr && !f && !on));
    x.note.classList.toggle('is-live', on && !!x.playing);
    // the same honest line stays under the fields once they are filled from the call
    var how = !!f && !!m.parsed && liveMode(m);
    x.how.hidden = !how; txt(x.how, how ? c.T('v10.ems.how.done') : '');
    x.fields.classList.toggle('is-locked', !can);
    x.fields.classList.toggle('is-empty', !f && !on);
    x.fields.classList.toggle('is-live', on);
    // the band: «6 مصابين: 2 حرج · 3 متوسط · 1 بسيط», the counts as they stand. v9: the page head already says
    // the call's one line and the tags show the split, so the band stays in the page (its hook) but is not shown.
    x.band.hidden = true;
    txt(x.band, f ? c.T('v8.ems.band', { injured: isCount(f.total) ? c.T('n.injured', { n: f.total }, f.total) : '—', red: f.red, yellow: f.yellow, green: f.green }) : '');
    // the cause
    var cr = x.f.cause, causes = st ? st.causes : CAUSES;
    if (cr.key !== causes.join() + c.lang) {
      cr.key = causes.join() + c.lang;
      clear(cr.sel);
      var none = el('option', null, '—'); none.value = ''; cr.sel.append(none); cr.none = none;
      causes.forEach(function (code) { var o = el('option', null, c.T('cause.' + code)); o.value = code; cr.sel.append(o); });
    }
    txt(cr.none, on && !val('cause') ? '…' : '—');
    cr.sel.value = val('cause') || '';
    cr.sel.disabled = !can;
    cr.sel.title = can ? '' : notYet;
    cr.sel.setAttribute('aria-label', c.T('em.f.cause'));
    cr.root.classList.toggle('is-unsure', can && open.indexOf('cause') >= 0);
    txt(x.mf.cause.l, c.T('em.f.cause'));
    txt(x.mf.total.l, c.T('v8.ems.f.total'));   // the short visible label; the stepper keeps the full name
    txt(x.mf.eta_min.l, c.T('em.f.eta_min'));
    // the counts: the total said on the radio, then each colour's stepper under its tags (the labels name them)
    COUNTS.concat(['total']).forEach(function (k) {
      var r = x.f[k], n = val(k);
      r.root.setAttribute('aria-label', c.T('em.f.' + k));
      txt(r.val, n != null ? String(n) : (on ? '…' : '—'));
      r.root.classList.toggle('is-wait', on && n == null);
      r.dec.setAttribute('aria-label', c.T('em.dec.' + k));
      r.inc.setAttribute('aria-label', c.T('em.inc.' + k));
      h.disable(r.dec, can ? (f[k] <= 0 ? c.T('em.why.min') : null) : notYet);
      h.disable(r.inc, can ? (f[k] >= 60 ? c.T('em.why.max') : null) : notYet);
      if (!r.dec.hasAttribute('aria-disabled')) r.dec.title = c.T('em.dec.' + k);
      if (!r.inc.hasAttribute('aria-disabled')) r.inc.title = c.T('em.inc.' + k);
      r.root.classList.toggle('is-unsure', can && open.indexOf(k) >= 0);
    });
    COUNTS.forEach(function (k) {
      var g = x.tri[k];
      txt(g.name, c.T('em.f.' + k));
      g.root.classList.toggle('is-unsure', can && open.indexOf(k) >= 0);
      var n = val(k), wait = on && n == null;
      g.ghost.classList.toggle('is-wait', wait);
      rack(g, n != null ? n : 0, c.T('v8.ems.tag.' + k), wait ? c.T('v10.ems.listen') : c.T('v8.ems.tag.none'), !!f || on);
    });
    var chk = formCheck(f, open, c);
    x.sum.hidden = !f || chk.sum;
    txt(x.sum, f && !chk.sum ? chk.off : '');
    x.f.total.root.classList.toggle('is-off', !!f && !chk.sum);
    // the arrival time
    var er = x.f.eta_min, etas = st ? st.etas : ETAS.map(function (n) { return { min: n }; });
    var ek = etas.map(function (e) { return e.min; }).join() + c.lang;
    if (er.key !== ek) {
      er.key = ek;
      clear(er.sel);
      var no = el('option', null, '—'); no.value = ''; er.sel.append(no); er.none = no;
      etas.forEach(function (e) {
        // v9: the field's label already says «الوصول خلال», so the option is the time alone («30 دقيقة»)
        var o = el('option', null, e.label_ar ? c.L(e, 'label') : c.T('n.min', { n: e.min }, e.min));
        o.value = String(e.min);
        er.sel.append(o);
      });
    }
    var eta = val('eta_min');
    txt(er.none, on && eta == null ? '…' : '—');
    er.sel.value = ETAS.indexOf(eta) >= 0 ? String(eta) : '';
    er.sel.disabled = !can;
    er.sel.title = can ? '' : notYet;
    er.sel.setAttribute('aria-label', c.T('em.f.eta_min'));
    er.root.classList.toggle('is-unsure', can && open.indexOf('eta_min') >= 0);
    x.f.cause.root.classList.toggle('is-wait', on && !val('cause'));
    er.root.classList.toggle('is-wait', on && eta == null);
    // v10: the field that just filled gets its short pop (the chip, and the tags above a colour's chip)
    Object.keys(x.pop).forEach(function (k) {
      popEl(x.f[k] && x.f[k].root);
      if (x.tri[k]) popEl(x.tri[k].box);
    });
    x.pop = {};
    // «تحقق من هذا»: the fields the parser was not sure of, until the person ticks the box or changes them
    var shown = can ? open : [];
    x.unsure.hidden = !shown.length;
    txt(x.unsure, shown.length ? c.T('em.unsure.line', { fields: shown.map(function (k) { return c.T('em.f.' + k); }).join(c.lang === 'en' ? ', ' : '، ') }) : '');
    // the honest line steps aside for a line that asks the person to act (the sum, «تحقق من هذا»), so the send stays put
    if (!x.sum.hidden || !x.unsure.hidden) x.how.hidden = true;
    return chk;
  }
  // «تأكد من الأعداد قبل الإرسال»: ticking it is the person's own check, so it also clears the doubtful words.
  function confirmCounts(x, on) {
    var m = x.m;
    if (!editable(m) || x.busy) { x.check.checked = !!m.ticked; return; }
    m.ticked = !!on;
    if (m.ticked) openUnsure(m).forEach(function (k) { m.checked[k] = true; });
    V.render.again();
  }
  function gate(x, c, st, chk) {
    var m = x.m, can = editable(m), show = !m.sentId || m.mode === 'update';
    x.gate.hidden = !show;
    txt(x.checkT, c.T('em.check'));
    x.check.checked = !!m.ticked;
    x.check.disabled = !can || x.busy;
    x.checkRow.classList.toggle('is-on', !!m.ticked);
    x.checkRow.classList.toggle('is-off', x.check.disabled);
    x.checkRow.title = x.check.disabled ? (liveOn(x) ? c.T('v10.ems.why.live') : (x.parsing ? c.T('em.review.reading') : c.T('em.review.wait'))) : '';
    x.updBack.hidden = m.mode !== 'update';
    h.label(x.updBack, c.T('em.back'));
    if (!x.busy) {
      h.label(x.send, m.mode === 'update' ? c.T('em.update.send') : c.T('ems.send'));
      var why = st && !st.accepting ? c.T('em.why.receiver') : (m.parseErr && !m.form ? c.T('ems.refused', { reason: m.parseErr }) : chk.why);
      if (x.parsing) why = c.T('em.review.reading');
      if (liveOn(x) && !(st && !st.accepting)) why = c.T('v10.ems.why.live');
      if (!why && !m.ticked) why = c.T('em.why.check');
      h.disable(x.send, show ? why : null);
      x.why.hidden = !(show && why);
      txt(x.why, show && why ? why : '');
      if (show && why) x.send.setAttribute('aria-describedby', 'em-send-why'); else x.send.removeAttribute('aria-describedby');
    } else x.why.hidden = true;
    x.err.hidden = !m.error; txt(x.err, m.error || '');
  }

  /* ---------- send (a new call, or the update of a sent one), update, cancel ---------- */
  function settle(x, then) {
    H().fetchState().then(function () { V.render.again(); if (then) then(); });
  }
  function focusOut(x) { var t = !x.ack.hidden ? x.ack : (!x.wait.hidden ? x.wait : (!x.gone.hidden ? x.gone : null)); if (t) t.focus(); }
  function submit(x) {
    var m = x.m, c = ctx(), st = emsView(H().state());
    if (x.busy || !m.form || !m.ticked) return;
    if (!formCheck(m.form, openUnsure(m), c).ok || (st && !st.accepting)) return;
    var f = m.form, body = { red: f.red, yellow: f.yellow, green: f.green, cause: f.cause, eta_min: f.eta_min };
    var url = '/prealert', upd = m.mode === 'update' && m.sentId;
    if (upd) { url = '/prealert/update'; body = { signal_id: m.sentId, red: f.red, yellow: f.yellow, green: f.green, cause: f.cause, eta_min: f.eta_min }; }
    x.busy = true; m.error = null;
    var done = h.busy(x.send, 'send');
    H().post(url, body).then(function (r) {
      x.busy = false; done();
      var j = r.json || {}, id = j.signal_id || (j.signal && j.signal.id) || null;
      if (r.status >= 200 && r.status < 300 && id) {
        m.from[id] = { n: m.sel.n, lang: m.sel.lang };
        m.sentId = id; m.seen = false; m.mode = 'sent'; m.acks = j.acks || null; m.acksFor = id; m.cancelAsk = false; m.ticked = false;
      } else m.error = c.T('ems.refused', { reason: H().reasonOf(r) });
      V.render.again();
      settle(x, function () { if (m.mode === 'sent') focusOut(x); });
    });
  }
  function startUpdate(x) {
    var m = x.m, st = emsView(H().state()), s = findSig(st, m.sentId);
    if (!s || statusOf(s) !== 'active') return;
    m.form = { cause: s.cause, red: s.counts.red, yellow: s.counts.yellow, green: s.counts.green, total: s.total, eta_min: s.eta_min };
    m.unsure = []; m.checked = {}; m.ticked = false; m.mode = 'update'; m.error = null; m.cancelAsk = false;
    V.render.again();
    x.f.red.inc.focus();
  }
  function doCancel(x) {
    var m = x.m, c = ctx();
    if (x.busy || !m.sentId) return;
    x.busy = true; m.error = null;
    var done = h.busy(x.askYes, 'send');
    H().post('/prealert/cancel', { signal_id: m.sentId }).then(function (r) {
      x.busy = false; done();
      if (r.status >= 200 && r.status < 300) m.cancelAsk = false;
      else m.error = c.T('ems.refused', { reason: H().reasonOf(r) });
      V.render.again();
      settle(x, function () { if (!m.cancelAsk) focusOut(x); });
    });
  }

  // Column 2 once the call is out: its id and status, then update, cancel or a new call.
  function after(x, c, s) {
    var m = x.m;
    x.after.hidden = !m.sentId || m.mode === 'update';
    if (x.after.hidden) return;
    clear(x.sentLine);
    var status = s ? statusOf(s) : 'active';
    if (s) {
      // r2: the status first; the internal code after it, small (it is for the technical detail, not the reader)
      x.sentLine.append(statusPill(s, c));
      x.sentLine.append(' ', h.ltr(s.id, 'em-id'));
      if (s.replaces) x.sentLine.append(el('span', 'em-small', c.T('em.replaces', { id: c.ltr(s.replaces) })));
    }
    var live = !!s && status === 'active';
    h.label(x.upd, c.T('em.update')); h.label(x.can, c.T('em.cancel')); h.label(x.again, c.T('em.new'));
    x.upd.hidden = x.can.hidden = !live;
    h.disable(x.upd, x.busy ? c.T('busy.send') : null);
    h.disable(x.can, x.busy ? c.T('busy.send') : null);
    x.ask.hidden = !(m.cancelAsk && live);
    txt(x.askQ, c.T('em.cancel.q', { id: c.ltr(m.sentId) }));
    if (!x.busy) h.label(x.askYes, c.T('em.cancel.yes'));
    h.label(x.askNo, c.T('em.back'));
  }
  function statusPill(s, c) {
    var st = statusOf(s);
    if (st === 'cancelled') return el('span', 'pill pill-calm', c.T('em.status.cancelled'));
    if (st === 'replaced') return el('span', 'pill pill-calm', c.T('em.status.replaced', { id: c.ltr(s.replaced_by || '') }));
    return el('span', 'pill pill-info', c.T('em.status.active'));
  }

  /* ---------- 3. what arrives: one HL7 message per injured person, the hospital's ACK ---------- */
  function out(x, c, st, s) {
    var m = x.m, f = m.form;
    var sent = s && m.mode !== 'update' ? s : null;
    var counts = sent ? sent.counts : (f ? { red: f.red, yellow: f.yellow, green: f.green } : null);
    var total = sent ? sent.total : (f ? f.total : 0);
    var hosp = st && st.hospital ? c.L(st.hospital, 'name') : c.T('em.hospital.demo');
    txt(x.h3.t, c.T('em.c3'));
    txt(x.h3.sub, c.T('v8.ems.c3.sub', { hospital: hosp }));
    txt(x.techS, c.T('v8.ems.tech'));
    txt(x.techD, total > 0 ? c.T('em.c3.sub', { n: total, hospital: hosp }, total) : c.T('em.c3.sub0', { hospital: hosp }));
    var acks = sent && m.acks && m.acksFor === sent.id ? m.acks : null;
    var list = counts && total > 0 ? hl7Rows(counts, total, acks, sent ? sent.acks_aa : 0) : [];
    var key = JSON.stringify(list) + c.lang;
    if (x.rowsKey !== key) {
      x.rowsKey = key;
      clear(x.rows);
      if (!list.length) x.rows.append(el('li', 'em-hl7-none', c.T('em.hl7.none')));
      list.forEach(function (r, i) {
        var li = el('li', 'em-msg');
        if (r.id) li.title = r.id;
        li.append(el('i', 'em-dot em-dot-' + (r.colour || 'none')), el('span', 'em-msg-n', c.T('ems.row', { i: i + 1, total: total })),
          el('span', 'em-code' + (r.code === 'AA' ? ' is-aa' : r.code ? ' is-ar' : ''), r.code || c.T('em.code.wait')));
        x.rows.append(li);
      });
    }
    var status = sent ? statusOf(sent) : null, ack = sent ? ackAt(sent) : null;
    x.ack.hidden = !(sent && ack && status !== 'cancelled');
    if (!x.ack.hidden) {
      txt(x.ackT, c.T('v8.ems.ack.t'));
      h.segs(x.ackW, c.R('v8.ems.ack.at', { time: hhmm(ack) }));
      var aa = acks ? acks.filter(function (a) { return a.code === 'AA'; }).length : sent.acks_aa;
      var ar = acks ? acks.filter(function (a) { return a.code !== 'AA'; }).length : 0;
      // v9: the plain words here; the AA/AR codes stay in the technical detail under it
      txt(x.ackS, ar ? c.T('em.arrived.ar', { aa: aa, ar: ar }) : c.T('v8.ems.arrived'));
    }
    x.next.hidden = !(sent && ack && status === 'active');
    h.label(x.next, c.T('v8.ems.see.tonight'));
    x.wait.hidden = !(sent && !ack && status === 'active');
    txt(x.wait, c.T('em.ack.wait'));
    x.gone.hidden = !(sent && status === 'cancelled');
    txt(x.gone, sent ? c.T('em.cancelled.line', { id: c.ltr(sent.id) }) : '');
    x.idle.hidden = !!sent;
    txt(x.idle, c.T(m.mode === 'update' && m.sentId ? 'v8.ems.c3.update' : 'v8.ems.c3.idle'));
  }

  // النداءات المرسلة → «حدّث»: open the sent call on نداء جديد, its counts ready to change.
  api.edit = function (id) {
    var st = emsView(H().state()), s = findSig(st, id);
    if (!s) return;
    var from = MEM.from[id];
    if (from && (!MEM.sel || MEM.sel.n !== from.n || MEM.sel.lang !== from.lang)) { MEM.sel = { n: from.n, lang: from.lang }; }
    MEM.sentId = id; MEM.seen = true; MEM.acks = null; MEM.acksFor = null; MEM.error = null; MEM.cancelAsk = false;
    MEM.form = { cause: s.cause, red: s.counts.red, yellow: s.counts.yellow, green: s.counts.green, total: s.total, eta_min: s.eta_min };
    MEM.unsure = []; MEM.checked = {}; MEM.ticked = false; MEM.parsed = null; MEM.parseErr = null;
    MEM.mode = statusOf(s) === 'active' ? 'update' : 'sent';
    H().nav('ems-new');
  };
})(this);
