'use strict';
/* Fix plan §1.7: the last check on the System health page.
   - tools/build-record.js (called by tools/checkpoint.js after green tests) writes build.json and test-report.txt;
     the report carries no URL and no absolute path, so test 13 (no outside URL in console/) stays green.
   - The super admin's health reads that build.json (null when it is missing or malformed), and the report is served
     as plain text next to the console.
   Tested on a temporary folder: tools/checkpoint.js itself is never run here (it zips the project and deploys). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp, tmpDir } = require('./helpers.js');
const record = require('../tools/build-record.js');

const TAP = [
  'TAP version 13',
  '# Subtest: 13 offline: no outside URL in src/ or console/',
  'ok 1 - 13 offline: no outside URL in src/ or console/',
  '  ---',
  "  location: 'C:\\\\Users\\\\someone\\\\Desktop\\\\tebyan\\\\tests\\\\offline.test.js:20:1'",
  '  ...',
  '# Subtest: served at http://127.0.0.1:18102/state and https://example.org/x',
  'ok 2 - served at http://127.0.0.1:18102/state and https://example.org/x',
  'ok 3 - reads /home/someone/tebyan/tests/x.js and C:\\Users\\someone\\tebyan\\console and file:///C:/Users/x',
  '    ok 1 - a subtest line that is not top level',
  '# tests 3',
  '# suites 0',
  '# pass 3',
  '# fail 0',
  '# cancelled 0',
  '# skipped 0',
  '# todo 0',
  '# duration_ms 1234.5'
].join('\n');

test('fix §1.7: the build record and the test report, with no URL and no absolute path', () => {
  const dir = tmpDir();
  const rec = record.writeBuildRecord(dir, { tap: TAP, block: 'fix-s2', at: '2026-12-02T15:30:05+02:00' });
  assert.deepEqual(rec, { build_id: '20261202-1530-fix-s2', at: '2026-12-02T15:30:05+02:00', tests: 3, pass: 3, fail: 0 });
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'build.json'), 'utf8')), rec);
  const txt = fs.readFileSync(path.join(dir, 'test-report.txt'), 'utf8');
  // test 13's own pattern finds nothing
  assert.deepEqual([...txt.matchAll(/https?:\/\/([^\s'"`<>)]+)/gi)].map((m) => m[0]), []);
  assert.ok(!/[A-Za-z]:[\\/]/.test(txt), 'a Windows path is left');
  assert.ok(!/\/home\/|\/Users\/|file:/i.test(txt), 'a POSIX path or file URL is left');
  assert.match(txt, /^Tebyan · test report/);
  assert.match(txt, /build 20261202-1530-fix-s2/);
  assert.match(txt, /tests 3 · pass 3 · fail 0/);
  assert.equal(txt.split('\n').filter((l) => /^(not )?ok \d+ - /.test(l)).length, 3, 'top-level tests only');
  assert.match(txt, /^# pass 3$/m);
  assert.throws(() => record.writeBuildRecord(dir, { tap: 'no summary here', block: 'x' }), /no test summary/);
  assert.equal(record.buildId('2026-12-02T05:07:00+02:00', 'a b/c'), '20261202-0507-abc');
});

test('fix §1.7: health reads the last check; the report is served as plain text; a bad record is no record', async () => {
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html lang="ar" dir="rtl"></html>');
  const rec = record.writeBuildRecord(dir, { tap: TAP, block: 'fix-s2', at: '2026-12-02T15:30:05+02:00' });
  const srv = await startServer({ consoleDir: dir, testFullState: false });
  try {
    const p = srv.httpPort, jar = { cookie: null };
    await rawHttp(p, 'POST', '/session/signin', { role: 'super' }, jar);
    let h = (await rawHttp(p, 'GET', '/state', undefined, jar)).json.health;
    assert.deepEqual(h.last_check, Object.assign({}, rec, { report: 'test-report.txt' }));
    const r = await rawHttp(p, 'GET', '/test-report.txt', undefined, jar);
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /^text\/plain/);
    assert.match(r.text, /tests 3 · pass 3 · fail 0/);
    fs.writeFileSync(path.join(dir, 'build.json'), '{"build_id": 7}');
    h = (await rawHttp(p, 'GET', '/state', undefined, jar)).json.health;
    assert.equal(h.last_check, null);
    fs.unlinkSync(path.join(dir, 'build.json'));
    h = (await rawHttp(p, 'GET', '/state', undefined, jar)).json.health;
    assert.equal(h.last_check, null);
    // the other roles never receive health
    for (const role of ['ems', 'icu', 'nursing', 'beds', 'admin']) {
      const j = { cookie: null };
      await rawHttp(p, 'POST', '/session/signin', { role }, j);
      assert.ok(!('health' in (await rawHttp(p, 'GET', '/state', undefined, j)).json), role);
    }
  } finally { await srv.close(); }
});

test('fix §2.1: audit lines for every logged action: readable in both languages, the right role, platform lines apart', () => {
  const audit = require('../src/server/audit.js');
  const at = '2026-12-02T12:00:00+02:00';
  const recs = [
    { event: 'server_start', node: 'v22' },
    { event: 'prealert', signal_id: 'S001', counts: { red: 2, yellow: 3, green: 1 }, cause: 'FIRE', eta_min: 30, acks_aa: 6, acks_ar: 0 },
    { event: 'prealert_cancel', signal_id: 'S001' }, { event: 'prealert_update', signal_id: 'S002', replaces: 'S001' },
    { event: 'hl7', control_id: 'X1', type: 'ADT^A04', ack: 'AA' },
    { event: 'forecast', reason: 'prealert', tonight: { p80: 17, nurses_needed: 9, roster: 8, gap: 1, p_short: 31.1 }, census_now: 14, ms: 3 },
    { event: 'reconcile', signal_id: 'S001', arrived: 5, total: 6 }, { event: 'or_reconcile', list_id: 'L001', cancelled: 1, total: 4 },
    { event: 'or_correct', list_id: 'L001', from: 1, to: 2, total: 4, reason: 'late_cancel' },
    { event: 'request', request_id: 'R001', shift_key: '26/11 23:00', extra: 1, needed: 9, roster: 8 },
    { event: 'decision', request_id: 'R001', decision: 'approve' }, { event: 'request_assign', request_id: 'R001', nurse_id: 'N-014' },
    { event: 'request_confirm', request_id: 'R001' }, { event: 'request_start', request_id: 'R001' }, { event: 'request_cancel', request_id: 'R002' },
    { event: 'decision', card: 'network', option: 'move', decision: 'decline', p_short: 20 },
    { event: 'alert', alert_id: 'N001', shift_key: '27/11 15:00', level: 'critical', p_short: 61 }, { event: 'alert_close', alert_id: 'N001', p_short: 4 },
    { event: 'alert_ack', alert_id: 'N001', role: 'nursing' }, { event: 'whatif', add_call: 2 },
    { event: 'settings', what: 'units', capacity: 20, ratio: 2, roster: [8, 8, 8] }, { event: 'settings', what: 'planning', level: 0.9 },
    { event: 'transfer', transfer_id: 'T001', to: 'B', count: 1, decision: 'approve' }, { event: 'transfer_stage', transfer_id: 'T001', to: 'B', stage: 'departed' },
    { event: 'orlist', list_id: 'L001', ops: 4 }, { event: 'census', batch_id: 'C001', admitted: 2, discharged: 1 },
    { event: 'feed', connected: false }, { event: 'feed', connected: true }, { event: 'reset' },
    { event: 'user_role', user_id: 'U-101', from: 'icu', to: 'nursing' }, { event: 'user_active', user_id: 'U-101', active: false },
    { event: 'error', code: 'EINTERNAL' }, { event: 'something_new', role: 'beds' }, { event: 'server_stop' }
  ].map((r, i) => Object.assign({ seq: i + 1, at, actor: 'unauthenticated (SIMULATION)', mode: 'SIMULATION' }, r));
  const all = audit.entries(recs, null, 'A');
  assert.equal(all.length, recs.length);
  assert.equal(all[0].seq, recs.length, 'newest first');
  for (const e of all) {
    assert.ok(e.action_ar && e.action_en, e.event);
    assert.ok(!/undefined|NaN|null|\[object/.test(e.action_ar + ' ' + e.action_en), e.event + ': ' + e.action_en);
    assert.ok(!('seq' in e.detail) && !('actor' in e.detail) && e.detail.event === e.event, e.event + ' detail');
  }
  const roleOf = (ev) => all.find((e) => e.event === ev).role;
  assert.deepEqual(['prealert', 'prealert_cancel', 'prealert_update'].map(roleOf), ['ems', 'ems', 'ems']);
  assert.deepEqual(['reconcile', 'or_reconcile', 'or_correct', 'request', 'request_start', 'request_cancel'].map(roleOf), ['icu', 'icu', 'icu', 'icu', 'icu', 'icu']);
  assert.deepEqual(['request_assign', 'request_confirm', 'alert_ack', 'whatif'].map(roleOf), ['nursing', 'nursing', 'nursing', 'nursing']);
  assert.equal(all.find((e) => e.event === 'decision' && e.detail.request_id).role, 'nursing');
  assert.equal(all.find((e) => e.event === 'decision' && e.detail.card).role, 'beds');
  assert.deepEqual(['transfer', 'transfer_stage', 'settings', 'user_role', 'orlist', 'census', 'something_new'].map(roleOf), ['beds', 'beds', 'admin', 'admin', 'super', 'super', 'beds']);
  assert.deepEqual(['hl7', 'forecast', 'alert', 'feed', 'reset', 'server_start', 'error'].map(roleOf), [null, null, null, null, null, null, null]);
  assert.match(all.find((e) => e.event === 'prealert').action_ar, /6 مصابين/);
  assert.match(all.find((e) => e.event === 'transfer_stage').action_en, /Hospital B: departed/);
  assert.match(all.find((e) => e.event === 'or_correct').action_en, /late cancellation/);
  // platform lines belong to no hospital; the admin's view keeps this hospital's lines only
  assert.deepEqual(all.filter((e) => e.hospital === null).map((e) => e.event).sort(), ['error', 'server_start', 'server_stop']);
  const admin = audit.entries(recs, 'A', 'A');
  assert.equal(admin.length, recs.length - 3);
  assert.ok(admin.every((e) => e.hospital === 'A'));
  // the platform team's view: no shift forecast numbers, the measured time stays
  const plat = audit.entries(recs, null, 'A', { platform: true });
  const fc = plat.find((e) => e.event === 'forecast');
  assert.deepEqual([fc.detail.tonight, fc.detail.ms, fc.action_en], [undefined, 3, 'Forecast recomputed']);
  assert.ok(!JSON.stringify(plat).includes('"p_short"'));
  assert.equal(plat.find((e) => e.event === 'alert').action_en, 'Critical alert for the 27/11 15:00 shift');
});

test('fix §2.2: scope() is pure: no role or an unknown one gets the frame, and a new snapshot field reaches no role until listed', () => {
  const scope = require('../src/server/scope.js');
  const roles = require('../config/rbac.json').roles;
  const snap = { version: 3, mode: 'SIMULATION', clock: 'c', clock_label_ar: 'a', clock_label_en: 'e', times: {}, hospital: { id: 'A' },
    forecast: { shifts: [] }, feed: { connected: true }, calls: [], choices: {}, brand_new_field: 1,
    signals: [{ id: 'S001', total: 6, arrived: 5, counts: { red: 2 }, secret_note: 'x', status: 'active' }] };
  assert.deepEqual(Object.keys(scope.scope(snap, null)).sort(), ['clock', 'clock_label_ar', 'clock_label_en', 'hospital', 'mode', 'role', 'times', 'version']);
  assert.deepEqual(Object.keys(scope.scope(snap, 'boss')).sort(), Object.keys(scope.frame(snap, null)).sort());
  for (const r of roles) assert.ok(!('brand_new_field' in scope.scope(snap, r)), r);
  const ems = scope.scope(snap, 'ems');
  assert.deepEqual(ems.signals, [{ id: 'S001', total: 6, counts: { red: 2 }, status: 'active' }]);
  assert.deepEqual(ems.receiver, { accepting: true });
  assert.equal(snap.signals[0].arrived, 5, 'the snapshot itself is untouched');
  const icu = scope.scope(snap, 'icu', { forecast: 'from extra' });
  assert.equal(icu.forecast, 'from extra');
  assert.equal(icu.signals[0].arrived, 5);
});
