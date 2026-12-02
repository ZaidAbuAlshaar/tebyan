'use strict';
/* Console v6 (night build §4–§5, §10, and the art direction swap of Wed 2/12): the adapter words and numbers every
   page from the state, in both languages; the browser does no forecast arithmetic; the decision cards show the
   engine's own options; the files keep the old bans (no free text, no URLs, no emoji). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, http, waitFor } = require('./helpers.js');
const adapter = require('../console/adapter.js');

const ROOT = path.resolve(__dirname, '..');
const CONSOLE = path.join(ROOT, 'console');
const read = (f) => fs.readFileSync(path.join(CONSOLE, f), 'utf8');
const fixture = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8'));
const AR = JSON.parse(read('i18n/ar.json'));
const EN = JSON.parse(read('i18n/en.json'));
const CALL = fixture('state-after-call.json');
const ICU = { signed_in: true, role: 'icu', lang: 'ar', acts: ['requests:create', 'whatif', 'incoming', 'tonight'], pages: { tonight: 'A', hours72: 'V' }, sections: [{ id: 'forecast', pages: ['tonight', 'hours72'] }] };
const FEED_CUT_SENTENCE = 'خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.';
// Tonight's and the 72 hours' own tests (every number, the request, the feed cut, purity) live in fix-tonight.test.js

test('swap §2: one mapping from odds and gap to a data colour', () => {
  const L = adapter.level;
  assert.deepEqual([L(12, 0), L(24.9, 0), L(25, 0), L(39.9, 0), L(40, 0)], ['stable', 'stable', 'warning', 'warning', 'critical']);
  assert.deepEqual([L(5, 1), L(5, 2), L(30, 2)], ['warning', 'critical', 'critical']);
  // the admin's alert thresholds move the lines, so a pill and an alert never disagree
  assert.deepEqual([L(30, 0, { warn: 35, urgent: 50 }), L(36, 0, { warn: 35, urgent: 50 })], ['stable', 'warning']);
  const fan = adapter.pages.hours72(CALL, ICU, {}, AR).fan.shifts;
  for (const s of CALL.forecast.shifts) assert.equal(fan.find((x) => x.key === s.shift_key).level, L(s.p_short, s.gap, CALL.settings));
});

test('F3 words: the forecast speaks of odds and futures, never of stock', () => {
  const BANNED = /مخزون|الكمية المتوفرة|\bstock\b|\binventory\b/i;
  // §6's own caption denies it («مش أرقام مخزون»: not stock numbers); that one line is the owner's exact text.
  for (const [n, d] of [['ar', AR], ['en', EN]]) for (const [k, v] of Object.entries(d)) if (k !== 'story.c3') assert.ok(!BANNED.test(v), n + ' ' + k + ': ' + v);
  assert.match(AR['story.c3'], /مش أرقام مخزون/);
  for (const f of ['adapter.js', 'view.js', 'app.js', 'charts.js', 'index.html']) assert.ok(!BANNED.test(read(f)), f);
  assert.ok(Object.values(AR).some((v) => v.includes('احتمال')) && Object.values(AR).some((v) => v.includes('المدى المعقول')));
});

test('console files: no free text, no emoji, no URLs, no HTML from strings; the adapter stays pure', () => {
  const files = fs.readdirSync(CONSOLE);
  for (const f of ['index.html', 'adapter.js', 'charts.js', 'view.js', 'app.js', 'i18n.js', 'style.css']) assert.ok(files.includes(f), f);
  for (const f of files.filter((x) => /\.(html|js|css)$/.test(x))) {
    const t = read(f);
    for (const bad of ['<input', '<textarea', 'contenteditable', 'prompt(']) assert.ok(!t.toLowerCase().includes(bad), f + ' has ' + bad);
    assert.ok(!/\p{Extended_Pictographic}/u.test(t), f + ' has an emoji');
    assert.ok(!/https?:|xmlns|createElementNS|@import/i.test(t), f + ' has a URL or namespace');
    if (f !== 'style.css') assert.ok(!/@font-face/.test(t), f + ' declares a font');
    if (f.endsWith('.js')) assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(t), f + ' builds HTML from a string');
  }
  const a = read('adapter.js');
  assert.ok(!a.includes('Math.'), 'adapter uses Math');
  assert.ok(!/document|window/.test(a), 'adapter touches the DOM');
  const html = read('index.html');
  assert.ok(html.includes('<html lang="ar" dir="rtl">'));
  assert.ok(/<template id="svg-kit"><svg>/.test(html));
  // the request button asks for exactly one nurse for the shift on screen
  assert.match(read('app.js'), /post\('\/requests', \{ shift_key: shiftKey, extra: 1 \}\)/);
});

test('served: the page, its scripts, fonts and strings, with the right types', async () => {
  const srv = await startServer();
  try {
    const port = srv.httpPort;
    let r = await http(port, 'GET', '/');
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /^text\/html/);
    assert.ok(r.text.includes('lang="ar"') && r.text.includes('dir="rtl"'));
    for (const [p, type] of [['/adapter.js', /javascript/], ['/charts.js', /javascript/], ['/view.js', /javascript/], ['/app.js', /javascript/],
      ['/i18n.js', /javascript/], ['/icons.js', /javascript/], ['/style.css', /^text\/css/], ['/i18n/en.json', /json/],
      ['/fonts/plex-arabic-regular.woff2', /^font\/woff2/], ['/fonts/plex-arabic-bold.woff2', /^font\/woff2/], ['/fonts/inter.woff2', /^font\/woff2/]]) {
      r = await http(port, 'GET', p);
      assert.equal(r.status, 200, p);
      assert.match(r.headers['content-type'], type, p);
    }
    r = await http(port, 'GET', '/state');
    assert.equal(r.json.clock_label_ar, 'الخميس 26/11 · 09:30');
    assert.equal(r.json.feed.reason_ar, null);
    await http(port, 'POST', '/feed/disconnect', {});
    r = await http(port, 'GET', '/state');
    assert.equal(r.json.feed.reason_ar, FEED_CUT_SENTENCE);
    // the session: signed out at first, a role and a language once chosen
    r = await http(port, 'GET', '/session');
    assert.equal(r.json.signed_in, false);
  } finally { await srv.close(); }
});

// Night build §9.3 and the swap's §9 step 3: /video is the Arabic film, with byte ranges (Safari plays no video
// without them) and HEAD. The link's worker reads the Range header with the same function (src/server/range.js).
test('§9.3 /video: the film with byte ranges and HEAD, Range read the same way as on the link', async () => {
  const { byteRange } = require('../src/server/range.js');
  assert.deepEqual(byteRange('bytes=0-1', 10), { start: 0, end: 1 });
  assert.deepEqual(byteRange('bytes=4-', 10), { start: 4, end: 9 });
  assert.deepEqual(byteRange('bytes=-3', 10), { start: 7, end: 9 });
  assert.deepEqual(byteRange('bytes=-30', 10), { start: 0, end: 9 });
  assert.deepEqual(byteRange('bytes=8-99', 10), { start: 8, end: 9 });
  for (const h of ['bytes=10-', 'bytes=5-3', 'bytes=-0']) assert.equal(byteRange(h, 10), false, h);
  for (const h of [undefined, '', 'bytes=-', 'bytes=0-1,4-5', 'items=0-1']) assert.equal(byteRange(h, 10), null, String(h));

  const film = path.join(CONSOLE, 'media', 'tebyan-film-ar.mp4');
  assert.ok(fs.existsSync(film), 'console/media/tebyan-film-ar.mp4 is missing (film/scripts/web.mjs makes it)');
  const bytes = fs.readFileSync(film);
  const size = bytes.length;
  const nodeHttp = require('http');
  const srv = await startServer();
  const ask = (method, range) => new Promise((resolve, reject) => {
    const headers = { Connection: 'close' };
    if (range) headers.Range = range;
    const req = nodeHttp.request({ host: '127.0.0.1', port: srv.httpPort, method, path: '/video', headers, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
  try {
    let r = await ask('HEAD');
    assert.equal(r.status, 200);
    assert.equal(r.headers['content-type'], 'video/mp4');
    assert.equal(Number(r.headers['content-length']), size);
    assert.equal(r.headers['accept-ranges'], 'bytes');
    assert.equal(r.body.length, 0);
    r = await ask('GET', 'bytes=0-1023');
    assert.equal(r.status, 206);
    assert.equal(r.headers['content-range'], 'bytes 0-1023/' + size);
    assert.ok(r.body.equals(bytes.subarray(0, 1024)));
    r = await ask('GET', 'bytes=' + (size - 100) + '-');
    assert.equal(r.status, 206);
    assert.equal(r.headers['content-range'], 'bytes ' + (size - 100) + '-' + (size - 1) + '/' + size);
    assert.ok(r.body.equals(bytes.subarray(size - 100)));
    r = await ask('HEAD', 'bytes=0-1');
    assert.equal(r.status, 206);
    assert.equal(Number(r.headers['content-length']), 2);
    assert.equal(r.body.length, 0);
    r = await ask('GET', 'bytes=' + size + '-');
    assert.equal(r.status, 416);
    assert.equal(r.headers['content-range'], 'bytes */' + size);
    r = await ask('GET');
    assert.equal(r.status, 200);
    assert.ok(r.body.equals(bytes));
  } finally { await srv.close(); }
});

test('swap §7: the decision options are the engine\'s, and POST /decisions is checked by role, logged and applied', async () => {
  const srv = await startServer();
  try {
    const port = srv.httpPort;
    await http(port, 'POST', '/reset', {});
    await http(port, 'POST', '/prealert', { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 });
    let st = await waitFor(async () => {
      const s = (await http(port, 'GET', '/state')).json;
      return s.signals.length && s.signals[0].acks_aa === 6 && s.decisions && s.forecast.previous ? s : null;
    });
    const i = st.forecast.shifts.findIndex((s) => s.is_tonight), sh = st.forecast.shifts[i];
    // do nothing = the odds now; +1 nurse = p_short_plus1; move one patient = a pure what-if with the census −1
    const wi = (await http(port, 'POST', '/whatif', { census_delta: -1 }, { as: 'nursing' })).json;
    assert.deepEqual(st.decisions.options.map((o) => o.p_short), [sh.p_short, sh.p_short_plus1, wi.scenario[i].p_short]);
    assert.deepEqual(st.decisions.options.map((o) => o.p_short), [31.1, 9.1, 19.1]);
    assert.equal(st.decisions.recommended, 'nurse');
    // the bed manager may not decide the Tonight card; the charge nurse may, and a request is created
    let r = await http(port, 'POST', '/decisions', { card: 'tonight', option: 'nurse', decision: 'approve' }, { as: 'beds' });
    assert.equal(r.status, 403);
    r = await http(port, 'POST', '/decisions', { card: 'tonight', option: 'nurse', decision: 'approve' }, { as: 'icu' });
    assert.equal(r.status, 200);
    assert.equal(r.json.effect.request.status, 'pending');
    // an unknown option is refused, not guessed
    r = await http(port, 'POST', '/decisions', { card: 'tonight', option: 'two', decision: 'approve' }, { as: 'icu' });
    assert.equal(r.status, 400);
    // nursing management approves through its card; the odds tonight then come from the new roster
    r = await http(port, 'POST', '/decisions', { card: 'nursing', option: 'nurse', decision: 'approve' }, { as: 'nursing' });
    assert.equal(r.status, 200);
    assert.equal(r.json.effect.request.status, 'approved');
    // fix plan §5 (S1): approval is planned cover; the roster rises once a nurse is assigned and confirmed
    const rid = r.json.effect.request.id;
    assert.equal((await http(port, 'POST', '/requests/assign', { request_id: rid, nurse_id: 'N-014' }, { as: 'nursing' })).status, 200);
    assert.equal((await http(port, 'POST', '/requests/confirm', { request_id: rid }, { as: 'nursing' })).status, 200);
    st = await waitFor(async () => { const s = (await http(port, 'GET', '/state')).json; return s.decisions && s.decisions.roster === 9 ? s : null; });
    assert.deepEqual(st.decisions.options.map((o) => o.p_short), [9.1, 1.5, 4.7]);
    // a decline is logged too, and nothing else changes
    r = await http(port, 'POST', '/decisions', { card: 'tonight', option: 'move', decision: 'decline' }, { as: 'icu' });
    assert.equal(r.status, 200);
    assert.equal(r.json.effect, null);
    // the feed cut stops decisions, like every other action, and the state says the data is stale
    await http(port, 'POST', '/feed/disconnect', {});
    r = await http(port, 'POST', '/decisions', { card: 'tonight', option: 'nurse', decision: 'approve' }, { as: 'icu' });
    assert.equal(r.status, 503);
    st = (await http(port, 'GET', '/state')).json;
    assert.equal(st.decisions, null);
    assert.equal(st.feed.stale, true);
    assert.match(st.feed.updated_clock, /^\d\d:\d\d$/);
  } finally { await srv.close(); }
});
