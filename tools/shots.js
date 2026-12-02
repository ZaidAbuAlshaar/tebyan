'use strict';
/* Stills of the console for review (build-time tool).
   node tools/shots.js <base-url> <out-dir> [script]
   script: comma list of steps, e.g. "role:icu,lang:ar,page:tonight,shot:tonight,call,wait:2500,shot:after,size:390x844"
   Steps: role:<id> (signs in), lang:<ar|en>, page:<id>, shot:<name>[:full], call (the scripted fire call as EMS),
          ask (ICU asks for a nurse tonight), approve (nursing approves the newest request), reset, cut, restore,
          wait:<ms>, size:<w>x<h>, motion (allow animation; default reduced), click:<selector>, text:<button text>. */
const path = require('path');
const { launch, sleep } = require('./cdp.js');

const [,, base, out, script] = process.argv;
const steps = (script || 'role:icu,page:tonight,shot:tonight').split(',');

(async () => {
  const p = await launch({ port: Number(process.env.CDP_PORT || 9356) });   // CDP_PORT: one per person when several take stills at once
  const api = (method, url, body) => p.js(`fetch(${JSON.stringify(url)}, {method:${JSON.stringify(method)}, credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'}}).then(r=>r.text().then(t=>r.status+' '+t.slice(0,160)))`);
  try {
    await p.reduced(true);
    await p.size(1440, 810);
    await p.go(base + '/');
    await sleep(1500);
    let role = null;
    for (const s of steps) {
      const [k, a, b] = s.split(':');
      if (k === 'role') { role = a; console.log('role', a, await api('POST', '/session/signin', { role: a })); await p.js('location.reload()'); await sleep(1500); }
      else if (k === 'lang') { console.log('lang', await api('POST', '/session/lang', { lang: a })); await p.js('location.reload()'); await sleep(1500); }
      else if (k === 'page') { await p.js(`location.hash='#/${a}'`); await sleep(900); }
      else if (k === 'shot') {
        await sleep(500);
        const m = await p.js('JSON.stringify({h:document.documentElement.scrollHeight, w:innerWidth, hscroll:document.documentElement.scrollWidth>innerWidth})');
        const d = JSON.parse(m);
        console.log('shot', a, m);
        if (b === 'full') { await p.size(d.w, d.h); await sleep(500); }
        await p.shot(path.join(out, a + '.png'));
        if (b === 'full') { await p.size(d.w, d.w < 600 ? 844 : 810); await sleep(300); }
      }
      else if (k === 'call') {
        const back = role;
        await api('POST', '/session/role', { role: 'ems' });
        console.log('call', await api('POST', '/prealert', { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 }));
        if (back) await api('POST', '/session/role', { role: back });
        await sleep(1500);
      }
      else if (k === 'ask') { console.log('ask', await api('POST', '/requests', { shift_key: '26/11 23:00', extra: 1 })); await sleep(800); }
      else if (k === 'approve') {
        const back = role;
        const st = JSON.parse(await p.js(`fetch('/state').then(r=>r.text())`));
        const q = st.requests.filter((x) => x.status === 'pending').pop();
        await api('POST', '/session/role', { role: 'nursing' });
        console.log('approve', await api('POST', '/requests/decide', { request_id: q.id, decision: 'approve' }));
        if (back) await api('POST', '/session/role', { role: back });
        await sleep(1500);
      }
      else if (k === 'reset') { console.log('reset', await api('POST', '/reset', {})); await sleep(800); }
      else if (k === 'cut') { console.log('cut', await api('POST', '/feed/disconnect', {})); await sleep(800); }
      else if (k === 'restore') { console.log('restore', await api('POST', '/feed/reconnect', {})); await sleep(800); }
      else if (k === 'wait') await sleep(Number(a));
      else if (k === 'size') { const [w, h] = a.split('x').map(Number); await p.size(w, h); await sleep(700); }
      else if (k === 'motion') await p.reduced(false);
      else if (k === 'click') console.log('click', a, await p.click(a));
      else if (k === 'text') console.log('text', a, await p.clickText(a));
      else if (k === 'eval') console.log('eval', await p.js(decodeURIComponent(a)));
    }
    if (p.errors.length) console.log('PAGE ERRORS:\n' + p.errors.join('\n'));
  } finally { await p.close(); }
})();
