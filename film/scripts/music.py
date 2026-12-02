#!/usr/bin/env python
"""Tebyan film score: an original instrumental, synthesised here (numpy + ffmpeg loudnorm), dedicated CC0.
Its sections come from the film timeline, so the music turns where the story turns (night build §9.1 step 4):
  low tense pulse (titles, Tonight, 72 h) -> build into the radio call -> low hit when the risk jumps ->
  tense groove -> resolve to major at the decision (9%) -> confident to the network -> a thin drone when the
  feed is cut ("no data, no forecast") -> final chord on the end card.
usage: python scripts/music.py src/timeline-ar.json public/audio/music-ar.wav"""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

tl = json.load(open(sys.argv[1], encoding='utf-8'))
OUT = sys.argv[2]
FPS = tl['fps']; sr = 48000
BEAT = 60 / tl['bpm']; BAR = 4 * BEAT
D = tl['total'] / FPS
ev = {k: v / FPS for k, v in tl['ev'].items() if isinstance(v, (int, float))}
shot = {s['id']: (s['from'] / FPS, (s['from'] + s['dur']) / FPS) for s in tl['shots']}
q = lambda x: np.floor(x / BEAT + 1e-6) * BEAT            # back to the beat at or before x
T_EMS = shot['ems'][0]; T_RADIO = ev['radio']; T_JUMP = ev['jump']; T_NINE = ev['nine']; T_CUT = ev['cut']; T_END = ev['end']
G_JUMP = q(T_JUMP) + BEAT; G_NINE = q(T_NINE) + BEAT; G_CUT = q(T_CUT); G_END = q(T_END)
print(f'D={D:.2f} ems={T_EMS:.2f} radio={T_RADIO:.2f} jump={T_JUMP:.2f} nine={T_NINE:.2f} cut={T_CUT:.2f} end={T_END:.2f}')

N = int(D * sr); t = np.arange(N) / sr
rng = np.random.default_rng(11)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=sr, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=sr, output='sos'), x, axis=0)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=sr, output='sos'), x, axis=0)
def saw(f, n, ph=0): return 2 * ((f * np.arange(n) / sr + ph) % 1) - 1
def S(): return np.zeros((N, 2))
def put(buf, s, sig, pan=0.0):
    i = int(round(s * sr))
    if i >= N or i < 0: return
    sig = sig[:N - i]
    if sig.ndim == 1: sig = np.stack([sig * (1 - max(pan, 0)), sig * (1 + min(pan, 0))], 1)
    buf[i:i + len(sig)] += sig
def env_at(points):
    xs, ys = zip(*points); return np.interp(t, xs, ys)

# ---- harmony: minor until the decision, then the relative major; a drone after the cut
Am = ([57, 60, 64], 33); F = ([53, 57, 60], 29); Dm = ([50, 53, 57], 38); E = ([52, 56, 59], 28)
C = ([60, 64, 67], 36); G = ([55, 59, 62], 31); Amj = ([57, 60, 64], 33); Fmj = ([53, 57, 60], 29)
Fin = ([60, 64, 67, 71, 74], 36)
chords = []
s = 0.0; k = 0
tense = [Am, F, Dm, E]
while s < G_NINE - 1e-6:
    d = min(2 * BAR if s < G_JUMP else BAR, G_NINE - s); chords.append((s, d, tense[k % 4])); s += d; k += 1
k = 0; bright = [C, G, Amj, Fmj]
while s < G_CUT - 1e-6:
    d = min(BAR, G_CUT - s); chords.append((s, d, bright[k % 4])); s += d; k += 1
chords.append((G_END, D - G_END, Fin))
def chord_at(tm):
    for st, dur, nr in chords:
        if st <= tm < st + dur - 1e-9: return nr
    return Am

# ---- pad (silent between the cut and the end card: no data, no forecast)
pad = S()
for st, dur, (notes, root) in chords:
    last = st == G_END
    n = int((dur + (0 if last else 1.0)) * sr); e = np.ones(n)
    at = int(min(0.8, dur * 0.4) * sr); e[:at] = np.linspace(0, 1, at) ** 1.5
    r = min(int((3.0 if last else 1.0) * sr), n - at); e[-r:] = np.linspace(1, 0, r)
    sig = np.zeros((n, 2))
    for m in list(notes) + ([notes[0] + 12] if st >= G_NINE else []):
        f = mf(m)
        for dt, ch in ((-8, 0), (-3, 0), (5, 0), (8, 1), (3, 1), (-5, 1)):
            sig[:, ch] += saw(f * 2 ** (dt / 1200), n, rng.random()) * 0.09
    put(pad, st, sig * e[:, None])
pad = hp(pad, 110)
cut = env_at([(0, 380), (T_EMS, 700), (G_JUMP - 0.01, 900), (G_JUMP, 1800), (G_NINE, 2400), (G_CUT, 2600), (D, 2600)])
cuts = np.array([300, 600, 1200, 2400, 4800.]); lc = np.log(cuts); fil = [lp(pad, c) for c in cuts]; lcut = np.log(cut); outp = np.zeros_like(pad)
for i, c in enumerate(lc):
    w = np.clip(1 - np.abs(lcut - c) / np.diff(lc).mean(), 0, 1); outp += fil[i] * w[:, None]
pad = outp * env_at([(0, 0), (1.5, .5), (G_JUMP, .55), (G_JUMP + .01, .65), (G_CUT - .05, .6), (G_CUT, 0), (G_END, 0), (G_END + .3, .7), (D, .7)])[:, None]

# ---- sub bass: long notes, then on the bar from the jump
bass = S()
for st, dur, (notes, root) in chords:
    if G_CUT <= st < G_END: continue
    step = BAR if st >= G_JUMP else 2 * BAR
    for j in range(max(1, int(round(dur / step)))):
        s0 = st + j * step; l = min(step, st + dur - s0)
        n = int((l + .1) * sr); tt = np.arange(n) / sr
        e = np.minimum(tt / .02, 1) * np.exp(-tt / (2.0 if st < G_JUMP else 1.1))
        if st == G_END: e = np.minimum(tt / .05, 1) * np.clip(1 - tt / dur, 0, 1)
        put(bass, s0, np.sin(2 * np.pi * mf(root) * tt) * e * .9 + lp(saw(mf(root) * 2, n), 200) * e * (.3 if st >= G_JUMP else .12))
bass *= env_at([(0, 0), (2, .55), (G_CUT - .05, .9), (G_CUT, 0), (G_END, 0), (G_END + .2, .6), (D, .6)])[:, None]

# ---- heartbeat (the tense pulse before the jump): two soft low thumps per bar
heart = S(); tk = np.arange(int(.35 * sr)) / sr
thump = np.sin(2 * np.pi * np.cumsum(48 + 40 * np.exp(-tk / .03)) / sr) * np.exp(-tk / .12)
HB0 = q(min(6.0, T_EMS))
x = HB0
while x < G_JUMP - BEAT:
    put(heart, x, thump * .55); put(heart, x + BEAT * .55, thump * .35); x += BAR
# ---- muted eighths, entering early, ducking out at the cut
pulse = S(); step = BEAT / 2
for k in range(int(q(3.0) / step), int(G_CUT / step)):
    tm = k * step
    if tm < G_JUMP and k % 2: continue
    f = mf(chord_at(tm)[1] + 24 + (7 if k % 4 == 3 and tm >= G_JUMP else 0)); n = int(.18 * sr); tt = np.arange(n) / sr
    put(pulse, tm, saw(f, n) * np.exp(-tt / .045))
pulse = lp(pulse, 1300) * env_at([(0, 0), (3, .08), (T_EMS, .16), (G_JUMP, .2), (G_JUMP + .01, .14), (G_CUT - .05, .12), (G_CUT, 0)])[:, None]
# ---- clock ticks (time is the subject): from Tonight to the call
tick = S(); tt = np.arange(int(.03 * sr)) / sr; tic = np.sin(2 * np.pi * 2300 * tt) * np.exp(-tt / .004) * .045
for k in range(int(q(shot['tonight'][0]) / BEAT), int(T_RADIO / BEAT)):
    put(tick, k * BEAT, tic, pan=.3 if k % 2 else -.3)
# ---- kick and hats from the jump to the cut
kick = S(); hats = S(); tk2 = np.arange(int(.45 * sr)) / sr
kk = np.sin(2 * np.pi * np.cumsum(45 + 75 * np.exp(-tk2 / .035)) / sr) * np.exp(-tk2 / .14) * np.minimum(tk2 / .002, 1)
hn = lp(hp(rng.standard_normal(int(.12 * sr)), 6500), 9500); ht = np.arange(len(hn)) / sr; hh = hn * np.exp(-ht / .022) * .22
k = 0; x = G_JUMP
while x < G_CUT - 1e-6:
    if x < G_NINE: put(kick, x, kk * (.9 if k % 2 == 0 else .55))
    else: put(kick, x, kk * .85)
    if x >= G_NINE or k % 2: put(hats, x + BEAT / 2, hh, pan=.15)
    x += BEAT; k += 1
# ---- arp: minor sixteenths in the tension, brighter after the decision
arp = S(); pat = [0, 1, 2, 1, 2, 3, 2, 1, 0, 1, 2, 4, 2, 1, 2, 3]; n = int(.3 * sr); tt = np.arange(n) / sr; st16 = BEAT / 4
for k in range(int(G_JUMP / st16), int(G_CUT / st16)):
    tm = k * st16; c = chord_at(tm)[0]; nt = c + [c[0] + 12, c[1] + 12]
    f = mf(nt[pat[k % 16] % len(nt)] + 12)
    xx = (2 * np.abs(2 * ((f * tt) % 1) - 1) - 1) * .6 + saw(f, n) * .2
    put(arp, tm, lp(xx, 4200) * np.exp(-tt / .08) * np.minimum(tt / .002, 1) * (.75 if k % 4 else 1), pan=-.2)
dl = int(3 * st16 * sr); wet = np.zeros_like(arp); wet[dl:, 1] += arp[:-dl, 0] * .45; wet[dl:, 0] += arp[:-dl, 1] * .45
arp = (arp + wet) * env_at([(G_JUMP, .1), (G_NINE, .16), (G_CUT - .05, .16), (G_CUT, 0)])[:, None]
# ---- bells: the resolve (a short motif after the decision) and the final sparkle
bell = S(); bn = int(2.2 * sr); bt = np.arange(bn) / sr
def ring(m): f = mf(m); return (np.sin(2 * np.pi * f * bt) + .35 * np.sin(2 * np.pi * f * 2.76 * bt) * np.exp(-bt / .3)) * np.exp(-bt / .9) * np.minimum(bt / .003, 1)
motif = [76, 79, 84, 83, 79, 76, 74, 76]
for j, m in enumerate(motif):
    tm = G_NINE + j * BEAT
    if tm < G_CUT - BEAT: put(bell, tm, ring(m) * .35, pan=.2)
for j, m in enumerate([84, 88, 91, 95, 98]):
    put(bell, G_END + .2 + j * BEAT / 3, ring(m) * .12, pan=-.25 + .12 * j)
bell = lp(bell, 7000)
# ---- the build into the call and the riser into the jump; the hit; the cut's drone
ris = S()
def riser(at, length, gain):
    n = int(length * sr); tr = np.arange(n) / sr
    nz = hp(rng.standard_normal((n, 2)), 400); br = np.interp(tr, [0, length], [.1, 1])
    z = lp(lp(nz, 2500) * (1 - br[:, None]) + hp(nz, 3500) * br[:, None], 9500) * ((tr / length) ** 2.2)[:, None]
    sw = np.sin(2 * np.pi * np.cumsum(160 * 2 ** (tr / length * 3)) / sr) * .2 * (tr / length) ** 2.2
    put(ris, at - length, (z * .45 + sw[:, None]) * gain)
riser(q(T_RADIO), 2 * BAR, .5)
riser(T_JUMP, BAR, .9)
hit = S(); ts = np.arange(int(1.6 * sr)) / sr
put(hit, T_JUMP, np.sin(2 * np.pi * np.cumsum(30 + 70 * np.exp(-ts / .18)) / sr) * np.exp(-ts / .7) * .7)
cn = lp(hp(rng.standard_normal((int(1.5 * sr), 2)), 3000), 10000); ct = np.arange(len(cn)) / sr
put(hit, T_JUMP, cn * np.exp(-ct / .5)[:, None] * .18)
put(hit, G_NINE, cn * np.exp(-ct / .45)[:, None] * .12)
drone = S(); n = int((G_END - G_CUT + .5) * sr); td = np.arange(n) / sr
dr = (np.sin(2 * np.pi * mf(45) * td) * .5 + np.sin(2 * np.pi * mf(57) * td) * .2) * np.minimum(td / .4, 1) * np.clip((G_END - G_CUT + .5 - td) / .5, 0, 1)
put(drone, G_CUT, dr * .5)

mix = pad + bass + heart + pulse + tick + kick * .85 + hats + arp + bell * .8 + ris + hit + drone
mix = mix - .35 * bp(mix, 1000, 4000)               # room for the voice
fade = np.ones(N); i0 = int((D - 2.5) * sr); fade[i0:] = np.cos(np.linspace(0, np.pi / 2, N - i0)) ** 2; mix *= fade[:, None]
mix = np.tanh(mix * .9) / np.tanh(.9)
mix = lp(hp(mix, 25, 1), 16000, 1)
mix /= np.abs(mix).max() / .8

tmpd = tempfile.mkdtemp(); raw = os.path.join(tmpd, 'raw.wav'); sf.write(raw, mix.astype(np.float32), sr, subtype='FLOAT')
LUFS, TP = -16, -1.5
p1 = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', f'loudnorm=I={LUFS}:TP={TP}:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', p1, re.S).group(0))
af = (f'loudnorm=I={LUFS}:TP={TP}:LRA=11:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:'
      f'measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true')
os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
subprocess.run(['ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', af, '-ar', str(sr), '-ac', '2', '-t', f'{D}', '-c:a', 'pcm_s16le', OUT], check=True)
chk = subprocess.run(['ffmpeg', '-hide_banner', '-i', OUT, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
print(chk[chk.rfind('Integrated loudness'):][:400])
print('wrote', OUT, round(sf.info(OUT).duration, 2), 's')
