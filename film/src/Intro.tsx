import React from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, interpolateColors, random, staticFile, useCurrentFrame } from 'remotion';
import { useAudioData } from '@remotion/media-utils';
import { C, CLAMP, Flash, NUM, ease, fontOf, out3, outBack, useFonts } from './Film';

/* The pitch intro (Wed 2/12 evening). It plays before the pitch and hands the room to the presenter.
   The user asked for no data, a very strong hook, and nothing that explains the idea; then for three teasers before
   the question, and an ending with no name: «خلّينا نحكيلكم… عشان تعرفوا أكثر عن مشروعنا.» and nothing else.
   The order: three dramatized teasers (the radio call, the monitor, the night chat; each one says it is staged), the
   ICU's one question, a breath in the dark, the hand-off on the music's drop, then a dead stop. No product screens and
   no data on screen. film/scripts/intro.py writes the timeline (src/intro-<lang>.json) and the teasers' sounds. */

type Word = { at: number; text: string; role?: string };
type Msg = Word & { time: string };
type Shot = { file: string; from: number; to: number; start: number; zoom: [number, number]; centre: [number, number]; flip?: boolean };
export type IntroTimeline = {
  lang: 'ar' | 'en';
  fps: number;
  total: number;
  radio: { file: string; from: number; dur: number };
  label: string;
  cold: { station: { at: number; text: string; sub: string }; fire: Word; hurt: Word; onway: Word; over: number; label?: string; footage?: Shot[] };
  monitor: { station: { text: string; sub: string }; beats: number[]; trace: number[]; dub: number; alarm: number; pulses: number[]; bed: Word; nurse: Word; label?: string; footage?: Shot[] };
  chat: { group: string; sender: string; placeholder: string; typing: [number, number]; msg1: Msg; msg2: Msg };
  q: { l1: Word[]; l2: Word[]; nobody: Word; breath: number[] };
  voice: { n: string; file: string; from: number; dur: number; speech: [number, number] }[];
  music: { file: string; from: number; startFrom: number; entry: number; drop: number; stop: number; downbeats: number[]; bpm: number };
  shots: { cold: [number, number]; monitor: [number, number]; chat: [number, number]; question: [number, number]; end: [number, number] };
  handoff: Word[];
  end: { note: string };
  sfx: [number, string, number, number?][];
};

const DARK = '#061419';
const dirOf = (tl: IntroTimeline) => (tl.lang === 'ar' ? 'rtl' : 'ltr');
const startOrigin = (tl: IntroTimeline) => (tl.lang === 'ar' ? 'right center' : 'left center');

const Grid: React.FC<{ opacity?: number }> = ({ opacity = 0.55 }) => (
  <AbsoluteFill style={{ backgroundImage: `linear-gradient(${C.petrol2} 1px, transparent 1px), linear-gradient(90deg, ${C.petrol2} 1px, transparent 1px)`, backgroundSize: '96px 96px', opacity }} />
);

// «مشهد تمثيلي» / "Dramatization": the call is staged, and the frame says so while it plays
const Label: React.FC<{ text: string; lang: string }> = ({ text, lang }) => (
  <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'absolute', bottom: 40, insetInlineEnd: 44, fontFamily: fontOf(lang), fontWeight: 600, fontSize: 22, lineHeight: 1.4, padding: '5px 14px',
    borderRadius: 4, border: `2px dashed ${C.onPetrol}`, color: C.white }}>{text}</div>
);

/* The teasers' footage (teaser 1 since round 5: «الفريم الاولى يكون اشي حقيقي»; teaser 2 since round 6): one shot of a
   Gemini clip, graded by intro.py, from its `start` frame, pushing in slowly about `centre`. 2% of overscan, so a shake
   never shows an edge. `flip` mirrors it (the cab in the English cut, so its words don't cover the paramedic). */
const FootageShot: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame();
  const z = 1.02 * interpolate(f, [0, s.to - s.from], s.zoom, CLAMP);
  return (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${s.centre[0] * 100}% ${s.centre[1] * 100}%` }}>
      <OffthreadVideo src={staticFile(s.file)} startFrom={s.start} muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: s.flip ? 'scaleX(-1)' : undefined }} />
    </AbsoluteFill>
  );
};

// a shake that decays over 14 frames from frame `at` (local frames)
function shake(f: number, at: number, amp: number) {
  const k = f - at;
  if (k < 0 || k >= 14) return [0, 0];
  const a = amp * (1 - k / 14);
  return [(random('x' + f) - 0.5) * 2 * a, (random('y' + f) - 0.5) * 2 * a];
}

/* Teaser 1. The radio call: who is calling, «حريق», «مصابين», «بالطريق», over a live trace of the voice. Since round 5
   it plays over footage from the first frame (the street, the fire, the cab), cut on the downbeats; dark scrims keep
   the words readable, and the footage fades out to the petrol of the monitor as he lets go.
   When the paramedic lets go of the key, the trace flattens into one green line at the height of the monitor's: the
   cut to teaser 2 is a match cut onto the ECG. */
const ColdOpen: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const t0 = tl.shots.cold[0];
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const c = tl.cold;
  const at = (w: { at: number }) => w.at - t0;
  const a = (x: number, d = 6) => interpolate(f - x, [0, d], [0, 1], { ...CLAMP, easing: out3 });
  const slam = (x: number) => interpolate(f - x, [0, 6], [1.35, 1], { ...CLAMP, easing: outBack });
  const audio = useAudioData(staticFile(tl.radio.file));
  const NB = 72, WIN = 1.6;
  const bars: number[] = [];
  if (audio) {
    const ch = audio.channelWaveforms[0], sr = audio.sampleRate;
    const now = (f + t0 - tl.radio.from) / tl.fps;
    for (let i = 0; i < NB; i++) {
      const s0 = now - WIN + (i * WIN) / NB;
      const a0 = Math.max(0, Math.floor(s0 * sr)), a1 = Math.min(ch.length, Math.floor((s0 + WIN / NB) * sr));
      let e = 0, n = 0;
      for (let j = a0; j < a1; j += 4) { e += ch[j] * ch[j]; n++; }
      bars.push(n ? Math.min(1, Math.sqrt(e / n) * 4.5) : 0);
    }
  }
  const fireAt = at(c.fire), hurtAt = at(c.hurt), onwayAt = at(c.onway), stationAt = at(c.station);
  const hurtOn = f >= hurtAt;
  const [sx, sy] = shake(f, fireAt, 10);
  const close = interpolate(f, [at({ at: c.over }), tl.shots.cold[1] - t0 - 1], [0, 1], { ...CLAMP, easing: ease });
  const shots = c.footage ?? [];
  const real = shots.length > 0;
  const shadow = real ? '0 4px 28px rgba(0,0,0,0.6)' : undefined;
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <Grid opacity={real ? 0.55 * close : 0.55} />
      {real && (
        <AbsoluteFill style={{ opacity: 1 - close, transform: `translate(${sx * 0.6}px, ${sy * 0.6}px)` }}>
          {shots.map((s, i) => (
            <Sequence key={i} from={s.from - t0} durationInFrames={s.to - s.from}><FootageShot s={s} /></Sequence>
          ))}
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.7) 100%)' }} />
          <AbsoluteFill style={{ background: `linear-gradient(${dir === 'rtl' ? 270 : 90}deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0) 64%)`, opacity: a(fireAt, 4) }} />
        </AbsoluteFill>
      )}
      <AbsoluteFill dir={dir} style={{ padding: '84px 120px', transform: `translate(${sx}px, ${sy}px)`, opacity: 1 - 0.7 * close }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: a(stationAt), transform: `translateY(${(1 - a(stationAt)) * 18}px)` }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: C.critical, opacity: 0.55 + 0.45 * Math.abs(Math.sin(f / 6)) }} />
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: 40, color: C.white, textShadow: shadow }}>{c.station.text}</div>
          <div style={{ fontFamily: NUM, fontSize: 36, color: C.onPetrol, textShadow: shadow }}>{dir === 'rtl' ? '←' : '→'}</div>
          <div style={{ fontFamily: font, fontWeight: 500, fontSize: 36, color: C.onPetrol, textShadow: shadow }}>{c.station.sub}</div>
        </div>
        {f >= onwayAt && (
          <div style={{ position: 'absolute', top: 190, insetInlineStart: 120, opacity: a(onwayAt), transform: `scale(${slam(onwayAt)})`, transformOrigin: startOrigin(tl), fontFamily: font, fontWeight: 700,
            fontSize: 46, color: C.petrol, background: C.white, padding: tl.lang === 'ar' ? '4px 26px 10px' : '6px 26px', borderRadius: 10 }}>{c.onway.text}</div>
        )}
        {f >= fireAt && (
          <div style={{ position: 'absolute', top: 300, insetInlineStart: 120, insetInlineEnd: 120 }}>
            {hurtOn && <div style={{ fontFamily: font, fontWeight: 700, fontSize: 54, color: C.warning, marginBottom: 6, opacity: a(hurtAt), textShadow: shadow }}>{c.fire.text}</div>}
            <div key={hurtOn ? 'hurt' : 'fire'} style={{ fontFamily: font, fontWeight: 700, fontSize: hurtOn ? 220 : 250, lineHeight: 1.1, color: hurtOn ? C.white : C.warning,
              transform: `scale(${slam(hurtOn ? hurtAt : fireAt)})`, transformOrigin: startOrigin(tl), textShadow: shadow }}>{hurtOn ? c.hurt.text : c.fire.text}</div>
          </div>
        )}
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 120, right: 120, top: 745, height: 180, display: 'flex', alignItems: 'center', gap: 6 * (1 - close),
        filter: close > 0 ? `drop-shadow(0 0 ${10 * close}px ${ECG_ON})` : undefined }}>
        {Array.from({ length: NB }, (_, i) => {
          const v = bars.length ? bars[dir === 'rtl' ? NB - 1 - i : i] : 0.02;
          return <div key={i} style={{ flex: 1, height: (6 + v * 170) * (1 - close) + 6 * close, borderRadius: 3, opacity: 0.85 + 0.15 * close,
            background: interpolateColors(close, [0, 1], [i % 9 === 0 ? C.tealTint : C.teal, ECG_ON]) }} />;
        })}
      </div>
      <Label text={c.label ?? tl.label} lang={tl.lang} />
      {/* without footage: out of the black, the squelch opens the frame (with it, the first frame is the street) */}
      {!real && <AbsoluteFill style={{ background: '#000', opacity: interpolate(f, [0, 8], [1, 0], CLAMP) }} />}
    </AbsoluteFill>
  );
};

/* Teaser 2. The monitor at night: a live ECG trace that beeps on every heartbeat (the trace draws the heartbeats we
   hear, the two under the end of the call included), and the frame punches on each lub and dub. Then the rhythm breaks,
   the trace turns red, the frame flashes with the alarm's pulses, and the words say where the nurse is. No numbers on
   the monitor. Since round 6 it plays over footage of the ICU at night, cut on the beat with its events: the ward on
   the cut, the patient of bed 4 with the alarm, the nurse at the far bed with «والممرضة… عند سرير 9.». */
const ECG_ON = '#3DDC97', ECG_ALARM = '#FF5A64';

function ecg(s: number, beats: number[], alarm: number) {
  let r = beats[0];
  for (const b of beats) if (Math.abs(s - b) < Math.abs(s - r)) r = b;
  const d = s - r;
  const g = (mu: number, w: number, amp: number) => amp * Math.exp(-((d - mu) ** 2) / (2 * w * w));
  const sinus = g(-0.16, 0.022, 0.12) + g(-0.025, 0.007, -0.12) + g(0, 0.009, 1) + g(0.024, 0.008, -0.3) + g(0.2, 0.04, 0.26);
  if (s < alarm) return sinus;
  const k = Math.min(1, (s - alarm) / 0.2);
  const vf = (0.55 * Math.sin(2 * Math.PI * 5.3 * s) + 0.3 * Math.sin(2 * Math.PI * 3.1 * s + 1.3) + 0.18 * Math.sin(2 * Math.PI * 8.7 * s + 0.4)) *
    (0.85 + 0.15 * Math.sin(2 * Math.PI * 0.9 * s));
  return sinus * (1 - k) + vf * k;
}

const Monitor: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const t0 = tl.shots.monitor[0];
  const m = tl.monitor;
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const ar = tl.lang === 'ar';
  const abs = f + t0, now = abs / tl.fps;
  const trace = m.trace.map((b) => b / tl.fps), alarmS = m.alarm / tl.fps;
  const alarmOn = abs >= m.alarm;
  const color = alarmOn ? ECG_ALARM : ECG_ON;
  // the sweep runs left to right as on any monitor, 2.2 s a screen, with a gap just ahead of the cursor
  const SWEEP = 2.2, N = 280, X0 = 120, W = 1680, BASE = 835, AMP = 118, GAP = 0.035;
  const p = ((((f / tl.fps + 0.9) / SWEEP) % 1) + 1) % 1;
  const segA: string[] = [], segB: string[] = [];
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    const back = (((p - x) % 1) + 1) % 1;
    if (back > 1 - GAP) continue;
    const v = ecg(now - back * SWEEP, trace, alarmS);
    (x <= p ? segA : segB).push(`${(X0 + x * W).toFixed(1)},${(BASE - v * AMP).toFixed(1)}`);
  }
  let flash = 0;
  for (const q of m.pulses) {
    const k = abs - q;
    if (k >= 0 && k < 6) flash = Math.max(flash, interpolate(k, [0, 1, 3, 6], [0.7, 1, 0.8, 0], CLAMP));
  }
  let glow = 0.35, punch = 1;
  const dubF = Math.round(m.dub * tl.fps);
  for (const b of m.beats) {
    const k = abs - b;
    if (k >= 0 && k < 10) glow = Math.max(glow, interpolate(k, [0, 2, 9], [1, 1, 0.35], CLAMP));
    if (k >= 0 && k < 8) punch = Math.max(punch, 1 + 0.022 * (1 - k / 8) ** 2);
    if (k - dubF >= 0 && k - dubF < 8) punch = Math.max(punch, 1 + 0.011 * (1 - (k - dubF) / 8) ** 2);
  }
  const bedAt = m.bed.at - t0, nurseAt = m.nurse.at - t0;
  const nurseOn = f >= nurseAt;
  const a = (x: number, d = 6) => interpolate(f - x, [0, d], [0, 1], { ...CLAMP, easing: out3 });
  const slam = (x: number, from: number) => interpolate(f - x, [0, 6], [from, 1], { ...CLAMP, easing: outBack });
  const [sx, sy] = shake(f, bedAt, 12);
  const shots = m.footage ?? [];
  const real = shots.length > 0;
  const shadow = real ? '0 4px 28px rgba(0,0,0,0.6)' : undefined;
  const fadeIn = real ? interpolate(f, [0, 4], [0, 1], CLAMP) : 0;   // out of the petrol the call faded to
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
      <Grid opacity={0.55 * (1 - fadeIn)} />
      {real && (
        <AbsoluteFill style={{ opacity: fadeIn }}>
          {shots.map((s, i) => (
            <Sequence key={i} from={s.from - t0} durationInFrames={s.to - s.from}><FootageShot s={s} /></Sequence>
          ))}
          <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.72) 100%)' }} />
          <AbsoluteFill style={{ background: `linear-gradient(${dir === 'rtl' ? 270 : 90}deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 60%)`, opacity: a(bedAt, 4) }} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: C.critical, opacity: alarmOn ? (real ? 0.14 + 0.12 * flash : 0.07 + 0.05 * flash) : 0 }} />
      <AbsoluteFill dir={dir} style={{ padding: '84px 120px', transform: `translate(${sx}px, ${sy}px)` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: alarmOn ? C.critical : ECG_ON, opacity: alarmOn ? 0.45 + 0.55 * flash : glow }} />
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: 40, color: C.white, textShadow: shadow }}>{m.station.text}</div>
          <div style={{ fontFamily: font, fontWeight: 500, fontSize: 36, color: C.onPetrol, textShadow: shadow }}>·</div>
          <div style={{ fontFamily: font, fontWeight: 500, fontSize: 36, color: C.onPetrol, textShadow: shadow }}>{m.station.sub}</div>
        </div>
        {f >= bedAt && (
          <div style={{ position: 'absolute', top: real ? 200 : 260, insetInlineStart: 120, insetInlineEnd: 120 }}>
            {nurseOn && <div style={{ fontFamily: font, fontWeight: 700, fontSize: 54, color: C.warning, marginBottom: 6, opacity: a(nurseAt), textShadow: shadow }}>{m.bed.text}</div>}
            <div key={nurseOn ? 'nurse' : 'bed'} style={{ fontFamily: font, fontWeight: 700, fontSize: nurseOn ? (ar ? 140 : 124) : 250, lineHeight: 1.12, whiteSpace: 'nowrap',
              color: nurseOn ? C.white : C.warning, opacity: nurseOn ? a(nurseAt) : 1, transform: `scale(${nurseOn ? slam(nurseAt, 1.12) : slam(bedAt, 1.35)})`, transformOrigin: startOrigin(tl), textShadow: shadow }}>
              {nurseOn ? m.nurse.text : m.bed.text}
            </div>
          </div>
        )}
      </AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, filter: `drop-shadow(0 0 10px ${color})` }}>
        {[segA, segB].map((seg, i) => (seg.length > 1 ? <polyline key={i} points={seg.join(' ')} fill="none" stroke={color} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" /> : null))}
        <circle cx={X0 + p * W} cy={BASE - ecg(now, trace, alarmS) * AMP} r={9} fill={C.white} />
      </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 0 14px rgba(198,63,72,${flash}), inset 0 0 180px rgba(198,63,72,${0.55 * flash})` }} />
      <Label text={m.label ?? tl.label} lang={tl.lang} />
    </AbsoluteFill>
  );
};

/* Teaser 3. The night nurses' group chat: the shift supervisor asks «في حدا بيقدر ييجي هسّا؟», someone starts typing and
   stops, then «حدا؟». A plain chat, not any app's look. In its last six frames the phone flies at the camera and past
   it, into the music's impact. */
const People: React.FC = () => (
  <svg width={56} height={56} viewBox="0 0 56 56">
    <circle cx={20} cy={19} r={8} fill={C.white} />
    <circle cx={38} cy={21} r={7} fill={C.white} opacity={0.7} />
    <path d="M5 46c0-9 6-15 15-15s15 6 15 15z" fill={C.white} />
    <path d="M31 46c1-7 3-12 8-12 6 0 12 4 12 12z" fill={C.white} opacity={0.7} />
  </svg>
);

const Chat: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const [t0, t1] = tl.shots.chat;
  const ch = tl.chat;
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const ar = tl.lang === 'ar';
  const m1 = ch.msg1.at - t0, m2 = ch.msg2.at - t0, ty0 = ch.typing[0] - t0, ty1 = ch.typing[1] - t0;
  const origin = ar ? 'right top' : 'left top';
  const pop = (x: number) => interpolate(f - x, [0, 7], [0.8, 1], { ...CLAMP, easing: outBack });
  const op = (x: number) => interpolate(f - x, [0, 4], [0, 1], CLAMP);
  const L = t1 - t0;
  const push = interpolate(f, [0, L - 6], [1, 1.06], CLAMP) * interpolate(f, [L - 6, L], [1, 1.55], { ...CLAMP, easing: (t: number) => t * t * t });
  const through = interpolate(f, [L - 5, L], [1, 0], CLAMP);
  const tyS = f < ty0 ? 0 : f < ty1 ? interpolate(f - ty0, [0, 6], [0.6, 1], { ...CLAMP, easing: outBack }) : interpolate(f - ty1, [0, 4], [1, 0], CLAMP);
  const shell: React.CSSProperties = { background: C.white, color: C.petrol, borderRadius: 30, borderStartStartRadius: 6, transformOrigin: origin };
  const bubble = (m: Msg, at: number, sender?: string) => (
    <div style={{ ...shell, padding: ar ? '14px 32px 18px' : '18px 32px', maxWidth: 1080, opacity: op(at), transform: `scale(${pop(at)})` }}>
      {sender && <div style={{ fontFamily: font, fontWeight: 700, fontSize: 36, color: C.teal, marginBottom: 2 }}>{sender}</div>}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 26 }}>
        <div style={{ fontFamily: font, fontWeight: 600, fontSize: 76, lineHeight: ar ? 1.4 : 1.2, whiteSpace: 'nowrap' }}>{m.text}</div>
        <div style={{ fontFamily: font, fontWeight: 500, fontSize: 30, color: C.muted, whiteSpace: 'nowrap', paddingBottom: 12 }}>{m.time}</div>
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <Grid opacity={0.3} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(3,12,16,0.7) 100%)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', transform: `scale(${push})`, opacity: through,
        filter: through < 1 ? `blur(${(1 - through) * 12}px)` : undefined }}>
        <div dir={dir} style={{ width: 1280, height: 800, background: DARK, borderRadius: 48, border: `2px solid ${C.rule}`, overflow: 'hidden', display: 'flex', flexDirection: 'column',
          boxShadow: '0 40px 140px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '24px 44px', background: C.petrol2, borderBottom: `2px solid ${C.rule}` }}>
            <div style={{ width: 84, height: 84, borderRadius: 42, background: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><People /></div>
            <div style={{ fontFamily: font, fontWeight: 700, fontSize: 46, color: C.white }}>{ch.group}</div>
          </div>
          <div style={{ flex: 1, padding: '48px 52px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 28 }}>
            {f >= m1 && bubble(ch.msg1, m1, ch.sender)}
            {tyS > 0 && (
              <div style={{ ...shell, padding: '30px 34px', display: 'flex', gap: 16, transform: `scale(${tyS})` }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: C.muted, transform: `translateY(${-9 * Math.max(0, Math.sin((f - ty0) / 3.2 - i * 0.9))}px)` }} />
                ))}
              </div>
            )}
            {f >= m2 && bubble(ch.msg2, m2)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '18px 36px 22px', borderTop: `2px solid ${C.rule}` }}>
            <div style={{ flex: 1, height: 72, borderRadius: 36, background: C.petrol2, display: 'flex', alignItems: 'center', padding: '0 32px', fontFamily: font, fontSize: 30, color: C.onPetrol }}>{ch.placeholder}</div>
            <div style={{ width: 72, height: 72, borderRadius: 36, background: C.teal, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width={34} height={34} viewBox="0 0 34 34" style={{ transform: ar ? 'scaleX(-1)' : undefined }}><path d="M5 4l26 13L5 30l4-13z" fill={C.white} /></svg>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <Label text={tl.label} lang={tl.lang} />
    </AbsoluteFill>
  );
};

/* The question, as type on the narration: «كل ليلة، العناية المركزة بتسأل نفس السؤال:» then «الممرضين اللي على
   الجدول… بيكفّوا؟» (the last word slams on a downbeat). On the music's last downbeat before the drop the frame goes
   dark and one line sits in the silence: «وما حدا بيعرف… لحد ما يوصلوا.» Three frames of black, then the slam. */
const Question: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const t0 = tl.shots.question[0];
  const end = tl.shots.question[1] - t0;
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const q = tl.q;
  const rel = (w: Word) => w.at - t0;
  const a = (x: number, d = 8) => interpolate(f - x, [0, d], [0, 1], { ...CLAMP, easing: out3 });
  const l2at = rel(q.l2[0]), hugeAt = rel(q.l2[q.l2.length - 1]), nob = rel(q.nobody);
  const push = interpolate(f, [0, end], [1, 1.07], CLAMP) * interpolate(f, [0, 10], [1.06, 1], { ...CLAMP, easing: out3 });
  let beat = 0;
  for (const b of q.breath) {
    const k = f - (b - t0);
    if (k >= 0 && k < 10) beat = Math.max(beat, (1 - k / 10) ** 2);
  }
  const outA = interpolate(f, [l2at - 6, l2at], [1, 0], CLAMP);
  const outB = interpolate(f, [nob, nob + 8], [1, 0], CLAMP);
  const dark = interpolate(f, [nob, nob + 10], [0, 1], CLAMP);
  const [sx, sy] = shake(f, hugeAt, 16);
  const ar = tl.lang === 'ar';
  const size: Record<string, number> = { small: ar ? 64 : 60, big: ar ? 170 : 160, mid: ar ? 96 : 92, huge: ar ? 300 : 280 };
  const lh = ar ? 1.3 : 1.08;
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <Grid opacity={0.35 * (1 - dark)} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(3,12,16,0.65) 100%)' }} />
      <AbsoluteFill style={{ background: DARK, opacity: dark }} />
      <AbsoluteFill dir={dir} style={{ transform: `translate(${sx}px, ${sy}px) scale(${push})` }}>
        {f < l2at && (
          <AbsoluteFill style={{ justifyContent: 'center', padding: '0 150px', opacity: outA, transform: `translateY(${(1 - outA) * -30}px)` }}>
            {q.l1.map((w, i) => {
              const x = rel(w), big = w.role === 'big', p = a(x, big ? 7 : 8);
              return (
                <div key={i} style={{ fontFamily: font, fontWeight: big ? 700 : 500, fontSize: size[w.role || 'small'], lineHeight: lh, whiteSpace: 'nowrap', color: big ? C.white : C.onPetrol, opacity: p,
                  transform: big ? `scale(${interpolate(f - x, [0, 7], [1.25, 1], { ...CLAMP, easing: outBack })})` : `translateY(${(1 - p) * 24}px)`, transformOrigin: startOrigin(tl) }}>{w.text}</div>
              );
            })}
          </AbsoluteFill>
        )}
        {f >= l2at && f < nob + 10 && (
          <AbsoluteFill style={{ justifyContent: 'center', padding: '0 150px', opacity: outB }}>
            {q.l2.map((w, i) => {
              const x = rel(w), huge = w.role === 'huge', p = a(x, huge ? 6 : 8);
              const dim = !huge && f >= hugeAt;
              return (
                <div key={i} style={{ fontFamily: font, fontWeight: huge ? 700 : 600, fontSize: size[w.role || 'mid'], lineHeight: ar ? 1.25 : 1.05, whiteSpace: 'nowrap', marginTop: huge ? 14 : 0,
                  color: huge ? C.warning : dim ? C.onPetrol : C.white, opacity: p,
                  transform: huge ? `scale(${interpolate(f - x, [0, 8], [1.45, 1], { ...CLAMP, easing: outBack })})` : `translateY(${(1 - p) * 24}px)`, transformOrigin: startOrigin(tl) }}>{w.text}</div>
              );
            })}
          </AbsoluteFill>
        )}
        {f >= nob && (
          <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ fontFamily: font, fontWeight: 500, fontSize: ar ? 68 : 60, color: C.white, opacity: a(nob + 4, 12), transform: `translateY(${(1 - a(nob + 4, 12)) * 16}px) scale(${1 + 0.045 * beat})`,
              textShadow: beat > 0 ? `0 0 ${28 * beat}px rgba(198,63,72,${0.8 * beat})` : undefined }}>{q.nobody.text}</div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
      <Sequence durationInFrames={5}><Flash peak={0.35} len={5} /></Sequence>
      {f >= end - 3 && <AbsoluteFill style={{ background: '#000' }} />}
    </AbsoluteFill>
  );
};

/* The hand-off on the drop: «خلّينا نحكيلكم…» slams in (flash, shake), «عشان تعرفوا أكثر عن مشروعنا.» comes in on the next
   downbeat, a pulse on every downbeat and half bar, then the music stops dead two bars after the drop and the frame
   holds for the presenter. No name and no logo. */
const HandOff: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const t0 = tl.shots.end[0];
  const len = tl.shots.end[1] - t0;
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const ar = tl.lang === 'ar';
  const stop = tl.music.stop - t0;
  const [h1, h2] = tl.handoff.map((w) => ({ ...w, at: w.at - t0 }));
  const halfBar = (60 / tl.music.bpm) * 2 * tl.fps;
  const beats = tl.music.downbeats.map((b) => b - t0).filter((b) => b >= 12 && b < stop);
  const halves = tl.music.downbeats.map((b) => b - t0 + halfBar).filter((b) => b >= 12 && b < stop);
  let pulse = 1;
  for (const [list, amp] of [[beats, 0.025], [halves, 0.015]] as const) {
    for (const b of list) {
      const k = f - b;
      if (k >= 0 && k < 8) pulse = Math.max(pulse, 1 + amp * Math.sin((k / 8) * Math.PI));
    }
  }
  const slam = interpolate(f, [0, 8], [1.3, 1], { ...CLAMP, easing: outBack });
  const bar = interpolate(f, [2, 12], [0, 1], { ...CLAMP, easing: ease });
  const a2 = interpolate(f - h2.at, [0, 8], [0, 1], { ...CLAMP, easing: out3 });
  const lift = interpolate(f, [h2.at - 2, h2.at + 10], [0, -70], { ...CLAMP, easing: ease });
  const hold = interpolate(f, [stop, len], [1, 1.012], CLAMP);
  const drift = interpolate(f, [8, stop], [1, 1.04], CLAMP);
  const [sx, sy] = shake(f, 0, 18);
  const sweep = beats.length ? interpolate(f, [beats[0], beats[0] + 20], [-0.3, 1.3], CLAMP) : -1;
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <Grid opacity={0.25} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', transform: `translate(${sx}px, ${sy + lift}px) scale(${slam * pulse * hold * drift})` }}>
        <div dir={dir} style={{ position: 'relative', overflow: 'hidden', padding: '10px 30px' }}>
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 190 : 170, lineHeight: 1.15, color: C.white, whiteSpace: 'nowrap', letterSpacing: ar ? 0 : -4 }}>{h1.text}</div>
          <div style={{ height: 16, background: C.teal, transformOrigin: dir === 'rtl' ? 'right' : 'left', transform: `scaleX(${bar})`, marginTop: 8 }} />
          {sweep > -0.3 && sweep < 1.3 && (
            <div style={{ position: 'absolute', top: -40, bottom: -40, width: 220, left: `${sweep * 100}%`, transform: 'skewX(-18deg)',
              background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.22), rgba(255,255,255,0))' }} />
          )}
        </div>
      </AbsoluteFill>
      <AbsoluteFill dir={dir} style={{ justifyContent: 'center', alignItems: 'center', transform: `translateY(${(ar ? 150 : 140) + (1 - a2) * 22}px) scale(${hold})` }}>
        <div style={{ fontFamily: font, fontWeight: 600, fontSize: ar ? 84 : 72, color: C.white, opacity: a2, whiteSpace: 'nowrap' }}>{h2.text}</div>
      </AbsoluteFill>
      <div dir={dir} style={{ position: 'absolute', left: 60, right: 60, bottom: 46, textAlign: 'center', fontFamily: font, fontSize: 22, color: C.onPetrol,
        opacity: interpolate(f - stop - 4, [0, 12], [0, 1], { ...CLAMP, easing: out3 }) }}>{tl.end.note}</div>
      <Sequence durationInFrames={6}><Flash /></Sequence>
      <Sequence from={stop} durationInFrames={5}><Flash peak={0.3} len={5} /></Sequence>
    </AbsoluteFill>
  );
};

/* ---------- sound ---------- */
// One piece of music from the first frame (intro.py cuts it: the track's quiet opening under the teasers, then its build
// on the downbeat after the chat). It ducks under the narration and stops dead two frames after the second downbeat
// past the drop.
function musicVolume(tl: IntroTimeline) {
  const spans = tl.voice.map((v) => [v.speech[0] - 4, v.speech[1] + 4, 0.56] as const);
  const { stop } = tl.music;
  return (f: number) => {
    let d = 1;
    for (const [a, b, depth] of spans) {
      const R = 7;
      if (f < a - R || f > b + R) continue;
      const k = f < a ? (a - f) / R : f > b ? (f - b) / R : 0;
      d = Math.min(d, depth + (1 - depth) * k);
    }
    return d * interpolate(f, [stop + 1, stop + 3], [1, 0], CLAMP);
  };
}

export const Intro: React.FC<{ tl: IntroTimeline }> = ({ tl }) => {
  useFonts();
  const vol = musicVolume(tl);
  const m = tl.music;
  const span = (s: [number, number]) => ({ from: s[0], durationInFrames: s[1] - s[0] });
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence {...span(tl.shots.cold)}><ColdOpen tl={tl} /></Sequence>
      <Sequence {...span(tl.shots.monitor)}><Monitor tl={tl} /></Sequence>
      <Sequence {...span(tl.shots.chat)}><Chat tl={tl} /></Sequence>
      <Sequence {...span(tl.shots.question)}><Question tl={tl} /></Sequence>
      <Sequence {...span(tl.shots.end)}><HandOff tl={tl} /></Sequence>
      <Sequence from={tl.radio.from} durationInFrames={tl.radio.dur + 2}><Audio src={staticFile(tl.radio.file)} volume={0.95} /></Sequence>
      {tl.voice.map((v) => <Sequence key={v.n} from={v.from} durationInFrames={v.dur + 6}><Audio src={staticFile(v.file)} volume={1} /></Sequence>)}
      <Sequence from={m.from} durationInFrames={m.stop + 4 - m.from}><Audio src={staticFile(m.file)} startFrom={m.startFrom} volume={(f) => vol(m.from + f)} /></Sequence>
      {tl.sfx.map(([t0, file, v, d], i) => <Sequence key={'x' + i} from={t0} durationInFrames={d ?? 75}><Audio src={staticFile('audio/' + file)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};
