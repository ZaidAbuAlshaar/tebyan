// The link's copy of the Arabic film (night build §9.3): ≤ 24 MB, served at /video from the worker's assets.
// Two-pass x264 at the bitrate that fits 23.5 MB for the film's length, 1080p if that stays clean, else 720p.
// node scripts/web.mjs [1080|720]
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const FF = process.env.FFMPEG || 'ffmpeg', FP = process.env.FFPROBE || 'ffprobe';
const src = path.join(ROOT, 'dist', 'video', 'tebyan-film-ar.mp4');
const out = path.join(ROOT, 'console', 'media', 'tebyan-film-ar.mp4');
const height = Number(process.argv[2] || 1080);
const dur = Number(spawnSync(FP, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', src], { encoding: 'utf8' }).stdout.trim());
const audio = 128;
const video = Math.floor((23.5e6 * 8 / dur) / 1000 - audio - 8);   // kb/s, a little room for the container
fs.mkdirSync(path.dirname(out), { recursive: true });
const log = path.join(os.tmpdir(), 'tebyan-web-2pass');
const vf = height === 1080 ? 'scale=1920:1080' : 'scale=1280:720';
const common = ['-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-b:v', video + 'k', '-maxrate', Math.round(video * 2.2) + 'k', '-bufsize', Math.round(video * 4) + 'k', '-pix_fmt', 'yuv420p', '-passlogfile', log];
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', src, ...common, '-pass', '1', '-an', '-f', 'mp4', os.platform() === 'win32' ? 'NUL' : '/dev/null'], { stdio: 'inherit' });
// filter_units drops the SEI units (type 6): x264 writes its version and settings there, with its home page's URL, and
// test 13 (offline) allows no outside URL anywhere in console/. Playback needs none of them.
execFileSync(FF, ['-y', '-loglevel', 'error', '-i', src, ...common, '-pass', '2', '-bsf:v', 'filter_units=remove_types=6', '-c:a', 'aac', '-b:a', audio + 'k', '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log('web copy', path.relative(ROOT, out), (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', height + 'p', video + ' kb/s video');
