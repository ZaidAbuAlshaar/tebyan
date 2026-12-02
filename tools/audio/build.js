'use strict';
/* Builds the radio calls, the hospital desk replies and the film narration with Piper and ffmpeg. Build time only.
   Usage:
     node tools/audio/build.js          everything below, then the tables in docs/AUDIO.md
     node tools/audio/build.js calls    console/audio/call-<n>-<ar|en>.mp3, desk-<ar|en>-<a|b>.mp3, calls.json
     node tools/audio/build.js vo       film/assets/vo/<ar|en>/<shot>.wav and vo.json
     node tools/audio/build.js takes    replaces ONLY the Arabic calls and desk replies with recorded Gemini TTS takes from
                                        tools/audio/takes/ (ar-call-<n>.wav + .words.json, ar-desk-<a|b>.wav + .words.json),
                                        through the same radio chain; patches calls.json and the Arabic rows in docs/AUDIO.md.
                                        Piper is not used and no English file or entry is touched.
     node tools/audio/build.js ipa      prints what eSpeak makes of every phrase and line (no output files)
   Needs: node tools/audio/fetch.js first (Piper and the voices in .build/), ffmpeg on this PC.
   Piper's voices are stochastic, so a rebuild sounds slightly different and its timings move a little. */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const C = require('./config.js');
const AR = require('./arabic.js');

const SR = C.SR_OUT;
const PUNCT_END = /[\u060C\u061B\u061F.,:;!?]$/;

// ---------- processes ----------
function run(cmd, args, opts) {
  const r = spawnSync(cmd, args, Object.assign({ cwd: C.WORK, maxBuffer: 1 << 28, windowsHide: true }, opts || {}));
  if (r.error) throw r.error;
  if (r.status !== 0) {
    throw new Error(path.basename(cmd) + ' exited ' + r.status + ': ' + String(r.stderr || '').slice(-1500));
  }
  return r;
}
function ff(args) { return run(C.FFMPEG, ['-hide_banner', '-nostdin', '-y'].concat(args)); }
const F32_IN = (sr) => ['-f', 'f32le', '-ar', String(sr), '-ac', '1'];

// ---------- audio buffers ----------
function readWav16(file) {
  const b = fs.readFileSync(file);
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not a WAV: ' + file);
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4);
    let size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { tag: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') { size = Math.min(size, b.length - p - 8); data = b.subarray(p + 8, p + 8 + size); }
    p += 8 + size + (size & 1);
  }
  if (!fmt || !data || fmt.tag !== 1 || fmt.bits !== 16 || fmt.ch !== 1) throw new Error('unexpected WAV format: ' + file);
  const x = new Float32Array(data.length >> 1);
  for (let i = 0; i < x.length; i++) x[i] = data.readInt16LE(i * 2) / 32768;
  return { sr: fmt.sr, x };
}
function writeF32(file, x) { fs.writeFileSync(file, Buffer.from(x.buffer, x.byteOffset, x.byteLength)); }
function toF32(buf) { return new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + (buf.byteLength & ~3))); }
function readF32(file) { return toF32(fs.readFileSync(file)); }
function concat(parts) {
  const n = parts.reduce((s, p) => s + p.length, 0), out = new Float32Array(n);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function fade(x, sr, ms) {
  const n = Math.min(Math.round(sr * ms / 1000), x.length >> 1);
  for (let i = 0; i < n; i++) { const g = i / n; x[i] *= g; x[x.length - 1 - i] *= g; }
  return x;
}
function peakOf(x) { let m = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; }
function rmsOf(x, a, b) { a = a || 0; b = b || x.length; let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return Math.sqrt(e / Math.max(1, b - a)); }
// Short-time energy in 10 ms windows, 5 ms hop (dBFS).
function frames(x, sr) {
  const hop = Math.round(sr * 0.005), win = Math.round(sr * 0.010), out = [];
  for (let s = 0; s + win <= x.length; s += hop) {
    let e = 0;
    for (let i = s; i < s + win; i++) e += x[i] * x[i];
    out.push(10 * Math.log10(e / win + 1e-20));
  }
  return { hop, win, db: out };
}
// Where speech starts and ends: the first and last window within relDb of the loudest window.
function speechBounds(x, sr, relDb) {
  const f = frames(x, sr);
  const peak = Math.max.apply(null, f.db);
  const thr = Math.max(peak - relDb, -60);
  const a = f.db.findIndex((v) => v > thr);
  let b = f.db.length - 1;
  while (b > 0 && f.db[b] <= thr) b--;
  if (a < 0) throw new Error('no speech found');
  return { start: a * f.hop, end: Math.min(x.length, b * f.hop + f.win) };
}
// RMS over the windows that carry speech (within 35 dB of the loudest), for setting noise levels.
function activeRms(x, sr) {
  const f = frames(x, sr);
  const peak = Math.max.apply(null, f.db);
  let e = 0, n = 0;
  f.db.forEach((v, k) => { if (v > peak - 35) { for (let i = k * f.hop; i < k * f.hop + f.win; i++) e += x[i] * x[i]; n += f.win; } });
  return Math.sqrt(e / Math.max(1, n));
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Piper ----------
let arConfigPath = null;
// The kareem config with eSpeak's Arabic named "Arabic": same eSpeak language, but Piper only switches
// libtashkeel on for the exact name "ar", so our hand-diacritized text reaches eSpeak unchanged.
function arConfig() {
  if (arConfigPath) return arConfigPath;
  const src = C.voiceConfig('ar_JO-kareem-medium');
  const cfg = JSON.parse(fs.readFileSync(src, 'utf8'));
  cfg.espeak = Object.assign({}, cfg.espeak, { voice: 'Arabic' });
  const dir = path.join(C.WORK, 'voices');
  fs.mkdirSync(dir, { recursive: true });
  arConfigPath = path.join(dir, 'ar_JO-kareem-medium.no-tashkeel.onnx.json');
  fs.writeFileSync(arConfigPath, JSON.stringify(cfg, null, 2));
  return arConfigPath;
}
function voiceArgs(voice) {
  return ['--model', C.voiceModel(voice), '--config', voice.startsWith('ar_') ? arConfig() : C.voiceConfig(voice)];
}
function piper(text, voice, opts, outWav) {
  const args = voiceArgs(voice).concat(['--json-input', '--debug',
    '--length_scale', String(opts.length || 1), '--sentence_silence', String(opts.sentenceSilence == null ? 0.2 : opts.sentenceSilence)]);
  const r = run(C.PIPER.exe, args, { input: Buffer.from(JSON.stringify({ text, output_file: outWav }) + '\n', 'utf8') });
  const log = String(r.stdout) + '\n' + String(r.stderr);
  if (/Diacritizing text/.test(log)) throw new Error('libtashkeel ran on hand-diacritized text');
  const ipa = [];
  log.replace(/Converting \d+ phoneme\(s\) to ids: (.*)$/gm, (m, s) => { ipa.push(s.trim()); return m; });
  return { ipa, wav: readWav16(outWav) };
}
// Lower the pitch by `semitones` and keep the tempo: asetrate (pitch and tempo down), aresample, atempo (tempo back).
function pitchShift(inWav, sr, semitones, outF32) {
  const sr2 = Math.round(sr * Math.pow(2, semitones / 12));
  ff(['-i', inWav, '-af', 'asetrate=' + sr2 + ',aresample=' + sr + ',atempo=' + (sr / sr2).toFixed(6), '-ac', '1', '-f', 'f32le', outF32]);
  return readF32(outF32);
}

// ---------- words and phrases ----------
function phrasesOf(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => { cur.push(i); if (PUNCT_END.test(w)) { out.push(cur); cur = []; } });
  if (cur.length) out.push(cur);
  return out;
}
function pauseAfter(word) { return /[.:!?\u061F]$/.test(word) ? C.PAUSE.stop : C.PAUSE.comma; }
function spokenPhrase(lang, words) {
  return lang === 'ar' ? words.map(AR.spokenWord).join(' ') : AR.spokenEnglish(words.join(' '));
}
// Phonemes per word from Piper's own eSpeak output; ː counts as a phoneme (length), stress marks do not.
function ipaWords(ipa) { return ipa.join(' ').split(/\s+/).filter((t) => t.replace(/[.,:;!?]/g, '').length); }
function ipaWeight(tok) { return Array.from(tok.replace(/[\u02C8\u02CC.,:;!?\u0300-\u036F]/g, '')).length; }
function charWeight(word) { return Math.max(1, AR.stripMarks(word).replace(/[^\p{L}\p{N}]/gu, '').length); }

// One utterance (a call or a desk reply): each phrase synthesised alone, trimmed, measured,
// words placed inside it by phoneme count, phrases joined with fixed pauses. Returns the dry voice at Piper's rate.
function synthUtterance(key, text, voiceKey) {
  const V = C.RADIO_VOICES[voiceKey];
  const words = text.split(' ');
  if (words.join(' ') !== text || words.some((w) => !w)) throw new Error('irregular spacing in: ' + text);
  const dir = path.join(C.WORK, 'radio', key);
  fs.mkdirSync(dir, { recursive: true });
  const parts = [], timing = [], debug = [];
  let sr = 0, cursor = 0;
  phrasesOf(words).forEach((idx, p) => {
    const spoken = spokenPhrase(V.lang, idx.map((i) => words[i]));
    const wavFile = path.join(dir, 'p' + p + '.wav');
    const res = piper(spoken, V.piper, { length: V.length }, wavFile);
    sr = res.wav.sr;
    let x = res.wav.x;
    if (V.fx && V.fx.semitones) x = pitchShift(wavFile, sr, V.fx.semitones, path.join(dir, 'p' + p + '.shift.f32'));
    const b = speechBounds(x, sr, 40);
    const a0 = Math.max(0, b.start - Math.round(0.015 * sr)), a1 = Math.min(x.length, b.end + Math.round(0.03 * sr));
    const seg = fade(x.slice(a0, a1), sr, 4);
    const s0 = (cursor + (b.start - a0)) / sr, s1 = (cursor + (b.end - a0)) / sr;
    const toks = ipaWords(res.ipa);
    const usePh = toks.length === idx.length;
    const wts = usePh ? toks.map(ipaWeight) : idx.map((i) => charWeight(words[i]));
    const W = wts.reduce((s, v) => s + v, 0);
    let acc = 0;
    idx.forEach((i, k) => {
      const t0 = s0 + (s1 - s0) * acc / W;
      acc += wts[k];
      timing[i] = { w: words[i], t0, t1: s0 + (s1 - s0) * acc / W };
    });
    debug.push({ phrase: idx.map((i) => words[i]).join(' '), spoken, ipa: res.ipa, weights: usePh ? 'phonemes' : 'characters', speech_s: +(s1 - s0).toFixed(3) });
    parts.push(seg);
    cursor += seg.length;
    if (p < phrasesOf(words).length - 1) {
      const gap = new Float32Array(Math.round(pauseAfter(words[idx[idx.length - 1]]) * sr));
      parts.push(gap);
      cursor += gap.length;
    }
  });
  const dry = concat(parts);
  const g = 0.5 / (peakOf(dry) || 1);
  for (let i = 0; i < dry.length; i++) dry[i] *= g;
  return { dry, sr, words: timing, debug, phonemeWeighted: debug.every((d) => d.weights === 'phonemes') };
}

// ---------- the radio chain ----------
// Two ffmpeg passes around a level step, so the saturation and the peak limiter always act at the same point:
//   A  resample to 44.1 kHz, band-limit (radio passband), light compression
//   (Node: speech brought to -20 dBFS RMS)
//   B  drive into a tanh soft clipper and back (gentle saturation), then a peak limiter, as a radio transmitter
//      limits its deviation. Without B the peak-to-loudness ratio of the TTS voice (16-18 dB) is too high for
//      -16 LUFS with a -1.5 dBTP ceiling, and loudnorm falls back to its dynamic mode and misses the target.
//      (asoftclip's oversample option is not used: in this ffmpeg build it drops the level by about 6 dB.)
const CHAINS = {
  // The paramedic on scene: narrow band, saturated a little, hiss at -30 dB, a strong squelch tail.
  call: {
    band: 'highpass=f=300,highpass=f=300,lowpass=f=3400,lowpass=f=3400',
    comp: 'acompressor=threshold=0.063:ratio=3:attack=4:release=60:makeup=2:knee=2.8',
    sat: 'volume=6dB,asoftclip=type=tanh,volume=-6dB,lowpass=f=4000,alimiter=limit=0.355:attack=1:release=40:level=false:latency=true',
    noiseDb: -30, squelchDb: -6, clickDb: -3
  },
  // The hospital desk (base station): a lighter chain, quieter hiss and tail.
  desk: {
    band: 'highpass=f=250,lowpass=f=3800',
    comp: 'acompressor=threshold=0.1:ratio=2:attack=6:release=80:makeup=1.4:knee=2.8',
    sat: 'volume=3dB,asoftclip=type=tanh,volume=-3dB,lowpass=f=4400,alimiter=limit=0.355:attack=1:release=40:level=false:latency=true',
    noiseDb: -36, squelchDb: -12, clickDb: -9
  }
};
function noiseBand(file, seconds, color, seed, band) {
  ff(['-f', 'lavfi', '-i', 'anoisesrc=d=' + seconds.toFixed(3) + ':c=' + color + ':r=' + SR + ':a=0.5:seed=' + seed,
    '-af', band, '-ac', '1', '-f', 'f32le', file]);
  return readF32(file);
}
function clickAt(n, peak, seed) {
  const y = new Float32Array(n), rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    y[i] = 0.6 * Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t / 0.0035) + 0.35 * Math.sin(2 * Math.PI * 950 * t) * Math.exp(-t / 0.006) +
      0.45 * (rnd() * 2 - 1) * Math.exp(-t / 0.0012);
  }
  const g = peak / (peakOf(y) || 1);
  for (let i = 0; i < n; i++) y[i] *= g;
  return y;
}
// Dry voice → band-limited, compressed, saturated voice → mixed with click, carrier hiss and squelch tail.
function radioMix(key, dry, drySr, chainName, seed) {
  const ch = CHAINS[chainName];
  const dir = path.join(C.WORK, 'radio', key);
  writeF32(path.join(dir, 'dry.f32'), dry);
  ff(F32_IN(drySr).concat(['-i', path.join(dir, 'dry.f32'), '-af', 'aresample=' + SR + ',' + ch.band + ',' + ch.comp, '-ac', '1', '-f', 'f32le', path.join(dir, 'voice-a.f32')]));
  const va = readF32(path.join(dir, 'voice-a.f32'));
  const lg = 0.1 / (activeRms(va, SR) || 1);
  for (let i = 0; i < va.length; i++) va[i] *= lg;
  writeF32(path.join(dir, 'voice-a.f32'), va);
  ff(F32_IN(SR).concat(['-i', path.join(dir, 'voice-a.f32'), '-af', ch.sat, '-ac', '1', '-f', 'f32le', path.join(dir, 'voice.f32')]));
  const v = readF32(path.join(dir, 'voice.f32'));
  const vr = activeRms(v, SR), vp = peakOf(v);
  const lead = Math.round(C.LEAD_IN * SR);
  const sqStart = lead + v.length + Math.round(0.07 * SR), sqLen = Math.round(0.24 * SR);
  const total = sqStart + sqLen + Math.round(0.06 * SR);
  const mix = new Float32Array(total);
  // carrier hiss from just after the click to the squelch tail
  const hiss = noiseBand(path.join(dir, 'hiss.f32'), total / SR + 0.2, 'pink', seed, ch.band);
  const h0 = Math.round(0.012 * SR), h1 = sqStart;
  const hs = fade(hiss.slice(h0, h1), SR, 8);
  const hg = vr * Math.pow(10, ch.noiseDb / 20) / (rmsOf(hs) || 1);
  for (let i = 0; i < hs.length; i++) mix[h0 + i] += hs[i] * hg;
  // push-to-talk click at 0
  const ck = clickAt(Math.round(0.03 * SR), vp * Math.pow(10, ch.clickDb / 20), seed + 1);
  for (let i = 0; i < ck.length; i++) mix[i] += ck[i];
  // the voice, LEAD_IN after the click
  for (let i = 0; i < v.length; i++) mix[lead + i] += v[i];
  // squelch tail: a short burst of band-limited noise with a fast exponential fade
  const sq = noiseBand(path.join(dir, 'squelch.f32'), sqLen / SR + 0.1, 'white', seed + 2, ch.band).slice(0, sqLen);
  const hold = Math.round(0.032 * SR);
  const sg = vr * Math.pow(10, ch.squelchDb / 20) / (rmsOf(sq, 0, hold) || 1);
  for (let i = 0; i < sqLen; i++) {
    const t = i / SR;
    let env = t < 0.002 ? t / 0.002 : (t < 0.032 ? 1 : Math.exp(-(t - 0.032) / 0.045));
    if (i > sqLen - Math.round(0.01 * SR)) env *= (sqLen - i) / Math.round(0.01 * SR);
    mix[sqStart + i] += sq[i] * sg * env;
  }
  const mixFile = path.join(dir, 'mix.f32');
  writeF32(mixFile, mix);
  return { mixFile, voiceStart: C.LEAD_IN, voiceEnd: (lead + v.length) / SR };
}

// ---------- loudness ----------
function lastJson(s) {
  const a = s.lastIndexOf('{'), b = s.lastIndexOf('}');
  return JSON.parse(s.slice(a, b + 1));
}
// Two-pass loudnorm to C.LUFS (linear when the measured peak allows it), then encode.
// The 128 kbps MP3 encode comes out about 0.4 dB quieter than its input, so the encoded file is measured and,
// if it misses the target by more than 0.1 LU, encoded again with that difference added as plain gain,
// never so much that the true peak would pass -1 dBTP.
function loudnorm(inArgs, outArgs, outFile) {
  const base = 'loudnorm=I=' + C.LUFS + ':TP=' + C.TRUE_PEAK + ':LRA=11';
  const m = lastJson(String(ff(inArgs.concat(['-af', base + ':print_format=json', '-f', 'null', '-'])).stderr));
  const second = base + ':measured_I=' + m.input_i + ':measured_TP=' + m.input_tp + ':measured_LRA=' + m.input_lra +
    ':measured_thresh=' + m.input_thresh + ':offset=' + m.target_offset + ':linear=true:print_format=json';
  let trim = 0, r = null;
  for (let k = 0; k < 3; k++) {
    const af = second + (trim ? ',volume=' + trim.toFixed(2) + 'dB' : '') + ',aresample=' + outArgs.sr;
    r = lastJson(String(ff(inArgs.concat(['-af', af]).concat(outArgs.codec).concat([outFile])).stderr));
    const got = quickLoudness(outFile);
    if (got.i == null || Math.abs(got.i - C.LUFS) <= 0.1) break;
    const step = Math.min(C.LUFS - got.i, -1.1 - got.tp);
    if (Math.abs(step) < 0.05) break;
    trim += step;
  }
  return { pass1: m, type: r.normalization_type, plr: +(Number(m.input_tp) - Number(m.input_i)).toFixed(1), trim: +trim.toFixed(2) };
}
function quickLoudness(file) {
  const e = String(ff(['-nostats', '-i', file, '-filter_complex', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']).stderr);
  const s = e.slice(e.lastIndexOf('Summary:'));
  const i = /I:\s+(-?[\d.]+) LUFS/.exec(s), tp = /True peak:\s+Peak:\s+(-?[\d.]+) dBFS/.exec(s);
  return { i: i ? Number(i[1]) : null, tp: tp ? Number(tp[1]) : 0 };
}
function measure(file) {
  const e = String(ff(['-nostats', '-i', file, '-filter_complex', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']).stderr);
  const sum = e.slice(e.lastIndexOf('Summary:'));
  const num = (re) => { const m = re.exec(sum); return m ? Number(m[1]) : null; };
  const vd = String(ff(['-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-']).stderr);
  const pk = /max_volume:\s*(-?[\d.]+) dB/.exec(vd);
  const d = run(C.FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return {
    duration: Math.round(Number(String(d.stdout).trim()) * 100) / 100,
    lufs: num(/I:\s+(-?[\d.]+) LUFS/),
    peak_dbfs: pk ? Number(pk[1]) : null,
    true_peak_dbtp: num(/True peak:\s+Peak:\s+(-?[\d.]+) dBFS/)
  };
}
// The waveform: the final file decoded, cut into n equal bins, the RMS of each bin over the loudest bin.
// (RMS rather than the sample peak: the radio limiter makes nearly every sample peak the same height.)
function peaksOf(file, n) {
  const x = toF32(run(C.FFMPEG, ['-v', 'error', '-nostdin', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']).stdout);
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = Math.floor(k * x.length / n), b = Math.floor((k + 1) * x.length / n);
    out.push(rmsOf(x, a, b));
  }
  const g = Math.max.apply(null, out) || 1;
  return out.map((v) => Math.round(v / g * 100) / 100);
}
const MP3 = { sr: SR, codec: ['-c:a', 'libmp3lame', '-b:a', '128k', '-ar', String(SR), '-ac', '1', '-map_metadata', '-1'] };
const r2 = (v) => Math.round(v * 100) / 100;

// One radio file, end to end.
function radioFile(key, text, voiceKey, chainName, outFile, seed) {
  return radioFileFrom(synthUtterance(key, text, voiceKey), key, chainName, outFile, seed);
}
// The radio part, from a ready utterance { dry, sr, words, debug } (Piper's, or a recorded take).
function radioFileFrom(u, key, chainName, outFile, seed) {
  fs.mkdirSync(path.join(C.WORK, 'radio', key), { recursive: true });
  const mx = radioMix(key, u.dry, u.sr, chainName, seed);
  const ln = loudnorm(F32_IN(SR).concat(['-i', mx.mixFile]), MP3, outFile);
  const meas = measure(outFile);
  const words = u.words.map((t) => ({ w: t.w, t0: r2(t.t0 + C.LEAD_IN), t1: r2(t.t1 + C.LEAD_IN) }));
  return { words, measure: meas, peaks: peaksOf(outFile, C.PEAKS), debug: u.debug, loudnorm: ln.type + ' (PLR ' + ln.plr + ' dB, encode trim ' + ln.trim + ' dB)', phonemeWeighted: u.phonemeWeighted };
}

// ---------- the calls ----------
function buildCalls(log) {
  fs.mkdirSync(C.OUT.audio, { recursive: true });
  const V = C.RADIO_VOICES, rows = [], debug = {};
  const desk = {};
  for (const lang of ['ar', 'en']) {
    for (const v of ['a', 'b']) {
      const vk = lang + '-' + v, file = 'desk-' + lang + '-' + v + '.mp3';
      const r = radioFile('desk-' + vk, C.DESK[lang], vk, 'desk', path.join(C.OUT.audio, file), 300 + rows.length * 10);
      desk[vk] = { file: 'audio/' + file, text: C.DESK[lang], voice: V[vk].piper, voice_fx: fxLabel(V[vk]), voice_label_ar: V[vk].label_ar, voice_label_en: V[vk].label_en,
        synthetic: true, duration: r.measure.duration, words: r.words, measure: pickMeasure(r.measure) };
      rows.push(row(file, vk, r));
      debug[file] = r.debug;
      log('desk ' + file + ' ' + JSON.stringify(r.measure) + ' loudnorm=' + r.loudnorm);
    }
  }
  const calls = C.CALLS.map((c) => {
    const o = { n: c.n, cause: c.cause, red: c.red, yellow: c.yellow, green: c.green, eta_min: c.eta_min, stage: c.n === 1 };
    for (const lang of ['ar', 'en']) {
      const vk = C.callVoice(c.n, lang), file = 'call-' + c.n + '-' + lang + '.mp3';
      const r = radioFile('call-' + c.n + '-' + lang, c[lang], vk, 'call', path.join(C.OUT.audio, file), c.n * 100 + (lang === 'ar' ? 1 : 51));
      const d = desk[C.deskVoice(c.n, lang)];
      o[lang] = {
        file: 'audio/' + file, voice: V[vk].piper, voice_fx: fxLabel(V[vk]), voice_label_ar: V[vk].label_ar, voice_label_en: V[vk].label_en,
        synthetic: true, duration: r.measure.duration, text: c[lang], words: r.words, peaks: r.peaks,
        desk: { file: d.file, text: d.text, voice: d.voice, voice_fx: d.voice_fx, voice_label_ar: d.voice_label_ar, voice_label_en: d.voice_label_en, duration: d.duration },
        measure: pickMeasure(r.measure)
      };
      if (o[lang].words.map((w) => w.w).join(' ') !== c[lang]) throw new Error('transcript differs from script: ' + file);
      rows.push(row(file, vk, r));
      debug[file] = r.debug;
      log('call ' + file + ' ' + JSON.stringify(r.measure) + ' loudnorm=' + r.loudnorm + ' timing=' + (r.phonemeWeighted ? 'phonemes' : 'mixed'));
    }
    return o;
  });
  const json = {
    generated: new Date().toISOString(),
    note: 'Synthetic voices (Piper TTS, offline). Simulated calls for the demo; transcripts stay on the Civil Defence side.',
    lead_in: C.LEAD_IN,
    timing: 'Each phrase synthesised and measured on its own; words placed inside a phrase by phoneme count (Piper/eSpeak). Seconds from file start.',
    desk: Object.values(desk).map((d) => ({ file: d.file, text: d.text, voice: d.voice, voice_fx: d.voice_fx, voice_label_ar: d.voice_label_ar, voice_label_en: d.voice_label_en, duration: d.duration, words: d.words, measure: d.measure })),
    calls
  };
  fs.writeFileSync(path.join(C.OUT.audio, 'calls.json'), JSON.stringify(json, null, 2) + '\n');
  fs.writeFileSync(path.join(C.WORK, 'calls-debug.json'), JSON.stringify(debug, null, 2));
  return rows;
}
function fxLabel(v) { return v.fx && v.fx.semitones ? 'pitch ' + v.fx.semitones + ' semitones (ffmpeg asetrate + atempo)' : null; }
function pickMeasure(m) { return { lufs: m.lufs, peak_dbfs: m.peak_dbfs, true_peak_dbtp: m.true_peak_dbtp }; }
function row(file, vk, r) {
  const V = C.RADIO_VOICES[vk];
  return { file: 'console/audio/' + file, voice: V.piper + (V.fx ? ' (pitch ' + V.fx.semitones + ' st)' : ''), m: r.measure };
}

// ---------- recorded Arabic takes (Gemini TTS) ----------
const TAKES = path.join(__dirname, 'takes');
const GEMINI = {
  call: { voice: 'gemini-3.8-flash-tts:Daro', voice_label_ar: 'دارو · صوت مولّد (Gemini)', voice_label_en: 'Daro · AI voice (Gemini)', table: 'Gemini 3.8 Flash TTS · Daro' },
  desk: { voice: 'gemini-3.8-flash-tts:Arlo', voice_label_ar: 'آرلو · صوت مولّد (Gemini)', voice_label_en: 'Arlo · AI voice (Gemini)', table: 'Gemini 3.8 Flash TTS · Arlo' }
};
function readWords(key) { return JSON.parse(fs.readFileSync(path.join(TAKES, key + '.words.json'), 'utf8')); }
function takeFile(key, chainName, outFile, seed) {
  const wav = readWav16(path.join(TAKES, key + '.wav'));
  const words = readWords(key);
  const dry = wav.x;
  const g = 0.5 / (peakOf(dry) || 1);
  for (let i = 0; i < dry.length; i++) dry[i] *= g;
  return radioFileFrom({ dry, sr: wav.sr, words, debug: [{ take: key + '.wav', sr: wav.sr, words: words.length }] }, key, chainName, outFile, seed);
}
function buildTakes(log) {
  const jsonFile = path.join(C.OUT.audio, 'calls.json');
  const json = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
  // check every transcript before anything is written
  for (const c of json.calls) {
    if (readWords('ar-call-' + c.n).map((t) => t.w).join(' ') !== c.ar.text) throw new Error('transcript differs from script: ar-call-' + c.n);
  }
  for (const v of ['a', 'b']) {
    if (readWords('ar-desk-' + v).map((t) => t.w).join(' ') !== C.DESK.ar) throw new Error('transcript differs from script: ar-desk-' + v);
  }
  fs.mkdirSync(C.OUT.audio, { recursive: true });
  const rows = [], desk = {};
  // seeds as buildCalls gives them: 300 + rows.length * 10 in its loop order (ar-a, ar-b, en-a, en-b)
  ['a', 'b'].forEach((v, k) => {
    const file = 'desk-ar-' + v + '.mp3';
    const r = takeFile('ar-desk-' + v, 'desk', path.join(C.OUT.audio, file), 300 + k * 10);
    desk[file] = r;
    rows.push({ file: 'console/audio/' + file, voice: GEMINI.desk.table, m: r.measure });
    log('desk ' + file + ' ' + JSON.stringify(r.measure) + ' loudnorm=' + r.loudnorm);
  });
  const patchDesk = (d, r) => Object.assign(d, { voice: GEMINI.desk.voice, voice_fx: null, voice_label_ar: GEMINI.desk.voice_label_ar, voice_label_en: GEMINI.desk.voice_label_en, duration: r.measure.duration });
  json.desk.forEach((d) => {
    const r = desk[path.basename(d.file)];
    if (r) { patchDesk(d, r); d.words = r.words; d.measure = pickMeasure(r.measure); }
  });
  for (const c of json.calls) {
    const file = 'call-' + c.n + '-ar.mp3';
    const r = takeFile('ar-call-' + c.n, 'call', path.join(C.OUT.audio, file), c.n * 100 + 1);
    const a = c.ar, dk = desk[path.basename(a.desk.file)];
    if (!dk) throw new Error('unknown desk file: ' + a.desk.file);
    Object.assign(a, { voice: GEMINI.call.voice, voice_fx: null, voice_label_ar: GEMINI.call.voice_label_ar, voice_label_en: GEMINI.call.voice_label_en,
      synthetic: true, duration: r.measure.duration, words: r.words, peaks: r.peaks, measure: pickMeasure(r.measure) });
    patchDesk(a.desk, dk);
    rows.push({ file: 'console/audio/' + file, voice: GEMINI.call.table, m: r.measure });
    log('call ' + file + ' ' + JSON.stringify(r.measure) + ' loudnorm=' + r.loudnorm);
  }
  json.generated = new Date().toISOString();
  json.note = 'Synthetic voices: Arabic from Gemini 3.8 Flash TTS (Google AI Studio; Daro for the calls, Arlo for the hospital desk), English from Piper TTS (offline). Simulated calls for the demo; transcripts stay on the Civil Defence side.';
  json.timing = 'Arabic: word times from faster-whisper large-v3 word timestamps on each take, aligned to the script. English: each phrase synthesised and measured on its own; words placed inside a phrase by phoneme count (Piper/eSpeak). Seconds from file start.';
  fs.writeFileSync(jsonFile, JSON.stringify(json, null, 2) + '\n');
  return rows;
}
// Replace only the Arabic rows of the calls table in docs/AUDIO.md, and the stamp.
function patchArabicRows(rows) {
  const doc = fs.readFileSync(C.OUT.doc, 'utf8');
  const a = '<!-- audio-calls:start -->', b = '<!-- audio-calls:end -->';
  const i = doc.indexOf(a), j = doc.indexOf(b);
  if (i < 0 || j < 0) throw new Error('audio-calls markers missing in ' + C.OUT.doc);
  let body = doc.slice(i + a.length, j);
  for (const r of rows) {
    const line = table([r]).split('\n')[2];
    const prefix = '| `' + r.file + '` |';
    const k = body.split('\n').findIndex((l) => l.startsWith(prefix));
    if (k < 0) throw new Error('row not found in AUDIO.md: ' + r.file);
    const ls = body.split('\n');
    ls[k] = line;
    body = ls.join('\n');
  }
  body = body.replace(/^_Measured .*_$/m, () => '_Measured ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC with ffmpeg (ebur128, volumedetect, ffprobe)._');
  fs.writeFileSync(C.OUT.doc, doc.slice(0, i + a.length) + body + doc.slice(j));
}

// ---------- the narration ----------
const VO_COMPRESSOR = 'acompressor=threshold=0.1:ratio=2:attack=10:release=150:makeup=1:knee=4';
function lufsOf(inArgs) {
  const e = String(ff(inArgs.concat(['-filter_complex', 'ebur128=framelog=quiet', '-f', 'null', '-'])).stderr);
  const m = /I:\s+(-?[\d.]+) LUFS/.exec(e.slice(e.lastIndexOf('Summary:')));
  if (!m) throw new Error('no loudness measured');
  return Number(m[1]);
}
function buildVo(log) {
  const rows = [], list = [];
  for (const lang of ['ar', 'en']) {
    const N = C.NARRATORS[lang];
    const outDir = path.join(C.OUT.vo, lang), dir = path.join(C.WORK, 'vo', lang);
    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(dir, { recursive: true });
    for (const line of C.NARRATION) {
      const text = line[lang];
      const spoken = lang === 'ar' ? AR.shaddaFirst(AR.NARRATION[line.shot]) : AR.spokenEnglish(text);
      const raw = path.join(dir, line.shot + '.raw.wav');
      const res = piper(spoken, N.piper, { length: N.length, sentenceSilence: N.sentenceSilence }, raw);
      const sr = res.wav.sr, x = res.wav.x;
      const b = speechBounds(x, sr, 45);
      const body = fade(x.slice(Math.max(0, b.start - Math.round(0.01 * sr)), Math.min(x.length, b.end + Math.round(0.04 * sr))), sr, 3);
      const padded = concat([new Float32Array(Math.round(0.05 * sr)), body, new Float32Array(Math.round(0.25 * sr))]);
      const trimmed = path.join(dir, line.shot + '.trim.f32');
      writeF32(trimmed, padded);
      const eq = 'highpass=f=70' + (N.warm ? ',bass=g=2.5:f=180:w=0.6,treble=g=-1:f=7500' : '') + ',aresample=' + C.SR_VO;
      const pre = path.join(dir, line.shot + '.eq.f32');
      ff(F32_IN(sr).concat(['-i', trimmed, '-af', eq, '-ac', '1', '-f', 'f32le', pre]));
      // Speech to -20 dBFS RMS, gentle compression, then a peak limiter 11.5 dB above the measured loudness: raw TTS
      // has a peak-to-loudness ratio of 16-19 dB, too much for -16 LUFS under a -1.5 dBTP ceiling unless loudnorm
      // falls back to its dynamic mode.
      const e = readF32(pre), eg = 0.1 / (activeRms(e, C.SR_VO) || 1);
      for (let i = 0; i < e.length; i++) e[i] *= eg;
      writeF32(pre, e);
      const comp = path.join(dir, line.shot + '.comp.f32'), dyn = path.join(dir, line.shot + '.dyn.f32');
      ff(F32_IN(C.SR_VO).concat(['-i', pre, '-af', VO_COMPRESSOR, '-ac', '1', '-f', 'f32le', comp]));
      const ceil = Math.min(1, Math.max(0.0625, Math.pow(10, (lufsOf(F32_IN(C.SR_VO).concat(['-i', comp])) + 11.5) / 20)));
      ff(F32_IN(C.SR_VO).concat(['-i', comp, '-af', 'alimiter=limit=' + ceil.toFixed(4) + ':attack=3:release=80:level=false:latency=true', '-ac', '1', '-f', 'f32le', dyn]));
      const out = path.join(outDir, line.shot + '.wav');
      const ln = loudnorm(F32_IN(C.SR_VO).concat(['-i', dyn]), { sr: C.SR_VO, codec: ['-c:a', 'pcm_s16le', '-ar', String(C.SR_VO), '-ac', '1', '-map_metadata', '-1'] }, out);
      const m = measure(out);
      const rel = 'film/assets/vo/' + lang + '/' + line.shot + '.wav';
      list.push({ lang, shot: line.shot, text, file: rel, duration: m.duration, slot_s: line.slot, voice: N.piper, length_scale: N.length,
        spoken: spoken, ipa: res.ipa.join(' '), measure: pickMeasure(m) });
      rows.push({ file: rel, voice: N.piper + ' (length ' + N.length + ')', m, slot: line.slot });
      log('vo ' + rel + ' ' + JSON.stringify(m) + ' loudnorm=' + ln.type + ' (PLR ' + ln.plr + ' dB, trim ' + ln.trim + ' dB)');
    }
  }
  fs.writeFileSync(path.join(C.OUT.vo, 'vo.json'), JSON.stringify({
    generated: new Date().toISOString(),
    note: 'Film narration, TEBYAN_NIGHT_BUILD.md §9.2. Synthetic voices (Piper TTS). 48 kHz mono 16-bit, -16 LUFS each. ' +
      '0.05 s of silence before the first word, 0.25 s after the last. "spoken" is the exact text sent to Piper (Arabic carries diacritics).',
    lines: list
  }, null, 2) + '\n');
  return rows;
}

// ---------- IPA review ----------
function ipaReport() {
  const out = [];
  for (const c of C.CALLS.concat([{ n: 'desk', ar: C.DESK.ar, en: C.DESK.en }])) {
    for (const lang of ['ar', 'en']) {
      const voice = C.RADIO_VOICES[lang + '-a'].piper;
      for (const idx of phrasesOf(c[lang].split(' '))) {
        const words = idx.map((i) => c[lang].split(' ')[i]);
        const spoken = spokenPhrase(lang, words);
        const r = piper(spoken, voice, {}, path.join(C.WORK, 'ipa.wav'));
        const toks = ipaWords(r.ipa);
        out.push('call ' + c.n + ' ' + lang + ' | ' + words.join(' ') + ' | ' + spoken + ' | ' + r.ipa.join(' ') + (toks.length === idx.length ? '' : '  [word count differs: characters used]'));
      }
    }
  }
  for (const lang of ['ar', 'en']) {
    for (const line of C.NARRATION) {
      const spoken = lang === 'ar' ? AR.shaddaFirst(AR.NARRATION[line.shot]) : AR.spokenEnglish(line[lang]);
      const r = piper(spoken, C.NARRATORS[lang].piper, {}, path.join(C.WORK, 'ipa.wav'));
      out.push('vo ' + line.shot + ' ' + lang + ' | ' + spoken + ' | ' + r.ipa.join(' '));
    }
  }
  return out.join('\n');
}

// ---------- docs/AUDIO.md tables ----------
function table(rows) {
  const slot = rows.some((r) => r.slot);
  const head = '| File | Voice | Duration (s) |' + (slot ? ' Shot slot (s) |' : '') + ' Loudness (LUFS) | Sample peak (dBFS) | True peak (dBTP) |\n' +
    '|---|---|---|' + (slot ? '---|' : '') + '---|---|---|\n';
  return head + rows.map((r) => '| `' + r.file + '` | ' + r.voice + ' | ' + r.m.duration.toFixed(2) + ' | ' +
    (slot ? r.slot + (r.m.duration > r.slot ? ' (' + (r.m.duration - r.slot).toFixed(1) + ' s over)' : '') + ' | ' : '') +
    r.m.lufs.toFixed(1) + ' | ' + r.m.peak_dbfs.toFixed(1) + ' | ' + r.m.true_peak_dbtp.toFixed(1) + ' |').join('\n') + '\n';
}
function writeTables(callRows, voRows) {
  let doc = fs.existsSync(C.OUT.doc) ? fs.readFileSync(C.OUT.doc, 'utf8') : '# Audio\n\n<!-- audio-calls:start -->\n<!-- audio-calls:end -->\n\n<!-- audio-vo:start -->\n<!-- audio-vo:end -->\n';
  const put = (name, body) => {
    const a = '<!-- ' + name + ':start -->', b = '<!-- ' + name + ':end -->';
    const i = doc.indexOf(a), j = doc.indexOf(b);
    if (i < 0 || j < 0) return;
    doc = doc.slice(0, i + a.length) + '\n' + body + doc.slice(j);
  };
  const stamp = '_Measured ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC with ffmpeg (ebur128, volumedetect, ffprobe)._\n\n';
  if (callRows) put('audio-calls', stamp + table(callRows));
  if (voRows) put('audio-vo', stamp + table(voRows));
  fs.writeFileSync(C.OUT.doc, doc);
}

// ---------- main ----------
function main() {
  const mode = process.argv[2] || 'all';
  if (mode === 'takes') {
    fs.mkdirSync(C.WORK, { recursive: true });
    const lines = [], lg = (x) => { lines.push(x); console.log(x); };
    patchArabicRows(buildTakes(lg));
    fs.appendFileSync(path.join(C.WORK, 'build.log'), '# ' + new Date().toISOString() + ' takes\n' + lines.join('\n') + '\n');
    return;
  }
  if (!fs.existsSync(C.PIPER.exe)) throw new Error('Piper is missing: run node tools/audio/fetch.js');
  fs.mkdirSync(C.WORK, { recursive: true });
  const logLines = [];
  const log = (s) => { logLines.push(s); console.log(s); };
  if (mode === 'ipa') {
    const rep = ipaReport();
    fs.writeFileSync(path.join(C.WORK, 'ipa.txt'), rep + '\n');
    console.log(rep);
    return;
  }
  let callRows = null, voRows = null;
  if (mode === 'all' || mode === 'calls') callRows = buildCalls(log);
  if (mode === 'all' || mode === 'vo') voRows = buildVo(log);
  writeTables(callRows, voRows);
  fs.appendFileSync(path.join(C.WORK, 'build.log'), '# ' + new Date().toISOString() + ' ' + mode + '\n' + logLines.join('\n') + '\n');
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(String(e && e.stack || e)); process.exitCode = 1; }
}
module.exports = { phrasesOf, speechBounds, ipaWeight };
