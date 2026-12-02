'use strict';
/* Arabic wording the server writes for the console, with Western digits. Counts and fixed phrases only. */
const { TZ_OFFSET_MIN } = require('../engine/engine.js');

const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function pad(n) { return (n < 10 ? '0' : '') + n; }

// The Amman wall clock for an instant, read through UTC getters, never the machine's zone.
function amman(d) {
  const a = new Date(d.getTime() + TZ_OFFSET_MIN * 60000);
  return { weekday: WEEKDAYS_AR[a.getUTCDay()], dmy: pad(a.getUTCDate()) + '/' + pad(a.getUTCMonth() + 1), hhmm: pad(a.getUTCHours()) + ':' + pad(a.getUTCMinutes()), hour: a.getUTCHours() };
}
// «الخميس 26/11 · 09:30»
function wallLabelAr(d) { const x = amman(d); return x.weekday + ' ' + x.dmy + ' · ' + x.hhmm; }
// '26/11 09:30', the same shape as a shift key.
function wallKey(d) { const x = amman(d); return x.dmy + ' ' + x.hhmm; }

function bedsAr(n) {
  if (n === 1) return 'سرير واحد';
  if (n === 2) return 'سريران';
  if (n >= 3 && n <= 10) return n + ' أسرّة';
  if (n >= 11 && n <= 99) return n + ' سريرًا';
  return n + ' سرير';
}
function ratioAr(n) {
  if (n === 1) return 'ممرض لكل سرير';
  if (n === 2) return 'ممرض لكل سريرين';
  if (n >= 3 && n <= 10) return 'ممرض لكل ' + n + ' أسرّة';
  return 'ممرض لكل ' + n + ' سريرًا';
}
function nursesAr(n) {
  if (n === 1) return 'ممرض واحد';
  if (n === 2) return 'ممرضان';
  if (n >= 3 && n <= 10) return n + ' ممرضين';
  return n + ' ممرضًا';
}
function statusAr(gap) {
  if (gap <= 0) return 'العدد يكفي';
  if (gap === 1) return 'ينقص ممرض واحد';
  if (gap === 2) return 'ينقص ممرضان';
  if (gap <= 10) return 'ينقص ' + gap + ' ممرضين';
  return 'ينقص ' + gap + ' ممرضًا';
}
// After «يبعد»: «دقيقة واحدة», «دقيقتين», «5 دقائق», «18 دقيقة».
function minutesAr(n) {
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتين';
  if (n >= 3 && n <= 10) return n + ' دقائق';
  return n + ' دقيقة';
}

/* English twins (night build §10: server-written text follows the session language). */
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_EN = {};
WEEKDAYS_AR.forEach((w, i) => { WEEKDAY_EN[w] = WEEKDAYS_EN[i]; });
function weekdayEn(ar) { return WEEKDAY_EN[ar] || ar; }
function wallLabelEn(d) { const a = new Date(d.getTime() + TZ_OFFSET_MIN * 60000); return WEEKDAYS_EN[a.getUTCDay()] + ' ' + pad(a.getUTCDate()) + '/' + pad(a.getUTCMonth() + 1) + ' · ' + pad(a.getUTCHours()) + ':' + pad(a.getUTCMinutes()); }
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
function bedsEn(n) { return plural(n, 'bed', 'beds'); }
function ratioEn(n) { return n === 1 ? 'one nurse per bed' : 'one nurse per ' + n + ' beds'; }
function nursesEn(n) { return plural(n, 'nurse', 'nurses'); }
function statusEn(gap) { return gap <= 0 ? 'Enough nurses' : 'Short by ' + plural(gap, 'nurse', 'nurses'); }
function minutesEn(n) { return plural(n, 'minute', 'minutes'); }
const CAUSE_EN = { FIRE: 'Fire', RTA: 'Road traffic collision', COLLAPSE: 'Building collapse', HAZMAT: 'Gas leak / hazardous materials', OTHER: 'Other' };
const OR_TYPE_EN = { CARDIAC: 'Heart surgery', NEURO: 'Brain surgery' };

module.exports = {
  WEEKDAYS_AR, WEEKDAYS_EN, amman, wallLabelAr, wallLabelEn, wallKey, weekdayEn,
  bedsAr, ratioAr, nursesAr, statusAr, minutesAr, bedsEn, ratioEn, nursesEn, statusEn, minutesEn, CAUSE_EN, OR_TYPE_EN
};
