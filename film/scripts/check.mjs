// The checks night build §9.3 asks for, run on the finished films (no watching needed):
// durations, sizes, loudness (ebur128 integrated and true peak), blackdetect, freezedetect, and a contact sheet of
// every shot's midpoint (docs/screens/film-contact-sheet.png). Writes dist/video/checks.json.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DIST = path.join(ROOT, 'dist', 'video');
const FF = process.env.FFMPEG || 'ffmpeg', FP = process.env.FFPROBE || 'ffprobe';
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const out = {};

for (const f of fs.readdirSync(DIST).filter((x) => /^tebyan-film-.*\.mp4$/.test(x))) {
  const file = path.join(DIST, f);
  const lang = /-en/.test(f) ? 'en' : 'ar';
  const tl = JSON.parse(fs.readFileSync(path.join(ROOT, 'film', 'src', 'timeline-' + lang + '.json'), 'utf8'));
  const dur = Number(run(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]).stdout.trim());
  const e = run(FF, ['-hide_banner', '-nostats', '-i', file, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
  const sum = e.slice(e.lastIndexOf('Summary:'));
  const I = Number((/I:\s+(-?[\d.]+) LUFS/.exec(sum) || [])[1]);
  const TP = Number((/Peak:\s+(-?[\d.]+) dBFS/.exec(sum) || [])[1]);
  const b = run(FF, ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=0.3:pix_th=0.10', '-an', '-f', 'null', '-']).stderr;
  const blacks = [...b.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const title1End = tl.shots[0].dur / tl.fps;
  const strayBlack = blacks.filter(([s]) => s > title1End + 0.1);
  const z = run(FF, ['-hide_banner', '-nostats', '-i', file, '-vf', 'freezedetect=n=0.002:d=2', '-an', '-f', 'null', '-']).stderr;
  const starts = [...z.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...z.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const freezes = starts.map((s, i) => [s, ends[i] === undefined ? dur : ends[i]]).map(([s, en]) => {
    const shot = tl.shots.find((x) => s * tl.fps >= x.from && s * tl.fps < x.from + x.dur);
    return { from: +s.toFixed(2), to: +en.toFixed(2), shot: shot ? shot.id : '?' };
  });
  out[f] = { duration_s: +dur.toFixed(2), size_mb: +(fs.statSync(file).size / 1e6).toFixed(1), loudness_lufs: I, true_peak_dbtp: TP, black: blacks, stray_black: strayBlack, freezes_over_2s: freezes };
  console.log(f, JSON.stringify(out[f]));
}

// contact sheet of shot midpoints (Arabic film with narration)
const film = path.join(DIST, 'tebyan-film-ar.mp4');
if (fs.existsSync(film)) {
  const tl = JSON.parse(fs.readFileSync(path.join(ROOT, 'film', 'src', 'timeline-ar.json'), 'utf8'));
  const mids = tl.shots.map((s) => Math.round(s.from + s.dur / 2));
  const sel = mids.map((m) => 'eq(n\\,' + m + ')').join('+');
  const sheet = path.join(ROOT, 'docs', 'screens', 'film-contact-sheet.png');
  run(FF, ['-y', '-loglevel', 'error', '-i', film, '-vf', `select='${sel}',scale=480:-1,tile=4x5:padding=6:color=0xF6F8F7`, '-frames:v', '1', '-fps_mode', 'vfr', sheet]);
  console.log('contact sheet', fs.existsSync(sheet) ? sheet : 'failed');
}
fs.writeFileSync(path.join(DIST, 'checks.json'), JSON.stringify(out, null, 2) + '\n');
