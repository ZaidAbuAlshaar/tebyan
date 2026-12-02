'use strict';
const net = require('net');

const VT = 0x0b, FS = 0x1c, CR = 0x0d;
const HOST = '127.0.0.1';
const MAX_FRAME = 1048576;

function frame(text) {
  return Buffer.concat([Buffer.from([VT]), Buffer.from(String(text), 'utf8'), Buffer.from([FS, CR])]);
}

class Deframer {
  constructor() { this.buf = Buffer.alloc(0); }
  push(chunk) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, chunk]) : Buffer.from(chunk);
    const out = [];
    for (;;) {
      const vt = this.buf.indexOf(VT);
      if (vt < 0) { this.buf = Buffer.alloc(0); break; }
      if (vt > 0) this.buf = this.buf.subarray(vt);
      const fs = this.buf.indexOf(FS, 1);
      if (fs < 0) {
        if (this.buf.length - 1 > MAX_FRAME) { this.buf = Buffer.alloc(0); throw new Error('frame too large'); }
        break;
      }
      if (fs + 1 >= this.buf.length) {
        if (fs > MAX_FRAME) { this.buf = Buffer.alloc(0); throw new Error('frame too large'); }
        break; // wait for the byte after FS
      }
      const end = this.buf[fs + 1] === CR ? fs + 2 : fs + 1;
      out.push(this.buf.subarray(1, fs).toString('utf8'));
      this.buf = this.buf.subarray(end);
    }
    return out;
  }
}

function listen({ port, handle }) {
  return new Promise((resolve, reject) => {
    const sockets = new Set();
    const server = net.createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
      socket.on('error', () => {});
      const d = new Deframer();
      socket.on('data', (chunk) => {
        try {
          for (const text of d.push(chunk)) socket.write(frame(handle(text)));
        } catch (e) { socket.destroy(); }
      });
    });
    server.once('error', reject);
    server.listen(port, HOST, () => {
      server.removeListener('error', reject);
      server.on('error', () => {});
      resolve({
        port: server.address().port,
        address: () => server.address().address,
        close: () => new Promise((res) => {
          server.close(() => res());
          for (const s of sockets) s.destroy();
        })
      });
    });
  });
}

function request(messages, { port, timeoutMs = 5000 } = {}) {
  return new Promise((resolve, reject) => {
    const replies = [];
    const d = new Deframer();
    let done = false, next = 0;
    const socket = net.connect({ host: HOST, port });
    const finish = (err, val) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (err) { socket.destroy(); reject(err); } else { socket.end(); resolve(val); }
    };
    const timer = setTimeout(() => {
      const e = new Error('timed out'); e.code = 'ETIMEDOUT'; finish(e);
    }, timeoutMs);
    const sendNext = () => socket.write(frame(messages[next++]));
    socket.on('connect', () => { if (!messages.length) finish(null, []); else sendNext(); });
    socket.on('data', (chunk) => {
      let texts;
      try { texts = d.push(chunk); } catch (e) { return finish(e); }
      for (const t of texts) {
        replies.push(t);
        if (replies.length === messages.length) return finish(null, replies);
        sendNext();
      }
    });
    socket.on('error', (e) => finish(e));
    socket.on('close', () => {
      const e = new Error('connection closed before all ACKs arrived'); e.code = 'ECONNRESET'; finish(e);
    });
  });
}

module.exports = { VT, FS, CR, HOST, MAX_FRAME, frame, Deframer, listen, request };
