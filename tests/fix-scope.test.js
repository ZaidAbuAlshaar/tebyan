'use strict';
/* Fix plan §2.2 (work contract §3.3): GET /state per role.
   - Every signed-in payload is the FRAME plus the role's own list in config/rbac.json → state, and nothing else.
   - Civil Defence receives its calls, their acknowledgements and the scenario time: none of the hospital's keys, and
     its signals carry no arrivals. Its writes outside its own pages still answer 403.
   - A session with no role receives the FRAME only (in production and on the stage; these servers start without
     testFullState). The test flag widens only a session with no role, never a signed-in one.
   - The platform views: health (§1.7), users (§2.1, this session's copy), hospitals and audit (admin: this hospital). */
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, http, rawHttp } = require('./helpers.js');
const RBAC = require('../config/rbac.json');

const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const FRAME = RBAC.state.frame;
const EMS_NEVER = ['forecast', 'network', 'params', 'requests', 'alerts', 'log_recent', 'unit', 'feed', 'census', 'contrib', 'decisions'];
const SUPER_NEVER = ['forecast', 'contrib', 'decisions', 'requests', 'alerts', 'network'];
const RANK = { '-': 0, V: 1, A: 2 };
const allowed = (role, rule) => RANK[RBAC.pages[rule.page][role]] >= RANK[rule.need] && (!rule.act || RBAC.acts[rule.act].includes(role));

async function signedIn(port, role) {
  const jar = { cookie: null };
  assert.equal((await rawHttp(port, 'POST', '/session/signin', { role }, jar)).status, 200, role);
  return jar;
}
async function stateAs(port, role) {
  const jar = await signedIn(port, role);
  const r = await rawHttp(port, 'GET', '/state', undefined, jar);
  assert.equal(r.status, 200, role);
  return r.json;
}
// A session with a call (arrivals recorded), a nurse request and the scripted OR list behind it.
async function busy(port) {
  assert.equal((await http(port, 'POST', '/reset', {})).status, 200);
  const r = await http(port, 'POST', '/prealert', CALL);
  assert.equal(r.status, 200);
  assert.equal((await http(port, 'POST', '/reconcile', { signal_id: r.json.signal_id, arrived: 5 })).status, 200);
  const st = (await http(port, 'GET', '/state', undefined, { as: 'icu' })).json;
  const tonight = st.forecast.shifts.find((s) => s.is_tonight) || st.forecast.shifts[1];
  assert.ok([200, 201].includes((await http(port, 'POST', '/requests', { shift_key: tonight.shift_key, extra: 1 })).status));
  assert.equal((await http(port, 'POST', '/orlist', {})).status, 200);
  return r.json.signal_id;
}

test('fix §2.2: each role receives the frame and its own list, nothing else; a session with no role gets the frame only', async (t) => {
  const srv = await startServer({ testFullState: false });
  try {
    const p = srv.httpPort;
    await busy(p);
    const lines = [];
    for (const role of RBAC.roles) {
      const s = await stateAs(p, role);
      const ok = new Set(FRAME.concat(RBAC.state[role]));
      const extra = Object.keys(s).filter((k) => !ok.has(k));
      assert.deepEqual(extra, [], role + ' receives keys outside its list');
      assert.equal(s.role, role);
      for (const k of ['version', 'mode', 'role', 'clock', 'clock_label_ar', 'clock_label_en']) assert.ok(k in s, role + ' frame ' + k);
      assert.equal(s.mode, 'SIMULATION');
      lines.push(role + ': ' + Object.keys(s).filter((k) => !FRAME.includes(k)).join(', '));
    }
    t.diagnostic('per-role /state keys besides the frame:');
    for (const l of lines) t.diagnostic('  ' + l);
    // no role: the frame only, with role null
    const none = (await rawHttp(p, 'GET', '/state', undefined, { cookie: null })).json;
    assert.deepEqual(Object.keys(none).filter((k) => !FRAME.includes(k)), []);
    assert.equal(none.role, null);
    assert.ok(!('forecast' in none) && !('signals' in none));
  } finally { await srv.close(); }
});

test('fix §2.2: Civil Defence receives no hospital data; its signals carry no arrivals; its writes elsewhere answer 403', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const p = srv.httpPort;
    const sid = await busy(p);
    const s = await stateAs(p, 'ems');
    for (const k of EMS_NEVER) assert.ok(!(k in s), 'ems receives ' + k);
    assert.deepEqual(Object.keys(s).filter((k) => !FRAME.includes(k)).sort(), RBAC.state.ems.filter((k) => k in s).sort());
    for (const k of ['receiver', 'calls', 'signals', 'choices']) assert.ok(k in s, 'ems receives ' + k);
    assert.deepEqual(s.receiver, { accepting: true });
    assert.equal(s.signals.length, 1);
    const sig = s.signals[0];
    assert.equal(sig.id, sid);
    assert.ok(!('arrived' in sig), 'ems sees the arrivals');
    assert.deepEqual(Object.keys(sig).filter((k) => !RBAC.state.ems_signal_fields.includes(k)), []);
    assert.deepEqual([sig.total, sig.cause, sig.eta_min], [6, 'FIRE', 30]);
    assert.equal(typeof sig.acks_aa, 'number');
    // nothing of the hospital's forecast or staffing anywhere in the payload, at any depth
    const text = JSON.stringify(s);
    for (const w of ['"p_short"', '"roster"', '"staffed_beds"', '"nurses_needed"', '"arrived"', '"census"', '"forecast"', '"requests"', '"alerts"']) assert.ok(!text.includes(w), 'ems payload has ' + w);
    // the feed cut: Civil Defence learns only that the hospital does not take calls now
    await http(p, 'POST', '/feed/disconnect', {});
    assert.deepEqual((await stateAs(p, 'ems')).receiver, { accepting: false });
    await http(p, 'POST', '/feed/reconnect', {});
    // writes outside its own pages: 403, with the reason
    const jar = await signedIn(p, 'ems');
    let n = 0;
    for (const [key, rule] of Object.entries(RBAC.endpoints)) {
      if (allowed('ems', rule)) continue;
      const [method, path] = key.split(' ');
      const r = await rawHttp(p, method, path, method === 'GET' ? undefined : { probe: 1 }, jar);
      assert.equal(r.status, 403, 'ems ' + key);
      assert.ok(r.json.reason_ar && r.json.reason_en, key);
      n++;
    }
    assert.ok(n >= 20, 'refused endpoints checked: ' + n);
    assert.equal((await rawHttp(p, 'POST', '/requests', { shift_key: '26/11 23:00', extra: 1 }, jar)).status, 403);
    assert.equal((await rawHttp(p, 'GET', '/log', undefined, jar)).status, 403);
  } finally { await srv.close(); }
});

test('fix §2.2: the super admin receives no clinical data; the test flag never widens a signed-in role', async () => {
  const srv = await startServer();   // testFullState on, as for the older tests
  try {
    const p = srv.httpPort;
    await busy(p);
    const full = (await http(p, 'GET', '/state')).json;   // no role: everything (tests only)
    for (const k of ['forecast', 'network', 'requests', 'alerts', 'log_recent', 'params', 'health', 'users', 'audit', 'hospitals']) assert.ok(k in full, 'full state has ' + k);
    assert.equal(full.role, null);
    const sup = await stateAs(p, 'super');
    for (const k of SUPER_NEVER) assert.ok(!(k in sup), 'super receives ' + k);
    // its technical log and audit keep the events and the measured times, without the shift forecast numbers
    const runs = sup.log_recent.filter((e) => e.event === 'forecast');
    assert.ok(runs.length && runs.every((e) => !('tonight' in e) && typeof e.ms === 'number'), 'log_recent forecast lines');
    assert.ok(full.log_recent.some((e) => e.event === 'forecast' && e.tonight), 'the full state keeps them');
    const supText = JSON.stringify(sup.log_recent) + JSON.stringify(sup.audit);
    for (const w of ['"p_short"', '"p80"', '"nurses_needed"', '"tonight"']) assert.ok(!supText.includes(w), 'super log/audit has ' + w);
    assert.ok(sup.audit.some((e) => e.event === 'forecast' && e.action_en === 'Forecast recomputed'));
    for (const role of RBAC.roles) {
      const s = await stateAs(p, role);
      const ok = new Set(FRAME.concat(RBAC.state[role]));
      assert.deepEqual(Object.keys(s).filter((k) => !ok.has(k)), [], role + ' under testFullState');
    }
    // helpers.http reads a role's payload with { as }
    const ems = (await http(p, 'GET', '/state', undefined, { as: 'ems' })).json;
    assert.equal(ems.role, 'ems');
    assert.ok(!('forecast' in ems));
  } finally { await srv.close(); }
});

test('fix §1.7: health for the super admin: three states, a measured engine time, versions, the last check', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const p = srv.httpPort;
    const h = (await stateAs(p, 'super')).health;
    assert.deepEqual(Object.keys(h).sort(), ['app_version', 'data', 'engine', 'last_check', 'model_version', 'service']);
    assert.equal(h.service.ok, true);
    assert.equal(h.data.fresh, true);
    assert.ok('data_at' in h.data);
    assert.equal(h.engine.ok, true);
    assert.equal(typeof h.engine.ms, 'number');
    assert.ok(h.engine.ms >= 0);
    assert.equal(h.engine.futures, 2000);
    assert.equal(h.app_version, require('../package.json').version);
    assert.match(h.model_version, /^appendix-a\.[0-9a-f]{8}$/);
    assert.ok(h.last_check === null || (typeof h.last_check.build_id === 'string' && Number.isInteger(h.last_check.pass)), 'last_check: ' + JSON.stringify(h.last_check));
    await http(p, 'POST', '/feed/disconnect', {});
    const cut = (await stateAs(p, 'super')).health;
    assert.deepEqual([cut.service.ok, cut.data.fresh, cut.engine.ok], [true, false, false], 'three separate states');
    assert.equal(typeof cut.engine.ms, 'number', 'the last measured time stays a number while the forecast is withheld');
    await http(p, 'POST', '/feed/reconnect', {});
    assert.equal((await stateAs(p, 'super')).health.engine.ok, true);
    // the hospitals: config/network.json, units, data freshness, integration status
    const hs = (await stateAs(p, 'super')).hospitals;
    assert.equal(hs.length, require('../config/network.json').hospitals.length);
    const self = hs.find((x) => x.self);
    assert.equal(self.id, 'A');
    assert.deepEqual([self.integration.status, self.data.kind, self.data.fresh], ['connected', 'live', true]);
    assert.equal(self.units[0].capacity, 20);
    for (const o of hs.filter((x) => !x.self)) assert.deepEqual([o.integration.status, o.data.kind], ['demo', 'assumption']);
    for (const x of hs) assert.ok(x.units.length >= 1 && Number.isInteger(x.units[0].census_now), x.id);
  } finally { await srv.close(); }
});

test('fix §2.1: users & roles change this session\'s copy only; the audit is readable, by role and hospital', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const p = srv.httpPort;
    await busy(p);
    const a = await signedIn(p, 'admin');
    const b = await signedIn(p, 'admin');
    let users = (await rawHttp(p, 'GET', '/state', undefined, a)).json.users;
    assert.ok(users.length >= 5);
    for (const u of users) {
      assert.deepEqual(Object.keys(u).sort(), ['changed', 'hospital', 'id', 'role', 'status']);
      assert.match(u.id, /^U-\d{3}$/);
      assert.equal(u.hospital, 'A');
    }
    const icu = users.find((u) => u.role === 'icu' && u.status === 'active');
    let r = await rawHttp(p, 'POST', '/users/role', { user_id: icu.id, role: 'nursing' }, a);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.deepEqual([r.json.user.role, r.json.user.changed], ['nursing', true]);
    r = await rawHttp(p, 'POST', '/users/active', { user_id: icu.id, active: false }, a);
    assert.equal(r.json.user.status, 'inactive');
    users = (await rawHttp(p, 'GET', '/state', undefined, a)).json.users;
    assert.deepEqual([users.find((u) => u.id === icu.id).role, users.find((u) => u.id === icu.id).status], ['nursing', 'inactive']);
    // another session keeps its own copy
    const other = (await rawHttp(p, 'GET', '/state', undefined, b)).json.users.find((u) => u.id === icu.id);
    assert.deepEqual([other.role, other.status], ['icu', 'active']);
    // refusals: unknown account, a role an admin cannot give, the last active admin, a bad body, another role
    assert.equal((await rawHttp(p, 'POST', '/users/role', { user_id: 'U-999', role: 'icu' }, a)).status, 404);
    assert.equal((await rawHttp(p, 'POST', '/users/role', { user_id: icu.id, role: 'super' }, a)).status, 400);
    const admin = users.find((u) => u.role === 'admin');
    r = await rawHttp(p, 'POST', '/users/active', { user_id: admin.id, active: false }, a);
    assert.equal(r.status, 409);
    assert.ok(r.json.reason_ar && r.json.reason_en);
    assert.equal((await rawHttp(p, 'POST', '/users/active', { user_id: icu.id, active: 'no' }, a)).status, 400);
    assert.equal((await rawHttp(p, 'POST', '/users/role', { user_id: icu.id, role: 'icu', note: 'x' }, a)).status, 400);
    for (const role of ['ems', 'icu', 'nursing', 'beds', 'super']) {
      assert.equal((await rawHttp(p, 'POST', '/users/role', { user_id: icu.id, role: 'icu' }, await signedIn(p, role))).status, 403, role);
    }
    // the audit: readable lines with role and hospital; the admin sees this hospital's lines only
    const adminAudit = (await rawHttp(p, 'GET', '/state', undefined, a)).json.audit;
    const superAudit = (await stateAs(p, 'super')).audit;
    for (const e of adminAudit.concat(superAudit)) {
      for (const k of ['at', 'role', 'hospital', 'action_ar', 'action_en', 'detail']) assert.ok(k in e, k);
      assert.ok(e.action_ar && e.action_en, e.event);
      assert.ok(!/undefined|NaN|\[object/.test(e.action_ar + e.action_en), e.action_en);
    }
    assert.ok(adminAudit.every((e) => e.hospital === 'A'));
    assert.ok(superAudit.some((e) => e.hospital === null && e.event === 'server_start'), 'super sees platform lines');
    const byEvent = (list, ev) => list.find((e) => e.event === ev);
    assert.equal(byEvent(adminAudit, 'prealert').role, 'ems');
    assert.match(byEvent(adminAudit, 'prealert').action_en, /6 casualties/);
    assert.equal(byEvent(adminAudit, 'reconcile').role, 'icu');
    assert.equal(byEvent(adminAudit, 'request').role, 'icu');
    assert.equal(byEvent(adminAudit, 'orlist').role, 'super');
    assert.equal(byEvent(adminAudit, 'user_role').role, 'admin');
    assert.equal(byEvent(adminAudit, 'user_active').role, 'admin');
    // newest first
    assert.ok(adminAudit[0].seq > adminAudit[adminAudit.length - 1].seq);
  } finally { await srv.close(); }
});
