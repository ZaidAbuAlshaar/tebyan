'use strict';
/* The look on a projector in daylight (Addendum 2, kept by night build §2), in the art direction swap of Wed 2/12
   (docs/DECISIONS.md 78): Clinical Modernism, Swiss typography, hard-edge colour blocking. Every colour in
   console/style.css is a token in :root; every pair used for text, a big number, a fill behind text or a mark that
   carries meaning is measured with the WCAG 2 contrast formula:
   - text 4.5:1 on what is behind it; teal is never small text (only 24px and up);
   - big numbers 7:1 on their panel, weight 500 or more;
   - marks that carry meaning 3:1 on their panel, lines 2px or more; the one exception is the warning fill, which
     is never the only cue (each use is listed below with the cue beside it);
   - brand colours (teal, petrol) and data colours (stable, warning, critical, info) are separate systems;
   - no gradients, glass, glows or heavy shadows; radius 12px at most; Swiss type scale; 150–250 ms motion.
   Run with TEBYAN_CONTRAST_OUT=<file> to write the measured table (MORNING_REPORT.md takes it from there). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const RAW = fs.readFileSync(path.join(__dirname, '..', 'console', 'style.css'), 'utf8');
const CSS = RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const ROOT = /:root\s*\{([^}]*)\}/.exec(CSS);
const TOK = {};
for (const d of ROOT[1].split(';')) { const m = /^\s*(--[\w-]+)\s*:\s*(#[0-9A-Fa-f]{6})\s*$/.exec(d); if (m) TOK[m[1]] = m[2].toUpperCase(); }

function rgb(hex) { return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255); }
function lin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const C = (name) => { assert.ok(TOK[name], 'no token ' + name); return rgb(TOK[name]); };
const R = (a, b) => ratio(C(a), C(b));
function paints(v) { const out = []; for (const m of String(v).matchAll(/var\((--[\w-]+)\)/g)) out.push(m[1]); return out; }
// Every rule with its declarations. rules() scans all of them (the phone and print blocks too, so an override cannot
// slip past the pairs below); rule(sel) merges the base rules only (outside @media), the look on the projector.
const BLOCK = (at) => new RegExp('@' + at + '[^{]*\\{(?:[^{}]*\\{[^{}]*\\})*[^{}]*\\}', 'g');
const NO_AT = CSS.replace(BLOCK('keyframes'), '').replace(/@font-face\s*\{[^}]*\}/g, '');
function parse(text) {
  const out = [];
  for (const m of text.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (sel === ':root' || /^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/.test(sel)) continue;
    const decl = {};
    for (const d of m[2].split(';')) { const mm = /^\s*([\w-]+)\s*:\s*(.+?)\s*$/.exec(d); if (mm) decl[mm[1]] = mm[2]; }
    out.push({ sel, decl });
  }
  return out;
}
const ALL = parse(NO_AT);
const BASE = parse(NO_AT.replace(BLOCK('media'), ''));
function rules() { return ALL; }
function rule(sel) {
  const rs = BASE.filter((x) => x.sel.split(',').map((s) => s.trim()).includes(sel));
  assert.ok(rs.length, 'no rule for ' + sel);
  return Object.assign({}, ...rs.map((x) => x.decl));
}
const fmt = (x) => x.toFixed(2);
const report = new Map();
function note(kind, what, fg, bg, r) { report.set(kind + '|' + what + '|' + fg + '|' + bg, { kind, what, fg, bg, r }); }

// Containers that are petrol blocks: a rule inside one, with no background of its own, sits on petrol.
const ON_PETROL = /^(\.side|\.brand|\.lang|\.feed|\.sim-badge|\.hero|\.statement|\.toast|\.gate-top|\.story-bar|\.story-end \.se-word|\.ems-gate|\.gate-t|\.gate-n)\b/;
const LIGHT_ON_DARK = ['--white', '--on-petrol', '--teal-tint'];

test('swap §2: the tokens are the brief\'s table; no colour outside :root; no gradient, glass or glow', () => {
  const want = {
    '--teal': '#0F8B8D', '--petrol': '#102D38', '--canvas': '#F6F8F7', '--surface': '#FFFFFF', '--ink-2': '#3E5560',
    '--muted': '#5B6F78', '--rule': '#DCE3E3', '--stable': '#16835D', '--warning': '#D69A24', '--critical': '#C63F48', '--info': '#4975B8'
  };
  for (const [k, v] of Object.entries(want)) assert.equal(TOK[k], v, k);
  // the brief's own measured values, checked here so a token change cannot drift away from them
  const BRIEF = [['--teal', '--surface', 4.1], ['--white', '--petrol', 14.4], ['--ink-2', '--surface', 7.9], ['--muted', '--surface', 5.3],
    ['--muted', '--canvas', 4.9], ['--stable', '--surface', 4.7], ['--petrol', '--warning', 5.9], ['--critical', '--surface', 5.0],
    ['--white', '--critical', 5.0], ['--info', '--surface', 4.65]];
  for (const [a, b, r] of BRIEF) { const got = R(a, b); note('brief', a + ' / ' + b, a, b, got); assert.ok(Math.abs(got - r) < 0.08, a + ' on ' + b + ' = ' + fmt(got) + ', the brief says ' + r); }
  const rest = CSS.replace(ROOT[0], '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(rest), 'a hex colour outside :root');
  assert.ok(!/\brgba?\(|\bhsla?\(|\bhwb\(|\blab\(|\blch\(/i.test(CSS), 'an rgb/hsl literal');
  assert.ok(!/gradient\(/.test(CSS), 'a gradient');
  assert.ok(!/background-clip:\s*text/.test(CSS), 'gradient text');
  assert.ok(!/text-shadow|drop-shadow|backdrop-filter|blur\(|@import/.test(CSS), 'a glow, glass or an import');
  for (const t of ['--signal', '--brand', '--indigo', '--page', '--card']) assert.ok(!(t in TOK), t + ' is an old palette token');
  assert.ok(!/\.fl-a|\.fl-b|\.fluid/.test(CSS), 'the v5 ribbon lines are gone');
  // fix plan §3: the teal-and-orange double line belongs to the sign-in page only; orange paints nothing else
  assert.deepEqual([rule('.gb-teal').background, rule('.gb-orange').background], ['var(--teal)', 'var(--orange)']);
  assert.equal((CSS.match(/var\(--orange\)/g) || []).length, 1, 'orange is the sign-in double line only');
});

test('swap §2 and addendum 2: text is 4.5:1 or more on what is behind it; teal is never small text', () => {
  const NEVER_TEXT = ['--warning', '--tri-red', '--tri-yellow', '--tri-green', '--before', '--track', '--rule', '--canvas-2', '--petrol-rule', '--orange'];
  const bad = [];
  for (const { sel, decl } of rules()) {
    if (!decl.color || /^(inherit|currentColor|transparent)$/.test(decl.color)) continue;
    if (/(^|\s)\.ic\b|\.ic$|\.ic-sm$/.test(sel)) continue;                 // icons are marks, measured below
    if (sel === '.brand-mark') continue;                                    // the logotype (WCAG 1.4.3 exception)
    const fg = paints(decl.color);
    assert.equal(fg.length, 1, sel + ' color is not one token: ' + decl.color);
    assert.ok(!NEVER_TEXT.includes(fg[0]), sel + ' uses ' + fg[0] + ' as text');
    if (fg[0] === '--teal') {
      const size = /(\d+)px/.exec(decl['font-size'] || decl.font || '');
      assert.ok(size && Number(size[1]) >= 24, sel + ': teal text below 24px');
    }
    const bgv = decl.background || decl['background-color'];
    const behind = bgv && paints(bgv).length ? paints(bgv)
      : ON_PETROL.test(sel) || LIGHT_ON_DARK.includes(fg[0]) ? ['--petrol'] : ['--canvas', '--surface'];
    for (const b of behind) {
      const r = R(fg[0], b);
      note('text', sel, fg[0], b, r);
      if (r < (fg[0] === '--teal' ? 3 : 4.5)) bad.push(sel + ': ' + fg[0] + ' on ' + b + ' = ' + fmt(r));
    }
  }
  // SVG text in the charts
  for (const sel of ['.f-cap-t, .f-axis-t', '.f-y-t']) {
    const d = rule(sel.split(',')[0].trim());
    const r = R(paints(d.fill)[0], '--surface');
    note('text', sel, paints(d.fill)[0], '--surface', r);
    if (r < 4.5) bad.push(sel + ' = ' + fmt(r));
  }
  assert.deepEqual(bad, []);
});

test('swap §2: white text sits only on petrol, critical, stable or info (never on teal or warning)', () => {
  const OK = ['--petrol', '--petrol-2', '--critical', '--stable', '--info'];
  for (const { sel, decl } of rules()) {
    if (decl.color !== 'var(--white)' || /\.ic\b/.test(sel) || sel === '.brand-mark') continue;
    const bg = paints(decl.background || decl['background-color'] || '');
    if (!bg.length) { assert.ok(ON_PETROL.test(sel), sel + ' has white text and no petrol block behind it'); continue; }
    assert.ok(OK.includes(bg[0]), sel + ' has white text on ' + bg[0]);
    note('fill', sel, '--white', bg[0], R('--white', bg[0]));
  }
});

test('addendum 2: the big numbers are 7:1 or more on their petrol panel, weight 500 or more', () => {
  for (const sel of ['.hero-num', '.statement .big']) {
    const d = rule(sel);
    assert.ok(Number(d['font-weight']) >= 500, sel + ' weight');
    assert.equal(d['font-size'], '112px', sel + ' is the top of the scale');
    const r = R(paints(d.color)[0], '--petrol');
    note('big', sel, paints(d.color)[0], '--petrol', r);
    assert.ok(r >= 7, sel + ' = ' + fmt(r));
  }
  assert.equal(rule('.hero').background, 'var(--petrol)', 'the hero risk panel is a petrol block');
  assert.equal(rule('.meter i').background, 'var(--teal)', 'with a teal meter');
});

test('swap §2: fills carry their text at 4.5:1 or more (level pills, badges, the decision tag)', () => {
  const FILLS = ['.lv-stable', '.lv-warning', '.lv-critical', '.pill-info', '.pill-calm', '.delta', '.stale', '.tb-flag.offline', '.feed-pill.cut', '.side-item .count', '.err', '.opt .o-rec', '.btn-go', '.btn[disabled]'];
  for (const sel of FILLS) {
    const d = rule(sel);
    const fg = paints(d.color)[0];
    for (const b of paints(d.background)) {
      const r = R(fg, b);
      note('fill', sel, fg, b, r);
      assert.ok(r >= 4.5, sel + ': ' + fg + ' on ' + b + ' = ' + fmt(r));
    }
  }
  // warning is a fill with petrol text only (5.9:1), never white
  assert.equal(rule('.lv-warning').color, 'var(--petrol)');
  assert.equal(rule('.stale').color, 'var(--petrol)');
});

test('swap §2: brand and data colours stay apart; triage colours only beside their word', () => {
  const DATA = ['--stable', '--warning', '--critical', '--info'];
  const BRAND = ['.side', '.gate-top', '.gate-band', '.gb-teal', '.gb-orange', '.hero', '.statement', '.story-end .se-word', '.role-ic',
    '.side-item[aria-current="page"]', '.meter i', '.bar', ':focus-visible', '.f-p80', '.f-edge'];
  for (const sel of BRAND) for (const v of Object.values(rule(sel))) for (const t of paints(v)) assert.ok(!DATA.includes(t), sel + ' (brand) uses the data colour ' + t);
  const LEVELS = ['.lv-stable', '.lv-warning', '.lv-critical', '.bar.over', '.bar.crit', '.wf-s.up', '.wf-s.down', '.fan-col.short', '.lg-short', '.lg-crit'];
  for (const sel of LEVELS) {
    const d = rule(sel);
    for (const p of ['background', 'border-top-color', 'border-color']) for (const t of paints(d[p] || '')) assert.ok(!['--teal', '--petrol'].includes(t), sel + ' (data) is painted with the brand colour ' + t);
  }
  for (const { sel, decl } of rules()) {
    for (const v of Object.values(decl)) if (/--tri-/.test(v)) assert.ok(/\.tri-(red|yellow|green) \.tri-dot/.test(sel) || /^\.ems-words \.f-(red|yellow|green)$/.test(sel), sel + ' uses a triage colour (only beside or under its word)');
  }
});

test('addendum 2: marks that carry meaning are 3:1 on their panel, lines 2px or more; warning is never the only cue', () => {
  const MARKS = [
    ['.f-edge', 'stroke', 'stroke-width', '--surface'], ['.f-prev', 'stroke', 'stroke-width', '--surface'], ['.f-staff', 'stroke', 'stroke-width', '--surface'],
    ['.f-cap', 'stroke', 'stroke-width', '--surface'], ['.f-now', 'stroke', 'stroke-width', '--surface'], ['.f-p50', 'stroke', 'stroke-width', '--surface'],
    ['.f-p80', 'stroke', 'stroke-width', '--surface'], ['.f-tick', 'stroke', null, '--surface'],
    ['.vline.staff', 'border-left', 'border-left', '--surface'], ['.vline.plus1', 'border-left', 'border-left', '--surface'],
    ['.bar-ghost', 'border', 'border', '--surface'], ['.bar', 'background', null, '--surface'], ['.bar.crit', 'background', null, '--surface'],
    ['.meter i', 'background', null, '--petrol'], ['.meter b', 'border', 'border', '--petrol'], ['.changed', 'outline', 'outline', '--surface'],
    ['.changed', 'outline', 'outline', '--petrol'], [':focus-visible', 'outline', 'outline', '--surface'], [':focus-visible', 'outline', 'outline', '--petrol'],
    ['.m-edge', 'stroke', 'stroke-width', '--surface'], ['.m-p50', 'stroke', 'stroke-width', '--surface'], ['.b-now', 'stroke', 'stroke-width', '--surface'],
    ['.b-prior', 'stroke', 'stroke-width', '--surface'], ['.opt .o-bar i.lv-stable', 'background', null, '--canvas-2'],
    ['.opt .o-bar i.lv-critical', 'background', null, '--canvas-2'], ['.wf-s.down', 'background', null, '--canvas-2'], ['.wf-s.neutral', 'background', null, '--canvas-2'],
    ['.strip .ic', 'color', null, '--surface'], ['.stop h2 .ic', 'color', null, '--surface'], ['.decide .result .ic', 'color', null, '--surface'],
    ['.scrub-knob', 'background', null, '--surface'], ['.role-ic', 'background', null, '--surface']
  ];
  for (const [sel, prop, widthProp, bg] of MARKS) {
    const d = rule(sel);
    const cols = paints(d[prop]);
    assert.ok(cols.length, sel + ' has no colour in ' + prop);
    for (const c of cols) {
      const r = R(c, bg);
      note('mark', sel, c, bg, r);
      assert.ok(r >= 3, sel + ': ' + c + ' on ' + bg + ' = ' + fmt(r));
    }
    if (widthProp) {
      const w = /([\d.]+)(px)?/.exec(d[widthProp] || '');
      assert.ok(w && Number(w[1]) >= 2, sel + ' line is thinner than 2px');
    }
  }
  // The warning fill is 2.5:1 on white: the brief makes it a fill with petrol text. Where it is a mark, another cue
  // that passes 3:1 carries the same meaning, and the test names it.
  const WARNING_MARKS = {
    '.bar.over': 'the 2px petrol staff line and the tail label with its count',
    '.fan-col.short': 'the level pill above it, with its percent in petrol text',
    '.wf-s.up': 'the signed value at the end of the row',
    '.opt .o-bar i.lv-warning': 'the percent beside the bar',
    '.lg-short': 'the legend word beside it'
  };
  for (const { sel, decl } of rules()) {
    if (!Object.values(decl).some((v) => paints(v).includes('--warning'))) continue;
    const s = sel.split(',').map((x) => x.trim());
    const isFill = s.some((x) => ['.lv-warning', '.pill-short', '.stale'].includes(x));
    assert.ok(isFill || s.some((x) => x in WARNING_MARKS), sel + ' uses warning as a mark with no second cue listed');
  }
  for (const [sel, cue] of Object.entries(WARNING_MARKS)) note('mark*', sel + ' (' + cue + ')', '--warning', sel.includes('o-bar') || sel.includes('wf-s') ? '--canvas-2' : '--surface', R('--warning', sel.includes('o-bar') || sel.includes('wf-s') ? '--canvas-2' : '--surface'));
  // The futures behind the band are a texture (24 faint paths); the band's edges carry the range.
  assert.match(String(rule('.f-paths path')['stroke-opacity']), /^\.1\d?$/);
  assert.equal(rule('.f-band').stroke, 'none');
});

test('swap §3–§5: bundled Plex Sans Arabic, Inter and Plex Mono; the Swiss scale; shapes, shadows, icons, motion', () => {
  const faces = [...CSS.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  assert.equal(faces.length, 6, 'Plex Sans Arabic 400/600/700 (fix plan §3: no 500), Inter (variable 400–700), Plex Mono 400/500');
  for (const f of faces) {
    const src = /src:\s*url\("([^"]+)"\)\s*format\("woff2"\)/.exec(f);
    assert.ok(src && /^fonts\/[\w-]+\.woff2$/.test(src[1]), f);
    assert.ok(fs.statSync(path.join(__dirname, '..', 'console', src[1])).size > 10000, src[1]);
  }
  assert.ok(!/Readex|Reem Kufi/.test(RAW), 'Readex Pro and Reem Kufi are gone');
  for (const f of ['readex-pro.woff2', 'reem-kufi.woff2']) assert.ok(!fs.existsSync(path.join(__dirname, '..', 'console', 'fonts', f)), f + ' is still bundled');
  const body = rule('body');
  assert.match(body['font-family'], /^"IBM Plex Sans Arabic"/);
  assert.equal(body['line-height'], '1.6');
  assert.equal(body['font-variant-numeric'], 'tabular-nums');
  const en = rule('html[lang="en"] body');
  assert.match(en['font-family'], /^"Inter"/);
  assert.equal(en['line-height'], '1.4');
  assert.match(rule('.brand-word').font, /^700 \d+px "IBM Plex Sans Arabic"/);
  assert.match(rule('.mono')['font-family'], /^"IBM Plex Mono"/);
  // the Swiss scale: 12 · 14 · 16 · 20 · 28 · 40 · 64 · 112
  const SCALE = [12, 14, 16, 20, 28, 40, 64, 112];
  for (const m of CSS.matchAll(/font-size:\s*(\d+)px/g)) assert.ok(SCALE.includes(Number(m[1])), 'font-size ' + m[1] + 'px is off the scale');
  for (const m of CSS.matchAll(/font:\s*\d{3}\s+(\d+)px/g)) assert.ok(SCALE.includes(Number(m[1])), 'font ' + m[1] + 'px is off the scale');
  // radius: 16 cards (contract §7.4, the target images), 6 buttons, 4 pills, never more than 16 (circles for dots only)
  assert.equal(rule('.card')['border-radius'], '16px');
  assert.equal(rule('.btn')['border-radius'], '6px');
  assert.equal(rule('.pill')['border-radius'], '4px');
  for (const m of CSS.matchAll(/border-radius:\s*([^;}]+)/g)) for (const v of m[1].trim().split(/\s+/)) assert.ok(v === '50%' || v === '0' || Number(v.replace('px', '')) <= 16, 'radius ' + v);
  assert.equal(rule('.card::before').content, 'none');
  assert.equal(rule('.card').border, '1px solid var(--rule)');
  // the hairline, and on cards the one soft shadow of the target images (petrol at 6%); inset hard edges have no blur
  const HAIRLINE = '0 1px 2px color-mix(in srgb, var(--petrol) 6%, transparent)';
  const SOFT = HAIRLINE + ', 0 8px 24px color-mix(in srgb, var(--petrol) 6%, transparent)';
  assert.equal(rule('.card')['box-shadow'], SOFT);
  for (const m of CSS.matchAll(/box-shadow:\s*([^;}]+)/g)) {
    const v = m[1].trim();
    if (v === 'none') continue;
    if (v.startsWith('inset')) assert.match(v, /^inset\s+-?\d+p?x?\s+-?\d+p?x?\s+0\s/, 'an inset shadow with a blur: ' + v);
    else assert.ok(v === HAIRLINE || v === SOFT, 'a shadow heavier than the soft card shadow: ' + v);
  }
  // no coloured accent on a panel's edge
  for (const { sel, decl } of rules()) if (/\.card\b/.test(sel)) for (const p of ['border-left', 'border-right', 'border-inline-start', 'border-inline-end']) assert.ok(!decl[p], sel + ' has a ' + p);
  // icons: Lucide, 1.75px stroke, 20px
  const ic = rule('.ic');
  assert.deepEqual([ic.width, ic.height, ic['stroke-width']], ['20px', '20px', '1.75']);
  // density: the compact switch changes spacing tokens only
  assert.ok(Object.keys(rule('.compact')).every((k) => /^--sp-\d$/.test(k)));
  // motion: 150–250 ms, ease-out; the radio wave is the one looping indicator; reduced motion is respected
  for (const m of CSS.matchAll(/transition:\s*([^;}]+)/g)) for (const part of m[1].split(',')) {
    const ms = /(\d+)ms/.exec(part);
    assert.ok(ms && Number(ms[1]) >= 150 && Number(ms[1]) <= 250 && /ease-out/.test(part), 'transition ' + part.trim());
  }
  for (const m of CSS.matchAll(/animation:\s*(\w+)\s+(\d+)ms/g)) if (m[1] !== 'wave') assert.ok(Number(m[2]) <= 250, 'animation ' + m[1] + ' ' + m[2] + 'ms');
  assert.ok(/@media\s*\(prefers-reduced-motion:\s*reduce\)/.test(CSS));
  assert.equal(rule('.v')['white-space'], 'nowrap', 'numbers and ranges never break');
  assert.match(rule(':focus-visible').outline, /2px solid var\(--teal\)/);
  assert.equal(rule('.side').background, 'var(--petrol)', 'the sidebar is the petrol block (contract §7.4)');
  assert.deepEqual([rule('.gate-band i').height, rule('.gb-teal').background, rule('.gb-orange').background], ['4px', 'var(--teal)', 'var(--orange)']);
  // the current page: a teal pill whose white label stays 4.5:1 or more (teal itself is 4.1:1, so a deeper teal)
  assert.equal(rule('.side-item[aria-current="page"]').background, 'var(--teal-deep)');
  assert.ok(R('--white', '--teal-deep') >= 4.5, 'white on the teal pill = ' + fmt(R('--white', '--teal-deep')));
  note('fill', '.side-item[aria-current="page"]', '--white', '--teal-deep', R('--white', '--teal-deep'));
});

test('contrast report (for the morning report)', (t) => {
  const rows = [...report.values()].sort((a, b) => a.r - b.r);
  t.diagnostic(rows.length + ' pairs measured; lowest: ' + rows.slice(0, 5).map((x) => x.what + ' ' + fmt(x.r)).join(' | '));
  if (process.env.TEBYAN_CONTRAST_OUT) {
    const lines = ['# Contrast pairs · v6 look', '', 'Generated by `tests/contrast.test.js` (WCAG 2 ratios). Kinds: brief = the brief’s own table; text = 4.5:1 or more; big = 7:1 or more; fill = text on a fill; mark = 3:1 or more; mark* = the warning fill used as a mark, with the second cue that carries the meaning.', '', '| Kind | Where | Colour | On | Ratio |', '|---|---|---|---|---|'];
    for (const x of rows.sort((a, b) => a.kind.localeCompare(b.kind) || a.r - b.r)) lines.push('| ' + x.kind + ' | `' + x.what + '` | `' + x.fg + '` ' + TOK[x.fg] + ' | `' + x.bg + '` ' + TOK[x.bg] + ' | ' + fmt(x.r) + ':1 |');
    fs.writeFileSync(process.env.TEBYAN_CONTRAST_OUT, lines.join('\n') + '\n', 'utf8');
  }
});
