'use strict';
/* In-memory stand-in for the few node:fs calls Tebyan's server makes (Cloudflare has no disk).
   Each visitor's simulation uses its own folder path, so files never mix. Nothing persists beyond
   the Durable Object's memory: on Cloudflare a restart is a fresh morning, like /reset. */
const files = new Map();
const fds = new Map();
let nextFd = 3;

const norm = (p) => String(p).replace(/\\/g, '/');
function missing(p) { const e = new Error('ENOENT: no such file, ' + p); e.code = 'ENOENT'; return e; }
const text = (d) => (typeof d === 'string' ? d : Buffer.from(d).toString('utf8'));

function mkdirSync() { return undefined; }
function existsSync(p) { return files.has(norm(p)); }
function readFileSync(p, enc) {
  p = norm(p);
  if (!files.has(p)) throw missing(p);
  const s = files.get(p);
  return enc ? s : Buffer.from(s, 'utf8');
}
function openSync(p, flags) {
  p = norm(p);
  flags = flags || 'r';
  if (flags === 'w') files.set(p, '');
  else if (flags === 'a') { if (!files.has(p)) files.set(p, ''); }
  else if (!files.has(p)) throw missing(p);
  const fd = nextFd++;
  fds.set(fd, p);
  return fd;
}
function writeSync(fd, data) {
  const p = fds.get(fd);
  if (p === undefined) { const e = new Error('EBADF'); e.code = 'EBADF'; throw e; }
  const s = text(data);
  files.set(p, files.get(p) + s);
  return Buffer.byteLength(s);
}
function fsyncSync() { return undefined; }
function closeSync(fd) { fds.delete(fd); }
function renameSync(a, b) {
  a = norm(a); b = norm(b);
  if (!files.has(a)) throw missing(a);
  files.set(b, files.get(a));
  files.delete(a);
}
function statSync(p) {
  p = norm(p);
  if (!files.has(p)) throw missing(p);
  const size = Buffer.byteLength(files.get(p));
  return { size, isFile: () => true, isDirectory: () => false };
}

module.exports = { mkdirSync, existsSync, readFileSync, openSync, writeSync, fsyncSync, closeSync, renameSync, statSync };
