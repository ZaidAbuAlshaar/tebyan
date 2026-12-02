'use strict';
/* System health and the hospitals list, for the platform super admin (fix plan §1.7 and §2.1; work contract §4 S2).
   Views of the snapshot plus three facts:
   - the app version, from package.json;
   - the model version: a fingerprint of the engine's own code and parameters (nothing is added to the lock);
   - the last check: console/build.json, written by tools/checkpoint.js after green tests (null when there is none).
   The engine's measured time is forecast.ms, a number (the console prints «<1 ms» under 1 ms). */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const pkg = require('../../package.json');
const engine = require('../engine/engine.js');
const network = require('../../config/network.json');

const APP_VERSION = String(pkg.version);
let modelVersion = null;
function model() {
  if (modelVersion) return modelVersion;
  const h = crypto.createHash('sha256');
  const fns = (o, prefix) => Object.keys(o).sort().forEach((k) => {
    if (typeof o[k] === 'function') h.update(prefix + k + '\n' + String(o[k]) + '\n');
  });
  fns(engine, '');
  if (engine._rng) fns(engine._rng, '_rng.');
  h.update(JSON.stringify(engine.CONFIG));
  h.update(JSON.stringify(engine.M6_CONFIG || {}));
  modelVersion = 'appendix-a.' + h.digest('hex').slice(0, 8);
  return modelVersion;
}

const int = (v) => Number.isInteger(v) && v >= 0;
// console/build.json, if it is there and well formed.
function lastCheck(consoleDir) {
  if (!consoleDir) return null;
  let b;
  try { b = JSON.parse(fs.readFileSync(path.join(consoleDir, 'build.json'), 'utf8')); } catch (e) { return null; }
  if (!b || typeof b.build_id !== 'string' || typeof b.at !== 'string' || !int(b.tests) || !int(b.pass) || !int(b.fail)) return null;
  let report = null;
  try { if (fs.statSync(path.join(consoleDir, 'test-report.txt')).isFile()) report = 'test-report.txt'; } catch (e) { report = null; }
  return { at: b.at, build_id: b.build_id, tests: b.tests, pass: b.pass, fail: b.fail, report };
}

function dataAt(snap) {
  const times = snap.times || {};
  if (has(times, 'data_at')) return times.data_at;
  return (snap.feed && snap.feed.last_message_at) || null;
}
function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

// { service: {ok}, data: {fresh, data_at}, engine: {ok, ms, futures}, app_version, model_version, last_check | null }
// opts.seen: one object per server, where the last measured run is kept, so ms stays a number while the feed is cut
// (the forecast is withheld then, and engine.ok is false: no valid forecast can be made without the feed).
function health(snap, opts) {
  const f = snap.forecast;
  const feed = snap.feed || {};
  const times = snap.times || {};
  const seen = (opts && opts.seen) || {};
  const now = f && typeof f.ms === 'number' && Number.isFinite(f.ms) ? f.ms : null;
  if (now !== null) { seen.ms = now; seen.futures = int(f.futures) ? f.futures : null; }
  const engineOk = !!(f && Array.isArray(f.shifts) && f.shifts.length === 9 && f.futures > 0 && now !== null);
  return {
    service: { ok: true },
    data: { fresh: feed.connected === true, data_at: dataAt(snap), feed_connected: feed.connected === true },
    engine: {
      ok: engineOk, ms: now !== null ? now : (typeof seen.ms === 'number' ? seen.ms : null),
      futures: f && int(f.futures) ? f.futures : (seen.futures || null), run_at: times.engine_run_at || (f && f.computed_at) || null
    },
    app_version: APP_VERSION,
    model_version: model(),
    last_check: lastCheck(opts && opts.consoleDir)
  };
}

const UNIT = { id: 'icu', name_ar: 'العناية المركزة', name_en: 'ICU' };
// The hospitals using Tebyan (config/network.json): units, data freshness, integration status. Only this hospital
// has a feed; the others are fictional and every number of theirs is an assumption.
function hospitals(snap) {
  const feed = snap.feed || {};
  const settings = snap.settings || {};
  const live = (snap.network && Array.isArray(snap.network.hospitals)) ? snap.network.hospitals : [];
  return network.hospitals.map((h) => {
    const nh = live.find((x) => x.id === h.id);
    if (h.self) {
      const unit = snap.unit || {};
      return {
        id: h.id, name_ar: h.name_ar, name_en: h.name_en || 'Hospital ' + h.id, self: true,
        units: [Object.assign({}, UNIT, {
          capacity: has(unit, 'capacity') ? unit.capacity : settings.capacity, ratio: has(unit, 'ratio') ? unit.ratio : settings.ratio,
          roster: { day: settings.rosterDay, eve: settings.rosterEve, night: settings.rosterNight },
          census_now: snap.census ? snap.census.now : null
        })],
        data: { kind: 'live', fresh: feed.connected === true, data_at: dataAt(snap) },
        integration: feed.connected === true
          ? { status: 'connected', status_ar: 'متصل · HL7 عبر MLLP (محاكاة)', status_en: 'Connected · HL7 over MLLP (simulation)', message_at: feed.last_message_at || null }
          : { status: 'cut', status_ar: 'مقطوع · لا تصل رسائل حكيم', status_en: 'Cut · no Hakeem messages arrive', message_at: feed.last_message_at || null }
      };
    }
    return {
      id: h.id, name_ar: h.name_ar, name_en: h.name_en || 'Hospital ' + h.id, self: false,
      units: [Object.assign({}, UNIT, {
        capacity: h.capacity, ratio: h.ratio, roster: { day: h.rosterDay, eve: h.rosterEve, night: h.rosterNight },
        census_now: nh && Number.isInteger(nh.census_now) ? nh.census_now : h.census
      })],
      data: { kind: 'assumption', fresh: null, data_at: null },
      integration: { status: 'demo', status_ar: 'مستشفى وهمي للعرض: لا تكامل حقيقي، وكل أرقامه افتراض', status_en: 'A fictional hospital for the demo: no real integration; every number is an assumption', message_at: null }
    };
  });
}

module.exports = { health, hospitals, lastCheck, model, APP_VERSION };
