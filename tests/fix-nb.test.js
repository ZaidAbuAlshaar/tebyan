'use strict';
/* Fix plan of Wed 2/12 §3, §5, §7 and the coordinator's visual targets (screens 3 and 4), stream B2: the nursing and
   beds pages at the view-model level, from the fixtures, plus one round trip to /whatif.
   - نظرة الخطر (screen 3): the bars are the server's p_short in time order, «قبلها» is contrib.base, the level is
     A.level (31% with a one-nurse gap is amber); the roster table shows the server's nurse_balance with its sign.
   - A nurse request: five steps, the answers each role may give, the effect pending → planned («إذا تأكّد التكليف»)
     → confirmed.
   - Alerts: closed ones last. Transfers: «مشروط بالتنفيذ» until «غادر».
   - الشبكة (screen 4): each cell is free_p80 and «لا سرير X%» from the server, «أقل من 1%» (never «أقل 1%») and
     «>99.5%» at the ends; the proposal's two cells; the proposal card per role.
   - The film hooks are in the page files; the stylesheet has no colour literals; every nb.* key exists twice. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, rawHttp } = require('./helpers.js');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const fx = (n) => JSON.parse(read('tests/fixtures/' + n + '.json'));
const A = require('../console/adapter.js');
const NB = require('../console/pages-beds.js');
const AR = JSON.parse(read('console/i18n/ar.json'));
const EN = JSON.parse(read('console/i18n/en.json'));
const ar = A.ctx(AR), en = A.ctx(EN);
const plain = (s) => String(s).replace(/[⁦-⁩]/g, '');
const segText = (x) => plain(Array.isArray(x) ? x.map((p) => (Array.isArray(p) ? p[0] : (p && p.text !== undefined ? p.text : p))).join('') : x);
const SES = {
  nursing: { role: 'nursing', acts: ['whatif', 'requests:decide', 'requests:assign', 'requests:confirm', 'alerts'] },
  icu: { role: 'icu', acts: ['whatif', 'requests:create', 'requests:start', 'requests:cancel'] },
  beds: { role: 'beds', acts: ['network', 'transfers'] }
};
const live = (q, kind) => q.actions.some((a) => a.kind === kind && !a.why);
const tonight = (st) => st.forecast.shifts.find((s) => s.is_tonight);

test('B2 screen 3: the bars are the server\'s numbers in time order; «قبلها» is contrib.base; levels from A.riskLevel', () => {
  const st = fx('state-after-call');
  const m = NB.riskBars(st, ar);
  assert.equal(m.rows.length, st.forecast.shifts.length);
  m.rows.forEach((r, i) => {
    const s = st.forecast.shifts[i];
    assert.equal(r.key, s.shift_key);
    assert.equal(r.now, s.p_short);
    assert.equal(r.before, st.contrib.base[i].p_short);
    assert.equal(r.level, A.riskLevel(s.p_short, { warn: NB.warnOf(st) }));
    assert.equal(r.nowText, ar.pct(s.p_short));
  });
  const t = m.rows.find((r) => r.tonight);
  assert.equal(plain(t.nowText), '31%');
  // the target images (2/12) draw a share at or over the alert threshold red; DECISIONS 111 replaces the fix plan's amber
  assert.equal(t.level, 'critical', '31% is over the 25% alert threshold: red, as the target image draws it');
  assert.equal(plain(m.warnText), '25%');
  assert.match(m.nowLabel, /S001/);
  assert.ok(m.beforeLabel);
  // without signals there is no «قبلها» to draw
  const quiet = Object.assign({}, st, { contrib: Object.assign({}, st.contrib, { items: [] }) });
  assert.ok(NB.riskBars(quiet, ar).rows.every((r) => r.before === null && r.beforeText === '—'));
});

test('B2 screen 3: «الجدول مقابل الحاجة» shows rostered, needed and the server\'s nurse_balance with its sign', () => {
  const st = fx('state-after-call');
  const rows = NB.rosterRows(st, ar);
  rows.forEach((r, i) => {
    const s = st.forecast.shifts[i];
    assert.equal(r.roster, s.roster);
    assert.equal(r.need, s.nurses_needed);
    assert.equal(r.balance, s.nurse_balance);
    assert.equal(r.balanceText, NB.signedN(s.nurse_balance));
  });
  assert.ok(rows.some((r) => r.balanceText === '−1'), 'a shortfall prints with the minus sign');
  assert.equal(NB.signedN(2), '+2');
  assert.equal(NB.signedN(0), '0');
  assert.equal(NB.signedN(undefined), '—');
});

test('B2 screen 3: what-if shows the server\'s trials for tonight, «—» before they arrive', () => {
  const st = fx('state-after-call');
  const empty = NB.whatifRows(st, ar, null);
  assert.equal(empty.shiftKey, tonight(st).shift_key);
  assert.deepEqual(empty.rows.map((r) => [r.kind, r.text, r.level]), [[-1, '—', 'none'], [1, '—', 'none']]);
  const m = NB.whatifRows(st, ar, { '-1': { p_short: 68.2, gap: 2 }, 1: { p_short: 8.9, gap: 0 } });
  assert.deepEqual(m.rows.map((r) => [plain(r.text), r.level]), [['68%', 'critical'], ['9%', 'stable']]);
  assert.equal(m.rows[0].label, AR['nb.wi.absent']);
  assert.equal(m.rows[1].label, AR['nb.wi.extra']);
});

test('B2: a request\'s steps, the answers each role may give, and pending → planned → confirmed', () => {
  const pend = fx('state-after-request');
  const q = NB.requestRows(pend, SES.nursing, ar, { open: true })[0];
  assert.equal(q.id, 'R001');
  assert.equal(q.status, 'pending');
  assert.equal(q.steps.length, 5);
  assert.ok(q.steps[0].done && !q.steps[1].done);
  assert.ok(live(q, 'approve') && live(q, 'decline'), 'nursing approves or declines');
  const qi = NB.requestRows(pend, SES.icu, ar, { open: true })[0];
  assert.ok(!live(qi, 'approve'), 'the ICU does not approve its own request');
  const sh = tonight(pend);
  const eff = segText(q.effect);
  assert.ok(eff.includes(plain(ar.pct(sh.p_short))) && eff.includes(plain(ar.pct(sh.p_short_plus1))), eff);

  // approved: the qualified pool nurses, the first eligible one ready for a one-click assign
  const appr = JSON.parse(JSON.stringify(pend));
  appr.requests[0].status = 'approved';
  const qa = NB.requestRows(appr, SES.nursing, ar, { open: true })[0];
  assert.ok(qa.nurses.length > 0);
  assert.ok(qa.nurses.some((n) => !n.why), 'at least one eligible nurse');
  assert.ok(live(qa, 'assign'));

  const plan = fx('state-request-planned');
  const qp = NB.requestRows(plan, SES.nursing, ar, { open: true })[0];
  assert.equal(qp.status, 'assigned');
  assert.ok(live(qp, 'confirm'));
  assert.match(segText(qp.effect), /إذا تأكّد التكليف/);
  assert.ok(segText(qp.effect).includes(plain(ar.pct(tonight(plan).p_short_planned))));

  const conf = fx('state-request-confirmed');
  const qc = NB.requestRows(conf, SES.icu, ar, { open: true })[0];
  assert.equal(qc.status, 'confirmed');
  assert.ok(live(qc, 'start'), 'the ICU starts the shift');
  assert.ok(!live(NB.requestRows(conf, SES.nursing, ar, { open: true })[0], 'confirm'));
  assert.match(segText(qc.effect), /الخطر الآن/);
});

test('B2: alerts list closed ones last, transfers stay «مشروط بالتنفيذ» until «غادر»', () => {
  for (const f of ['state-after-call', 'state-request-confirmed', 'state-after-m6', 'state-after-transfer']) {
    const rows = NB.alertRows(fx(f), SES.nursing, ar);
    const first = rows.findIndex((a) => a.closed);
    if (first >= 0) assert.ok(rows.slice(first).every((a) => a.closed), f);
  }
  const planned = NB.transferRows(fx('state-transfer-planned'), SES.beds, ar)[0];
  assert.equal(planned.id, 'T001');
  assert.equal(planned.stage, 'awaiting_receiver');
  assert.equal(planned.conditional, true);
  assert.ok(planned.next && !planned.next.why);
  assert.ok(NB.transferRows(fx('state-transfer-planned'), SES.nursing, ar)[0].next.why, 'only the bed manager advances');
  const gone = NB.transferRows(fx('state-after-transfer'), SES.beds, ar)[0];
  assert.equal(gone.stage, 'departed');
  assert.equal(gone.conditional, false);
});

test('B2 screen 4: each cell is the server\'s free_p80 and «لا سرير X%»; «أقل من 1%» and «>99.5%» at the ends', () => {
  const st = fx('state-after-call');
  const m = NB.netMatrix(st, ar, { key: 'list' });
  assert.deepEqual(m.cols.map((x) => x.key), ['now', 'h24', 'h48', 'h72']);
  assert.deepEqual(m.cols.map((x) => x.label), ['now', 'h24', 'h48', 'h72'].map((k) => AR['nb.net.col.' + k]));
  assert.equal(m.rows.length, st.network.hospitals.length);
  m.rows.forEach((r, j) => {
    const x = st.network.hospitals[j];
    assert.equal(r.id, x.id);
    r.cells.forEach((cell, k) => {
      assert.equal(cell.v, x.cells[k].free_p80);
      assert.equal(cell.band, x.cells[k].band);
      assert.ok(plain(cell.nobed).startsWith('لا سرير '), cell.nobed);
    });
  });
  const cell = (id, key) => m.rows.find((r) => r.id === id).cells.find((x) => x.key === key);
  const raw = st.network.hospitals.find((x) => x.id === 'C').cells.find((x) => x.key === 'h24');
  assert.ok(raw.p_no_free > 0 && raw.p_no_free < 0.5, 'the fixture has a share that prints as 0');
  assert.equal(plain(cell('C', 'h24').nobed), 'لا سرير أقل من 1%');
  assert.equal(plain(NB.netMatrix(st, en, { key: 'list' }).rows.find((r) => r.id === 'C').cells[1].nobed), 'no bed under 1%');
  assert.equal(plain(cell('B', 'now').nobed), 'لا سرير >99.5%');
  for (const [k, v] of Object.entries(AR)) if (k.startsWith('nb.')) assert.ok(!/أقل 1%|أقل \{/.test(v), k);
  // the proposal's two cells: this ICU at the suggested horizon, and the receiving hospital at the same horizon
  const s = st.network.suggestion;
  const from = [], to = [];
  m.rows.forEach((r) => r.cells.forEach((x) => { if (x.from) from.push(r.id + ':' + x.key); if (x.to) to.push(r.id + ':' + x.key); }));
  assert.deepEqual(from, [st.network.hospitals.find((x) => x.self).id + ':' + s.horizon]);
  assert.deepEqual(to, [s.to + ':' + s.horizon]);
  assert.ok(m.rows.find((r) => r.id === s.to).target);
  // sorting moves rows only
  const byTravel = NB.netMatrix(st, ar, { key: 'travel', dir: 1 }).rows.map((r) => r.travel);
  assert.deepEqual(byTravel, byTravel.slice().sort((a, b) => a - b));
  const by24 = NB.netMatrix(st, ar, { key: 'h24', dir: 1 }).rows.map((r) => r.cells[1].v);
  assert.deepEqual(by24, by24.slice().sort((a, b) => b - a));
});

test('B2 screen 4: the proposal card per role; after a yes it says what was decided until the transfer completes', () => {
  const st = fx('state-after-call');
  const p = NB.proposal(st, SES.beds, ar);
  assert.equal(p.id, st.network.suggestion.id);
  assert.equal(p.may, true);
  assert.equal(p.why, null);
  assert.ok(plain(p.title).includes(st.network.suggestion.id));
  assert.ok(p.move.includes(st.network.suggestion.to_name_ar), p.move);
  assert.ok(p.move.includes(st.network.hospitals.find((x) => x.self).name_ar), p.move);
  assert.equal(p.reason, st.network.suggestion.reason_ar);
  const n = NB.proposal(st, SES.nursing, ar);
  assert.equal(n.may, false);
  assert.ok(n.why, 'a reason on the disabled buttons');
  // after a yes: what was decided, the stage now and the next step; never «لا اقتراح» while it is in flight
  const after = NB.proposal(fx('state-transfer-planned'), SES.beds, ar);
  assert.equal(after.kind, 'decided');
  assert.equal(plain(after.title), 'تمت الموافقة · T001: من مستشفى أ إلى مستشفى ج');
  assert.equal(plain(NB.proposal(fx('state-transfer-planned'), SES.beds, en).title), 'Approved · T001: Hospital A to Hospital C');
  assert.equal(after.stageText, 'بانتظار قبول المستشفى المستقبل');
  assert.match(after.next, /سجّل قبول المستشفى المستقبل/);
  assert.equal(NB.proposal(fx('state-after-transfer'), SES.beds, ar).kind, 'decided', 'departed is still in flight');
  // nothing proposed and nothing in flight: «لا اقتراح», with the last transfer
  const done = JSON.parse(JSON.stringify(fx('state-after-transfer')));
  done.transfers[0].stage = 'complete';
  const none = NB.proposal(done, SES.beds, ar);
  assert.equal(none.kind, 'none');
  assert.ok(plain(none.last).includes('T001'), none.last);
  assert.equal(NB.proposal(fx('state-after-m6'), SES.beds, ar).kind, 'none');
  // a no: «رُفض» while it is the one just declined on this card; otherwise «لا اقتراح»
  const dec = JSON.parse(JSON.stringify(fx('state-transfer-planned')));
  Object.assign(dec.transfers[0], { status: 'declined', stage: 'cancelled' });
  assert.match(plain(NB.proposal(dec, SES.beds, ar, 'T001').title), /^رُفض · T001/);
  assert.equal(NB.proposal(dec, SES.beds, ar, null).kind, 'none');
  assert.equal(AR['nb.np.note'], 'لا نقل بدون موافقة · الاقتراح ليس حجزًا');
});

test('B2: the film hooks are in the page files; the stylesheet has no colour literals; every nb.* key exists twice', () => {
  const src = {
    decide: read('console/pages-decide.js'), beds: read('console/pages-beds.js'), net: read('console/pages-network.js'),
    whatif: read('console/pages-whatif.js')
  };
  for (const k of ['risk-chart', 'risk-table', 'risk-whatif', 'risk-alerts', 'requests-table']) assert.ok(src.decide.includes("'" + k + "'"), k);
  for (const k of ['req-approve', 'req-assign', 'req-confirm', 'req-assign-ok', 'req-start', 'capacity']) assert.ok(src.beds.includes("'" + k + "'"), k);
  assert.ok(src.beds.includes("'req-' + row.id"), 'req-<id> on the request card');
  for (const k of ['net-table', 'net-proposal', 'net-approve', 'net-arrow', 'net-charts', 'tr-advance']) assert.ok(src.net.includes("'" + k + "'"), k);
  assert.ok(src.net.includes("'tr-' + r.id"), 'tr-<id> on the transfer card');
  const css = read('console/decide.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(css), 'colours only through var(--…)');
  const used = new Set();
  for (const s of Object.values(src)) for (const m of s.matchAll(/'(nb\.[a-zA-Z0-9_.]+)'/g)) if (!m[1].endsWith('.')) used.add(m[1]);
  const FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
  const has = (d, k) => Object.prototype.hasOwnProperty.call(d, k) || FORMS.every((f) => Object.prototype.hasOwnProperty.call(d, k + '|' + f));
  for (const k of used) assert.ok(has(AR, k) && has(EN, k), k);
});

test('B2: /whatif answers the risk page\'s trial for tonight with a row whatifRows can show', async () => {
  const srv = await startServer({ testFullState: false });
  try {
    const jar = { cookie: null };
    await rawHttp(srv.httpPort, 'POST', '/session/signin', { role: 'nursing' }, jar);
    const st = (await rawHttp(srv.httpPort, 'GET', '/state', undefined, jar)).json;
    const key = tonight(st).shift_key, i = st.forecast.shifts.findIndex((s) => s.shift_key === key);
    const out = {};
    for (const delta of [-1, 1]) {
      const r = await rawHttp(srv.httpPort, 'POST', '/whatif', { nurse: { shift_key: key, delta } }, jar);
      assert.equal(r.status, 200, r.text);
      out[delta] = r.json.scenario[i];
    }
    const m = NB.whatifRows(st, ar, out);
    assert.ok(m.rows.every((r) => typeof r.p === 'number' && r.text !== '—'));
    assert.ok(m.rows[0].p >= m.rows[1].p, 'a nurse absent is never safer than one more');
  } finally { await srv.close(); }
});
