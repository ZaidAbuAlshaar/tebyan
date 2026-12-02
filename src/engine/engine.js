/* Tebyan engine v0.1
   Counts only: a unit census, counts of reported patients, no names, no IDs, no per-patient output.
   CommonJS port of BRIEF Appendix A. Parameters come from config/params.json. */
'use strict';

var CONFIG = require('../../config/params.json');
var M6_CONFIG = require('../../config/m6.json');

var KINDS = ['given', 'example', 'team', 'assumption', 'choice'];
var FIELDS = ['value', 'label_ar', 'source_ar', 'kind', 'range'];

// The same five-field rules for every parameter file; `name` only labels the error messages.
function validateConfig(cfg, name) {
  name = name || 'params.json';
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error(name + ': not an object');
  var keys = Object.keys(cfg);
  if (!keys.length) throw new Error(name + ': empty');
  keys.forEach(function (key) {
    var e = cfg[key];
    if (!e || typeof e !== 'object' || Array.isArray(e)) throw new Error(name + ' "' + key + '": entry is not an object');
    var f = Object.keys(e);
    FIELDS.forEach(function (n) { if (f.indexOf(n) < 0) throw new Error(name + ' "' + key + '": missing field ' + n); });
    f.forEach(function (n) { if (FIELDS.indexOf(n) < 0) throw new Error(name + ' "' + key + '": unexpected field ' + n); });
    if (KINDS.indexOf(e.kind) < 0) throw new Error(name + ' "' + key + '": bad kind ' + e.kind);
    if (!Array.isArray(e.range) || e.range.length !== 2 || !isFinite(e.range[0]) || !isFinite(e.range[1]) ||
        typeof e.range[0] !== 'number' || typeof e.range[1] !== 'number') {
      throw new Error(name + ' "' + key + '": range must be two finite numbers');
    }
    if (typeof e.value !== 'number' || !isFinite(e.value)) throw new Error(name + ' "' + key + '": value is not a finite number');
    if (!(e.range[0] <= e.value && e.value <= e.range[1])) throw new Error(name + ' "' + key + '": value outside range');
    if (typeof e.label_ar !== 'string' || !e.label_ar.trim()) throw new Error(name + ' "' + key + '": label_ar is empty');
    if (typeof e.source_ar !== 'string' || !e.source_ar.trim()) throw new Error(name + ' "' + key + '": source_ar is empty');
  });
}
validateConfig(CONFIG, 'params.json');

var PARAMS = {};
var META = Object.keys(CONFIG).map(function (key) {
  var e = CONFIG[key];
  PARAMS[key] = e.value;
  return { key: key, label: e.label_ar, src: e.source_ar, kind: e.kind, min: e.range[0], max: e.range[1] };
});

// Milestone 6 parameters live in their own file, so params.json (and the lock) never change.
function m6Values(cfg) {
  validateConfig(cfg, 'm6.json');
  var out = {};
  Object.keys(cfg).forEach(function (key) {
    if (Object.prototype.hasOwnProperty.call(CONFIG, key)) throw new Error('m6.json "' + key + '": key already in params.json');
    out[key] = cfg[key].value;
  });
  ['orCancelA', 'orCancelB', 'qCardiac', 'qNeuro', 'networkFutures'].forEach(function (key) {
    if (!Object.prototype.hasOwnProperty.call(out, key)) throw new Error('m6.json: missing ' + key);
  });
  if (!(out.orCancelA > 0 && out.orCancelB > 0)) throw new Error('m6.json: orCancelA and orCancelB must be above 0');
  if (Math.round(out.networkFutures) !== out.networkFutures) throw new Error('m6.json: networkFutures must be a whole number');
  return out;
}
var M6 = m6Values(M6_CONFIG);

// Asia/Amman: UTC+3 all year since Oct 2022, so the calendar does not depend on the machine's time zone.
var TZ_OFFSET_MIN = 180;

function clone(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

function clean(p) {
  var out = clone(PARAMS);
  for (var i = 0; i < META.length; i++) {
    var m = META[i], v = Number(p && p[m.key]);
    if (!isFinite(v)) v = PARAMS[m.key];
    out[m.key] = Math.min(m.max, Math.max(m.min, v));
  }
  if (out.edDelayMaxH < out.edDelayMinH) out.edDelayMaxH = out.edDelayMinH;
  out.capacity = Math.round(out.capacity);
  out.ratio = Math.round(out.ratio);
  out.futures = Math.round(out.futures);
  out.seed = (p && isFinite(Number(p.seed))) ? Number(p.seed) >>> 0 : PARAMS.seed;
  return out;
}

// Seeded random numbers, so the same inputs always give the same forecast.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function poisson(rng, lam) {
  if (lam <= 0) return 0;
  var L = Math.exp(-lam), k = 0, p = 1;
  do { k++; p *= rng(); } while (p > L);
  return k - 1;
}
function normal(rng) {
  var u = 1 - rng(), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function gamma(rng, k) {
  if (k < 1) return gamma(rng, 1 + k) * Math.pow(rng(), 1 / k);
  var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    var x, v;
    do { x = normal(rng); v = 1 + c * x; } while (v <= 0);
    v = v * v * v;
    var u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
function betaDraw(rng, a, b) { var x = gamma(rng, a), y = gamma(rng, b); return x / (x + y); }
function quantile(sorted, q) {
  var pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
function r1(x) { return Math.round(x * 10) / 10; }

var WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var SHIFT_HOURS = [7, 15, 23];
function pad(n) { return (n < 10 ? '0' : '') + n; }

// The next n shift starts (07:00, 15:00, 23:00) strictly after now, in Asia/Amman wall-clock time.
function shiftStarts(now, n) {
  var out = [];
  // The offset is whole hours, so flooring to a UTC hour is also flooring to a local hour.
  var ms = Math.floor(now.getTime() / 3600000) * 3600000;
  while (out.length < n) {
    ms += 3600000;
    // Read the wall clock through a shifted Date and its UTC getters, never the machine's local time.
    var d = new Date(ms + TZ_OFFSET_MIN * 60000);
    var h = d.getUTCHours();
    if (SHIFT_HOURS.indexOf(h) >= 0) {
      var e = new Date(ms + 8 * 3600000 + TZ_OFFSET_MIN * 60000);
      out.push({
        offMin: Math.round((ms - now.getTime()) / 60000),
        hour: h,
        weekday: WEEKDAYS[d.getUTCDay()],
        dmy: pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1),
        start: pad(h) + ':00',
        end: pad(e.getUTCHours()) + ':00'
      });
    }
  }
  return out;
}
function rosterFor(p, hour) { return hour === 7 ? p.rosterDay : (hour === 15 ? p.rosterEve : p.rosterNight); }

// Nurses needed for a planning bed count: ceil(min(beds, capacity) / ratio), on the one-decimal value shown.
function nursesFor(bedsShown, p) {
  var b = Math.min(bedsShown, p.capacity);
  return Math.ceil(b / p.ratio - 1e-9);
}

// Index of tonight's shift: the first shift that starts at 23:00, or -1.
function tonightIndex(shifts) {
  for (var i = 0; i < shifts.length; i++) if (shifts[i].hour === 23) return i;
  return -1;
}

var TRIAGES = ['red', 'yellow', 'green'];

// The OR lists as the engine reads them: one slot per booked operation n = 1..total, so an operation that
// arrives late never shifts the random numbers of the others. A missing slot is null.
function orSlots(lists) {
  return lists.map(function (L) {
    var ops = Array.isArray(L && L.ops) ? L.ops : [];
    var total = Math.max(0, Math.round(Number(L && L.total) || 0));
    var slots = [], k, n;
    for (k = 0; k < ops.length; k++) {
      n = Math.round(Number(ops[k] && ops[k].n));
      if (!(n >= 1)) n = k + 1;
      if (n > total) total = n;
    }
    for (k = 0; k < total; k++) slots.push(null);
    for (k = 0; k < ops.length; k++) {
      var op = ops[k] || {};
      n = Math.round(Number(op.n));
      if (!(n >= 1)) n = k + 1;
      var endMin = Number(op.endMin), qq = Number(op.q);
      if (!isFinite(endMin)) continue;
      slots[n - 1] = { endMin: endMin, q: isFinite(qq) ? Math.min(1, Math.max(0, qq)) : 0 };
    }
    var c = L ? L.cancelled : null;
    var reconciled = typeof c === 'number' && isFinite(c);
    return { slots: slots, pCancel: reconciled ? Math.min(1, Math.max(0, c / Math.max(1, total))) : null };
  });
}

/* Forecast the unit for the next 9 shifts.
   Baseline: today's census, each patient leaves with a constant hazard (mean stay = meanLosDays),
     ordinary admissions arrive as a Poisson stream (admitsPerDay). Counts only.
   Signals: each reported patient arrives with probability drawn from the ledger, Beta(a, b),
     and goes to the ICU with the probability for their triage colour.
   OR lists (milestone 6, `more`): each booked operation happens unless it is cancelled, with the cancellation
     probability drawn once per future from the OR ledger, Beta(a, b), or cancelled/total once a list is reconciled.
     An operation that happens goes to the ICU with the probability for its type and arrives when it ends.
   The baseline, the signals and the OR lists use separate random streams, so a new signal or list can only add beds.
   The OR stream exists only when there is an OR list, so without one the output is exactly milestone 5's. */
function forecast(params, signals, ledger, now, extras, more) {
  var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  var p = clean(params);
  var shifts = shiftStarts(now, 9);
  var N = p.futures, step = 30;
  var hz = 1 - Math.exp(-step / (p.meanLosDays * 1440));
  var lam = p.admitsPerDay * step / 1440;
  var meanLosMin = p.meanLosDays * 1440;
  var q = { red: p.qRed, yellow: p.qYellow, green: p.qGreen };
  var S = shifts.length, i, f, s;
  var total = [];
  for (s = 0; s < S; s++) total.push(new Float64Array(N));
  var sigs = signals || [];
  var la = ledger ? ledger.a : p.priorA, lb = ledger ? ledger.b : p.priorB;
  var ors = more && Array.isArray(more.orLists) && more.orLists.length ? orSlots(more.orLists) : null;
  var ol = more && more.orLedger;
  var oa = ol && ol.a > 0 ? Number(ol.a) : M6.orCancelA, ob = ol && ol.b > 0 ? Number(ol.b) : M6.orCancelB;
  var orAdd = ors ? new Float64Array(S) : null;
  /* Fix plan §7 item 9 (sources): where each shift's census comes from, summed over the futures. Bookkeeping only:
     no random number is added, moved or removed, so every total stays exactly as before (tests/lock.json). The
     patients in the unit now take the first `co` departure draws of each step; every patient has the same hazard,
     so this is the same process, only labelled. */
  var curSum = new Float64Array(S), baseSum = new Float64Array(S), sigSum = [];
  for (var g0 = 0; g0 < sigs.length; g0++) sigSum.push(new Float64Array(S));

  for (f = 0; f < N; f++) {
    var rb = mulberry32((p.seed + Math.imul(f + 1, 2654435761)) >>> 0);
    var c = Math.round(p.census), si = 0;
    var co = c;
    // Run until every shift is recorded, so a clock that is not on a :00/:30 mark still fills the last shift.
    for (var t = 0; si < S; t += step) {
      while (si < S && shifts[si].offMin <= t) { total[si][f] = c; curSum[si] += co; baseSum[si] += c; si++; }
      var d = 0, dc = 0;
      for (i = 0; i < c; i++) if (rb() < hz) { d++; if (i < co) dc++; }
      c = c - d + poisson(rb, lam);
      co -= dc;
    }
    if (sigs.length) {
      var rs = mulberry32(((p.seed ^ 0x9E3779B9) + Math.imul(f + 1, 40503)) >>> 0);
      var paCall = betaDraw(rs, la, lb);
      for (var g = 0; g < sigs.length; g++) {
        var sg = sigs[g];
        var pa = (sg.arrived === null || sg.arrived === undefined) ? paCall : sg.arrived / Math.max(1, sg.total);
        for (var k = 0; k < TRIAGES.length; k++) {
          var tri = TRIAGES[k], n = (sg.counts && sg.counts[tri]) || 0;
          for (var j = 0; j < n; j++) {
            var arrives = rs() < pa, icu = rs() < q[tri];
            var delay = (p.edDelayMinH + rs() * (p.edDelayMaxH - p.edDelayMinH)) * 60;
            var los = -Math.log(1 - rs()) * meanLosMin;
            if (!arrives || !icu) continue;
            var ta = (sg.atMin || 0) + (sg.etaMin || 0) + delay;
            for (s = 0; s < S; s++) {
              var at = shifts[s].offMin;
              if (at >= ta && at < ta + los) { total[s][f] += 1; sigSum[g][s] += 1; }
            }
          }
        }
      }
    }
    if (ors) {
      // A third stream, separate from the baseline and the signals (common random numbers).
      var ro = mulberry32(((p.seed ^ 0x85EBCA6B) + Math.imul(f + 1, 69069)) >>> 0);
      var pcDraw = betaDraw(ro, oa, ob);
      for (var li = 0; li < ors.length; li++) {
        var OL = ors[li];
        var pc = OL.pCancel === null ? pcDraw : OL.pCancel;
        for (var oi = 0; oi < OL.slots.length; oi++) {
          var slot = OL.slots[oi];
          var happens = ro() >= pc, u = ro(), stay = -Math.log(1 - ro()) * meanLosMin;
          if (!slot || !happens || !(u < slot.q)) continue;
          for (s = 0; s < S; s++) {
            var ot = shifts[s].offMin;
            if (ot >= slot.endMin && ot < slot.endMin + stay) { total[s][f] += 1; orAdd[s] += 1; }
          }
        }
      }
    }
  }

  var out = shifts.map(function (sh, idx) {
    var arr = Array.prototype.slice.call(total[idx]).sort(function (a, b) { return a - b; });
    var mean = 0; for (i = 0; i < arr.length; i++) mean += arr[i]; mean /= arr.length;
    var plan = r1(quantile(arr, p.level));
    // Approved extra nurses raise only that shift's roster; the bed forecast above is untouched.
    var ex = extras && typeof extras === 'object' ? extras[sh.dmy + ' ' + sh.start] : 0;
    var extra = (typeof ex === 'number' && isFinite(ex) && Math.floor(ex) === ex) ? Math.max(0, Math.min(20, ex)) : 0;
    var roster = rosterFor(p, sh.hour) + extra;
    var nurses = nursesFor(plan, p);
    var row = {
      offMin: sh.offMin, hour: sh.hour, weekday: sh.weekday, dmy: sh.dmy, start: sh.start, end: sh.end,
      p10: r1(quantile(arr, 0.1)), p50: r1(quantile(arr, 0.5)), p90: r1(quantile(arr, 0.9)),
      plan: plan, mean: r1(mean),
      overCapacity: plan > p.capacity ? r1(plan - p.capacity) : 0,
      roster: roster, staffedBeds: Math.min(p.capacity, roster * p.ratio),
      nurses: nurses, gap: nurses - roster
    };
    // Only with an OR list: the mean number of OR patients in the unit at the shift start.
    if (orAdd) row.orAdded = r1(orAdd[idx] / N);
    // Night build §4.2: the odds, read straight from the futures. New fields only; nothing above changes.
    var staffed = row.staffedBeds, staffed1 = Math.min(p.capacity, (roster + 1) * p.ratio);
    var lo = arr[0], hi = arr[arr.length - 1], counts = [], over = 0, over1 = 0, full = 0, overCap = 0;
    for (i = 0; i <= hi - lo; i++) counts.push(0);
    for (i = 0; i < arr.length; i++) {
      var b = arr[i];
      counts[b - lo]++;
      if (b > staffed) over++;
      if (b > staffed1) over1++;
      if (b >= staffed) full++;
      if (b > p.capacity) overCap++;
    }
    row.shortCount = over;
    row.pShort = share(over, N);
    row.pShortPlus1 = share(over1, N);
    row.pNoFree = share(full, N);
    row.pOverCap = share(overCap, N);
    // what the roster covers, and covers with one more nurse (the same futures, counted the other way)
    row.staffedBedsPlus1 = staffed1;
    row.pEnough = share(N - over, N);
    row.pEnoughPlus1 = share(N - over1, N);
    row.hist = { min: lo, counts: counts };
    // Fix plan addendum 1: bedOdds[k] = the share of the futures needing at least k beds (k = 1..20, [0] = null),
    // counted on the same futures and rounded as pShort, so bedOdds[staffed + 1] is pShort itself.
    row.bedOdds = bedOdds(arr, N);
    // Fix plan §7 item 9: the mean census at this shift by origin, over the same futures (one decimal, as share()).
    // A call that adds nobody in any future and shift (all counts 0, or 0 arrived) is not a source, so it changes nothing.
    var sigMeans = [], sum = baseSum[idx];
    for (var g1 = 0; g1 < sigs.length; g1++) {
      var addsAny = false;
      for (var s1 = 0; s1 < S; s1++) if (sigSum[g1][s1] > 0) { addsAny = true; break; }
      if (addsAny) sigMeans.push({ id: sigs[g1].id || null, mean: mean1(sigSum[g1][idx], N) });
      sum += sigSum[g1][idx];
    }
    if (orAdd) sum += orAdd[idx];
    row.sources = {
      current: mean1(curSum[idx], N), routine: mean1(baseSum[idx] - curSum[idx], N), signals: sigMeans,
      orList: orAdd ? mean1(orAdd[idx], N) : 0, total: mean1(sum, N), staffed: staffed
    };
    return row;
  });
  // 24 fixed futures (indices 0, 83, 166, …, 1909 for 2,000 futures): bed values per shift, for the faint paths.
  var stride = Math.floor(N / 24), paths = [];
  for (var k2 = 0; k2 < 24 && k2 * stride < N; k2++) {
    var path = [];
    for (s = 0; s < S; s++) path.push(total[s][k2 * stride]);
    paths.push(path);
  }
  var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  var result = { shifts: out, futures: N, level: p.level, ms: Math.round(t1 - t0), params: p, paths: paths };
  // The futures themselves stay in memory for re-counting (a nurse more or less), never in /state.
  Object.defineProperty(result, 'totals', { value: total, enumerable: false });
  return result;
}

// A share of the futures in percent with one decimal, rounded exactly as the reference engine does: toFixed(1) of
// count × 100 / n, so an exact half follows its binary value (241 → 12.1, 623 → 31.1). Decision 55.
function share(count, n) { return Number((count * 100 / n).toFixed(1)); }
// A mean over the futures with one decimal, rounded as share() rounds (fix plan §7 item 9, sources).
function mean1(sum, n) { return Number((sum / n).toFixed(1)); }
// The share of one shift's futures that need more beds than `staffed`: the odds of a shortfall for another roster.
function shortShare(totalsOfShift, staffed) {
  var c = 0;
  for (var i = 0; i < totalsOfShift.length; i++) if (totalsOfShift[i] > staffed) c++;
  return share(c, totalsOfShift.length);
}
// Fix plan addendum 1: for k = 1..BED_ODDS_MAX, the share of the futures with at least k patients (beds needed).
var BED_ODDS_MAX = 20;
function bedOdds(totalsOfShift, n) {
  var N = n || totalsOfShift.length, atLeast = [], k, i;
  for (k = 0; k <= BED_ODDS_MAX + 1; k++) atLeast.push(0);
  for (i = 0; i < totalsOfShift.length; i++) {
    var b = Math.max(0, Math.min(BED_ODDS_MAX, Math.floor(totalsOfShift[i])));
    atLeast[b]++;
  }
  // cumulative from the top: atLeast[k] = futures with b >= k (b above the top bed counts for every k)
  for (k = BED_ODDS_MAX - 1; k >= 0; k--) atLeast[k] += atLeast[k + 1];
  var out = [null];
  for (k = 1; k <= BED_ODDS_MAX; k++) out.push(share(atLeast[k], N));
  return out;
}

// The OR cancellation ledger: Beta(a, b) for "a booked operation is cancelled", updated with what happened.
function round6(x) { return Math.round(x * 1e6) / 1e6; }
function orLedgerInit() { return { a: M6.orCancelA, b: M6.orCancelB, lists: 0, booked: 0, cancelled: 0 }; }
function orLedgerUpdate(l, cancelled, booked) {
  return {
    a: round6(l.a + cancelled), b: round6(l.b + (booked - cancelled)),
    lists: l.lists + 1, booked: l.booked + booked, cancelled: l.cancelled + cancelled
  };
}
// Fix plan §1.3: a later correction of one list's count, from `from` to `to` cancelled (the booked count stays).
function orLedgerCorrect(l, from, to) {
  var d = to - from;
  return { a: round6(l.a + d), b: round6(l.b - d), lists: l.lists, booked: l.booked, cancelled: l.cancelled + d };
}

// The reliability ledger for ambulance pre-alerts: Beta(a, b), updated with what actually arrived.
function ledgerInit(p) { var c = clean(p); return { a: c.priorA, b: c.priorB, calls: 0, reported: 0, arrived: 0 }; }
function ledgerUpdate(l, arrived, reported) {
  return { a: l.a + arrived, b: l.b + (reported - arrived), calls: l.calls + 1, reported: l.reported + reported, arrived: l.arrived + arrived };
}
function ledgerMean(l) { return l.a / (l.a + l.b); }

module.exports = {
  PARAMS: PARAMS, META: META, CONFIG: CONFIG, KINDS: KINDS, TZ_OFFSET_MIN: TZ_OFFSET_MIN,
  M6: M6, M6_CONFIG: M6_CONFIG, validateConfig: validateConfig,
  clean: clean, forecast: forecast, shiftStarts: shiftStarts, nursesFor: nursesFor, rosterFor: rosterFor,
  tonightIndex: tonightIndex, share: share, shortShare: shortShare,
  bedOdds: bedOdds, BED_ODDS_MAX: BED_ODDS_MAX, mean1: mean1,
  ledgerInit: ledgerInit, ledgerUpdate: ledgerUpdate, ledgerMean: ledgerMean,
  orLedgerInit: orLedgerInit, orLedgerUpdate: orLedgerUpdate, orLedgerCorrect: orLedgerCorrect,
  _rng: { mulberry32: mulberry32, poisson: poisson, betaDraw: betaDraw, quantile: quantile }
};
