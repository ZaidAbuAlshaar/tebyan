'use strict';
/* How the Arabic lines are spoken. The transcript and captions always show the exact script text;
   only the text fed to Piper carries diacritics.

   Why: Piper's Arabic voices run libtashkeel to add diacritics, and on these lines it guessed wrong on the words
   that matter (حرجة → "ḥurja", حوّل → "ḥawl", نص ساعة → "naṣṣ", الأسرّة → "al-usra", ممرضين → "mumrraḍīn").
   So the build switches libtashkeel off (the voice config is copied with espeak voice "Arabic", the same eSpeak
   language under its long name) and feeds hand-diacritized text. Check what eSpeak makes of it with
   `node tools/audio/build.js ipa`.

   Rules used here:
   - Jordanian radio style for the calls (هُونْ، نُصّ ساعة، واصْلين، حالِتْهُم، اِثْنين، حَوْوِلْ = ḥawwil).
   - A pause-final ة is written as a bare fatha (حَرِجَ = ḥarija), because eSpeak reads a written ة as "-at".
   - Shadda comes before its vowel mark (normalised in shaddaFirst): eSpeak drops the vowel otherwise.
   - A few spellings are phonetic: بِلْمِئَة for بالمئة, حَوْوِلْ for حوّل, وِوَاحِدْ for وواحد.
   - After a vowel inside a phrase, the alif of ال is dropped so eSpeak links the words (hamzat al-wasl):
     إِسْعَافِ دِّفَاعِ لْمَدَنِي = isʕāfi d-difāʕi l-madanī, not ʔisʕāf ʔad-difāʕ ʔal-madanī. */

// Bare word (script word without its trailing punctuation) → spoken form. Every call word must be here.
const CALL_WORDS = {
  'مستشفى': 'مُسْتَشْفَى',
  'هون': 'هُونْ',
  'إسعاف': 'إِسْعَافِ',
  'فرق': 'فِرَقِ',
  'الدفاع': 'دِّفَاعِ',
  'المدني': 'لْمَدَنِي',
  'معنا': 'مَعْنَا',
  'حريق': 'حَرِيقْ',
  'حادث': 'حَادِثْ',
  'سير': 'سِيرْ',
  'انهيار': 'اِنْهِيَارْ',
  'مبنى': 'مَبْنَى',
  'تسرّب': 'تَسَرُّبْ',
  'غاز': 'غَازْ',
  'بمصنع': 'بِمَصْنَعْ',
  'ستة': 'سِتَّ',
  'أربع': 'أَرْبَعْ',
  'تسع': 'تِسِعْ',
  'ثلاث': 'ثَلَاثْ',
  'مصابين': 'مُصَابِينْ',
  'اثنين': 'اِثْنِينْ',
  'واثنين': 'وِثْنِينْ',
  'واحد': 'وَاحِدْ',
  'وواحد': 'وِوَاحِدْ',
  'ثلاثة': 'ثَلَاثَ',
  'أربعة': 'أَرْبَعَ',
  'ولا': 'وَلَا',
  'حالتهم': 'حَالِتْهُمْ',
  'حالته': 'حَالْتُهْ',
  'حالة': 'حَالَ',
  'حرجة': 'حَرِجَ',
  'متوسطة': 'مُتَوَسِّطَ',
  'متوسط': 'مُتَوَسِّطْ',
  'بسيط': 'بَسِيطْ',
  'واصلين': 'وَاصْلِينْ',
  'خلال': 'خِلَالْ',
  'نص': 'نُصّ',
  'ربع': 'رُبْعْ',
  'أرباع': 'أَرْبَاعِ',
  'ساعة': 'سَاعَ',
  'الساعة': 'سَّاعَ',
  'حوّل': 'حَوْوِلْ',
  'وصل': 'وَصَلْ'
};

// §9.2 narration, spoken forms (Modern Standard Arabic, pause forms at commas and full stops).
const NARRATION = {
  '01': 'كُلَّ لَيْلَ، تَسْأَلُ لْعِنَايَةُ لْمُرَكَّزَةُ سُؤَالًا وَاحِدَا.',
  '02': 'كَمْ مُمَرِّضًا نَحْتَاجُ لَّيْلَ؟',
  '03': 'تِبْيَانْ يَحْسُبُ لْجَوَابَ عَلَى أَلْفَيْ لَيْلَةٍ مُحْتَمَلَ، لَا عَلَى رَقْمٍ وَاحِدْ. اللَّيْلَ، ثَمَانِيَةُ مُمَرِّضِينَ يَكْفُونَ فِي ثَمَانٍ وَثَمَانِينَ بِلْمِئَةِ مِنْهَا.',
  '04': 'وَيَنْظُرُ ثْنَتَيْنِ وَسَبْعِينَ سَاعَةً إِلَى لْأَمَامْ، مُنَاوَبَةً مُنَاوَبَ.',
  '05': 'نِدَاءٌ مِنْ مَوْقِعِ حَرِيقْ. يَخْرُجُ مِنْهُ أَرْقَامٌ فَقَطْ: لَا أَسْمَاءْ، وَلَا نَصّ.',
  '06': 'فِي ثَوَانْ، يُعِيدُ تِبْيَانُ لْحِسَابْ. اِحْتِمَالُ أَلَّا يَكْفِيَ ثَمَانِيَةُ مُمَرِّضِينَ لَّيْلَةَ يَقْفِزُ مِنِ ثْنَيْ عَشَرَ إِلَى وَاحِدٍ وَثَلَاثِينَ بِلْمِئَ.',
  '07': 'وَيَشْرَحُ سَّبَبْ: نِدَاءُ لْحَرِيقِ وَحْدَهُ أَضَافَ تِسْعَ عَشْرَةَ نُقْطَ.',
  '08': 'الْقَرَارُ يَأْتِي مَعَ رَقْمِهْ: مُمَرِّضٌ تَاسِعٌ يَخْفِضُ لِحْتِمَالَ إِلَى تِسْعَةٍ بِلْمِئَ. تُوَافِقُ إِدَارَةُ تَّمْرِيضْ، فَيُغْلَقُ نَّقْصْ.',
  '09': 'وَحِينَ تَمْتَلِئُ وَحْدَ، يَرَى مُدِيرُ لْأَسِرَّةِ أَيْنَ يَنْتَظِرُ سَرِيرٌ لَهُ مُمَرِّضْ، وَلَا نَقْلَ مِنْ دُونِ مُوَافَقَ.',
  '10': 'وَإِنِ نْقَطَعَتِ لْبَيَانَاتْ، يَتَوَقَّفُ تَّوَقُّعْ. تِبْيَانْ لَا يُخَمِّنْ.',
  '11': 'تِبْيَانْ. اِعْرِفِ لَّيْلَ، قَبْلَ أَنْ تَأْتِي.'
};

// English: the product name is respelled for eSpeak so it is said "teb-YAAN" (eSpeak reads "Tebyan" as "TEB-ee-un").
const EN_RESPELL = { Tebyan: 'Teb-yaan' };

// eSpeak needs shadda before the vowel mark on the same letter.
function shaddaFirst(s) { return String(s).replace(/([ً-ِْ])ّ/g, 'ّ$1'); }
function stripMarks(s) { return String(s).replace(/[ؐ-ًؚ-ٰٟـ]/g, ''); }

// The spoken form of one script word: the lexicon form plus the word's own trailing punctuation.
function spokenWord(word) {
  const m = /^(.*?)([،؛؟.,:;!?]*)$/.exec(word);
  const bare = m[1], punct = m[2];
  const form = CALL_WORDS[bare];
  if (!form) throw new Error('no spoken form for the Arabic word «' + bare + '» in tools/audio/arabic.js');
  return shaddaFirst(form) + punct;
}

function spokenEnglish(text) {
  return String(text).replace(/\b(\w+)\b/g, (w) => (EN_RESPELL[w] ? EN_RESPELL[w] : w));
}

module.exports = { CALL_WORDS, NARRATION, EN_RESPELL, shaddaFirst, stripMarks, spokenWord, spokenEnglish };
