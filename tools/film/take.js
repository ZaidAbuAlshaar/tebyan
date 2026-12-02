'use strict';
/* Raw takes for the film (night build §9.1; fix plan §9, Wed 2/12: the new screens), filmed from the real product,
   never mock screens.
   node tools/film/take.js <base-url> <out-dir> <ar|en> [shot ...]
   - Headless Microsoft Edge (private profile), viewport 1440×810 CSS px at device scale 2: 2880×1620 frames, so the
     edit can zoom 1.5–2× and stay sharp. No system cursor. Console in film mode (?film=1).
   - Frame-exact: tools/film/timeshim.js freezes the page's clock; each frame advances it 1/30 s, waits for the paint
     and takes a full-resolution screenshot. 30 fps, smooth, however long a screenshot takes.
   - The filmed page is one person in one role, and it clicks only what that person would click. Everyone else (the
     paramedic's call, the charge nurse's request, nursing management's steps, the feed cut) acts from their own
     session, as on their own device: the page's role never changes under it, so its /state (scoped per role, fix
     plan §2.2) is always its own and it never shows another role's skeleton.
   - Elements are found by their data-film hooks (docs/FIX-CONTRACT.md §5 and §7 item 10), never by their look.
   - Camera marks: before each take, the boxes of the elements the edit's camera frames are measured in the
     1920×1080 picture and written to film/src/marks-<lang>.json, so the camera follows the real layout in each
     language (Arabic runs right to left) instead of fixed coordinates.
   - Where a card sits below the fold at 810 px, the page is scrolled first so the whole card shows, as a person
     would scroll to it.
   - One story, one set of ids: ids never repeat on a server (S, R, T continue across /reset, by design), so each
     group of shots runs on its own fresh server, where the first call is S001 and the first request R001. With
     TAKE_CHAIN=1 the shots after the call skip their own setup and carry the state on from the shot before
     (s06 → s07 → s08ask → s08nine → s09 → s10); s05 (the call sent) and s08approve (the request approved, assigned
     and confirmed) are the same events seen from the EMS and the nursing side, filmed on fresh servers that replay
     the same steps.
   - Exit code 3 when a hook was missing or a click failed, after all the shots asked for (the log says which). */
const fs = require('fs');
const path = require('path');
const nodeHttp = require('http');
const { execFileSync } = require('child_process');
const { launch, sleep } = require('../cdp.js');

const [,, base, outDir, lang, ...only] = process.argv;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FPS = 30, STEP = 1000 / FPS;
const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const CALLS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'console', 'audio', 'calls.json'), 'utf8'));
const SHIM = fs.readFileSync(path.join(__dirname, 'timeshim.js'), 'utf8');
const MARKS = path.join(__dirname, '..', '..', 'film', 'src', 'marks-' + lang + '.json');
const CHAIN = process.env.TAKE_CHAIN === '1';
const F = (hook) => '[data-film="' + hook + '"]';
const problems = [];

/* ---------- everyone else: their own sessions, from here (Node), not the filmed page ---------- */
const U = new URL(base);
function rq(method, url, body, jar) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body), 'utf8');
    const headers = { Connection: 'close' };
    if (jar && jar.cookie) headers.Cookie = jar.cookie;
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = data.length; }
    const r = nodeHttp.request({ host: U.hostname, port: U.port, method, path: url, headers, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        if (jar && sc) { const m = /tebyan_sid=([0-9a-f]{32})/.exec([].concat(sc).join(';')); if (m) jar.cookie = 'tebyan_sid=' + m[1]; }
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) { json = null; }
        resolve({ status: res.statusCode, json, text });
      });
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}
const jars = {};
// A person in a role, signed in again before each act (a /reset may end sessions).
async function person(role) {
  const jar = jars[role] || (jars[role] = { cookie: null });
  const s = await rq('POST', '/session/signin', { role }, jar);
  if (s.status >= 300) problems.push('sign-in as ' + role + ': ' + s.status);
  return {
    post: async (url, body) => {
      const x = await rq('POST', url, body, jar);
      if (x.status >= 300) problems.push(role + ' ' + url + ': ' + x.status + ' ' + x.text.slice(0, 160));
      return x;
    },
    state: async () => (await rq('GET', '/state', undefined, jar)).json || {}
  };
}
const tonightOf = (s) => ((s.forecast && s.forecast.shifts) || []).find((x) => x.is_tonight) || {};
async function reset() { await rq('POST', '/reset', {}, {}); }
// The paramedic sends the call. settle: wait until tonight's odds have moved (the HL7 messages and the recompute
// run in real time); inside a take the page simply shows it on the frame it lands.
async function emsCall(settle) {
  const icu = await person('icu');
  const before = tonightOf(await icu.state()).p_short;
  await (await person('ems')).post('/prealert', CALL);
  if (!settle) return;
  for (let i = 0; i < 100; i++) {
    if (tonightOf(await icu.state()).p_short !== before) return;
    await sleep(50);
  }
  problems.push('the call did not move tonight\'s odds');
}
// The charge nurse asks for one more nurse tonight.
async function ask() {
  const icu = await person('icu');
  await icu.post('/requests', { shift_key: tonightOf(await icu.state()).shift_key, extra: 1 });
}
// Nursing management: approve the open request, assign the first eligible pool nurse, confirm.
async function nurseSteps() {
  const n = await person('nursing');
  const r = ((await n.state()).requests || []).filter((x) => x.status === 'pending').pop();
  if (!r) { problems.push('no pending request for nursing'); return; }
  await n.post('/requests/decide', { request_id: r.id, decision: 'approve' });
  const nurse = ((await n.state()).nurse_pool || []).find((x) => x.eligible) || { id: 'N-014' };
  await n.post('/requests/assign', { request_id: r.id, nurse_id: nurse.id });
  await n.post('/requests/confirm', { request_id: r.id });
}
async function feedCut() { await (await person('icu')).post('/feed/disconnect', {}); }
async function feedBack() { await rq('POST', '/feed/reconnect', {}, {}); }

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const marks = {};   // this run's shots only, merged into the file after each shot (several runs share it)
  const saveMarks = () => {
    let all = {};
    try { all = JSON.parse(fs.readFileSync(MARKS, 'utf8')); } catch (e) { all = {}; }
    fs.writeFileSync(MARKS, JSON.stringify(Object.assign(all, marks), null, 2) + '\n');
  };
  const p = await launch({ port: Number(process.env.CDP_PORT || 9362) });
  /* ---------- the filmed page: one person, one role ---------- */
  const api = (method, url, body) => p.js(`fetch(${JSON.stringify(url)}, {method:${JSON.stringify(method)}, credentials:'same-origin', headers:{'Content-Type':'application/json'}, body:${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'}}).then(r=>r.text().then(t=>({status:r.status, text:t})))`);
  const as = (role) => api('POST', '/session/signin', { role });
  const has = (sel) => p.js(`!!document.querySelector(${JSON.stringify(sel)})`);
  // A fresh load each time (a new query string), so the page boots in the session's current role; then wait for the
  // page's own hook, so a take never starts on a skeleton.
  const go = async (page, ready) => {
    await p.js(`location.href=${JSON.stringify(base + '/?film=1&t=')} + Date.now() + ${JSON.stringify('#/' + page)}`);
    await sleep(1200);
    if (ready) {
      let ok = false;
      for (let i = 0; i < 40 && !ok; i++) { ok = await has(ready); if (!ok) await sleep(150); }
      if (!ok) problems.push('page ' + page + ': ' + ready + ' never showed');
    }
    await sleep(900);
  };
  const press = async (sel) => {
    const r = await p.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return 'missing'; if(e.disabled || e.getAttribute('aria-disabled')==='true') return 'disabled: ' + (e.dataset.why || ''); e.click(); return 'ok';})()`);
    if (r !== 'ok') problems.push('click ' + sel + ': ' + r);
  };
  // Scroll so the element's bottom edge (plus a gutter) is inside the 810 px viewport; returns the scroll.
  const reveal = (sel) => p.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return 0; const b=e.getBoundingClientRect(); const y=Math.max(0, Math.round(scrollY + b.bottom + 24 - innerHeight)); scrollTo(0, y); return y;})()`);
  // Element boxes [cx, cy, w, h] in the 1920×1080 picture; a selector, or [selector, index] (negative from the end).
  async function mark(shot, spec, scroll) {
    const r = await p.js(`(()=>{const S=${JSON.stringify(spec)}, k=1920/innerWidth, o={}; for (const n of Object.keys(S)) { const q = Array.isArray(S[n]) ? S[n] : [S[n], 0]; const all=[...document.querySelectorAll(q[0])]; const e = all[q[1] < 0 ? all.length + q[1] : q[1]]; if (!e) { o[n] = null; continue; } const b = e.getBoundingClientRect(); o[n] = [Math.round((b.left + b.width / 2) * k), Math.round((b.top + b.height / 2) * k), Math.round(b.width * k), Math.round(b.height * k)]; } return JSON.stringify(o); })()`);
    marks[shot] = Object.assign(JSON.parse(r), { scroll: scroll || 0 });
    const missing = Object.keys(marks[shot]).filter((n) => marks[shot][n] === null);
    if (missing.length) problems.push('marks missing ' + shot + ': ' + missing.join(' '));
  }

  // A take: `ms` of page time at 30 fps; events [atMs, fn] run when the clock reaches them.
  async function film(name, ms, events) {
    const dir = path.join(outDir, name + '-frames');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const todo = (events || []).slice().sort((a, b) => a[0] - b[0]);
    const n = Math.round(ms / STEP);
    const t0 = Date.now();
    await p.js('__film.freeze()');
    for (let f = 0; f < n; f++) {
      const now = f * STEP;
      while (todo.length && todo[0][0] <= now) { const e = todo.shift(); await e[1](); }
      if (f > 0) await p.js(`__film.advance(${STEP})`);
      await p.js('__film.painted()');
      const s = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      fs.writeFileSync(path.join(dir, 'f' + String(f).padStart(5, '0') + '.jpg'), Buffer.from(s.data, 'base64'));
    }
    const out = path.join(outDir, name + '.mp4');
    execFileSync(FFMPEG, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'),
      '-c:v', 'libx264', '-crf', '13', '-preset', 'fast', '-pix_fmt', 'yuv420p', out]);
    console.log(name, n + ' frames', (n / FPS).toFixed(2) + ' s', 'captured in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // Tonight's dashboard view (screen 1) and its floor plan view (screen 2), and what the camera frames on each.
  // A person scrolling to keep a growing card in view: from `at` on, each frame scrolls at most `px` CSS px until the
  // element's bottom (plus a gutter) is inside the viewport; `frames` frames long, so the scroll moves in film time.
  const follow = (sel, at, frames, px) => Array.from({ length: frames }, (_, i) => [at + i * STEP, () => p.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return 0; const need=e.getBoundingClientRect().bottom+24-innerHeight; if(need>0) scrollBy(0, Math.min(need, ${px})); return need;})()`)]);
  const dash = async () => { if (await has(F('tn-view-dash'))) { await press(F('tn-view-dash')); await sleep(500); } };
  const floor = async () => { await press(F('tn-view-floor')); await sleep(900); };
  const TONIGHT = { heroNum: F('tn-risk'), riskKpi: '.tn-kpi:has(' + F('tn-risk') + ')', line: F('tn-fan') + ' .l72', hero: F('tn-kpis'), dist: F('dist'), why: F('why-panel'), strip: F('strip'), grid: 'main' };
  const FLOOR = { plan: F('floor'), panel: F('floor-panel'), key: F('floor-key'), riskBox: F('floor-panel') + ' .fp-risk', afterBox: F('floor-panel') + ' .fp-after' };

  const SHOTS = {
    async s02signin() {
      await api('POST', '/session/signout', {});
      await p.js(`location.href=${JSON.stringify(base + '/?film=1#/')}`); await sleep(2500);
      // the sign-in builds itself on load: reload, freeze at once, film it
      await p.js('location.reload()'); await sleep(120);
      await film('s02-signin', 4000, []);
    },
    async s03tonight() {
      await reset(); await as('icu'); await go('tonight', F('tn-risk')); await dash();
      await mark('s03', TONIGHT); await film('s03-tonight', 5000, []);
    },
    async s04hours() {
      await reset(); await as('icu'); await go('hours72', '.fan-col');
      await mark('s04', { fan: F('h72-chart'), plot: F('h72-chart'), col0: ['.fan-col', 0], col1: ['.fan-col', 1], col8: ['.fan-col', -1], side: F('h72-action') });
      const ev = [];
      for (let k = 0; k < 9; k++) ev.push([600 + k * 560, () => p.js(`TebyanApp.select(${k})`)]);
      ev.push([600 + 9 * 560, () => p.js('TebyanApp.select(1)')]);
      await film('s04-72h', 7600, ev);
    },
    async s05ems() {
      await reset(); await as('ems'); await go('ems-new', F('ems-col1'));
      await press(F('ems-lang') + '[data-lang="' + lang + '"]'); await sleep(500);
      await press(F('ems-library') + ' [data-call="0"]'); await sleep(1200);
      await mark('s05', { lib: F('ems-library'), side: F('ems-col1'), player: F('ems-player'), words: F('ems-words'), fields: F('ems-col2'), gate: F('ems-col2'), send: F('ems-send'), out: F('ems-col3'), hl7: F('ems-hl7') });
      const dur = CALLS.calls[0][lang].duration;
      const end = 1000 + dur * 1000;
      await film('s05-ems', Math.round(end + 2600 + 4200), [
        [1000, () => press(F('ems-play'))],
        [Math.round(end + 1500), () => press(F('ems-check'))],
        [Math.round(end + 2600), () => press(F('ems-send'))]
      ]);
    },
    async s06change() {
      await reset(); await as('icu'); await go('tonight', F('tn-risk')); await dash(); await mark('s06', TONIGHT);
      await film('s06-change', 8000, [[1500, () => emsCall(false)]]);
    },
    async s07why() {
      if (!CHAIN) { await reset(); await emsCall(true); }
      await as('icu'); await go('tonight', F('why-panel')); await dash();
      const y = await reveal(F('why-panel'));
      await mark('s07', { lead: F('why-panel'), pts: F('why-panel'), two: F('why-panel') }, y);
      await film('s07-why', 4500, []);
    },
    async s08ask() {
      if (!CHAIN) { await reset(); await emsCall(true); }
      await as('icu'); await go('tonight', F('tn-action')); await dash();
      const y = await reveal(F('why-panel'));
      await mark('s08a', Object.assign({}, TONIGHT, { decide: F('why-panel'), side: F('tn-action'), effect: F('tn-effect') }), y);
      await film('s08a-ask', 4000, [[1300, () => press(F('tn-action'))]]);
    },
    async s08approve() {
      await reset(); await emsCall(true); await ask();
      await as('nursing'); await go('risk', F('req-approve'));
      const card = (await has(F('req-R001'))) ? F('req-R001') : F('req-approve');
      const y = await reveal(card);
      await mark('s08b', { decide: card, side: F('req-approve'), chart: F('risk-chart'), table: F('risk-table') }, y);
      // the card grows at each step (the nurse picker, then the confirm button, then the result): a person scrolls a
      // little after each click to keep it whole (screen 3 puts the request card last in the side column)
      await film('s08b-approve', 5500, [
        [1200, () => press(F('req-approve'))],
        ...follow(card, 1500, 22, 14),
        [2400, async () => { await press(F('req-assign')); if (await has(F('req-assign-ok'))) await press(F('req-assign-ok')); }],
        ...follow(card, 2700, 22, 14),
        [3600, () => press(F('req-confirm'))],
        ...follow(card, 3900, 22, 14)
      ]);
    },
    async s08nine() {
      if (!CHAIN) { await reset(); await emsCall(true); await ask(); }
      await as('icu'); await go('tonight', F('tn-view-floor')); await floor();
      await mark('s08c', Object.assign({}, FLOOR, { hero: F('floor'), heroNum: F('floor-panel') }));
      await film('s08c-nine', 5500, [[1300, () => nurseSteps()]]);
      // the panel re-lays out when the nurse is confirmed (31% box → 9% box): measure the end state too
      await mark('s08cEnd', FLOOR);
    },
    async s09network() {
      if (!CHAIN) { await reset(); await emsCall(true); await ask(); await nurseSteps(); }
      await as('beds'); await go('network', F('net-table'));
      const y = await reveal(F('net-proposal'));
      await mark('s09', { grid: F('net-table'), side: F('net-proposal'), text: F('net-proposal'), arrow: F('net-arrow') }, y);
      await film('s09-network', 4800, [[1600, () => press(F('net-approve'))]]);
    },
    async s10cut() {
      if (!CHAIN) { await reset(); await emsCall(true); await ask(); await nurseSteps(); }
      await as('icu'); await go('tonight', F('tn-risk')); await dash();
      await mark('s10', { main: 'main', hero: F('tn-kpis'), strip: F('strip') });
      await film('s10-cut', 6600, [[2400, () => feedCut()]]);
      await feedBack();
    }
  };

  try {
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: SHIM });
    await p.reduced(false);
    await p.size(1440, 810, 2);
    await p.go(base + '/?film=1#/');
    await sleep(1500);
    await api('POST', '/session/lang', { lang });
    for (const [name, fn] of Object.entries(SHOTS)) {
      if (only.length && !only.includes(name)) continue;
      await fn();
      saveMarks();
    }
    if (p.errors.length) { console.log('PAGE ERRORS:\n' + p.errors.join('\n')); problems.push(p.errors.length + ' page errors'); }
  } finally { await p.close(); }
  if (problems.length) { console.log('PROBLEMS (' + lang + '):\n- ' + problems.join('\n- ')); process.exitCode = 3; }
})();
