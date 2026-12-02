'use strict';
/* Fix plan §2.1: the access matrix in config/rbac.json, the buttons and the role cards all say the same thing.
   - Every workspace page is in the matrix with access V or A for that role, and home is the first menu page.
   - Every menu page has a console page registered (page('<id>', …) in console/*.js). A page owned by another stream
     may land later: those ids are listed in PENDING and printed; any other missing id fails.
   - Every act's endpoints are allowed by the matrix for every role in that act; every endpoint has a role.
   - The role cards' data (GET /session → roles[i].menu) equals each workspace; the signed-in menu is the workspace.
   - No role but the super admin has the platform pages; the super admin has no clinical page; Civil Defence has
     only its two pages. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp } = require('./helpers.js');
const RBAC = require('../config/rbac.json');

const ROOT = path.resolve(__dirname, '..');
const RANK = { '-': 0, V: 1, A: 2 };
const PLATFORM_ONLY = ['health', 'hakeem', 'hospitals'];
const CLINICAL = ['tonight', 'hours72', 'risk', 'requests', 'myrequests', 'whatif', 'network', 'transfers', 'capacity', 'incoming', 'briefing', 'ledger'];
// Pages that another stream builds today; allowed to be missing from console/ for now (printed when skipped).
// Empty since 12:30: myrequests and capacity are registered in console/pages-beds.js, so every page is checked.
const PENDING = [];
const access = (role, page) => (RBAC.pages[page] ? RBAC.pages[page][role] : '-') || '-';

function consolePages() {
  const ids = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'console')).filter((x) => x.endsWith('.js'))) {
    const text = fs.readFileSync(path.join(ROOT, 'console', f), 'utf8');
    for (const m of text.matchAll(/\bpage\(\s*'([a-z0-9-]+)'/g)) ids.add(m[1]);
  }
  return ids;
}

test('fix §2.1: workspaces sit inside the matrix, home first, and every menu page is a console page', (t) => {
  const registered = consolePages();
  const skipped = [];
  for (const role of RBAC.roles) {
    const menu = RBAC.workspaces[role];
    assert.ok(Array.isArray(menu) && menu.length >= 2 && menu.length <= 5, role + ': 2–5 pages');
    assert.equal(new Set(menu).size, menu.length, role + ': no page twice');
    assert.equal(RBAC.homes[role], menu[0], role + ': home is the first menu page');
    for (const p of menu) {
      assert.ok(RANK[access(role, p)] >= RANK.V, role + ' cannot open its menu page ' + p);
      if (!registered.has(p)) {
        assert.ok(PENDING.includes(p), 'menu page ' + p + ' (' + role + ') has no page(\'' + p + '\', …) in console/');
        skipped.push(p);
      }
    }
  }
  // every page anyone can open is a console page too
  for (const p of Object.keys(RBAC.pages)) {
    if (RBAC.roles.some((r) => access(r, p) !== '-') && !registered.has(p)) {
      assert.ok(PENDING.includes(p), 'page ' + p + ' is in the matrix but not in console/');
      skipped.push(p);
    }
  }
  t.diagnostic(skipped.length ? 'not in console/ yet (owned by another stream): ' + [...new Set(skipped)].join(', ') : 'every menu page is registered in console/');
});

test('fix §2.1: every act\'s endpoints are allowed by the matrix for the roles in that act; every endpoint has a role', () => {
  for (const [key, rule] of Object.entries(RBAC.endpoints)) {
    assert.ok(RBAC.pages[rule.page], key + ' → unknown page ' + rule.page);
    const roles = rule.act ? RBAC.acts[rule.act] : RBAC.roles.filter((r) => RANK[access(r, rule.page)] >= RANK[rule.need]);
    assert.ok(roles && roles.length, key + ': no role may call it');
    for (const r of roles) assert.ok(RANK[access(r, rule.page)] >= RANK[rule.need], key + ': ' + r + ' is in act ' + rule.act + ' but has ' + access(r, rule.page) + ' on ' + rule.page);
  }
  for (const [act, roles] of Object.entries(RBAC.acts)) {
    assert.ok(roles.length, act);
    for (const r of roles) assert.ok(RBAC.roles.includes(r), act + ': ' + r);
    // an act is only ever held on a page of the role's own workspace
    const pages = Object.values(RBAC.endpoints).filter((e) => e.act === act).map((e) => e.page);
    for (const r of roles) for (const p of (pages.length ? pages : [act.split(':')[0]])) assert.ok(RBAC.workspaces[r].includes(p), act + ': ' + r + ' acts on ' + p + ', outside its menu');
  }
});

test('fix §2.1: no role but the super admin has platform pages; the super admin has no clinical page; EMS has two', () => {
  for (const p of PLATFORM_ONLY) {
    for (const r of RBAC.roles) if (r !== 'super') assert.equal(access(r, p), '-', r + ' has the platform page ' + p);
    assert.notEqual(access('super', p), '-', 'super ' + p);
  }
  for (const p of CLINICAL) assert.equal(access('super', p), '-', 'super has the clinical page ' + p);
  assert.deepEqual(Object.keys(RBAC.pages).filter((p) => access('ems', p) !== '-').sort(), ['ems-new', 'ems-sent']);
  for (const p of ['ems-new', 'ems-sent']) for (const r of RBAC.roles) if (r !== 'ems') assert.equal(access(r, p), '-', r + ' ' + p);
  // the matrix is the workspaces, plus «الافتراضات ومصادرها» as V for icu, nursing and beds
  for (const r of RBAC.roles) {
    const have = Object.keys(RBAC.pages).filter((p) => access(r, p) !== '-').sort();
    const want = RBAC.workspaces[r].concat(['icu', 'nursing', 'beds'].includes(r) ? ['assumptions'] : []).sort();
    assert.deepEqual(have, [...new Set(want)], r);
  }
  // every role's /state list exists, and the super admin's has no shift forecast detail
  for (const r of RBAC.roles) assert.ok(Array.isArray(RBAC.state[r]), r);
  for (const k of ['forecast', 'contrib', 'decisions', 'requests', 'alerts', 'network']) assert.ok(!RBAC.state.super.includes(k), 'super state ' + k);
});

test('fix §2.1: the role cards and the signed-in menu equal the workspaces (GET /session)', async () => {
  const srv = await startServer();
  try {
    const p = srv.httpPort;
    const out = (await rawHttp(p, 'GET', '/session', undefined, { cookie: null })).json;
    assert.deepEqual(out.menu, []);
    assert.equal(out.account, null);
    assert.deepEqual(out.hospital, { id: 'A', name_ar: 'مستشفى أ', name_en: 'Hospital A' });
    assert.deepEqual(out.roles.map((r) => r.id), RBAC.roles);
    for (const card of out.roles) {
      assert.deepEqual(card.menu, RBAC.workspaces[card.id], card.id + ' card');
      assert.equal(card.home, card.menu[0], card.id + ' card home');
    }
    for (const role of RBAC.roles) {
      const jar = { cookie: null };
      const s = (await rawHttp(p, 'POST', '/session/signin', { role }, jar)).json;
      assert.deepEqual(s.menu, RBAC.workspaces[role], role + ' menu');
      assert.equal(s.home, s.menu[0]);
      for (const pg of s.menu) assert.ok(s.pages[pg] === 'A' || s.pages[pg] === 'V', role + ' ' + pg);
      assert.deepEqual(Object.keys(s.pages).sort(), Object.keys(RBAC.pages).filter((pg) => access(role, pg) !== '-').sort(), role + ' pages');
      assert.deepEqual(s.acts.slice().sort(), Object.keys(RBAC.acts).filter((a) => RBAC.acts[a].includes(role)).sort(), role + ' acts');
      assert.equal(s.account.role, role);
      assert.deepEqual(s.account.hospital, ['ems', 'super'].includes(role) ? null : out.hospital, role + ' account hospital');
      assert.deepEqual(s.hospital, out.hospital);
      assert.equal(s.matrix !== null, role === 'admin', role + ' matrix');
    }
  } finally { await srv.close(); }
});
