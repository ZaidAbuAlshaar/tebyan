// One-off (art direction swap §6–§7): decision options from the engine, the /decisions endpoint, the stale flag.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
function patch(file, pairs) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  for (const [anchor, insert, how] of pairs) {
    if (s.includes(insert.trim().split('\n')[0].trim()) && insert.trim().length > 20) continue;
    if (!s.includes(anchor)) throw new Error(file + ': anchor not found: ' + anchor.slice(0, 70));
    s = how === 'before' ? s.replace(anchor, insert + anchor) : how === 'replace' ? s.replace(anchor, insert) : s.replace(anchor, anchor + insert);
  }
  fs.writeFileSync(p, s);
  console.log(file, 'ok');
}

patch('src/server/state.js', [
  // the options, computed with every recompute (a pure engine run; the run cache keeps it cheap)
  ['  function recompute(reason) {', `  /* Decision cards (art direction swap §7): every option's effect on tonight comes from the engine.
     do nothing = the current odds; +1 nurse = p_short_plus1; move one patient out tonight = a what-if with census −1. */
  function buildDecisions(r, now) {
    const i = engine.tonightIndex(r.shifts), sh = r.shifts[i];
    let move = null;
    if (now - 1 >= 0) {
      const w = run(engineParams(now - 1), sigsForEngine(signals), extras, moreFor(orLists));
      move = engine.shortShare(w.totals[i], sh.staffedBeds);
    }
    return {
      shift_key: sh.dmy + ' ' + sh.start, p_short: sh.pShort, p10: sh.p10, p90: sh.p90, roster: sh.roster, need: sh.nurses, gap: sh.gap,
      census_now: now, signals: signals.map((s) => s.id), recommended: sh.gap > 0 ? 'nurse' : 'none',
      options: [{ id: 'none', p_short: sh.pShort }, { id: 'nurse', p_short: sh.pShortPlus1 }, { id: 'move', p_short: move }]
    };
  }

`, 'before'],
  ['    contrib = buildContrib(r);\n', '    decisions = buildDecisions(r, now);\n', 'after'],
  ['  let previous = null;\n', '  let decisions = null;\n', 'after'],
  ['    previous = null;\n    previousPaths = null;\n', '    decisions = null;\n', 'after'],
  ["    if (!connected) { cancelTimer(); forecast = null; net = null; contrib = null; bump(); }", "    if (!connected) { cancelTimer(); forecast = null; net = null; contrib = null; decisions = null; bump(); }", 'replace'],
  ['      contrib: contrib ? JSON.parse(JSON.stringify(contrib)) : null,\n', '      decisions: decisions ? JSON.parse(JSON.stringify(decisions)) : null,\n', 'after'],
  // stale data (§6): the simulation clock does not move, so the feed cut is what makes the data stale
  ["        connected: feedConnected, changed_at: feedChangedAt, last_message_at: lastMessageAt,\n", "        stale: !feedConnected, updated_clock: hhmm,\n", 'after'],
  // a decision on a card: logged, and applied through the same action a person would take
  ['  return {\n    get version() { return version; },', `  function decideCard(body) {
    if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
    const card = body.card, option = body.option, decision = body.decision;
    if (!['tonight', 'nursing', 'network'].includes(card) || !['none', 'nurse', 'move'].includes(option) || !['approve', 'decline'].includes(decision)) {
      throw { status: 400, reason_ar: 'القرار غير مفهوم.', reason_en: 'The decision could not be read.' };
    }
    const opt = decisions ? decisions.options.find((o) => o.id === option) : null;
    let effect = null;
    if (decision === 'approve' && option === 'nurse' && card === 'tonight') effect = { request: createRequest(decisions.shift_key, 1) };
    else if (card === 'nursing' && option === 'nurse') {
      const q = requests.filter((x) => x.status === 'pending' && x.shift_key === (decisions && decisions.shift_key)).pop();
      if (!q) throw { status: 409, reason_ar: 'لا طلب ممرض ينتظر قرارًا لهذه المناوبة.', reason_en: 'No nurse request is waiting for this shift.' };
      effect = { request: decideRequest(q.id, decision) };
    } else if (card === 'network' && option === 'move') {
      if (!suggestion) throw { status: 409, reason_ar: 'لا اقتراح نقل الآن.', reason_en: 'There is no transfer suggestion now.' };
      effect = { transfer: decideTransfer(suggestion.id, decision) };
    }
    log.append('decision', { card, option, decision, p_short: opt ? opt.p_short : null });
    bump();
    return { card, option, decision, p_short: opt ? opt.p_short : null, effect };
  }

`, 'before'],
  ['    whatif, ackAlert, setPlanning, setUnits, settingsView\n', '    , decideCard\n', 'replace-tail']
].filter((x) => x[2] !== 'replace-tail'));

// export decideCard
(() => {
  const p = path.join(ROOT, 'src/server/state.js');
  let s = fs.readFileSync(p, 'utf8');
  if (!s.includes('settingsView, decideCard')) s = s.replace('    whatif, ackAlert, setPlanning, setUnits, settingsView\n', '    whatif, ackAlert, setPlanning, setUnits, settingsView, decideCard\n');
  fs.writeFileSync(p, s);
})();

patch('src/server/api.js', [
  ["  '/ems/parse': 'POST'\n", "  , '/decisions': 'POST'\n", 'replace-ems']
].filter((x) => x[2] !== 'replace-ems'));
(() => {
  const p = path.join(ROOT, 'src/server/api.js');
  let s = fs.readFileSync(p, 'utf8');
  if (!s.includes("'/decisions': 'POST'")) s = s.replace("  '/ems/parse': 'POST'\n", "  '/ems/parse': 'POST',\n  // art direction swap §7: approve or decline a decision card (logged; applied through the same action)\n  '/decisions': 'POST'\n");
  if (!s.includes("rawPath === '/decisions'")) {
    s = s.replace("    if (rawPath === '/ems/parse') {", `    if (rawPath === '/decisions') {
      if (!feed.connected()) return fail(res, 503, FEED_CUT, 'The Hakeem feed is cut.');
      if (body.bad) return fail(res, 400, BAD_REQUEST, 'The request could not be read.');
      const b = body.obj;
      if (unknownField(b, ['card', 'option', 'decision'])) return fail(res, 400, 'الطلب فيه حقل غير معروف. الحقول المقبولة: card، option، decision.', 'Unknown field. Accepted: card, option, decision.');
      // each card is decided by the role that owns its action (config/rbac.json)
      const RULE = { tonight: 'POST /requests', nursing: 'POST /requests/decide', network: 'POST /transfers/decide' };
      const gate2 = sessions.can(ses, ...String(RULE[b.card] || 'POST /requests').split(' '));
      if (!gate2.ok) return sendJson(res, 403, { reason: gate2.reason, reason_ar: gate2.reason_ar, reason_en: gate2.reason_en });
      try { return sendJson(res, 200, state.decideCard(b)); } catch (e) {
        if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar, e.reason_en);
        throw e;
      }
    }

    if (rawPath === '/ems/parse') {`);
  }
  fs.writeFileSync(p, s);
  console.log('api /decisions ok');
})();
