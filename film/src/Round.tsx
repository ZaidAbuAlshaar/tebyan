import React from 'react';
import { AbsoluteFill, Audio, Img, Loop, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { CLAMP, Flash, NUM, ease, fontOf, out3, outBack, useFonts } from './Film';

/* «الجولة» (Wed 2/12, about midnight): the business model canvas as an ICU ward on its morning round. The user asked
   for the most original idea and a film that stands on its own. An architect's floor plan of a ward draws itself: nine
   beds around the nurses' station. «كل يوم الصبح، الدكاترة بيعملوا جولة على المرضى.» «اليوم… المرضى هم نموذج عملنا.»
   The beds' tags flip to the canvas's blocks, and the round visits them in the PDF's order: at each bed its chart, with
   the judge's question, the PDF's answer and a chip for each qualifier the PDF gives (green = evidence, amber = still a
   plan). The last stop is the nurses' station, in the music's breath. On the drop the ward folds into the PDF's canvas:
   the beds are its nine cards. film/scripts/round.py writes the timeline (src/round-<lang>.json) and the music. */

type Chip = { text: string; kind: 'e' | 'p' };
type St = { at: number; big: string; line?: string; chips: Chip[]; size?: number };
type Bed = {
  n: number; icon: string; block: string; q: string; open: number; close: number; st: St[];
  card: { head: string; sub: string }; clip: { file: string; rate: number; loop: number; flip?: boolean };
};
export type RoundTimeline = {
  lang: 'ar' | 'en';
  fps: number;
  total: number;
  music: { file: string; drop: number; hit: number; bpm: number; downbeats: number[]; beat: number };
  open: { lines: { at: number; text: string }[]; flip: number; round: number };
  bed: string;
  beds: Bed[];
  station: { at: number; lines: string[]; tag: string };
  drop: number;
  title: { at: number; text: string }[];
  titleLine: string;
  settle: number;
  header: { label: string; sub: string; name: string };
  ai: string;
  note: string;
  sfx: [number, string, number, number?][];
};

const W = 1920, H = 1080;
// light, like the PDF: paper, petrol ink, teal; green for evidence, amber for what is still a plan
const K = {
  paper: '#EEF4F3', floor: '#FBFDFD', ink: '#102D38', ink2: '#3E5560', muted: '#5B6F78', line: 'rgba(16,45,56,0.82)',
  thin: 'rgba(16,45,56,0.42)', faint: 'rgba(16,45,56,0.07)', teal: '#0F8B8D', tealDeep: '#0B6E70', tealTint: '#D6ECEC',
  white: '#FFFFFF', green: '#16835D', greenBg: '#E3F3EA', amber: '#B8780C', amberBg: '#FBF0DA', screen: '#0E2530', trace: '#3DDC97',
};
type Rect = [number, number, number, number];
type Cam = { cx: number; cy: number; z: number; ax: number; ay: number };

/* ---------- the ward (plan units; English reads from the left, Arabic mirrors it) ---------- */
const PW = 2400, PH = 1300, BW = 400, BD = 440;
const TOPX = [152, 576, 1000, 1424, 1848];
const BOTX = [364, 788, 1212, 1636];
const LANE_T = 508, LANE_B = 792;
const STN: Rect = [940, 574, 520, 152];
const DOOR: [number, number] = [590, 710];

function bay(n: number, ar: boolean): Rect {
  const top = n <= 5;
  const x = top ? TOPX[n - 1] : BOTX[n - 6];
  return [ar ? PW - x - BW : x, top ? 0 : PH - BD, BW, BD];
}
const stopOf = (n: number, ar: boolean): [number, number] => { const [x, , w] = bay(n, ar); return [x + w / 2, n <= 5 ? LANE_T : LANE_B]; };
const labelOf = (n: number, ar: boolean): [number, number] => { const [x, , w] = bay(n, ar); return [x + w / 2, n <= 5 ? BD + 30 : PH - BD - 30]; };

// the round's path: in at the door, along the top beds, down and along the bottom ones, to the station
function route(ar: boolean) {
  const s = (n: number) => stopOf(n, ar);
  const pts: [number, number][] = [[ar ? PW - 30 : 30, 650], s(1), s(2), s(3), s(4), s(5), [s(5)[0], LANE_B], s(6), s(7), s(8), s(9), [PW / 2, LANE_B]];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum };
}
const stopIndex = (n: number) => (n <= 5 ? n : n + 1);   // the station is the last point (11)
function along(pts: [number, number][], cum: number[], s: number): [number, number] {
  for (let i = 1; i < pts.length; i++) {
    if (s <= cum[i]) {
      const k = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
  }
  return pts[pts.length - 1];
}

/* ---------- the camera ---------- */
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({ cx: lerp(a.cx, b.cx, t), cy: lerp(a.cy, b.cy, t), z: lerp(a.z, b.z, t), ax: lerp(a.ax, b.ax, t), ay: lerp(a.ay, b.ay, t) });
const OVER: Cam = { cx: PW / 2, cy: PH / 2, z: 0.62, ax: W / 2, ay: 612 };
const DROP_CAM: Cam = { cx: PW / 2, cy: PH / 2, z: 0.6, ax: W / 2, ay: 548 };
const bedCam = (n: number, ar: boolean): Cam => { const [x, , w] = bay(n, ar); return { cx: x + w / 2, cy: n <= 5 ? 300 : PH - 300, z: 1.38, ax: ar ? 1452 : 468, ay: 560 }; };
const STN_CAM: Cam = { cx: PW / 2, cy: 650, z: 1.12, ax: W / 2, ay: 700 };
const MOVE = 14;

function camAt(tl: RoundTimeline, f: number): Cam {
  const ar = tl.lang === 'ar';
  if (f >= tl.drop) return DROP_CAM;
  // the cold open: the whole ward, pushing in slowly
  let cam: Cam = { ...OVER, z: OVER.z + 0.05 * interpolate(f, [0, tl.open.round], [0, 1], CLAMP) };
  const keys = [...tl.beds.map((b) => ({ at: b.open, cam: bedCam(b.n, ar), push: 0.03 })), { at: tl.station.at, cam: STN_CAM, push: 0.04 }];
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.at - MOVE) break;
    const e = interpolate(f, [k.at - MOVE, k.at + 2], [0, 1], { ...CLAMP, easing: ease });
    const holdEnd = i + 1 < keys.length ? keys[i + 1].at - MOVE : tl.drop;
    const push = 1 + k.push * interpolate(Math.min(f, holdEnd), [k.at + 2, holdEnd], [0, 1], CLAMP);
    cam = lerpCam(cam, { ...k.cam, z: k.cam.z * push }, e);
  }
  return cam;
}
const project = (cam: Cam, x: number, y: number): [number, number] => [cam.ax + (x - cam.cx) * cam.z, cam.ay + (y - cam.cy) * cam.z];

/* ---------- the canvas the ward folds into (the PDF's layout; as in Canvas.tsx) ---------- */
function canvasLayout(ar: boolean): Record<number, Rect> {
  const X0 = 30, XW = 1860, G = 16;
  const r: Record<number, Rect> = {};
  const wt = (XW - 4 * G) / 5;
  for (let i = 0; i < 5; i++) r[i + 1] = [X0 + i * (wt + G), 172, wt, 440];
  const bw = [378, 344, 344, 742];
  const k = (XW - 3 * G) / bw.reduce((a, b) => a + b, 0);
  let x = X0;
  bw.forEach((w, i) => { r[i + 6] = [x, 692, w * k, 356]; x += w * k + G; });
  if (ar) for (const n of Object.keys(r)) { const [x1, y, w, h] = r[+n]; r[+n] = [W - x1 - w, y, w, h]; }
  return r;
}

/* ---------- small pieces ---------- */
function beatAt(dx: number) {
  const g = (mu: number, w: number, a: number) => a * Math.exp(-((dx - mu) ** 2) / (2 * w * w));
  return g(-14, 2.6, 0.12) + g(-3, 1.2, -0.15) + g(0, 1.5, 1) + g(3, 1.3, -0.3) + g(14, 4.5, 0.25);
}
// a monitor's trace: one heartbeat per musical beat, scrolling
function trace(f: number, w: number, h: number, beat: number, amp: number, seed: number) {
  const period = w / 2;
  const pts: string[] = [];
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * w;
    const ph = (((x + (f / beat) * period + seed * 17) % period) + period) % period - period / 2;
    pts.push(`${x.toFixed(1)},${(h / 2 - amp * beatAt(ph * (30 / period))).toFixed(1)}`);
  }
  return pts.join(' ');
}
function shake(f: number, at: number, amp: number) {
  const k = f - at;
  if (k < 0 || k >= 14) return [0, 0];
  const a = amp * (1 - k / 14);
  return [(random('rx' + f) - 0.5) * 2 * a, (random('ry' + f) - 0.5) * 2 * a];
}

const Icon: React.FC<{ name: string; size: number; color?: string }> = ({ name, size, color = K.white }) => {
  const s = { fill: 'none', stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const body: Record<string, React.ReactNode> = {
    target: <><circle cx={16} cy={16} r={11} {...s} /><circle cx={16} cy={16} r={6.5} {...s} /><circle cx={16} cy={16} r={2.2} fill={color} /></>,
    gem: <><path d="M9 6h14l5 6-12 15L4 12z" {...s} /><path d="M4 12h24M12 6l4 6 4-6M16 12v14" {...s} /></>,
    share: <><circle cx={8} cy={16} r={3.5} {...s} /><circle cx={24} cy={8} r={3.5} {...s} /><circle cx={24} cy={24} r={3.5} {...s} /><path d="M11.2 14.4l9.6-4.8M11.2 17.6l9.6 4.8" {...s} /></>,
    people: <><circle cx={16} cy={11} r={4.2} {...s} /><path d="M8 26c0-4.6 3.6-8 8-8s8 3.4 8 8" {...s} /><circle cx={7} cy={13.5} r={2.8} {...s} /><path d="M2.5 24c0-3 2-5.4 4.5-5.6" {...s} /><circle cx={25} cy={13.5} r={2.8} {...s} /><path d="M29.5 24c0-3-2-5.4-4.5-5.6" {...s} /></>,
    chart: <><path d="M6 27v-6M13 27v-10M20 27v-13M27 27v-17" {...s} strokeWidth={3.4} /><path d="M4 15l7-5 6 3 10-8" {...s} /></>,
    layers: <><path d="M16 5l11 6-11 6-11-6z" {...s} /><path d="M5 16l11 6 11-6M5 21l11 6 11-6" {...s} /></>,
    gear: <><circle cx={16} cy={16} r={9.6} fill="none" stroke={color} strokeWidth={4.6} strokeDasharray="3.6 3.94" /><circle cx={16} cy={16} r={7.3} {...s} /><circle cx={16} cy={16} r={2.8} {...s} /></>,
    link: <><circle cx={12} cy={16} r={6.5} {...s} /><circle cx={20} cy={16} r={6.5} {...s} /></>,
    stack: <><ellipse cx={16} cy={8} rx={9.5} ry={3.6} {...s} /><path d="M6.5 8v16c0 2 4.3 3.6 9.5 3.6s9.5-1.6 9.5-3.6V8M6.5 16c0 2 4.3 3.6 9.5 3.6s9.5-1.6 9.5-3.6" {...s} /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 32 32">{body[name]}</svg>;
};

const Tile: React.FC<{ icon: string; s: number; light?: boolean }> = ({ icon, s, light }) => (
  <div style={{ width: 54 * s, height: 54 * s, borderRadius: 13 * s, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: light ? 'rgba(255,255,255,0.16)' : `linear-gradient(160deg, ${K.teal}, ${K.tealDeep})`, border: light ? '2px solid rgba(255,255,255,0.7)' : undefined,
    boxShadow: light ? undefined : '0 4px 12px rgba(11,110,112,0.28)' }}>
    <Icon name={icon} size={32 * s} />
  </div>
);
const Num: React.FC<{ n: number; s: number; fill?: string; color?: string }> = ({ n, s, fill = K.ink, color = K.white }) => (
  <div style={{ width: 34 * s, height: 34 * s, borderRadius: 17 * s, flexShrink: 0, background: fill, color, fontFamily: NUM, fontWeight: 700, fontSize: 18 * s,
    display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</div>
);
const Tick: React.FC<{ size: number; color?: string }> = ({ size, color = K.teal }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
    <circle cx={16} cy={16} r={15} fill={color} /><path d="M9 16.5l4.6 4.6L23.5 11" fill="none" stroke={K.white} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ChipPill: React.FC<{ c: Chip; font: string; size: number; p: number }> = ({ c, font, size, p }) => {
  const col = c.kind === 'e' ? K.green : K.amber;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.4, fontFamily: font, fontWeight: 600, fontSize: size, lineHeight: 1.25,
      padding: `${size * 0.22}px ${size * 0.6}px`, borderRadius: size, background: c.kind === 'e' ? K.greenBg : K.amberBg, color: K.ink,
      border: `1.5px solid ${col}`, opacity: p, transform: `scale(${0.85 + 0.15 * p})`, whiteSpace: 'nowrap' }}>
      <span style={{ width: size * 0.42, height: size * 0.42, borderRadius: size, background: col }} />{c.text}
    </span>
  );
};

/* ---------- the plan ---------- */
const Plan: React.FC<{ tl: RoundTimeline; f: number; cam: Cam }> = ({ tl, f, cam }) => {
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  const beat = tl.music.beat;
  const walls = interpolate(f, [2, 36], [0, 1], { ...CLAMP, easing: ease });
  const { pts, cum } = route(ar);
  // the round's progress along its path
  let s = 0;
  const stops = [...tl.beds.map((b) => ({ at: b.open, i: stopIndex(b.n) })), { at: tl.station.at, i: 11 }];
  for (const st of stops) {
    if (f < st.at - MOVE) break;
    s = lerp(s, cum[st.i], interpolate(f, [st.at - MOVE, st.at + 2], [0, 1], { ...CLAMP, easing: ease }));
  }
  const routeOn = interpolate(f, [tl.open.round - MOVE - 4, tl.open.round - MOVE + 4], [0, 1], CLAMP);
  const [hx, hy] = along(pts, cum, s);
  const pulse = ((f - tl.open.round) / beat) % 1;
  const active = tl.beds.find((b) => f >= b.open - 2 && f < b.close);
  const fade = interpolate(f, [tl.drop, tl.drop + 10], [1, 0], CLAMP);
  const stnOn = interpolate(f, [tl.station.at - 4, tl.station.at + 8], [0, 1], CLAMP);
  const doorX = ar ? PW : 0, dir = ar ? -1 : 1;
  const arc = Array.from({ length: 13 }, (_, i) => { const a = (Math.PI / 2) * (i / 12); return `${doorX + dir * 120 * Math.sin(a)},${DOOR[0] + 120 * Math.cos(a)}`; }).join(' ');
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: PH, transformOrigin: '0 0', opacity: fade,
      transform: `translate(${cam.ax - cam.cx * cam.z}px, ${cam.ay - cam.cy * cam.z}px) scale(${cam.z})` }}>
      <svg width={PW} height={PH} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <defs>
          <pattern id="rgrid" width={50} height={50} patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke={K.faint} strokeWidth={1.2} /></pattern>
        </defs>
        <rect x={0} y={0} width={PW} height={PH} fill={K.floor} opacity={walls} />
        <rect x={0} y={0} width={PW} height={PH} fill="url(#rgrid)" opacity={walls} />
        {/* the walls, drawn like an architect's pen; the door on the side the round comes in */}
        <g fill="none" stroke={K.line} strokeWidth={12} strokeLinecap="square">
          <path d={`M${doorX} ${DOOR[0]} V0 H${PW - doorX} V${PH} H${doorX} V${DOOR[1]}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - walls} />
        </g>
        <polyline points={arc} fill="none" stroke={K.thin} strokeWidth={3} strokeDasharray="10 8" opacity={walls} />
        <line x1={doorX} y1={DOOR[0]} x2={doorX + dir * 120} y2={DOOR[0]} stroke={K.line} strokeWidth={4} opacity={walls} />
        {tl.beds.map((b) => <BaySvg key={b.n} tl={tl} b={b} f={f} isActive={active?.n === b.n} />)}
        {/* the nurses' station */}
        <g opacity={interpolate(f, [40, 54], [0, 1], CLAMP)}>
          <rect x={STN[0]} y={STN[1]} width={STN[2]} height={STN[3]} rx={70} fill={stnOn > 0 ? `rgba(214,236,236,${0.4 + 0.6 * stnOn})` : K.white} stroke={stnOn > 0 ? K.teal : K.line} strokeWidth={5} />
          <rect x={STN[0] + 24} y={STN[1] + 24} width={STN[2] - 48} height={STN[3] - 48} rx={48} fill="none" stroke={K.thin} strokeWidth={2.5} />
          {[0.3, 0.7].map((k) => <circle key={k} cx={STN[0] + STN[2] * k} cy={STN[1] + STN[3] / 2} r={20} fill="none" stroke={K.thin} strokeWidth={2.5} />)}
          {[0.15, 0.85].map((k) => (
            <g key={k}>
              <rect x={STN[0] + STN[2] * k - 36} y={STN[1] + 34} width={72} height={46} rx={7} fill={K.screen} />
              <polyline points={trace(f, 60, 30, beat, 9, k * 10)} transform={`translate(${STN[0] + STN[2] * k - 30} ${STN[1] + 42})`} fill="none" stroke={K.trace} strokeWidth={2} />
            </g>
          ))}
        </g>
        {/* the round: the path so far, and where it is now */}
        {routeOn > 0 && (
          <g opacity={routeOn}>
            <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={K.teal} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray={`${s} ${cum[cum.length - 1] + 10}`} opacity={0.85} />
            <circle cx={hx} cy={hy} r={16 + 30 * pulse} fill="none" stroke={K.teal} strokeWidth={4} opacity={0.6 * (1 - pulse)} />
            <circle cx={hx} cy={hy} r={15} fill={K.teal} stroke={K.white} strokeWidth={5} />
          </g>
        )}
      </svg>
      {/* the beds' tags: «سرير n», then the block */}
      {tl.beds.map((b, k) => <BayTag key={b.n} tl={tl} b={b} k={k} f={f} font={font} grow={Math.min(1.3, Math.max(1, 0.95 / cam.z))} />)}
      {/* the plan's own title, at the corridor's far end */}
      <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', top: 626, [ar ? 'left' : 'right']: 70, fontFamily: font, fontWeight: 700, fontSize: ar ? 34 : 28,
        letterSpacing: ar ? 0 : '0.2em', color: 'rgba(16,45,56,0.4)', whiteSpace: 'nowrap',
        opacity: interpolate(f, [56, 70], [0, 1], CLAMP) * interpolate(cam.z, [0.72, 0.95], [1, 0], CLAMP) }}>{ar ? 'العناية المركزة · ICU' : 'ICU · WARD PLAN'}</div>
      <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', left: STN[0], top: STN[1] + STN[3] - 58, width: STN[2], textAlign: 'center', fontFamily: font, fontWeight: 700,
        fontSize: 26, color: stnOn > 0 ? K.tealDeep : K.ink2, opacity: interpolate(f, [48, 60], [0, 1], CLAMP) }}>{tl.station.tag}</div>
      <Img src={staticFile('img/logo.png')} style={{ position: 'absolute', left: PW / 2 - 34, top: STN[1] + 22, width: 68, height: 68, opacity: stnOn }} />
    </div>
  );
};

const BaySvg: React.FC<{ tl: RoundTimeline; b: Bed; f: number; isActive: boolean }> = ({ tl, b, f, isActive }) => {
  const ar = tl.lang === 'ar';
  const [bx] = bay(b.n, ar);
  const top = b.n <= 5;
  const k = b.n - 1;
  const appear = interpolate(f, [14 + 4 * k, 28 + 4 * k], [0, 1], { ...CLAMP, easing: out3 });
  if (appear <= 0) return null;
  // local coordinates: lx along the wall, ly from the wall into the room
  const R = (lx: number, ly: number, w: number, h: number) => ({ x: ar ? bx + BW - lx - w : bx + lx, y: top ? ly : PH - ly - h, width: w, height: h });
  const Pt = (lx: number, ly: number) => [ar ? bx + BW - lx : bx + lx, top ? ly : PH - ly];
  const lit = interpolate(f, [b.open - 2, b.open + 6], [0, 1], CLAMP) * interpolate(f, [b.close - 4, b.close + 10], [1, 0.35], CLAMP);
  const seen = f >= b.close;
  const on = f >= b.open - 2;
  const mon = R(300, 26, 82, 54);
  const [p0x, p0y] = Pt(0, 0), [p1x, p1y] = Pt(0, 330), [q0x, q0y] = Pt(BW, 0), [q1x, q1y] = Pt(BW, 330);
  const [c0x, c0y] = Pt(14, BD - 14), [c1x, c1y] = Pt(BW - 14, BD - 14);
  const cx = bx + BW / 2, cy = top ? BD / 2 : PH - BD / 2;
  return (
    <g opacity={appear} transform={`translate(${cx} ${cy}) scale(${0.92 + 0.08 * appear}) translate(${-cx} ${-cy})`}>
      <rect {...R(8, 8, BW - 16, BD - 26)} rx={14} fill={K.teal} opacity={0.16 * lit + (seen ? 0.05 : 0)} />
      <line x1={p0x} y1={p0y} x2={p1x} y2={p1y} stroke={K.line} strokeWidth={5} />
      <line x1={q0x} y1={q0y} x2={q1x} y2={q1y} stroke={K.line} strokeWidth={5} />
      <line x1={c0x} y1={c0y} x2={c1x} y2={c1y} stroke={lit > 0.5 ? K.teal : K.thin} strokeWidth={3} strokeDasharray="12 9" />
      <rect {...R(125, 36, 150, 262)} rx={22} fill={K.white} stroke={isActive ? K.teal : K.line} strokeWidth={isActive ? 5 : 3.5} />
      <rect {...R(143, 52, 114, 46)} rx={15} fill="#EEF3F4" stroke={K.thin} strokeWidth={2.5} />
      <rect {...R(131, 150, 138, 142)} rx={16} fill={K.teal} opacity={0.14 + 0.34 * lit} />
      <line {...(() => { const [a, c] = Pt(131, 150), [d, e] = Pt(269, 150); return { x1: a, y1: c, x2: d, y2: e }; })()} stroke={K.thin} strokeWidth={2.5} />
      <circle {...(() => { const [a, c] = Pt(92, 72); return { cx: a, cy: c }; })()} r={11} fill="none" stroke={K.thin} strokeWidth={3} />
      <rect {...R(298, 248, 54, 54)} rx={13} fill="none" stroke={K.thin} strokeWidth={3} />
      <rect {...mon} rx={9} fill={K.screen} stroke={isActive ? K.teal : K.line} strokeWidth={isActive ? 4 : 2.5} />
      <polyline points={trace(f, 70, 40, tl.music.beat, on ? 15 : 4, b.n)} transform={`translate(${mon.x + 6} ${mon.y + 7})`} fill="none"
        stroke={on ? K.trace : 'rgba(255,255,255,0.35)'} strokeWidth={2.4} strokeLinejoin="round" />
    </g>
  );
};

const BayTag: React.FC<{ tl: RoundTimeline; b: Bed; k: number; f: number; font: string; grow: number }> = ({ tl, b, k, f, font, grow }) => {
  const ar = tl.lang === 'ar';
  const [lx, ly] = labelOf(b.n, ar);
  const appear = interpolate(f, [48 + 2 * k, 60 + 2 * k], [0, 1], CLAMP);
  const flip = interpolate(f, [tl.open.flip + 3 * k, tl.open.flip + 3 * k + 7], [0, 1], { ...CLAMP, easing: ease });
  const lit = f >= b.open - 2 && f < b.close;
  const seen = f >= b.close;
  const word = (t: string, p: number, up: number) => (
    <span style={{ position: p > 0.5 ? 'relative' : 'absolute', [ar ? 'right' : 'left']: p > 0.5 ? undefined : 0, top: 0, opacity: p,
      transform: `translateY(${up * (1 - p) * 18}px)`, whiteSpace: 'nowrap' }}>{t}</span>
  );
  return (
    <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', left: lx - 300, top: ly - 26, width: 600, display: 'flex', justifyContent: 'center', opacity: appear }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 20px 7px 9px', borderRadius: 30, fontFamily: font, fontWeight: 700, fontSize: ar ? 27 : 22,
        transform: `scale(${grow})`, transformOrigin: b.n <= 5 ? 'center top' : 'center bottom',
        color: lit ? K.white : K.ink, background: lit ? K.teal : K.white, border: `2.5px solid ${lit ? K.teal : seen ? K.teal : K.thin}`,
        boxShadow: lit ? '0 6px 18px rgba(15,139,141,0.35)' : '0 2px 6px rgba(16,45,56,0.08)' }}>
        {seen ? <Tick size={34} /> : <Num n={b.n} s={1} fill={lit ? K.white : K.ink} color={lit ? K.teal : K.white} />}
        <span style={{ position: 'relative', display: 'inline-block' }}>
          {flip < 1 && word(`${tl.bed} ${b.n}`, 1 - flip, -1)}
          {flip > 0 && word(b.block, flip, 1)}
        </span>
      </div>
    </div>
  );
};

/* ---------- a bed's chart ---------- */
const CW = 930;
const Chart: React.FC<{ tl: RoundTimeline; b: Bed; f: number; cam: Cam }> = ({ tl, b, f, cam }) => {
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  if (f < b.open - 4 || f > b.close + 1) return null;
  const inP = interpolate(f, [b.open - 3, b.open + 9], [0, 1], { ...CLAMP, easing: out3 });
  const outP = interpolate(f, [b.close - 9, b.close], [0, 1], { ...CLAMP, easing: ease });
  const left = ar ? 80 : W - 80 - CW, top = 112;
  const side = ar ? -1 : 1;
  const dx = side * 80 * (1 - inP) - side * 40 * outP;
  const op = inP * (1 - outP);
  const qIn = interpolate(f - b.open, [2, 10], [0, 1], { ...CLAMP, easing: out3 });
  // a thread from the chart to the bed's tag
  const [lx, ly] = labelOf(b.n, ar);
  const [sx, sy] = project(cam, lx, ly + (b.n <= 5 ? 26 : -26));
  const ex = ar ? left + CW : left, ey = top + 250;
  return (
    <>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: op * 0.9 }}>
        <path d={`M${ex} ${ey} C ${ex - side * 90} ${ey}, ${sx + side * 60} ${sy}, ${sx} ${sy}`} fill="none" stroke={K.teal} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx={sx} cy={sy} r={7} fill={K.teal} />
      </svg>
      <div dir={dir} style={{ position: 'absolute', left, top, width: CW, opacity: op, transform: `translateX(${dx}px)`, borderRadius: 24, background: K.white,
        boxShadow: '0 24px 60px rgba(16,45,56,0.18), 0 4px 14px rgba(16,45,56,0.08)', overflow: 'hidden', fontFamily: font }}>
        <div style={{ position: 'relative', height: 188, overflow: 'hidden', background: K.screen }}>
          <Sequence from={b.open - 4} durationInFrames={b.close - b.open + 8} layout="none">
            <Loop durationInFrames={b.clip.loop} layout="none">
              <OffthreadVideo src={staticFile(b.clip.file)} muted playbackRate={b.clip.rate}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 42%', transform: b.clip.flip ? 'scaleX(-1)' : undefined }} />
            </Loop>
          </Sequence>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(16,45,56,0) 55%, rgba(16,45,56,0.55) 100%)' }} />
          <div style={{ position: 'absolute', top: 14, [ar ? 'left' : 'right']: 16, fontSize: 16, fontWeight: 600, color: K.white, padding: '3px 10px', borderRadius: 4,
            border: '1.5px dashed rgba(255,255,255,0.85)', background: 'rgba(16,45,56,0.35)' }}>{tl.ai}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 30px', background: K.ink }}>
          <Tile icon={b.icon} s={0.95} />
          <div style={{ flex: 1, color: K.white, fontWeight: 700, fontSize: ar ? 31 : 23, letterSpacing: ar ? 0 : '0.08em', textTransform: ar ? 'none' : 'uppercase', whiteSpace: 'nowrap' }}>
            {tl.bed} {b.n} · {b.block}
          </div>
          <svg width={150} height={40}><polyline points={trace(f, 150, 40, tl.music.beat, 15, b.n + 3)} fill="none" stroke={K.trace} strokeWidth={2.6} strokeLinejoin="round" /></svg>
        </div>
        <div style={{ padding: '24px 36px 30px' }}>
          <div style={{ fontWeight: 600, fontSize: ar ? 40 : 36, lineHeight: 1.3, color: K.tealDeep, opacity: qIn, transform: `translateY(${(1 - qIn) * 12}px)` }}>{b.q}</div>
          {b.st.map((s, k) => {
            if (f < s.at - 1) return null;
            const cp = k + 1 < b.st.length ? interpolate(f, [b.st[k + 1].at, b.st[k + 1].at + 9], [0, 1], { ...CLAMP, easing: ease }) : 0;
            const pin = interpolate(f - s.at, [0, 7], [0, 1], { ...CLAMP, easing: out3 });
            const slam = interpolate(f - s.at, [0, 9], [1.12, 1], { ...CLAMP, easing: outBack });
            const big = (s.size ?? (ar ? 54 : 50)) * (1 - cp) + (ar ? 31 : 28) * cp;
            const lineP = interpolate(f - s.at, [5, 13], [0, 1], { ...CLAMP, easing: out3 });
            return (
              <div key={k} style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginTop: 18 - 4 * cp, opacity: pin * (1 - 0.3 * cp) }}>
                <div style={{ marginTop: ar ? 12 - 4 * cp : 8 - 3 * cp }}><Tick size={36 - 10 * cp} /></div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: big, lineHeight: ar ? 1.32 : 1.14, color: K.ink, transform: `scale(${slam})`, transformOrigin: ar ? 'right center' : 'left center' }}>{s.big}</div>
                  <div style={{ maxHeight: 220 * (1 - cp), overflow: 'hidden', opacity: 1 - cp }}>
                    {s.line && <div style={{ marginTop: 8, fontWeight: 500, fontSize: ar ? 29 : 27, lineHeight: 1.42, color: K.ink2, opacity: lineP,
                      transform: `translateY(${(1 - lineP) * 10}px)` }}>{s.line}</div>}
                    {s.chips.length > 0 && (
                      <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
                        {s.chips.map((c, i) => <ChipPill key={i} c={c} font={font} size={ar ? 23 : 21} p={interpolate(f - s.at, [11 + 4 * i, 17 + 4 * i], [0, 1], { ...CLAMP, easing: outBack })} />)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

/* ---------- words over the plan: the cold open and the station ---------- */
const OpenText: React.FC<{ tl: RoundTimeline; f: number }> = ({ tl, f }) => {
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  const [l1, l2, l3] = tl.open.lines;
  const out = interpolate(f, [tl.open.round - MOVE - 6, tl.open.round - MOVE + 4], [1, 0], CLAMP);
  if (out <= 0 || f < l1.at - 1) return null;
  const p1 = interpolate(f - l1.at, [0, 10], [0, 1], { ...CLAMP, easing: out3 }) * interpolate(f, [l2.at - 8, l2.at], [1, 0], CLAMP);
  const p2 = interpolate(f - l2.at, [0, 9], [0, 1], { ...CLAMP, easing: out3 });
  const p3 = interpolate(f - l3.at, [0, 7], [0, 1], { ...CLAMP, easing: out3 });
  const s3 = interpolate(f - l3.at, [0, 9], [1.25, 1], { ...CLAMP, easing: outBack });
  const style: React.CSSProperties = { position: 'absolute', left: 60, right: 60, top: 70, textAlign: 'center', fontFamily: font, fontWeight: 700, fontSize: ar ? 60 : 56, lineHeight: 1.3, color: K.ink };
  return (
    <div dir={ar ? 'rtl' : 'ltr'} style={{ opacity: out }}>
      {p1 > 0 && <div style={{ ...style, opacity: p1, transform: `translateY(${(1 - p1) * 16}px)` }}>{l1.text}</div>}
      {f >= l2.at && (
        <div style={style}>
          <span style={{ opacity: p2, color: K.ink2 }}>{l2.text} </span>
          {f >= l3.at && <span style={{ display: 'inline-block', opacity: p3, transform: `scale(${s3})`, color: K.tealDeep }}>{l3.text}</span>}
        </div>
      )}
    </div>
  );
};

const StationText: React.FC<{ tl: RoundTimeline; f: number }> = ({ tl, f }) => {
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  const at = tl.station.at;
  if (f < at || f >= tl.drop) return null;
  const p1 = interpolate(f - at, [4, 14], [0, 1], { ...CLAMP, easing: out3 });
  const at2 = at + Math.round(2 * tl.music.beat);
  const p2 = interpolate(f - at2, [0, 8], [0, 1], { ...CLAMP, easing: out3 });
  const s2 = interpolate(f - at2, [0, 10], [1.2, 1], { ...CLAMP, easing: outBack });
  const band = interpolate(f - at, [0, 10], [0, 1], CLAMP);
  return (
    <>
      {/* the words sit on the paper, not on the beds' lines */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 380, opacity: band,
        background: 'linear-gradient(180deg, rgba(238,244,243,0.98) 0%, rgba(238,244,243,0.94) 62%, rgba(238,244,243,0) 100%)' }} />
      <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', left: 60, right: 60, top: 70, textAlign: 'center', fontFamily: font }}>
        <div style={{ fontWeight: 600, fontSize: ar ? 54 : 50, lineHeight: 1.3, color: K.ink2, opacity: p1, transform: `translateY(${(1 - p1) * 14}px)` }}>{tl.station.lines[0]}</div>
        {f >= at2 && <div style={{ fontWeight: 700, fontSize: ar ? 86 : 80, lineHeight: 1.25, color: K.tealDeep, opacity: p2, transform: `scale(${s2})` }}>{tl.station.lines[1]}</div>}
      </div>
    </>
  );
};

/* ---------- the drop: the ward folds into the canvas ---------- */
const CanvasCards: React.FC<{ tl: RoundTimeline; f: number }> = ({ tl, f }) => {
  const ar = tl.lang === 'ar', dir = ar ? 'rtl' : 'ltr', font = fontOf(tl.lang);
  if (f < tl.drop) return null;
  const to = canvasLayout(ar);
  const m = interpolate(f, [tl.drop, tl.drop + 24], [0, 1], { ...CLAMP, easing: ease });
  const chrome = interpolate(f, [tl.drop + 12, tl.drop + 26], [0, 1], CLAMP);
  const sum = interpolate(f, [tl.drop + 20, tl.drop + 34], [0, 1], CLAMP);
  const chips = interpolate(f, [tl.drop + 30, tl.drop + 44], [0, 1], CLAMP);
  const hitGlow = interpolate(f - tl.music.hit, [0, 3, 22], [0, 1, 0], CLAMP);
  return (
    <>
      {tl.beds.map((b, i) => {
        const [x, y, w, h] = bay(b.n, ar);
        const [fx, fy] = project(DROP_CAM, x, y);
        const from: Rect = [fx, fy, w * DROP_CAM.z, h * DROP_CAM.z];
        const r = from.map((v, j) => lerp(v, to[b.n][j], m)) as Rect;
        const hero = b.n === 2;
        // a glow as each card lands, one wave across the canvas on the next downbeat but one, and all at once on the hit
        const sweep = interpolate(f - (tl.music.downbeats[25] ?? 0) - 3 * i, [0, 4, 18], [0, 0.75, 0], CLAMP);
        const glow = Math.max(interpolate(f - tl.drop - 2 * i, [8, 14, 30], [0, 1, 0], CLAMP), hitGlow, sweep);
        return (
          <div key={b.n} dir={dir} style={{ position: 'absolute', left: r[0], top: r[1], width: r[2], height: r[3], borderRadius: 10 + 10 * m, overflow: 'hidden',
            background: hero ? `linear-gradient(170deg, ${K.teal}, ${K.tealDeep})` : K.white, border: hero ? 'none' : `2px solid rgba(15,139,141,${0.25 + 0.5 * (1 - m)})`,
            boxShadow: `0 10px 30px rgba(16,45,56,${0.06 + 0.06 * m})${glow > 0.01 ? `, 0 0 ${40 * glow}px rgba(15,139,141,${0.55 * glow})` : ''}`, fontFamily: font }}>
            <div style={{ position: 'absolute', inset: 0, padding: 22, display: 'flex', flexDirection: 'column', opacity: chrome }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Tile icon={b.icon} s={1} light={hero} />
                <Num n={b.n} s={1} fill={hero ? K.white : K.ink} color={hero ? K.tealDeep : K.white} />
                <div style={{ fontWeight: 800, fontSize: ar ? 25 : 19, lineHeight: 1.15, letterSpacing: ar ? 0 : '0.06em', textTransform: ar ? 'none' : 'uppercase',
                  color: hero ? K.white : K.ink }}>{b.block}</div>
              </div>
              <div style={{ marginTop: 22, opacity: sum, transform: `translateY(${(1 - sum) * 10}px)` }}>
                <div style={{ fontWeight: 700, fontSize: ar ? 27 : 24, lineHeight: 1.3, color: hero ? K.white : K.ink }}>{b.card.head}</div>
                <div style={{ marginTop: 8, fontWeight: 500, fontSize: ar ? 21 : 19, lineHeight: 1.4, color: hero ? 'rgba(255,255,255,0.88)' : K.muted }}>{b.card.sub}</div>
              </div>
              <div style={{ flex: 1 }} />
              {/* what the round found: the bed's chips, green for evidence and amber for what is still a plan */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', opacity: chips }}>
                {Array.from(new Map(b.st.flatMap((s) => s.chips).map((c) => [c.text, c])).values()).map((c, j) => (
                  <ChipPill key={j} c={c} font={font} size={ar ? 18 : 16} p={1} />
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

const Title: React.FC<{ tl: RoundTimeline; f: number }> = ({ tl, f }) => {
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  if (f < tl.drop || f > tl.settle + 16) return null;
  const band = interpolate(f, [tl.drop, tl.drop + 3], [0, 1], CLAMP) * interpolate(f, [tl.settle, tl.settle + 14], [1, 0], CLAMP);
  const away = interpolate(f, [tl.settle, tl.settle + 12], [0, 1], { ...CLAMP, easing: ease });
  const drift = 1 + 0.03 * interpolate(f, [tl.title[2].at + 8, tl.settle], [0, 1], CLAMP);   // never a still frame
  const [sx, sy] = shake(f, tl.drop, 14);
  return (
    <AbsoluteFill style={{ zIndex: 20 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 330, height: 420, background: `rgba(238,244,243,${0.93 * band})` }} />
      <AbsoluteFill dir={ar ? 'rtl' : 'ltr'} style={{ justifyContent: 'center', alignItems: 'center', opacity: 1 - away,
        transform: `translate(${sx}px, ${sy - 300 * away}px) scale(${(1 - 0.4 * away) * drift})` }}>
        {tl.title.map((t, i) => {
          if (f < t.at) return <div key={i} style={{ height: ar ? 128 : 116 }} />;
          const p = interpolate(f - t.at, [0, 6], [0, 1], CLAMP);
          const slam = interpolate(f - t.at, [0, 8], [1.28, 1], { ...CLAMP, easing: outBack });
          return (
            <div key={i} style={{ fontFamily: font, fontWeight: 700, fontSize: ar ? 98 : 92, lineHeight: ar ? 1.3 : 1.26, whiteSpace: 'nowrap',
              color: i === 2 ? K.tealDeep : K.ink, opacity: p, transform: `scale(${slam})` }}>{t.text}</div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// the PDF's header: the logo and the name, the canvas's label and its title line
const Header: React.FC<{ tl: RoundTimeline; f: number }> = ({ tl, f }) => {
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  const p = interpolate(f, [tl.settle + 2, tl.settle + 16], [0, 1], { ...CLAMP, easing: out3 });
  if (p <= 0) return null;
  return (
    <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', top: 26, left: 40, right: 40, height: 126, display: 'flex', alignItems: 'center', gap: 24, opacity: p,
      transform: `translateY(${(1 - p) * -14}px)`, fontFamily: font }}>
      <Img src={staticFile('img/logo.png')} style={{ width: 98, height: 98 }} />
      <div style={{ fontWeight: 800, fontSize: ar ? 48 : 44, color: K.ink }}>{tl.header.name}</div>
      <div style={{ width: 2, height: 84, background: 'rgba(16,45,56,0.25)' }} />
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <div style={{ fontWeight: 700, fontSize: ar ? 27 : 22, letterSpacing: ar ? 0 : '0.3em', color: K.teal }}>{tl.header.label}</div>
          {tl.header.sub && <div style={{ fontFamily: NUM, fontWeight: 600, fontSize: 15, letterSpacing: '0.3em', color: K.muted }}>{tl.header.sub}</div>}
        </div>
        <div style={{ marginTop: 6, fontWeight: 700, fontSize: ar ? 40 : 38, lineHeight: 1.25, color: K.ink, whiteSpace: 'nowrap' }}>{tl.titleLine}</div>
      </div>
    </div>
  );
};

export const Round: React.FC<{ tl: RoundTimeline }> = ({ tl }) => {
  useFonts();
  const f = useCurrentFrame();
  const ar = tl.lang === 'ar', font = fontOf(tl.lang);
  const cam = camAt(tl, f);
  const bed = tl.beds.find((b) => f >= b.open - 4 && f <= b.close + 1);
  const [sx, sy] = shake(f, tl.drop, 8);
  const note = interpolate(f, [tl.settle + 24, tl.settle + 40], [0, 1], { ...CLAMP, easing: out3 });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, #F7FAFA 0%, ${K.paper} 70%, #E3ECEB 100%)` }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)` }}>
        <Plan tl={tl} f={f} cam={cam} />
        {bed && <Chart tl={tl} b={bed} f={f} cam={cam} />}
        <OpenText tl={tl} f={f} />
        <StationText tl={tl} f={f} />
        {/* the finished canvas keeps breathing: a slow push to the end */}
        <AbsoluteFill style={{ transform: `scale(${1 + 0.025 * interpolate(f, [tl.settle + 14, tl.total], [0, 1], CLAMP)})` }}>
          <CanvasCards tl={tl} f={f} />
          <Header tl={tl} f={f} />
        </AbsoluteFill>
      </AbsoluteFill>
      <Title tl={tl} f={f} />
      <div dir={ar ? 'rtl' : 'ltr'} style={{ position: 'absolute', left: 60, right: 60, bottom: 8, textAlign: 'center', fontFamily: font, fontSize: 17, color: K.muted, opacity: note, zIndex: 22 }}>{tl.note}</div>
      <Sequence from={tl.drop} durationInFrames={6}><Flash peak={0.7} /></Sequence>
      <Sequence from={tl.music.hit} durationInFrames={6}><Flash peak={0.25} /></Sequence>
      <Audio src={staticFile(tl.music.file)} />
      {tl.sfx.map(([t0, file, v, d], i) => <Sequence key={'x' + i} from={t0} durationInFrames={d ?? 60}><Audio src={staticFile('audio/' + file)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};
