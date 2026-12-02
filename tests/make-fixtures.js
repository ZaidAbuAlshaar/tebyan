'use strict';
// Regenerates tests/fixtures/*.json from a real server in a temp folder. A script, not a test: node tests/make-fixtures.js
const fs = require('fs');
const path = require('path');
const { startServer, http, waitFor, tmpDir } = require('./helpers.js');

const DIR = path.join(__dirname, 'fixtures');
const CALL = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const CENSUS = { admit: 1, discharge: 2 };

function write(name, obj) {
  fs.writeFileSync(path.join(DIR, name), JSON.stringify(obj, null, 2) + '\n', 'utf8');
  process.stdout.write('  ' + name + '\n');
}
// Each sequence runs on a fresh server and data folder, so its ids start at S001, L001, C001 and T001.
async function withServer(fn) {
  const srv = await startServer({ dataDir: tmpDir() });
  try { return await fn(srv.httpPort); } finally { await srv.close(); }
}
const state = async (p) => (await http(p, 'GET', '/state')).json;
async function post(p, route, body, status) {
  const r = await http(p, 'POST', route, body);
  if (r.status !== (status || 200)) throw new Error(route + ' failed: ' + r.status + ' ' + r.text);
  return r.json;
}
async function call(p) {
  await post(p, '/prealert', CALL);
  return waitFor(async () => {
    const s = await state(p);
    return s.signals.length && s.signals[s.signals.length - 1].acks_aa === 6 && s.forecast && s.forecast.previous ? s : null;
  });
}
async function orList(p) {
  const id = (await post(p, '/orlist', {})).list_id;
  return waitFor(async () => { const s = await state(p); const l = s.or_lists.find((x) => x.id === id); return l && l.acks_aa === l.total ? s : null; });
}
async function census(p) {
  const id = (await post(p, '/census', CENSUS)).batch_id;
  return waitFor(async () => { const s = await state(p); const b = s.census_updates.find((x) => x.id === id); return b && b.acks_aa === b.total ? s : null; });
}

async function main() {
  fs.mkdirSync(DIR, { recursive: true });
  process.stdout.write('writing fixtures to ' + DIR + '\n');

  // Milestones 3-5: the call, a staffing request, the feed cut.
  await withServer(async (p) => {
    await post(p, '/reset', {});
    write('state-after-call.json', await call(p));
    await post(p, '/requests', { shift_key: '26/11 23:00', extra: 1 }, 201);
    write('state-after-request.json', await state(p));
    await post(p, '/feed/disconnect', {});
    const cut = await state(p);
    if (cut.forecast !== null || cut.network !== null) throw new Error('forecast and network should be null when the feed is cut');
    write('state-feed-cut.json', cut);
  });

  // Milestone 6, in the order of the brief: the call, the OR list, then the census update (1 in, 2 out).
  // After the OR list a transfer suggestion is pending (this ICU has no free staffed bed at 07:00 tomorrow).
  // The census update leaves 13 patients, so 07:00 tomorrow has 1 free staffed bed and, by the rule, the
  // suggestion goes away: state-after-m6.json has none. state-m6-suggestion.json is the state just before it.
  await withServer(async (p) => {
    await post(p, '/reset', {});
    await call(p);
    const pending = await orList(p);
    if (!pending.network.suggestion) throw new Error('expected a pending transfer suggestion after the call and the OR list');
    write('state-m6-suggestion.json', pending);
    write('state-after-m6.json', await census(p));
  });

  // Milestone 6 with the transfer: the call, the OR list, the suggestion approved (fix plan §5: it waits for the
  // receiving hospital, planned_out 1, census unchanged), then its stages up to «غادر» (the census moves), then the
  // census update.
  await withServer(async (p) => {
    await post(p, '/reset', {});
    await call(p);
    const s = await orList(p);
    const tid = s.network.suggestion.id;
    await post(p, '/transfers/decide', { transfer_id: tid, decision: 'approve' });
    const planned = await state(p);
    if (planned.transfers[0].stage !== 'awaiting_receiver' || planned.census.planned_out !== 1 || planned.census.transferred_out !== 0) throw new Error('expected a planned transfer');
    write('state-transfer-planned.json', planned);
    for (const to of ['accepted', 'awaiting_transport', 'departed']) await post(p, '/transfers/advance', { transfer_id: tid, to });
    const after = await census(p);
    if (after.transfers.length !== 1 || after.transfers[0].status !== 'approved' || after.transfers[0].stage !== 'departed') throw new Error('expected one departed transfer');
    write('state-after-transfer.json', after);
  });

  // Fix plan §5: the nurse steps on tonight's shift after the call. Approved and assigned = planned cover only
  // (roster 8, roster_planned 9, p_short 31.1, p_short_planned 9.1); confirmed = the roster rises (9, 9.1).
  await withServer(async (p) => {
    await post(p, '/reset', {});
    await call(p);
    const id = (await post(p, '/requests', { shift_key: '26/11 23:00', extra: 1 }, 201)).request.id;
    await post(p, '/requests/decide', { request_id: id, decision: 'approve' });
    await post(p, '/requests/assign', { request_id: id, nurse_id: 'N-014' });
    write('state-request-planned.json', await state(p));
    await post(p, '/requests/confirm', { request_id: id });
    write('state-request-confirmed.json', await state(p));
  });

  // Fix plan §1.3 and §6: the OR list counted with an explicit number, then corrected with a reason; the call
  // updated (S001 replaced by S002), then S002 cancelled (the forecast drops both).
  await withServer(async (p) => {
    await post(p, '/reset', {});
    await call(p);
    await orList(p);
    await post(p, '/orlist/reconcile', { list_id: 'L001', cancelled: 1 });
    await post(p, '/orlist/correct', { list_id: 'L001', cancelled: 2, reason: 'late_cancel' });
    await post(p, '/prealert/update', { signal_id: 'S001', red: 1, yellow: 2, green: 1, cause: 'FIRE', eta_min: 30 });
    const upd = await waitFor(async () => { const s = await state(p); const x = s.signals.find((g) => g.id === 'S002'); return x && x.acks_aa === x.total && s.forecast ? s : null; });
    write('state-call-updated.json', upd);
    await post(p, '/prealert/cancel', { signal_id: 'S002' });
    write('state-call-cancelled.json', await state(p));
  });
  process.stdout.write('wrote 11 fixtures\n');
}
main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
