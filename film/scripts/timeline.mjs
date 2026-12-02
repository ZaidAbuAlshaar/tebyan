// Builds src/timeline-<lang>.json for the v2 film (Wed 2/12 evening): hook first, about a minute, cut to the music.
// node scripts/timeline.mjs
//
// Everything is placed from three things: the narration (film/assets/vo2/vo.json: one Gemini TTS take per language,
// cut into lines, with word times), the music (the trailer cue chosen in scripts/music-v2.json: its drop and tempo)
// and the takes' own event times (tools/film/take.js). The drop lands on «الخطر بيقفز» / «the risk jumps», exactly
// when the take shows 12% turn into 31%; the title slam lands on the bar where the music starts; the cuts snap to the
// beat; the music stops dead when the feed is cut and the end card hits the drop again.
// Every number on screen comes from the engine (the same forecast the narration test checks).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const require = createRequire(import.meta.url);
const engine = require(path.join(ROOT, 'src/engine/engine.js'));
const { CLOCK, SCRIPTED_CALL } = require(path.join(ROOT, 'tests/scenarios.js'));
const FPS = 30;
const vo = JSON.parse(fs.readFileSync(path.join(ROOT, 'film/assets/vo2/vo.json'), 'utf8'));
const i18n = { ar: JSON.parse(fs.readFileSync(path.join(ROOT, 'console/i18n/ar.json'), 'utf8')), en: JSON.parse(fs.readFileSync(path.join(ROOT, 'console/i18n/en.json'), 'utf8')) };

// The music (scripts/music-v2.json, prepared by scripts/music2.mjs): the drop is a downbeat; the bars count from it.
const MUSIC = JSON.parse(fs.readFileSync(path.join(HERE, 'music-v2.json'), 'utf8'));
const M = MUSIC.tracks[MUSIC.choice];
const P = 60 / M.bpm, BAR = 4 * P;
const PH = M.beatPhase || 0;                              // the beat grid sits PH s after the drop's hit (a pickup)
const TRACK = { file: 'audio/music-v2-mix.wav', drop: M.drop };

// The takes (tools/film/take.js): when things happen inside each, in seconds.
const TAKE = { s03: 5.0, s04: 7.6, s04Step: 0.56, s04First: 0.6, s05Play: 1.0, s06Jump: 1.5, s07: 4.5, s08aClick: 1.3, s08bApprove: 1.2, s08bAssign: 2.4, s08bConfirm: 3.6, s08cNine: 1.3, s09Click: 1.6, s10Cut: 2.4 };
const CALL_SECONDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'console/audio/calls.json'), 'utf8')).calls[0];

// The engine's numbers (the narration test pins the same values against the words the voice says).
const before = engine.forecast({}, [], null, CLOCK, {});
const after = engine.forecast({}, [SCRIPTED_CALL], null, CLOCK, {});
const ti = engine.tonightIndex(after.shifts);
const N = { futures: after.futures, from: Math.round(before.shifts[ti].pShort), to: Math.round(after.shifts[ti].pShort), withNinth: Math.round(after.shifts[ti].pShortPlus1) };
const CALL = { red: SCRIPTED_CALL.counts.red, yellow: SCRIPTED_CALL.counts.yellow, green: SCRIPTED_CALL.counts.green, total: SCRIPTED_CALL.total, eta_min: SCRIPTED_CALL.etaMin };
const fmt = (n) => n.toLocaleString('en-US');

const TEXT = {
  ar: {
    station: 'إسعاف الدفاع المدني', to: 'مستشفى أ · العناية المركزة', fire: 'حريق', injured: (n) => `${n} مصابين`,
    red: (n) => `${n} حرجة`, yellow: (n) => `${n} متوسطة`, green: (n) => `${n} بسيط`, eta: (n) => `${n} دقيقة`,
    futures: 'ليلة محتملة', morning: 'خطر النقص · الصبح', afterCall: 'بعد نداء الإسعاف', ninth: 'مع ممرض تاسع', yes: 'موافقة',
    names: 'لا أسماء', voice: 'لا صوت',
    note: 'محاكاة: بيانات ومرضى وهميون · الأصوات مولّدة بالذكاء الاصطناعي (Gemini TTS)',
    credit: `موسيقى: ⁨${M.title} · ${M.artist} · Pixabay⁩`
  },
  en: {
    station: 'Civil Defence ambulance', to: 'Hospital A · ICU', fire: 'FIRE', injured: (n) => `${n} injured`,
    red: (n) => `${n} critical`, yellow: (n) => `${n} moderate`, green: (n) => `${n} minor`, eta: (n) => `${n} min`,
    futures: 'possible nights', morning: 'shortfall risk · this morning', afterCall: 'after the ambulance call', ninth: 'with a ninth nurse', yes: 'approved',
    names: 'no names', voice: 'no voice',
    note: 'Simulation: fictional data and patients · AI-generated voices (Gemini TTS)',
    credit: `Music "${M.title}" by ${M.artist} (Pixabay)`
  }
};

const fr = (s) => Math.round(s * FPS);

for (const lang of ['ar', 'en']) {
  const X = TEXT[lang];
  const T_ = (k) => i18n[lang][k];
  const L = (n) => vo.lines.find((l) => l.lang === lang && l.shot === n);
  const K = vo.keys[lang];
  const call = vo.calls[lang];
  const at = {};
  const sp0 = (n) => at[n] + L(n).speech[0], sp1 = (n) => at[n] + L(n).speech[1];
  const key = (k) => at[K[k].line] + K[k].t;

  // ---- the cold open: the radio call, then the title slam on the bar where the music starts ----
  const RADIO_AT = 0.15;
  const T = RADIO_AT + call.speechEnd + 0.32;
  const G = 0.3;
  const pre = (title, gaps) => {
    let c = T + title + gaps[0];
    for (const n of ['01', '02', '03', '04', '05']) { at[n] = c - L(n).speech[0]; c = sp1(n) + gaps[Number(n)]; }
    at['06'] = c - L('06').speech[0];
    return key('drop');
  };
  // the title and the gaps stretch or shrink so the title slam lands on the music's grid, a whole number of half bars
  // before the downbeat after the drop (beat 1 or 3); of the nearest fits, the first whose title shot reads
  // (1.2-2.2 s) wins, else the one nearest 1.6 s
  const UNIT = BAR / 2;
  const fit = (units) => {
    let title = 1.35, gaps = [0.12, G, G, G, G, G];
    let D = pre(title, gaps);
    const delta = units * UNIT - PH - (D - T);
    title += delta / 2;
    gaps = gaps.map((g) => Math.max(0.1, g + delta / 2 / 6));
    D = pre(title, gaps);
    title += units * UNIT - PH - (D - T);                 // what the gap floor kept goes to the title
    return { units, title, gaps };
  };
  const natural = (pre(1.35, [0.12, G, G, G, G, G]) - T + PH) / UNIT;
  const fits = [Math.round(natural), Math.ceil(natural), Math.floor(natural), Math.ceil(natural) + 1].map(fit);
  const F = fits.find((x) => x.title >= 1.2 && x.title <= 2.2) || fits.reduce((a, b) => (Math.abs(a.title - 1.6) <= Math.abs(b.title - 1.6) ? a : b));
  const D = pre(F.title, F.gaps);
  const units2 = (D - T + PH) / UNIT;
  if (Math.abs(units2 - Math.round(units2)) > 0.01) throw new Error(lang + ': title not on a half bar ' + units2);

  // ---- after the drop ----
  let c = sp1('06') + 0.42;
  for (const n of ['07', '08', '09', '10', '11']) { at[n] = c - L(n).speech[0]; c = sp1(n) + (n === '09' ? 0.42 : G); }
  const B0 = D + PH;                                     // a downbeat of the music's grid
  const beatAfter = (t) => B0 + Math.ceil((t - B0) / P - 1e-6) * P;
  const beatNear = (t, win = 0.22) => { const b = B0 + Math.round((t - B0) / P) * P; return Math.abs(b - t) <= win ? b : t; };
  const E = beatAfter(sp1('11') + 0.55);                 // the end card, on a beat
  at['12'] = E + 0.06 - L('12').speech[0];
  const total = fr(sp1('12') + 2.7);
  const stop = key('stop');                              // the feed is cut: the music stops dead until the end card

  // ---- shots (seconds), cut on the beat ----
  const cut = (n) => beatNear(sp0(n) - 0.08);
  const ch = (n, i) => at[n] + L(n).chunks[Math.min(i, L(n).chunks.length - 1)][0];
  const l5 = L('05').chunks.length;
  const emsB = beatNear(ch('05', 1) - 0.06), emsC = beatNear(ch('05', l5 >= 4 ? 2 : 2) - 0.06);
  const radio = CALL_SECONDS[lang].duration, radioEnd = TAKE.s05Play + radio;
  const mgmt = beatNear(key('mgmt') - 0.08);
  const shots = [];
  // take lengths in frames (tools/film/take.js); s05 follows the call's length in this language
  const LEN = { s03: 150, s04: 228, s05: fr(TAKE.s05Play + radio + 6.8), s06: 240, s07: 135, s08a: 120, s08b: 165, s08c: 165, s09: 144, s10: 198 };
  // a shot with a take: `at` is the film frame where the take's frame `start` plays; tau0 is the take frame on the
  // shot's first frame (negative: the take holds its first frame until then)
  const shot = (id, a, b, extra) => {
    const s = { id, from: fr(a), dur: fr(b) - fr(a) };
    if (extra) { s.take = extra.take; s.tau0 = s.from - extra.at + (extra.start || 0); s.len = LEN[extra.take]; }
    shots.push(s);
  };
  shot('cold', 0, T);
  shot('title', T, cut('01'));
  shot('tonight', cut('01'), cut('02'), { take: 's03', at: fr(cut('01')) });
  shot('roster', cut('02'), cut('03'), { take: 's03', at: fr(cut('01')) });
  shot('futures', cut('03'), cut('04'), { take: 's04', at: fr(cut('03') - 0.25) });
  shot('twelve', cut('04'), cut('05'), { take: 's03', at: fr(cut('01')) });
  // EMS: three moments of one take, jump-cut: the words arriving, the counts sent, the HL7 rows acknowledged
  shot('emsA', cut('05'), emsB, { take: 's05', at: fr(cut('05')), start: fr(TAKE.s05Play + radio * 0.38) });
  shot('emsB', emsB, emsC, { take: 's05', at: fr(emsB), start: fr(radioEnd + 1.05) });
  shot('emsC', emsC, cut('06'), { take: 's05', at: fr(emsC), start: fr(radioEnd + 2.75) });
  shot('jump', cut('06'), cut('07'), { take: 's06', at: fr(D - TAKE.s06Jump) });
  shot('why', cut('07'), cut('08'), { take: 's07', at: fr(cut('07') - 0.3) });
  shot('ask', cut('08'), mgmt, { take: 's08a', at: fr(key('ninth') - TAKE.s08aClick) });
  shot('approve', mgmt, cut('09'), { take: 's08b', at: fr(key('approve') - TAKE.s08bApprove) });
  shot('nine', cut('09'), cut('10'), { take: 's08c', at: fr(key('n9') - TAKE.s08cNine) });
  shot('network', cut('10'), cut('11'), { take: 's09', at: fr(key('yes') - TAKE.s09Click) });
  shot('cut', cut('11'), E, { take: 's10', at: fr(stop - TAKE.s10Cut) });
  shot('end', E, total / FPS);
  shots[shots.length - 1].dur = total - shots[shots.length - 1].from;

  // ---- events the picture and the sound share (frames) ----
  const ev = {
    radio: fr(RADIO_AT), title: fr(T), drop: fr(D), end: fr(E), stop: fr(stop),
    n2000: fr(key('n2000')), n12: fr(key('n12')), n31: fr(key('n31')), ninth: fr(key('ninth')), approve: fr(key('approve')),
    n9: fr(key('n9')), bed: fr(key('bed')), transfer: fr(key('transfer')), yes: fr(key('yes')),
    l2: fr(sp0('02')), l6: fr(sp0('06')), names: fr(ch('05', l5 >= 4 ? 2 : 2)), voice: fr(at['05'] + L('05').words.slice(-1)[0].s),
    assign: fr(key('approve') - TAKE.s08bApprove + TAKE.s08bAssign)
  };
  const ck = call.keys;
  const cold = [
    { at: fr(RADIO_AT + ck.station), kind: 'station', text: X.station, sub: X.to },
    { at: fr(RADIO_AT + ck.fire), kind: 'fire', text: X.fire },
    { at: fr(RADIO_AT + ck.six), kind: 'count', text: X.injured(CALL.total) },
    { at: fr(RADIO_AT + ck.red), kind: 'red', text: X.red(CALL.red) },
    { at: fr(RADIO_AT + ck.yellow), kind: 'yellow', text: X.yellow(CALL.yellow) },
    { at: fr(RADIO_AT + ck.green), kind: 'green', text: X.green(CALL.green) },
    { at: fr(RADIO_AT + ck.eta), kind: 'eta', text: X.eta(CALL.eta_min) }
  ];
  const kin = [
    { id: 'n2000', at: ev.n2000, value: N.futures, text: fmt(N.futures), sub: X.futures, tone: 'teal' },
    { id: 'n12', at: ev.n12, text: N.from + '%', sub: X.morning, tone: 'stable' },
    { id: 'n31', at: ev.n31, text: N.to + '%', sub: X.afterCall, tone: 'critical' },
    { id: 'n9', at: ev.n9, text: N.withNinth + '%', sub: X.ninth, tone: 'stable' },
    { id: 'yes', at: ev.yes, text: '✓', sub: X.yes, tone: 'teal' }
  ];

  // ---- narration and captions ----
  const lines = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const voice = lines.map((n) => ({ n, file: L(n).file.replace(/^film\/public\//, ''), from: fr(at[n]), dur: Math.ceil(L(n).duration * FPS), speech: [fr(sp0(n)), fr(sp1(n))] }));
  const caps = lines.filter((n) => n !== '12').flatMap((n) => L(n).captions.map((c, i, all) => ({
    line: n, from: fr(at[n] + c.from), to: fr(i + 1 < all.length ? at[n] + all[i + 1].from : at[n] + c.to + 0.25), text: c.text })));
  const endWords = L('12').captions.map((c) => ({ at: fr(at['12'] + c.from), text: c.text }));

  // ---- music: the track's own build from the title slam, its drop on D, a dead stop when the feed is cut, and the
  // end card hits the drop again; faded at the end ----
  const lead = TRACK.drop - (D - T);                     // the track position under the title slam
  const segs = lead >= 0 ? [{ from: fr(T), to: fr(E), track: lead }] : [{ from: fr(T - lead), to: fr(E), track: 0 }];
  segs.push({ from: fr(E), track: TRACK.drop });
  const music = { file: TRACK.file, segs, drop: fr(D), stop: [fr(stop), fr(E)], fade: [total - fr(2.4), total], bpm: M.bpm, beat: P };

  // ---- sound effects [frame, file, volume] ----
  const sfx = [];
  const fx = (t, f, v) => { if (t >= 0) sfx.push([Math.round(t), f, v]); };
  cold.forEach((w, i) => fx(w.at - 1, w.kind === 'fire' ? 'sfx/impact.wav' : w.kind === 'station' ? 'sfx/tick-2.wav' : `sfx/pop-${(i % 3) + 1}.wav`, w.kind === 'fire' ? 0.32 : 0.3));
  fx(fr(T - 2.0), 'sfx/riser.wav', 0.28);
  fx(fr(T) - 2, 'sfx/hit.wav', 0.55);
  shots.slice(2).forEach((s, i) => { if (!['roster', 'emsB', 'emsC', 'approve', 'end', 'jump'].includes(s.id)) fx(s.from - 4, `sfx/whoosh-hard-${(i % 3) + 1}.wav`, 0.2); else if (s.id !== 'end' && s.id !== 'jump') fx(s.from - 3, `sfx/swish-${(i % 3) + 1}.wav`, 0.26); });
  for (let i = 0; i < 9; i++) fx(ev.n2000 + i * 2, `sfx/tick-${(i % 3) + 1}.wav`, 0.3);
  fx(ev.n2000 + 18, 'sfx/pop-2.wav', 0.3);
  fx(ev.n12 - 1, 'sfx/pop-1.wav', 0.3);
  fx(fr(D - 2.0), 'sfx/riser.wav', 0.22);                // the cue has its own swell into the drop
  fx(fr(D) - 1, 'sfx/impact.wav', 0.6);
  fx(ev.n31 - 2, 'sfx/hit.wav', 0.34);
  fx(fr(key('ninth')) - 1, 'sfx/press.wav', 0.5);
  fx(ev.approve - 1, 'sfx/press.wav', 0.5);
  fx(ev.assign - 1, 'sfx/press.wav', 0.4);
  fx(ev.n9 - 1, 'sfx/chime.wav', 0.42);
  fx(ev.yes - 1, 'sfx/press.wav', 0.5);
  fx(ev.yes + 3, 'sfx/toast.wav', 0.35);
  fx(ev.names - 1, 'sfx/pop-3.wav', 0.25);
  fx(ev.voice - 1, 'sfx/pop-1.wav', 0.25);
  fx(fr(stop) - 1, 'sfx/glitch.wav', 0.5);
  fx(fr(E) - 4, 'sfx/whoosh-hard-3.wav', 0.3);
  fx(fr(E) - 1, 'sfx/hit.wav', 0.6);
  endWords.forEach((w, i) => { if (i) fx(w.at - 1, `sfx/pop-${(i % 3) + 1}.wav`, 0.28); });

  const out = {
    lang, fps: FPS, total, version: 2, numbers: N, call: { red: CALL.red, yellow: CALL.yellow, green: CALL.green, eta: CALL.eta_min },
    shots, ev, cold, kin, voice, caps, endWords, music, sfx,
    radio: { file: call.file, from: fr(RADIO_AT), dur: Math.ceil(call.duration * FPS) },
    end: { name: T_('app.name'), line: T_('story.end'), note: X.note, credit: X.credit },
    badge: T_('sim.badge'), labels: { names: X.names, voice: X.voice }
  };
  fs.writeFileSync(path.join(HERE, '..', 'src', 'timeline-' + lang + '.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(lang, 'music', MUSIC.choice, M.title, '| total', (total / FPS).toFixed(2), 's | title', T.toFixed(2), '| drop', D.toFixed(2), '(' + Math.round((D - T + PH) / UNIT) / 2 + ' bars to the downbeat, track from ' + lead.toFixed(2) + ' s) | stop', stop.toFixed(2), '| end card', E.toFixed(2));
  console.log('   ', shots.map((s) => s.id + ' ' + (s.dur / FPS).toFixed(2)).join(' | '));
  console.log('    numbers', JSON.stringify(N));
}
