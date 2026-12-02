// One-off: adds the /video route (night build §9.3) to the Cloudflare worker and to the local server.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

function patch(file, anchor, insert, where) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(insert.trim().split('\n')[0])) { console.log(file, 'already patched'); return; }
  if (!s.includes(anchor)) throw new Error(file + ': anchor not found');
  s = where === 'before' ? s.replace(anchor, insert + anchor) : s.replace(anchor, anchor + insert);
  fs.writeFileSync(p, s);
  console.log(file, 'patched');
}

patch('cloudflare/worker.js', "    const isFile = request.method === 'GET'", [
  "    // Night build §9.3: the Arabic film at /video, served from the worker's own assets (Range requests work there).",
  "    if (request.method === 'GET' && url.pathname === '/video') {",
  "      const v = await env.ASSETS.fetch(new Request(new URL('/media/tebyan-film-ar.mp4', url), request));",
  "      const res = new Response(v.body, v);",
  "      for (const [k, val] of Object.entries(HEADERS)) res.headers.set(k, val);",
  "      res.headers.set('Content-Type', 'video/mp4');",
  "      return res;",
  "    }",
  ''
].join('\n'), 'before');

patch('src/server/api.js', '  async function handle(req, res) {', [
  '  // Night build §9.3: the Arabic film at /video (console/media/tebyan-film-ar.mp4), with Range support for seeking.',
  '  function serveVideo(req, res) {',
  "    const file = path.join(path.resolve(consoleDir), 'media', 'tebyan-film-ar.mp4');",
  '    let st = null;',
  "    try { st = fs.statSync(file); } catch (e) { return fail(res, 404, 'الفيلم غير موجود بعد.', 'The film is not here yet.'); }",
  "    const m = /^bytes=(\\d*)-(\\d*)$/.exec(String(req.headers.range || ''));",
  '    if (m && (m[1] || m[2])) {',
  '      const start = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));',
  '      const end = m[1] && m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;',
  "      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }",
  "      res.writeHead(206, { 'Content-Type': 'video/mp4', 'Content-Length': end - start + 1, 'Content-Range': 'bytes ' + start + '-' + end + '/' + st.size, 'Accept-Ranges': 'bytes' });",
  '      return res.end(readRange(file, start, end));',
  '    }',
  "    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });",
  '    return res.end(fs.readFileSync(file));',
  '  }',
  '  function readRange(file, start, end) {',
  "    const fd = fs.openSync(file, 'r');",
  '    try { const b = Buffer.alloc(end - start + 1); fs.readSync(fd, b, 0, b.length, start); return b; } finally { fs.closeSync(fd); }',
  '  }',
  '',
  ''
].join('\n'), 'before');

patch('src/server/api.js', '    if (!allowedMethod) {', "    if (req.method === 'GET' && rawPath === '/video') return serveVideo(req, res);\n", 'before');
