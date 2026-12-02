"""The Arabic call voices from recorded Gemini TTS takes (Google AI Studio, Gemini 3.8 Flash TTS, Wed 2/12 night):
split each take at its long pauses, blind-transcribe every piece with faster-whisper large-v3 (CPU, int8), align the
transcript's word times to the script, check every spoken number, and write what `node tools/audio/build.js takes`
reads.

python -I -X utf8 tools/audio/takes.py

Inputs (tools/audio/takes/, one folder per download):
  ar-calls-daro-take1/take.wav  the four Arabic calls in call order, one take, voice Daro, joined with <long pause>
  ar-desk-arlo-take1/take.wav   the hospital desk's reply «وصل، حوّل.», three times, voice Arlo
Outputs (tools/audio/takes/):
  ar-call-<n>.wav + ar-call-<n>.words.json (n = 1..4), ar-desk-a|b.wav + .words.json
  takes-report.json: the blind transcripts, each script word's match, and the numbers check
The script text is console/audio/calls.json's; the words.json carry the script's own words with the take's times.
"""
import difflib
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
TAKES = ROOT / 'tools' / 'audio' / 'takes'
CALLS = json.loads((ROOT / 'console' / 'audio' / 'calls.json').read_text(encoding='utf-8'))
SCRIPTS = [c['ar']['text'] for c in CALLS['calls']]
DESK = 'وصل، حوّل.'
SOURCES = {
    'calls': (TAKES / 'ar-calls-daro-take1' / 'take.wav', len(SCRIPTS)),
    'desk': (TAKES / 'ar-desk-arlo-take1' / 'take.wav', 3),
}
DESK_PICK = {'a': 0, 'b': 1}     # which of the desk take's three pieces become desk-ar-a and desk-ar-b

DIAC = re.compile('[ً-ْٰـ]')
PUNCT = re.compile('[،؛؟.,:;!?"«»()…\\-]')
# the spoken counts and arrival times; Whisper sometimes writes them as digits
DIGITS = {'1': 'واحد', '2': 'اثنين', '3': 'ثلاثه', '4': 'اربعه', '6': 'سته', '9': 'تسعه', '15': 'ربع', '30': 'نص', '45': 'ثلاث'}
NUMBER_WORDS = re.compile(r'^و?(واحد|اثنين|ثلاث|ثلاثه|اربع|اربعه|سته|تسع|ولا|نص|ربع)$')


def norm(w):
    w = PUNCT.sub('', DIAC.sub('', w)).strip()
    for a, b in (('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'), ('ة', 'ه'), ('ؤ', 'و'), ('ئ', 'ي')):
        w = w.replace(a, b)
    return DIGITS.get(w, w)


def sim(a, b):
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    if a == b:
        return 1.0
    # a leading «و» (and) is often heard or dropped
    return max(difflib.SequenceMatcher(None, a, b).ratio(), difflib.SequenceMatcher(None, a.lstrip('و'), b.lstrip('و')).ratio())


def pieces(x, sr, n):
    """The n spoken pieces of a take: the n-1 longest silences inside it split it (20 ms frames more than 40 dB under
    the loudest frame are silent). Each piece keeps 40 ms before its first sound and 120 ms after its last."""
    hop = int(0.02 * sr)
    m = len(x) // hop
    db = 20 * np.log10(np.sqrt(np.mean(x[:m * hop].reshape(m, hop) ** 2, axis=1)) + 1e-9)
    voiced = db > db.max() - 40
    idx = np.flatnonzero(voiced)
    first, last = idx[0], idx[-1] + 1
    gaps, i = [], first
    while i < last:
        if not voiced[i]:
            j = i
            while j < last and not voiced[j]:
                j += 1
            gaps.append((i, j))
            i = j
        else:
            i += 1
    gaps.sort(key=lambda g: g[1] - g[0], reverse=True)
    cuts = sorted(gaps[:n - 1])
    longest_inside = (gaps[n - 1][1] - gaps[n - 1][0]) * 0.02 if len(gaps) >= n else 0
    bounds, s = [], first
    for a, b in cuts:
        bounds.append((s, a))
        s = b
    bounds.append((s, last))
    out = [(max(0, a * hop - int(0.04 * sr)), min(len(x), b * hop + int(0.12 * sr))) for a, b in bounds]
    return out, [round((b - a) * 0.02, 2) for a, b in cuts], round(longest_inside, 2)


def align(script_words, heard):
    """Needleman-Wunsch between the script's words and the heard words: a pair scores sim - 0.55, a skip -0.35."""
    n, m = len(script_words), len(heard)
    S = np.zeros((n + 1, m + 1))
    S[1:, 0] = -0.35 * np.arange(1, n + 1)
    S[0, 1:] = -0.35 * np.arange(1, m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            S[i, j] = max(S[i - 1, j - 1] + sim(script_words[i - 1], heard[j - 1]['w']) - 0.55, S[i - 1, j] - 0.35, S[i, j - 1] - 0.35)
    pairs, i, j = {}, n, m
    while i > 0 and j > 0:
        if np.isclose(S[i, j], S[i - 1, j - 1] + sim(script_words[i - 1], heard[j - 1]['w']) - 0.55):
            pairs[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif np.isclose(S[i, j], S[i - 1, j] - 0.35):
            i -= 1
        else:
            j -= 1
    return pairs


def timed(script, heard, dur):
    """The script's words with the heard times; a word with no match shares its neighbours' gap by its length."""
    sw = script.split(' ')
    pairs = align(sw, heard)
    match = [(pairs.get(k), sim(w, heard[pairs[k]]['w']) if k in pairs else 0.0) for k, w in enumerate(sw)]
    t = [None] * len(sw)
    for k, (j, s) in enumerate(match):
        if j is not None and s >= 0.5:
            t[k] = [heard[j]['t0'], heard[j]['t1']]
    k = 0
    while k < len(sw):
        if t[k] is not None:
            k += 1
            continue
        e = k
        while e < len(sw) and t[e] is None:
            e += 1
        a = t[k - 1][1] if k > 0 else 0.0
        b = t[e][0] if e < len(sw) else dur
        if b - a < 0.08 * (e - k):          # no room: take it from the neighbours' words
            a = t[k - 1][0] if k > 0 else a
            b = t[e][1] if e < len(sw) else b
        lens = np.array([len(norm(sw[q])) or 1 for q in range(k, e)], dtype=float)
        edges = a + (b - a) * np.concatenate([[0], np.cumsum(lens) / lens.sum()])
        for q in range(k, e):
            t[q] = [float(edges[q - k]), float(edges[q - k + 1])]
        if k > 0 and t[k - 1][1] > t[k][0]:
            t[k - 1][1] = t[k][0]
        if e < len(sw) and t[e][0] < t[e - 1][1]:
            t[e][0] = t[e - 1][1]
        k = e
    words = []
    for q, w in enumerate(sw):
        t0, t1 = t[q]
        t0 = max(t0, words[-1]['t1'] if words else 0.0)
        words.append({'w': w, 't0': round(t0, 3), 't1': round(max(t1, t0 + 0.05), 3)})
    report = [{'w': w, 'heard': heard[match[k][0]]['w'] if match[k][0] is not None else None, 'sim': round(match[k][1], 2),
               'p': round(heard[match[k][0]]['p'], 2) if match[k][0] is not None else None} for k, w in enumerate(sw)]
    return words, report


def numbers_ok(report):
    """Every count and time word of the script must be heard as itself (or its digits)."""
    bad = []
    for r in report:
        if NUMBER_WORDS.match(norm(r['w'])) and (r['heard'] is None or r['sim'] < 0.75):
            bad.append(r)
    return bad


def main():
    from faster_whisper import WhisperModel
    model = WhisperModel('large-v3', device='cpu', compute_type='int8')
    report, failed = {}, []
    for name, (src, n) in SOURCES.items():
        x, sr = sf.read(str(src), dtype='float32', always_2d=False)
        cuts, gaps, inside = pieces(x, sr, n)
        print(f'{name}: {len(x) / sr:.2f} s, {n} pieces, split at pauses of {gaps} s (the longest pause left inside: {inside} s)')
        report[name] = {'source': str(src.relative_to(ROOT)), 'pauses_s': gaps, 'longest_inside_s': inside, 'pieces': []}
        for k, (a, b) in enumerate(cuts):
            seg = x[a:b]
            script = SCRIPTS[k] if name == 'calls' else DESK
            out = TAKES / (f'ar-call-{k + 1}' if name == 'calls' else f'ar-desk-piece-{k + 1}')
            sf.write(str(out.with_suffix('.wav')), seg, sr, subtype='PCM_16')
            segs, _ = model.transcribe(str(out.with_suffix('.wav')), language='ar', word_timestamps=True, beam_size=5,
                                       vad_filter=False, condition_on_previous_text=False)
            heard, text = [], []
            for s in segs:
                text.append(s.text.strip())
                heard += [{'w': w.word.strip(), 't0': float(w.start), 't1': float(w.end), 'p': float(w.probability)} for w in s.words]
            words, rep = timed(script, heard, len(seg) / sr)
            bad = numbers_ok(rep)
            close = sum(r['sim'] >= 0.75 for r in rep) / len(rep)
            print(f'  {out.name}: {len(seg) / sr:.2f} s; heard: {" ".join(text)}')
            print(f'    words heard as written: {close:.0%}; numbers: {"OK" if not bad else bad}')
            low = [(r['w'], r['heard'], r['sim']) for r in rep if r['sim'] < 0.75]
            if low:
                print('    differs:', low)
            out.with_suffix('.words.json').write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding='utf-8')
            report[name]['pieces'].append({'file': out.name + '.wav', 'seconds': round(len(seg) / sr, 2), 'heard': ' '.join(text),
                                           'match': rep, 'numbers_bad': bad, 'heard_as_written': round(close, 3)})
            if bad:
                failed.append(out.name)
    # the desk: two of the three pieces become desk-ar-a and desk-ar-b
    for tag, k in DESK_PICK.items():
        p = TAKES / f'ar-desk-piece-{k + 1}'
        for ext in ('.wav', '.words.json'):
            (TAKES / f'ar-desk-{tag}{ext}').write_bytes(p.with_suffix(ext).read_bytes())
    (TAKES / 'takes-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding='utf-8')
    print('failed numbers:', failed or 'none')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
