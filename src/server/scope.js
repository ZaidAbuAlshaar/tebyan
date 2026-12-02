'use strict';
/* GET /state per role (fix plan §2.2, work contract §3.3). Pure: scope(snapshot, role, extra) → payload.
   - Every signed-in payload has the FRAME (version, mode, role, clock and its labels, times, hospital); a session with
     no role gets the FRAME only.
   - Then the role's own keys, from config/rbac.json → state. A key is copied only when the snapshot (or `extra`,
     the views made outside the engine's state: users, audit, health, hospitals) has it, so a field that does not
     exist yet is simply absent, and a new snapshot field reaches no role until it is listed.
   - Civil Defence gets its calls, their acknowledgements and the scenario time: each signal is cut down to the
     fields in state.ems_signal_fields (no arrivals), and `receiver` says only whether the hospital takes calls. */
const rbac = require('../../config/rbac.json');

const FRAME = rbac.state.frame.slice();
const EMS_SIGNAL = rbac.state.ems_signal_fields.slice();
const ROLES = rbac.roles.slice();
const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

// The top-level keys this role may receive besides the FRAME ([] for no role or an unknown one).
function listFor(role) { return role && ROLES.includes(role) && Array.isArray(rbac.state[role]) ? rbac.state[role].slice() : []; }
function keysFor(role) { return FRAME.concat(listFor(role).filter((k) => !FRAME.includes(k))); }
function wants(role, key) { return keysFor(role).includes(key); }

// Keys a role may need that the snapshot does not carry under that name.
const DERIVED = {
  receiver: (snap) => ({ accepting: !!(snap.feed && snap.feed.connected) })
};

function emsSignal(s) {
  const out = {};
  for (const k of EMS_SIGNAL) if (has(s, k)) out[k] = s[k];
  return out;
}

function frame(snap, role) {
  const out = {};
  for (const k of FRAME) {
    if (k === 'role') out.role = role || null;
    else if (has(snap, k)) out[k] = snap[k];
  }
  return out;
}

function scope(snap, role, extra) {
  const out = frame(snap, role);
  for (const k of listFor(role)) {
    if (FRAME.includes(k)) continue;
    if (has(extra, k)) out[k] = extra[k];
    else if (has(snap, k)) out[k] = snap[k];
    else if (DERIVED[k]) out[k] = DERIVED[k](snap);
  }
  if (role === 'ems' && Array.isArray(out.signals)) out.signals = out.signals.map(emsSignal);
  return out;
}

// Tests only (main.start({ testFullState: true })): the whole snapshot and every extra view, for a session with no role.
function full(snap, extra) {
  const out = Object.assign({}, snap, extra || {});
  out.role = null;
  for (const k of Object.keys(DERIVED)) if (!has(out, k)) out[k] = DERIVED[k](snap);
  return out;
}

module.exports = { scope, frame, full, wants, keysFor, listFor, FRAME, EMS_SIGNAL };
