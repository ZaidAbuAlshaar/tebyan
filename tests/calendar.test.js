'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const { CLOCK } = require('./scenarios.js');

const EXPECTED = [
  ['الخميس', '26/11', '15:00', '23:00'],
  ['الخميس', '26/11', '23:00', '07:00'],
  ['الجمعة', '27/11', '07:00', '15:00'],
  ['الجمعة', '27/11', '15:00', '23:00'],
  ['الجمعة', '27/11', '23:00', '07:00'],
  ['السبت', '28/11', '07:00', '15:00'],
  ['السبت', '28/11', '15:00', '23:00'],
  ['السبت', '28/11', '23:00', '07:00'],
  ['الأحد', '29/11', '07:00', '15:00']
];

test('1 calendar: 9 shifts, first Thu 15:00, tonight Thu 23:00, last Sun 29/11 07:00', () => {
  const sh = engine.shiftStarts(CLOCK, 9);
  assert.equal(sh.length, 9);
  assert.equal(sh[0].weekday, 'الخميس');
  assert.equal(sh[0].dmy, '26/11');
  assert.equal(sh[0].start, '15:00');
  assert.equal(sh[0].end, '23:00');
  assert.equal(sh[0].offMin, 330);
  assert.equal(engine.tonightIndex(sh), 1);
  assert.equal(sh[1].weekday, 'الخميس');
  assert.equal(sh[1].dmy, '26/11');
  assert.equal(sh[1].start, '23:00');
  assert.equal(sh[1].end, '07:00');
  assert.equal(sh[8].weekday, 'الأحد');
  assert.equal(sh[8].dmy, '29/11');
  assert.equal(sh[8].start, '07:00');
  assert.equal(sh[8].end, '15:00');
  assert.equal(sh[8].offMin, 4170);
  sh.forEach((s, i) => assert.deepEqual([s.weekday, s.dmy, s.start, s.end], EXPECTED[i], 'shift ' + i));
});

test('1 calendar: same result whatever the machine time zone', () => {
  const orig = process.env.TZ;
  const base = engine.shiftStarts(CLOCK, 9);
  try {
    for (const tz of ['UTC', 'America/New_York']) {
      process.env.TZ = tz;
      assert.deepEqual(engine.shiftStarts(CLOCK, 9), base, tz);
    }
  } finally {
    if (orig === undefined) delete process.env.TZ; else process.env.TZ = orig;
  }
});

test('1 calendar: the fixed offset agrees with the Asia/Amman time zone database', () => {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Amman', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  assert.equal(fmt.format(CLOCK), '09:30');
  const sh = engine.shiftStarts(CLOCK, 9);
  sh.forEach((s, i) => {
    const instant = new Date(CLOCK.getTime() + s.offMin * 60000);
    assert.equal(fmt.format(instant), s.start, 'shift ' + i);
  });
});

test('1 calendar: a clock off the :00/:30 grid still fills every shift', () => {
  const r = engine.forecast({}, [], engine.ledgerInit({}), new Date('2026-11-26T09:35:00+03:00'));
  assert.equal(r.shifts.length, 9);
  r.shifts.forEach((s, i) => {
    assert.ok(s.plan > 0, 'plan ' + i);
    assert.ok(s.mean > 0, 'mean ' + i);
  });
});
