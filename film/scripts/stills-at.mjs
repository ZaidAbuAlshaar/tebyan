// Review stills of the edit before a full render: one bundle, then the chosen frames of a composition as PNGs.
// node scripts/stills.mjs <composition> <out-dir> <frame> [frame ...]
// Build-time tool only; the films themselves come from scripts/render.mjs.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const FILM = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [id, out, ...frames] = process.argv.slice(2);
if (!id || !out || !frames.length) { console.error('usage: node scripts/stills.mjs <composition> <out-dir> <frame> [frame ...]'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(FILM, 'src/index.ts'), publicDir: path.join(FILM, 'public') });
const composition = await selectComposition({ serveUrl, id });
for (const f of frames.map(Number)) {
  const file = path.join(out, `${id}-${String(f).padStart(5, '0')}.png`);
  await renderStill({ serveUrl, composition, frame: f, output: file, scale: 0.5 });
  console.log('still', f, file);
}
