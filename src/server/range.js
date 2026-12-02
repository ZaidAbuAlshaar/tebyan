'use strict';
/* The film's byte ranges (night build §9.3): one reading of the HTTP Range header, shared by the local server
   (api.js) and the link's worker (cloudflare/worker.js), so both answer a browser the same way. Safari plays no
   video without byte ranges. One range is understood; anything else is ignored and the whole file is sent, which
   HTTP allows. Returns null (send the whole file), { start, end } (send those bytes, both inclusive) or false
   (416: no byte of the file is in the range). */
function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? false : { start, end };
}

module.exports = { byteRange };
