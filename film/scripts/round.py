"""The business model film «الجولة» (Wed 2/12, about midnight). After «الكانفس الحي» the user asked for the most original
idea ("the first time anyone explains it like this, or does it at all") and a film that stands on its own, not tied
to the pitch intro or to the presenter.

The idea: the canvas as an ICU ward on its morning round.
- An architect's floor plan of a ward: nine beds, five on top and four below, around the nurses' station.
  «كل يوم الصبح، الدكاترة بيعملوا جولة على المرضى.» «اليوم… المرضى هم نموذج عملنا.» The beds' tags flip from
  «سرير 1…9» to the canvas's nine blocks.
- The round visits the beds in the PDF's order. At each bed, its chart: the judge's question, the PDF's answer, and a
  chip for each qualifier the PDF itself gives (data 2024, tested, standards, simulation P50, proposed, targets, our
  plan): green for evidence, amber for what is still a plan.
- The last stop, in the music's breath, is the nurses' station: «وهون… عند محطة التمريض، بيشتغل تبيان.»
- On the drop the ward folds into the PDF's canvas: the beds are its nine cards. «بينباع للمستشفيات. بينستخدم عند
  محطة التمريض. وسعره… بالسرير.» settles into the header, and the music ends on its own final hit.
- Its own music: C, «Arabic Epic» by Alec_Koff (Pixabay), the user's first pick of the five trailer cues; its own
  look: light, like the PDF. Every number and qualifier is the PDF's.

python -I -X utf8 film/scripts/round.py writes:
  film/public/audio/round-music.wav   the music, edited to the film (the jump to the track's ending baked in)
  film/src/round-<lang>.json          the timeline, in frames at 30 fps (src/Round.tsx renders it)
"""
import json
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

FILM = Path(__file__).resolve().parent.parent
PUB = FILM / 'public'
FPS = 30
SR = 48000
TRACK = FILM / 'assets' / 'music-candidates-v2' / 'px28-epic-classical-arabic-epic-arabic-cinematic-music-484600' / 'track.mp3'
BPM = 95.7                  # music-v2.json (C); the grid holds to 15 ms at track bars -10, 0, +24, +25
P = 60 / BPM
BAR = 4 * P
D0 = 58.13                  # the drop's downbeat, track seconds (music-v2.json: «the downbeat hit starts at 58.13»)
T0 = D0 - 22 * BAR          # film frame 0: track bar -22, the start of a phrase (2.958 s)
JUMP_FROM, JUMP_TO = 4, 26  # at film bar 26 (track bar +4) the music jumps to track bar +26: the track's final hit
XF = 0.15                   # the jump's cross-fade (s), centred on the two downbeats


def fr(v):
    """Frame of film bar v (bar 0 = frame 0; bar 12 = the full section, bar 21 = the breath, bar 22 = the drop)."""
    return int(round(v * BAR * FPS))


# The beds, in the PDF's order: film bars (from, to) and the bars where each statement lands (the first one beat
# after the bed's downbeat). The revenue bed opens on the music's jump into its full section (film bar 12).
SCHEDULE = {1: (4, 6, [4, 5]), 2: (6, 8.5, [6, 7.25]), 3: (8.5, 10, [8.5]), 4: (10, 12, [10, 11]),
            5: (12, 15, [12, 13, 14]), 6: (15, 16.5, [15]), 7: (16.5, 18, [16.5]), 8: (18, 19.5, [18]), 9: (19.5, 21, [19.5])}
OPEN_LINES = [1, 2.5, 3]    # the cold open's words: line 1, «اليوم…», then «المرضى هم نموذج عملنا.» with the flip
FLIP = 3                    # the beds' tags flip to the blocks
STATION, DROP, SETTLE = 21, 22, 24
TITLE_AT = [22, 22.5, 23]

ICONS = {1: 'target', 2: 'gem', 3: 'share', 4: 'people', 5: 'chart', 6: 'layers', 7: 'gear', 8: 'link', 9: 'stack'}
CLIP = {1: 'station', 2: 'icu', 3: 'hospital', 4: 'training', 5: 'beds', 6: 'servers', 7: 'setup', 8: 'partners', 9: 'desk'}
MIRROR = {1: {'ar'}, 2: {'ar'}, 6: {'en'}, 7: {'ar'}, 9: {'en'}}   # as in the canvas film: the subject clear of the words
RATE = {3: 0.8, 5: 0.62, 6: 0.9}                                     # as in the canvas film: the slow ones slowed


def frames(path):
    """Frame count of a graded canvas clip (made by canvas.py; seamless loops)."""
    out = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames',
                          '-of', 'csv=p=0', str(path)], capture_output=True, text=True, check=True).stdout
    return int(out.strip().strip(','))

# The chips: each one a qualifier the PDF gives. 'e' = evidence (green), 'p' = still a plan (amber).
CHIP = {
    'ar': {'data': ('بيانات 2024', 'e'), 'tested': ('مجرّب', 'e'), 'std': ('معايير', 'e'), 'sim': ('محاكاة، P50', 'p'),
           'proposed': ('مقترح', 'p'), 'target': ('مستهدف', 'p'), 'plan': ('خطتنا', 'p')},
    'en': {'data': ('data 2024', 'e'), 'tested': ('tested', 'e'), 'std': ('standards', 'e'), 'sim': ('simulation, P50', 'p'),
           'proposed': ('proposed', 'p'), 'target': ('targets', 'p'), 'plan': ('our plan', 'p')},
}

# Every number and qualifier below is the PDF's. Statements: (big, line, [chips], size?).
TEXT = {
    'ar': {
        'open': ['كل يوم الصبح، الدكاترة بيعملوا جولة على المرضى.', 'اليوم…', 'المرضى هم نموذج عملنا.'],
        'bed': 'سرير',
        'station': ['وهون… عند محطة التمريض،', 'بيشتغل تبيان.'],
        'stationTag': 'محطة التمريض',
        'header': {'label': 'نموذج العمل التجاري', 'sub': 'BUSINESS MODEL CANVAS', 'name': 'تبيان'},
        'title': ['بينباع للمستشفيات.', 'بينستخدم عند محطة التمريض.', 'وسعره… بالسرير.'],
        'titleLine': 'بينباع للمستشفيات. بينستخدم عند محطة التمريض. وسعره بالسرير.',
        'ai': 'فيديو مولّد بالذكاء الاصطناعي',
        'note': 'المشاهد مولّدة بالذكاء الاصطناعي · الأسعار مقترحة · موسيقى: ⁨Arabic Epic · Alec_Koff · Pixabay⁩',
        'cells': {
            1: dict(block='شرائح العملاء', q='مين بيدفع؟ ومين بيستخدم؟',
                    st=[('وزارة الصحة بتدفع.', 'عبر EHS أول، وبعدها المستشفيات الخاصة.', []),
                        ('ومشرفو التمريض بيستخدموه.', 'ومعهم إدارة الأسرّة · البداية: 4 مستشفيات حكومية إشغالها فوق 90%', ['data'])],
                    card=('الوزارة بتدفع · التمريض بيستخدم', 'البداية: 4 مستشفيات فوق 90% إشغال')),
            2: dict(block='القيمة المقدّمة', q='ليش يختاروكم؟',
                    st=[('الفجوة بتبيّن… وهي لسّا بتنسدّ.', 'كم سرير وكم ممرّض لكل شفت · على نسب المجلس التمريضي الأردني.', ['std']),
                        ('33% شفتات إضافية أقل', 'مع تجنّب نفس التحويلات تقريباً.', ['sim'])],
                    card=('كم سرير وممرّض لكل شفت', '33% شفتات إضافية أقل (محاكاة، P50)')),
            3: dict(block='القنوات', q='كيف بتوصلوا للمستشفيات؟',
                    st=[('عبر EHS: تجربة ← عقد.', 'بعدها بيع مباشر للمستشفيات الخاصة وجمعيتها، ثم الخليج.', [])],
                    card=('EHS: تجربة ← عقد', 'بعدها الخاص مباشرة، ثم الخليج')),
            4: dict(block='العلاقة مع العملاء', q='كيف بتكسبوا ثقتهم؟',
                    st=[('تجربة 90 يوم… مجاناً للمستشفى.', 'ممولة بمنحة · وتدريب لمشرفي التمريض وإدارة الأسرّة.', []),
                        ('أهداف مختومة من الأول.', 'تحقّقت عند قرار 5/2027؟ عقد سنوي. ما تحقّقت؟ بنوقف وبننشر.', [])],
                    card=('تجربة 90 يوم مجانية (منحة)', 'أهداف مختومة: عقد، أو بنوقف وبننشر')),
            5: dict(block='مصادر الإيرادات', q='قدّيش السعر؟',
                    st=[('3 دنانير للسرير بالشهر.', 'على كل سرير بالمستشفى · وتأسيس 1,500 دينار مرة وحدة.', ['proposed']),
                        ('مستشفى 200 سرير = 7,200 دينار بالسنة.', '3 دنانير × 200 سرير × 12 شهر', []),
                        ('التعادل: حوالي 7 مستشفيات.', 'حوالي 1,230 سرير · وكل أسرّة الوزارة والخاص (6,059 + 5,648): حوالي 421,000 دينار بالسنة.', ['data'])],
                    card=('3 دنانير للسرير بالشهر', 'التعادل: حوالي 7 مستشفيات (أسعار مقترحة)')),
            6: dict(block='الموارد الرئيسية', q='على شو معتمدين؟',
                    st=[('محرّك تنبؤ… موصول بـHL7.', 'مع حكيم أو أي نظام مستشفى · وبروتوكول تحقّق على 88–92 مؤسسة (trust) في NHS إنجلترا.', ['tested'])],
                    card=('محرّك تنبؤ + ربط HL7 (حكيم)', 'تحقّق مجرّب على 88–92 trust في NHS إنجلترا')),
            7: dict(block='الأنشطة الرئيسية', q='شو بتعملوا كل يوم؟',
                    st=[('بنتنبأ كل يوم… وبنقيس دقتنا.', 'ربط وتجهيز كل مستشفى · ضبط النموذج لكل قسم · البيع للوزارة والخاص.', [])],
                    card=('تنبؤ يومي وقياس دقته', 'ربط وتجهيز · ضبط لكل قسم · مبيعات')),
            8: dict(block='الشركاء الرئيسيون', q='مين معكم؟',
                    st=[('EHS · مركز الصحة الرقمية · جمعية المستشفيات الخاصة', 'والمعايير: المجلس التمريضي الأردني · وكمان أكاديمية حكيم و ZINC', ['target', 'std'], 46)],
                    card=('EHS · الصحة الرقمية · المستشفيات الخاصة', 'مستهدفين · المعايير: المجلس التمريضي')),
            9: dict(block='هيكل التكاليف', q='شو بيكلّفكم؟',
                    st=[('حوالي 44,000 دينار بالسنة.', 'فريق من 3 بـ41,130 دينار شامل الضمان · استضافة ومحاسبة 3,000 · والتجربة: 15,000 دينار لـ90 يوم (منحة).', ['plan'])],
                    card=('حوالي 44,000 دينار بالسنة', 'التجربة: 15,000 دينار لـ90 يوم (منحة)')),
        },
    },
    'en': {
        'open': ['Every morning, doctors do a round of their patients.', 'Today…', 'the patients are our business model.'],
        'bed': 'Bed',
        'station': ["And here, at the nurses' station,", 'is where Tebyan works.'],
        'stationTag': "Nurses' station",
        'header': {'label': 'BUSINESS MODEL CANVAS', 'sub': '', 'name': 'Tebyan'},
        'title': ['Sold to hospitals.', "Used at the nurses' station.", 'Priced per bed.'],
        'titleLine': "Sold to hospitals. Used at the nurses' station. Priced per bed.",
        'ai': 'AI-generated footage',
        'note': 'AI-generated footage · proposed prices · Music: "Arabic Epic" by Alec_Koff (Pixabay)',
        'cells': {
            1: dict(block='Customer segments', q='Who pays? Who uses it?',
                    st=[('The Ministry of Health pays.', 'Through EHS first, then private hospitals.', []),
                        ('Charge nurses use it.', 'With bed managers · first: the 4 MoH hospitals above 90% occupancy.', ['data'])],
                    card=('MoH pays · nurses use it', 'First: 4 MoH hospitals above 90% occupancy')),
            2: dict(block='Value proposition', q='Why would they choose you?',
                    st=[('Gaps found while they can still be filled.', 'Beds and nurses needed per shift · built on Jordanian Nursing Council ratios.', ['std']),
                        ('33% fewer extra shifts', 'About the same transfers avoided.', ['sim'])],
                    card=('Beds and nurses needed per shift', '33% fewer extra shifts (simulation, P50)')),
            3: dict(block='Channels', q='How do you reach hospitals?',
                    st=[('Through EHS: pilot → contract.', 'Later: direct sales to private hospitals and their association; next, the GCC.', [])],
                    card=('EHS: pilot → contract', 'Then private hospitals direct, then the GCC')),
            4: dict(block='Customer relationships', q='How do you earn their trust?',
                    st=[('A 90-day pilot, free to the hospital.', 'Grant-funded · training for charge nurses and bed managers.', []),
                        ('Sealed targets, set up front.', 'Met at go/no-go (5/2027): annual contract. If not, we stop and publish.', [])],
                    card=('90-day pilot, free (grant)', 'Sealed targets: contract, or we stop and publish')),
            5: dict(block='Revenue streams', q='How much?',
                    st=[('JOD 3 per bed per month.', 'Every bed in the hospital · one-time setup: JOD 1,500.', ['proposed']),
                        ('A 200-bed hospital: JOD 7,200 a year.', 'JOD 3 × 200 beds × 12 months', []),
                        ('Break-even: about 7 hospitals.', 'About 1,230 beds · all MoH + private beds (6,059 + 5,648): about JOD 421,000 a year.', ['data'])],
                    card=('JOD 3 per bed per month', 'Break-even: about 7 hospitals (proposed prices)')),
            6: dict(block='Key resources', q='What do you build on?',
                    st=[('A forecasting engine, wired over HL7.', 'Hakeem or any HL7 hospital system · a validation protocol tested on 88–92 NHS England trusts.', ['tested'])],
                    card=('Forecasting engine + HL7 (Hakeem)', 'Validation tested on 88–92 NHS England trusts')),
            7: dict(block='Key activities', q='What do you do every day?',
                    st=[('Forecast daily. Measure our accuracy.', 'Integrate and set up each hospital · tune the model per unit · sell to MoH and private hospitals.', [])],
                    card=('Daily forecasts, accuracy measured', 'Integration · tuning per unit · sales')),
            8: dict(block='Key partners', q="Who's with you?",
                    st=[('EHS · MoH Digital Health Centre · Private Hospitals Association', 'Standards: Jordanian Nursing Council · also Hakeem Academy and ZINC', ['target', 'std'], 44)],
                    card=('EHS · MoH Digital Health · private hospitals', 'Targets · standards: Jordanian Nursing Council')),
            9: dict(block='Cost structure', q='What does it cost you?',
                    st=[('About JOD 44,000 a year.', 'Team of 3 at JOD 41,130 incl. social security · hosting and accounting: JOD 3,000 · the pilot: JOD 15,000 for 90 days (grant).', ['plan'])],
                    card=('About JOD 44,000 a year', 'Pilot: JOD 15,000 for 90 days (grant)')),
        },
    },
}


def keep(s):
    """No line break between an amount and its currency, or across an arrow (as in the canvas film)."""
    if not s:
        return s
    s = re.sub(r'JOD (\d)', 'JOD\u00a0\\1', s)
    s = re.sub(r'(\d[\d,]*) (دينار|دنانير)', '\\1\u00a0\\2', s)
    s = re.sub(r' (→|←) ', '\u00a0\\1\u00a0', s)
    return s.replace(' and ZINC', ' and\u00a0ZINC').replace('و ZINC', 'و\u00a0ZINC')


def music():
    """Track C from film bar 0 (track bar -22) to film bar 26 (track bar +4), then the track's own ending from bar +26:
    an equal-power cross-fade of XF seconds centred on the two downbeats. Returns the film time of the jump and the
    music's length (s)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(TRACK), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    s = lambda t: int(round(t * SR))
    j_out, j_in, h = D0 + JUMP_FROM * BAR, D0 + JUMP_TO * BAR, XF / 2
    a = y[s(T0):s(j_out + h)].copy()
    b = y[s(j_in - h):].copy()
    n = s(XF)
    k = np.linspace(0, np.pi / 2, n)
    a[-n:] *= np.cos(k)[:, None]
    b[:n] *= np.sin(k)[:, None]
    out = np.concatenate([a[:-n], a[-n:] + b[:n], b[n:]])
    out[:s(0.03)] *= np.linspace(0, 1, s(0.03))[:, None]
    out[-s(0.4):] *= np.linspace(1, 0, s(0.4))[:, None]          # the tail is already near silence; no click at the end
    sf.write(str(PUB / 'audio' / 'round-music.wav'), out.astype(np.float32), SR, subtype='PCM_16')
    return j_out - T0, len(out) / SR


def build(lang, jump_s, music_s):
    T = TEXT[lang]
    C = CHIP[lang]
    beat = round(P * FPS)
    beds = []
    for n, (v0, v1, sv) in SCHEDULE.items():
        c = T['cells'][n]
        st = []
        for k, (v, s) in enumerate(zip(sv, c['st'])):
            big, line, chips, size = (list(s) + [None])[:4]
            st.append({'at': fr(v) + (beat if k == 0 else 0), 'big': keep(big), 'line': keep(line),
                       'chips': [{'text': C[x][0], 'kind': C[x][1]} for x in chips], **({'size': size} if size else {})})
        rate = RATE.get(n, 1.0)
        beds.append({'n': n, 'icon': ICONS[n], 'block': c['block'], 'q': c['q'], 'open': fr(v0), 'close': fr(v1), 'st': st,
                     'card': {'head': keep(c['card'][0]), 'sub': keep(c['card'][1])},
                     'clip': {'file': f'video/canvas-{CLIP[n]}.mp4', 'rate': rate,
                              'loop': int(round(frames(PUB / 'video' / f'canvas-{CLIP[n]}.mp4') / rate)),
                              **({'flip': True} if lang in MIRROR.get(n, ()) else {})}})
    hit = int(round(jump_s * FPS))
    total = int(round(music_s * FPS)) + 12
    sfx = [[fr(1) - beat, 'sfx/swish-1.wav', 0.12, 10]]                                  # the plan finishes drawing
    sfx += [[fr(0) + 2 * beat * k + beat, 'intro-fx/ecg-beep.wav', 0.12, 16] for k in range(6)]   # the ward's monitors
    sfx += [[fr(OPEN_LINES[2]), 'intro-fx/hit.wav', 0.3, 79]]
    sfx += [[fr(FLIP) + 3 * k, 'intro-fx/tick.wav', 0.16, 4] for k in range(9)]           # the tags flip
    for i, b in enumerate(beds):
        sfx += [[b['open'], 'intro-fx/ecg-beep.wav', 0.42, 16], [b['open'] - 6, f'sfx/swish-{i % 3 + 1}.wav', 0.13, 10]]
        sfx += [[s['at'], 'intro-fx/pop.wav', 0.24, 5] for s in b['st'][1:]]
    sfx += [[fr(STATION), 'intro-fx/ecg-beep.wav', 0.3, 16], [fr(STATION) + 2 * beat, 'intro-fx/heart.wav', 0.5, 29],
            [fr(DROP), 'intro-fx/boom.wav', 0.5, 60], [fr(DROP), 'intro-fx/hit.wav', 0.42, 79], [fr(DROP), 'intro-fx/sub.wav', 0.42, 73],
            [fr(TITLE_AT[1]), 'intro-fx/hit.wav', 0.2, 79], [fr(TITLE_AT[2]), 'intro-fx/hit.wav', 0.24, 79],
            [hit, 'intro-fx/sub.wav', 0.3, 73]]
    tl = {
        'lang': lang, 'fps': FPS, 'total': total,
        'music': {'file': 'audio/round-music.wav', 'drop': fr(DROP), 'hit': hit, 'bpm': BPM,
                  'downbeats': [fr(v) for v in range(0, 27)], 'beat': P * FPS},
        'open': {'lines': [{'at': fr(v), 'text': t} for v, t in zip(OPEN_LINES, T['open'])], 'flip': fr(FLIP), 'round': fr(4)},
        'bed': T['bed'], 'beds': beds,
        'station': {'at': fr(STATION), 'lines': T['station'], 'tag': T['stationTag']},
        'drop': fr(DROP), 'title': [{'at': fr(v), 'text': t} for v, t in zip(TITLE_AT, T['title'])],
        'titleLine': T['titleLine'], 'settle': fr(SETTLE), 'header': T['header'],
        'ai': T['ai'], 'note': T['note'], 'sfx': sorted(sfx),
    }
    (FILM / 'src' / f'round-{lang}.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')
    return tl


if __name__ == '__main__':
    jump, length = music()
    for lang in ('ar', 'en'):
        t = build(lang, jump, length)
        print(lang, 'total', t['total'], f"frames ({t['total'] / FPS:.2f} s)", 'drop', t['drop'], 'hit', t['music']['hit'])
    print(f'music {length:.3f} s: track {T0:.3f}-{D0 + JUMP_FROM * BAR:.3f} s, then from {D0 + JUMP_TO * BAR:.3f} s; jump at film {jump:.3f} s')
