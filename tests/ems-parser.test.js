'use strict';
/* Night build §7.3: the parser lives on the Civil Defence side; Tebyan receives HL7 counts only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('../src/sim/ems/parser.js');
const CALLS = require('../console/audio/calls.json').calls;
const { startServer, http } = require('./helpers.js');

test('§7.3: every scripted call, in both languages, reads back as its preset', () => {
  for (const c of CALLS) for (const lang of ['ar', 'en']) {
    const r = parse(c[lang].text, lang);
    assert.ok(r.ok, c.n + lang + ' ' + r.reason);
    assert.deepEqual(r.counts, { cause: c.cause, red: c.red, yellow: c.yellow, green: c.green, eta_min: c.eta_min }, c.n + lang);
    assert.equal(r.total, c.red + c.yellow + c.green);
  }
});

test('§7.3: numbers, «ولا» and "no", digits; a wrong sum or a missing field is refused, never guessed', () => {
  assert.equal(parse('حريق، 4 مصابين: ولا حالة حرجة، اثنين متوسطة، واثنين بسيط. واصلين خلال ربع ساعة.', 'ar').counts.red, 0);
  assert.deepEqual(parse('Fire, twelve injured: no critical, two moderate, ten minor. Arriving in one hour. Over.', 'en').counts, { cause: 'FIRE', red: 0, yellow: 2, green: 10, eta_min: 60 });
  assert.equal(parse('حريق، ثلاثة عشر مصابين: ثلاثة حالتهم حرجة، عشرة متوسطة، ولا بسيطة. واصلين خلال ثلاث أرباع الساعة.', 'ar').counts.eta_min, 45);
  let r = parse('Fire, five injured: two critical, three moderate, one minor. Arriving in thirty minutes.', 'en');
  assert.equal(r.ok, false);
  assert.match(r.reason_en, /total 5 is not 2 \+ 3 \+ 1/);
  r = parse('مستشفى، حريق، ستة مصابين: اثنين حالتهم حرجة، ثلاثة متوسطة، وواحد بسيط.', 'ar');
  assert.equal(r.ok, false);
  assert.match(r.reason_ar, /وقت الوصول/);
});

test('§7.3: the parse endpoint answers counts and word positions only; no transcript reaches state, API or log', async () => {
  const srv = await startServer();
  try {
    const p = srv.httpPort;
    await http(p, 'POST', '/reset', {});
    const r = await http(p, 'POST', '/ems/parse', { call: 1, lang: 'ar' }, { as: 'ems' });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.counts, { cause: 'FIRE', red: 2, yellow: 3, green: 1, eta_min: 30 });
    assert.equal((await http(p, 'POST', '/ems/parse', { call: 1, lang: 'ar' }, { as: 'icu' })).status, 403);
    assert.equal((await http(p, 'POST', '/prealert', r.json.counts)).status, 200);
    for (const [m, path, as] of [['POST', '/ems/parse', 'ems'], ['GET', '/state'], ['GET', '/log'], ['GET', '/session']]) {
      const t = (await http(p, m, path, m === 'POST' ? { call: 3, lang: 'en' } : undefined, as ? { as } : undefined)).text;
      // phrases only a transcript has (hospital names and «6 مصابين» counts are Tebyan's own words)
      for (const w of ['هون إسعاف', 'واصلين خلال', 'حالتهم حرجة', 'حوّل', 'this is Civil Defence', 'Arriving in', 'critical, three moderate']) assert.ok(!t.includes(w), path + ' carries «' + w + '»');
    }
  } finally { await srv.close(); }
});
