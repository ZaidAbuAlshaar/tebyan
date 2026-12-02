// The v2 score: the cue chosen in scripts/music-v2.json (Pixabay trailer music, Pixabay Content License), made
// ready for the film: 48 kHz WAV (so the film's splices land sample-exact, with no mp3 decoder delay), the 18 s after
// the drop at -19 LUFS, the build lifted when it sits more than 7 dB under that (ramping back to unity just before
// the drop), and a 3 dB dip around 2.5 kHz so the narration cuts through a dense orchestral mix.
// usage: node scripts/music2.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const FILM = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cfg = JSON.parse(fs.readFileSync(path.join(FILM, 'scripts/music-v2.json'), 'utf8'));
const M = cfg.tracks[cfg.choice];
const src = path.join(FILM, 'assets/music-candidates-v2', M.dir, 'track.mp3');
const out = path.join(FILM, 'public/audio/music-v2-mix.wav');
const lift = Math.pow(10, M.liftDb / 20);
const a = M.drop - 0.3, b = M.drop - 0.05;   // ramp back to unity just before the drop
const vol = `if(lt(t,${a}),${lift},if(lt(t,${b}),${lift}-(t-${a})/${b - a}*${lift - 1},1))`;
const af = [`aresample=48000`, `volume=${M.gainDb}dB`, `volume='${vol}':eval=frame`, `equalizer=f=2500:t=q:w=1.0:g=-3`].join(',');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-af', af, '-ac', '2', '-c:a', 'pcm_s16le', out], { stdio: 'inherit' });
console.log('music', cfg.choice, `"${M.title}" by ${M.artist}`, '->', out);
