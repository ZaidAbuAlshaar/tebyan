'use strict';
// The only way tests/lock.json changes: node tests/update-lock.js
const fs = require('fs');
const path = require('path');
const engine = require('../src/engine/engine.js');
const { runScenarios } = require('./scenarios.js');

const out = runScenarios(engine);
fs.writeFileSync(path.join(__dirname, 'lock.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');

Object.keys(out.scenarios).forEach((name) => {
  const sc = out.scenarios[name];
  const t = sc.shifts[engine.tonightIndex(sc.shifts)];
  console.log(name);
  console.log('  P80: ' + sc.shifts.map((s) => s.plan).join(' '));
  console.log('  tonight: nurses ' + t.nurses + ' vs roster ' + t.roster);
  console.log('  ledger: a ' + sc.ledger.a + ', b ' + sc.ledger.b + ', mean ' + engine.ledgerMean(sc.ledger));
});
console.log('wrote tests/lock.json');
