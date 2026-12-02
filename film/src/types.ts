// The v2 timeline (film/scripts/timeline.mjs): frames at 30 fps unless named otherwise.
export type Shot = { id: string; from: number; dur: number; take?: string; tau0?: number; len?: number };
export type Line = { n: string; file: string; from: number; dur: number; speech: [number, number] };
export type Cap = { line: string; from: number; to: number; text: string };
export type ColdWord = { at: number; kind: string; text: string; sub?: string };
export type Kin = { id: string; at: number; text: string; sub: string; tone: string; value?: number };
export type MusicSeg = { from: number; to?: number; track: number };
export type Timeline = {
  lang: 'ar' | 'en';
  fps: number;
  total: number;
  version: number;
  numbers: { futures: number; from: number; to: number; withNinth: number };
  call: { red: number; yellow: number; green: number; eta: number };
  shots: Shot[];
  ev: Record<string, number>;
  cold: ColdWord[];
  kin: Kin[];
  voice: Line[];
  caps: Cap[];
  endWords: { at: number; text: string }[];
  music: { file: string; segs: MusicSeg[]; drop: number; stop: [number, number]; fade: [number, number]; bpm: number; beat: number };
  sfx: [number, string, number][];
  radio: { file: string; from: number; dur: number };
  end: { name: string; line: string; note: string; credit: string };
  badge: string;
  labels: { names: string; voice: string };
};
