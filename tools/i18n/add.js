'use strict';
/* Adds or changes console strings in both languages in one step (fix plan, Wed 2/12), so several people can add
   keys at the same time without overwriting each other: one locked read-modify-write of both files.
   node tools/i18n/add.js <strings.json>
   strings.json: { "key": ["عربي", "English"], "old.key": null }   (null removes the key from both files)
   New keys go at the end; existing keys keep their place and get the new text. Both files always end with the
   same keys in the same order (tests/console.test.js checks this). */
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(__dirname, '..', '..', 'console', 'i18n');
const LOCK = path.join(os.tmpdir(), 'tebyan-i18n.lock');
const file = process.argv[2];
if (!file) { console.error('usage: node tools/i18n/add.js <strings.json>'); process.exit(2); }
const add = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const [k, v] of Object.entries(add)) {
  const ok = v === null || (Array.isArray(v) && v.length === 2 && v.every((s) => typeof s === 'string' && s.length > 0));
  if (!ok) { console.error('bad entry "' + k + '": want ["ar", "en"] (both non-empty) or null'); process.exit(2); }
}

function pause(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function lock() {
  const end = Date.now() + 30000;
  for (;;) {
    try { return fs.openSync(LOCK, 'wx'); } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 20000) fs.unlinkSync(LOCK); } catch (x) { /* already gone */ }
      if (Date.now() > end) throw new Error('the i18n lock stayed busy for 30 s: ' + LOCK);
      pause(80);
    }
  }
}

const fd = lock();
try {
  const next = {}, report = [];
  for (const lang of ['ar', 'en']) {
    const d = JSON.parse(fs.readFileSync(path.join(DIR, lang + '.json'), 'utf8'));
    let added = 0, changed = 0, removed = 0;
    for (const [k, v] of Object.entries(add)) {
      if (v === null) { if (Object.prototype.hasOwnProperty.call(d, k)) { delete d[k]; removed++; } continue; }
      const s = v[lang === 'ar' ? 0 : 1];
      if (!Object.prototype.hasOwnProperty.call(d, k)) added++; else if (d[k] !== s) changed++;
      d[k] = s;
    }
    next[lang] = d;
    report.push(lang + ': +' + added + ' ~' + changed + ' -' + removed + ' (' + Object.keys(d).length + ' keys)');
  }
  const ka = Object.keys(next.ar), ke = Object.keys(next.en);
  if (ka.length !== ke.length || ka.some((k, i) => ke[i] !== k)) throw new Error('ar.json and en.json have different keys; fix that first');
  for (const lang of ['ar', 'en']) {
    const p = path.join(DIR, lang + '.json');
    fs.writeFileSync(p + '.tmp', JSON.stringify(next[lang], null, 2) + '\n', 'utf8');
    fs.renameSync(p + '.tmp', p);
  }
  console.log(report.join(' · '));
} finally {
  fs.closeSync(fd);
  try { fs.unlinkSync(LOCK); } catch (e) { /* gone */ }
}
