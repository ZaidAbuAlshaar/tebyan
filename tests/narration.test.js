'use strict';
/* Night build §9.2: every number the film's narration speaks is checked against the engine. If the engine
   differs, the line is rewritten to the engine's number, never the reverse. The narration is
   film/assets/vo2/vo.json (the text the voices read); the numbers come from the scripted scenario. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const engine = require('../src/engine/engine.js');
const { CLOCK, SCRIPTED_CALL } = require('./scenarios.js');

const VO = path.join(__dirname, '..', 'film', 'assets', 'vo2', 'vo.json');
const vo = fs.existsSync(VO) ? JSON.parse(fs.readFileSync(VO, 'utf8')) : null;
const lines = vo ? vo.lines : null;
const line = (lang, shot) => lines.find((l) => l.lang === lang && l.shot === shot).text.toLowerCase();

// The words the Gemini narration (vo2) uses for each number; only the values the film speaks are needed.
const AR = { 2000: 'ألفين', 12: 'اثناعش', 31: 'واحد وثلاثين', 9: 'تسعة' };
const EN = { 2000: 'two thousand', 12: 'twelve', 31: 'thirty-one', 9: 'nine' };
const ORD_AR = { 9: 'تاسع' }, ORD_EN = { 9: 'ninth' };

test('§9.2: the narration speaks the engine numbers (12, 31, 9, 2,000 futures, the ninth nurse)', { skip: !lines && 'no narration yet' }, () => {
  const before = engine.forecast({}, [], null, CLOCK, {});
  const after = engine.forecast({}, [SCRIPTED_CALL], null, CLOCK, {});
  const i = engine.tonightIndex(after.shifts);
  const b = before.shifts[i], a = after.shifts[i];
  const pct = (x) => Math.round(x);
  const n = {
    futures: after.futures,
    enough: pct(100 * (after.futures - b.shortCount) / after.futures),   // 1,759 of 2,000 nights: 88%
    from: pct(b.pShort), to: pct(a.pShort), withNinth: pct(a.pShortPlus1),
    points: pct(a.pShort - b.pShort), roster: b.roster, ninth: b.roster + 1
  };
  assert.deepEqual(n, { futures: 2000, enough: 88, from: 12, to: 31, withNinth: 9, points: 19, roster: 8, ninth: 9 });
  for (const [lang, W, O] of [['ar', AR, ORD_AR], ['en', EN, ORD_EN]]) {
    assert.ok(line(lang, '03').includes(W[n.futures]), lang + ' 03 futures');
    assert.ok(line(lang, '12').includes(W[n.futures]), lang + ' 12 futures');
    assert.ok(line(lang, '04').includes(W[n.from]), lang + ' 04: ' + n.from + '% before the call');
    assert.ok(line(lang, '06').includes(W[n.to]), lang + ' 06: ' + n.to + '% after the call');
    assert.ok(line(lang, '08').includes(O[n.ninth]), lang + ' 08: the ninth nurse');
    assert.ok(line(lang, '09').includes(W[n.withNinth]), lang + ' 09: ' + n.withNinth + '% with the ninth nurse');
  }
});

test('every narration line file listed in vo2/vo.json exists on disk', { skip: !lines && 'no narration yet' }, () => {
  for (const l of lines) assert.ok(fs.existsSync(path.join(__dirname, '..', l.file)), l.file);
});
