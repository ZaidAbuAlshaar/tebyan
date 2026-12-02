// Review stills (build-time check, not part of the film): bundles the edit once and renders chosen frames of each
// film at half size, then tiles them into one sheet per language in out/stills/.
// node scripts/stills.mjs [ar|en ...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILM = path.resolve(HERE, '..');
const OUT = path.join(FILM, 'out', 'stills');
const FF = process.env.FFMPEG || 'ffmpeg';
fs.mkdirSync(OUT, { recursive: true });
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['ar', 'en'];
const serveUrl = await bundle({ entryPoint: path.join(FILM, 'src', 'index.ts') });

for (const lang of langs) {
  const tl = JSON.parse(fs.readFileSync(path.join(FILM, 'src', 'timeline-' + lang + '.json'), 'utf8'));
  const s = Object.fromEntries(tl.shots.map((x) => [x.id, x]));
  const d = s.decision;
  // a frame where each camera move has settled, per shot
  const frames = [
    ['tonight-num', s.tonight.from + 40], ['tonight-wide', s.tonight.from + 150], ['tonight-dist', s.tonight.from + s.tonight.dur - 10],
    ['72h-start', s.hours72.from + 40], ['72h-end', s.hours72.from + s.hours72.dur - 10],
    ['ems-words', s.ems.from + s.ems.hold + 60], ['ems-gate', tl.ev.send - s.ems.from + s.ems.from + 10], ['ems-out', s.ems.from + s.ems.dur - 10],
    ['change-num', tl.ev.jump + 30], ['change-dist', s.change.from + s.change.dur - 10],
    ['why', s.why.from + s.why.dur - 20],
    ['dec-ask', d.cuts[0] + 60], ['dec-approve', d.cuts[1] + 80], ['dec-nine', d.from + d.dur - 10],
    ['net-start', s.network.from + 10], ['net-click', s.network.takeAt + 60], ['net-yes', s.network.from + s.network.dur - 10],
    ['cut', s.cut.from + s.cut.dur - 10]
  ];
  const comp = await selectComposition({ serveUrl, id: 'Film-' + lang, inputProps: {} });
  const files = [];
  for (const [name, frame] of frames) {
    const file = path.join(OUT, `${lang}-${String(frame).padStart(4, '0')}-${name}.png`);
    await renderStill({ composition: comp, serveUrl, output: file, frame, scale: 0.5, inputProps: comp.props });
    files.push(file);
  }
  const list = path.join(OUT, lang + '-list.txt');
  fs.writeFileSync(list, files.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n') + '\n');
  const sheet = path.join(OUT, 'sheet-' + lang + '.png');
  execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'scale=640:-1,tile=3x6:padding=4:color=0xDCE3E3', '-frames:v', '1', sheet]);
  console.log(lang, files.length, 'stills ->', path.relative(FILM, sheet));
}
