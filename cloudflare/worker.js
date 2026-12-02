/* Tebyan on Cloudflare: a hosted copy of the stage build, for sharing a link.
   - The console (../console) is served as static assets, with the same security headers as the local server.
   - Every visitor gets an isolated simulation: a Durable Object chosen by a random cookie, so one person's
     reset or feed cut never touches anyone else.
   - Inside it runs Tebyan's own server code, unchanged: src/server/main.js starts state, the HL7 receiver and
     api.js. node:fs, node:net and node:http are swapped for the in-memory stand-ins in ./shims (see
     wrangler.jsonc), so the MLLP hop and the files live in memory.
   The stage laptop does not use any of this: on stage Tebyan runs offline on 127.0.0.1 (RUNBOOK.md). */
import { DurableObject } from 'cloudflare:workers';
import tebyan from '../src/server/main.js';
import range from '../src/server/range.js';
import httpShim from './shims/http.js';

if (typeof globalThis.setImmediate !== 'function') globalThis.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);

const SID = 'tebyan_sid';
const HEADERS = {
  'X-Tebyan-Mode': 'SIMULATION',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
    "connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow'
};

// Runs Tebyan's Node-style handler (api.js) on a fetch Request; resolves with a Response.
// Server-sent events stream through a TransformStream for as long as the browser listens.
function serveNode(handler, request, body) {
  return new Promise((resolve) => {
    const url = new URL(request.url);
    const on = {};
    let fed = false;
    const req = {
      method: request.method,
      url: url.pathname + url.search,
      headers: Object.fromEntries(request.headers),
      on(event, fn) {
        (on[event] = on[event] || []).push(fn);
        if (event === 'end' && !fed) {
          fed = true;
          setTimeout(() => {
            if (body.length) (on.data || []).forEach((f) => f(Buffer.from(body)));
            (on.end || []).forEach((f) => f());
          }, 0);
        }
        return req;
      },
      resume() { return req; }
    };
    const closed = () => (on.close || []).forEach((f) => { try { f(); } catch (e) { /* gone */ } });
    const headers = new Headers();
    const chunks = [];
    let status = 200, writer = null, over = false;
    const bytes = (c) => (typeof c === 'string' ? new TextEncoder().encode(c) : new Uint8Array(c));
    const res = {
      headersSent: false,
      setHeader(k, v) { headers.set(k, String(v)); },
      writeHead(s, h) {
        status = s;
        if (h) for (const k of Object.keys(h)) headers.set(k, String(h[k]));
        res.headersSent = true;
        if ((headers.get('content-type') || '').startsWith('text/event-stream')) {
          const ts = new TransformStream();
          writer = ts.writable.getWriter();
          resolve(new Response(ts.readable, { status, headers }));
        }
        return res;
      },
      write(chunk) {
        if (writer) writer.write(bytes(chunk)).catch(() => { if (!over) { over = true; closed(); } });
        else chunks.push(bytes(chunk));
        return true;
      },
      end(chunk) {
        if (chunk !== undefined && chunk !== null) res.write(chunk);
        if (writer) { over = true; writer.close().catch(() => {}); return; }
        let n = 0;
        for (const c of chunks) n += c.length;
        const all = new Uint8Array(n);
        let o = 0;
        for (const c of chunks) { all.set(c, o); o += c.length; }
        headers.delete('content-length');
        resolve(new Response(request.method === 'HEAD' ? null : all, { status, headers }));
      }
    };
    handler(req, res);
  });
}

let instances = 0;
export class TebyanSim extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ready = null;
    this.handler = null;
  }
  boot() {
    if (!this.ready) {
      const n = ++instances;
      const httpPort = 20000 + n, mllpPort = 40000 + n;   // keys of the in-memory pipes, not real sockets
      this.ready = tebyan.start({ httpPort, mllpPort, dataDir: '/tebyan/' + this.ctx.id.toString(), consoleDir: '/console', quiet: true, cloud: true })
        .then(() => { this.handler = httpShim.handlerOn(httpPort); });
    }
    return this.ready;
  }
  async fetch(request) {
    await this.boot();
    const body = request.method === 'GET' || request.method === 'HEAD' ? new Uint8Array(0) : new Uint8Array(await request.arrayBuffer());
    return serveNode(this.handler, request, body);
  }
}

const FILM = '/media/tebyan-film-ar.mp4';
const READ = 1 << 20;   // bytes per read while the worker cuts a range out of the film

/* Night build §9.3: the Arabic film at /video. Static assets on Workers answer a Range request with 200 and the
   whole file (a documented limit), and Safari plays no video without byte ranges. So the worker asks the assets
   for the plain file and cuts the range itself, reading the Range header exactly as the local server does
   (src/server/range.js). HEAD gets the same status and headers; the runtime sends no body for it. */
async function serveFilm(request, url, env) {
  const a = await env.ASSETS.fetch(new Request(new URL(FILM, url)));   // a plain GET: no Range, no conditions
  if (a.status === 404) {
    // a readable answer instead of an empty "video/mp4" body when the film is not deployed
    const miss = new Response('الفيلم غير موجود بعد. · The film is not here yet.\n', { status: 404 });
    for (const [k, v] of Object.entries(HEADERS)) miss.headers.set(k, v);
    miss.headers.set('Content-Type', 'text/plain; charset=utf-8');
    return miss;
  }
  const etag = a.headers.get('ETag');
  const headers = new Headers(a.headers);
  for (const [k, v] of Object.entries(HEADERS)) headers.set(k, v);
  headers.set('Content-Type', 'video/mp4');
  headers.delete('Content-Length');   // the runtime sets it from the body
  if (a.status !== 200) return new Response(a.body, { status: a.status, headers });   // nothing to cut
  headers.set('Accept-Ranges', 'bytes');
  // No Range (or an If-Range for another version of the film): the whole file, straight from the assets.
  const ask = request.headers.get('Range');
  const ifRange = request.headers.get('If-Range');
  if (!ask || (ifRange && ifRange !== etag)) return new Response(a.body, { status: 200, headers });
  const size = Number(a.headers.get('Content-Length')) || await filmBytes(env, url, etag);
  if (!(size > 0)) return new Response(a.body, { status: 200, headers });   // the length is unknown: the whole file
  const r = range.byteRange(ask, size);
  if (r === false) {
    a.body.cancel().catch(() => {});
    headers.set('Content-Range', 'bytes */' + size);
    return new Response(null, { status: 416, headers });
  }
  if (!r) return new Response(a.body, { status: 200, headers });
  headers.set('Content-Range', 'bytes ' + r.start + '-' + r.end + '/' + size);
  if (r.start === 0 && r.end === size - 1) return new Response(a.body, { status: 206, headers });   // all of it, as it is
  const { readable, writable } = new FixedLengthStream(r.end - r.start + 1);
  copyRange(a.body, writable, r.start, r.end, size);   // runs on while the browser reads; never throws
  return new Response(readable, { status: 206, headers });
}

// The assets binding's answer has no Content-Length header (the runtime knows the length, JavaScript does not), and a
// range needs the film's length. So the worker counts the bytes once per isolate, 1 MiB per read, and keeps the
// count for that ETag. Only the number is kept: nothing made in one request is used by another.
let filmSize = null;   // { etag, bytes }
async function filmBytes(env, url, etag) {
  if (filmSize && filmSize.etag === etag) return filmSize.bytes;
  const a = await env.ASSETS.fetch(new Request(new URL(FILM, url)));
  if (a.status !== 200 || !a.body || a.headers.get('ETag') !== etag) {
    if (a.body) a.body.cancel().catch(() => {});
    return 0;
  }
  const reader = a.body.getReader({ mode: 'byob' });
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.readAtLeast(READ, new Uint8Array(READ));
      if (value) n += value.byteLength;
      if (done) break;
    }
  } catch (e) {
    reader.cancel(e).catch(() => {});
    return 0;   // the caller sends the whole file instead
  }
  filmSize = { etag, bytes: n };
  return n;
}

// Writes bytes start..end of the film's stream into `writable`, a FixedLengthStream of exactly that length.
// Reads take 1 MiB at a time, and from `start` to the end of the file the runtime pipes the rest by itself, so a
// seek costs a few dozen reads of JavaScript, not one per network chunk (the free plan gives 10 ms of CPU).
async function copyRange(body, writable, start, end, size) {
  const reader = body.getReader({ mode: 'byob' });
  const writer = writable.getWriter();
  let pos = 0;   // file offset of the next byte the reader gives
  try {
    while (pos <= end) {
      if (pos >= start && end === size - 1) {
        writer.releaseLock();
        reader.releaseLock();
        await body.pipeTo(writable);
        return;
      }
      const want = Math.min(READ, (pos < start ? start : end + 1) - pos);
      const { done, value } = await reader.readAtLeast(want, new Uint8Array(READ));
      if (done || !value || !value.byteLength) break;
      const from = pos;
      pos += value.byteLength;
      if (pos > start) await writer.write(value.subarray(Math.max(0, start - from), Math.min(value.byteLength, end + 1 - from)));
    }
    await writer.close();
    await reader.cancel();
  } catch (e) {
    // the browser went away (a seek drops the last request) or the file ended early: stop both sides quietly
    writer.abort(e).catch(() => {});
    reader.cancel(e).catch(() => {});
  }
}

function sessionOf(request) {
  const m = /(?:^|;\s*)tebyan_sid=([0-9a-f]{32})(?:;|$)/.exec(request.headers.get('Cookie') || '');
  return m ? m[1] : null;
}
function newSession() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let sid = sessionOf(request);
    const fresh = !sid;
    if (fresh) sid = newSession();
    const readOnly = request.method === 'GET' || request.method === 'HEAD';
    if (readOnly && url.pathname === '/video') return serveFilm(request, url, env);
    const isFile = readOnly && (url.pathname === '/' || /\.[A-Za-z0-9]+$/.test(url.pathname));
    let res;
    if (isFile) {
      const a = await env.ASSETS.fetch(request);
      res = new Response(a.body, a);
      for (const [k, v] of Object.entries(HEADERS)) res.headers.set(k, v);
      res.headers.set('Cache-Control', 'no-store');
    } else {
      // A first visit straight to the API: hand the new id to the simulation too, so it never makes a second cookie.
      let fwd = request;
      if (fresh) {
        const h = new Headers(request.headers);
        h.set('Cookie', (request.headers.get('Cookie') ? request.headers.get('Cookie') + '; ' : '') + SID + '=' + sid);
        fwd = new Request(request, { headers: h });
      }
      const sim = await env.SIM.get(env.SIM.idFromName(sid)).fetch(fwd);
      res = new Response(sim.body, sim);
      res.headers.set('X-Robots-Tag', HEADERS['X-Robots-Tag']);
    }
    // Night build §8: the session ends after 2 hours idle, so every answer slides the cookie forward.
    res.headers.append('Set-Cookie', SID + '=' + sid + '; Path=/; Max-Age=7200; HttpOnly; Secure; SameSite=Lax');
    return res;
  }
};
