import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill, Audio, Easing, Freeze, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, delayRender, continueRender, random
} from 'remotion';
import { useAudioData } from '@remotion/media-utils';
import type { Cap, ColdWord, Shot, Timeline } from './types';
import marksAr from './marks-ar.json';
import marksEn from './marks-en.json';

/* The Tebyan film, v2 (Wed 2/12 evening): hook first, about a minute, cut to the music.
   A radio call opens it (the paramedic, through a two-way radio); the title slams on the bar where the music starts;
   every cut lands on the beat; the drop (New Bass 01, 22.89 s) lands on «الخطر بيقفز», the frame the take turns 12%
   into 31%. The product is always the real console (raw takes from tools/film/take.js); the camera only zooms and
   pans onto the boxes the take measured (src/marks-<lang>.json). Brand colours for titles; the data colours
   (critical, warning, stable) only where the product uses them. */
export const C = {
  canvas: '#F6F8F7', petrol: '#102D38', petrol2: '#1C4352', rule: '#2E5868', teal: '#0F8B8D', tealDeep: '#0B6E70', tealTint: '#DDEEEE',
  onPetrol: '#B9CCD3', ink2: '#3E5560', muted: '#5B6F78', white: '#FFFFFF', critical: '#C63F48', warning: '#D69A24', stable: '#16835D'
};
const TONE: Record<string, string> = { critical: C.critical, warning: C.warning, stable: C.stable, teal: C.teal, red: C.critical, yellow: C.warning, green: C.stable };
export const fontOf = (lang: string) => (lang === 'ar' ? '"IBM Plex Sans Arabic", "Inter", sans-serif' : '"Inter", "IBM Plex Sans Arabic", sans-serif');
export const NUM = '"Inter", "IBM Plex Sans Arabic", sans-serif';
export const ease = Easing.inOut(Easing.cubic);
export const out3 = Easing.out(Easing.cubic);
export const outBack = Easing.out(Easing.back(1.6));
export const CLAMP = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export function useFonts() {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const face = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile('fonts/' + file)}) format("woff2")`, { weight });
    const faces = [
      face('IBM Plex Sans Arabic', 'plex-arabic-regular.woff2', '400'),
      face('IBM Plex Sans Arabic', 'plex-arabic-medium.woff2', '500'),
      face('IBM Plex Sans Arabic', 'plex-arabic-semibold.woff2', '600'),
      face('IBM Plex Sans Arabic', 'plex-arabic-bold.woff2', '700'),
      face('Inter', 'inter.woff2', '100 900'),
      face('IBM Plex Mono', 'plex-mono-regular.woff2', '400')
    ];
    Promise.all(faces.map((f) => f.load())).then((loaded) => { loaded.forEach((f) => document.fonts.add(f)); continueRender(handle); });
  }, [handle]);
}

const FILE: Record<string, string> = { s03: 's03-tonight', s04: 's04-72h', s05: 's05-ems', s06: 's06-change', s07: 's07-why', s08a: 's08a-ask', s08b: 's08b-approve', s08c: 's08c-nine', s09: 's09-network', s10: 's10-cut' };

/* ---------- camera marks: element boxes [cx, cy, w, h] in the 1920×1080 picture, measured by the take ---------- */
type Box = [number, number, number, number];
type Pt = [number, number];
const MARKS: Record<string, Record<string, Record<string, unknown>>> = { ar: marksAr as never, en: marksEn as never };
const FULL: Box = [960, 540, 1920, 1080];
function box(lang: string, take: string, name: string): Box {
  const b = MARKS[lang] && MARKS[lang][take] && MARKS[lang][take][name];
  return Array.isArray(b) && (b as number[])[2] > 0 ? (b as Box) : FULL;
}
const at = (b: Box): Pt => [b[0], b[1]];
const mid = (a: Box, b: Box, t = 0.5): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const union = (a: Box, b: Box): Box => {
  const l = Math.min(a[0] - a[2] / 2, b[0] - b[2] / 2), r = Math.max(a[0] + a[2] / 2, b[0] + b[2] / 2);
  const t = Math.min(a[1] - a[3] / 2, b[1] - b[3] / 2), d = Math.max(a[1] + a[3] / 2, b[1] + b[3] / 2);
  return [(l + r) / 2, (t + d) / 2, r - l, d - t];
};
const fit = (b: Box, max = 2.2, pad = 1.12) => Math.max(1, Math.min(max, 1920 / (b[2] * pad), 1080 / (b[3] * pad)));
const CENTER: Pt = [960, 540];

/* ---------- camera: keyframes [seconds into the shot, scale, cx, cy]; eased; kept inside the frame ---------- */
type Key = [number, number, number, number];
const K = (t: number, s: number, p: Pt): Key => [t, s, p[0], p[1]];
function camAt(keys: Key[], t: number) {
  if (t <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      if (b[0] === a[0]) return b;
      const p = ease((t - a[0]) / (b[0] - a[0]));
      return [t, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[3] + (b[3] - a[3]) * p] as Key;
    }
  }
  return keys[keys.length - 1];
}
// enter: a short punch (scale settles from +5%) or a whip (slides in with motion blur) on the shot's first frames;
// shake: [frame, amplitude px] decays over 14 frames
const Camera: React.FC<{ keys: Key[]; enter?: 'punch' | 'whip' | 'none'; dir: 'rtl' | 'ltr'; shake?: [number, number]; children: React.ReactNode }> = ({ keys, enter = 'punch', dir, shake, children }) => {
  const f = useCurrentFrame();
  const k = camAt(keys, f / 30);
  const s = k[1];
  const cx = Math.min(1920 - 960 / s, Math.max(960 / s, k[2]));
  const cy = Math.min(1080 - 540 / s, Math.max(540 / s, k[3]));
  const e = interpolate(f, [0, 7], [1, 0], { ...CLAMP, easing: out3 });
  const extra = enter === 'punch' ? 1 + 0.05 * e : 1;
  const whipX = enter === 'whip' ? (dir === 'rtl' ? -1 : 1) * 160 * e : 0;
  const blur = enter === 'whip' ? 10 * e : enter === 'punch' ? 2.5 * e : 0;
  let sx = 0, sy = 0;
  if (shake && f >= shake[0] && f < shake[0] + 14) {
    const d = (1 - (f - shake[0]) / 14) * shake[1];
    sx = (random('sx' + f) - 0.5) * 2 * d;
    sy = (random('sy' + f) - 0.5) * 2 * d;
  }
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: C.canvas }}>
      <AbsoluteFill style={{ transform: `translate(${whipX + sx}px, ${sy}px) scale(${extra})`, filter: blur > 0.2 ? `blur(${blur}px)` : undefined }}>
        <div style={{ position: 'absolute', width: 1920, height: 1080, transformOrigin: '0 0', transform: `translate(${960 - cx * s}px, ${540 - cy * s}px) scale(${s})` }}>
          {children}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// A take: the take frame tau0 shows on the shot's first frame; before frame 0 of the take it holds frame 0, after its
// end it holds the last frame.
const Take: React.FC<{ lang: string; id: string; tau0: number; len: number }> = ({ lang, id, tau0, len }) => {
  const f = useCurrentFrame();
  const tau = tau0 + f;
  const src = staticFile(`takes/${lang}/${FILE[id]}.mp4`);
  const style = { width: 1920, height: 1080 };
  if (tau <= 0) return <Freeze frame={0}><OffthreadVideo src={src} muted style={style} /></Freeze>;
  if (tau >= len - 1) return <Freeze frame={len - 1}><OffthreadVideo src={src} muted style={style} /></Freeze>;
  if (tau0 >= 0) return <OffthreadVideo src={src} startFrom={tau0} muted style={style} />;
  return <Sequence from={-tau0} layout="none"><OffthreadVideo src={src} muted style={style} /></Sequence>;
};

/* ---------- overlays ---------- */
// The simulation badge (§1 rule 6), top end corner, on every product frame.
const Badge: React.FC<{ text: string; lang: string; dark?: boolean }> = ({ text, lang, dark }) => (
  <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'absolute', top: 34, insetInlineEnd: 40, fontFamily: fontOf(lang), fontWeight: 600, fontSize: 21, lineHeight: 1.4, padding: '5px 14px', borderRadius: 4,
    border: `2px dashed ${C.onPetrol}`, color: C.white, background: dark ? 'rgba(16,45,56,0.6)' : C.petrol }}>{text}</div>
);

// Captions: the phrase being said, centred low on a petrol block; it pops in and leaves with the next one.
const Captions: React.FC<{ caps: Cap[]; lang: string }> = ({ caps, lang }) => {
  const f = useCurrentFrame();
  const c = caps.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const p = interpolate(f - c.from, [0, 5], [0, 1], { ...CLAMP, easing: out3 });
  const q = interpolate(c.to - f, [0, 3], [0, 1], CLAMP);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 64 }}>
      <div dir={dir} style={{ opacity: Math.min(p, q), transform: `translateY(${(1 - p) * 14}px) scale(${0.94 + 0.06 * p})`, maxWidth: 1500,
        background: C.petrol, color: C.white, fontFamily: fontOf(lang), fontWeight: 700, fontSize: lang === 'ar' ? 50 : 46, lineHeight: lang === 'ar' ? 1.5 : 1.3,
        padding: lang === 'ar' ? '10px 34px 14px' : '14px 34px', borderRadius: 10, boxShadow: '0 10px 30px rgba(16,45,56,0.28)', borderBottom: `6px solid ${C.teal}`, textAlign: 'center' }}>{c.text}</div>
    </AbsoluteFill>
  );
};

// A number the narration says, big over a scrim: it slams in (or rolls up), holds, and goes.
const BigNumber: React.FC<{ text: string; sub: string; tone: string; lang: string; dur: number; roll?: number }> = ({ text, sub, tone, lang, dur, roll }) => {
  const f = useCurrentFrame();
  const inP = interpolate(f, [0, 6], [0, 1], { ...CLAMP, easing: out3 });
  const outP = interpolate(f, [dur - 6, dur], [1, 0], CLAMP);
  const slam = interpolate(f, [0, 7], [1.5, 1], { ...CLAMP, easing: outBack });
  const shown = roll ? Math.round(roll * interpolate(f, [0, 16], [0, 1], { ...CLAMP, easing: Easing.out(Easing.quad) })).toLocaleString('en-US') : text;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: outP }}>
      <AbsoluteFill style={{ background: C.petrol, opacity: 0.8 * inP }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 26 }}>
        <div style={{ fontFamily: NUM, fontWeight: 800, fontSize: 300, lineHeight: 1, letterSpacing: -10, color: C.white, transform: `scale(${roll ? 1 : slam})`, opacity: inP,
          textShadow: '0 12px 40px rgba(0,0,0,0.25)', fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ background: TONE[tone], padding: '0 40px 10px', borderRadius: 14, display: 'inline-block' }}>{shown}</span>
        </div>
        <div dir={dir} style={{ fontFamily: fontOf(lang), fontWeight: 700, fontSize: 54, lineHeight: 1.35, color: C.white, background: C.petrol, padding: lang === 'ar' ? '4px 28px 12px' : '8px 28px', borderRadius: 10,
          opacity: interpolate(f, [5, 12], [0, 1], CLAMP), transform: `translateY(${interpolate(f, [5, 12], [16, 0], { ...CLAMP, easing: out3 })}px)` }}>{sub}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// A white flash at a hit.
export const Flash: React.FC<{ len?: number; peak?: number; color?: string }> = ({ len = 6, peak = 0.75, color = C.white }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ pointerEvents: 'none', background: color, opacity: interpolate(f, [0, len], [peak, 0], CLAMP) }} />;
};

// A ring that pulses out from a box (the 9% lands; the approval lands).
const Pulse: React.FC<{ b: Box; keys: Key[]; at0: number; color: string }> = ({ b, keys, at0, color }) => {
  const f = useCurrentFrame();
  const g = f - at0;
  if (g < 0 || g > 24) return null;
  const k = camAt(keys, f / 30);
  const s = k[1];
  const cx = Math.min(1920 - 960 / s, Math.max(960 / s, k[2])), cy = Math.min(1080 - 540 / s, Math.max(540 / s, k[3]));
  const x = 960 + (b[0] - cx) * s, y = 540 + (b[1] - cy) * s, w = b[2] * s, h = b[3] * s;
  const p = interpolate(g, [0, 24], [0, 1], { ...CLAMP, easing: out3 });
  return <div style={{ position: 'absolute', left: x - w / 2 - 30 * p, top: y - h / 2 - 30 * p, width: w + 60 * p, height: h + 60 * p, border: `${8 - 5 * p}px solid ${color}`, borderRadius: 18, opacity: 1 - p }} />;
};

// Strike chips: «لا أسماء» / «لا صوت» land on the words.
const Chips: React.FC<{ items: [number, string][]; lang: string }> = ({ items, lang }) => {
  const f = useCurrentFrame();
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return (
    <AbsoluteFill dir={dir} style={{ pointerEvents: 'none', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 28, paddingBottom: 120 }}>
      {items.map(([t0, text], i) => {
        const p = interpolate(f - t0, [0, 6], [0, 1], { ...CLAMP, easing: outBack });
        const bar = interpolate(f - t0, [3, 11], [52, 0], { ...CLAMP, easing: out3 });
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, opacity: Math.min(1, p * 1.4), transform: `scale(${0.6 + 0.4 * p})`, background: C.petrol, color: C.white, fontFamily: fontOf(lang), fontWeight: 700, fontSize: 70,
            padding: lang === 'ar' ? '8px 34px 16px' : '12px 34px', borderRadius: 14, boxShadow: '0 12px 36px rgba(16,45,56,0.35)', borderBottom: `6px solid ${C.critical}` }}>
            <svg width="64" height="64" viewBox="0 0 64 64" style={{ flex: 'none', marginTop: lang === 'ar' ? 10 : 0 }}>
              <circle cx="32" cy="32" r="25" fill="none" stroke={C.critical} strokeWidth="7" />
              <line x1="14" y1="14" x2="50" y2="50" stroke={C.critical} strokeWidth="7" strokeLinecap="round" strokeDasharray="52" strokeDashoffset={bar} />
            </svg>
            {text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// The feed cut: the picture jumps in slices for a few frames.
const Glitch: React.FC<{ children: React.ReactNode; at0: number }> = ({ children, at0 }) => {
  const f = useCurrentFrame();
  const g = f - at0;
  if (g < 0 || g > 8) return <>{children}</>;
  const slices = 6;
  return (
    <AbsoluteFill>
      {Array.from({ length: slices }, (_, i) => {
        const dx = (random(`g${f}-${i}`) - 0.5) * 120 * (1 - g / 9);
        return (
          <AbsoluteFill key={i} style={{ clipPath: `inset(${(i * 100) / slices}% 0 ${100 - ((i + 1) * 100) / slices}% 0)`, transform: `translateX(${dx}px)` }}>
            {children}
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(16,45,56,0.18) 0 2px, transparent 2px 6px)`, opacity: 1 - g / 9 }} />
    </AbsoluteFill>
  );
};

/* ---------- the shots ---------- */
type P = { tl: Timeline; s: Shot };
const dirOf = (tl: Timeline) => (tl.lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr';
const rel = (tl: Timeline, s: Shot, k: string) => (tl.ev[k] - s.from) / 30;   // an event, in seconds into the shot
const TakeIn: React.FC<P & { keys: Key[]; enter?: 'punch' | 'whip' | 'none'; shake?: [number, number] }> = ({ tl, s, keys, enter, shake }) => (
  <Camera keys={keys} enter={enter} dir={dirOf(tl)} shake={shake}><Take lang={tl.lang} id={s.take as string} tau0={s.tau0 as number} len={s.len as number} /></Camera>
);

// The cold open: the radio call over the petrol field; what the paramedic says lands as type; a live radio trace.
const Cold: React.FC<P> = ({ tl, s }) => {
  const f = useCurrentFrame();
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const audio = useAudioData(staticFile(tl.radio.file));
  const w = (kind: string) => tl.cold.find((x) => x.kind === kind) as ColdWord;
  const station = w('station'), fire = w('fire'), count = w('count'), eta = w('eta');
  const chips = ['red', 'yellow', 'green'].map((k) => w(k));
  const a = (t0: number, d = 6) => interpolate(f - t0, [0, d], [0, 1], { ...CLAMP, easing: out3 });
  const slam = (t0: number) => interpolate(f - t0, [0, 6], [1.35, 1], { ...CLAMP, easing: outBack });
  const big = f >= count.at ? count : fire;
  const bigOn = f >= fire.at;
  // the trace: the last 1.6 s of the radio in 72 slices, oldest to newest (RMS of each), so the voice scrolls through
  const NB = 72, WIN = 1.6;
  const bars: number[] = [];
  if (audio && f >= tl.radio.from) {
    const ch = audio.channelWaveforms[0], sr = audio.sampleRate;
    const now = (f - tl.radio.from) / 30;
    for (let i = 0; i < NB; i++) {
      const t0 = now - WIN + (i * WIN) / NB;
      const a0 = Math.max(0, Math.floor(t0 * sr)), a1 = Math.min(ch.length, Math.floor((t0 + WIN / NB) * sr));
      let e = 0, n = 0;
      for (let j = a0; j < a1; j += 4) { e += ch[j] * ch[j]; n++; }
      bars.push(n ? Math.min(1, Math.sqrt(e / n) * 4.5) : 0);
    }
  }
  const leave = interpolate(f, [s.dur - 5, s.dur], [1, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: C.petrol, opacity: 1 }}>
      {/* a fine grid, the console's petrol rule */}
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${C.petrol2} 1px, transparent 1px), linear-gradient(90deg, ${C.petrol2} 1px, transparent 1px)`, backgroundSize: '96px 96px', opacity: 0.55 }} />
      <AbsoluteFill dir={dir} style={{ padding: '84px 120px', opacity: leave }}>
        {/* who is calling */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: a(station.at), transform: `translateY(${(1 - a(station.at)) * 18}px)` }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: C.critical, opacity: 0.55 + 0.45 * Math.abs(Math.sin(f / 6)) }} />
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: 40, color: C.white }}>{station.text}</div>
          <div style={{ fontFamily: NUM, fontSize: 36, color: C.onPetrol }}>{dir === 'rtl' ? '←' : '→'}</div>
          <div style={{ fontFamily: font, fontWeight: 500, fontSize: 36, color: C.onPetrol }}>{station.sub}</div>
        </div>
        {/* the eta, top end */}
        <div style={{ position: 'absolute', top: 76, insetInlineEnd: 120, opacity: a(eta.at), transform: `scale(${slam(eta.at)})`, fontFamily: font, fontWeight: 700, fontSize: 46, color: C.petrol, background: C.white, padding: '6px 26px', borderRadius: 10 }}>⏱ {eta.text}</div>
        {/* the big word: fire, then the count */}
        {bigOn && (
          <div style={{ position: 'absolute', top: 250, insetInlineStart: 120, insetInlineEnd: 120 }}>
            {big === count && <div style={{ fontFamily: font, fontWeight: 700, fontSize: 54, color: C.warning, marginBottom: 6, opacity: a(count.at) }}>{fire.text}</div>}
            <div key={big.kind} style={{ fontFamily: font, fontWeight: 700, fontSize: big === count ? 210 : 250, lineHeight: 1.1, color: big === count ? C.white : C.warning, transform: `scale(${slam(big.at)})`, transformOrigin: dir === 'rtl' ? 'right center' : 'left center' }}>{big.text}</div>
          </div>
        )}
        {/* the triage chips */}
        <div style={{ position: 'absolute', top: 600, insetInlineStart: 120, display: 'flex', gap: 26 }}>
          {chips.map((c, i) => (
            <div key={i} style={{ opacity: a(c.at, 5), transform: `scale(${f >= c.at ? slam(c.at) : 0.8})`, fontFamily: font, fontWeight: 700, fontSize: 64, color: C.white, background: TONE[c.kind === 'red' ? 'critical' : c.kind === 'yellow' ? 'warning' : 'stable'],
              padding: tl.lang === 'ar' ? '4px 34px 12px' : '8px 34px', borderRadius: 12 }}>{c.text}</div>
          ))}
        </div>
      </AbsoluteFill>
      {/* the radio trace */}
      <div style={{ position: 'absolute', left: 120, right: 120, top: 800, height: 180, display: 'flex', alignItems: 'center', gap: 6, opacity: leave }}>
        {Array.from({ length: 72 }, (_, i) => {
          const v = bars.length ? bars[dir === 'rtl' ? 71 - i : i] : 0.02;
          const h = 6 + v * 170;
          return <div key={i} style={{ flex: 1, height: h, background: i % 9 === 0 ? C.tealTint : C.teal, borderRadius: 3, opacity: 0.85 }} />;
        })}
      </div>
    </AbsoluteFill>
  );
};

// The title slam: the name on the bar where the music starts.
const Title: React.FC<P> = ({ tl, s }) => {
  const f = useCurrentFrame();
  const dir = dirOf(tl);
  const p = interpolate(f, [0, 8], [1.18, 1], { ...CLAMP, easing: out3 });
  const bar = interpolate(f, [2, 12], [0, 1], { ...CLAMP, easing: ease });
  const push = interpolate(f, [8, s.dur], [1, 1.04], CLAMP);
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', transform: `scale(${p * push})` }}>
        <div dir={dir} style={{ display: 'flex', alignItems: 'center', gap: 48 }}>
          <Img src={staticFile('img/logo.png')} style={{ width: 210, height: 210, objectFit: 'contain', background: C.white, borderRadius: 34, padding: 18 }} />
          <div>
            <div style={{ fontFamily: fontOf(tl.lang), fontWeight: 700, fontSize: tl.lang === 'ar' ? 230 : 210, lineHeight: 1.05, color: C.white, letterSpacing: tl.lang === 'en' ? -6 : 0 }}>{tl.end.name}</div>
            <div style={{ height: 18, background: C.teal, transformOrigin: dir === 'rtl' ? 'right' : 'left', transform: `scaleX(${bar})`, marginTop: 10 }} />
          </div>
        </div>
      </AbsoluteFill>
      <Sequence durationInFrames={6}><Flash /></Sequence>
    </AbsoluteFill>
  );
};

const Tonight: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const hero = box(L, 's03', 'hero');
  return <TakeIn {...p} enter="whip" keys={[K(0, 1.0, CENTER), K(end, 1.1, mid(hero, [960, 540, 0, 0] as Box, 0.6))]} />;
};
const Roster: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const hero = box(L, 's03', 'hero');
  const z = fit(hero, 1.9, 1.06);
  return <TakeIn {...p} keys={[K(0, z, at(hero)), K(end, z * 1.05, at(hero))]} />;
};
const Futures: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const c0 = box(L, 's04', 'col0'), c8 = box(L, 's04', 'col8'), plot = box(L, 's04', 'plot');
  const y = (plot[1] + c0[1]) / 2;
  const tau = (t: number) => ((p.s.tau0 as number) / 30) + t;             // take seconds at shot time t
  const col = (t: number) => Math.max(0, Math.min(1, (tau(t) - 0.6) / (8 * 0.56)));
  const x = (t: number) => c0[0] + (c8[0] - c0[0]) * col(t);
  return <TakeIn {...p} enter="whip" keys={[K(0, 1.12, at(plot)), K(0.7, 1.5, [x(0.7), y]), K(end, 1.55, [x(end), y])]} />;
};
const Twelve: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const num = box(L, 's03', 'heroNum'), kpi = box(L, 's03', 'riskKpi');
  return <TakeIn {...p} keys={[K(0, 1.6, at(kpi)), K(0.5, 2.5, at(num)), K(end, 2.62, at(num))]} />;
};
const EmsA: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const words = box(L, 's05', 'words'), player = box(L, 's05', 'player');
  const u = union(words, player);
  return <TakeIn {...p} enter="whip" keys={[K(0, fit(u, 1.8) * 0.94, at(u)), K(end, fit(u, 1.8), at(words))]} />;
};
const EmsB: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const fields = box(L, 's05', 'fields'), send = box(L, 's05', 'send');
  const z = fit(fields, 1.7);
  return <TakeIn {...p} keys={[K(0, z, at(fields)), K(end * 0.55, z * 1.02, at(fields)), K(end, z * 1.08, mid(fields, send, 0.6))]} />;
};
const EmsC: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const hl7 = box(L, 's05', 'hl7'), out = box(L, 's05', 'out');
  const z = fit(out, 1.7);
  return (
    <AbsoluteFill>
      <TakeIn {...p} keys={[K(0, z, at(out)), K(end, z * 1.06, at(hl7))]} />
      <Chips lang={p.tl.lang} items={[[p.tl.ev.names - p.s.from, p.tl.labels.names], [p.tl.ev.voice - p.s.from, p.tl.labels.voice]]} />
    </AbsoluteFill>
  );
};
// The jump: «وبثواني…» pushes in on the risk; the drop snaps onto the number as the take turns 12% into 31%; then the
// futures' line chart, redrawn.
const Jump: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const num = box(L, 's06', 'heroNum'), kpi = box(L, 's06', 'riskKpi'), line = box(L, 's06', 'line');
  const d = rel(p.tl, p.s, 'drop'), n31 = rel(p.tl, p.s, 'n31');
  const keys: Key[] = [K(0, 1.3, at(kpi)), K(d - 0.05, 1.75, at(kpi)), K(d, 2.7, at(num)), K(Math.max(d + 0.2, n31 + 1.0), 2.8, at(num)), K(end, fit(line, 1.6), at(line))];
  return (
    <AbsoluteFill>
      <TakeIn {...p} enter="punch" keys={keys} shake={[Math.round(d * 30), 18]} />
      <Sequence from={Math.round(d * 30)} durationInFrames={6}><Flash peak={0.85} /></Sequence>
    </AbsoluteFill>
  );
};
const Why: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const lead = box(L, 's07', 'lead');
  const z = fit(lead, 1.8, 1.06);
  return <TakeIn {...p} enter="whip" keys={[K(0, z * 0.96, at(lead)), K(end, z * 1.02, at(lead))]} />;
};
const Ask: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const side = box(L, 's08a', 'side'), dec = box(L, 's08a', 'decide');
  const u = union(side, dec);
  const z = fit(u, 1.7);
  return <TakeIn {...p} enter="whip" keys={[K(0, z * 0.95, at(u)), K(end, z * 1.05, at(side))]} />;
};
const Approve: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const card = box(L, 's08b', 'decide');
  const z = Math.min(1.6, fit(card, 1.6));
  return <TakeIn {...p} keys={[K(0, z, at(card)), K(end, z * 1.05, at(card))]} />;
};
const Nine: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  // the panel re-lays out when the nurse is confirmed, so the camera goes to where the 9% box ends up (s08cEnd)
  const plan = box(L, 's08c', 'plan'), panel = box(L, 's08c', 'panel'), risk = box(L, 's08cEnd', 'riskBox');
  const all = union(plan, panel);
  const za = fit(all, 1.3, 1.04), zr = fit(risk, 2.0, 1.25);
  const n9 = rel(p.tl, p.s, 'n9');
  const keys: Key[] = [K(0, za, at(all)), K(Math.max(0.1, n9 - 0.25), za * 1.03, at(all)), K(n9 + 0.3, zr, at(risk)), K(end, zr * 1.03, at(risk))];
  return (
    <AbsoluteFill>
      <TakeIn {...p} enter="whip" keys={keys} />
      <Pulse b={risk} keys={keys} at0={Math.round((n9 + 0.3) * 30)} color={C.stable} />
    </AbsoluteFill>
  );
};
const Network: React.FC<P> = (p) => {
  const end = p.s.dur / 30, L = p.tl.lang;
  const grid = box(L, 's09', 'grid'), side = box(L, 's09', 'side'), text = box(L, 's09', 'text');
  const bed = rel(p.tl, p.s, 'bed'), tr = rel(p.tl, p.s, 'transfer'), yes = rel(p.tl, p.s, 'yes');
  const zs = fit(side, 1.7), zt = fit(text, 1.8);
  // a slow push from the side card into the text card while the line plays, so the hold before «موافقة» never sits still
  const keys: Key[] = [K(0, 1.05, at(grid)), K(Math.max(0.3, bed + 0.3), 1.25, at(grid)), K(tr + 0.2, zs * 0.95, at(side)), K(Math.max(tr + 0.3, yes - 0.6), zt * 1.04, at(text)), K(end, zt * 1.12, at(text))];
  return (
    <AbsoluteFill>
      <TakeIn {...p} enter="whip" keys={keys} />
      <Pulse b={text} keys={keys} at0={Math.round(yes * 30)} color={C.teal} />
    </AbsoluteFill>
  );
};
const Cut: React.FC<P> = (p) => {
  const end = p.s.dur / 30;
  const st = rel(p.tl, p.s, 'stop');
  const keys: Key[] = [K(0, 1.0, CENTER), K(st, 1.06, CENTER), K(end, 1.16, [960, 430])];
  return (
    <Glitch at0={Math.round(st * 30)}>
      <TakeIn {...p} enter="whip" keys={keys} />
    </Glitch>
  );
};

// The end card: the four phrases of the last line land one by one on the petrol field, then the name and the notes.
const End: React.FC<P> = ({ tl, s }) => {
  const f = useCurrentFrame();
  const dir = dirOf(tl);
  const font = fontOf(tl.lang);
  const words = tl.endWords.map((w) => ({ at: w.at - s.from, text: w.text }));
  const lastAt = words[words.length - 1].at;
  const a = (t0: number, d = 8) => interpolate(f - t0, [0, d], [0, 1], { ...CLAMP, easing: out3 });
  const notesAt = lastAt + 22;
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      <Sequence durationInFrames={6}><Flash peak={0.6} /></Sequence>
      <AbsoluteFill dir={dir} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', padding: '0 110px', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {words.map((w, i) => {
            const p = a(w.at, 6);
            const first = i === 0;
            const active = f >= w.at && (i === words.length - 1 || f < words[i + 1].at);
            return (
              <div key={i} style={{ fontFamily: font, fontWeight: 700, fontSize: first ? 170 : tl.lang === 'en' ? 86 : 92, whiteSpace: 'nowrap', lineHeight: tl.lang === 'ar' ? 1.35 : 1.1, color: first ? C.white : active || f >= notesAt ? C.white : C.onPetrol,
                opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${interpolate(f - w.at, [0, 6], [1.12, 1], { ...CLAMP, easing: out3 })})`, transformOrigin: dir === 'rtl' ? 'right center' : 'left center' }}>
                {first ? <span style={{ display: 'inline-block', borderBottom: `14px solid ${C.teal}`, paddingBottom: 4, marginBottom: 26 }}>{w.text}</span> : w.text}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28, alignItems: 'center', textAlign: 'center' }}>
          <Img src={staticFile('img/logo.png')} style={{ width: 240, background: C.white, borderRadius: 38, padding: 20, opacity: a(notesAt - 6), transform: `translateY(${(1 - a(notesAt - 6)) * 18}px) scale(${interpolate(f - notesAt + 6, [0, 8], [0.9, 1], { ...CLAMP, easing: outBack })})` }} />
          <div style={{ fontFamily: font, fontWeight: 600, fontSize: 30, lineHeight: 1.55, color: C.white, opacity: a(notesAt) }}>{tl.end.note.split(' · ').map((part, i) => <div key={i}>{part}</div>)}</div>
          <div style={{ fontFamily: font, fontSize: 24, lineHeight: 1.5, color: C.onPetrol, opacity: a(notesAt + 6) }}>{tl.end.credit}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const SHOT: Record<string, React.FC<P>> = {
  cold: Cold, title: Title, tonight: Tonight, roster: Roster, futures: Futures, twelve: Twelve, emsA: EmsA, emsB: EmsB, emsC: EmsC,
  jump: Jump, why: Why, ask: Ask, approve: Approve, nine: Nine, network: Network, cut: Cut, end: End
};

/* ---------- sound ---------- */
// The music: the quiet build lifted under the narration, the drop full, ducked under the voice after it; a dead stop
// while the feed is cut; faded at the end. Without narration (a live voice-over) it sits lower and never ducks.
function musicVolume(tl: Timeline, vo: boolean) {
  const spans = vo ? tl.voice.map((l) => [l.speech[0] - 4, l.speech[1] + 4, l.n] as [number, number, string]) : [];
  const { drop, stop, fade } = tl.music;
  return (f: number) => {
    let g = vo ? 1 : 0.6;
    let d = 1;
    for (const [a, b, n] of spans) {
      const depth = f < drop ? 0.56 : n === '06' ? 0.7 : 0.5;
      const R = 7;
      if (f < a - R || f > b + R) continue;
      const k = f < a ? (a - f) / R : f > b ? (f - b) / R : 0;
      d = Math.min(d, depth + (1 - depth) * k);
    }
    g *= d;
    if (f >= stop[0] && f < stop[1]) g *= interpolate(f, [stop[0], stop[0] + 2], [1, 0], CLAMP);
    g *= interpolate(f, fade, [1, 0], CLAMP);
    return Math.min(1, g);
  };
}

export const Film: React.FC<{ tl: Timeline; vo: boolean }> = ({ tl, vo }) => {
  useFonts();
  const vol = musicVolume(tl, vo);
  const title = tl.shots[1];
  const end = tl.shots[tl.shots.length - 1];
  const product = (f: number) => f >= title.from + title.dur && f < end.from;
  const music = staticFile(tl.music.file);
  const kin = (id: string) => tl.kin.find((k) => k.id === id);
  const n2000 = kin('n2000'), n31 = kin('n31');
  return (
    <AbsoluteFill style={{ background: C.petrol }}>
      {tl.shots.map((s) => {
        const Comp = SHOT[s.id];
        return <Sequence key={s.id} from={s.from} durationInFrames={s.dur}><Comp tl={tl} s={s} /></Sequence>;
      })}
      {/* the numbers the narration says, over the picture */}
      {n2000 && <Sequence from={n2000.at - 2} durationInFrames={34}><BigNumber text={n2000.text} sub={n2000.sub} tone="teal" lang={tl.lang} dur={34} roll={n2000.value} /></Sequence>}
      {n31 && <Sequence from={n31.at - 1} durationInFrames={30}><BigNumber text={n31.text} sub={n31.sub} tone="critical" lang={tl.lang} dur={30} /></Sequence>}
      {/* the simulation badge on every product frame (§1 rule 6) */}
      <Sequence from={title.from + title.dur} durationInFrames={end.from - title.from - title.dur}><Badge text={tl.badge} lang={tl.lang} /></Sequence>
      <Sequence from={0} durationInFrames={title.from + title.dur}><Badge text={tl.badge} lang={tl.lang} dark /></Sequence>
      {vo && <Captions caps={tl.caps.filter((c) => product(c.from))} lang={tl.lang} />}
      {/* sound */}
      <Sequence from={tl.radio.from} durationInFrames={tl.radio.dur + 6}><Audio src={staticFile(tl.radio.file)} volume={0.95} /></Sequence>
      {tl.music.segs.map((g, i) => {
        const to = g.to ?? tl.total;
        return (
          <Sequence key={'m' + i} from={g.from} durationInFrames={to - g.from + (g.to ? 1 : 0)}>
            <Audio src={music} startFrom={Math.round(g.track * 30)} volume={(f) => vol(g.from + f) * (g.to ? interpolate(f, [to - g.from - 1, to - g.from + 1], [1, 0], CLAMP) : i > 0 ? interpolate(f, [0, 1], [0, 1], CLAMP) : 1)} />
          </Sequence>
        );
      })}
      {vo && tl.voice.map((l) => <Sequence key={'v' + l.n} from={l.from} durationInFrames={l.dur + 6}><Audio src={staticFile(l.file)} volume={1} /></Sequence>)}
      {tl.sfx.map(([t0, file, v], i) => <Sequence key={'x' + i} from={t0} durationInFrames={75}><Audio src={staticFile('audio/' + file)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};
