import React from 'react';
import { AbsoluteFill, Audio, Img, Loop, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { C, CLAMP, Flash, NUM, ease, fontOf, out3, outBack, useFonts } from './Film';

/* The business model canvas film (Wed 2/12 night), «الكانفس الحي»: the canvas of the PDF (Tebyan-Business-Model-
   Canvas.pdf) comes alive. A heartbeat line draws its nine cards; on the music's downbeats the heartbeat reaches each
   card in the PDF's order, the card opens to the full frame as a live shot with the judge's question and the canvas's
   answer, then closes back into its place, still playing. In the music's silence the whole canvas is alive; on the
   drop the PDF's title, «بينباع للمستشفيات. بينستخدم عند محطة التمريض. وسعره… بالسرير.»; two bars later a dead stop,
   and the canvas holds for the presenter. Only the business model: no product screens (the user: «i need only for the
   bussines model»). film/scripts/canvas.py writes the timeline (src/canvas-<lang>.json), the music and the clips. */

type St = { at: number; big: string; line?: string; tag?: string; size?: number };
type Cell = {
  n: number; icon: string; block: string; q: string; open: number; close: number; st: St[]; tag?: string;
  card: { head: string; sub: string };
  clip: { file: string; loop: number; rate: number; focus: [number, number]; flip?: boolean };
};
export type CanvasTimeline = {
  lang: 'ar' | 'en';
  fps: number;
  total: number;
  music: { file: string; stop: number; drop: number; bpm: number; downbeats: number[] };
  open: { end: number; draw: number; lines: { at: number; text: string }[]; spikes: number[] };
  header: { label: string; sub: string };
  cells: Cell[];
  breath: number;
  drop: number;
  title: { at: number; text: string }[];
  titleLine: string;
  settle: number;
  stop: number;
  ai: string;
  note: string;
  sfx: [number, string, number, number?][];
};

const W = 1920, H = 1080;
const DARK = '#061419', ECG = '#3DDC97', TEAL_L = '#4FC3C4';
const SCRIM = 'rgba(4,14,18,';
// The PDF's layout: five cards on top, four below (the cost structure wide), the heartbeat in the gap between the rows.
const X0 = 30, XW = 1860, G = 16;
const TOP = { y: 172, h: 440 }, BOT = { y: 692, h: 356 };
const LINE_Y = 652;
type Rect = [number, number, number, number];

function layout(ar: boolean): Record<number, Rect> {
  const r: Record<number, Rect> = {};
  const wt = (XW - 4 * G) / 5;
  for (let i = 0; i < 5; i++) r[i + 1] = [X0 + i * (wt + G), TOP.y, wt, TOP.h];
  const bw = [378, 344, 344, 742];
  const k = (XW - 3 * G) / bw.reduce((a, b) => a + b, 0);
  let x = X0;
  bw.forEach((w, i) => { r[i + 6] = [x, BOT.y, w * k, BOT.h]; x += w * k + G; });
  // Arabic reads from the right: card 1 is on the right
  if (ar) for (const n of Object.keys(r)) { const [x1, y, w, h] = r[+n]; r[+n] = [W - x1 - w, y, w, h]; }
  return r;
}

// a shake that decays over 14 frames from frame `at`
function shake(f: number, at: number, amp: number) {
  const k = f - at;
  if (k < 0 || k >= 14) return [0, 0];
  const a = amp * (1 - k / 14);
  return [(random('cx' + f) - 0.5) * 2 * a, (random('cy' + f) - 0.5) * 2 * a];
}

// one heartbeat (P, QRS, T) as a bump on the line, dx in pixels from its R peak
function beatAt(dx: number) {
  const g = (mu: number, w: number, a: number) => a * Math.exp(-((dx - mu) ** 2) / (2 * w * w));
  return g(-38, 7, 0.12) + g(-8, 3, -0.15) + g(0, 4, 1) + g(8, 3.5, -0.3) + g(40, 12, 0.25);
}

/* ---------- the cards' icons (after the PDF's) ---------- */
const Icon: React.FC<{ name: string; size: number }> = ({ name, size }) => {
  const s = { fill: 'none', stroke: C.white, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const body: Record<string, React.ReactNode> = {
    target: <><circle cx={16} cy={16} r={11} {...s} /><circle cx={16} cy={16} r={6.5} {...s} /><circle cx={16} cy={16} r={2.2} fill={C.white} /></>,
    gem: <><path d="M9 6h14l5 6-12 15L4 12z" {...s} /><path d="M4 12h24M12 6l4 6 4-6M16 12v14" {...s} /></>,
    share: <><circle cx={8} cy={16} r={3.5} {...s} /><circle cx={24} cy={8} r={3.5} {...s} /><circle cx={24} cy={24} r={3.5} {...s} /><path d="M11.2 14.4l9.6-4.8M11.2 17.6l9.6 4.8" {...s} /></>,
    people: <><circle cx={16} cy={11} r={4.2} {...s} /><path d="M8 26c0-4.6 3.6-8 8-8s8 3.4 8 8" {...s} /><circle cx={7} cy={13.5} r={2.8} {...s} /><path d="M2.5 24c0-3 2-5.4 4.5-5.6" {...s} /><circle cx={25} cy={13.5} r={2.8} {...s} /><path d="M29.5 24c0-3-2-5.4-4.5-5.6" {...s} /></>,
    chart: <><path d="M6 27v-6M13 27v-10M20 27v-13M27 27v-17" {...s} strokeWidth={3.4} /><path d="M4 15l7-5 6 3 10-8" {...s} /></>,
    layers: <><path d="M16 5l11 6-11 6-11-6z" {...s} /><path d="M5 16l11 6 11-6M5 21l11 6 11-6" {...s} /></>,
    gear: <><circle cx={16} cy={16} r={9.6} fill="none" stroke={C.white} strokeWidth={4.6} strokeDasharray="3.6 3.94" /><circle cx={16} cy={16} r={7.3} {...s} /><circle cx={16} cy={16} r={2.8} {...s} /></>,
    link: <><circle cx={12} cy={16} r={6.5} {...s} /><circle cx={20} cy={16} r={6.5} {...s} /></>,
    stack: <><ellipse cx={16} cy={8} rx={9.5} ry={3.6} {...s} /><path d="M6.5 8v16c0 2 4.3 3.6 9.5 3.6s9.5-1.6 9.5-3.6V8M6.5 16c0 2 4.3 3.6 9.5 3.6s9.5-1.6 9.5-3.6" {...s} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 32 32">{body[name]}</svg>;
};

const Badge: React.FC<{ c: Cell; s: number }> = ({ c, s }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10 * s, flexShrink: 0 }}>
    <div style={{ width: 50 * s, height: 50 * s, borderRadius: 12 * s, background: `linear-gradient(160deg, ${C.teal}, ${C.tealDeep})`, display: 'flex',
      alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.35)' }}>
      <Icon name={c.icon} size={30 * s} />
    </div>
    <div style={{ width: 32 * s, height: 32 * s, borderRadius: 16 * s, background: C.petrol, border: `${1.5 * s}px solid ${TEAL_L}`, color: C.white,
      fontFamily: NUM, fontWeight: 700, fontSize: 17 * s, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.n}</div>
  </div>
);

// the honesty marker (as the intro's «مشهد تمثيلي»): a dashed pill on every qualifier the PDF gives
const Pill: React.FC<{ text: string; font: string; size: number; gap?: boolean }> = ({ text, font, size, gap = true }) => (
  <span style={{ display: 'inline-block', fontFamily: font, fontWeight: 600, fontSize: size, lineHeight: 1.3, padding: `${size * 0.12}px ${size * 0.55}px`,
    borderRadius: 6, border: `2px dashed ${C.onPetrol}`, color: C.white, whiteSpace: 'nowrap', verticalAlign: 'middle', marginInlineStart: gap ? size * 0.6 : 0 }}>{text}</span>
);

/* ---------- one card: dormant, then its open shot, then alive in its place ---------- */
const Card: React.FC<{ tl: CanvasTimeline; c: Cell; rect: Rect }> = ({ tl, c, rect }) => {
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  const start = ar ? 'right' : 'left';
  const lit = f >= c.open;
  // the open shot: the card grows to the full frame on its downbeat, and closes back into place before the next one
  const grow = interpolate(f, [c.open, c.open + 12], [0, 1], { ...CLAMP, easing: ease });
  const shrink = interpolate(f, [c.close - 14, c.close - 2], [1, 0], { ...CLAMP, easing: ease });
  const e = Math.min(grow, shrink);
  const full: Rect = [0, 0, W, H];
  const [x, y, w, h] = rect.map((v, i) => v + (full[i] - v) * e);
  // light: when the heartbeat reaches it, in the wave through the canvas in the music's silence, and a softer pulse on
  // each downbeat after the drop
  const flash = (at: number, d = 16) => interpolate(f - at, [0, 2, d], [0, 1, 0], CLAMP);
  let glow = Math.max(flash(c.open), flash(tl.breath + 10 + (c.n - 1) * 3, 18));
  for (const b of tl.music.downbeats) if (b > tl.drop && b < tl.stop) glow = Math.max(glow, 0.35 * flash(b, 12));
  const drawn = interpolate(f, [tl.open.draw + 44, tl.open.draw + 56], [0, 1], CLAMP);
  const chrome = 1 - Math.min(1, e * 2.5);
  const summary = interpolate(f, [c.close - 4, c.close + 8], [0, 1], CLAMP);
  const detail = Math.min(interpolate(f, [c.open + 8, c.open + 14], [0, 1], CLAMP), interpolate(f, [c.close - 17, c.close - 12], [1, 0], CLAMP));
  const qIn = interpolate(f - c.open - 8, [0, 8], [0, 1], { ...CLAMP, easing: out3 });
  const v = c.clip;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, zIndex: e > 0 ? 10 : 1, borderRadius: 18 * (1 - e),
      boxShadow: glow > 0.01 ? `0 0 ${46 * glow}px rgba(61,220,151,${0.7 * glow})` : undefined }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 18 * (1 - e), overflow: 'hidden',
        background: lit ? DARK : c.n === 2 ? 'rgba(15,139,141,0.34)' : 'rgba(28,67,82,0.45)', opacity: lit ? 1 : drawn }}>
        {lit && (
          <Sequence from={c.open} layout="none">
            <Loop durationInFrames={v.loop} layout="none">
              <OffthreadVideo src={staticFile(v.file)} muted playbackRate={v.rate}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${v.focus[0] * 100}% ${v.focus[1] * 100}%`,
                  transform: v.flip ? 'scaleX(-1)' : undefined }} />
            </Loop>
          </Sequence>
        )}
        {lit && <AbsoluteFill style={{ background: `linear-gradient(180deg, ${SCRIM}0.8) 0%, ${SCRIM}0.15) 30%, ${SCRIM}0.3) 52%, ${SCRIM}0.93) 100%)`, opacity: 1 - e }} />}
        {lit && <AbsoluteFill style={{ background: `linear-gradient(${ar ? 270 : 90}deg, ${SCRIM}0.9) 0%, ${SCRIM}0.74) 42%, ${SCRIM}0.36) 64%, ${SCRIM}0) 84%)`, opacity: e }} />}
        {lit && <AbsoluteFill style={{ background: `linear-gradient(180deg, ${SCRIM}0.5) 0%, ${SCRIM}0) 22%, ${SCRIM}0) 76%, ${SCRIM}0.6) 100%)`, opacity: e }} />}
        {/* the card on the canvas: icon, number, the block's name; once it has been opened, its answer in two lines */}
        <div dir={dir} style={{ position: 'absolute', top: 0, [start]: 0, width: rect[2], height: rect[3], padding: 18, boxSizing: 'border-box', display: 'flex',
          flexDirection: 'column', justifyContent: 'space-between', opacity: chrome * (lit ? 1 : drawn) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Badge c={c} s={1} />
            <div style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 23 : 18, lineHeight: 1.15, letterSpacing: ar ? 0 : '0.05em', textTransform: ar ? 'none' : 'uppercase',
              color: lit ? C.white : C.onPetrol }}>{c.block}</div>
          </div>
          {summary > 0 && (
            <div style={{ opacity: summary, transform: `translateY(${(1 - summary) * 10}px)` }}>
              <div style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 24 : 22, lineHeight: 1.3, color: C.white }}>{c.card.head}</div>
              <div style={{ fontFamily: font, fontWeight: 500, fontSize: ar ? 19 : 17, lineHeight: 1.35, color: C.onPetrol, marginTop: 6 }}>{c.card.sub}</div>
            </div>
          )}
        </div>
        {/* the open shot: the judge's question, then the canvas's answer, one statement per downbeat */}
        {detail > 0 && (
          <div dir={dir} style={{ position: 'absolute', top: 0, [start]: 0, width: W, height: H, padding: '92px 120px', boxSizing: 'border-box', opacity: detail }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
              <Badge c={c} s={1.3} />
              <div style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 34 : 25, letterSpacing: ar ? 0 : '0.14em', textTransform: ar ? 'none' : 'uppercase', color: C.white }}>{c.block}</div>
              {c.tag && <Pill text={c.tag} font={font} size={ar ? 26 : 22} />}
            </div>
            <div style={{ marginTop: 40, fontFamily: font, fontWeight: 600, fontSize: ar ? 76 : 68, lineHeight: 1.25, color: C.onPetrol, opacity: qIn,
              transform: `translateY(${(1 - qIn) * 20}px)`, textShadow: '0 1px 3px rgba(0,0,0,0.8), 0 4px 24px rgba(0,0,0,0.6)' }}>{c.q}</div>
            <div style={{ position: 'relative', marginTop: 30 }}>
              {c.st.map((s, k) => {
                const next = k + 1 < c.st.length ? c.st[k + 1].at : c.close + 99;
                if (f < s.at - 1 || f >= next + 1) return null;
                const pin = interpolate(f - s.at, [0, 7], [0, 1], { ...CLAMP, easing: out3 });
                const slam = interpolate(f - s.at, [0, 7], [1.16, 1], { ...CLAMP, easing: outBack });
                const pout = interpolate(f, [next - 5, next], [0, 1], CLAMP);
                const pl = interpolate(f - s.at - 5, [0, 8], [0, 1], { ...CLAMP, easing: out3 });
                return (
                  <div key={k} style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: 1 - pout, transform: `translateY(${-30 * pout}px)` }}>
                    <div style={{ fontFamily: font, fontWeight: 700, fontSize: s.size ?? (ar ? 116 : 104), lineHeight: ar ? 1.28 : 1.06, color: C.white, maxWidth: 1250,
                      opacity: pin, transform: `scale(${slam})`, transformOrigin: ar ? 'right top' : 'left top', textShadow: '0 2px 4px rgba(0,0,0,0.6), 0 4px 30px rgba(0,0,0,0.6)' }}>{s.big}</div>
                    {s.line && (
                      <div style={{ marginTop: 22, fontFamily: font, fontWeight: 500, fontSize: ar ? 42 : 38, lineHeight: 1.45, color: 'rgba(255,255,255,0.9)', maxWidth: 1180,
                        opacity: pl, transform: `translateY(${(1 - pl) * 16}px)`, textShadow: '0 1px 3px rgba(0,0,0,0.85), 0 3px 18px rgba(0,0,0,0.7)' }}>
                        {s.line}{s.tag && <Pill text={s.tag} font={font} size={ar ? 30 : 27} />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ position: 'absolute', bottom: 40, [ar ? 'left' : 'right']: 44, fontFamily: font, fontWeight: 600, fontSize: 22, lineHeight: 1.4, padding: '5px 14px',
              borderRadius: 4, border: `2px dashed ${C.onPetrol}`, color: C.white }}>{tl.ai}</div>
          </div>
        )}
      </div>
      {/* the card's edge, over its footage */}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 18 * (1 - e), pointerEvents: 'none',
        border: `2px solid rgba(${lit ? '79,195,196,0.95' : '15,139,141,0.7'})`, opacity: (1 - e) * drawn }} />
      {glow > 0.01 && <div style={{ position: 'absolute', inset: 0, borderRadius: 18 * (1 - e), border: `3px solid rgba(255,255,255,${glow})`, opacity: 1 - e }} />}
    </div>
  );
};

/* ---------- the heartbeat: it sweeps in, draws the canvas, and carries the beat from card to card ---------- */
const Heartbeat: React.FC<{ tl: CanvasTimeline; rects: Record<number, Rect> }> = ({ tl, rects }) => {
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar';
  const A = 64;
  const xa = X0, xb = X0 + XW;
  const fromStart = (p: number) => (ar ? xb - p * (xb - xa) : xa + p * (xb - xa));
  // the opening sweep: the cursor runs across in the first bar; each spike is drawn where the cursor was at its beat
  const sweep = interpolate(f, [0, tl.open.draw], [0, 1], CLAMP);
  const spikes: { x: number; a: number }[] = tl.open.spikes.map((s) => ({ x: fromStart(s / tl.open.draw), a: f >= s ? 1 : 0 }));
  // each card's heartbeat: a blip glides from the last card to this one, then a beat under (or over) it
  const cx = (n: number) => rects[n][0] + rects[n][2] / 2;
  let dot = -1;
  tl.cells.forEach((c, i) => {
    const up = c.n <= 5 ? 1 : -1;
    const k = f - c.open;
    if (k >= -2 && k < 22) spikes.push({ x: cx(c.n), a: up * interpolate(k, [-2, 0, 22], [0, 1.1, 0], CLAMP) });
    const x0 = i === 0 ? fromStart(1) : cx(tl.cells[i - 1].n);
    if (k >= -10 && k < 0) dot = x0 + (cx(c.n) - x0) * interpolate(k, [-10, 0], [0, 1], { ...CLAMP, easing: ease });
  });
  // the wave in the music's silence: one beat runs across the whole canvas
  const wk = f - tl.breath - 10;
  if (wk >= 0 && wk < 32) spikes.push({ x: fromStart(wk / 30), a: 1.2 });
  const pts: string[] = [];
  const N = 320;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    if (p > sweep) break;
    const xx = fromStart(p);
    let yy = 0;
    for (const s of spikes) if (Math.abs(xx - s.x) < 90) yy += s.a * beatAt(xx - s.x);
    pts.push(`${xx.toFixed(1)},${(LINE_Y - yy * A).toFixed(1)}`);
  }
  const head = sweep < 1 ? pts[pts.length - 1] : null;
  const fade = interpolate(f, [tl.drop, tl.drop + 6], [1, 0.5], CLAMP);
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 2, filter: `drop-shadow(0 0 8px ${ECG})`, opacity: fade }}>
      {pts.length > 1 && <polyline points={pts.join(' ')} fill="none" stroke={ECG} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />}
      {head && <circle cx={+head.split(',')[0]} cy={+head.split(',')[1]} r={8} fill={C.white} />}
      {dot >= 0 && <circle cx={dot} cy={LINE_Y} r={7} fill={C.white} />}
    </svg>
  );
};

// the canvas drawn by the heartbeat: each card's outline, in the PDF's order, in the second bar
const Outlines: React.FC<{ tl: CanvasTimeline; rects: Record<number, Rect> }> = ({ tl, rects }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [tl.open.draw + 46, tl.open.draw + 58], [1, 0], CLAMP);
  if (f < tl.open.draw || out <= 0) return null;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, zIndex: 3, opacity: out, filter: `drop-shadow(0 0 6px ${ECG})` }}>
      {tl.cells.map((c) => {
        const [x, y, w, h] = rects[c.n];
        const p = interpolate(f, [tl.open.draw + (c.n - 1) * 4, tl.open.draw + (c.n - 1) * 4 + 16], [0, 1], { ...CLAMP, easing: ease });
        return <rect key={c.n} x={x + 1} y={y + 1} width={w - 2} height={h - 2} rx={18} pathLength={1} fill="none" stroke={ECG} strokeWidth={3}
          strokeDasharray="1 1" strokeDashoffset={1 - p} />;
      })}
    </svg>
  );
};

const Header: React.FC<{ tl: CanvasTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  const inA = interpolate(f, [tl.open.draw + 18, tl.open.draw + 34], [0, 1], { ...CLAMP, easing: out3 });
  const tIn = interpolate(f, [tl.settle + 2, tl.settle + 14], [0, 1], { ...CLAMP, easing: out3 });
  return (
    <div dir={dir} style={{ position: 'absolute', top: 30, left: 40, right: 40, height: 120, display: 'flex', alignItems: 'center', gap: 26, zIndex: 3, opacity: inA }}>
      <Img src={staticFile('img/logo.png')} style={{ width: 104, height: 104 }} />
      <div style={{ width: 2, height: 86, background: C.rule }} />
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
          <div style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 30 : 24, letterSpacing: ar ? 0 : '0.32em', color: TEAL_L }}>{tl.header.label}</div>
          {tl.header.sub && <div style={{ fontFamily: NUM, fontWeight: 600, fontSize: 16, letterSpacing: '0.3em', color: C.onPetrol }}>{tl.header.sub}</div>}
        </div>
        <div style={{ marginTop: 8, fontFamily: font, fontWeight: 700, fontSize: ar ? 42 : 40, lineHeight: 1.25, color: C.white, whiteSpace: 'nowrap', opacity: tIn,
          transform: `translateY(${(1 - tIn) * 12}px)` }}>{tl.titleLine}</div>
      </div>
    </div>
  );
};

// «9 أسئلة لازم يجاوبها أي مشروع. هاي أجوبتنا.» over the heartbeat, before it draws the canvas
const Opening: React.FC<{ tl: CanvasTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  const out = interpolate(f, [tl.open.draw - 2, tl.open.draw + 10], [1, 0], CLAMP);
  if (out <= 0) return null;
  return (
    <AbsoluteFill dir={dir} style={{ zIndex: 4, justifyContent: 'center', alignItems: 'center', paddingBottom: 200, opacity: out }}>
      {tl.open.lines.map((l, i) => {
        const p = interpolate(f - l.at, [0, 9], [0, 1], { ...CLAMP, easing: out3 });
        return (
          <div key={i} style={{ fontFamily: font, fontWeight: i ? 700 : 600, fontSize: ar ? 84 : 76, lineHeight: 1.3, color: i ? TEAL_L : C.white, opacity: p,
            transform: `translateY(${(1 - p) * 22}px)` }}>{l.text}</div>
        );
      })}
    </AbsoluteFill>
  );
};

// the drop: the PDF's title, a line on each half bar, then it settles into the header
const Title: React.FC<{ tl: CanvasTimeline }> = ({ tl }) => {
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  if (f < tl.drop - 2 || f > tl.settle + 16) return null;
  const veil = Math.min(interpolate(f, [tl.drop - 2, tl.drop + 2], [0, 1], CLAMP), interpolate(f, [tl.settle, tl.settle + 14], [1, 0], CLAMP));
  const away = interpolate(f, [tl.settle, tl.settle + 10], [0, 1], { ...CLAMP, easing: ease });
  const [sx, sy] = shake(f, tl.drop, 16);
  return (
    <AbsoluteFill style={{ zIndex: 20 }}>
      <AbsoluteFill style={{ background: `${SCRIM}0.78)`, opacity: veil }} />
      <AbsoluteFill dir={dir} style={{ justifyContent: 'center', alignItems: 'center', gap: 6, opacity: 1 - away,
        transform: `translate(${sx}px, ${sy - 120 * away}px) scale(${1 - 0.08 * away})` }}>
        {tl.title.map((t, i) => {
          if (f < t.at) return <div key={i} style={{ height: ar ? 138 : 122 }} />;
          const p = interpolate(f - t.at, [0, 6], [0, 1], CLAMP);
          const slam = interpolate(f - t.at, [0, 8], [1.28, 1], { ...CLAMP, easing: outBack });
          return (
            <div key={i} style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 108 : 100, lineHeight: ar ? 1.28 : 1.22, color: i === 2 ? TEAL_L : C.white, whiteSpace: 'nowrap',
              opacity: p, transform: `scale(${slam})`, textShadow: '0 6px 40px rgba(0,0,0,0.6)' }}>{t.text}</div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Canvas: React.FC<{ tl: CanvasTimeline }> = ({ tl }) => {
  useFonts();
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  const rects = layout(ar);
  // a slow push through the music's silence into the drop, back out as the title settles
  const push = 1 + 0.025 * interpolate(f, [tl.breath, tl.drop], [0, 1], { ...CLAMP, easing: ease }) - 0.025 * interpolate(f, [tl.settle, tl.settle + 20], [0, 1], { ...CLAMP, easing: ease });
  const [sx, sy] = shake(f, tl.drop, 10);
  const note = interpolate(f - tl.stop - 6, [0, 14], [0, 1], { ...CLAMP, easing: out3 });
  return (
    <AbsoluteFill style={{ background: DARK }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${push})` }}>
        <AbsoluteFill style={{ backgroundImage: `linear-gradient(${C.petrol2} 1px, transparent 1px), linear-gradient(90deg, ${C.petrol2} 1px, transparent 1px)`,
          backgroundSize: '96px 96px', opacity: 0.32 }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(2,8,10,0.7) 100%)' }} />
        <Header tl={tl} />
        {tl.cells.map((c) => <Card key={c.n} tl={tl} c={c} rect={rects[c.n]} />)}
        <Heartbeat tl={tl} rects={rects} />
        <Outlines tl={tl} rects={rects} />
        <Opening tl={tl} />
      </AbsoluteFill>
      <Title tl={tl} />
      <div dir={dir} style={{ position: 'absolute', left: 60, right: 60, bottom: 8, textAlign: 'center', fontFamily: font, fontSize: 17, color: C.onPetrol, opacity: note, zIndex: 22 }}>{tl.note}</div>
      <Sequence from={tl.drop} durationInFrames={6}><Flash /></Sequence>
      <Sequence from={tl.stop} durationInFrames={5}><Flash peak={0.25} len={5} /></Sequence>
      <Audio src={staticFile(tl.music.file)} />
      {tl.sfx.map(([t0, file, v, d], i) => <Sequence key={'x' + i} from={t0} durationInFrames={d ?? 60}><Audio src={staticFile('audio/' + file)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};
