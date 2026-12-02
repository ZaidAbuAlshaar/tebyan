'use strict';
/* Append-only JSONL log with fsync. Counts only: callers pass codes and numbers, never user text. */
const fs = require('fs');
const path = require('path');
const { TZ_OFFSET_MIN } = require('../engine/engine.js');

const ACTOR = 'unauthenticated (SIMULATION)';
const KEEP = 200;

function pad(n) { return (n < 10 ? '0' : '') + n; }

// Real time as an ISO string in Asia/Amman, built from the fixed offset and never from the machine's zone.
function isoAmman(d) {
  const t = (d instanceof Date ? d : new Date()).getTime();
  const off = Math.abs(TZ_OFFSET_MIN);
  const sign = TZ_OFFSET_MIN < 0 ? '-' : '+';
  return new Date(t + TZ_OFFSET_MIN * 60000).toISOString().slice(0, 19) + sign + pad(Math.floor(off / 60)) + ':' + pad(off % 60);
}

function createLog(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  let seq = 0;
  let recent = [];
  if (fs.existsSync(filePath)) {
    for (const line of fs.readFileSync(filePath, 'utf8').split(/\r\n|\r|\n/)) {
      if (!line.trim()) continue;
      let rec;
      try { rec = JSON.parse(line); } catch (e) { continue; }
      if (!rec || typeof rec !== 'object' || !Number.isInteger(rec.seq)) continue;
      recent.push(rec);
      if (recent.length > KEEP * 2) recent = recent.slice(-KEEP);
      seq = Math.max(seq, rec.seq);
    }
    recent = recent.slice(-KEEP);
  }
  const fd = fs.openSync(filePath, 'a');
  let closed = false;

  function append(event, details) {
    if (closed) throw new Error('log is closed');
    const rec = Object.assign({ seq: ++seq, at: isoAmman(new Date()), actor: ACTOR, mode: 'SIMULATION', event }, details || {});
    fs.writeSync(fd, JSON.stringify(rec) + '\n');
    fs.fsyncSync(fd);
    recent.push(rec);
    if (recent.length > KEEP) recent.shift();
    return rec;
  }
  function tail(n) { return n > 0 ? recent.slice(-n) : []; }
  function close() { if (closed) return; closed = true; try { fs.closeSync(fd); } catch (e) { /* already closed */ } }
  return { append, tail, close };
}

module.exports = { createLog, isoAmman, ACTOR };
