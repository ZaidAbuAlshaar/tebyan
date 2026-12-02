'use strict';
/* Strings for the console (TEBYAN_NIGHT_BUILD.md §10): every word on screen comes from console/i18n/{ar,en}.json.
   t(dict, key, vars, count): {name} placeholders are filled from vars; with a count, the key's plural form is
   chosen by the language's own rules (Arabic: zero, one, two, few, many, other), falling back to "other".
   Pure: works in Node (tests, the server) and in the browser (window.TebyanI18n). */
(function (root) {
  var rulesCache = {};
  function rules(lang) {
    if (!rulesCache[lang]) rulesCache[lang] = typeof Intl === 'object' && Intl.PluralRules ? new Intl.PluralRules(lang) : null;
    return rulesCache[lang];
  }
  function has(dict, key) { return Object.prototype.hasOwnProperty.call(dict, key); }
  function fill(s, vars) {
    return String(s).replace(/\{\*?([\w.:-]+)\}/g, function (m, k) {
      return vars && vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }
  // The raw template for a key: with a count, its plural form; a missing key comes back as the key itself.
  function pick(dict, key, count) {
    var k = key;
    if (typeof count === 'number') {
      var lang = dict['app.lang'] || 'ar', r = rules(lang);
      var cat = count === 0 && has(dict, key + '|zero') ? 'zero' : (r ? r.select(count) : (count === 1 ? 'one' : 'other'));
      k = has(dict, key + '|' + cat) ? key + '|' + cat : (has(dict, key + '|other') ? key + '|other' : key);
    }
    return has(dict, k) ? dict[k] : key;
  }
  function t(dict, key, vars, count) { return fill(pick(dict, key, count), vars); }
  // A number as it is printed in this language: Western digits, a thousands comma (2,000).
  function num(n) { return typeof n === 'number' ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(n); }
  var api = { t: t, pick: pick, fill: fill, num: num };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.TebyanI18n = api;
})(this);
