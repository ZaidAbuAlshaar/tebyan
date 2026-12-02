'use strict';
/* Stream C, fix contract §7 (the owner's screens 1 and 2): Tonight's two views and the 72 hours. Every number the two
   pages show is the fixture's own field, read straight: the adapter has no Math. and the browser never subtracts or
   divides. The bed layout follows the roster, then the planned nurse, then the confirmed one. The feed cut hides every
   number, and the adapter stays pure. Moved here from console.test.js (its v4/v6 Tonight and 72-hour tests) and
   rewritten for the new layout. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const adapter = require('../console/adapter.js');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, 'console', f), 'utf8');
const fixture = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8'));
const AR = JSON.parse(read('i18n/ar.json'));
const EN = JSON.parse(read('i18n/en.json'));
const CALL = fixture('state-after-call.json');
const REQ = fixture('state-after-request.json');
const PLANNED = fixture('state-request-planned.json');
const CONFIRMED = fixture('state-request-confirmed.json');
const CUT = fixture('state-feed-cut.json');
const ICU = { signed_in: true, role: 'icu', lang: 'ar', acts: ['requests:create', 'whatif', 'incoming', 'tonight'], pages: { tonight: 'A', hours72: 'V' }, sections: [{ id: 'forecast', pages: ['tonight', 'hours72'] }] };
const FEED_CUT_SENTENCE = 'خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.';
const PAGES = ['tonight', 'hours72'];

// the console's own ways of printing: a left-to-right run, a whole percent, a one-decimal percent under 10%,
// and a signed balance with a true minus
const LTR = (s) => '⁦' + s + '⁩';
const pct = (x) => x.toFixed(0) + '%';
const pct1 = (x) => (x > 99.5 ? LTR('>99.5%') : x < 10 ? x.toFixed(1) + '%' : pct(x));
const signed = (x) => LTR(x > 0 ? '+' + x : x < 0 ? '−' + -x : '0');
const range = (a, b) => LTR(a + '⁠–⁠' + b);
const tonightOf = (st) => st.forecast.shifts.find((s) => s.is_tonight);
const tn = (st, d, ui, ses) => adapter.pages.tonight(st, ses || ICU, ui || {}, d || AR);

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); }
  return o;
}
function leaves(o, out, key) {
  out = out || [];
  if (typeof o === 'number') out.push([key, o]);
  else if (Array.isArray(o)) o.forEach((x) => leaves(x, out, key));
  else if (o && typeof o === 'object') for (const k of Object.keys(o)) leaves(o[k], out, k);
  return out;
}
function strings(o, out) {
  out = out || [];
  if (typeof o === 'string') out.push(o);
  else if (Array.isArray(o)) o.forEach((x) => strings(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out));
  return out;
}

test('Tonight, screen 1: the KPI row, the 2,000 futures and the why card are the fixture\'s fields', () => {
  const st = CALL, fc = st.forecast, sh = tonightOf(st), i = fc.shifts.indexOf(sh), prev = fc.previous.shifts[i], now = st.unit.now;
  const vm = tn(st);
  assert.equal(vm.view, 'dash', 'the board is the first view');
  assert.equal(vm.head.title, 'الليلة: هل يكفي جدول الليلة؟');
  assert.equal(vm.head.answer, 'تحتاج مناوبة الليلة ممرضًا إضافيًا');
  const k = Object.fromEntries(vm.kpis.map((x) => [x.id, x]));
  assert.deepEqual(vm.kpis.map((x) => x.id), ['occ', 'free', 'nurses', 'risk']);
  // occupancy with its ring, the staffed beds free now, tonight's nurse balance: the S1 fields, as sent
  assert.deepEqual([k.occ.v, k.occ.ring, k.occ.sub], [pct(now.occupancy_pct), now.occupancy_pct, now.census + ' من ' + st.unit.capacity]);
  assert.equal(k.free.v, String(now.free_staffed));
  assert.equal(k.nurses.v, signed(sh.nurse_balance));
  assert.equal(k.nurses.sub, sh.roster + ' مجدولون · ' + sh.nurses_needed + ' مطلوبون');
  assert.equal(sh.nurse_balance, -1);
  // the target images (2/12): one nurse short is red, a balance of 0 amber, a surplus green
  assert.equal(k.nurses.level, 'critical', 'one nurse short is red, as the target images draw it');
  assert.deepEqual([-2, -1, 0, 1, 2].map(adapter.balLevel), ['critical', 'critical', 'warning', 'stable', 'stable']);
  // tonight's risk: the odds of the first bed without a nurse, with what it was before the call
  assert.equal(k.risk.v, pct(sh.p_short));
  assert.equal(k.risk.v, pct(sh.bed_odds[sh.staffed_beds + 1]));
  assert.deepEqual([k.risk.v, pct(prev.p_short)], ['31%', '12%']);
  assert.equal(k.risk.level, 'critical', '31% is over the 25% threshold: red, as the target images draw it');
  assert.equal(vm.hist.level, 'critical', 'the nights over the staffed beds are red once the risk reaches the threshold');
  assert.equal(k.risk.sub, 'كان ' + LTR(pct(prev.p_short)) + ' قبل إشارة الإسعاف ' + LTR(st.signals[0].id));
  // the 2,000 futures
  assert.equal(fc.futures, 2000);
  assert.deepEqual(vm.hist.hist, sh.hist);
  assert.equal(vm.hist.staffed, sh.staffed_beds);
  assert.equal(vm.hist.staffLabel, sh.staffed_beds + ' سريرًا لها ممرض');
  assert.equal(vm.hist.foot, sh.short_count + ' من 2,000 تتجاوز ' + sh.staffed_beds + ' = ' + LTR(pct(sh.p_short)));
  assert.ok(vm.hist.p80.startsWith(LTR(fc.level_label) + ' = ' + sh.p80 + ' سريرًا'), vm.hist.p80);
  // «ليش تغيّر الرقم؟»: the call that moved it, before and after, and what one more nurse does
  assert.equal(vm.why.title, 'ليش تغيّر الرقم؟');
  for (const p of [prev.p_short, sh.p_short, sh.p_short_plus1]) assert.ok(vm.why.text.includes(LTR(pct(p))), vm.why.text);
  assert.ok(vm.why.text.includes(LTR(st.signals[0].id)));
  assert.deepEqual([vm.action.stage, vm.action.show, vm.action.label, vm.action.shift_key, vm.action.why], ['ask', true, 'اطلب ممرضًا إضافيًا', sh.shift_key, null]);
  assert.deepEqual([vm.effect.k, vm.effect.v, vm.effect.odds, vm.effect.level], ['مع ممرض إضافي', pct(sh.p_short_plus1), sh.p_short_plus1, 'stable']);
  assert.equal(vm.effect.odds, sh.bed_odds[sh.staffed_beds_plus1 + 1]);
  // a role without the act sees the button's owner
  assert.equal(tn(st, AR, {}, { acts: [] }).action.why, 'صاحب هذا القرار: مشرف/ة التمريض');
});

test('Tonight, screen 1: the demand sources, the shift heatmap and the alerts read the fixture\'s fields', () => {
  const st = CALL, fc = st.forecast, sh = tonightOf(st), src = sh.sources;
  const vm = tn(st);
  assert.equal(vm.sankey.ok, true);
  assert.deepEqual(vm.sankey.items.map((x) => [x.id, x.value, x.v]),
    [['current', src.current, String(src.current)], ['routine', src.routine, String(src.routine)]].concat(src.signals.map((g) => [g.id, g.mean, String(g.mean)])));
  assert.equal(src.or_list, 0);
  assert.ok(!vm.sankey.items.some((x) => x.id === 'or'), 'no operating list, no OR flow');
  assert.deepEqual([vm.sankey.total.value, vm.sankey.total.v], [src.total, String(src.total)]);
  assert.equal(vm.sankey.foot, 'مقابل ' + src.staffed + ' سريرًا لها ممرض · متوسط النموذج');
  // the heatmap: one column per shift, in the forecast's order; the balances as sent, signed with a true minus
  const row = (id) => vm.heat.rows.find((r) => r.id === id).cells;
  assert.deepEqual(vm.heat.cols.map((c) => c.key), fc.shifts.map((s) => s.shift_key));
  fc.shifts.forEach((s, j) => {
    assert.equal(row('beds')[j].v, signed(s.bed_balance), s.shift_key);
    assert.equal(row('nurses')[j].v, signed(s.nurse_balance), s.shift_key);
    assert.equal(row('risk')[j].v, pct(s.p_short), s.shift_key);
    assert.equal(row('risk')[j].level, s.p_short >= st.settings.warn ? 'critical' : 'stable', s.shift_key);
  });
  assert.deepEqual(vm.heat.legend.map((l) => l.level), ['stable', 'warning', 'critical']);
  // alerts: the next 24 hours only (the target images: «التنبيهات (2)»), tonight's first, each pill a level; the
  // later alerts of the server's 72-hour scope are counted on one line
  const open = st.alerts.filter((a) => a.status !== 'closed');
  const soon = new Set(fc.shifts.filter((s) => s.off_min < 24 * 60).map((s) => s.shift_key));
  const near = open.filter((a) => soon.has(a.shift_key));
  assert.equal(near.length, 2);
  assert.equal(vm.alerts.title, 'التنبيهات (2)');
  assert.equal(vm.alerts.rows.length, 2);
  assert.ok(vm.alerts.more && vm.alerts.more.text.includes(String(open.length - 2)), JSON.stringify(vm.alerts.more));
  assert.equal(vm.alerts.rows[0].title, 'خطر نقص ' + LTR(pct(sh.p_short)) + ' · الخميس 23:00');
  for (const r of vm.alerts.rows) assert.ok(['warning', 'critical'].includes(r.level), r.id);
  // no unknown field ever prints a guess: without the S1 fields the KPIs wait with «—»
  const bare = JSON.parse(JSON.stringify(CALL));
  delete bare.unit.now.free_staffed; delete bare.unit.now.occupancy_pct;
  bare.forecast.shifts.forEach((s) => { delete s.nurse_balance; delete s.bed_balance; delete s.sources; });
  const w = tn(bare);
  assert.deepEqual(w.kpis.slice(0, 3).map((x) => x.v), ['—', '—', '—']);
  assert.equal(w.sankey.ok, false);
});

test('Bed layout, screen 2: the odds per bed, the hatching and the brackets follow roster, planned and confirmed', () => {
  const brackets = (vm) => vm.floor.nurses.map((x) => x.kind + ' ' + x.from + '-' + x.to);
  const eight = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => 'confirmed ' + (2 * n - 1) + '-' + 2 * n);
  // after the call: 8 nurses cover beds 1–16, beds 17–20 have no nurse tonight
  let st = CALL, sh = tonightOf(st), vm = tn(st, AR, { tnView: 'floor' });
  assert.equal(vm.view, 'floor');
  assert.equal(vm.floor.beds.length, st.unit.capacity);
  vm.floor.beds.forEach((b, j) => {
    const n = j + 1, o = sh.bed_odds[n];
    assert.deepEqual([b.n, b.odds, b.occ], [n, o, n <= st.unit.now.census], 'bed ' + n);
    assert.equal(b.cover, n <= sh.staffed_beds ? 'covered' : 'short', 'bed ' + n);
    assert.equal(b.pill, o < 95 ? pct(o) : '', 'bed ' + n + ': the pill shows the odds under 95%');
    assert.equal(b.label, n > sh.staffed_beds ? 'بلا ممرض الليلة' : null, 'bed ' + n);
    assert.deepEqual(vm.floor.table.rows[j].slice(0, 3), [String(n), n <= st.unit.now.census ? 'مشغول الآن' : 'فارغ', pct1(o)], 'table row ' + n);
  });
  // beds 15–20 as the owner reads them after the call
  assert.deepEqual(vm.floor.beds.slice(14).map((b) => b.pill), ['68%', '49%', '31%', '18%', '9%', '3%']);
  assert.deepEqual(brackets(vm), eight);
  assert.equal(vm.floor.nurses.length, sh.roster);
  const keyOf = (v, id) => (v.floor.key2.items.find((x) => x.id === id) || {}).text;
  assert.equal(keyOf(vm, 'short'), 'بلا ممرض الليلة (' + vm.floor.beds.filter((b) => b.cover === 'short').length + ')');
  assert.equal(keyOf(vm, 'nurse'), 'له ممرض الليلة (' + sh.staffed_beds + ')');
  assert.equal(keyOf(vm, 'planned'), undefined);
  assert.deepEqual([vm.panel.roster.v, vm.panel.need.v, vm.panel.risk.v], [String(sh.roster), String(sh.nurses_needed), pct(sh.p_short)]);
  // approved and assigned: a dashed ninth bracket over 17–18 with «مخطط N-014»; «إذا تأكّد التكليف 9%»
  st = PLANNED; sh = tonightOf(st); vm = tn(st, AR, { tnView: 'floor' });
  const q = st.requests[0];
  assert.deepEqual([q.status, q.nurse.id, sh.staffed_beds_planned], ['assigned', 'N-014', 18]);
  assert.deepEqual(brackets(vm), eight.concat(['planned 17-18']));
  assert.deepEqual(vm.floor.nurses[8].label, ['مخطط', q.nurse.id]);
  assert.deepEqual(vm.floor.beds.slice(16).map((b) => b.cover), ['planned', 'planned', 'short', 'short']);
  assert.deepEqual(vm.floor.beds.slice(16, 18).map((b) => b.label), ['ممرض مخطط', 'ممرض مخطط']);
  assert.equal(keyOf(vm, 'short'), 'بلا ممرض الليلة (2)');
  assert.equal(vm.action.stage, 'planned');
  assert.deepEqual([vm.effect.kind, vm.effect.k, vm.effect.v], ['planned', 'إذا تأكّد التكليف', pct(sh.p_short_planned)]);
  assert.equal(vm.effect.odds, sh.bed_odds[sh.staffed_beds_planned + 1]);
  assert.equal(vm.kpis[3].v, pct(sh.p_short), 'planned is not confirmed: the risk stays');
  // confirmed: nine solid brackets, «مؤكَّد N-014», the risk falls to the odds at the new edge
  st = CONFIRMED; sh = tonightOf(st); vm = tn(st, AR, { tnView: 'floor' });
  assert.deepEqual([sh.roster, sh.staffed_beds, sh.confirmed_extra], [9, 18, 1]);
  assert.deepEqual(brackets(vm), eight.concat(['confirmed 17-18']));
  assert.deepEqual(vm.floor.nurses[8].label, ['مؤكَّد', 'N-014']);
  assert.deepEqual(vm.floor.beds.slice(16).map((b) => b.cover), ['covered', 'covered', 'short', 'short']);
  assert.equal(vm.kpis[3].v, pct(sh.p_short));
  assert.equal(vm.kpis[3].v, pct(sh.bed_odds[sh.staffed_beds + 1]));
  const ci = CALL.forecast.shifts.indexOf(tonightOf(CALL));
  assert.deepEqual([pct(CALL.forecast.previous.shifts[ci].p_short), pct(tonightOf(CALL).p_short), vm.kpis[3].v], ['12%', '31%', '9%'], 'the risk rolls 12 → 31 → 9');
  assert.equal(vm.effect, null);
  assert.equal(vm.action.stage, 'confirmed');
  assert.equal(vm.panel.roster.v, String(sh.roster));
});

test('Tonight: a pending request takes the button away and says so; nursing management gets the same decision', () => {
  const vm = tn(REQ), sh = tonightOf(REQ);
  const q = REQ.requests[0];
  assert.equal(q.status, 'pending');
  assert.deepEqual([vm.action.stage, vm.action.show, vm.action.request], ['pending', false, q.id]);
  assert.equal(vm.action.status, LTR(q.id) + ' · بانتظار موافقة إدارة التمريض');
  assert.deepEqual([vm.effect.kind, vm.effect.v], ['plus1', pct(sh.p_short_plus1)]);
  const n = adapter.decision(REQ, { acts: ['requests:decide'] }, AR, 'nursing');
  assert.equal(n.title, q.id + ': ممرض تاسع لمناوبة الليلة. نوافق؟');
  assert.equal(n.why, null);
  assert.deepEqual(n.options.map((o) => o.pct), adapter.decision(REQ, ICU, AR, 'tonight').options.map((o) => o.pct));
  // the bed manager's card: without a suggestion its buttons say why
  const b = adapter.decision(REQ, { acts: ['network'] }, EN, 'network');
  assert.equal(b.why, REQ.network && REQ.network.suggestion ? null : 'There is no transfer suggestion now');
});

test('72 hours: the fan, the pills, the transposed table and the scrubbed shift come from the fixture', () => {
  const fc = CALL.forecast;
  for (const [ui, k] of [[{}, fc.shifts.findIndex((s) => s.is_tonight)], [{ shift: 5 }, 5]]) {
    const vm = adapter.pages.hours72(CALL, ICU, ui, EN);
    assert.equal(vm.sel, k);
    vm.fan.shifts.forEach((c, i) => {
      const s = fc.shifts[i];
      assert.deepEqual([c.p10, c.p50, c.p80, c.p90, c.staffed, c.p_short, c.off], [s.p10, s.p50, s.p80, s.p90, s.staffed_beds, s.p_short, s.off_min]);
      assert.equal(c.pct, pct(s.p_short));
      assert.equal(c.short, s.gap > 0);
    });
    // twelve of the computed futures are drawn, the engine's own, in its order
    assert.deepEqual(vm.fan.paths, fc.paths.slice(0, 12));
    assert.deepEqual(vm.fan.prevPaths, fc.previous.paths.slice(0, 12));
    assert.deepEqual(vm.fan.prev, fc.previous.shifts.map((s) => s.p80));
    const s = fc.shifts[k];
    assert.equal(vm.side.kv[0].v, pct(s.p_short));
    // the reasonable range reads low to high and never breaks
    assert.equal(vm.side.kv[3].v, range(s.p10, s.p90) + ' beds');
    assert.deepEqual(vm.side.dist.hist, s.hist);
    // the table: shifts across (in the reading direction), the forecast's rows down
    assert.deepEqual(vm.table.cols.map((c) => [c.k, c.date, c.sel]), fc.shifts.map((x, j) => [j, x.date_dmy, j === k]));
    const r = Object.fromEntries(vm.table.rows.map((x) => [x.k, x.cells.map((c) => c.v)]));
    assert.deepEqual(r['P80'], fc.shifts.map((x) => String(x.p80)));
    assert.deepEqual(r['Roster covers'], fc.shifts.map((x) => String(x.staffed_beds)));
    assert.deepEqual(r['Needed · scheduled'], fc.shifts.map((x) => x.nurses_needed + ' · ' + x.roster));
    assert.deepEqual(r['Shortage risk'], fc.shifts.map((x) => pct(x.p_short)));
    assert.deepEqual(r['Reasonable range (P10–P90)'], fc.shifts.map((x) => range(x.p10, x.p90)));
  }
  // the compute line keeps «26 ms» in one left-to-right run (B1: it flipped in Arabic)
  const ms = adapter.pages.hours72(CALL, ICU, {}, AR).fan.compute;
  assert.equal(ms, '2,000 مستقبل خلال ' + LTR(CALL.forecast.ms + ' ms'));
});

test('Tonight and 72 hours: every numeric leaf of the pages is a number in the fixture', () => {
  for (const st of [CALL, PLANNED, CONFIRMED]) {
    const have = new Set(leaves(st).map((x) => x[1]));
    for (const p of PAGES) {
      for (const d of [AR, EN]) {
        for (const ui of [{}, { tnView: 'floor' }]) {
          for (const [k, n] of leaves(adapter.pages[p](st, ICU, ui, d))) {
            if (k === 'sel') continue;
            assert.ok(have.has(n), p + ': ' + k + ' = ' + n + ' is not in the fixture');
          }
        }
      }
    }
  }
});

test('Tonight and 72 hours: the feed cut hides every forecast number (no data, no forecast)', () => {
  for (const p of PAGES) {
    for (const d of [AR, EN]) {
      const vm = adapter.pages[p](CUT, ICU, {}, d);
      assert.deepEqual(Object.keys(vm), ['cut'], p);
      // the stop message may name the clock time of the cut (09:30); no odds, beds or nurses
      for (const s of strings(vm)) assert.ok(!/[0-9]/.test(s.replace(/[0-9]{2}:[0-9]{2}/g, '')), p + ' shows a number while cut: ' + s);
    }
  }
  assert.equal(adapter.pages.tonight(CUT, ICU, {}, AR).cut.text, CUT.stop_message_ar || FEED_CUT_SENTENCE);
});

test('Tonight and 72 hours: pure (frozen inputs, the same output twice), both languages fully worded', () => {
  for (const s of [CALL, REQ, PLANNED, CONFIRMED, CUT]) {
    deepFreeze(s);
    for (const p of PAGES) for (const d of [AR, EN]) for (const ui of [{ shift: 2 }, { shift: 2, tnView: 'floor' }]) {
      const a = adapter.pages[p](s, deepFreeze(Object.assign({}, ICU)), deepFreeze(Object.assign({}, ui)), d);
      assert.deepEqual(a, adapter.pages[p](s, ICU, ui, d));
      for (const t of strings(a)) {
        assert.ok(!/\{\*?[\w.]+\}/.test(t), p + ': unfilled placeholder in ' + t);
        assert.ok(!/^(tn|sh|tonight|dist|h72|strip|change|n|tab|role|page|section|compute|transport|status|stop|state)\.[\w.|-]+$/.test(t), p + ': a raw key ' + t);
      }
    }
    assert.equal(adapter.shell(s, ICU, { page: 'tonight' }, EN).dir, 'ltr');
    assert.equal(adapter.shell(s, ICU, { page: 'tonight' }, AR).dir, 'rtl');
  }
  // the adapter computes nothing (no Math.), and every tn. string has its placeholders in both languages
  assert.ok(!read('adapter.js').includes('Math.'), 'adapter uses Math');
  for (const key of Object.keys(AR).filter((x) => x.startsWith('tn.'))) {
    const ph = (v) => (v.match(/\{\w+\}/g) || []).sort().join();
    assert.ok(key in EN, key + ' has no English');
    assert.equal(ph(AR[key]), ph(EN[key]), key + ': the placeholders differ');
  }
});
