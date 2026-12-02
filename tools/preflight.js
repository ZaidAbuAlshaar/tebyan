'use strict';
/* Stage-laptop preflight (milestone 5). Run it before each cold start: `npm run preflight`.
   It talks only to 127.0.0.1, never reads or prints a secret's value, and runs the server on a
   temporary data folder, so the real data/ is left exactly as it is. */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const LOCK = require('../tests/lock.json');
const PRESET = { red: 2, yellow: 3, green: 1, cause: 'FIRE', eta_min: 30 };
const SECRET_NAMES = ['ANTHROPIC_API_KEY', 'CLAUDE_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY', 'AZURE_OPENAI_API_KEY', 'OPENROUTER_API_KEY'];
let failed = 0;

function say(t) { process.stdout.write(t + '\n'); }
function check(ok, ar, en) { if (!ok) failed++; say((ok ? '  OK    ' : '  FAIL  ') + ar + '  ·  ' + en); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function portFree(port) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.listen(port, '127.0.0.1', () => s.close(() => resolve(true)));
  });
}
// One session for the whole check (night build §3.4: the server checks the role on every endpoint).
let cookie = null;
function req(method, p, body) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const headers = data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {};
    if (cookie) headers.Cookie = cookie;
    const r = http.request({ host: '127.0.0.1', port: 8080, method, path: p, headers }, (res) => {
      const sc = res.headers['set-cookie'];
      if (sc) { const m = /tebyan_sid=([0-9a-f]{32})/.exec([].concat(sc).join(';')); if (m) cookie = 'tebyan_sid=' + m[1]; }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
        resolve({ status: res.statusCode, text, json });
      });
    });
    r.on('error', reject);
    r.setTimeout(10000, () => r.destroy(new Error('timeout')));
    if (data) r.write(data);
    r.end();
  });
}
const tonightOf = (shifts) => shifts.find((s) => s.is_tonight);
const lockTonight = (sc) => sc.shifts.find((s) => s.hour === 23);

(async () => {
  say('تبيان · فحص ما قبل العرض · Tebyan preflight');
  say('');
  const major = Number(process.versions.node.split('.')[0]);
  check(major >= 20, 'نسخة Node ' + process.version, 'Node 20 or later');
  const found = SECRET_NAMES.filter((n) => typeof process.env[n] === 'string' && process.env[n] !== '');
  check(found.length === 0, found.length ? 'مفاتيح موجودة في البيئة: ' + found.join('، ') : 'لا مفاتيح API في البيئة', 'no API keys in the environment');
  // Names only, never values. Clearing it in this window leaves the key saved for the owner's other projects.
  if (found.length) say('        أزله من هذه النافذة فقط ثم أعد الفحص · clear it for this window only, then rerun:  ' + found.map((n) => 'Remove-Item Env:' + n).join('; '));
  const free8080 = await portFree(8080), free2575 = await portFree(2575);
  check(free8080 && free2575, free8080 && free2575 ? 'المنفذان 8080 و2575 متاحان' : 'منفذ مستخدم: أغلق نافذة تبيان الأخرى أولًا', 'ports 8080 and 2575 are free');
  if (!(free8080 && free2575)) return finish();

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tebyan-preflight-'));
  const t0 = Date.now();
  const child = spawn(process.execPath, [path.join(ROOT, 'src', 'server', 'main.js')], {
    cwd: ROOT, env: Object.assign({}, process.env, { TEBYAN_DATA_DIR: dataDir }), stdio: 'ignore', windowsHide: true
  });
  try {
    let st = null;
    for (let i = 0; i < 100 && !st; i++) { try { const r = await req('GET', '/state'); if (r.status === 200) st = r.json; } catch (e) { await sleep(100); } }
    check(!!st, 'بدأ الخادم خلال ' + (Date.now() - t0) + ' ms', 'server cold start');
    if (!st) return;
    // fix plan §2.2: /state is scoped by role (no role: the frame only), so the forecast checks read it as the ICU
    await req('POST', '/session/signin', { role: 'icu' });
    st = (await req('GET', '/state')).json;
    const page = await req('GET', '/');
    check(page.status === 200 && page.text.includes('lang="ar"'), 'الواجهة تُفتح من المجلد نفسه', 'console is served');
    check(st.mode === 'SIMULATION', 'وضع المحاكاة ظاهر في كل حالة', 'mode is SIMULATION');
    check(st.clock_label_ar === 'الخميس 26/11 · 09:30', 'ساعة المحاكاة ثابتة: ' + st.clock_label_ar, 'the clock is fixed');
    const lb = lockTonight(LOCK.scenarios.before), la = lockTonight(LOCK.scenarios.after_call);
    let t = tonightOf(st.forecast.shifts);
    check(t.nurses_needed === lb.nurses && t.roster === lb.roster, 'قبل المكالمة: الليلة ' + t.nurses_needed + ' من ' + t.roster, 'tonight before the call matches the lock');
    await req('POST', '/session/signin', { role: 'ems' });
    const call = await req('POST', '/prealert', PRESET);
    const aa = call.json && call.json.acks ? call.json.acks.filter((a) => a.code === 'AA').length : 0;
    check(call.status === 200 && aa === 6, 'المكالمة المحاكاة: ' + aa + ' من 6 رسائل AA', 'scripted call, 6 AA');
    await req('POST', '/session/signin', { role: 'icu' });
    st = (await req('GET', '/state')).json;
    t = tonightOf(st.forecast.shifts);
    const p80 = st.forecast.shifts.map((s) => s.p80).join(' ');
    const want = LOCK.scenarios.after_call.shifts.map((s) => s.plan).join(' ');
    check(p80 === want, 'P80 بعد المكالمة ' + p80, 'P80 after the call matches the lock');
    check(t.nurses_needed === la.nurses && t.roster === la.roster, 'بعد المكالمة: الليلة ' + t.nurses_needed + ' من ' + t.roster, 'tonight after the call matches the lock');
    await req('POST', '/feed/disconnect', {});
    st = (await req('GET', '/state')).json;
    await req('POST', '/session/signin', { role: 'ems' });
    const refused = await req('POST', '/prealert', PRESET);
    await req('POST', '/session/signin', { role: 'icu' });
    check(st.forecast === null && refused.status === 503, 'قطع الخط: لا أرقام، والتنبيه مرفوض (503)', 'feed cut stops the forecast');
    await req('POST', '/feed/reconnect', {});
    st = (await req('GET', '/state')).json;
    check(!!st.forecast, 'إعادة الخط: عادت الأرقام', 'reconnect restores the forecast');
    await req('POST', '/reset', {});
    st = (await req('GET', '/state')).json;
    t = tonightOf(st.forecast.shifts);
    check(t.nurses_needed === lb.nurses && st.signals.length === 0, 'إعادة الضبط: عاد صباح اليوم', 'reset restores the morning');
  } catch (e) {
    check(false, 'خطأ أثناء الفحص', String(e && e.message));
  } finally {
    child.kill();
    await sleep(400);
    try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch (e) { /* the OS cleans temp */ }
  }
  say('');
  say('  ...  اختبار السرعة (15)  ·  speed test 15');
  const sp = spawnSync(process.execPath, ['--test', path.join('tests', 'speed.test.js')], { cwd: ROOT, encoding: 'utf8' });
  const lineOut = ((sp.stdout || '') + (sp.stderr || '')).split(/\r?\n/).find((l) => l.includes('15 speed:') && l.includes('p95'));
  check(sp.status === 0, lineOut ? lineOut.replace(/^#\s*/, '').trim() : 'لم يظهر سطر السرعة', 'p95 under 200 ms on this laptop');
  finish();
})().catch((e) => { check(false, 'خطأ', String(e && e.message)); finish(); });

function finish() {
  say('');
  if (failed) {
    say('النتيجة: ' + failed + ' فحص لم ينجح. لا تبدأ العرض قبل إصلاحه. · ' + failed + ' check(s) failed.');
    process.exitCode = 1;
  } else {
    say('جاهز. شغّل: npm start ثم افتح http://127.0.0.1:8080 · Ready: npm start, then open http://127.0.0.1:8080');
  }
}
