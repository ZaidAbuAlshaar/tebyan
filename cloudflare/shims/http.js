'use strict';
/* Stand-in for node:http's server side. On Cloudflare the Durable Object receives the requests, so
   "listening" only records the request handler (Tebyan's own api.js) under its port. */
const servers = new Map();
const later = (fn) => Promise.resolve().then(fn);

function createServer(handler) {
  const srv = {
    handler, port: null,
    once() { return srv; }, on() { return srv; }, removeListener() { return srv; },
    listen(port, host, cb) { srv.port = port; servers.set(port, srv); later(() => { if (cb) cb(); }); return srv; },
    address() { return { port: srv.port, address: '127.0.0.1', family: 'IPv4' }; },
    close(cb) { servers.delete(srv.port); later(() => { if (cb) cb(); }); return srv; },
    closeAllConnections() {}
  };
  return srv;
}
function handlerOn(port) { const s = servers.get(port); return s ? s.handler : null; }

module.exports = { createServer, handlerOn };
