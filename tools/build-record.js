'use strict';
/* The last check, for the super admin's System health page (fix plan §1.7): after green tests, tools/checkpoint.js
   writes console/build.json ({build_id, at, tests, pass, fail}) and console/test-report.txt (the test summary).
   The report is served next to the console, so it carries no URL and no absolute path (test 13 scans every file in
   console/ for URLs). This module has no side effects when required.
   By hand, from a saved test run:  node tools/build-record.js <tap-output.txt> <block> [<dir>]   (dir: console/) */
const fs = require('fs');
const path = require('path');
const { isoAmman } = require('../src/server/log.js');

const ROOT = path.resolve(__dirname, '..');

// The counts at the end of a node --test run (TAP): { tests, pass, fail } (null where absent).
function counts(tap) {
  const num = (k) => { const m = new RegExp('^# ' + k + ' (\\d+)', 'm').exec(tap || ''); return m ? Number(m[1]) : null; };
  return { tests: num('tests'), pass: num('pass'), fail: num('fail') };
}

// Removes URLs, file URLs and absolute paths (Windows and POSIX), whatever the root.
function scrub(line) {
  return String(line)
    .replace(/[a-z][a-z0-9+.-]*:\/\/[^\s'"`<>)]*/gi, '[url]')
    .replace(/(^|[\s'"(=])[A-Za-z]:[\\/][^\s'"`<>)]*/g, '$1[path]')
    .replace(/\\\\[^\s'"`<>)]+/g, '[path]')
    .replace(/(^|[\s'"(=])\/(?:Users|home|tmp|var|private|mnt|c|d|opt|root|etc)\/[^\s'"`<>)]*/g, '$1[path]');
}

// "YYYYMMDD-HHMM-<block>", in the app's real time (Asia/Amman, as every real time Tebyan shows).
function buildId(at, block) {
  return at.slice(0, 10).replace(/-/g, '') + '-' + at.slice(11, 13) + at.slice(14, 16) + '-' + String(block || 'manual').replace(/[^A-Za-z0-9-]/g, '');
}

// The report: a header, one line per top-level test (ok / not ok, number, name), and the runner's summary lines.
function report(tap, rec) {
  const L = ['Tebyan · test report · تقرير الاختبارات', 'build ' + rec.build_id, 'at ' + rec.at,
    'tests ' + rec.tests + ' · pass ' + rec.pass + ' · fail ' + rec.fail, ''];
  for (const line of String(tap || '').split(/\r?\n/)) {
    if (/^(not )?ok \d+ - /.test(line)) L.push(scrub(line));
  }
  L.push('');
  for (const line of String(tap || '').split(/\r?\n/)) if (/^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms) /.test(line)) L.push(scrub(line));
  return L.join('\n') + '\n';
}

// Writes <dir>/build.json and <dir>/test-report.txt; returns the record. at: an ISO string (default: now, Amman).
function writeBuildRecord(dir, { tap, block, at } = {}) {
  const c = counts(tap);
  if (![c.tests, c.pass, c.fail].every((v) => Number.isInteger(v))) throw new Error('no test summary in the output');
  const when = at || isoAmman(new Date());
  const rec = { build_id: buildId(when, block), at: when, tests: c.tests, pass: c.pass, fail: c.fail };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'build.json'), JSON.stringify(rec, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'test-report.txt'), report(tap, rec));
  return rec;
}

module.exports = { writeBuildRecord, counts, scrub, buildId, report };

if (require.main === module) {
  const [file, block, dir] = process.argv.slice(2);
  if (!file || !block || !/^[A-Za-z0-9-]+$/.test(block)) { process.stderr.write('usage: node tools/build-record.js <tap-output.txt> <block> [<dir>]\n'); process.exit(2); }
  const rec = writeBuildRecord(dir ? path.resolve(dir) : path.join(ROOT, 'console'), { tap: fs.readFileSync(file, 'utf8'), block });
  process.stdout.write('build ' + rec.build_id + ' · tests ' + rec.tests + ' · pass ' + rec.pass + ' · fail ' + rec.fail + '\n');
}
