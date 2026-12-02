"""The pitch intro (Wed 2/12 evening). The user asked for an intro that plays before the pitch: no data, a very strong
hook, nothing that explains the idea; it opens the way for the presenter.
Second round (2/12, about 19:00): three teasers before the question (the Civil Defence radio call, then two more), and
no name at the end. It ends on «خلّينا نحكيلكم… عشان تعرفوا أكثر عن مشروعنا.» and nothing else.

- Teaser 1: the film's radio call (Daro), with the triage list cut out.
- Teaser 2: a patient monitor at night. The rhythm breaks, the alarm goes off, and the nurse is at another bed.
- Teaser 3: the night nurses' group chat: «في حدا بيقدر ييجي هسّا؟», someone starts typing and stops, then «حدا؟».
  Teasers 2 and 3 have no voice.
- Round 3 (2/12 evening): «مش هو يعمل المؤثرات، يجيب من برا». Every sound effect is a real recording from Pixabay
  (film/assets/sfx-pixabay, Pixabay Content License; sources and authors in its LICENSE.md). The film's own sfx/ set is
  not touched.
- Round 4 (2/12, about 20:00): «الأصوات… مش لابقة مع الفيديو… كل اشي يكون لابق مع كله». One beat grid and one piece of
  music for the whole intro:
  - the music (music A, «Epic Trailer» by The_Mountain, 110 BPM) runs from the black: its own quiet opening under the
    three teasers, opening up scene by scene, then a cut on a downbeat into its build (the chords go on as in the
    track), the drop, and the dead stop. Every scene cut lands on one of its downbeats;
  - the radio call is rebuilt from the clean take as an ambulance radio: the siren and the cab behind the paramedic,
    the mic driven hard, a narrow channel through a real speech codec (AMR-NB, the ACELP family of digital emergency
    radios), real static, a real squelch burst as he keys up, and a walkie-talkie beep and squelch tail as he lets go;
  - a strong heartbeat (two heartbeat recordings layered) is the thread: it comes in under the end of the call, carries
    the cut to the ICU, races, and stops when the alarm goes; it comes back in the silence before the drop;
  - the transitions: the radio's trace becomes the ECG line, the alarm cuts dead to the quiet room, and the chat zooms
    through into the music's build on an impact.
- Round 5 (2/12, about 20:50): «الفريم الاولى يكون اشي حقيقي… صورة حريق وصورة اسعاف وناس تتحرك بشبه الأردن». Teaser 1
  is footage from the first frame: clips made with Gemini (Veo) from film/assets/intro/VEO-PROMPTS.md, graded and cut
  on the downbeats under the call. Their own sound is the street: full for the second before the paramedic keys up,
  then low and muffled under him. The frame says the footage is AI-generated.
- Round 6 (2/12, about 21:20): «لو عملنا بعد الاسعاف كانو اشي بالicu يكون كمان فيديو؟». Teaser 2 plays over footage too:
  one Gemini clip of the ICU at night (prompt D), cut on the beat with its events: the ward on the cut, a punch-in on
  the patient of bed 4 with the alarm, the nurse at the far bed with «والممرضة… عند سرير 9.». It plays muted: the room,
  the heartbeat and the alarm stay its sound.
- Round 7 (2/12, about 21:45): «معاي 6$ على open router استخدمهم وزبطلي فيديو ما صار». Teaser 1 gets the three shots it
  was planned with: the street (A), then the fire (B2, made in Gemini at 21:37) pushing in to the burning balcony on
  «حريق», then the paramedic on the radio in the cab (C, made with Veo 3.1 Fast on the user's OpenRouter credit) on
  «بالطريق», lowering the radio as he lets go. Each shot's own sound is the street's place under the call.
- The question: narration lines 01 and 02 (Arlo, take 2 «hype»), whose last word lands on a downbeat; the music's own
  pre-drop silence is the breath. The hand-off lands on the drop; the music stops dead two bars later.

python -I -X utf8 film/scripts/intro.py writes:
  film/public/audio/intro-radio-<lang>.wav   the radio call (without the triage list)
  film/public/audio/intro-music-<lang>.wav   the music, cut to the timeline
  film/public/audio/intro-fx/*.wav           the sound effects, cut from the Pixabay recordings, and world-<lang>.wav,
                                             the footage's own sound cut with its shots
  film/public/video/intro-<clip>.mp4         the footage of teasers 1 and 2, graded (1080p30, muted)
  film/src/intro-<lang>.json                 the timeline, in frames at 30 fps (src/Intro.tsx renders it)
"""
import json
import math
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, resample_poly, sosfilt, sosfiltfilt

FILM = Path(__file__).resolve().parent.parent
PUB = FILM / 'public'
FPS = 30
RADIO_FROM = 30           # 1 s of the street first, then the paramedic keys up
MON_BARS = 2              # teaser 2, the monitor: two bars
CHAT_BARS = 2             # teaser 3, the chat: two bars
STOP_BARS = 2             # the music stops dead on the second downbeat after the drop's
HOLD = 70                 # frames held after the stop, for the presenter
HEART_VOL = 0.55          # the heartbeats in the ICU (the ones under the call and in the breath are set from it)
SWELL_VOL = 0.6           # the swell into the music
DROP_FX = (0.5, 0.45, 0.45)   # boom, hit and sub drop on the drop
STOP_FX = (0.45, 0.3)     # boom and hit on the dead stop
VO = json.loads((FILM / 'assets' / 'vo2' / 'vo.json').read_text(encoding='utf-8'))
MUS = json.loads((FILM / 'scripts' / 'music-v2.json').read_text(encoding='utf-8'))
M = MUS['tracks'][MUS['choice']]
P = 60 / M['bpm']
BAR = 4 * P
PH = M.get('beatPhase', 0.0)
HIT = M['drop']           # the first big hit, in track seconds (a pickup: the downbeat is PH later)
BUILD_BARS = 5            # the build comes in five bars before the drop's downbeat
DOWN0 = HIT + PH                         # the drop's downbeat, track seconds
BUILD_IN = DOWN0 - BUILD_BARS * BAR      # where the build comes in (a downbeat: the first chord of the cycle)
BED_END = DOWN0 - 17 * BAR               # the track's own first downbeat of its build: the quiet opening ends here
RADIO_PRE = 0.32                          # vo2.py puts the take 0.32 s into the call; the call's word times count from there
SIREN_DB, CAB_DB, STATIC_DB = 32, 36, 27  # at the paramedic's mic, the siren and the cab this far under his voice (dB, K);
                                          # the static this far under what comes through the radio
RADIO_TRIM_DB = -1.0     # the rebuilt call is denser than the film's (compressed): 1 dB under its level, so it sits
                         # with the narration
DROP_GAIN_DB = 2.0       # the music from the drop on: the climax is the loudest moment of the intro
# Teaser 1's footage (round 5; its own fire and cab shots since round 7): AI video clips in
# film/assets/intro/footage/<clip>/ (gemini-<clip>.mp4 unless CLIP_FILE names the file), one shot per downbeat under the call,
# the last one ending on the ICU cut. Per shot: the clip, where the shot starts in it (s; None
# carries on from that clip's last shot, a punch-in), the zoom at the shot's start and end, and the zoom's centre (x, y
# as fractions of the frame).
SHOTS = [('a', 0.0, (1.0, 1.05), (0.5, 0.5)),          # the street: the ambulance far up the hill, the fire above it
         ('b', 3.4, (1.0, 1.04), (0.5, 0.4)),         # the fire: the camera pushes in to the burning balcony («حريق»)
         ('c', 2.4, (1.0, 1.06), (0.3, 0.4))]         # the cab: the paramedic on the radio («بالطريق»); he lowers it
                                                      # at 4.3 s in the clip, on the beep as he lets go
CLIP_FILE = {'c': 'veo-c.mp4'}   # C was made on OpenRouter (google/veo-3.1-fast, 8 s, 1080p); the others in the Gemini app
MIRROR_LTR = {'c'}   # clips whose subject sits on the left, where the English cut's words go: mirrored in English only
# Teaser 2's footage (round 6): one clip of the ICU at night, a shot per event on the beat. As in SHOTS, plus the beat
# (counted from the ICU cut) where the shot starts; the last one ends on the chat's cut.
ICU_SHOTS = [('d', 0.0, (1.0, 1.04), (0.5, 0.5), 0),     # the ward on the cut: the patient of bed 4 in front, the nurse far away
             ('d', 0.2, (1.55, 1.6), (0.07, 0.83), 3),   # the alarm, «سرير 4»: punch in on the patient
             ('d', 8.2, (1.2, 1.26), (0.0, 0.0), 5)]     # «والممرضة… عند سرير 9.»: the nurse at the far bed
GRADE = ('fps=30,scale=1920:1080:flags=lanczos,unsharp=5:5:0.45:5:5:0,eq=contrast=1.06:saturation=0.86:gamma=0.97,'
         'colorbalance=rs=-0.03:bs=0.04:rh=0.02:bh=-0.03,vignette=angle=PI/5,noise=alls=5:allf=t,format=yuv420p')
WORLD_DB = -20.0          # each clip's own sound is set to this K level first
WORLD_PRE_DB, WORLD_UNDER_DB = 3.0, -17.0    # the street re the call (K): before he keys up, and under him (muffled)

TEXT = {
    'ar': {
        'label': 'مشهد تمثيلي', 'footage': 'مشهد تمثيلي · فيديو مولّد بالذكاء الاصطناعي',
        'hurt': 'مصابين', 'onway': 'بالطريق',
        'monitor': {'station': 'العناية المركزة', 'sub': '2:40 ص', 'bed': 'سرير 4', 'nurse': 'والممرضة… عند سرير 9.'},
        'chat': {'group': 'تمريض العناية', 'sender': 'مشرفة الشفت', 'placeholder': 'اكتب رسالة…', 'msg1': 'في حدا بيقدر ييجي هسّا؟', 'time1': '2:43 ص',
                 'msg2': 'حدا؟', 'time2': '2:51 ص'},
        'l1': [('كل ليلة،', 0, 'small'), ('العناية المركزة', 2, 'big'), ('بتسأل نفس السؤال:', 4, 'small')],
        'l2': [('الممرضين اللي على الجدول…', 0, 'mid'), ('بيكفّوا؟', 4, 'huge')],
        'nobody': 'وما حدا بيعرف… لحد ما يوصلوا.',
        'handoff': ['خلّينا نحكيلكم…', 'عشان تعرفوا أكثر عن مشروعنا.'],
        'note': 'مشهد تمثيلي · الفيديو والأصوات مولّدة بالذكاء الاصطناعي (Gemini) · موسيقى: ⁨Epic Trailer · The_Mountain · Pixabay⁩',
    },
    'en': {
        'label': 'Dramatization', 'footage': 'Dramatization · AI-generated footage',
        'hurt': 'INJURED', 'onway': 'On the way',
        'monitor': {'station': 'ICU', 'sub': '2:40 AM', 'bed': 'BED 4', 'nurse': 'The nurse… is at bed 9.'},
        'chat': {'group': 'ICU nurses', 'sender': 'Shift supervisor', 'placeholder': 'Message…', 'msg1': 'Can anyone come in now?', 'time1': '2:43 AM',
                 'msg2': 'Anyone?', 'time2': '2:51 AM'},
        'l1': [('Every night,', 0, 'small'), ('the ICU', 2, 'big'), ('asks the same question:', 4, 'small')],
        'l2': [('Is the roster', 0, 'mid'), ('enough?', 3, 'huge')],
        'nobody': '…and nobody knows until they arrive.',
        'handoff': ['Let us tell you…', '…so you know more about our project.'],
        'note': 'Dramatization · AI-generated footage and voices (Gemini) · Music "Epic Trailer" by The_Mountain (Pixabay)',
    },
}


def db_env(y, sr, hop=0.01):
    n = int(sr * hop)
    m = len(y) // n
    e = np.sqrt((y[:m * n].reshape(m, n) ** 2).mean(axis=1) + 1e-12)
    return 20 * np.log10(e)


def quiet_cut(db, hop, a, b, thr):
    """The middle of the longest run of frames under thr (dB) between a and b (seconds), and its length."""
    i0, i1 = max(0, int(a / hop)), min(len(db), int(b / hop))
    best, run = None, None
    for i in range(i0, i1):
        if db[i] < thr:
            run = (run[0], i) if run else (i, i)
        else:
            if run and (best is None or run[1] - run[0] > best[1] - best[0]):
                best = run
            run = None
    if run and (best is None or run[1] - run[0] > best[1] - best[0]):
        best = run
    if best is None:
        raise SystemExit(f'no pause between {a:.2f} and {b:.2f} s')
    return (best[0] + best[1] + 1) / 2 * hop, (best[1] - best[0] + 1) * hop


def splice(y, sr, cuts, xf):
    """y without the spans in cuts (seconds), each join crossfaded over xf samples."""
    keep, pos = [], 0.0
    for x0, x1 in cuts:
        keep.append((pos, x0))
        pos = x1
    keep.append((pos, len(y) / sr))
    out = None
    ramp = np.linspace(0, 1, xf)
    for s0, s1 in keep:
        seg = y[max(0, int(s0 * sr) - xf // 2):min(len(y), int(s1 * sr) + xf // 2)].copy()
        if out is None:
            out = seg
            continue
        out[-xf:] = out[-xf:] * (1 - ramp) + seg[:xf] * ramp
        out = np.concatenate([out, seg[xf:]])
    return out


# ---------- sound: real recordings from Pixabay, cut and levelled here (the same for both languages) ----------
SR = 48000
FX = PUB / 'audio' / 'intro-fx'
SRC = FILM / 'assets' / 'sfx-pixabay'     # the downloads, one folder each; sources and licence in its LICENSE.md
FLASH_GAP = 11                             # frames between the alarm's red flashes: never more than 3 a second
# How loud each sound of the synthesized set of round 2 sounded (K-weighted, over its loud part, mono). The recordings
# that replaced them in round 3 are set to the same, so the mix keeps its balance.
LEVEL = {'tick': -26.6, 'pop': -22.0, 'impact': -13.7, 'hit': -14.4, 'beep': -13.9, 'alarm': -16.6, 'buzz': -23.7,
         'clock': -29.5, 'room-monitor': -44.6, 'room-night': -48.6}
K1 = ([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585])
K2 = ([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621])   # BS.1770 K weighting at 48 kHz
SOURCES = {   # what each sound is cut from (folder in SRC; title, author on Pixabay)
    'beep': 'technology-heart-monitor-beep-153306',                             # Heart Monitor Beep, Universfield
    'alarm': 'film-special-effects-cardiac-arrest-189742',                      # Cardiac Arrest, Liecio
    'ventilator': 'film-special-effects-intensive-care-140956',                 # Intensive Care, SoundReality
    'hallway': 'film-special-effects-hallway-79679',                            # hallway, freesound_community
    'room': 'household-the-ambience-room-tone-139064',                          # The Ambience Room Tone, SoundsForYou
    'clock': 'film-special-effects-slow-cinematic-clock-ticking-357979',        # Slow Cinematic Clock Ticking, DRAGON-STUDIO
    'buzz': 'film-special-effects-phone-vibration-372472',                      # Phone Vibration, DRAGON-STUDIO
    'pop': 'film-special-effects-ui-pop-sound-316482',                          # UI Pop sound, 47313572
    'boom': 'film-special-effects-cinematic-impact-boom-05-352465',             # Cinematic Impact Boom 05, Universfield
    'hit': 'film-special-effects-cinematic-impact-hit-352702',                  # Cinematic Impact Hit, Universfield
    # round 4
    'heart': 'film-special-effects-intense-cinematic-heartbeat-sound-effect-584627',   # Intense Cinematic Heartbeat, LensPulse
    'heart-sub': 'film-special-effects-heartbeat-single-383748',                # Heartbeat - Single, Universfield
    'swell': 'film-special-effects-cinematic-impact-transition-sfx-537386',     # Cinematic Impact Transition SFX, Liecio
    'sub': 'film-special-effects-sub-drop-short-232033',                        # Sub drop short, BRVHRTZ
    'siren': 'film-special-effects-ambulance-siren-363656',                     # Ambulance Siren, u_xg7ssi08yr
    'cab': 'film-special-effects-misc-police-siren-int-onboard-002-34156',      # MISC_Police_Siren_Int_Onboard_002, freesound_community
    'static': 'film-special-effects-radio-static-6382',                         # Radio Static, freesound_community
    'squelch': 'film-special-effects-squelch-106250',                           # Squelch, freesound_community
    'key': 'film-special-effects-088524-walkie-talkie-83500',                   # 088524_Walkie Talkie, freesound_community
}


def decode(path, t0=0.0, t1=None, ch=2):
    """A sound file (or a slice of it, in seconds), decoded by ffmpeg to float at 48 kHz, shape (n, ch)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, dtype=np.float32).astype(np.float64).reshape(-1, ch)
    return y[int(t0 * SR):None if t1 is None else int(t1 * SR)]


def src(key, t0=0.0, t1=None, ch=2):
    return decode(SRC / SOURCES[key] / 'sound.mp3', t0, t1, ch)


def mono(y):
    return y if y.ndim == 1 else y.mean(axis=1)


def env(y, hop=0.005):
    """The envelope in dB, one value per hop."""
    m1 = mono(y)
    n = int(hop * SR)
    k = len(m1) // n
    return 20 * np.log10(np.sqrt((m1[:k * n].reshape(k, n) ** 2).mean(axis=1)) + 1e-9)


def onsets(y, below=20, gap=0.08, hop=0.005):
    """When each event starts (s): where the envelope rises through (its loudest - below) dB."""
    e = env(y, hop)
    on = e > e.max() - below
    out = []
    for i in np.flatnonzero(on[1:] & ~on[:-1]) + 1:
        if not out or i * hop - out[-1] >= gap:
            out.append(float(i * hop))
    return ([0.0] if on[0] else []) + out


def k_power(y):
    """K-weighted power per 10 ms frame (mono sum)."""
    k = lfilter(*K2, lfilter(*K1, mono(y)))
    n = int(0.01 * SR)
    m = len(k) // n
    return (k[:m * n].reshape(m, n) ** 2).mean(axis=1)


def k_level(y):
    """How loud it sounds: K-weighted RMS over the 10 ms frames within 20 dB of the loudest (mono sum, as played)."""
    e = k_power(y)
    return 10 * np.log10(e[e > e.max() * 0.01].mean()) - 0.691


def lub_dub(y, below=18):
    """A heartbeat's two sounds (s): the lub where the envelope first rises through (its loudest - below) dB, the dub
    at the steepest rise of the envelope 0.2 to 0.4 s after it (its attack)."""
    hop = 0.005
    e = env(y, hop)
    i0 = int(np.flatnonzero(e > e.max() - below)[0])
    a, b = i0 + int(0.2 / hop), min(len(e) - 1, i0 + int(0.4 / hop))
    return i0 * hop, (a + int(np.argmax(e[a + 1:b + 1] - e[a:b]))) * hop


def loop(x, n, xf=0.05):
    """Steady noise x repeated to n samples, each join crossfaded (equal power) over xf seconds."""
    k = int(xf * SR)
    r = np.linspace(0, 1, k)
    out = x.copy()
    while len(out) < n:
        out = np.concatenate([out[:-k], out[-k:] * np.sqrt(1 - r) + x[:k] * np.sqrt(r), x[k:]])
    return out[:n]


def at_level(y, key):
    """Set to the level of the round-2 sound it replaces. Those were mono files, which Remotion plays 3 dB down on each
    side (ffmpeg -ac 2); these are stereo and play as they are, so they go 3 dB under the mono figure."""
    return y * 10 ** ((LEVEL[key] - 3.01 - k_level(y)) / 20)


def to_level(y, target):
    return y * 10 ** ((target - k_level(y)) / 20)


def peak_db(y):
    return 20 * np.log10(np.abs(y).max() + 1e-12)


def fade(y, a=0.003, r=0.01):
    """Short fades at both ends, so no cut clicks (r can be long, to let a tail die away)."""
    y = y.copy()
    na, nr = int(a * SR), int(r * SR)
    shape = (slice(None),) + (None,) * (y.ndim - 1)
    if na:
        y[:na] *= np.linspace(0, 1, na)[shape]
    if nr:
        y[-nr:] *= (np.linspace(1, 0, nr) ** 2)[shape]
    return y


def filt(y, kind, f, order=2, zero_phase=False):
    sos = butter(order, f, kind, fs=SR, output='sos')
    return (sosfiltfilt if zero_phase else sosfilt)(sos, y, axis=0)


def ffx(y, af):
    """Mono float through an ffmpeg audio filter chain."""
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / 'in.wav', Path(d) / 'out.wav'
        sf.write(str(a), y.astype(np.float32), SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(a), '-af', af, '-ar', str(SR), '-c:a', 'pcm_f32le', str(b)], check=True)
        z, _ = sf.read(str(b), dtype='float64')
    z = mono(z)
    return np.pad(z, (0, max(0, len(y) - len(z))))[:len(y)]


def amr_nb(y, rate='6.7k'):
    """Mono float through the AMR-NB speech codec (8 kHz, ACELP) and back, realigned to the input."""
    g = 0.8 / (np.abs(y).max() + 1e-12)
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / 'in.wav', Path(d) / 'x.amr'
        sf.write(str(a), (y * g).astype(np.float32), SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(a), '-ar', '8000', '-ac', '1', '-c:a', 'libopencore_amrnb', '-b:a', rate, str(b)],
                       check=True)
        z = decode(b, ch=1)[:, 0] / g
    # the codec delays the signal a little: find the lag (at 8 kHz, up to 0.1 s) and take it out
    x8, z8 = resample_poly(y, 1, 6), resample_poly(z, 1, 6)
    n = min(len(x8), len(z8), 8000 * 4)
    best, lag = -1, 0
    for k in range(0, 800):
        c = float(np.dot(x8[:n - 800], z8[k:k + n - 800]))
        if c > best:
            best, lag = c, k
    z = z[lag * 6:]
    return np.pad(z, (0, max(0, len(y) - len(z))))[:len(y)]


def save(name, y, subtype='FLOAT'):
    FX.mkdir(parents=True, exist_ok=True)
    sf.write(str(FX / name), y.astype(np.float32), SR, subtype=subtype)   # float: a levelled hit may peak past 0 dBFS
    return len(y) / SR


def source_fx():
    """Cut, level and write the sound effects. Returns, per file, its length and its sync point (the seconds into the
    file that land on the frame it belongs to: a hit's attack, a heartbeat's first thump, an impact)."""
    info = {}

    def keep(name, y, sync=0.0):
        info[name] = {'len': save(name, y), 'sync': sync, 'peak': round(peak_db(y), 1)}

    mon_s, chat_s = MON_BARS * BAR, CHAT_BARS * BAR

    # the monitor's QRS beep (1.2 kHz, with its room tail), cut at its attack
    y = src('beep', 0, 0.8)
    t = onsets(y)[0] - 0.002
    keep('ecg-beep.wav', at_level(fade(y[int(t * SR):int((t + 0.5) * SR)], 0.002, 0.08), 'beep'))

    # the alarm: the same kind of monitor going frantic. Its own beeps, one by one, put back on the music's eighth notes
    # (so the alarm and its red flashes are on the beat); ten of them fill the bar and a beat it runs for
    y = src('alarm', 9.5, 16.0)
    beeps = [o for o in onsets(y, gap=0.15) if o >= 0.7][:10]
    alarm = np.zeros((int(10 * P / 2 * SR) + int(0.3 * SR), 2))
    for k, o in enumerate(beeps):
        b = fade(y[int((o - 0.002) * SR):int((o + 0.25) * SR)], 0.002, 0.03)
        j = int(k * P / 2 * SR)
        alarm[j:j + len(b)] += b
    keep('alarm.wav', at_level(alarm, 'alarm'))

    # the ICU at night: a ventilator breathing over a hospital hallway's air, two bars, cut hard with the picture
    n = int((mon_s + 0.1) * SR)
    vent = src('ventilator', 4.85)[:n]
    air = src('hallway', 20.0)[:n]
    room = vent * 10 ** ((LEVEL['room-monitor'] - 3 - k_level(vent)) / 20) + air * 10 ** ((LEVEL['room-monitor'] - 3 - k_level(air)) / 20)
    keep('room-monitor.wav', at_level(fade(room, 0.01, 0.01), 'room-monitor'))

    # a bedroom at night: a quiet room tone, two bars
    n = int((chat_s + 0.1) * SR)
    keep('room-night.wav', at_level(fade(src('room', 10.0)[:n], 0.01, 0.01), 'room-night'))

    # a clock through the chat: the recording's own tick and tock (told apart by pitch), each with its tail, on every beat
    # of the two bars, the first on the cut; it grows a little towards the music
    y = src('clock', 0, 8.0)
    cuts = []
    for o in onsets(y, gap=0.5):
        s = y[int((o - 0.002) * SR):int((o + 0.45) * SR)]
        spec = np.abs(np.fft.rfft(s[:int(0.04 * SR)].mean(axis=1) * np.hanning(int(0.04 * SR))))
        f = np.fft.rfftfreq(int(0.04 * SR), 1 / SR)
        cuts.append(((spec * f).sum() / spec.sum(), fade(s, 0.002, 0.1)))
    tick, tock = max(cuts, key=lambda c: c[0])[1], min(cuts, key=lambda c: c[0])[1]
    clock = np.zeros((n, 2))
    nb = CHAT_BARS * 4
    for i in range(nb):
        c = (tick if i % 2 == 0 else tock) * (0.6 + 0.4 * i / (nb - 1))
        j = int(i * P * SR)
        clock[j:j + len(c)] += c[:n - j]
    keep('clock.wav', at_level(clock, 'clock'))

    # a phone vibrating on a bedside table: its first buzz for the message, its second for «حدا؟» (cut short)
    y = src('buzz')
    o1, o2 = onsets(y, gap=0.5)[:2]
    keep('buzz-a.wav', at_level(fade(y[int((o1 - 0.01) * SR):int((o2 - 0.06) * SR)], 0.005, 0.15), 'buzz'), 0.01)
    keep('buzz-b.wav', at_level(fade(y[int((o2 - 0.01) * SR):int((o2 + 0.62) * SR)], 0.005, 0.12), 'buzz'), 0.01)

    # the chat's bubbles: a short UI pop, and the same pop a fifth up and shorter for the typing
    y = src('pop', 0, 0.5)
    t = onsets(y)[0] - 0.002
    pop = fade(y[int(t * SR):int((t + 0.12) * SR)], 0.001, 0.03)
    keep('pop.wav', at_level(pop, 'pop'), 0.002)
    idx = np.arange(0, len(pop) - 1, 1.5)
    up = np.stack([np.interp(idx, np.arange(len(pop)), pop[:, c]) for c in range(2)], axis=1)
    keep('tick.wav', at_level(fade(up, 0.001, 0.02), 'tick'), 0.002)

    # the hits: a deep boom («حريق», the drop, the stop) and a sharper cinematic hit, cut at the attack
    hits = {}
    for name, key, length, key_level in (('boom', 'boom', 1.95, 'impact'), ('hit', 'hit', 2.6, 'hit')):
        y = src(key)
        t = onsets(y, below=30)[0] - 0.005
        hits[name] = at_level(fade(y[int(t * SR):int((t + length) * SR)], 0.002, 0.5), key_level)
        keep(f'{name}.wav', hits[name], 0.005)
    # the same two for the dead stop, dying away within about a second: the hold after it is the presenter's silence
    tt = np.arange(int(1.3 * SR)) / SR
    decay = np.minimum(1, 10 ** (-(tt - 0.25) * 30 / 20))[:, None]   # full for 0.25 s, then 30 dB a second
    for name in ('boom', 'hit'):
        keep(f'{name}-stop.wav', fade(hits[name][:len(tt)] * decay, 0, 0.05), 0.005)

    # THE HEARTBEAT. LensPulse's strongest lub-dub (its punch is around 90 Hz, so it reads on small speakers too), with
    # Universfield's single heartbeat under it for the deep thump (its lub under LensPulse's lub, its dub under the dub).
    # The dub is put on the eighth note after the lub (a heart at the music's 110 beats a minute), then a little parallel
    # saturation, so the thump has harmonics a laptop speaker can play
    A = src('heart', 1.80, 2.95)
    la, da = lub_dub(A)
    B = src('heart-sub', 0.10, 1.05)
    lb, dbb = lub_dub(B)
    dub = P / 2
    na, nb = np.abs(A).max(), np.abs(B).max()
    h = np.zeros((int((dub + 0.65) * SR), 2))
    for x, at, g, rel in ((A[int((la - 0.004) * SR):int((da - 0.004) * SR)] / na, 0.0, 1.0, 0.04),
                          (A[int((da - 0.004) * SR):int((da + 0.62) * SR)] / na, dub, 1.0, 0.3),
                          (B[int((lb - 0.004) * SR):int((dbb - 0.004) * SR)] / nb, 0.0, 0.75, 0.04),
                          (B[int((dbb - 0.004) * SR):int((dbb + 0.3) * SR)] / nb, dub, 0.75, 0.12)):
        x = fade(x, 0.002, rel)
        j = int(at * SR)
        h[j:j + len(x)] += g * x[:len(h) - j]
    h = h / np.abs(h).max()
    h = 0.35 * h + 0.65 * np.tanh(3.0 * h) / np.tanh(3.0)
    h = fade(h, 0.001, 0.2)
    h = to_level(h, -13.0)
    if peak_db(h) > -0.5:                       # Remotion writes each sound as 16-bit: keep the peak under full scale
        h *= 10 ** ((-0.5 - peak_db(h)) / 20)
    keep('heart.wav', h, 0.004)
    info['heart_dub'] = round(dub, 4)
    info['heart_src'] = [round(1.80 + la, 3), round(1.80 + da, 3), round(0.10 + lb, 3), round(0.10 + dbb, 3), round(k_level(h), 1)]

    # the swell into the music: Liecio's transition, a 0.8 s swell into an impact; the impact lands on the cut, and its
    # tail is cut short so the narration starts clean
    y = src('swell', 0, 3.0)
    e = env(y, 0.005)
    imp = int(np.argmax(e)) * 0.005
    t = onsets(y[int((imp - 0.08) * SR):int((imp + 0.05) * SR)], below=6, gap=0.05)[0] + imp - 0.08
    sw = fade(y[:int((t + 1.0) * SR)], 0.05, 0.5)
    sw = to_level(sw, -15.0)
    if peak_db(sw) > -1:
        sw *= 10 ** ((-1 - peak_db(sw)) / 20)
    keep('swell.wav', sw, t)

    # a sub drop under the drop's boom: weight for big speakers
    y = src('sub', 0, 3.3)
    t = onsets(y, below=30)[0]
    s = fade(y[int(t * SR):int((t + 2.4) * SR)], 0.002, 0.6)
    keep('sub.wav', s * 10 ** ((-3 - peak_db(s)) / 20), 0.0)
    return info


def radio_call(lang):
    """The paramedic on the ambulance's radio, built from the clean take: the take without the triage list, then the
    siren and the cab behind his voice at the mic, the mic driven hard, the radio's narrow band through AMR-NB (the
    ACELP family of digital emergency radios) and a small speaker, real static while he holds the key, a real squelch
    burst as he keys up, and a walkie-talkie beep with its squelch tail as he lets go (after «حوّل» / "Over").
    Returns the cuts (call seconds), the length, and where the beep is."""
    call = VO['calls'][lang]
    words, keys = call['words'], call['keys']
    take = decode(FILM / 'assets' / 'vo2' / f'{lang}-call-take1.wav', ch=1)[:, 0]
    i0 = int(RADIO_PRE * SR)
    dry = np.zeros(i0 + len(take) + SR)
    dry[i0:i0 + len(take)] = take
    db = db_env(dry, SR)
    thr = db.max() - 38
    # the cut: from the pause after «ستة مصابين» / "six injured" to the pause before «واصلين» / "Arriving"
    idx = {round(w['s'], 3): i for i, w in enumerate(words)}
    i_red, i_eta = idx[round(keys['red'], 3)], idx[round(keys['eta'], 3)]
    i_arr = i_eta - 2
    a, a_len = quiet_cut(db, 0.01, words[i_red - 1]['e'] - 0.25, words[i_red]['s'] + 0.45, thr)
    b, b_len = quiet_cut(db, 0.01, words[i_arr - 1]['e'] - 0.10, words[i_arr]['s'] + 0.35, thr)
    cuts = [(a, b)]
    voice = splice(dry, SR, cuts, int(0.03 * SR))

    def rt_s(t):
        return t - sum(min(max(t - x0, 0.0), x1 - x0) for x0, x1 in cuts)

    s_end = rt_s(call['speechEnd'])
    key_at = s_end + 0.12                       # he lets go of the key
    key = src('key', 0, 0.3, ch=1)[:, 0]
    k0 = onsets(key[:, None], below=30)[0] - 0.002
    key = fade(key[int(k0 * SR):int((k0 + 0.2) * SR)], 0.001, 0.02)
    length = key_at + len(key) / SR + 0.02
    n = int(length * SR)
    voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
    lv = k_level(voice[i0:])

    # in the cab: the siren (its wail from the first rise; heard through the body: no deep lows, no sharp highs, one
    # close reflection) and the engine and road (the cab recording below 450 Hz: its own siren is above that)
    siren = src('siren', 0.55, None, ch=1)[:, 0][:n]
    cab = src('cab', 2.0, None, ch=1)[:, 0][:n]
    assert len(siren) == n and len(cab) == n, 'the siren and cab recordings are shorter than the call'
    siren = filt(filt(siren, 'highpass', 380), 'lowpass', 2600)
    siren = siren + 0.5 * np.concatenate([np.zeros(int(0.009 * SR)), siren[:-int(0.009 * SR)]])
    cab = filt(cab, 'lowpass', 450, order=4)
    mic = voice + to_level(siren, lv - SIREN_DB) + to_level(cab, lv - CAB_DB)

    # the radio: the mic band, driven hard (the paramedic over a siren), the codec, then a small speaker
    mic = mic / np.abs(mic).max() * 0.7
    tx = ffx(mic, 'highpass=f=280:poles=2,highpass=f=280:poles=2,lowpass=f=3600,lowpass=f=3600,'
                  'acompressor=threshold=-30dB:ratio=8:attack=1.5:release=90:makeup=8,volume=5dB,asoftclip=type=tanh')
    rx = amr_nb(tx, '6.7k')
    rx = ffx(rx, 'highpass=f=340:poles=2,highpass=f=340:poles=2,lowpass=f=3300:poles=2,lowpass=f=3300:poles=2,'
                 'equalizer=f=1700:t=q:w=1.1:g=5,equalizer=f=650:t=q:w=1.0:g=-2,volume=2dB,asoftclip=type=tanh')
    lr = k_level(rx[i0:])

    # the channel is open from the key-up to the key-down: the voice with the cab behind it, and the channel's static
    st = filt(src('static', 0.12, 6.1, ch=1)[:, 0], 'bandpass', [450, 3300], order=2)
    st = loop(st, n)
    gate = np.zeros(n)
    g0, g1 = int(0.05 * SR), int(key_at * SR)
    gate[g0:g1] = 1
    gate[g0:g0 + int(0.008 * SR)] = np.linspace(0, 1, int(0.008 * SR))
    gate[g1 - int(0.01 * SR):g1] = np.linspace(1, 0, int(0.01 * SR))
    out = (rx + to_level(st, lr - STATIC_DB)) * gate
    # how loud the cab is in the pauses, against the voice (what came through the radio, measured on the dry voice's
    # words and pauses)
    pw, pv = k_power(out), k_power(voice)
    m = min(len(pw), len(pv))
    span = (np.arange(m) * 0.01 > RADIO_PRE) & (np.arange(m) * 0.01 < s_end)
    words_f = span & (pv[:m] > pv.max() * 10 ** (-25 / 10))
    pause_f = span & (pv[:m] < pv.max() * 10 ** (-50 / 10))
    bed_db = 10 * np.log10(pw[:m][pause_f].mean() / pw[:m][words_f].mean()) if pause_f.any() else float('nan')

    # the key-up: a real squelch burst as the channel opens; the key-down: the walkie-talkie's beep and squelch tail
    sq = src('squelch', 7.95, 8.25, ch=1)[:, 0]
    s0 = onsets(sq[:, None], below=30)[0] - 0.002
    sq = fade(filt(sq[int(s0 * SR):int((s0 + 0.2) * SR)], 'bandpass', [400, 3600]), 0.001, 0.08)
    j = int(0.05 * SR)
    out[j:j + len(sq)] += to_level(sq, lr - 6)[:n - j]
    j = int(key_at * SR)
    out[j:j + len(key)] += to_level(key, lr - 3)[:n - j]

    # the level: as loud as the call it replaces (the film's radio, which the intro played at 0.95)
    old, _ = sf.read(str(PUB / call['file']), always_2d=True)
    out = out * 10 ** ((k_level(mono(old)) + RADIO_TRIM_DB - k_level(out)) / 20)
    if peak_db(out) > -1:
        out = out * 10 ** ((-1 - peak_db(out)) / 20)
    out = fade(out, 0.001, 0.005)
    if old.shape[1] == 2:                       # as many channels as the call it replaces, so it plays as loud
        out = np.stack([out, out], axis=1)
    path = PUB / 'audio' / f'intro-radio-{lang}.wav'
    sf.write(str(path), out.astype(np.float32), SR, subtype='PCM_16')
    return {'cuts': cuts, 'len': n / SR, 'key_at': key_at, 's_end': s_end, 'a_len': a_len, 'b_len': b_len, 'rt_s': rt_s,
            'bed_db': bed_db, 'pause_s': int(pause_f.sum()) * 0.01}


def music_cut(lang, entry_s, mon_s, chat_s, end_s):
    """The music for the whole intro, as one file from frame 0: the track's quiet opening under the teasers (its
    downbeats on the cuts), then, on the downbeat where the build comes in, the build, the drop and on (the timeline's
    volume cuts it dead at the stop). The opening is low-passed under the radio and opens up scene by scene, all the way
    into the cut, so the music grows with the story."""
    y, sr = sf.read(str(PUB / 'audio' / 'music-v2-mix.wav'), always_2d=True)
    assert sr == SR
    ne = int(round(entry_s * SR))
    e0, b0 = int(round(BED_END * SR)), int(round(BUILD_IN * SR))
    xf = int(0.004 * SR)
    hx = xf // 2
    bed = y[e0 - ne:e0 + hx].astype(np.float64)        # to 2 ms past its downbeat: the splice is a 4 ms crossfade on it
    build = y[b0 - hx:b0 + int((end_s - entry_s) * SR)].astype(np.float64)
    j = int(round((HIT - BUILD_IN) * SR)) + hx - int(0.01 * SR)     # 10 ms before the drop's first hit
    build[j:] *= np.concatenate([np.linspace(1, 10 ** (DROP_GAIN_DB / 20), int(0.01 * SR)),
                                 np.full(len(build) - j - int(0.01 * SR), 10 ** (DROP_GAIN_DB / 20))])[:, None]
    t = np.arange(len(bed)) / SR
    # the low-pass: 600 Hz under the call, opening from 1.2 to 2.4 kHz through the ICU, 2.4 to 4.8 kHz through the chat,
    # and wide open in the last 0.6 s before the cut. Zero-phase versions, crossfaded on a log scale (no comb, no clicks)
    cut_hz = np.interp(t, [0, mon_s - 0.3, mon_s, chat_s - 0.1, chat_s, entry_s - 0.6, entry_s],
                       [600, 600, 1200, 2400, 2400, 4800, 16000])
    ladder = [600, 1200, 2400, 4800, 9600, 16000]
    vers = [sosfiltfilt(butter(4, c, 'lowpass', fs=SR, output='sos'), bed, axis=0) for c in ladder[:-1]] + [bed]
    pos = np.interp(np.log2(cut_hz), np.log2(ladder), np.arange(len(ladder)))
    lo = np.clip(np.floor(pos).astype(int), 0, len(ladder) - 2)
    w = (pos - lo)[:, None]
    shaped = np.zeros_like(bed)
    for k in range(len(ladder) - 1):
        m = lo == k
        shaped[m] = vers[k][m] * (1 - w[m]) + vers[k + 1][m] * w[m]
    # it comes up out of the black (a smooth 1.2 s rise), sits a little under the radio and the heartbeat, and grows
    # through the chat into the cut
    up = np.clip((t - 0.3) / 1.2, 0, 1)
    g = up * up * (3 - 2 * up) * np.interp(t, [chat_s, entry_s - 0.6], [0.8, 1.0])
    shaped *= g[:, None]
    r = np.linspace(0, 1, xf)[:, None]
    out = np.concatenate([shaped[:-xf], shaped[-xf:] * (1 - r) + build[:xf] * r, build[xf:]])
    assert abs(len(shaped) - xf + hx - ne) <= 1    # the build's downbeat lands on the entry, to the sample
    path = PUB / 'audio' / f'intro-music-{lang}.wav'
    sf.write(str(path), out.astype(np.float32), SR, subtype='PCM_16')
    return len(out) / SR


def footage():
    """The teasers' clips, each graded whole into film/public/video/intro-<clip>.mp4 (1080p30, muted; done again only
    when the clip or the grade changes). Returns per clip its file, its length (s) and its own sound (mono, set to
    WORLD_DB)."""
    (PUB / 'video').mkdir(exist_ok=True)
    out = {}
    for clip in dict.fromkeys(x[0] for x in SHOTS + ICU_SHOTS):
        src_mp4 = FILM / 'assets' / 'intro' / 'footage' / clip / CLIP_FILE.get(clip, f'gemini-{clip}.mp4')
        dst, tag = PUB / 'video' / f'intro-{clip}.mp4', PUB / 'video' / f'intro-{clip}.grade'
        if not (dst.exists() and tag.exists() and tag.read_text(encoding='utf-8') == GRADE and dst.stat().st_mtime > src_mp4.stat().st_mtime):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src_mp4), '-an', '-vf', GRADE, '-c:v', 'libx264', '-preset', 'medium',
                            '-crf', '15', '-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(dst)], check=True)
            tag.write_text(GRADE, encoding='utf-8')
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(dst)],
                                   capture_output=True, text=True, check=True).stdout)
        out[clip] = {'file': f'video/{dst.name}', 'dur': dur, 'sound': to_level(mono(decode(src_mp4)), WORLD_DB)}
    return out


def build(lang, fx):
    T = TEXT[lang]
    call = VO['calls'][lang]
    words, keys = call['words'], call['keys']
    film_cold = json.loads((FILM / 'src' / f'timeline-{lang}.json').read_text(encoding='utf-8'))['cold']
    station = next(w for w in film_cold if w['kind'] == 'station')
    fire = next(w for w in film_cold if w['kind'] == 'fire')
    fr = lambda s: round(s * FPS)

    # 1. The radio call, rebuilt (see radio_call)
    rc = radio_call(lang)
    rt = lambda t: RADIO_FROM + fr(rc['rt_s'](t))       # a time in the source call -> a film frame
    i_hurt = next(i for i, w in enumerate(words) if round(w['s'], 3) == round(keys['six'], 3)) + 1
    i_arr = next(i for i, w in enumerate(words) if round(w['s'], 3) == round(keys['eta'], 3)) - 2
    r_end = RADIO_FROM + math.ceil(rc['len'] * FPS)

    # 2. The beat grid: the ICU cut is a downbeat right after the call; the chat two bars later; the music's build two
    #    bars after that. Film seconds from here on are exact; frames are rounded per event.
    G0 = r_end / FPS
    grid = lambda beats: G0 + beats * P                  # beats from the ICU cut
    mon, chat, entry = r_end, fr(grid(4 * MON_BARS)), fr(grid(4 * (MON_BARS + CHAT_BARS)))
    entry_s = grid(4 * (MON_BARS + CHAT_BARS))
    film = lambda tau: entry_s + (tau - BUILD_IN)       # track seconds -> film seconds (from the build on)
    D = fr(film(HIT))
    down = lambda n: film(DOWN0 + n * BAR)              # the drop's downbeat is n = 0
    beat = lambda j: film(DOWN0 + j * P)

    # the heartbeat: two under the end of the call (half time, coming up), then on the cut and the next two beats in
    # the ICU; the rhythm breaks on beat 4: the alarm, on the music's eighth notes, to the cut
    hb_pre = [fr(grid(-4)), fr(grid(-2))]
    beats = [fr(grid(j)) for j in range(3)]
    alarm = fr(grid(3))
    pulses = [fr(grid(3 + k)) for k in range(5)]        # the red flashes on the alarm's quarter notes (under 2 a second)
    assert all(b - a >= FLASH_GAP for a, b in zip(pulses, pulses[1:]))
    # the chat: the cut on a downbeat (the clock), the message on beat 2, someone typing from beat 4 to bar 2 beat 2,
    # «حدا؟» on bar 2 beat 3
    cg = lambda j: fr(grid(4 * MON_BARS + j))
    msg1, typing, msg2 = cg(1), [cg(3), cg(5)], cg(6)

    lines = {l['shot']: l for l in VO['lines'] if l['lang'] == lang and l['shot'] in ('01', '02')}
    l1, l2 = lines['01'], lines['02']
    key1 = l1['words'][T['l1'][1][1]]['s']
    # line 01: its big phrase on the first beat that lets the music come in at full for 0.4 s before the narration's
    # duck begins (11 frames before the speech)
    j = math.ceil((entry_s + 0.4 + 11 / FPS - l1['speech'][0] + key1 - film(DOWN0)) / P)
    s1 = beat(j) - key1
    # line 02: its last word on the downbeat two bars before the drop's (a beat later if the lines would touch)
    key2 = l2['words'][T['l2'][-1][1]]['s']
    s2 = down(-2) - key2
    if s2 < s1 + l1['duration'] + 0.3:
        s2 += P
    if s2 + l2['duration'] > down(-1) - 0.2:
        raise SystemExit(f'{lang}: line 02 runs into the breath')

    def phrases(line, spec, s0):
        return [{'at': fr(s0 + line['words'][i]['s']), 'text': text, 'role': role} for text, i, role in spec]

    stop = fr(down(STOP_BARS))
    total = stop + HOLD
    hand = [D, fr(down(1))]          # «خلّينا نحكيلكم…» on the drop, the rest of the line on the next downbeat
    breath = [fr(down(-1) + P), fr(down(-1) + 2 * P)]   # two heartbeats in the music's silence before the drop
    m_len = music_cut(lang, entry_s, mon / FPS, chat / FPS, total / FPS + 0.5)

    # teaser 1's footage: a shot per downbeat under the call, the last one ending on the ICU cut. The street under it is
    # the clips' own sound, cut with the shots: full for the second before he keys up, then 20 dB down and muffled (the
    # squelch burst covers the change), fading out with the picture after he lets go.
    cuts = [0] + [fr(grid(-4 * k)) for k in range(len(SHOTS) - 1, 0, -1)] + [mon]
    shots, world, upto = [], np.zeros(int(round(mon / FPS * SR))), {}
    for (clip, s0, zoom, centre), a, b in zip(SHOTS, cuts, cuts[1:]):
        s0 = upto[clip] if s0 is None else s0
        upto[clip] = s0 + (b - a) / FPS
        if upto[clip] > FOOT[clip]['dur'] - 0.05:
            raise SystemExit(f'{lang}: street shot {len(shots) + 1} runs past the end of clip {clip}')
        flip = lang == 'en' and clip in MIRROR_LTR
        shots.append({'file': FOOT[clip]['file'], 'from': a, 'to': b, 'start': round(s0 * FPS), 'zoom': list(zoom),
                      'centre': [1 - centre[0], centre[1]] if flip else list(centre), **({'flip': True} if flip else {})})
        i0, i1 = int(round(a / FPS * SR)), int(round(b / FPS * SR))
        seg = FOOT[clip]['sound'][int(round(s0 * SR)):][:i1 - i0]
        world[i0:i0 + len(seg)] = fade(seg, 0.004, 0.004)
    rk = k_level(mono(decode(PUB / 'audio' / f'intro-radio-{lang}.wav')))
    t = np.arange(len(world)) / SR
    key, over_s = RADIO_FROM / FPS + 0.03, (RADIO_FROM + fr(rc['key_at'])) / FPS
    m = np.interp(t, [key, key + 0.08], [0, 1])
    world = world * (1 - m) + filt(world, 'lowpass', 1000, 2, zero_phase=True) * m
    world *= 10 ** ((rk + np.interp(t, [key, key + 0.08], [WORLD_PRE_DB, WORLD_UNDER_DB]) - WORLD_DB) / 20)
    world *= np.interp(t, [over_s, mon / FPS], [1, 0])
    if peak_db(world) > -0.3:
        raise SystemExit(f'{lang}: the street would clip in the 16-bit mix ({peak_db(world):.1f} dBFS)')
    save(f'world-{lang}.wav', world)

    # teaser 2's footage: a shot per event on the beat, the last one ending on the chat's cut. Muted: the room, the
    # heartbeat and the alarm are its sound.
    ib = [fr(grid(x[4])) for x in ICU_SHOTS] + [chat]
    assert ib[0] == mon and ib == sorted(ib)
    icu = []
    for (clip, s0, zoom, centre, _), a, b in zip(ICU_SHOTS, ib, ib[1:]):
        if s0 + (b - a) / FPS > FOOT[clip]['dur'] - 0.05:
            raise SystemExit(f'{lang}: ICU shot {len(icu) + 1} runs past the end of clip {clip}')
        icu.append({'file': FOOT[clip]['file'], 'from': a, 'to': b, 'start': round(s0 * FPS), 'zoom': list(zoom), 'centre': list(centre)})

    Mo, Ch = T['monitor'], T['chat']
    tl = {
        'lang': lang, 'fps': FPS, 'total': total,
        'radio': {'file': f'audio/intro-radio-{lang}.wav', 'from': RADIO_FROM, 'dur': r_end - RADIO_FROM},
        'label': T['label'],
        'cold': {
            'station': {'at': rt(keys['station']), 'text': station['text'], 'sub': station.get('sub', '')},
            'fire': {'at': rt(keys['fire']), 'text': fire['text']},
            'hurt': {'at': rt(words[i_hurt]['s']), 'text': T['hurt']},
            'onway': {'at': rt(words[i_arr]['s']), 'text': T['onway']},
            'over': RADIO_FROM + fr(rc['key_at']),
            'label': T['footage'], 'footage': shots,
        },
        'monitor': {
            'station': {'text': Mo['station'], 'sub': Mo['sub']}, 'beats': beats, 'trace': [x - 1 for x in hb_pre + beats], 'dub': fx['heart_dub'],
            'alarm': alarm, 'pulses': pulses,
            'bed': {'at': alarm, 'text': Mo['bed']}, 'nurse': {'at': fr(grid(5)), 'text': Mo['nurse']},
            'label': T['footage'], 'footage': icu,
        },
        'chat': {
            'group': Ch['group'], 'sender': Ch['sender'], 'placeholder': Ch['placeholder'], 'typing': typing,
            'msg1': {'at': msg1, 'text': Ch['msg1'], 'time': Ch['time1']},
            'msg2': {'at': msg2, 'text': Ch['msg2'], 'time': Ch['time2']},
        },
        'q': {'l1': phrases(l1, T['l1'], s1), 'l2': phrases(l2, T['l2'], s2), 'nobody': {'at': fr(down(-1)), 'text': T['nobody']}, 'breath': breath},
        'voice': [
            {'n': '01', 'file': l1['file'].replace('film/public/', ''), 'from': fr(s1), 'dur': fr(l1['duration']), 'speech': [fr(s1 + l1['speech'][0]), fr(s1 + l1['speech'][1])]},
            {'n': '02', 'file': l2['file'].replace('film/public/', ''), 'from': fr(s2), 'dur': fr(l2['duration']), 'speech': [fr(s2 + l2['speech'][0]), fr(s2 + l2['speech'][1])]},
        ],
        'music': {'file': f'audio/intro-music-{lang}.wav', 'from': 0, 'startFrom': 0, 'entry': entry, 'drop': D, 'stop': stop,
                  'downbeats': [fr(down(n)) for n in range(-BUILD_BARS, STOP_BARS + 1)], 'bpm': M['bpm']},
        'shots': {'cold': [0, mon], 'monitor': [mon, chat], 'chat': [chat, entry], 'question': [entry, D], 'end': [D, total]},
        'handoff': [{'at': at, 'text': w} for at, w in zip(hand, T['handoff'])],
        'end': {'note': T['note']},
    }

    def put(frame, name, vol, until=None):
        """A sound whose sync point lands on the frame. It plays to its end, or to `until` (a hard cut)."""
        if fx[name]['peak'] + 20 * math.log10(vol) > -0.3:
            raise SystemExit(f'{name} at {vol} would clip in the 16-bit mix')
        t0 = frame - round(fx[name]['sync'] * FPS)
        d = math.ceil(fx[name]['len'] * FPS) + 1
        return [t0, f'intro-fx/{name}', vol, min(d, until - t0) if until else d]

    c = tl['cold']
    tl['sfx'] = sorted([
        # teaser 1: the street, from the footage's own sound
        [0, f'intro-fx/world-{lang}.wav', 1.0, mon],
        # teaser 1: a low boom under «حريق», a soft hit under «مصابين»; the heartbeat comes up under the end of the call
        put(c['fire']['at'], 'boom.wav', 0.3),
        put(c['hurt']['at'], 'hit.wav', 0.15),
        put(hb_pre[0], 'heart.wav', 0.17),
        put(hb_pre[1], 'heart.wav', 0.3),
        # teaser 2: the ICU: the room, the heartbeat with the monitor's beep, then the alarm with a hit under «سرير 4»;
        # all cut dead with the picture
        put(mon, 'room-monitor.wav', 1, chat),
        *[put(b, 'heart.wav', HEART_VOL, chat) for b in beats],
        *[put(b - 1, 'ecg-beep.wav', 0.7, chat) for b in beats],     # the R wave's beep, a frame before the heart's first sound
        put(alarm, 'alarm.wav', 1, chat),
        put(alarm, 'hit.wav', 0.3, chat),
        # teaser 3: the bedroom and its clock, the phone buzzing with the message, a tick for the typing, a buzz for «حدا؟»
        put(chat, 'room-night.wav', 1, entry),
        put(chat, 'clock.wav', 1, entry),
        put(msg1, 'buzz-a.wav', 0.7, entry),
        put(msg1, 'pop.wav', 0.28),
        put(typing[0], 'tick.wav', 0.16),
        put(msg2, 'buzz-b.wav', 0.7, entry),
        put(msg2, 'pop.wav', 0.3),
        # into the music: the swell, its impact on the downbeat
        put(entry, 'swell.wav', SWELL_VOL),
        # the question: a hit on its last word; the heartbeat twice in the silence before the drop
        put(tl['q']['l2'][-1]['at'], 'hit.wav', 0.4),
        put(breath[0], 'heart.wav', 0.45),
        put(breath[1], 'heart.wav', 0.55),
        # the drop and the dead stop
        put(D, 'boom.wav', DROP_FX[0]),
        put(D, 'hit.wav', DROP_FX[1]),
        put(D, 'sub.wav', DROP_FX[2]),
        put(stop, 'boom-stop.wav', STOP_FX[0], total),
        put(stop, 'hit-stop.wav', STOP_FX[1], total),
    ])
    (FILM / 'src' / f'intro-{lang}.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')
    s = lambda f: f'{f / FPS:.2f}s'
    print(f"{lang}: footage cuts {[s(x) for x in cuts]} from {[(x['file'][6:], round(x['start'] / FPS, 2)) for x in shots]}; street peak {peak_db(world):.1f} dBFS; ICU cuts {[s(x) for x in ib]} from {[round(x['start'] / FPS, 2) for x in icu]}")
    print(f"{lang}: radio cut {[(round(x0, 2), round(x1, 2)) for x0, x1 in rc['cuts']]} (pauses {rc['a_len']:.2f}/{rc['b_len']:.2f} s), radio {rc['len']:.2f} s "
          f"(speech ends {rc['s_end']:.2f}, key-down {rc['key_at']:.2f}; cab in the pauses {rc['bed_db']:.1f} dB re the words over {rc['pause_s']:.2f} s); heart {[s(x) for x in hb_pre]} | ICU {s(mon)} beats {[s(x) for x in beats]} alarm {s(alarm)} "
          f"nurse {s(tl['monitor']['nurse']['at'])} | chat {s(chat)} msg1 {s(msg1)} typing {s(typing[0])}-{s(typing[1])} msg2 {s(msg2)} | "
          f"music in {s(entry)}; 01 {s(fr(s1))}, 02 {s(fr(s2))}, big word {s(tl['q']['l2'][-1]['at'])}; breath {s(fr(down(-1)))} hearts {[s(x) for x in breath]}; "
          f"DROP {s(D)} f{D}; rest of the line {s(hand[1])}; stop {s(stop)}; total {s(total)} ({total} frames); music file {m_len:.2f} s")


FXI = source_fx()
FOOT = footage()
print('sound effects:', {k: (round(v['len'], 2), round(v['sync'], 3), v['peak']) for k, v in FXI.items() if isinstance(v, dict)},
      'heart dub', FXI['heart_dub'], 'heart from (LensPulse lub, dub, Universfield lub, dub, K level)', FXI['heart_src'])
for lang in ('ar', 'en'):
    build(lang, FXI)
