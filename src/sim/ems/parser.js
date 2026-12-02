'use strict';
/* The Civil Defence side's radio parser (night build §7.3). It lives in the EMS simulator, never in Tebyan:
   it reads a call's transcript (Arabic or English) and keeps only {cause, red, yellow, green, eta_min}.
   - Number words 0–20 in both languages (Jordanian forms too), digits, «ولا» / "no" = 0.
   - Triage words: حرجة/critical/serious → red, متوسطة/moderate → yellow, بسيطة/minor → green.
   - ETA: ربع ساعة 15, نص ساعة 30, ثلاث أرباع الساعة 45, ساعة 60, and the English phrases.
   - A missing field, or a total that is not the sum, is refused with the reason. It never guesses.
   The result also says which words carried each field (word indices), so the EMS page can underline them; the
   transcript itself never leaves this side. */

const AR_NUM = {
  'صفر': 0, 'ولا': 0, 'واحد': 1, 'وحدة': 1, 'واحدة': 1, 'اثنين': 2, 'اثنتين': 2, 'اثنان': 2, 'إثنين': 2, 'ثنتين': 2,
  'ثلاث': 3, 'ثلاثة': 3, 'تلات': 3, 'أربع': 4, 'أربعة': 4, 'اربع': 4, 'اربعة': 4, 'خمس': 5, 'خمسة': 5, 'ست': 6, 'ستة': 6, 'سبع': 7, 'سبعة': 7,
  'ثمان': 8, 'ثماني': 8, 'ثمانية': 8, 'تمانية': 8, 'تسع': 9, 'تسعة': 9, 'عشر': 10, 'عشرة': 10,
  'احدعش': 11, 'إحدعش': 11, 'اطنعش': 12, 'ثلطعش': 13, 'اربعطعش': 14, 'خمسطعش': 15, 'ستطعش': 16, 'سبعطعش': 17, 'ثمنطعش': 18, 'تسعطعش': 19, 'عشرين': 20
};
const EN_NUM = {
  zero: 0, no: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20
};
const TRIAGE = {
  'حرجة': 'red', 'حرج': 'red', 'خطرة': 'red', 'متوسطة': 'yellow', 'متوسط': 'yellow', 'بسيطة': 'green', 'بسيط': 'green',
  critical: 'red', serious: 'red', moderate: 'yellow', minor: 'green'
};
const CAUSES = [
  ['FIRE', ['حريق', 'fire']], ['RTA', ['حادث سير', 'traffic', 'collision', 'crash']],
  ['COLLAPSE', ['انهيار', 'collapse']], ['HAZMAT', ['تسرّب غاز', 'تسرب غاز', 'غاز', 'gas', 'hazmat']]
];
const REASONS = {
  missing: ['لم يُذكر في النداء: {f}. لا يُرسل شيء.', 'The call does not say: {f}. Nothing is sent.'],
  sum: ['المجموع {t} لا يساوي {r} + {y} + {g}. لا يُرسل شيء.', 'The total {t} is not {r} + {y} + {g}. Nothing is sent.'],
  twice: ['ذُكرت {f} مرتين. لا يُرسل شيء.', '{f} is given twice. Nothing is sent.']
};
const FIELD = { cause: ['السبب', 'the cause'], total: ['عدد المصابين', 'the number injured'], red: ['الحالات الحرجة', 'the critical'],
  yellow: ['الحالات المتوسطة', 'the moderate'], green: ['الحالات البسيطة', 'the minor'], eta_min: ['وقت الوصول', 'the arrival time'] };

// Words as said, cleaned of punctuation and diacritics, each with its index in the transcript.
function words(text) {
  return String(text).split(/\s+/).filter(Boolean).map((w, i) => ({
    i, raw: w, w: w.replace(/[،,.:;!?؟"«»()]/g, '').replace(/[ً-ْٰ]/g, '').toLowerCase()
  }));
}
function numberAt(ws, k) {
  const x = ws[k];
  if (!x) return null;
  if (/^\d+$/.test(x.w)) return { n: Number(x.w), from: k, to: k };
  let w = x.w;
  if (Object.prototype.hasOwnProperty.call(EN_NUM, w)) return { n: EN_NUM[w], from: k, to: k };
  if (w.startsWith('و') && w !== 'ولا' && Object.prototype.hasOwnProperty.call(AR_NUM, w.slice(1))) w = w.slice(1);
  if (Object.prototype.hasOwnProperty.call(AR_NUM, w)) {
    // «ثلاثة عشر»: a unit and «عشر» make 13–19
    const next = ws[k + 1] && ws[k + 1].w;
    if (AR_NUM[w] > 0 && AR_NUM[w] < 10 && (next === 'عشر' || next === 'عشرة')) return { n: 10 + AR_NUM[w], from: k, to: k + 1 };
    return { n: AR_NUM[w], from: k, to: k };
  }
  if (/^(forty|thirty|twenty)-?(five)?$/.test(w)) return null;
  return null;
}

function parse(text, lang) {
  const L = lang === 'en' ? 1 : 0;
  const ws = words(text);
  const joined = ws.map((x) => x.w).join(' ');
  const out = { cause: null, total: null, red: null, yellow: null, green: null, eta_min: null };
  const spans = {};
  // cause
  for (const [code, keys] of CAUSES) {
    const key = keys.find((k) => joined.includes(k));
    if (key && !out.cause) {
      out.cause = code;
      const first = key.split(' ')[0];
      const at = ws.findIndex((x) => x.w.includes(first));
      spans.cause = [at, at + key.split(' ').length - 1];
    }
  }
  // total: the number just before «مصابين» / "injured"
  ws.forEach((x, k) => {
    if (/^(مصاب|مصابين|مصابا|مصابًا|مصابون|injured|casualties|patients)$/.test(x.w)) {
      const two = numberAt(ws, k - 2);
      const n = two && two.to === k - 1 ? two : numberAt(ws, k - 1);
      if (n && out.total === null) { out.total = n.n; spans.total = [n.from, k]; }
    }
  });
  // triage: a number, then (within two words) its triage word
  const seen = {};
  for (let k = 0; k < ws.length; k++) {
    const n = numberAt(ws, k);
    if (!n) continue;
    for (let j = n.to + 1; j <= n.to + 2 && j < ws.length; j++) {
      const t = TRIAGE[ws[j].w];
      if (t) {
        if (seen[t]) return { ok: false, reason: REASONS.twice[L].replace('{f}', FIELD[t][L]), reason_ar: REASONS.twice[0].replace('{f}', FIELD[t][0]), reason_en: REASONS.twice[1].replace('{f}', FIELD[t][1]) };
        seen[t] = true;
        out[t] = n.n;
        spans[t] = [n.from, j];
        break;
      }
    }
  }
  // arrival time
  const etaRules = [
    [/ثلاث ارباع الساعة|ثلاث أرباع الساعة|ثلاث ارباع ساعة|forty-five minutes|forty five minutes|45 minutes/, 45, 3],
    [/ربع ساعة|fifteen minutes|15 minutes/, 15, 2], [/نص ساعة|نصف ساعة|thirty minutes|half an hour|30 minutes/, 30, 2],
    [/خلال ساعة|in one hour|in an hour|one hour|60 minutes/, 60, 2]
  ];
  for (const [re, min, len] of etaRules) {
    const m = re.exec(joined);
    if (m) {
      out.eta_min = min;
      const before = joined.slice(0, m.index).split(' ').filter(Boolean).length;
      spans.eta_min = [before, before + len - 1];
      break;
    }
  }
  const missing = Object.keys(out).filter((k) => out[k] === null);
  if (missing.length) {
    const list = (l) => missing.map((k) => FIELD[k][l]).join(l ? ', ' : '، ');
    return { ok: false, reason: REASONS.missing[L].replace('{f}', list(L)), reason_ar: REASONS.missing[0].replace('{f}', list(0)), reason_en: REASONS.missing[1].replace('{f}', list(1)) };
  }
  if (out.red + out.yellow + out.green !== out.total) {
    const fill = (s) => s.replace('{t}', out.total).replace('{r}', out.red).replace('{y}', out.yellow).replace('{g}', out.green);
    return { ok: false, reason: fill(REASONS.sum[L]), reason_ar: fill(REASONS.sum[0]), reason_en: fill(REASONS.sum[1]) };
  }
  return { ok: true, counts: { cause: out.cause, red: out.red, yellow: out.yellow, green: out.green, eta_min: out.eta_min }, total: out.total, spans };
}

module.exports = { parse, words };
