'use strict';
/* Fix plan §1.2, §1.7, §2.1, §7, §8 (stream B3, Wed 2/12): the admin, platform and report pages.
   - The pages are registered once, in their own files; «المستخدمون والأدوار» moved from pages-signals.js to
     pages-admin.js.
   - Every ap.* key the pages use exists in both dictionaries; the plural keys have all six forms.
   - The words the fix plan asks for are the words on screen: the three health states, «نوع الرسالة» and «تصنيف الحدث»,
     P80 in plain words; no page purpose names an internal path or a fixed «npm test passed» sentence.
   - The engine time reads «<1 ms» under one millisecond; the film hooks are in place; colours come from tokens.
   - The server gives each role the keys its pages read, and the actions the pages take answer: the units preview,
     a role change and a deactivation (this session only), the simulated OR list and census update. Every parameter
     and every HL7 event kind has a readable name in both languages. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp } = require('./helpers.js');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const AR = JSON.parse(read('console/i18n/ar.json'));
const EN = JSON.parse(read('console/i18n/en.json'));
const FILES = { 'console/pages-admin.js': ['units', 'planning', 'users'],
  'console/pages-platform.js': ['health', 'assumptions', 'audit', 'hakeem', 'hospitals'],
  'console/pages-reports.js': ['briefing', 'ledger'] };
const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const hasKey = (d, k) => Object.prototype.hasOwnProperty.call(d, k) || FORMS.every((f) => Object.prototype.hasOwnProperty.call(d, k + '|' + f));

test('B3: each page is registered once, in its own file; users left pages-signals.js', () => {
  const where = {};
  for (const f of fs.readdirSync(path.join(ROOT, 'console')).filter((x) => x.endsWith('.js'))) {
    for (const m of read('console/' + f).matchAll(/\bpage\(\s*'([a-z0-9-]+)'/g)) (where[m[1]] = where[m[1]] || []).push('console/' + f);
  }
  for (const [file, ids] of Object.entries(FILES)) {
    for (const id of ids) assert.deepEqual(where[id], [file], id + ' is registered only in ' + file);
  }
  assert.ok(!/\bpage\(\s*'users'/.test(read('console/pages-signals.js')), 'pages-signals.js no longer has the users page');
});

test('B3: every ap.* key in the pages exists in Arabic and English; plural keys have six forms in both', () => {
  const used = new Set();
  for (const f of Object.keys(FILES)) {
    for (const m of read(f).matchAll(/\bT\(\s*'(ap\.[A-Za-z0-9_.]+)'(?!\s*\+)/g)) used.add(m[1]);
  }
  assert.ok(used.size > 150, 'the pages word themselves through the dictionary (' + used.size + ' keys)');
  const missing = [...used].filter((k) => !hasKey(AR, k) || !hasKey(EN, k));
  assert.deepEqual(missing, [], 'keys missing from console/i18n');
  for (const k of ['ap.un.changes', 'ap.pl.changes', 'ap.h.failN']) {
    for (const f of FORMS) assert.ok(AR[k + '|' + f] && EN[k + '|' + f], k + '|' + f);
  }
  // the keys built from a value: source types, audit filters, request and alert states, recompute reasons
  for (const ty of ['sci', 'team', 'hosp']) assert.ok(AR['ap.as.type.' + ty] && EN['ap.as.type.' + ty], ty);
  for (const lv of ['75', '80', '90']) assert.ok(AR['ap.pl.p' + lv] && EN['ap.pl.p' + lv], 'P' + lv + ' in plain words');
  for (const s of ['pending', 'approved', 'assigned', 'confirmed']) assert.ok(AR['ap.br.st.' + s] && EN['ap.br.st.' + s], s);
  for (const s of ['new', 'ongoing', 'rising', 'falling', 'closed']) assert.ok(AR['ap.br.al.' + s] && EN['ap.br.al.' + s], s);
  for (const r of ['start', 'prealert', 'orlist', 'census', 'settings', 'reconnect', 'reset']) assert.ok(AR['ap.why.' + r] && EN['ap.why.' + r], r);
});

test('B3: the words the fix plan asks for; page purposes name no internal path', () => {
  assert.equal(AR['ap.h.svc.ok'], 'الخدمة تعمل');
  assert.equal(AR['ap.h.data.ok'], 'البيانات حديثة');
  assert.equal(AR['ap.h.eng.ok'], 'المحرك صالح لإنتاج توقع');
  assert.equal(AR['ap.hk.msgType'], 'نوع الرسالة');
  assert.equal(AR['ap.hk.event'], 'تصنيف الحدث');
  assert.match(AR['ap.pl.p80'], /خطة بتكفي في 8 من كل 10 ليالي محتملة/);
  assert.match(AR['ap.lg.accuracy'], /بيانات حقيقية/);
  // contract §7 item 8: «أقل من 1%», never «أقل 1%» (the «1%» is filled in isolated, like the adapter's «>99.5%»)
  assert.equal(AR['ap.pctUnder1'], 'أقل من {pct}');
  assert.match(read('console/pages-admin.js'), /T\('ap\.pctUnder1', \{ pct: C\(\)\.ltr\('1%'\) \}\)/);
  for (const [k, v] of Object.entries(AR)) if (k.startsWith('ap.')) assert.ok(!/أقل (1%|\{pct\})/.test(v), k);
  for (const id of Object.values(FILES).flat()) {
    for (const d of [AR, EN]) {
      const p = d['page.' + id + '.purpose'];
      assert.ok(p, id + ' has a purpose');
      assert.ok(!/(src|console|tests|tools|config)\/|\.js\b|\.json\b|npm test/i.test(p), id + ': ' + p);
    }
  }
  const all = Object.keys(FILES).map(read).join('\n');
  assert.ok(!/npm test passed/i.test(all) && !/100%/.test(all), 'no fixed test sentence, never «100%»');
});

test('B3: the engine time reads «<1 ms» under one millisecond, and whole milliseconds above', () => {
  const src = /function ms\(x\) \{[^\n]*\}/.exec(read('console/pages-admin.js'));
  assert.ok(src, 'ms() is in pages-admin.js');
  const ms = new Function(src[0] + '; return ms;')();
  assert.equal(ms(0.42), '<1 ms');
  assert.equal(ms(0), '<1 ms');
  assert.equal(ms(12.4), '12 ms');
  assert.equal(ms(null), null);
});

test('B3: film hooks, and colours only through tokens in admin.css', () => {
  assert.match(read('console/pages-platform.js'), /'data-film', 'health-states'/);
  assert.match(read('console/pages-admin.js'), /'data-film', 'users-table'/);
  assert.match(read('console/pages-platform.js'), /'hospital-' \+ /);
  const css = read('console/admin.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|linear-gradient|radial-gradient/i.test(css), 'admin.css: tokens only');
  assert.ok(!/border-(left|right|inline-start|inline-end)\s*:\s*[2-9]px/.test(css), 'no coloured side borders');
});

test('B3: each role gets the keys its pages read, and the pages\' actions answer', async () => {
  const srv = await startServer({ testFullState: false });
  const p = srv.httpPort;
  try {
    const as = async (role) => { const jar = { cookie: null }; await rawHttp(p, 'POST', '/session/signin', { role }, jar); return jar; };
    const state = async (jar) => (await rawHttp(p, 'GET', '/state', undefined, jar)).json;
    const need = { admin: ['settings', 'planning_preview', 'users', 'audit', 'unit', 'hospital', 'times'],
      super: ['health', 'hospitals', 'params', 'audit', 'log_recent', 'hl7_recent', 'or_script', 'or_lists', 'census_updates', 'feed', 'times'],
      icu: ['forecast', 'contrib', 'requests', 'alerts', 'times', 'hospital', 'unit', 'params'],
      nursing: ['ledger', 'times', 'params'] };
    const jars = {};
    for (const [role, keys] of Object.entries(need)) {
      jars[role] = await as(role);
      const st = await state(jars[role]);
      for (const k of keys) assert.ok(k in st, role + ' gets ' + k);
    }

    // admin: the units preview (dated shifts, before and after), planning levels, users for this session only
    const a = await state(jars.admin);
    const s = a.settings;
    const body = { capacity: s.capacity, ratio: s.ratio, rosterDay: s.rosterDay, rosterEve: s.rosterEve, rosterNight: s.rosterNight + 1 };
    const pv = await rawHttp(p, 'POST', '/settings/units/preview', body, jars.admin);
    assert.equal(pv.status, 200);
    assert.ok(Array.isArray(pv.json.preview.shifts) && pv.json.preview.shifts.length > 0, 'dated shifts');
    const sh = pv.json.preview.shifts[0];
    for (const k of ['date_dmy', 'start', 'roster_now', 'roster_new', 'p_short_now', 'p_short_new']) assert.ok(k in sh, 'preview row has ' + k);
    assert.equal(typeof pv.json.preview.changed, 'number');
    assert.equal((await state(jars.admin)).settings.rosterNight, s.rosterNight, 'a preview applies nothing');
    assert.deepEqual(a.planning_preview.map((x) => x.label), ['P75', 'P80', 'P90']);
    for (const x of a.planning_preview) assert.equal(typeof x.changed, 'number', x.label + ' says how many shifts change');
    const u = a.users.find((x) => x.role === 'icu' && x.status === 'active');
    assert.ok(u, 'an active ICU account');
    assert.equal((await rawHttp(p, 'POST', '/users/role', { user_id: u.id, role: 'beds' }, jars.admin)).status < 300, true);
    assert.equal((await rawHttp(p, 'POST', '/users/active', { user_id: u.id, active: false }, jars.admin)).status < 300, true);
    const u2 = (await state(jars.admin)).users.find((x) => x.id === u.id);
    assert.equal(u2.role, 'beds');
    assert.equal(u2.status, 'inactive');
    for (const e of (await state(jars.admin)).audit.slice(0, 5)) assert.ok(e.action_ar && e.action_en && e.at, 'audit lines read as sentences');

    // super: health, hospitals, the simulated sends, and readable names for every parameter and HL7 event kind
    const h = (await state(jars.super)).health;
    assert.equal(typeof h.service.ok, 'boolean');
    assert.ok('fresh' in h.data && 'ok' in h.engine && h.app_version && h.model_version, 'three states and versions');
    assert.equal((await rawHttp(p, 'POST', '/orlist', {}, jars.super)).status < 300, true);
    assert.equal((await rawHttp(p, 'POST', '/census', { admit: 1, discharge: 1 }, jars.super)).status < 300, true);
    const sp = await state(jars.super);
    assert.ok(sp.or_lists.length >= 1 && sp.census_updates.length >= 1, 'sent this session');
    const kinds = new Set(sp.hl7_recent.map((m) => m.kind).filter(Boolean));
    assert.ok(kinds.size >= 2, 'HL7 rows carry their event kind');
    for (const k of kinds) assert.ok(AR['ap.hk.kind.' + k] && EN['ap.hk.kind.' + k], 'event kind ' + k);
    for (const m of sp.hl7_recent) assert.ok(m.type && m.control_id, 'message type and control id');
    for (const prm of sp.params) assert.ok(AR['ap.prm.' + prm.key] && EN['ap.prm.' + prm.key], 'parameter name ' + prm.key);
    for (const x of sp.hospitals) assert.ok(Array.isArray(x.units) && x.data && x.integration && x.integration.status, 'hospital ' + x.id);
  } finally {
    await srv.close();
  }
});
