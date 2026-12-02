'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function walk(dir, out) {
  out = out || [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const files = () => walk(path.join(ROOT, 'src')).concat(walk(path.join(ROOT, 'console')));

test('13 offline: no outside URL in src/ or console/', () => {
  for (const f of files()) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/https?:\/\/([^\s'"`<>)]+)/gi)) {
      assert.ok(/^(127\.0\.0\.1|localhost)/.test(m[1]), f + ' has ' + m[0]);
    }
    assert.ok(!/(src|href)\s*=\s*["']\/\//i.test(text), f + ' has a protocol-relative URL');
  }
});

test('rule 4: no dependencies, and runtime requires are relative or built-in', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  for (const k of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    assert.equal(Object.keys(pkg[k] || {}).length, 0, k);
  }
  const allowed = ['net', 'http', 'fs', 'path', 'crypto'];
  for (const f of files()) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const name = m[1].replace(/^node:/, '');
      assert.ok(m[1].startsWith('.') || allowed.includes(name), f + ' requires ' + m[1]);
    }
  }
});
