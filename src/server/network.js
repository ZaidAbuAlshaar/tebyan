'use strict';
/* The hospital network for the bed manager (milestone 6). Counts only.
   For each hospital: free staffed beds now and at the next three 07:00 shift starts.
     free = staffed beds − ceil(P80)            (now: staffed beds − patients now)
   A is this ICU: its numbers are the main 2,000-future forecast, so they always match the ICU screen.
   B–F are fictional hospitals from config/network.json; each runs the same engine with its own numbers. */
const engine = require('../engine/engine.js');
const CONFIG = require('../../config/network.json');
const { amman, bedsAr, minutesAr, bedsEn, minutesEn, weekdayEn } = require('./text.js');

// room: 2 free or more · tight: 0 or 1 · short: below 0. The rule text says the same numbers.
const ROOM_MIN = 2;
const BANDS = [
  { key: 'room', label_ar: 'متسع', rule_ar: 'سريران فارغان أو أكثر', label_en: 'Room', rule_en: 'two free beds or more' },
  { key: 'tight', label_ar: 'ضيق', rule_ar: 'صفر أو سرير واحد', label_en: 'Tight', rule_en: 'zero or one free bed' },
  { key: 'short', label_ar: 'عجز', rule_ar: 'أقل من صفر', label_en: 'Short', rule_en: 'below zero' }
];
const HORIZON_KEYS = ['h24', 'h48', 'h72'];
const HORIZON_LABELS = { now: 'الآن', h24: 'بعد 24 ساعة', h48: 'بعد 48 ساعة', h72: 'بعد 72 ساعة' };
const HORIZON_LABELS_EN = { now: 'Now', h24: 'In 24 hours', h48: 'In 48 hours', h72: 'In 72 hours' };
const NOTE_AR = 'توجيه الإسعاف إلى المستشفى المناسب قبل أن يغادر موقع الحادث هدف يحتاج الدفاع المدني، ولم يُبنَ.';
const NOTE_EN = 'Telling the ambulance where to go before it leaves the scene is a goal that needs Civil Defence, and is not built.';
const NUM_FIELDS = ['capacity', 'ratio', 'rosterDay', 'rosterEve', 'rosterNight', 'census', 'admitsPerDay', 'meanLosDays', 'seed'];
const INT_FIELDS = ['capacity', 'ratio', 'rosterDay', 'rosterEve', 'rosterNight', 'census', 'seed'];
const SELF_KEYS = ['id', 'name_ar', 'self', 'note_ar', 'travel_min', 'kind', 'source_ar'];
const OTHER_KEYS = ['id', 'name_ar', 'self', 'travel_min'].concat(NUM_FIELDS, ['kind', 'source_ar']);
const LABELS = { travel_min: 'مدة النقل من هذه العناية (دقيقة)', census: 'مرضى العناية في بداية العرض' };
const ARABIC = /[؀-ۿ]/;

function metaOf(key) { return engine.META.find((m) => m.key === key); }
function labelOf(key) { return LABELS[key] || metaOf(key).label; }

// Checked when the server starts: a broken file stops it with a clear message instead of showing wrong numbers.
function validateNetwork(cfg) {
  const bad = (m) => { throw new Error('network.json: ' + m); };
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) bad('not an object');
  if (Object.keys(cfg).length !== 1 || !Array.isArray(cfg.hospitals)) bad('must hold exactly one key, "hospitals", an array');
  const list = cfg.hospitals;
  if (list.length < 2 || list.length > 26) bad('needs 2 to 26 hospitals');
  const ids = new Set();
  let selfs = 0;
  list.forEach((h, i) => {
    const at = 'hospital ' + (i + 1) + ': ';
    if (!h || typeof h !== 'object' || Array.isArray(h)) bad(at + 'not an object');
    if (typeof h.self !== 'boolean') bad(at + '"self" must be true or false');
    const want = h.self ? SELF_KEYS : OTHER_KEYS;
    Object.keys(h).forEach((k) => { if (want.indexOf(k) < 0) bad(at + 'unexpected field ' + k); });
    want.forEach((k) => { if (!Object.prototype.hasOwnProperty.call(h, k)) bad(at + 'missing field ' + k); });
    if (typeof h.id !== 'string' || !/^[A-Z]$/.test(h.id) || ids.has(h.id)) bad(at + 'id must be one unique capital letter');
    ids.add(h.id);
    for (const k of ['name_ar', 'source_ar'].concat(h.self ? ['note_ar'] : [])) {
      if (typeof h[k] !== 'string' || !h[k].trim() || !ARABIC.test(h[k])) bad(at + k + ' must be Arabic text');
    }
    if (engine.KINDS.indexOf(h.kind) < 0) bad(at + 'bad kind ' + h.kind);
    if (!Number.isInteger(h.travel_min) || h.travel_min < 0 || h.travel_min > 240) bad(at + 'travel_min must be a whole number from 0 to 240');
    if (h.self) { selfs++; if (h.travel_min !== 0) bad(at + 'this ICU has travel_min 0'); return; }
    if (h.travel_min < 1) bad(at + 'another hospital is at least 1 minute away');
    NUM_FIELDS.forEach((k) => {
      const m = metaOf(k), v = h[k];
      if (typeof v !== 'number' || !isFinite(v)) bad(at + k + ' is not a number');
      if (INT_FIELDS.indexOf(k) >= 0 && !Number.isInteger(v)) bad(at + k + ' must be a whole number');
      if (v < m.min || v > m.max) bad(at + k + ' outside the params.json range ' + m.min + '..' + m.max);
    });
  });
  if (selfs !== 1) bad('exactly one hospital must be this ICU (self: true)');
}
validateNetwork(CONFIG);

function bandOf(free) { return free >= ROOM_MIN ? 'room' : (free >= 0 ? 'tight' : 'short'); }
// P80 is shown with one decimal; a bed is a whole bed.
function bedsNeeded(p80) { return Math.ceil(p80 - 1e-9); }
/* A horizon's free staffed beds. Night build §4.2 adds the spread: free beds when the need is at P10 (the
   roomy end), P50 and P80 (the planning level, as before), and the probability that no staffed bed is free.
   `row` is the engine's shift row; for "now" there is none, because today's census is known. */
function cell(key, staffed, p80, row) {
  const free = staffed - bedsNeeded(p80);
  const c = { key, free, band: bandOf(free), p80, staffed_beds: staffed };
  if (row) {
    c.free_p10 = staffed - bedsNeeded(row.p10);
    c.free_p50 = staffed - bedsNeeded(row.p50);
    c.free_p80 = free;
    c.p_no_free = row.pNoFree;
  } else {
    c.free_p10 = free; c.free_p50 = free; c.free_p80 = free;
    c.p_no_free = free <= 0 ? 100 : 0;
  }
  return c;
}
// The roster of the shift that contains the clock: 07:00–15:00 → day, 15:00–23:00 → evening, else night.
function nowShiftHour(clock) {
  const h = amman(clock).hour;
  return h >= 23 || h < 7 ? 23 : (h >= 15 ? 15 : 7);
}
// The first, second and third 07:00 shift starts in the 9-shift horizon.
function horizonIndexes(shifts) {
  const out = [];
  shifts.forEach((s, i) => { if (s.hour === 7 && out.length < HORIZON_KEYS.length) out.push(i); });
  return out;
}

/* main: the main engine result (this ICU), censusNow: this ICU's patients now,
   censusIn: patients each other hospital has received by approved transfer, futures: per other hospital. */
function compute({ main, censusNow, clock, censusIn, futures }) {
  const t0 = performance.now();
  const idx = horizonIndexes(main.shifts);
  const nowHour = nowShiftHour(clock);
  const horizons = [{ key: 'now', label_ar: HORIZON_LABELS.now, label_en: HORIZON_LABELS_EN.now, shift_key: null, shift_label_ar: null, shift_label_en: null }].concat(idx.map((i, k) => {
    const s = main.shifts[i];
    return {
      key: HORIZON_KEYS[k], label_ar: HORIZON_LABELS[HORIZON_KEYS[k]], label_en: HORIZON_LABELS_EN[HORIZON_KEYS[k]],
      shift_key: s.dmy + ' ' + s.start, shift_label_ar: s.weekday + ' ' + s.dmy + ' · ' + s.start, shift_label_en: weekdayEn(s.weekday) + ' ' + s.dmy + ' · ' + s.start
    };
  }));
  const hospitals = CONFIG.hospitals.map((h) => {
    let p, r, census;
    if (h.self) {
      p = main.params; r = main; census = censusNow;
    } else {
      census = h.census + ((censusIn && censusIn[h.id]) || 0);
      r = engine.forecast({
        capacity: h.capacity, ratio: h.ratio, rosterDay: h.rosterDay, rosterEve: h.rosterEve, rosterNight: h.rosterNight,
        census, admitsPerDay: h.admitsPerDay, meanLosDays: h.meanLosDays, futures, seed: h.seed
      }, [], null, clock, null);
      p = r.params;
    }
    const staffedNow = Math.min(p.capacity, engine.rosterFor(p, nowHour) * p.ratio);
    // "now" is known, not forecast: every quantile of today's census is the census itself.
    const cells = [cell('now', staffedNow, census)];
    idx.forEach((i, k) => { const s = r.shifts[i]; cells.push(cell(HORIZON_KEYS[k], s.staffedBeds, s.plan, s)); });
    const assumptions = [{ key: 'travel_min', label_ar: labelOf('travel_min'), value: h.travel_min }].concat(NUM_FIELDS.map((k) => ({
      // This ICU shows the session's settings (units and rosters can change per session), and the demo's starting census.
      key: k, label_ar: labelOf(k), value: h.self ? (k === 'census' ? engine.PARAMS.census : p[k]) : h[k]
    })));
    return {
      id: h.id, name_ar: h.name_ar, name_en: 'Hospital ' + h.id, self: h.self, note_ar: h.self ? h.note_ar : null, note_en: h.self ? 'This ICU' : null,
      travel_min: h.travel_min, capacity: p.capacity, census_now: census, kind: h.kind, source_ar: h.source_ar,
      source_en: h.self ? 'This ICU: its numbers are the same forecast as on the ICU screen.' : 'A fictional hospital for the demo. Every number is an assumption.',
      cells, assumptions
    };
  });
  return {
    futures, ms: Math.round(performance.now() - t0), horizons,
    bands: BANDS.map((b) => Object.assign({}, b)), hospitals, note_ar: NOTE_AR, note_en: NOTE_EN
  };
}

function cellOf(h, key) { return h.cells.find((c) => c.key === key); }

/* If this ICU has no free staffed bed now or after 24 hours (min ≤ 0), suggest moving one patient to the nearest
   hospital that is "room" both now and after 24 hours (ties by id). Otherwise, or if none qualifies, null.
   A suggestion is only that: nothing moves without a yes. */
function suggest(hospitals) {
  const self = hospitals.find((h) => h.self);
  if (!self) return null;
  const fNow = cellOf(self, 'now').free;
  const h24 = cellOf(self, 'h24');
  if (!h24) return null;
  const f24 = h24.free;
  if (Math.min(fNow, f24) > 0) return null;
  const horizon = f24 < fNow ? 'h24' : 'now';
  const f = horizon === 'h24' ? f24 : fNow;
  const target = hospitals
    .filter((h) => !h.self && cellOf(h, 'now').band === 'room' && cellOf(h, 'h24') && cellOf(h, 'h24').band === 'room')
    .sort((x, y) => (x.travel_min - y.travel_min) || (x.id < y.id ? -1 : (x.id > y.id ? 1 : 0)))[0];
  if (!target) return null;
  const when = HORIZON_LABELS[horizon];
  const lead = f === 0
    ? 'لا سرير فارغًا مع ممرض في هذه العناية ' + when + ' (0)'
    : 'ينقص هذه العناية ' + bedsAr(-f) + ' مع ممرض ' + when + ' (' + f + ')';
  const reason = lead + '، ولدى ' + target.name_ar + ' مكان الآن (' + cellOf(target, 'now').free + ') وبعد 24 ساعة (' +
    cellOf(target, 'h24').free + ')، ويبعد ' + minutesAr(target.travel_min) + '.';
  const whenEn = HORIZON_LABELS_EN[horizon].toLowerCase();
  const leadEn = f === 0 ? 'This ICU has no free staffed bed ' + whenEn + ' (0)' : 'This ICU is short of ' + bedsEn(-f) + ' with a nurse ' + whenEn + ' (' + f + ')';
  const reasonEn = leadEn + ', and Hospital ' + target.id + ' has room now (' + cellOf(target, 'now').free + ') and in 24 hours (' +
    cellOf(target, 'h24').free + '), ' + minutesEn(target.travel_min) + ' away.';
  return {
    from: self.id, to: target.id, to_name_ar: target.name_ar, to_name_en: 'Hospital ' + target.id, count: 1, travel_min: target.travel_min,
    horizon, reason_ar: reason, reason_en: reasonEn
  };
}

module.exports = { CONFIG, BANDS, ROOM_MIN, NOTE_AR, validateNetwork, bandOf, compute, suggest, nowShiftHour, horizonIndexes };
