"""Film v2 narration: cut the Gemini TTS takes into lines, treat the voice, build the radio call, and write
film/assets/vo2/vo.json (the timings the edit reads).

python -X utf8 film/scripts/vo2.py

Inputs (film/assets/vo2/): <lang>-vo-<TAKE>.wav and <lang>-call-take1.wav (Google AI Studio, Gemini 3.8 Flash TTS,
voices Arlo and Daro), with their .words.json (faster-whisper large-v3 word timings, a blind transcript). TAKE is the
narration take in use: take2-hype (Wed 2/12 evening: the same script, read with promo-trailer energy at the user's
request); take1 is the calmer first read.
Outputs: film/public/assets/vo2/<lang>/NN.wav (48 kHz mono, one per line), film/public/audio/radio-<lang>.wav (the
call through a two-way radio), film/assets/vo2/vo.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
FILM = HERE.parent
ROOT = FILM.parent
SRC = FILM / 'assets' / 'vo2'
PUB = FILM / 'public'
SR = 48000
TAKE = 'take2-hype'   # the narration take: 'take2-hype' (energetic) or 'take1' (calm)

SCRIPT = {
    'ar': [
        ('01', 'كل ليلة، العناية المركزة بتسأل نفس السؤال:', 'كل'),
        ('02', 'الممرضين اللي على الجدول… بيكفّوا؟', 'الممرضين'),
        ('03', 'تبيان ما بيعطيك رقم واحد. بيجرّب ألفين ليلة محتملة.', 'تبيان'),
        ('04', 'الصبح: خطر النقص اثناعش بالمية.', 'الصبح'),
        ('05', 'بعدين بيجي نداء من الإسعاف… وبيطلع منه أعداد بس. لا أسماء، ولا صوت.', 'بعدين'),
        ('06', 'وبثواني… الخطر بيقفز لواحد وثلاثين بالمية!', 'وبثواني'),
        ('07', 'وتبيان بيحكيلك ليش.', 'وتبيان'),
        ('08', 'العناية بتطلب ممرض تاسع… وإدارة التمريض بتوافق.', 'العناية'),
        ('09', 'والخطر بينزل لتسعة بالمية.', 'والخطر'),
        ('10', 'ما في سرير؟ بيقترح نقل لمستشفى عنده مكان… وولا إشي بيصير بلا موافقة.', 'ما في'),
        ('11', 'وإذا انقطع الخط؟ بيوقف… وما بيخمّن.', 'وإذا'),
        ('12', 'تبيان. أعداد بس. ألفين مستقبل. كل إشارة.', 'تبيان'),
    ],
    'en': [
        ('01', 'Every night, the ICU asks the same question:', 'every night'),
        ('02', 'Is the roster enough?', 'is the'),
        ('03', "Tebyan doesn't give you one number. It runs two thousand possible nights.", 'tevion|tebian|tebyan'),
        ('04', 'This morning: a twelve percent risk of running short.', 'this morning'),
        ('05', 'Then an ambulance calls in… and only counts come through. No names. No voice.', 'then an'),
        ('06', 'In seconds… the risk jumps to thirty-one percent!', 'in seconds'),
        ('07', 'And Tebyan shows you why.', 'and tevion|and tebian|and tebyan'),
        ('08', 'The ICU asks for a ninth nurse… nursing management approves.', 'the icu'),
        ('09', 'And the risk drops to nine percent.', 'and the'),
        ('10', 'No free bed? It proposes a transfer to a hospital with room… and nothing moves without a yes.', 'no free'),
        ('11', 'And if the feed goes down? It stops. It never guesses.', 'and if'),
        ('12', 'Tebyan. Counts only. Two thousand futures. Every signal.', 'tevion|tebian|tebyan'),
    ],
}
CALL_TEXT = {
    'ar': 'مستشفى، هون إسعاف الدفاع المدني. معنا حريق، ستة مصابين: اثنين حالتهم حرجة، ثلاثة متوسطة، وواحد بسيط. واصلين خلال نص ساعة. حوّل.',
    'en': 'Hospital, this is Civil Defence ambulance. We have a fire, six injured: two critical, three moderate, one minor. Arriving in thirty minutes. Over.',
}
# words whose times the edit needs: (key, line, regex on the normalised whisper word)
KEYS = {
    'ar': [('n2000', '03', r'^الفين'), ('n12', '04', r'^(12|اثناعش)'), ('drop', '06', r'^الخطر'), ('n31', '06', r'^(31|لواحد|واحد)'),
           ('ninth', '08', r'^تاسع'), ('mgmt', '08', r'^(وادار|ويدار)'), ('approve', '08', r'^بتوافق'), ('n9', '09', r'^(لتسع|9)'),
           ('bed', '10', r'^سرير'), ('transfer', '10', r'^بيقترح'), ('yes', '10', r'^موافق'), ('stop', '11', r'^بيوقف'), ('guess', '11', r'^بيخمن'),
           ('feed', '11', r'^انقطع')],
    'en': [('n2000', '03', r'^(2000|2|two)$'), ('n12', '04', r'^(12|twelve)'), ('drop', '06', r'^the$'), ('n31', '06', r'^(31|thirty)'),
           ('ninth', '08', r'^ninth'), ('mgmt', '08', r'^nursing'), ('approve', '08', r'^approves'), ('n9', '09', r'^(9|nine)'),
           ('bed', '10', r'^bed'), ('transfer', '10', r'^proposes'), ('yes', '10', r'^yes'), ('stop', '11', r'^stops'), ('guess', '11', r'^guesses'),
           ('feed', '11', r'^feed')],
}
CALL_KEYS = {
    'ar': [('station', r'^اسعاف'), ('fire', r'^حريق'), ('six', r'^ست'), ('red', r'^اثنين'), ('yellow', r'^ثلاث'), ('green', r'^واحد'), ('eta', r'^نص'), ('over', r'^حول')],
    'en': [('station', r'^civil'), ('fire', r'^fire'), ('six', r'^six'), ('red', r'^two'), ('yellow', r'^three'), ('green', r'^one'), ('eta', r'^(30|thirty)'), ('over', r'^over')],
}


def norm(w):
    w = re.sub(r'[ً-ْـ]', '', w)            # tashkeel, tatweel
    w = re.sub(r'[أإآ]', 'ا', w)
    w = re.sub(r'[^\w%]', '', w.lower())
    return w


def ff(*args, capture=False):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *args], capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-2000:])
    return r.stderr if capture else None


def silences(path, db=-38, d=0.2):
    e = ff('-i', str(path), '-af', f'silencedetect=noise={db}dB:d={d}', '-f', 'null', '-', capture=True)
    out = []
    for m in re.finditer(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)', e):
        end, dur = float(m.group(1)), float(m.group(2))
        out.append((round(end - dur, 3), round(end, 3)))
    return out


def loudnorm(src, dst, target=-16.0, extra=''):
    """Voice chain, then two-pass linear loudness normalisation, at 48 kHz."""
    chain = 'highpass=f=75,lowpass=f=11500,acompressor=threshold=-22dB:ratio=2.5:attack=4:release=90:makeup=2,deesser=i=0.35'
    if extra:
        chain = extra
    e = ff('-i', str(src), '-af', chain + f',loudnorm=I={target}:TP=-2:LRA=9:print_format=json', '-f', 'null', '-', capture=True)
    m = json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}', e, re.S).group(0))
    af = chain + (f',loudnorm=I={target}:TP=-2:LRA=9:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:'
                  f'measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true')
    ff('-y', '-i', str(src), '-af', af, '-ar', str(SR), '-ac', '1', '-c:a', 'pcm_s16le', str(dst))


def read_wav(path):
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def write_wav(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s16le', str(path)], input=pcm, check=True)


def refined_words(words, sil):
    """Whisper puts a word's start where the silence before it starts; move it to where the silence ends."""
    out = []
    for w in words:
        s, e = w['s'], w['e']
        for a, b in sil:
            # whisper starts a word where the silence before it starts: the first silence inside the word's span,
            # near its start, is not part of the word (applied once)
            if s - 0.12 <= a <= s + 0.45 and a < e - 0.03 and b > s:
                s = b
                break
        e = max(e, s + 0.05)
        out.append({'w': w['w'], 'n': norm(w['w']), 's': round(s, 3), 'e': round(e, 3)})
    return out


NO_END = {'a', 'an', 'the', 'to', 'for', 'with', 'of', 'in', 'and', 'two', 'twelve', 'thirtyone', 'nine',
          'من', 'على', 'في', 'اللي', 'ما', 'لواحد', 'واحد', 'خطر', 'الفين', 'اثناعش', 'لتسعه', 'لتسعة', 'وثلاثين', 'ممرض'}
PUNCT = r'[،,.…:؟?!]$'


def caption_groups(text, chunks, max_words=5):
    """Script words spread over the line's speech chunks in proportion to their length, cut at punctuation when one
    is near; inside a chunk, phrases at punctuation, long ones split again (never after a function word or inside a
    number), each timed by its share of the chunk's letters."""
    words = text.split()
    total = sum(e - s for s, e in chunks)
    n = len(words)
    bounds = [0]
    acc = 0.0
    for s, e in chunks[:-1]:
        acc += e - s
        k = round(n * acc / total)
        best = k
        for cand in (k, k - 1, k + 1):        # prefer a cut after punctuation
            if 0 < cand < n and re.search(PUNCT, words[cand - 1]):
                best = cand
                break
        bounds.append(max(bounds[-1] + 1, min(n - (len(chunks) - len(bounds)), best)))
    bounds.append(n)
    groups = []
    for i, (s, e) in enumerate(chunks):
        ws = words[bounds[i]:bounds[i + 1]]
        if not ws:
            continue
        phrases, cur = [], []
        for w in ws:
            cur.append(w)
            if re.search(PUNCT, w):
                phrases.append(cur)
                cur = []
        if cur:
            phrases.append(cur)
        pieces = []
        for ph in phrases:
            parts = max(1, -(-len(ph) // max_words))
            cuts = [0]
            for p in range(1, parts):
                k = round(len(ph) * p / parts)
                for cand in (k, k + 1, k - 1, k + 2):
                    if cuts[-1] < cand < len(ph) and norm(ph[cand - 1]) not in NO_END:
                        k = cand
                        break
                cuts.append(k)
            cuts.append(len(ph))
            pieces += [ph[cuts[p]:cuts[p + 1]] for p in range(parts) if ph[cuts[p]:cuts[p + 1]]]
        # merge a one-word piece into its neighbour when the pair still fits
        merged = []
        for pc in pieces:
            if merged and (len(pc) == 1 or len(merged[-1]) == 1) and len(merged[-1]) + len(pc) <= max_words:
                merged[-1] = merged[-1] + pc
            else:
                merged.append(pc)
        letters = [sum(len(w) for w in pc) for pc in merged]
        tot, run = sum(letters), 0
        for pc, L in zip(merged, letters):
            t0 = s + (e - s) * run / tot
            run += L
            t1 = s + (e - s) * run / tot
            groups.append({'from': round(t0, 3), 'to': round(t1, 3), 'text': ' '.join(pc)})
    # a lone word without punctuation (a chunk cut by a dramatic pause: "It … stops.") joins the next piece
    out = []
    for g in groups:
        if out and len(out[-1]['text'].split()) == 1 and not re.search(PUNCT, out[-1]['text'])                 and 1 + len(g['text'].split()) <= max_words:
            out[-1] = {'from': out[-1]['from'], 'to': g['to'], 'text': out[-1]['text'] + ' ' + g['text']}
        else:
            out.append(g)
    return out


def do_vo(lang):
    take = SRC / f'{lang}-vo-{TAKE}.wav'
    words = json.load(open(SRC / f'{lang}-vo-{TAKE}.words.json', encoding='utf-8'))
    sil = silences(take)
    wl = refined_words([w for s in words['segments'] for w in s['words']], sil)
    proc = SRC / f'{lang}-vo-{TAKE}.proc.wav'
    loudnorm(take, proc)
    x = read_wav(proc)
    dur = len(x) / SR
    # the first word of each line, found in order
    idx, starts = 0, []
    for n, text, first in SCRIPT[lang]:
        alts = [[norm(x) for x in a.split()] for a in first.split('|')]   # 'a|b': either spelling the transcript heard
        at = lambda i: any(all(i + j < len(wl) and wl[i + j]['n'].startswith(fx) for j, fx in enumerate(fs)) for fs in alts)
        while idx < len(wl) and not at(idx):
            idx += 1
        if idx >= len(wl):
            raise SystemExit(f'{lang} {n}: first word {first!r} not found')
        starts.append(idx)
        idx += 1
    lines = []
    for i, (n, text, first) in enumerate(SCRIPT[lang]):
        w0 = starts[i]
        w1 = starts[i + 1] if i + 1 < len(starts) else len(wl)
        lw = wl[w0:w1]
        t0 = lw[0]['s']
        nxt = wl[w1]['s'] if w1 < len(wl) else dur
        # the line ends where the silence before the next line starts
        gaps = [a for a, b in sil if a >= lw[-1]['s'] and a <= nxt + 0.01]
        t1 = min(gaps) if gaps else min(nxt, lw[-1]['e'])
        a, b = max(0.0, t0 - 0.05), min(dur, t1 + 0.10, nxt - 0.02 if w1 < len(wl) else dur)
        seg = x[int(a * SR):int(b * SR)].copy()
        fi, fo = int(0.012 * SR), int(0.06 * SR)
        seg[:fi] *= np.linspace(0, 1, fi)
        seg[-fo:] *= np.linspace(1, 0, fo)
        out = PUB / 'assets' / 'vo2' / lang / f'{n}.wav'
        write_wav(out, seg)
        # speech chunks inside the line (relative to the clip's start)
        inner = [(s0, s1) for s0, s1 in sil if s0 > t0 + 0.05 and s1 < t1 - 0.05]
        chunks, cur = [], t0
        for s0, s1 in inner:
            chunks.append((round(cur - a, 3), round(s0 - a, 3)))
            cur = s1
        chunks.append((round(cur - a, 3), round(t1 - a, 3)))
        rel = [{'w': w['w'], 's': round(w['s'] - a, 3), 'e': round(w['e'] - a, 3)} for w in lw]
        lines.append({'lang': lang, 'shot': n, 'text': text, 'file': f'film/public/assets/vo2/{lang}/{n}.wav', 'duration': round(len(seg) / SR, 3),
                      'speech': [round(t0 - a, 3), round(t1 - a, 3)], 'chunks': chunks, 'captions': caption_groups(text, chunks),
                      'words': rel, 'heard': ' '.join(w['w'] for w in lw), 'take': [round(a, 3), round(b, 3)]})
    keys = {}
    for k, n, rx in KEYS[lang]:
        ln = next(l for l in lines if l['shot'] == n)
        hit = next((w for w in ln['words'] if re.search(rx, norm(w['w']))), None)
        if hit is None:
            raise SystemExit(f'{lang}: key {k} ({rx}) not heard in line {n}: {ln["heard"]}')
        keys[k] = {'line': n, 't': hit['s']}
    return lines, keys


def radio(lang):
    """The paramedic on a two-way radio: band-limited, saturated, a static bed, squelch at both ends."""
    take = SRC / f'{lang}-call-take1.wav'
    words = json.load(open(SRC / f'{lang}-call-take1.words.json', encoding='utf-8'))
    sil = silences(take)
    wl = refined_words([w for s in words['segments'] for w in s['words']], sil)
    tmp = SRC / f'{lang}-call-take1.radio.wav'
    chain = ('highpass=f=320,lowpass=f=3300,acompressor=threshold=-26dB:ratio=6:attack=2:release=60:makeup=5,'
             'volume=6dB,asoftclip=type=tanh,highpass=f=300,lowpass=f=3400,equalizer=f=1800:t=q:w=1.2:g=4')
    loudnorm(take, tmp, target=-17.0, extra=chain)
    v = read_wav(tmp)
    rng = np.random.default_rng(7)
    pre, post = 0.32, 0.42
    n = int((pre + len(v) / SR + post) * SR)
    out = np.zeros(n, dtype=np.float32)
    # static bed: white noise through the same band, about -40 dBFS, under the whole transmission
    noise = rng.standard_normal(n).astype(np.float32)
    spec = np.fft.rfft(noise)
    fr = np.fft.rfftfreq(n, 1 / SR)
    spec[(fr < 400) | (fr > 3200)] = 0
    bed = np.fft.irfft(spec, n).astype(np.float32)
    bed /= np.sqrt(np.mean(bed ** 2)) + 1e-9
    env = np.ones(n, dtype=np.float32)
    k0, k1 = int(0.05 * SR), int((pre + len(v) / SR + 0.12) * SR)
    env[:k0] = 0
    env[k1:] = 0
    env[k0:k0 + int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
    out += bed * env * 10 ** (-40 / 20)
    # squelch: a short burst of hiss with a click, open and close (louder than the bed, fast decay)
    def burst(at, length, level_db):
        m = int(length * SR)
        b = bed[:m] * np.exp(-np.linspace(0, 5, m)) * 10 ** (level_db / 20)
        i = int(at * SR)
        out[i:i + m] += b[:max(0, min(m, n - i))]
        out[i:i + 40] += np.linspace(0.35, 0, 40)            # the press-to-talk click
    burst(0.05, 0.22, -16)
    burst(pre + len(v) / SR + 0.12, 0.26, -14)
    i = int(pre * SR)
    out[i:i + len(v)] += v
    dst = PUB / 'audio' / f'radio-{lang}.wav'
    write_wav(dst, out)
    keys = {}
    for k, rx in CALL_KEYS[lang]:
        hit = next((w for w in wl if re.search(rx, w['n'])), None)
        if hit is None:
            raise SystemExit(f'{lang} call: key {k} not heard')
        keys[k] = round(hit['s'] + pre, 3)
    speech_end = max(w['e'] for w in wl) + pre
    return {'file': f'audio/radio-{lang}.wav', 'duration': round(n / SR, 3), 'speechEnd': round(speech_end, 3), 'text': CALL_TEXT[lang],
            'heard': ' '.join(w['w'] for w in wl), 'keys': keys,
            'words': [{'w': w['w'], 's': round(w['s'] + pre, 3), 'e': round(w['e'] + pre, 3)} for w in wl]}


def main():
    out = {'generated': 'film/scripts/vo2.py', 'note': 'Gemini 3.8 Flash TTS in Google AI Studio (voices Arlo for the narration, Daro for the '
           'paramedic), one take per language, cut at the pauses; word times from a blind faster-whisper transcript.', 'take': TAKE,
           'voices': {'narrator': 'Arlo', 'paramedic': 'Daro', 'model': 'gemini-3.8-flash-tts'}, 'lines': [], 'keys': {}, 'calls': {}}
    for lang in ('ar', 'en'):
        lines, keys = do_vo(lang)
        out['lines'] += lines
        out['keys'][lang] = keys
        out['calls'][lang] = radio(lang)
        for l in lines:
            print(lang, l['shot'], f"{l['duration']:5.2f}s", '|', ' / '.join(c['text'] for c in l['captions']))
        print(lang, 'keys', {k: (v['line'], v['t']) for k, v in keys.items()})
        print(lang, 'call', out['calls'][lang]['duration'], out['calls'][lang]['keys'])
    (SRC / 'vo.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('wrote', SRC / 'vo.json')


if __name__ == '__main__':
    sys.exit(main())
