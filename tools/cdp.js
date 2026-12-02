'use strict';
/* A tiny Chrome DevTools Protocol client for the installed Microsoft Edge, headless, in a private profile.
   Used by tools/shots.js (stills) and the film's raw takes. Build-time only: never part of the product.
   Edge is stopped by its own process id, never by image name (it may be the owner's browser too). */
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE = [
  process.env.TEBYAN_EDGE,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
].filter(Boolean).find((p) => { try { return fs.statSync(p).isFile(); } catch (e) { return false; } });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch({ port = 9355, headless = true, args = [] } = {}) {
  if (!EDGE) throw new Error('Microsoft Edge not found');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'tebyan-edge-'));
  const p = spawn(EDGE, [(headless ? '--headless=new' : '--start-maximized'), '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port=' + port, '--user-data-dir=' + prof].concat(args, ['about:blank']), { stdio: 'ignore' });
  let list = null;
  for (let i = 0; i < 80; i++) {
    try { list = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); if (list.some((t) => t.type === 'page')) break; } catch (e) { /* starting */ }
    await sleep(250);
  }
  const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const wait = {};
  const listeners = [];
  const errors = [];
  ws.onmessage = (m) => {
    const j = JSON.parse(m.data);
    if (j.id && wait[j.id]) { wait[j.id](j.result || { error: j.error }); delete wait[j.id]; }
    if (j.method === 'Runtime.exceptionThrown') errors.push(j.params.exceptionDetails.exception ? j.params.exceptionDetails.exception.description : j.params.exceptionDetails.text);
    if (j.method === 'Runtime.consoleAPICalled' && j.params.type === 'error') errors.push(j.params.args.map((a) => a.value || a.description).join(' '));
    if (j.method) listeners.forEach((f) => f(j));
  };
  const send = (method, params) => new Promise((r) => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  const js = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { error: r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text };
    return r.result ? r.result.value : r;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  const page = {
    send, js, errors, on: (f) => { listeners.push(f); return () => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); }; },
    size: (w, h, scale) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale || 1, mobile: w < 600 }),
    reduced: (on) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }] }),
    go: async (url) => { await send('Page.navigate', { url }); await sleep(400); },
    shot: async (file, opts) => {
      const s = await send('Page.captureScreenshot', Object.assign({ format: 'png' }, opts || {}));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(s.data, 'base64'));
    },
    // Clicks the n-th element matching a selector, or the first button whose text contains a string.
    click: (sel, n) => js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(sel)})[${n || 0}]; if(!e) return 'missing ' + ${JSON.stringify(sel)}; if(e.disabled) return 'disabled'; e.click(); return 'ok';})()`),
    clickText: (text) => js(`(()=>{const e=[...document.querySelectorAll('button,a,[role=button]')].find(b=>b.textContent.includes(${JSON.stringify(text)})); if(!e) return 'missing ' + ${JSON.stringify(text)}; if(e.disabled) return 'disabled'; e.click(); return 'ok';})()`),
    close: async () => {
      try { ws.close(); } catch (e) { /* closed */ }
      try { execSync('taskkill /PID ' + p.pid + ' /T /F', { stdio: 'ignore' }); } catch (e) { /* gone */ }
      await sleep(300);
      try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { /* in use */ }
    }
  };
  return page;
}

module.exports = { launch, sleep, EDGE };
