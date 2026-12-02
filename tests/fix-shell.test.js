'use strict';
/* Fix plan of Wed 2/12, stream B1 (shell & look): the shell model the frame is drawn from, and the frame's static
   contract. §1.1 every role switch refetches this role's /state (skeleton or «أعد المحاولة», never blank); §1.2 one
   language per render, document.title included; §1.6 the three times; §2.3 the role's own menu (no sections, no
   «للاطّلاع» stamps), the account menu, the demo bar «تجربة الأدوار · محاكاة»; contract §7.4 the sidebar's count
   badges and pills. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp } = require('./helpers.js');
const A = require('../console/adapter.js');
const I = require('../console/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, 'console', f), 'utf8');
const AR = JSON.parse(read('i18n/ar.json'));
const EN = JSON.parse(read('i18n/en.json'));
const CALL = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'state-after-call.json'), 'utf8'));
const REQ = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'state-after-request.json'), 'utf8'));
const ROLES = ['ems', 'icu', 'nursing', 'beds', 'admin', 'super'];
const ICU = { signed_in: true, role: 'icu', lang: 'ar', menu: ['tonight', 'hours72', 'incoming', 'myrequests', 'briefing'],
  hospital: { id: 'A', name_ar: 'مستشفى أ', name_en: 'Hospital A' }, roles: ROLES.map((id) => ({ id })) };
const t = (d, k, v) => I.t(d, k, v);
const LRI = '⁦', PDI = '⁩';
// «2026-12-02T12:23:15+03:00» → «2/12 12:23», as the server wrote it (no clock arithmetic)
const real = (iso) => LRI + Number(iso.slice(8, 10)) + '/' + Number(iso.slice(5, 7)) + ' ' + iso.slice(11, 16) + PDI;
// the frame's own words (not the server's numbers or names)
function frameWords(s) {
  const out = [s.title, s.titleGate, s.titleRoles, s.app, s.feedPill, s.footPill, s.org.big, s.org.small, s.org.pill, s.shift,
    s.nav.label, s.nav.open, s.nav.close, s.nav.skip, s.nav.loading, s.role && s.role.name];
  s.menu.forEach((x) => out.push(x.label, x.countLabel));
  s.times.forEach((x) => out.push(x.k, x.hint));
  Object.values(s.account).forEach((v) => out.push(v));
  Object.values(s.demo).forEach((v) => { if (typeof v === 'string') out.push(v); });
  s.demo.choices.forEach((x) => out.push(x.label));
  return out.filter((x) => typeof x === 'string' && x).map((x) => x.split(LRI).map((p) => p.split(PDI).pop()).join(''));
}

test('fix §2.3: the menu is the session\'s own workspace, in its order, worded; no sections, no «للاطّلاع» stamp', () => {
  for (const [d, lang] of [[AR, 'ar'], [EN, 'en']]) {
    const s = A.shell(CALL, Object.assign({}, ICU, { lang }), { page: 'incoming' }, d);
    assert.deepEqual(s.menu.map((x) => x.id), ICU.menu);
    assert.deepEqual(s.menu.map((x) => x.label), ICU.menu.map((id) => d['page.' + id + '.name']));
    assert.deepEqual(s.menu.filter((x) => x.current).map((x) => x.id), ['incoming']);
    assert.equal(s.current, d['page.incoming.name']);
    for (const x of s.menu) assert.ok(!/للاطّلاع|للاطلاع|view only/i.test(x.label), x.label);
  }
  // before the server sent a menu: the sections' pages, flat, each once
  const old = { signed_in: true, role: 'icu', lang: 'ar', sections: [{ id: 'a', pages: ['tonight', 'hours72'] }, { id: 'b', pages: ['hours72', 'incoming'] }] };
  assert.deepEqual(A.shell(CALL, old, { page: 'tonight' }, AR).menu.map((x) => x.id), ['tonight', 'hours72', 'incoming']);
});

test('fix §1.6: three times, the scenario clock apart from the two real ones (date and time, isolated LTR)', () => {
  const s = A.shell(CALL, ICU, { page: 'tonight' }, AR);
  assert.deepEqual(s.times.map((x) => x.id), ['scenario', 'engine', 'data']);
  assert.deepEqual(s.times.map((x) => x.k), [AR['sh.t.scenario'], AR['sh.t.engine'], AR['sh.t.data']]);
  assert.equal(s.times[0].v, CALL.clock_label_ar);
  assert.equal(s.times[1].v, real(CALL.times.engine_run_at));
  assert.equal(s.times[2].v, real(CALL.times.data_at));
  assert.deepEqual(s.times.map((x) => x.hint), [AR['sh.t.sim'], AR['sh.t.real'], AR['sh.t.real']]);
  const none = A.shell(Object.assign({}, CALL, { times: Object.assign({}, CALL.times, { data_at: null }) }), ICU, { page: 'tonight' }, EN);
  assert.equal(none.times[0].v, CALL.clock_label_en);
  assert.equal(none.times[2].v, EN['sh.t.noData']);
  // the shift of the unit, as the server words it
  assert.equal(s.shift, t(AR, 'sh.shift', { label: CALL.unit.now.label_ar }));
  assert.deepEqual([s.org.big, s.org.small, s.org.pill], [CALL.hospital.name_ar, CALL.unit.name_ar, CALL.hospital.name_ar]);
});

test('fix §1.2: the frame speaks one language; the title names the page and the app', () => {
  for (const page of ICU.menu) {
    const ar = A.shell(REQ, ICU, { page }, AR);
    const en = A.shell(REQ, Object.assign({}, ICU, { lang: 'en' }), { page }, EN);
    assert.equal(ar.title, t(AR, 'sh.title', { page: AR['page.' + page + '.name'] }));
    assert.equal(en.title, t(EN, 'sh.title', { page: EN['page.' + page + '.name'] }));
    assert.deepEqual([ar.lang, ar.dir, en.lang, en.dir], ['ar', 'rtl', 'en', 'ltr']);
    for (const w of frameWords(ar)) assert.ok(!/[A-Za-z]{2,}/.test(w.replace(/HL7|ICU|P\d0/g, '')), 'English in the Arabic frame: ' + w);
    for (const w of frameWords(en)) assert.ok(!/[؀-ۿ]/.test(w), 'Arabic in the English frame: ' + w);
    for (const w of frameWords(ar).concat(frameWords(en))) assert.ok(!/^[a-z]+(\.[\w-]+)+$/.test(w) && !/\{\w+\}/.test(w), 'a key or a hole: ' + w);
  }
  assert.equal(A.shell(null, ICU, {}, AR).titleGate, AR['sh.title.gate']);
});

test('contract §7.4: count badges count the role\'s own open items; the footer pill; «26 ms» stays one LTR run', () => {
  const nursing = Object.assign({}, ICU, { role: 'nursing', menu: ['risk', 'requests', 'whatif', 'hours72', 'ledger'] });
  const s = A.shell(REQ, nursing, { page: 'risk' }, AR);
  const open = REQ.requests.filter((q) => ['pending', 'approved', 'assigned'].includes(q.status)).length;
  assert.ok(open > 0);
  assert.equal(s.menu.find((x) => x.id === 'requests').count, String(open));
  assert.equal(s.menu.find((x) => x.id === 'requests').countLabel, t(AR, 'sh.badge', { n: open }));
  assert.deepEqual(s.menu.filter((x) => x.id !== 'requests').map((x) => x.count), [null, null, null, null]);
  // the three calls of the session wait for their arrivals on the ICU's «الإشارات الواردة»
  const calls = CALL.signals.filter((x) => x.status === 'active' && x.arrived === null).length;
  assert.equal(A.shell(CALL, ICU, { page: 'tonight' }, AR).menu.find((x) => x.id === 'incoming').count, calls ? String(calls) : null);
  assert.equal(s.footPill, AR['sh.foot.pill']);
  assert.equal(s.feedPill, AR['sh.feed.ok']);
  const cut = A.shell(Object.assign({}, REQ, { feed: Object.assign({}, REQ.feed, { connected: false }) }), nursing, { page: 'risk' }, AR);
  assert.equal(cut.feedPill, AR['sh.feed.cut']);
  if (REQ.forecast.ms > 0) assert.ok(s.compute.includes(LRI + REQ.forecast.ms + ' ms' + PDI), s.compute);
});

test('fix §1.1 and §2.3: every role\'s own scoped state (EMS: the frame only) draws its frame; the demo bar keeps the film\'s words', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const p = srv.httpPort;
    for (const role of ROLES) {
      const jar = { cookie: null };
      assert.equal((await rawHttp(p, 'POST', '/session/signin', { role }, jar)).status, 200);
      const ses = (await rawHttp(p, 'GET', '/session', undefined, jar)).json;
      const state = (await rawHttp(p, 'GET', '/state', undefined, jar)).json;
      assert.equal(state.role, role, 'the state is this role\'s');
      assert.ok(Array.isArray(ses.menu) && ses.menu.length >= 2, role + ' has a menu');
      for (const [d, lang] of [[AR, 'ar'], [EN, 'en']]) {
        const s = A.shell(state, Object.assign({}, ses, { lang }), { page: ses.menu[0] }, d);
        assert.deepEqual(s.menu.map((x) => x.id), ses.menu, role);
        assert.equal(s.times.length, 3, role + ': the three times');
        assert.equal(s.title, t(d, 'sh.title', { page: d['page.' + ses.menu[0] + '.name'] }));
        assert.equal(s.role.name, d['role.' + role + '.name']);
        assert.deepEqual(s.demo.choices.map((x) => x.id), ses.roles.map((x) => x.id));
        assert.deepEqual(s.demo.choices.filter((x) => x.current).map((x) => x.id), [role]);
        assert.deepEqual([s.demo.title, s.demo.reset, s.demo.feedCut, s.demo.feedRestore, s.demo.story],
          [d['sh.demo'], d['drawer.reset'], d['drawer.feedCut'], d['drawer.feedRestore'], d['drawer.story']]);
        if (role === 'ems') assert.deepEqual([s.org.big, s.org.pill], [d['sh.org.ems'], t(d, 'sh.org.to', { h: d === AR ? state.hospital.name_ar : state.hospital.name_en })]);
        if (role === 'super') assert.deepEqual([s.org.big, s.org.pill], [d['sh.org.platform'], d['sh.org.all']]);
      }
      // a state that is not on hand yet (the moment after a switch) still draws the frame, with no times
      const s0 = A.shell(null, ses, { page: ses.menu[0] }, AR);
      assert.deepEqual([s0.times.length, s0.shift], [0, null]);
    }
  } finally { await srv.close(); }
  assert.equal(AR['sh.demo'], 'تجربة الأدوار · محاكاة');
});

test('fix §2.3: the shell words exist in both languages; each role says what it really does', () => {
  const sh = (d) => Object.keys(d).filter((k) => k.startsWith('sh.')).sort();
  assert.deepEqual(sh(AR), sh(EN));
  assert.ok(sh(AR).length >= 30);
  for (const k of sh(AR).concat(['state.retry', 'state.loading', 'state.failed'])) assert.ok(AR[k] && EN[k], k);
  for (const r of ROLES) for (const d of [AR, EN]) assert.ok(d['role.' + r + '.why'] && d['role.' + r + '.why'].length > 60, r);
});

test('fix §1.1, §2.3, §5: the controller refetches after every switch; the frame carries the film hooks; scripts in order', () => {
  const app = read('app.js'), view = read('view.js'), html = read('index.html');
  // sign-in, the demo bar's switch and story mode all go through switched(), which fetches this role's state
  assert.match(app, /function switched\(r, page\) \{[^}]*fetchState\(\)/);
  assert.match(app, /signin: function \(role\) \{[\s\S]*?return switched\(r\);/);
  assert.match(app, /switchRole: function \(role\) \{ return H\.signin\(role\); \}/);
  assert.match(app, /become: function \(role, page\) \{[\s\S]*?switched\(r, page\)/);
  // the guard: a skeleton while the state is not this role's, «أعد المحاولة» when loading failed
  assert.match(app, /function ready\(\) \{ return !!\(state && ses && roleOfState\(\) === ses\.role\); \}/);
  assert.match(app, /kind: 'error'/);
  assert.match(view, /'btn-go retry', H\.t\('state\.retry'\), function \(\) \{ H\.retry\(\); \}/);
  // document.title on every render: sign-in, roles and every page
  assert.equal((app.match(/document\.title = shell\.title(Gate|Roles)?;/g) || []).length, 3);
  for (const k of ['t', 'select', 'drawer', 'calls', 'become', 'nav', 'post', 'fetchState', 'state', 'session', 'ui', 'render', 'retry', 'hold', 'switchRole', 'signout'])
    assert.match(app, new RegExp('\\n    ' + k + ': |[ {,]' + k + ': '), 'TebyanApp.' + k);
  for (const f of ['menu', 'topbar', 'times', 'demo-bar', 'account', 'main']) assert.ok(view.includes("'data-film', '" + f + "'"), f);
  for (const f of ['demo-role', 'demo-reset', 'demo-feed', 'demo-story']) assert.ok(view.includes("act('" + f + "'"), f);
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  assert.equal(scripts[scripts.indexOf('pages-network.js') + 1], 'pages-beds.js');
  assert.equal(scripts[scripts.length - 1], 'app.js');
  // the orange of the double line is drawn on the sign-in page only
  assert.equal((view.match(/gb-orange/g) || []).length, 1);
});
