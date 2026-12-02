'use strict';
/* Night-build checkpoint (TEBYAN_NIGHT_BUILD.md §1.3): run every test; if all pass, write the last check for the
   System health page (fix plan §1.7: console/build.json and console/test-report.txt, see tools/build-record.js),
   zip a backup to backups/<HHMM>-<block>.zip (no node_modules, backups, .build or dist) and deploy the link; log a
   row in docs/NIGHT_LOG.md. Usage: node tools/checkpoint.js <block> [--no-deploy] */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeBuildRecord } = require('./build-record.js');

const ROOT = path.resolve(__dirname, '..');
const block = process.argv[2];
if (!block || !/^[A-Za-z0-9-]+$/.test(block)) { process.stderr.write('usage: node tools/checkpoint.js <block> [--no-deploy]\n'); process.exit(2); }
const deploy = !process.argv.includes('--no-deploy');
const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const hhmm = pad(now.getHours()) + pad(now.getMinutes());

function run(cmd, args, opts) {
  return spawnSync(cmd, args, Object.assign({ cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 }, opts || {}));
}

const t = run(process.execPath, ['--test'], { shell: false });
const out = (t.stdout || '') + (t.stderr || '');
const num = (k) => { const m = new RegExp('^# ' + k + ' (\\d+)', 'm').exec(out); return m ? Number(m[1]) : null; };
const tests = num('tests'), pass = num('pass'), fail = num('fail');
const lockHash = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'tests', 'lock.json'))).digest('hex').slice(0, 12);
const green = t.status === 0 && fail === 0;
process.stdout.write('tests ' + tests + ' · pass ' + pass + ' · fail ' + fail + ' · lock ' + lockHash + '\n');
if (!green) {
  for (const l of out.split(/\r?\n/).filter((x) => /^not ok/.test(x))) process.stdout.write('  ' + l + '\n');
}

let backup = '—', deployed = '—';
if (green) {
  // before the backup and the deploy, so both carry this check
  try {
    const rec = writeBuildRecord(path.join(ROOT, 'console'), { tap: out, block });
    process.stdout.write('build ' + rec.build_id + ' · console/build.json and console/test-report.txt\n');
  } catch (e) { process.stdout.write('build record not written: ' + e.message + '\n'); }
  fs.mkdirSync(path.join(ROOT, 'backups'), { recursive: true });
  const zip = path.join('backups', hhmm + '-' + block + '.zip');
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';
  const b = run(tar, ['-a', '-c', '-f', zip, '--exclude', 'node_modules', '--exclude', 'backups', '--exclude', '.build', '--exclude', 'dist', '--exclude', '.wrangler', '-C', ROOT, '.'], { shell: false });
  backup = b.status === 0 ? zip.replace(/\\/g, '/') + ' (' + Math.round(fs.statSync(path.join(ROOT, zip)).size / 1024) + ' KB)' : 'FAILED: ' + String(b.stderr).slice(0, 200);
  process.stdout.write('backup ' + backup + '\n');
  if (deploy) {
    const d = run('npx', ['wrangler', 'deploy'], { cwd: path.join(ROOT, 'cloudflare') });
    const dout = (d.stdout || '') + (d.stderr || '');
    const v = /Current Version ID: ([0-9a-f-]+)/.exec(dout);
    deployed = d.status === 0 && v ? 'version ' + v[1].slice(0, 8) : 'FAILED (kept the last good deploy): ' + dout.split(/\r?\n/).filter((x) => /error/i.test(x)).slice(0, 2).join(' ');
    process.stdout.write('deploy ' + deployed + '\n');
  }
}
const row = '| ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ' | ' + block + ' | ' + (green ? 'green ' : 'RED ') + pass + '/' + tests + ' | ' + lockHash + ' | ' + backup + ' | ' + deployed + ' |\n';
fs.appendFileSync(path.join(ROOT, 'docs', 'NIGHT_LOG.md'), row);
process.exitCode = green ? 0 : 1;
