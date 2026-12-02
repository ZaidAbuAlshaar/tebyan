'use strict';
/* In-memory stand-in for node:net, for the MLLP hop inside one Durable Object.
   The simulator still frames each HL7 message (VT … FS CR), the receiver still deframes, validates,
   writes the inbox before the ACK and answers AA or AR. Only the TCP socket is replaced by an
   in-memory pipe. A closed listener refuses connections (ECONNREFUSED), so the feed cut behaves
   exactly as it does on the stage laptop. */
const { EventEmitter } = require('events');

const listeners = new Map();   // port -> Server, shared by the isolate; every simulation uses its own port
const later = (fn) => Promise.resolve().then(fn);

class Socket extends EventEmitter {
  constructor() { super(); this.peer = null; this.destroyed = false; }
  write(data) {
    if (this.destroyed || !this.peer) return false;
    const peer = this.peer, copy = Buffer.from(data);
    later(() => { if (!peer.destroyed) peer.emit('data', copy); });
    return true;
  }
  end() { this.destroy(); return this; }
  destroy() {
    if (this.destroyed) return this;
    this.destroyed = true;
    const peer = this.peer;
    later(() => {
      this.emit('close');
      if (peer && !peer.destroyed) { peer.destroyed = true; peer.emit('close'); }
    });
    return this;
  }
  setTimeout() { return this; }
  setNoDelay() { return this; }
}

class Server extends EventEmitter {
  constructor(onConnection) { super(); this.onConnection = onConnection; this.port = null; this.listening = false; }
  listen(port, host, cb) {
    if (typeof host === 'function') { cb = host; }
    if (listeners.has(port)) {
      later(() => { const e = new Error('listen EADDRINUSE ' + port); e.code = 'EADDRINUSE'; this.emit('error', e); });
      return this;
    }
    this.port = port; this.listening = true;
    listeners.set(port, this);
    later(() => { if (cb) cb(); this.emit('listening'); });
    return this;
  }
  address() { return { port: this.port, address: '127.0.0.1', family: 'IPv4' }; }
  close(cb) {
    if (this.listening && listeners.get(this.port) === this) listeners.delete(this.port);
    this.listening = false;
    later(() => { if (cb) cb(); this.emit('close'); });
    return this;
  }
}

function createServer(onConnection) { return new Server(onConnection); }
function connect(opts) {
  const client = new Socket();
  later(() => {
    const srv = listeners.get(opts && opts.port);
    if (!srv || !srv.listening) {
      const e = new Error('connect ECONNREFUSED 127.0.0.1:' + (opts && opts.port)); e.code = 'ECONNREFUSED';
      client.destroyed = true;
      client.emit('error', e);
      client.emit('close');
      return;
    }
    const side = new Socket();
    side.peer = client; client.peer = side;
    srv.onConnection(side);
    client.emit('connect');
  });
  return client;
}

module.exports = { createServer, connect, createConnection: connect, Socket, Server };
