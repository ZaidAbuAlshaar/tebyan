'use strict';
/* Downloads Piper and the voices into .build/, each into its own folder, and checks every file.
   Sources (TEBYAN_NIGHT_BUILD.md §1.8): rhasspy/piper GitHub releases, rhasspy/piper-voices on Hugging Face.
   Writes .build/downloads.json (URL, size, sha256 of every file) for docs/licenses/audio.md.
   Usage: node tools/audio/fetch.js */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const C = require('./config.js');

const TAR = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe');

function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

async function download(url, dest, expectSha) {
  if (fs.existsSync(dest) && (!expectSha || sha256(dest) === expectSha)) return 'kept';
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'tebyan-audio-build' } });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  const buf = Buffer.from(await res.arrayBuffer());
  const got = crypto.createHash('sha256').update(buf).digest('hex');
  if (expectSha && got !== expectSha) throw new Error('sha256 mismatch for ' + url + ': ' + got);
  fs.writeFileSync(dest + '.part', buf);
  fs.renameSync(dest + '.part', dest);
  return 'downloaded';
}

async function main() {
  const manifest = { fetched: new Date().toISOString(), piper: null, voices: {} };

  // Piper: the zip, then unpacked next to it (piper/piper.exe, its DLLs, espeak-ng-data, libtashkeel model).
  const zip = path.join(C.PIPER.dir, C.PIPER.file);
  const st = await download(C.PIPER.url, zip, null);
  if (!fs.existsSync(C.PIPER.exe)) {
    const r = spawnSync(TAR, ['-xf', zip, '-C', C.PIPER.dir], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('could not unpack ' + zip);
  }
  manifest.piper = { release: C.PIPER.release, url: C.PIPER.url, file: path.relative(C.ROOT, zip), size: fs.statSync(zip).size, sha256: sha256(zip), status: st };
  console.log('piper', st, manifest.piper.sha256);

  // Voices: model, config and model card, each voice in its own folder.
  for (const id of Object.keys(C.VOICES)) {
    const files = [[id + '.onnx', C.VOICES[id].sha256], [id + '.onnx.json', null], ['MODEL_CARD', null]];
    manifest.voices[id] = [];
    for (const [name, expect] of files) {
      const url = C.hfUrl(id, name);
      const dest = path.join(C.voiceDir(id), name);
      const s = await download(url, dest, expect);
      manifest.voices[id].push({ url, file: path.relative(C.ROOT, dest), size: fs.statSync(dest).size, sha256: sha256(dest), status: s });
      console.log(id, name, s);
    }
  }
  fs.writeFileSync(path.join(C.BUILD, 'downloads.json'), JSON.stringify(manifest, null, 2));
  console.log('wrote .build/downloads.json');
}

main().catch((e) => { console.error(String(e && e.stack || e)); process.exitCode = 1; });
