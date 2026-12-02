'use strict';
/* Tebyan audio build: every source, voice, script and setting in one place.
   Build-time only. Nothing here runs inside the app.
   Rebuild: node tools/audio/fetch.js   (downloads into .build/, checks sha256)
            node tools/audio/build.js   (calls, desk replies, narration, calls.json, vo.json, docs/AUDIO.md table) */
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const BUILD = path.join(ROOT, '.build');
const WORK = path.join(BUILD, 'audio-work');

// Piper: the official Windows build from rhasspy/piper's GitHub releases (latest release, Piper 1.2.0).
const PIPER = {
  release: '2023.11.14-2',
  url: 'https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip',
  dir: path.join(BUILD, 'piper'),
  file: 'piper_windows_amd64.zip',
  exe: path.join(BUILD, 'piper', 'piper', 'piper.exe')
};

// Voices: the rhasspy/piper-voices Hugging Face repo, pinned to tag v1.0.0. The v1.0.0 files are the ones
// built for Piper 1.2; several files on the repo's main branch now say "Requires Piper 1.5 or higher".
const HF_REPO = 'rhasspy/piper-voices';
const HF_TAG = 'v1.0.0';
const HF_REV = '375a0fe641dea077c2a47b4e9a056d6da521eed3';
const VOICES = {
  'ar_JO-kareem-medium': { hf: 'ar/ar_JO/kareem/medium', sha256: '9e95cab07b679da603bba17c4dec7ab3111320571964ee95c0379603c086491e' },
  'en_US-ryan-high': { hf: 'en/en_US/ryan/high', sha256: 'b3990d7606e183ec8dbfba70a4607074f162de1a0c412e0180d1ff60bb154eca' },
  'en_GB-alan-medium': { hf: 'en/en_GB/alan/medium', sha256: '0a309668932205e762801f1efc2736cd4b0120329622adf62be09e56339d3330' },
  'en_GB-northern_english_male-medium': { hf: 'en/en_GB/northern_english_male/medium', sha256: '57a219ae8e638873db7d18893304be5069c42868f392bb95c3ff17f0690d0689' }
};
function voiceDir(id) { return path.join(BUILD, 'voices', id); }
function voiceModel(id) { return path.join(voiceDir(id), id + '.onnx'); }
function voiceConfig(id) { return path.join(voiceDir(id), id + '.onnx.json'); }
function hfUrl(id, file) { return 'https://huggingface.co/' + HF_REPO + '/resolve/' + HF_REV + '/' + VOICES[id].hf + '/' + file; }

// The four radio voices. "b" in Arabic is kareem pitched down 3 semitones (no Arabic voice is installed in Windows):
// asetrate lowers pitch and formants, atempo puts the tempo back.
const SEMITONES_B = -3;
const RADIO_VOICES = {
  'ar-a': { lang: 'ar', piper: 'ar_JO-kareem-medium', fx: null, length: 0.85, label_ar: 'كريم · صوت مولّد', label_en: 'Kareem · synthetic voice' },
  'ar-b': { lang: 'ar', piper: 'ar_JO-kareem-medium', fx: { semitones: SEMITONES_B }, length: 0.85, label_ar: 'كريم بطبقة أخفض · صوت مولّد', label_en: 'Kareem, lower pitch · synthetic voice' },
  'en-a': { lang: 'en', piper: 'en_US-ryan-high', fx: null, length: 1.0, label_ar: 'رايان · صوت مولّد', label_en: 'Ryan · synthetic voice' },
  'en-b': { lang: 'en', piper: 'en_GB-alan-medium', fx: null, length: 0.92, label_ar: 'آلن · صوت مولّد', label_en: 'Alan · synthetic voice' }
};
// length = Piper length_scale: kareem at 1.0 took about 13 s of speech per call (English about 8-10 s), so the
// paramedics speak a little faster, as on a real radio. Calls 1 and 3 use voice a, calls 2 and 4 voice b.
// The desk answers in the other voice.
function callVoice(n, lang) { return lang + '-' + (n % 2 === 1 ? 'a' : 'b'); }
function deskVoice(n, lang) { return lang + '-' + (n % 2 === 1 ? 'b' : 'a'); }

// §7.1 of TEBYAN_NIGHT_BUILD.md, exact text. The transcript shown equals this text.
const CALLS = [
  { n: 1, cause: 'FIRE', red: 2, yellow: 3, green: 1, eta_min: 30,
    ar: 'مستشفى، هون إسعاف الدفاع المدني. معنا حريق، ستة مصابين: اثنين حالتهم حرجة، ثلاثة متوسطة، وواحد بسيط. واصلين خلال نص ساعة. حوّل.',
    en: 'Hospital, this is Civil Defence ambulance. We have a fire, six injured: two critical, three moderate, one minor. Arriving in thirty minutes. Over.' },
  { n: 2, cause: 'RTA', red: 1, yellow: 2, green: 1, eta_min: 15,
    ar: 'مستشفى، هون إسعاف الدفاع المدني. حادث سير، أربع مصابين: واحد حالته حرجة، اثنين متوسطة، وواحد بسيط. واصلين خلال ربع ساعة. حوّل.',
    en: 'Hospital, Civil Defence ambulance. Road traffic collision, four injured: one critical, two moderate, one minor. Arriving in fifteen minutes. Over.' },
  { n: 3, cause: 'COLLAPSE', red: 3, yellow: 4, green: 2, eta_min: 45,
    ar: 'مستشفى، هون فرق الدفاع المدني. انهيار مبنى، تسع مصابين: ثلاثة حالتهم حرجة، أربعة متوسطة، واثنين بسيط. واصلين خلال ثلاث أرباع الساعة. حوّل.',
    en: 'Hospital, Civil Defence. Building collapse, nine injured: three critical, four moderate, two minor. Arriving in forty-five minutes. Over.' },
  { n: 4, cause: 'HAZMAT', red: 0, yellow: 1, green: 2, eta_min: 60,
    ar: 'مستشفى، هون إسعاف الدفاع المدني. تسرّب غاز بمصنع، ثلاث مصابين: ولا حالة حرجة، واحد متوسط، واثنين بسيط. واصلين خلال ساعة. حوّل.',
    en: 'Hospital, Civil Defence ambulance. Gas leak at a factory, three injured: no critical, one moderate, two minor. Arriving in one hour. Over.' }
];
const DESK = { ar: 'وصل، حوّل.', en: 'Copy, over.' };

// §9.2, exact text (numbers already words). One file per shot and language. slot = the shot's length in seconds
// in the §9.2 shot list (0:00, 0:06, 0:12 … 1:54, 2:00), so the film edit can see which lines run long.
const NARRATION = [
  { shot: '01', slot: 6, ar: 'كل ليلة، تسأل العناية المركزة سؤالًا واحدًا.', en: 'Every night, an ICU asks one question.' },
  { shot: '02', slot: 6, ar: 'كم ممرضًا نحتاج الليلة؟', en: 'How many nurses do we need tonight?' },
  { shot: '03', slot: 12, ar: 'تبيان يحسب الجواب على ألفي ليلة محتملة، لا على رقم واحد. الليلة، ثمانية ممرضين يكفون في ثمانٍ وثمانين بالمئة منها.', en: 'Tebyan answers it across two thousand possible nights, not one guess. Tonight, eight nurses are enough in eighty-eight percent of them.' },
  { shot: '04', slot: 10, ar: 'وينظر اثنتين وسبعين ساعة إلى الأمام، مناوبةً مناوبة.', en: 'And it looks seventy-two hours ahead, shift by shift.' },
  { shot: '05', slot: 18, ar: 'نداء من موقع حريق. يخرج منه أرقام فقط: لا أسماء، ولا نص.', en: 'A radio call from a fire. Only counts leave: no names, no text.' },
  { shot: '06', slot: 16, ar: 'في ثوانٍ، يعيد تبيان الحساب. احتمال ألّا يكفي ثمانية ممرضين الليلة يقفز من اثني عشر إلى واحد وثلاثين بالمئة.', en: 'In seconds, Tebyan recomputes. The chance that eight nurses won\'t be enough tonight jumps from twelve to thirty-one percent.' },
  { shot: '07', slot: 8, ar: 'ويشرح السبب: نداء الحريق وحده أضاف تسع عشرة نقطة.', en: 'And it shows why: the fire call alone added nineteen points.' },
  { shot: '08', slot: 18, ar: 'القرار يأتي مع رقمه: ممرض تاسع يخفض الاحتمال إلى تسعة بالمئة. توافق إدارة التمريض، فيُغلق النقص.', en: 'Every decision comes with its number: a ninth nurse cuts the risk to nine percent. Nursing management approves, and the gap closes.' },
  { shot: '09', slot: 12, ar: 'وحين تمتلئ وحدة، يرى مدير الأسرّة أين ينتظر سرير له ممرض، ولا نقل من دون موافقة.', en: 'When a unit fills up, the bed manager sees where a staffed bed is waiting, and nothing moves without a yes.' },
  { shot: '10', slot: 8, ar: 'وإن انقطعت البيانات، يتوقف التوقع. تبيان لا يخمّن.', en: 'And if the data stops, the forecast stops. Tebyan never guesses.' },
  { shot: '11', slot: 6, ar: 'تبيان. اعرف الليلة، قبل أن تأتي.', en: 'Tebyan. Know tonight before it arrives.' }
];
// Narrators: Arabic is kareem without the radio, slower and warmer; English is a third English voice.
// length (Piper length_scale): kareem narrates at 1.0, 18% slower than the paramedic (0.85). At 1.12 he spoke
// about 1.2 words a second and shot 03 ran 15.7 s against its 12 s slot. The northern English voice is fast
// (about 3.2 words a second at 1.08), so it runs at 1.25 with longer pauses between sentences.
const NARRATORS = {
  ar: { piper: 'ar_JO-kareem-medium', length: 1.0, sentenceSilence: 0.35, warm: true, label_en: 'Kareem (narration)' },
  en: { piper: 'en_GB-northern_english_male-medium', length: 1.25, sentenceSilence: 0.45, warm: true, label_en: 'Northern English Male (narration)' }
};

// Timing and sound.
const PAUSE = { comma: 0.12, stop: 0.28 };       // between phrases: after ، , ; and after . : ? !
const LEAD_IN = 0.25;                            // seconds from the push-to-talk click to the first word
const LUFS = -16;
const TRUE_PEAK = -1.5;                          // loudnorm ceiling, so the MP3 stays under -1 dBTP
const SR_OUT = 44100;                            // call MP3s: 44.1 kHz mono, 128 kbps
const SR_VO = 48000;                             // narration WAVs: 48 kHz mono, 16-bit (film timeline rate)
const PEAKS = 96;

const OUT = {
  audio: path.join(ROOT, 'console', 'audio'),
  vo: path.join(ROOT, 'film', 'assets', 'vo'),
  doc: path.join(ROOT, 'docs', 'AUDIO.md')
};

const FFMPEG = process.env.FFMPEG || 'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe';
const FFPROBE = process.env.FFPROBE || 'C:\\ProgramData\\chocolatey\\bin\\ffprobe.exe';

module.exports = {
  ROOT, BUILD, WORK, PIPER, HF_REPO, HF_TAG, HF_REV, VOICES, voiceDir, voiceModel, voiceConfig, hfUrl,
  SEMITONES_B, RADIO_VOICES, callVoice, deskVoice, CALLS, DESK, NARRATION, NARRATORS,
  PAUSE, LEAD_IN, LUFS, TRUE_PEAK, SR_OUT, SR_VO, PEAKS, OUT, FFMPEG, FFPROBE
};
