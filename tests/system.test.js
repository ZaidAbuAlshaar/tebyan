'use strict';
/* Night build, block A: the system's structure is consistent everywhere it is written down.
   - config/rbac.json follows TEBYAN_NIGHT_BUILD.md §3.4 cell by cell;
   - every role, section, page and act has its words in both languages, and the two dictionaries have
     exactly the same keys (§10: no key missing in either file);
   - docs/SYSTEM.md is up to date with them. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const rbac = require('../config/rbac.json');
const ar = require('../console/i18n/ar.json');
const en = require('../console/i18n/en.json');
const i18n = require('../console/i18n.js');

test('night A: both dictionaries have exactly the same keys, and no value is empty', () => {
  const ka = Object.keys(ar).sort(), ke = Object.keys(en).sort();
  assert.deepEqual(ka.filter((k) => !(k in en)), [], 'keys missing in en.json');
  assert.deepEqual(ke.filter((k) => !(k in ar)), [], 'keys missing in ar.json');
  for (const [lang, d] of [['ar', ar], ['en', en]]) for (const k of Object.keys(d)) assert.ok(String(d[k]).trim(), lang + ' ' + k + ' is empty');
  // placeholders match between the languages
  const ph = (s) => (String(s).match(/\{[\w.:-]+\}/g) || []).sort().join(',');
  for (const k of ka) assert.equal(ph(ar[k]), ph(en[k]), 'placeholders differ for ' + k);
});

test('fix plan §2.1: the access matrix is each role\'s workspace, cell by cell (work contract §3.4)', () => {
  // Changed on purpose (fix plan, Wed 2/12): the night build's §3.4 table gave every role most pages, stamped
  // «للاطّلاع». Now each role has one menu; the matrix holds exactly those pages, plus «الافتراضات ومصادرها» as V for
  // icu, nursing and beds (opened from «مصادر الأرقام»). The menus are read from docs/FIX-CONTRACT.md §3.4 itself.
  const md = fs.readFileSync(path.join(ROOT, 'docs', 'FIX-CONTRACT.md'), 'utf8');
  const table = md.slice(md.indexOf('| Role | Menu (home first) |'), md.indexOf('No «للاطّلاع» stamps anywhere.'));
  const rows = table.split('\n').filter((l) => /^\| [a-z]+ \|/.test(l));
  assert.equal(rows.length, 6, 'the 6 rows of the contract §3.4');
  for (const row of rows) {
    const cells = row.split('|').slice(1, -1).map((c) => c.trim());
    const menu = [...cells[1].matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
    assert.deepEqual(rbac.workspaces[cells[0]], menu, cells[0]);
    assert.equal(rbac.homes[cells[0]], menu[0], cells[0] + ' home');
  }
  assert.deepEqual(Object.keys(rbac.workspaces).sort(), rbac.roles.slice().sort());
  const extra = { icu: ['assumptions'], nursing: ['assumptions'], beds: ['assumptions'] };
  for (const r of rbac.roles) {
    const want = rbac.workspaces[r].concat(extra[r] || []);
    const have = Object.keys(rbac.pages).filter((p) => rbac.pages[p][r] !== '-');
    assert.deepEqual(have.slice().sort(), want.slice().sort(), r + ': the matrix is the workspace');
    for (const p of extra[r] || []) if (!rbac.workspaces[r].includes(p)) assert.equal(rbac.pages[p][r], 'V', r + ' ' + p);
  }
  // pages no longer in any menu are gone from the matrix (contract §3.4)
  for (const p of ['why', 'alerts', 'orlist', 'census']) assert.ok(!rbac.pages[p], p + ' left the matrix');
});

test('night A: every role, section, page, act and endpoint is complete', () => {
  assert.deepEqual(rbac.roles, ['ems', 'icu', 'nursing', 'beds', 'admin', 'super']);
  for (const r of rbac.roles) {
    for (const f of ['name', 'who', 'why']) for (const d of [ar, en]) assert.ok(d['role.' + r + '.' + f], r + ' ' + f);
    const home = rbac.homes[r];
    assert.ok(rbac.pages[home] && rbac.pages[home][r] !== '-', r + ' must be able to open its home ' + home);
  }
  const listed = [];
  for (const s of rbac.sections) {
    for (const d of [ar, en]) assert.ok(d['section.' + s.id], s.id);
    for (const p of s.pages) { listed.push(p); for (const d of [ar, en]) { assert.ok(d['page.' + p + '.name'], p); assert.ok(d['page.' + p + '.purpose'], p + ' has a reason'); } }
  }
  assert.deepEqual(listed.slice().sort(), Object.keys(rbac.pages).sort(), 'every page sits in exactly one section');
  // Changed on purpose (fix plan §2.1): an act no longer has to be named after its page (the ICU asks for a nurse on
  // Tonight; nursing acknowledges alerts inside «نظرة الخطر»). Each act's roles act ('A') on the page of every
  // endpoint that names it; an act no endpoint names is a page its roles act on.
  for (const [act, roles] of Object.entries(rbac.acts)) {
    for (const d of [ar, en]) assert.ok(d['act.' + act], 'words for act ' + act);
    const eps = Object.values(rbac.endpoints).filter((e) => e.act === act);
    const pages = eps.length ? eps.map((e) => e.page) : [act.split(':')[0]];
    for (const page of pages) for (const r of roles) assert.equal(rbac.pages[page] && rbac.pages[page][r], 'A', r + ' acts on ' + page + ' (' + act + ')');
  }
  for (const [ep, rule] of Object.entries(rbac.endpoints)) {
    assert.ok(/^(GET|POST) \//.test(ep), ep);
    assert.ok(rbac.pages[rule.page], ep + ' → ' + rule.page);
    if (rule.act) assert.ok(rbac.acts[rule.act], ep + ' act');
    // the 403 reason names the act (or the page) in both languages
    for (const d of [ar, en]) assert.ok(d['act.' + (rule.act || rule.page)], ep + ': words for act.' + (rule.act || rule.page));
  }
});

test('night A: plurals and placeholders work in both languages', () => {
  assert.equal(i18n.t(ar, 'rbac.denied', { role: 'x', act: 'y', page: 'z' }), 'دور «x» لا يملك صلاحية y في «z».');
  assert.equal(i18n.t(en, 'roles.home', { page: 'Tonight' }), 'Home page: Tonight');
  assert.equal(i18n.t(ar, 'no.such.key'), 'no.such.key');
  const d = { 'app.lang': 'ar', 'n|one': 'واحد', 'n|two': 'اثنان', 'n|few': '{n} قليل', 'n|many': '{n} كثير', 'n|other': '{n}' };
  assert.deepEqual([1, 2, 5, 11, 100].map((n) => i18n.t(d, 'n', { n }, n)), ['واحد', 'اثنان', '5 قليل', '11 كثير', '100']);
});

test('night A: docs/SYSTEM.md is generated from the same files', () => {
  const before = fs.readFileSync(path.join(ROOT, 'docs', 'SYSTEM.md'), 'utf8');
  execFileSync(process.execPath, [path.join(ROOT, 'tools', 'gen-system-doc.js')], { cwd: ROOT });
  assert.equal(fs.readFileSync(path.join(ROOT, 'docs', 'SYSTEM.md'), 'utf8'), before, 'run node tools/gen-system-doc.js');
  for (const r of rbac.roles) assert.ok(before.includes(ar['role.' + r + '.why']) && before.includes(en['role.' + r + '.why']), r);
});
