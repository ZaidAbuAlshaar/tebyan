'use strict';
/* Every raw take for one language, each group of shots on its own fresh server (decision 90), so the whole film
   shows one call (S001), one request (R001) and one transfer (T001).
   node tools/film/takes.js <ar|en> [out-dir]        (out-dir defaults to film/takes/<lang>)
   Needs no running server: it starts its own on 127.0.0.1 (free ports, an empty data folder in the temp folder),
   runs tools/film/take.js once per group, then stops it. Offline; Microsoft Edge must be installed.
   - s02–s04 show no ids.
   - s05 (the call sent, seen from EMS) and s08approve (the request approved, seen from nursing) replay the same
     steps as the story on their own servers, so they show the same ids.
   - Everything from the call on is one chain (TAKE_CHAIN=1): each shot carries the state on from the shot before. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { start } = require('../../src/server/main.js');

const ROOT = path.join(__dirname, '..', '..');
const lang = process.argv[2];
if (lang !== 'ar' && lang !== 'en') { console.error('usage: node tools/film/takes.js <ar|en> [out-dir]'); process.exit(2); }
const out = path.resolve(process.argv[3] || path.join(ROOT, 'film', 'takes', lang));
const GROUPS = [
  { shots: ['s02signin', 's03tonight', 's04hours'] },
  { shots: ['s05ems'] },
  { shots: ['s06change', 's07why', 's08ask', 's08nine', 's09network', 's10cut'], chain: true },
  { shots: ['s08approve'] }
];

function take(base, group, cdpPort) {
  return new Promise((resolve, reject) => {
    const env = Object.assign({}, process.env, { CDP_PORT: String(cdpPort) });
    if (group.chain) env.TAKE_CHAIN = '1'; else delete env.TAKE_CHAIN;
    const child = spawn(process.execPath, [path.join(__dirname, 'take.js'), base, out, lang].concat(group.shots), { env, stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('take.js stopped (' + code + ') at ' + group.shots.join(' ')))));
  });
}

// Every group runs, even after one fails (each prints its own PROBLEMS), so one pass shows everything to fix; the
// exit code is non-zero if any group failed. Optional: TAKE_GROUPS=1,3 runs only those groups (1-based).
(async () => {
  const cdp = Number(process.env.CDP_PORT || 9362);
  const pick = (process.env.TAKE_GROUPS || '').split(',').filter(Boolean).map(Number);
  const failed = [];
  for (let i = 0; i < GROUPS.length; i++) {
    if (pick.length && !pick.includes(i + 1)) continue;
    const g = GROUPS[i];
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tebyan-take-' + lang + '-'));
    const srv = await start({ httpPort: 0, mllpPort: 0, dataDir: dir, quiet: true });
    const base = 'http://127.0.0.1:' + srv.httpPort;
    console.log('== ' + g.shots.join(' ') + (g.chain ? ' (one chain)' : '') + ' · fresh server ' + base);
    try {
      await take(base, g, cdp + i);
    } catch (e) {
      failed.push(e.message);
    } finally {
      await srv.close();
      try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* the temp folder is cleaned later */ }
    }
  }
  console.log('takes ' + lang + ' -> ' + path.relative(ROOT, out) + ' (camera marks in film/src/marks-' + lang + '.json)');
  if (failed.length) { console.log('FAILED GROUPS (' + lang + '):\n- ' + failed.join('\n- ')); process.exit(1); }
})().catch((e) => { console.error(e && e.message ? e.message : e); process.exit(1); });
