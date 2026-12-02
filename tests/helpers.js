'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const nodeHttp = require('http');

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'tebyan-')); }

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

// Starts the whole server on ephemeral ports and a fresh data folder, unless the caller overrides them.
// Fix plan §2.2: GET /state is scoped by role, and a session with no role gets the frame only. testFullState (on by
// default here, never in production) gives a session with no role the whole state, so the older tests keep reading
// everything; the scope tests start with { testFullState: false }.
async function startServer(opts) {
  const main = require('../src/server/main.js');
  const o = Object.assign({ httpPort: 0, mllpPort: 0, dataDir: tmpDir(), quiet: true, testFullState: true }, opts || {});
  const srv = await main.start(o);
  return Object.assign({ dataDir: o.dataDir }, srv);
}

// body: an object (sent as JSON), a string (sent as is) or undefined (no body).
/* Night build §3.4: the server checks config/rbac.json on every endpoint. http() keeps one cookie per server and,
   before a protected call, signs in as the first role the matrix allows for it, so the older tests still test what
   they were written for. opts.as picks the role; opts.raw sends exactly what is given (no sign-in), for the access
   tests themselves.
   Fix plan §2.2: GET /state without opts.as is read by a session that never signs in (one per server), so under
   testFullState it is the whole state, as before; with opts.as it is that role's own payload. */
const RBAC = require('../config/rbac.json');
const RANK = { '-': 0, V: 1, A: 2 };
const jars = new Map();
const readers = new Map();
function roleFor(rule) {
  return RBAC.roles.find((r) => RANK[RBAC.pages[rule.page][r]] >= RANK[rule.need] && (!rule.act || RBAC.acts[rule.act].includes(r)));
}
async function http(port, method, urlPath, body, opts) {
  opts = opts || {};
  if (method === 'GET' && urlPath.split('?')[0] === '/state' && !opts.as && !opts.raw) {
    let reader = readers.get(port);
    if (!reader) { reader = { cookie: null }; readers.set(port, reader); }
    return rawHttp(port, method, urlPath, body, reader);
  }
  let jar = jars.get(port);
  if (!jar) { jar = { cookie: null }; jars.set(port, jar); }
  if (opts.jar) jar = opts.jar;
  const rule = RBAC.endpoints[method + ' ' + urlPath.split('?')[0]];
  const want = opts.as || (rule && !opts.raw ? roleFor(rule) : null);
  if (want && !opts.raw) await rawHttp(port, 'POST', '/session/signin', { role: want }, jar);
  return rawHttp(port, method, urlPath, body, jar);
}
function rawHttp(port, method, urlPath, body, jar) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8');
    const headers = { Connection: 'close' };
    if (jar && jar.cookie) headers.Cookie = jar.cookie;
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = data.length; }
    const req = nodeHttp.request({ host: '127.0.0.1', port, method, path: urlPath, headers, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) { json = null; }
        const sc = res.headers['set-cookie'];
        if (jar && sc) { const m = /tebyan_sid=([0-9a-f]{32})/.exec([].concat(sc).join(';')); if (m) jar.cookie = 'tebyan_sid=' + m[1]; }
        resolve({ status: res.statusCode, headers: res.headers, json, text });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

// Collects the `event: state` versions until close(). ready resolves after the first one.
function sse(port) {
  const versions = [];
  let buf = '';
  let onFirst;
  const ready = new Promise((r) => { onFirst = r; });
  const req = nodeHttp.request({ host: '127.0.0.1', port, method: 'GET', path: '/events', agent: false });
  req.on('response', (res) => {
    res.setEncoding('utf8');
    res.on('data', (chunk) => {
      buf += chunk;
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (!/^event: state$/m.test(block)) continue;
        const m = /^data: (.*)$/m.exec(block);
        if (m) { versions.push(JSON.parse(m[1]).version); onFirst(); }
      }
    });
    res.on('error', () => {});
  });
  req.on('error', () => {});
  req.end();
  return { versions, ready, close: () => { try { req.destroy(); } catch (e) { /* closed */ } } };
}

async function waitFor(fn, ms = 3000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error('waitFor timed out');
    await new Promise((r) => setTimeout(r, 20));
  }
}

module.exports = { tmpDir, freePort, startServer, http, rawHttp, roleFor, sse, waitFor };
