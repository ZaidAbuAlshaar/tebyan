'use strict';
/* UI check (build-time tool): fix plan §1.1 (role switching leaves the page blank) and §1.2 (language switch leaves
   the other language on screen or in document.title).
     node tools/ui-check.js [base-url]
   No base URL: starts its own server on 18108 (temp data dir) and stops it at the end. Edge on CDP port 9378
   (or CDP_PORT), 1440x810. Exit code 1 if any check fails. Edge is stopped by its own PID (cdp.js), never by name. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, sleep } = require('./cdp.js');

const ROOT = path.join(__dirname, '..');
const dicts = {
  ar: JSON.parse(fs.readFileSync(path.join(ROOT, 'console/i18n/ar.json'), 'utf8')),
  en: JSON.parse(fs.readFileSync(path.join(ROOT, 'console/i18n/en.json'), 'utf8'))
};
const vals = (d) => Object.keys(d).filter((k) => typeof d[k] === 'string').map((k) => ({ k, v: d[k].trim() })).filter((x) => x.v);
const AR = vals(dicts.ar), EN = vals(dicts.en);
const arSet = new Set(AR.map((x) => x.v)), enSet = new Set(EN.map((x) => x.v));
// strings that must not show in the other language
const ARABIC_IN_EN = AR.filter((x) => x.v.length >= 5 && !enSet.has(x.v) && !x.v.includes('{'));
const ENGLISH_IN_AR = EN.filter((x) => x.v.length >= 6 && x.v.includes(' ') && !arSet.has(x.v) && !x.v.includes('{'));

const MAIN = '[data-film="main"], main, #app main, .main';
// the visible text of the page, minus the demo bar and the language switch (which names the other language on purpose)
const TEXT_JS = `(()=>{
  const c = document.body.cloneNode(true);
  c.querySelectorAll('[data-film="demo-bar"], [data-k="lang"], script, style').forEach(e=>e.remove());
  c.querySelectorAll('[lang]').forEach(e=>e.remove());
  const live = document.body.innerText;
  // innerText of a detached clone ignores layout, so take the live text and cut the excluded blocks out of it
  let t = live;
  document.querySelectorAll('[data-film="demo-bar"], [data-k="lang"], [lang]:not(html)').forEach(e=>{ const x=(e.innerText||'').trim(); if (x) t = t.split(x).join(' '); });
  return t;
})()`;
const MAIN_OK_JS = `(()=>{
  const sels = ${JSON.stringify(MAIN.split(', '))};
  let m = null; for (const s of sels) { m = document.querySelector(s); if (m) break; }
  if (!m) return 'no main area';
  if (m.getAttribute('aria-busy') === 'true') return 'main is aria-busy';
  const t = (m.innerText || '').trim();
  if (t.length < 40) return 'main text only ' + t.length + ' chars';
  const sk = [...m.querySelectorAll('.skeleton, [aria-busy="true"]')];
  let skLen = 0; sk.forEach(e => { skLen += (e.innerText || '').length; });
  if (sk.length && m.querySelectorAll('*').length && sk.length >= 3 && skLen < 1 && t.length < 120) return 'only a loading skeleton';
  const clone = m.cloneNode(true); clone.querySelectorAll('.skeleton, [aria-busy="true"]').forEach(e => e.remove());
  const real = (m.innerText || '').replace(/\\s+/g, ' ').trim();
  if (sk.length && real.length < 40) return 'only a loading skeleton';
  return 'ok';
})()`;

function pad(s, n) { s = String(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); }

async function main() {
  let base = process.argv[2], srv = null, dir = null;
  if (!base) {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tebyan-uicheck-'));
    srv = await require('../src/server/main.js').start({ httpPort: 18108, mllpPort: 0, dataDir: dir, quiet: true });
    base = 'http://127.0.0.1:' + (srv.httpPort || 18108);
  }
  base = base.replace(/\/+$/, '');
  const p = await launch({ port: Number(process.env.CDP_PORT || 9378) });
  const results = { A: [], B: [] };
  const pageErrors = () => p.errors.length;
  const app = (expr) => p.js(`(()=>{ if(!window.TebyanApp) return {__err:'no TebyanApp'}; return (${expr}); })()`);
  const api = (method, url, body) => p.js(`fetch(${JSON.stringify(url)},{method:${JSON.stringify(method)},credentials:'same-origin',headers:{'Content-Type':'application/json'},body:${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'}}).then(r=>r.text().then(t=>{let j=null;try{j=JSON.parse(t)}catch(e){}return {status:r.status,json:j}}))`);

  const waitFor = async (expr, ms) => {
    const end = Date.now() + ms; let v;
    while (Date.now() < end) { v = await p.js(expr); if (v === true || v === 'ok') return v; await sleep(100); }
    return v;
  };
  const roleIs = (r) => `(()=>{try{const s=TebyanApp.session();return !!s&&s.role===${JSON.stringify(r)}}catch(e){return false}})()`;
  // sign in through the UI's own handler, else through the API and a reload
  async function signin(role, reload) {
    const has = await p.js(`!!(window.TebyanApp && (TebyanApp.switchRole || TebyanApp.signin))`);
    if (has && !reload) {
      await p.js(`(()=>{const f=TebyanApp.switchRole||TebyanApp.signin; return Promise.resolve(f.call(TebyanApp, ${JSON.stringify(role)})).then(()=>1,e=>String(e))})()`);
    } else {
      await api('POST', '/session/signin', { role });
      await p.js('location.reload()'); await sleep(900);
    }
  }
  const mainState = async (ms) => {
    const end = Date.now() + ms; let v = 'not checked';
    while (Date.now() < end) { v = await p.js(MAIN_OK_JS); if (v === 'ok') return v; await sleep(150); }
    return v;
  };
  async function setLang(want) {
    const cur = await p.js(`(()=>{try{return TebyanApp.session().lang||'ar'}catch(e){return 'ar'}})()`);
    if (cur === want) return;
    const has = await p.js(`!!(window.TebyanApp && TebyanApp.lang)`);
    if (has) await p.js(`Promise.resolve(TebyanApp.lang()).then(()=>1,e=>String(e))`);
    else { await api('POST', '/session/lang', { lang: want }); await p.js(`TebyanApp.render()`); }
  }
  const settle = async () => { await p.js(`new Promise(r=>requestAnimationFrame(()=>setTimeout(r,150)))`); };
  const snap = async () => ({ text: await p.js(TEXT_JS), title: await p.js('document.title') });

  try {
    await p.size(1440, 810);
    await p.reduced(true);
    await p.go(base + '/');
    await waitFor(`!!window.TebyanApp && !!TebyanApp.session()`, 8000);

    // ---- seed
    const seed = [];
    await signin('ems'); await waitFor(roleIs('ems'), 4000);
    seed.push('prealert ' + (await api('POST', '/prealert', { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 })).status);
    await signin('icu'); await waitFor(roleIs('icu'), 4000);
    const st = (await api('GET', '/state')).json || {};
    const shifts = (st.forecast && st.forecast.shifts) || [];
    const tn = shifts.find((s) => s.is_tonight);
    seed.push(tn ? 'request ' + (await api('POST', '/requests', { shift_key: tn.shift_key, extra: 1 })).status : 'request skipped (no tonight shift)');
    await signin('beds'); await waitFor(roleIs('beds'), 4000);
    const bs = (await api('GET', '/state')).json || {};
    const tr = (bs.transfers || []).find((t) => t.stage === 'proposed');
    if (tr) seed.push('transfer ' + (await api('POST', '/transfers/advance', { transfer_id: tr.id || tr.transfer_id, to: 'awaiting_receiver' })).status);
    console.log('ui-check: base ' + base + ' · seed: ' + seed.join(', '));

    await setLang('ar');
    const info = (await app(`({roles: TebyanApp.session().roles, menu: TebyanApp.session().menu, sections: TebyanApp.session().sections})`)) || {};
    let roles = ['ems', 'icu', 'nursing', 'beds', 'admin', 'super'];
    try {
      const rb = JSON.parse(fs.readFileSync(path.join(ROOT, 'config/rbac.json'), 'utf8'));
      if (Array.isArray(rb.roles) && rb.roles.length) roles = rb.roles.map((r) => (typeof r === 'string' ? r : r.id));
    } catch (e) { /* default list */ }

    // ---- check A: role switching
    for (const from of roles) {
      for (const to of roles) {
        if (from === to) continue;
        const row = { name: from + ' → ' + to, ok: true, reason: '', errs: 0 };
        try {
          await setLang('ar');
          await signin(from); await waitFor(roleIs(from), 4000);
          const ms0 = await mainState(4000);
          if (ms0 !== 'ok') { row.ok = false; row.reason = 'home of ' + from + ': ' + ms0; }
          const e0 = pageErrors();
          await signin(to);
          const got = await waitFor(roleIs(to), 4000);
          const ms = await mainState(4000);
          row.errs = pageErrors() - e0;
          const sr = await p.js(`(()=>{try{return TebyanApp.session().role}catch(e){return 'n/a'}})()`);
          const why = [];
          if (ms !== 'ok') why.push(ms);
          if (row.errs) why.push(row.errs + ' page error(s): ' + String(p.errors.slice(e0)[0]).split('\n')[0].slice(0, 90));
          if (got !== true || sr !== to) why.push('session.role=' + sr);
          if (why.length) { row.ok = false; row.reason = (row.reason ? row.reason + '; ' : '') + why.join('; '); }
        } catch (e) { row.ok = false; row.reason = 'threw: ' + e.message; }
        results.A.push(row);
      }
    }

    // ---- check B: language
    for (const role of roles) {
      await setLang('ar');
      await signin(role); await waitFor(roleIs(role), 4000);
      const ses = (await app(`({menu: TebyanApp.session().menu, sections: TebyanApp.session().sections})`)) || {};
      let pages = Array.isArray(ses.menu) && ses.menu.length ? ses.menu : [].concat(...((ses.sections || []).map((s) => s.pages || [])));
      pages = [...new Set(pages)];
      if (!pages.length) results.B.push({ name: role + '/(no pages)', ok: false, reason: 'session has no menu or sections', ar_en: '-', en_ar: '-', title: '-', errs: 0, bad: [] });
      for (const page of pages) {
        const row = { name: role + '/' + page, ok: true, reason: '', ar_en: 'ok', en_ar: 'ok', title: 'ok', errs: 0, bad: [] };
        const why = [];
        try {
          await setLang('ar');
          const known = await p.js(`(()=>{try{const s=TebyanApp.session();return !s.pages||!!s.pages[${JSON.stringify(page)}]}catch(e){return true}})()`);
          if (!known) { row.ok = false; row.reason = 'unknown page'; row.ar_en = row.en_ar = row.title = '?'; results.B.push(row); continue; }
          await p.js(`TebyanApp.nav(${JSON.stringify(page)})`);
          const cur = await waitFor(`(()=>{try{return TebyanApp.ui().page===${JSON.stringify(page)}}catch(e){return true}})()`, 3000);
          await mainState(3000);
          const e0 = pageErrors();
          const nameAr = dicts.ar['page.' + page + '.name'], nameEn = dicts.en['page.' + page + '.name'];

          await setLang('en'); await settle();
          let s = await snap();
          const lenA = ARABIC_IN_EN.filter((x) => s.text.includes(x.v));
          if (lenA.length) { row.ar_en = lenA.length + ' ar'; lenA.slice(0, 6).forEach((x) => row.bad.push('EN shows AR [' + x.k + '] ' + x.v.slice(0, 50))); }
          const tEn = [];
          if (nameEn && !s.title.includes(nameEn)) tEn.push('EN title lacks «' + nameEn + '»: ' + s.title);
          if (nameAr && nameAr !== nameEn && s.title.includes(nameAr)) tEn.push('EN title has Arabic name: ' + s.title);

          await setLang('ar'); await settle();
          s = await snap();
          const lenE = ENGLISH_IN_AR.filter((x) => s.text.includes(x.v));
          if (lenE.length) { row.en_ar = lenE.length + ' en'; lenE.slice(0, 6).forEach((x) => row.bad.push('AR shows EN [' + x.k + '] ' + x.v.slice(0, 50))); }
          if (nameAr && !s.title.includes(nameAr)) tEn.push('AR title lacks «' + nameAr + '»: ' + s.title);
          if (nameEn && nameEn !== nameAr && s.title.includes(nameEn)) tEn.push('AR title has English name: ' + s.title);
          if (tEn.length) { row.title = 'bad'; row.bad.push(...tEn); }
          row.errs = pageErrors() - e0;
          if (cur !== true) why.push('page did not open');
          if (lenA.length) why.push('Arabic left in EN');
          if (lenE.length) why.push('English left in AR');
          if (tEn.length) why.push('title');
          if (row.errs) why.push(row.errs + ' page error(s)');
        } catch (e) { why.push('threw: ' + e.message); }
        if (why.length) { row.ok = false; row.reason = why.join(', '); }
        results.B.push(row);
      }
    }
  } finally {
    await p.close().catch(() => {});
    if (srv) { await srv.close().catch(() => {}); }
    if (dir) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* in use */ } }
  }

  // ---- report
  const mark = (r) => (r.ok ? 'ok  ' : 'FAIL');
  console.log('\nA · role switching (from → to)');
  results.A.forEach((r) => console.log('  ' + mark(r) + ' ' + pad(r.name, 18) + ' errors ' + r.errs + (r.ok ? '' : '  ' + r.reason)));
  console.log('\nB · language (role/page)         AR→EN   EN→AR   title   errors');
  results.B.forEach((r) => console.log('  ' + mark(r) + ' ' + pad(r.name, 24) + pad(r.ar_en, 8) + pad(r.en_ar, 8) + pad(r.title, 8) + r.errs + (r.ok ? '' : '  ' + r.reason)));
  const offenders = results.B.filter((r) => r.bad && r.bad.length);
  if (offenders.length) {
    console.log('\nOffending strings');
    offenders.forEach((r) => { console.log('  ' + r.name); r.bad.forEach((b) => console.log('    ' + b)); });
  }
  const pa = results.A.filter((r) => r.ok).length, pb = results.B.filter((r) => r.ok).length;
  console.log('\nui-check: A ' + pa + '/' + results.A.length + ' · B ' + pb + '/' + results.B.length);
  return pa === results.A.length && pb === results.B.length ? 0 : 1;
}

main().then((code) => process.exit(code), (e) => { console.error('ui-check crashed: ' + (e && e.stack || e)); process.exit(2); });
