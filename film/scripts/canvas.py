"""The business model canvas film (Wed 2/12, about 22:30). The user asked for a video that explains the business model
canvas «بطريقة كثير جديدة»; of three ideas they got the first, «الكانفس الحي», and sent the canvas itself
(Tebyan-Business-Model-Canvas.pdf). Then: «i need only for the bussines model», so no product screens: every shot is
about the model.

- One sound for the pitch's films: music A («Epic Trailer» by The_Mountain, 110 BPM), from four bars before its build
  to two bars after its drop, then a dead stop, as the intro ends.
- The opening: a heartbeat line in the dark, «9 أسئلة لازم يجاوبها أي مشروع. هاي أجوبتنا.», and the line draws the
  canvas: the nine cards of the PDF, in its layout (mirrored in Arabic, so card 1 is on the right).
- Then each card in the PDF's order, on the music's downbeats: the heartbeat reaches it, it lights up and opens to the
  full frame as a live shot, with the judge's question («مين بيدفع؟») and the canvas's answer in one or two lines; then
  it closes back into its place on the canvas, still playing. The value proposition gets the build's first phrase.
- The music's silence before the drop: the whole canvas, alive. The drop: «بينباع للمستشفيات. بينستخدم عند محطة
  التمريض. وسعره… بالسرير.» (the PDF's title), which settles into the header; two bars later the music stops dead and
  the canvas holds for the presenter.
- Every number and qualifier is the PDF's: proposed prices, simulation P50, targets, our plan, grant. The footage is
  AI-generated (Veo 3.1 on the user's OpenRouter credit, and the intro's ICU clip from Gemini) and the frame says so.

python -I -X utf8 film/scripts/canvas.py writes:
  film/public/audio/canvas-music.wav   the music, cut to the film (dead stop baked in)
  film/public/video/canvas-<clip>.mp4  each clip graded (the intro's grade) and made into a seamless loop
  film/src/canvas-<lang>.json          the timeline, in frames at 30 fps (src/Canvas.tsx renders it)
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
MUS = json.loads((FILM / 'scripts' / 'music-v2.json').read_text(encoding='utf-8'))
M = MUS['tracks']['A']
P = 60 / M['bpm']
BAR = 4 * P
DOWN0 = M['drop'] + M.get('beatPhase', 0.0)   # the drop's downbeat, track seconds
BED_END = DOWN0 - 17 * BAR                    # the build's first downbeat (its phrases start every four bars)
T0 = BED_END - 4 * BAR                         # the film's frame 0: four bars of the track's quiet opening first
DROP_GAIN_DB = 2.0                             # the music from the drop on, as in the intro
HOLD = 75                                      # frames held after the dead stop, for the presenter


def fr(v):
    """Frame of video bar v (bar 0 = frame 0; bar 4 = the build, bar 21 = the drop)."""
    return int(round(v * BAR * FPS))


# The cards, in the PDF's order: bars (from, to) and the bars where each statement lands. The build's phrases start
# on bars 4, 8, 12 and 16: the value proposition on the first, the channels on the second, the revenue's 7,200 on the
# third, the activities on the fourth. Bar 20 is the music's silence, bar 21 the drop.
SCHEDULE = {1: (2, 4, [2, 3]), 2: (4, 8, [4, 5.5, 6.5]), 3: (8, 9, [8]), 4: (9, 11, [9, 10]), 5: (11, 14, [11, 12, 13]),
            6: (14, 16, [14, 15]), 7: (16, 17, [16]), 8: (17, 18, [17]), 9: (18, 20, [18, 19])}
BREATH, DROP, SETTLE, STOP = 20, 21, 22.5, 23
TITLE_AT = [21, 21.5, 22]

# The footage of each card: the source, where its loop starts (s), the cross-fade that closes the loop (s), the speed
# in the card's open shot, the focus of the crop in a card (x, y), the languages it is mirrored in (its subject sits
# where that language's words go), and moving blurs over the signs the model drew (source pixels, 1280x720:
# box w, h and the box centre at times t).
SRC = FILM / 'assets' / 'canvas' / 'footage'
CLIPS = {
    1: dict(key='station', src=SRC / 'f1-station' / 'veo-f1-station.mp4', start=1.0, xf=1.0, rate=1.0, focus=(0.66, 0.4), mirror={'ar'}),
    2: dict(key='icu', src=FILM / 'assets' / 'intro' / 'footage' / 'd' / 'gemini-d.mp4', start=1.0, xf=1.0, rate=1.0, focus=(0.6, 0.5), mirror={'ar'}),
    3: dict(key='hospital', src=SRC / 'f3-hospital' / 'veo-f3-hospital.mp4', start=1.0, xf=1.0, rate=0.8, focus=(0.5, 0.45), mirror=set(),
            blur=[(210, 60, [(0.0, 408, 133), (1.2, 390, 122), (2.4, 375, 104), (3.6, 340, 90), (4.8, 318, 64), (6.0, 288, 38)]),
                  (240, 64, [(0.0, 630, 396), (1.2, 630, 402), (2.4, 625, 405), (3.6, 628, 415), (4.8, 612, 425), (6.0, 615, 450)]),
                  # the made-up lettering on the facade above the entrance (found in the review stills)
                  (170, 28, [(0.0, 647, 331), (2.4, 647, 330), (3.6, 655, 329), (4.8, 655, 328), (6.0, 640, 329)])]),
    4: dict(key='training', src=SRC / 'f4-training' / 'veo-f4-training.mp4', start=1.4, xf=0.9, rate=1.0, focus=(0.5, 0.45), mirror=set()),
    5: dict(key='beds', src=SRC / 'f5-beds' / 'veo-f5-beds.mp4', start=1.0, xf=1.0, rate=0.62, focus=(0.45, 0.6), mirror=set()),
    6: dict(key='servers', src=SRC / 'f6-servers' / 'veo-f6-servers.mp4', start=1.0, xf=1.0, rate=0.9, focus=(0.6, 0.5), mirror={'en'}),
    7: dict(key='setup', src=SRC / 'f7-setup' / 'veo-f7-setup.mp4', start=1.0, xf=1.0, rate=1.0, focus=(0.62, 0.55), mirror={'ar'}),
    8: dict(key='partners', src=SRC / 'f8-partners' / 'veo-f8-partners.mp4', start=1.0, xf=1.0, rate=1.0, focus=(0.5, 0.5), mirror=set()),
    9: dict(key='desk', src=SRC / 'f9-desk' / 'veo-f9-desk.mp4', start=1.0, xf=1.0, rate=1.0, focus=(0.5, 0.55), mirror={'en'}),
}
GRADE = ('fps=30,scale=1920:1080:flags=lanczos,unsharp=5:5:0.45:5:5:0,eq=contrast=1.06:saturation=0.86:gamma=0.97,'
         'colorbalance=rs=-0.03:bs=0.04:rh=0.02:bh=-0.03,vignette=angle=PI/5,noise=alls=5:allf=t,format=yuv420p')   # the intro's

ICONS = {1: 'target', 2: 'gem', 3: 'share', 4: 'people', 5: 'chart', 6: 'layers', 7: 'gear', 8: 'link', 9: 'stack'}

# Every number and qualifier below is the PDF's.
TEXT = {
    'ar': {
        'open': ['9 أسئلة لازم يجاوبها أي مشروع.', 'هاي أجوبتنا.'],
        'header': {'label': 'نموذج العمل التجاري', 'sub': 'BUSINESS MODEL CANVAS'},
        'title': ['بينباع للمستشفيات.', 'بينستخدم عند محطة التمريض.', 'وسعره… بالسرير.'],
        'titleLine': 'بينباع للمستشفيات. بينستخدم عند محطة التمريض. وسعره بالسرير.',
        'ai': 'فيديو مولّد بالذكاء الاصطناعي',
        'note': 'المشاهد مولّدة بالذكاء الاصطناعي · الأسعار مقترحة · موسيقى: ⁨Epic Trailer · The_Mountain · Pixabay⁩',
        'cells': {
            1: dict(block='شرائح العملاء', q='مين بيدفع؟ ومين بيستخدم؟',
                    st=[('وزارة الصحة بتدفع.', 'عبر EHS أول، وبعدها المستشفيات الخاصة.'),
                        ('ومشرفو التمريض بيستخدموه.', 'ومعهم إدارة الأسرّة · البداية: 4 مستشفيات حكومية إشغالها فوق 90% (2024)')],
                    card=('الوزارة بتدفع · التمريض بيستخدم', 'البداية: 4 مستشفيات فوق 90% إشغال')),
            2: dict(block='القيمة المقدّمة', q='ليش يختاروكم؟',
                    st=[('كم سرير وكم ممرّض… لكل شفت.', 'العناية المركزة والأجنحة اليوم، وباقي الأقسام بعد التجربة.'),
                        ('الفجوة بتبيّن… وهي لسّا بتنسدّ.', 'ومبني على نسب المجلس التمريضي الأردني.'),
                        ('33% شفتات إضافية أقل', 'مع تجنّب نفس التحويلات تقريباً.', 'محاكاة، P50')],
                    card=('كم سرير وممرّض لكل شفت', '33% شفتات إضافية أقل (محاكاة، P50)')),
            3: dict(block='القنوات', q='كيف بتوصلوا للمستشفيات؟',
                    st=[('عبر EHS: تجربة ← عقد.', 'بعدها بيع مباشر للمستشفيات الخاصة وجمعيتها، ثم الخليج.')],
                    card=('EHS: تجربة ← عقد', 'بعدها الخاص مباشرة، ثم الخليج')),
            4: dict(block='العلاقة مع العملاء', q='كيف بتكسبوا ثقتهم؟',
                    st=[('تجربة 90 يوم… مجاناً للمستشفى.', 'ممولة بمنحة · وتدريب لمشرفي التمريض وإدارة الأسرّة.'),
                        ('أهداف مختومة من الأول.', 'تحقّقت عند قرار 5/2027؟ عقد سنوي. ما تحقّقت؟ بنوقف وبننشر.')],
                    card=('تجربة 90 يوم مجانية (منحة)', 'أهداف مختومة: عقد، أو بنوقف وبننشر')),
            5: dict(block='مصادر الإيرادات', q='قدّيش السعر؟', tag='أسعار مقترحة',
                    st=[('3 دنانير للسرير بالشهر.', 'على كل سرير بالمستشفى · وتأسيس 1,500 دينار مرة وحدة.'),
                        ('مستشفى 200 سرير = 7,200 دينار بالسنة.', '3 دنانير × 200 سرير × 12 شهر'),
                        ('التعادل: حوالي 7 مستشفيات.', 'حوالي 1,230 سرير · وكل أسرّة الوزارة والخاص (6,059 + 5,648): حوالي 421,000 دينار بالسنة.')],
                    card=('3 دنانير للسرير بالشهر', 'التعادل: حوالي 7 مستشفيات (أسعار مقترحة)')),
            6: dict(block='الموارد الرئيسية', q='على شو معتمدين؟',
                    st=[('محرّك تنبؤ… وربط HL7.', 'العناية والأجنحة اليوم، وأي قسم بعدين · مع حكيم أو أي نظام مستشفى بـHL7.'),
                        ('بروتوكول تحقّق مجرّب.', 'على 88–92 مؤسسة (trust) في NHS إنجلترا · والفريق: ذكاء اصطناعي، ربط حكيم، أنظمة.')],
                    card=('محرّك تنبؤ + ربط HL7 (حكيم)', 'تحقّق مجرّب على 88–92 trust في NHS إنجلترا')),
            7: dict(block='الأنشطة الرئيسية', q='شو بتعملوا كل يوم؟',
                    st=[('بنتنبأ كل يوم… وبنقيس دقتنا.', 'ربط وتجهيز كل مستشفى · ضبط النموذج لكل قسم · البيع للوزارة والخاص.')],
                    card=('تنبؤ يومي وقياس دقته', 'ربط وتجهيز · ضبط لكل قسم · مبيعات')),
            8: dict(block='الشركاء الرئيسيون', q='مين معكم؟', tag='مستهدفين',
                    st=[('EHS · مركز الصحة الرقمية · جمعية المستشفيات الخاصة', 'المعايير: المجلس التمريضي الأردني · وكمان أكاديمية حكيم و ZINC', None, 84)],
                    card=('EHS · الصحة الرقمية · المستشفيات الخاصة', 'مستهدفين · المعايير: المجلس التمريضي')),
            9: dict(block='هيكل التكاليف', q='شو بيكلّفكم؟', tag='خطتنا',
                    st=[('حوالي 44,000 دينار بالسنة.', 'فريق من 3 بـ41,130 دينار شامل الضمان · استضافة ومحاسبة: 3,000 دينار.'),
                        ('والتجربة: 15,000 دينار.', '90 يوم · ممولة بمنحة.')],
                    card=('حوالي 44,000 دينار بالسنة', 'التجربة: 15,000 دينار لـ90 يوم (منحة)')),
        },
    },
    'en': {
        'open': ['Nine questions every business must answer.', 'Here are ours.'],
        'header': {'label': 'BUSINESS MODEL CANVAS', 'sub': ''},
        'title': ['Sold to hospitals.', "Used at the nurses' station.", 'Priced per bed.'],
        'titleLine': "Sold to hospitals. Used at the nurses' station. Priced per bed.",
        'ai': 'AI-generated footage',
        'note': 'AI-generated footage · proposed prices · Music: "Epic Trailer" by The_Mountain (Pixabay)',
        'cells': {
            1: dict(block='Customer segments', q='Who pays? Who uses it?',
                    st=[('The Ministry of Health pays.', 'Through EHS first, then private hospitals.'),
                        ('Charge nurses use it.', 'With bed managers · first: the 4 MoH hospitals above 90% occupancy (2024).')],
                    card=('MoH pays · nurses use it', 'First: 4 MoH hospitals above 90% occupancy')),
            2: dict(block='Value proposition', q='Why would they choose you?',
                    st=[('Beds and nurses needed, every shift.', 'ICU and wards today; other units after the pilot.'),
                        ('Gaps found while they can still be filled.', 'Built on Jordanian Nursing Council ratios.'),
                        ('33% fewer extra shifts', 'About the same transfers avoided.', 'simulation, P50')],
                    card=('Beds and nurses needed per shift', '33% fewer extra shifts (simulation, P50)')),
            3: dict(block='Channels', q='How do you reach hospitals?',
                    st=[('Through EHS: pilot → contract.', 'Later: direct sales to private hospitals and their association; next, the GCC.')],
                    card=('EHS: pilot → contract', 'Then private hospitals direct, then the GCC')),
            4: dict(block='Customer relationships', q='How do you earn their trust?',
                    st=[('A 90-day pilot, free to the hospital.', 'Grant-funded · training for charge nurses and bed managers.'),
                        ('Sealed targets, set up front.', 'Met at go/no-go (5/2027): annual contract. If not, we stop and publish.')],
                    card=('90-day pilot, free (grant)', 'Sealed targets: contract, or we stop and publish')),
            5: dict(block='Revenue streams', q='How much?', tag='proposed prices',
                    st=[('JOD 3 per bed per month.', 'Every bed in the hospital · one-time setup: JOD 1,500.'),
                        ('A 200-bed hospital: JOD 7,200 a year.', 'JOD 3 × 200 beds × 12 months'),
                        ('Break-even: about 7 hospitals.', 'About 1,230 beds · all MoH + private beds (6,059 + 5,648): about JOD 421,000 a year.')],
                    card=('JOD 3 per bed per month', 'Break-even: about 7 hospitals (proposed prices)')),
            6: dict(block='Key resources', q='What do you build on?',
                    st=[('A forecasting engine, wired over HL7.', 'ICU and wards today, any unit next · Hakeem or any HL7 hospital system.'),
                        ('A validation protocol, already tested.', 'On 88–92 NHS England trusts · team: AI, Hakeem integration, systems.')],
                    card=('Forecasting engine + HL7 (Hakeem)', 'Validation tested on 88–92 NHS England trusts')),
            7: dict(block='Key activities', q='What do you do every day?',
                    st=[('Forecast daily. Measure our accuracy.', 'Integrate and set up each hospital · tune the model per unit · sell to MoH and private hospitals.')],
                    card=('Daily forecasts, accuracy measured', 'Integration · tuning per unit · sales')),
            8: dict(block='Key partners', q="Who's with you?", tag='targets',
                    st=[('EHS · MoH Digital Health Centre · Private Hospitals Association', 'Standards: Jordanian Nursing Council · also Hakeem Academy and ZINC', None, 78)],
                    card=('EHS · MoH Digital Health · private hospitals', 'Targets · standards: Jordanian Nursing Council')),
            9: dict(block='Cost structure', q='What does it cost you?', tag='our plan',
                    st=[('About JOD 44,000 a year.', 'Team of 3 at JOD 41,130 incl. social security · hosting and accounting: JOD 3,000.'),
                        ('The pilot: JOD 15,000.', '90 days · grant-funded.')],
                    card=('About JOD 44,000 a year', 'Pilot: JOD 15,000 for 90 days (grant)')),
        },
    },
}


def lerp_expr(keys, i):
    """A piecewise-linear ffmpeg expression in t through keys [(t, a, b), ...] (component i)."""
    expr = str(keys[-1][i])
    for (t0, *v0), (t1, *v1) in reversed(list(zip(keys, keys[1:]))):
        a, b = v0[i - 1], v1[i - 1]
        expr = f'if(lt(t,{t1}),{a}+({b}-{a})*(t-{t0})/{t1 - t0},{expr})'
    return expr


def clips():
    """Each card's clip, blurred where the model drew signs, graded and made into a seamless loop: from `start` to the
    end, with its last `xf` seconds cross-faded into the `xf` seconds before `start` (done again only when the source
    or the recipe changes). Returns per card its file and its loop length in frames."""
    out = {}
    for n, c in CLIPS.items():
        dst, tag = PUB / 'video' / f"canvas-{c['key']}.mp4", PUB / 'video' / f"canvas-{c['key']}.grade"
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(c['src'])],
                                   capture_output=True, text=True, check=True).stdout)
        s, xf = c['start'], c['xf']
        assert xf <= s, f"{c['key']}: the loop's cross-fade needs xf <= start"
        pre = '[0:v]'
        chain = []
        for k, (w, h, keys) in enumerate(c.get('blur', [])):
            x = f"({lerp_expr(keys, 1)})-{w // 2}"
            y = f"({lerp_expr(keys, 2)})-{h // 2}"
            # boxblur's radius must fit the box (chroma planes are half size), so a thin box gets a smaller chroma radius
            lr = min(14, min(w, h) // 2)
            cr = min(lr, min(w, h) // 4)
            chain.append(f"{pre}split[m{k}][c{k}];[c{k}]crop={w}:{h}:'{x}':'{y}',boxblur={lr}:2:{cr}:2[b{k}];[m{k}][b{k}]overlay='{x}':'{y}'[v{k}]")
            pre = f'[v{k}]'
        # the loop: A = [start, end] and B = [start - xf, start]; A's last xf seconds fade into B, whose end is A's start
        chain.append(f"{pre}{GRADE},split[g1][g2];[g1]trim=start={s}:end={dur},setpts=PTS-STARTPTS[a];"
                     f"[g2]trim=start={s - xf}:end={s},setpts=PTS-STARTPTS[b];[a][b]xfade=transition=fade:duration={xf}:offset={dur - s - xf},format=yuv420p[out]")
        recipe = ';'.join(chain)
        if not (dst.exists() and tag.exists() and tag.read_text(encoding='utf-8') == recipe and dst.stat().st_mtime > c['src'].stat().st_mtime):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(c['src']), '-filter_complex', recipe, '-map', '[out]', '-an', '-c:v', 'libx264',
                            '-preset', 'medium', '-crf', '17', '-g', '15', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(dst)], check=True)
            tag.write_text(recipe, encoding='utf-8')
        n_fr = int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames',
                                   '-of', 'csv=p=0', str(dst)], capture_output=True, text=True, check=True).stdout.strip().strip(','))
        out[n] = {'file': f'video/{dst.name}', 'frames': n_fr}
    return out


def music():
    """The music from T0, +2 dB from the drop, and a dead stop two frames after the second downbeat past the drop."""
    y, sr = sf.read(str(PUB / 'audio' / 'music-v2-mix.wav'), always_2d=True)
    assert sr == SR
    stop_s = (fr(STOP) + 2) / FPS
    a = int(round(T0 * SR))
    seg = y[a:a + int(round(stop_s * SR))].astype(np.float64)
    j = int(round((M['drop'] - 0.01 - T0) * SR))
    g = np.ones(len(seg))
    g[j:j + int(0.01 * SR)] = np.linspace(1, 10 ** (DROP_GAIN_DB / 20), int(0.01 * SR))
    g[j + int(0.01 * SR):] = 10 ** (DROP_GAIN_DB / 20)
    g[:int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
    g[-int(0.012 * SR):] *= np.linspace(1, 0, int(0.012 * SR))
    seg *= g[:, None]
    sf.write(str(PUB / 'audio' / 'canvas-music.wav'), seg.astype(np.float32), SR, subtype='PCM_16')
    return stop_s


def keep(s):
    """No line break between an amount and its currency, or across an arrow (a review still had «JOD» end a line and
    «7,200» start the next)."""
    if not s:
        return s
    s = re.sub(r'JOD (\d)', 'JOD\u00a0\\1', s)
    s = re.sub(r'(\d[\d,]*) (دينار|دنانير)', '\\1\u00a0\\2', s)
    s = re.sub(r' (→|←) ', '\u00a0\\1\u00a0', s)
    return s.replace(' and ZINC', ' and\u00a0ZINC').replace('و ZINC', 'و\u00a0ZINC')


def build(lang, clip):
    T = TEXT[lang]
    cells = []
    for n, (v0, v1, sv) in SCHEDULE.items():
        c = T['cells'][n]
        st = []
        for k, (v, s) in enumerate(zip(sv, c['st'])):
            big, line, tag, size = (list(s) + [None, None])[:4]
            # the first statement lands a beat after the card lights up; the others on their own downbeats
            st.append({'at': fr(v) + (round(P * FPS) if k == 0 else 0), 'big': keep(big), 'line': keep(line), **({'tag': tag} if tag else {}),
                       **({'size': size} if size else {})})
        cl = CLIPS[n]
        cells.append({'n': n, 'icon': ICONS[n], 'block': c['block'], 'q': c['q'], 'open': fr(v0), 'close': fr(v1), 'st': st,
                      **({'tag': c['tag']} if c.get('tag') else {}), 'card': {'head': keep(c['card'][0]), 'sub': keep(c['card'][1])},
                      'clip': {'file': clip[n]['file'], 'loop': int(round(clip[n]['frames'] / cl['rate'])), 'rate': cl['rate'],
                               'focus': [round(1 - cl['focus'][0], 3) if lang in cl['mirror'] else cl['focus'][0], cl['focus'][1]],
                               **({'flip': True} if lang in cl['mirror'] else {})}})
    beat = round(P * FPS)
    sfx = [[0, 'intro-fx/heart.wav', 0.3, 29], [beat, 'intro-fx/ecg-beep.wav', 0.5, 16], [3 * beat, 'intro-fx/ecg-beep.wav', 0.5, 16]]
    sfx += [[fr(1) + 4 * k, 'intro-fx/tick.wav', 0.16, 4] for k in range(9)]
    for i, c in enumerate(cells):
        sfx += [[c['open'], 'intro-fx/ecg-beep.wav', 0.5, 16], [c['open'], f'sfx/swish-{i % 3 + 1}.wav', 0.14, 10]]
        sfx += [[s['at'], 'intro-fx/pop.wav', 0.26, 5] for s in c['st'][1:]]
    sfx += [[fr(BREATH) + 18, 'intro-fx/heart.wav', 0.55, 29],
            [fr(DROP), 'intro-fx/boom.wav', 0.5, 60], [fr(DROP), 'intro-fx/hit.wav', 0.45, 79], [fr(DROP), 'intro-fx/sub.wav', 0.45, 73],
            [fr(TITLE_AT[1]), 'intro-fx/hit.wav', 0.22, 79], [fr(TITLE_AT[2]), 'intro-fx/hit.wav', 0.26, 79],
            [fr(STOP) + 2, 'intro-fx/boom-stop.wav', 0.45, 40], [fr(STOP) + 2, 'intro-fx/hit-stop.wav', 0.3, 40]]
    tl = {
        'lang': lang, 'fps': FPS, 'total': fr(STOP) + 2 + HOLD,
        'music': {'file': 'audio/canvas-music.wav', 'stop': fr(STOP) + 2, 'drop': fr(DROP), 'bpm': M['bpm'],
                  'downbeats': [fr(v) for v in range(0, STOP + 1)]},
        'open': {'end': fr(2), 'draw': fr(1), 'lines': [{'at': beat, 'text': T['open'][0]}, {'at': 3 * beat, 'text': T['open'][1]}],
                 'spikes': [beat, 3 * beat]},
        'header': T['header'], 'cells': cells,
        'breath': fr(BREATH), 'drop': fr(DROP), 'title': [{'at': fr(v), 'text': t} for v, t in zip(TITLE_AT, T['title'])],
        'titleLine': T['titleLine'], 'settle': fr(SETTLE), 'stop': fr(STOP) + 2,
        'ai': T['ai'], 'note': T['note'], 'sfx': sorted(sfx),
    }
    (FILM / 'src' / f'canvas-{lang}.json').write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding='utf-8')
    return tl


if __name__ == '__main__':
    CLIP = clips()
    stop = music()
    for lang in ('ar', 'en'):
        t = build(lang, CLIP)
        print(lang, 'total', t['total'], 'frames', f"({t['total'] / FPS:.2f} s)", 'drop', t['drop'], 'stop', t['stop'])
    print('music', f'{stop:.3f} s from track {T0:.3f} s; clips', {n: c['frames'] for n, c in CLIP.items()})
