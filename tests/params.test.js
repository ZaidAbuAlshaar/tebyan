'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/engine/engine.js');
const cfg = require('../config/params.json');

const KEYS = ['capacity', 'ratio', 'rosterDay', 'rosterEve', 'rosterNight', 'census', 'admitsPerDay', 'meanLosDays',
  'priorA', 'priorB', 'qRed', 'qYellow', 'qGreen', 'edDelayMinH', 'edDelayMaxH', 'level', 'futures', 'seed'];
const KINDS = {
  capacity: 'given', ratio: 'given',
  rosterDay: 'example', rosterEve: 'example', rosterNight: 'example',
  census: 'assumption', admitsPerDay: 'assumption', meanLosDays: 'assumption',
  qRed: 'assumption', qYellow: 'assumption', qGreen: 'assumption', edDelayMinH: 'assumption', edDelayMaxH: 'assumption',
  priorA: 'team', priorB: 'team',
  level: 'choice', futures: 'choice', seed: 'choice'
};

test('rule 2 fields: every entry has the five fields, a valid kind and a range holding the value', () => {
  for (const [k, e] of Object.entries(cfg)) {
    assert.deepEqual(Object.keys(e).sort(), ['kind', 'label_ar', 'range', 'source_ar', 'value'], k);
    assert.ok(['given', 'example', 'team', 'assumption', 'choice'].includes(e.kind), k);
    assert.equal(e.range.length, 2, k);
    assert.ok(e.range[0] <= e.value && e.value <= e.range[1], k);
  }
});

test('rule 2 arabic: label_ar and source_ar are non-empty and contain Arabic', () => {
  for (const [k, e] of Object.entries(cfg)) {
    for (const f of ['label_ar', 'source_ar']) {
      assert.ok(typeof e[f] === 'string' && e[f].trim().length > 0, k + '.' + f);
      assert.match(e[f], /[؀-ۿ]/, k + '.' + f);
    }
  }
});

test('rule 2 keys: the 17 Appendix A keys plus seed, in order', () => {
  assert.deepEqual(Object.keys(cfg), KEYS);
});

test('rule 2 engine: PARAMS equals the config values', () => {
  const expected = {};
  for (const k of KEYS) expected[k] = cfg[k].value;
  assert.deepEqual(engine.PARAMS, expected);
});

test('rule 2 kinds: match brief section 6', () => {
  for (const k of KEYS) assert.equal(cfg[k].kind, KINDS[k], k);
});
