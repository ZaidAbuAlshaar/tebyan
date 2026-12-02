# Tebyan · build it from zero (brief for Claude Code)

Owner: Abdelrahman. Build date: 1/12/2026. The demo is on Thu 3/12 at 11:40, on one laptop.

Tebyan forecasts how many ICU beds, and so how many nurses, a unit needs over its next 9 shifts (72 hours). It recomputes the moment a signal arrives: an ambulance pre-alert arrives as HL7 messages. It shows the gap between the nurses needed and the nurses on the roster.

You build everything in this folder, from nothing. Do not look for or reuse any other Tebyan code.

## 0. Rules (never break them)
1. **Counts only.**
   - No names, national IDs, birth dates, diagnoses or free text anywhere: UI, API, HL7, logs.
   - An HL7 message that carries identity segments (PID, NK1, GT1, IN1, DG1, OBX) is refused.
2. **Every number comes from the engine.**
   - Never hardcode or tune a value to match a slide.
   - Every parameter lives in `config/params.json` with five fields: value, Arabic label, source, kind and range. The kinds are `given`, `example`, `team`, `assumption` and `choice`.
   - The UI shows each parameter's source.
3. **Offline.**
   - Zero outbound connections: no CDN, no web fonts, no outside API, no LLM.
   - Bind every port to `127.0.0.1`.
4. **Zero runtime dependencies.**
   - Node.js 20 or later, built-ins only: `net`, `http`, `fs`, `path`, `crypto`, `node:test`.
   - Plain JavaScript (CommonJS), with no build step.
5. **Deterministic.** Use a fixed seed, so the same inputs always give the same output.
6. **The console does no forecast math.** It renders `/state`. Layout arithmetic (pixel positions) is fine.
7. **Append-only log.**
   - Every write goes to `data/log.jsonl` with fsync. The actor is `unauthenticated (SIMULATION)`.
   - The log survives a restart and a reset.
8. **Arabic first.** Right to left, Western digits, system fonts.
9. **Simulation is visible.** Run mode `SIMULATION` is stamped on every `/state` and shown in the UI.

## 1. Folder layout
```
tebyan/
  package.json            no dependencies; scripts: start, test, ems
  config/params.json      every number, with source and kind
  src/engine/engine.js    forecast, staffing, ledger (port of Appendix A)
  src/hl7/message.js      build, parse, validate, ACK (port of Appendix B)
  src/hl7/mllp.js         MLLP framing, listener and client
  src/sim/ems.js          simulated ambulance sender (also runs alone: npm run ems)
  src/server/state.js     the single source of truth
  src/server/log.js       append-only JSONL with fsync
  src/server/api.js       HTTP API and SSE
  src/server/main.js      starts the HTTP server (8080) and the MLLP listener (2575)
  console/index.html      Arabic RTL page
  console/adapter.js      /state to view model (pure, tested)
  console/view.js         DOM only, renders the view model
  console/style.css       all colours and shapes from 5b, as CSS variables
  design/refs/            the six reference images (provided)
  data/                   ledger.json, log.jsonl, inbox.hl7 (created at runtime)
  tests/*.test.js
  RUNBOOK.md
```

## 2. The model (use Appendix A as-is unless a test fails)

**Shifts.**
- Shifts start at 07:00, 15:00 and 23:00. The horizon is the next 9 shift starts after the clock.
- The simulation clock starts at Thu 26/11/2026 09:30 (Asia/Amman). `/reset` puts it back.
- Tonight is the first shift that starts at 23:00.

**Baseline census (counts only).**
- Start from today's census.
- Every 30 minutes:
  - each patient leaves with a constant hazard, set so the mean stay equals `meanLosDays`;
  - ordinary admissions arrive as a Poisson stream at `admitsPerDay`.
- This needs no per-patient data, which is deliberate.

**Pre-alert signal.** Each reported patient:
- arrives with a probability drawn once per future from the ledger, Beta(a, b);
- goes to the ICU with the probability for their triage colour (`qRed`, `qYellow`, `qGreen`);
- reaches the ICU at call time + ETA + an ED delay between `edDelayMinH` and `edDelayMaxH`;
- stays for a time drawn from the same mean stay.

**Common random numbers.**
- The baseline and the signals use separate seeded streams.
- So a new signal can only add beds. Every difference on screen is the signal's effect, not noise.

**Output per shift.**
- P10, P50, the planning level (default P80) and P90, from 2,000 futures. Round to one decimal.
- `roster` (by start hour: 07 → rosterDay, 15 → rosterEve, 23 → rosterNight).
- `staffed_beds` = min(capacity, roster × ratio).
- `nurses_needed` = ceil(min(P80 shown, capacity) / ratio).
- `gap` = nurses_needed − roster.
- `over_capacity` = P80 − capacity, when positive.

**Ledger** (ambulance pre-alerts).
- Starts at Beta(8, 2), a mean of 80%: the team's assumption.
- Reconciling "k of n arrived" makes it Beta(a + k, b + n − k).
- After that, the reconciled call uses k/n instead of a draw.
- The ledger is saved to `data/ledger.json` with an atomic write: write a temp file, then rename.

## 3. HL7
- **One `ADT^A14` per reported patient.**
  - No PID.
  - Our own segment: `ZPA|signal id|n/total|RED or YELLOW or GREEN|cause code|ETA minutes`.
  - Exact format: Appendix B.
- **Cause codes:**

  | Code | Arabic label |
  |---|---|
  | FIRE | حريق |
  | RTA | حادث سير |
  | COLLAPSE | انهيار مبنى |
  | HAZMAT | مواد خطرة |
  | OTHER | غير ذلك |

- **ETA choices:** 15, 30, 45 and 60 minutes. Label 60 «ساعة أو أكثر».
- **MLLP listener on `127.0.0.1:2575`:**
  - Framing is VT (0x0B) + message + FS (0x1C) + CR (0x0D).
  - Append the raw message to `data/inbox.hl7` with fsync **before** sending the ACK.
  - Deduplicate by MSH-10: a repeat gets AA again but is not counted twice.
  - Valid message → `MSA|AA`. Invalid → `MSA|AR` with an Arabic reason.
  - An unknown triage colour is refused, never guessed.
- **Simulator (`src/sim/ems.js`):**
  - A real TCP client that sends the messages over MLLP and collects the ACKs.
  - It also runs as its own process: `npm run ems -- --red 2 --yellow 3 --green 1 --cause FIRE --eta 30`.

## 4. Server, state and API (`127.0.0.1:8080`)

| Method and path | Does | Returns |
|---|---|---|
| `GET /` | serves `console/` | the page |
| `GET /state` | the whole state, below | JSON |
| `GET /events` | SSE; sends `event: state` with `{version}` after every change | stream |
| `POST /prealert` | body `{red, yellow, green, cause, eta_min}`; builds the A14s and sends them through the simulator over MLLP | `{signal_id, acks:[{control_id, code}]}`; 400 or 503 `{reason_ar}` |
| `POST /reconcile` | body `{signal_id, arrived}`; updates the ledger and recomputes | `{ledger}` |
| `POST /feed/disconnect` | closes the MLLP listener; the forecast becomes null | `{ok}` |
| `POST /feed/reconnect` | reopens the listener and recomputes | `{ok}` |
| `POST /reset` | clears signals, sets the ledger back to the prior, reconnects, resets the clock, recomputes (the log is kept) | `{ok}` |
| `GET /log` | the last 50 log lines | JSON |

Rules for the API:
- Any unknown body field gets a 400 with an Arabic reason. That covers any free-text field.
- While the feed is disconnected:
  - every entry endpoint returns 503 with the reason «خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.»;
  - the simulator gets "connection refused".

`/state` shape:
```json
{
  "version": 12,
  "mode": "SIMULATION",
  "clock": "2026-11-26T09:30:00+03:00",
  "unit": { "name_ar": "العناية المركزة", "capacity": 20, "ratio": 2 },
  "feed": { "connected": true, "changed_at": "...", "last_message_at": "..." },
  "stop_message_ar": null,
  "forecast": {
    "computed_at": "...", "ms": 21, "futures": 2000, "level": 0.8, "seed": 20261126,
    "shifts": [
      { "weekday_ar": "الخميس", "date_dmy": "26/11", "start": "23:00", "end": "07:00", "is_tonight": true,
        "p10": 12, "p50": 14, "p80": 16, "p90": 17, "roster": 8, "staffed_beds": 16,
        "nurses_needed": 8, "gap": 0, "over_capacity": 0, "action_line_ar": "..." }
    ],
    "previous": { "shifts": [ { "p80": 16, "nurses_needed": 8 } ] }
  },
  "signals": [ { "id": "S001", "received_at": "...", "counts": { "red": 2, "yellow": 3, "green": 1 },
                 "total": 6, "cause": "FIRE", "eta_min": 30, "acks_aa": 6, "arrived": null } ],
  "ledger": { "a": 8, "b": 2, "mean": 0.8, "calls": 0 },
  "params": [ { "key": "census", "value": 14, "label_ar": "...", "source_ar": "...", "kind": "assumption" } ],
  "hl7_recent": [ { "control_id": "S001-1", "type": "ADT^A14", "triage": "red", "ack": "AA", "at": "..." } ]
}
```
- When the feed is cut, `forecast` is null and `stop_message_ar` reads «انقطع خط حكيم الساعة {HH:MM}. توقّف التوقع: لا أرقام حتى يعود الخط، ولا يقبل تبيان إشارات جديدة.»
- `previous` holds the forecast from before the last change, so the console can show what moved.

## 5. Console (the look is in 5b; keep it swappable)
- **Isolate the look.** `adapter.js` turns `/state` into a view model: a pure function with a fixture test. `view.js` only paints it. A redesign must touch only `view.js` and `style.css`.
- **Refresh.** Refetch `/state` on every SSE event. Never compute forecast numbers in the browser.
- **Sections and Arabic copy:**
  - **Header:**
    - «تبيان»;
    - «العناية المركزة · 20 سريرًا · ممرض لكل سريرين»;
    - badge «وضع المحاكاة · مرضى وهميون»;
    - the clock;
    - feed status «خط حكيم يعمل» or «خط حكيم مقطوع»;
    - the switch «افصل خط حكيم» / «أعد وصل الخط».
  - **Tonight:**
    - a big `nurses_needed`, then «ممرضين مطلوبين»;
    - status «العدد يكفي», «ينقص ممرض واحد», «ينقص ممرضان» or «ينقص {n} ممرضين»;
    - the `action_line_ar`;
    - «{p80} سرير مطلوب بمستوى P80 · المدى المعقول {p10}–{p90}»;
    - «قبل آخر إشارة: {previous}» when it changed;
    - «آخر حساب: 2,000 مستقبل خلال {ms} ms».
  - **72 hours:** 9 columns, one per shift. Each shows:
    - a P10–P90 band and the P80 marker, with the previous P80 as a hollow ring;
    - a dashed line for staffed beds;
    - nurses needed vs roster as text, plus an icon for short (never colour alone);
    - label «أسرّة مطلوبة عند بداية كل مناوبة، بمستوى التخطيط P80».
    - Clicking a column shows that shift in the Tonight panel.
  - **Pre-alert form:**
    - steppers for red, yellow and green (0–60), cause chips, ETA chips, and the button «أرسل التنبيه»;
    - the note «أعداد فقط: لا أسماء ولا نص حر.»;
    - no text input anywhere.
  - **HL7 traffic:**
    - one row per message: triage, `ADT^A14`, control id, ACK code (AA or AR);
    - the raw message shows on expand.
  - **Reliability ledger:**
    - «تقدير وصول المُبلَّغ عنهم: {mean}% · Beta({a},{b})»;
    - a control «وصل [−] k [+] من n» with «سجّل».
  - **Assumptions:** every parameter with its label, value, kind badge and source.
  - **Log:** the last 20 lines.
- **Feed cut:**
  - every forecast number is hidden, and the stop message shows over the timeline;
  - the form shows the 503 reason and sends nothing.
- **Action line format:** «العناية المركزة، {weekday} {dd/mm} من {start} حتى {end}: الحاجة {n} ممرضين بمستوى P80، وعلى الجدول {r}. {status}.»
- **Accessibility:**
  - real `<button>` and `<label>` elements;
  - touch targets at least 44 px;
  - status shown in text as well as colour.

## 5b. The look (put it all in `console/style.css` as CSS variables)
Reference images are in `design/refs/`; look at them before you style anything:
- `1-beamline-palette.png`: the palette.
- `2-arabic-amber-dashboard.png`: the feel, Arabic RTL.
- `3-telemetry-black-red.png`: big numbers, gauges and thin lines (not its red).
- `5-bento-grid-shapes.jpg`: the shapes.
- `4-lime-medical-everywhere.jpg`: what to avoid.

**Colours.** The idea is eight colours and one accent. Colour carries meaning only.

| Token | Hex | Use | Source |
|---|---|---|---|
| `--page` | `#0B0C0E` | page background | Beamline pin |
| `--surface` | `#151618` | tiles | Beamline pin |
| `--line` | `#26282B` | 1px borders, gridlines | Beamline pin |
| `--text` | `#EFF0F2` | main text, big numbers | Beamline pin |
| `--text-2` | `#ABAEB3` | labels, secondary text | Beamline pin |
| `--accent` | `#5598F9` | buttons, links, focus, selected shift | Beamline pin |
| `--ok` | `#3EC87D` | «العدد يكفي» | Beamline pin |
| `--short` | `#F5A524` | «ينقص», the gap, short shifts | our choice |
| `--triage-red` | `#FB575D` | red triage only | Beamline pin |
| `--triage-yellow` | `#F2C94C` | yellow triage only | our choice |
| `--triage-green` | `#3EC87D` | green triage only | Beamline pin |

Rules for colour:
- **Triage colours** appear only in the pre-alert form and the HL7 rows, and always next to the word (أحمر، أصفر، أخضر).
- **Simulation badge:** a dashed 1px outline in `--text-2` and text only. No new colour.
- **Never:**
  - lime on black;
  - gradient washes or glassmorphism;
  - drop shadows or emoji.
- **One glow** on the whole screen: tonight's gap, `0 0 24px` in `--short` at 35%.

**Shapes.**
- **Bento grid:**
  - 12 columns, 12px gaps;
  - tiles with a 20px radius, `--surface` fill, a 1px `--line` border, no shadow, and 20–24px padding.
- **Pills** for every status: 28px high, fully rounded, with an icon and a word.
- **Numbers:**
  - one huge number per tile, 120–160px, weight 600, tabular digits;
  - a small 13px label in `--text-2` above it.
- **Charts:**
  - P10–P90 band in `--text` at 8%;
  - P80 dot of 10px; previous P80 as a hollow ring;
  - staffed beds as a dashed 1.5px `--text-2` line;
  - short shifts marked in `--short` with an icon.

**Layout at 1440 × 900** (right to left):
- **Row 1, two rows high:**
  - "Tonight" across 4 columns at the start (right);
  - the 72-hour chart across the other 8.
- **Row 3:**
  - pre-alert form, 4 columns;
  - HL7 traffic, 4 columns;
  - reliability ledger, 4 columns.
- **Below:**
  - assumptions and log as collapsible sections;
  - on a phone, every tile stacks.

**Text and motion.**
- **Fonts:**
  - system Arabic fonts only: `"Segoe UI", "SF Arabic", Tahoma, sans-serif`;
  - Western digits;
  - Arabic line height 1.6.
- **Time** runs right to left, and "next" arrows point left.
- **When a value changes:**
  - the number rolls in (500ms);
  - dots and bands move over 700–900ms;
  - everything is still with `prefers-reduced-motion`.

## 6. Demo scenario (all assumptions, and labelled so in the UI)

| Parameter | Value | Kind | Source |
|---|---|---|---|
| capacity | 20 | given | simulated 20-bed ICU, as in the deck |
| ratio | 2 | given | Jordanian Nursing Council 2008, as in the deck |
| roster 07 / 15 / 23 | 9 / 8 / 8 | example | example roster |
| census now | 14 | assumption | demo scenario; in a pilot it comes from the feed |
| ordinary ICU admissions per day | 4.5 | assumption | |
| mean ICU stay | 3.5 days | assumption | |
| arrival prior | Beta(8, 2) = 80% | team | the team's starting assumption |
| ICU probability by triage | red 0.60, yellow 0.20, green 0.02 | assumption | |
| ED to ICU delay | 1–3 h | assumption | |
| planning level | P80 | choice | the hospital chooses |
| futures | 2,000 | choice | |
| seed | 20261126 | choice | |

- **Scripted call:** fire, ETA 30 minutes, 2 red, 3 yellow, 1 green.
- **Reference engine output with these defaults** (Appendix A, measured):
  - tonight, Thu 26/11 23:00, needs **8 nurses vs 8 on the roster before the call**, and **9 vs 8 after it**;
  - the P80 beds for the 9 shifts go from `15 16 16 17 17 17 17 18 18` before to `17 17 18 18 18 18 18 18 18` after.
- **Lock it.** Store the full output in `tests/lock.json`. A change to the model or the defaults must update the lock on purpose, never silently.
- **Tell Abdelrahman.** These numbers come from this engine and differ from slides 7–8 of the deck. Report the new tonight, P80 and ledger numbers so the slides or the spoken words can be matched to them.

## 7. Tests (done means all green, with `npm test`)
1. **Calendar:** 9 shifts; the first is Thu 15:00; tonight is Thu 23:00–07:00; the last is Sun 29/11 07:00.
2. **Determinism:** the same inputs give identical output.
3. **Signals only add:** a signal never lowers any shift and raises at least one.
4. **Staffing:** `nurses_needed` = ceil(min(P80 shown, capacity)/ratio), and `gap` = nurses − roster.
5. **Quantiles are ordered:** P10 ≤ P50 ≤ P80 ≤ P90.
6. **Queue math:** with no signals, the mean census at the last shift is within 0.4 of admits/day × stay + (census − that) × e^(−hours / stay in hours).
7. **Ledger:**
   - Beta(8,2) plus 4 of 6 arrived gives Beta(12,4), mean 0.75;
   - a lower arrival estimate never raises the forecast;
   - a call where 0 arrived adds nothing.
8. **HL7:**
   - an A14 parses back field by field;
   - a valid message gets `MSA|AA|<id>`;
   - a message with PID gets AR;
   - an unknown triage gets AR;
   - MLLP framing round-trips;
   - a duplicate MSH-10 is not counted twice;
   - the inbox line is written before the ACK.
9. **Feed cut:**
   - `/state.forecast` is null and the stop message is set;
   - `POST /prealert` gives 503 with the Arabic reason;
   - the simulator gets "connection refused";
   - reconnecting restores the forecast.
10. **End to end:**
    - after `/reset`, `POST /prealert` with 2/3/1 gives 6 AA ACKs;
    - tonight goes 8 → 9 vs roster 8, matching `tests/lock.json`.
11. **Persistence:** the ledger and the log survive a restart; `/reset` keeps the log.
12. **API hygiene:**
    - unknown body fields get 400;
    - no response contains a name or ID field;
    - `/state` always has `mode: "SIMULATION"`.
13. **Offline:** no `http://` or `https://` URL anywhere in `console/` or `src/`, apart from localhost.
14. **Console adapter:** for a saved `/state` fixture, every number in the view model equals the fixture value.
15. **Speed:** 20 recomputes; print p50 and p95. The target is p95 under 200 ms on the demo laptop.

## 8. Milestones (stop after each, run the tests, report)
1. **Engine.** `config/params.json`, `src/engine/engine.js`, tests 1–7, and `tests/lock.json`.
2. **HL7.** `message.js`, `mllp.js`, the simulator; tests 8 and 13.
3. **Server.** State, API, SSE and log; tests 9–12 and 15.
4. **Console.** The console, styled exactly per 5b; test 14; open it and run the scripted call by hand.
5. **Runbook.** `RUNBOOK.md` and two rehearsals:
   - `npm start`, then open `http://127.0.0.1:8080`;
   - two cold starts with Wi-Fi off;
   - `/reset` before each judge;
   - the scripted call; unplug; reconnect;
   - record a full run as the fallback video;
   - zip the folder to a USB stick.
6. **Later, only after 1–5 are green:**
   - OR list signal: `SIU^S12`; operations happen with a starting 9.3% cancellation (Jordan University Hospital, PMID 28835881); ICU odds per operation type as labelled assumptions; learned in the ledger;
   - a network view of fictional hospitals;
   - census updates from counts-only ADT.

## 9. Report back after each milestone
Three lines:
1. what was built;
2. the test results (passed/failed);
3. any number that changed against `tests/lock.json`.

---

## Appendix A · reference engine (`engine.js`, 19 checks passed in Node)
```js
/* Tebyan engine v0.1
   Counts only: a unit census, counts of reported patients, no names, no IDs, no per-patient output.
   Runs in the browser (window.TebyanEngine) and in Node (module.exports). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TebyanEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Every number the model uses. Labels and sources are in META; "assumption" means nobody measured it yet.
  var PARAMS = {
    capacity: 20,
    ratio: 2,
    rosterDay: 9,
    rosterEve: 8,
    rosterNight: 8,
    census: 14,
    admitsPerDay: 4.5,
    meanLosDays: 3.5,
    priorA: 8,
    priorB: 2,
    qRed: 0.6,
    qYellow: 0.2,
    qGreen: 0.02,
    edDelayMinH: 1,
    edDelayMaxH: 3,
    level: 0.8,
    futures: 2000,
    seed: 20261126
  };

  var META = [
    { key: 'capacity', label: 'أسرّة العناية', min: 1, max: 200, step: 1, kind: 'given', src: 'عناية محاكاة بـ 20 سريرًا، كما في الديك' },
    { key: 'ratio', label: 'مرضى لكل ممرض في العناية', min: 1, max: 6, step: 1, kind: 'given', src: 'المجلس التمريضي الأردني 2008، كما في الديك' },
    { key: 'rosterDay', label: 'ممرضون على جدول 07:00', min: 0, max: 100, step: 1, kind: 'example', src: 'جدول مثال (9 / 8 / 8). في التجربة: جدول الوحدة' },
    { key: 'rosterEve', label: 'ممرضون على جدول 15:00', min: 0, max: 100, step: 1, kind: 'example', src: 'جدول مثال' },
    { key: 'rosterNight', label: 'ممرضون على جدول 23:00', min: 0, max: 100, step: 1, kind: 'example', src: 'جدول مثال' },
    { key: 'census', label: 'مرضى العناية الآن', min: 0, max: 200, step: 1, kind: 'assumption', src: 'افتراض سيناريو العرض. في التجربة يأتي من خط حكيم' },
    { key: 'admitsPerDay', label: 'دخولات عادية للعناية باليوم', min: 0, max: 100, step: 0.1, kind: 'assumption', src: 'افتراض' },
    { key: 'meanLosDays', label: 'متوسط البقاء في العناية (يوم)', min: 0.2, max: 60, step: 0.1, kind: 'assumption', src: 'افتراض' },
    { key: 'priorA', label: 'بداية تقدير الوصول: وصلوا', min: 0.1, max: 1000, step: 0.1, kind: 'team', src: 'افتراضنا من الديك: Beta(8,2) = 80%' },
    { key: 'priorB', label: 'بداية تقدير الوصول: لم يصلوا', min: 0.1, max: 1000, step: 0.1, kind: 'team', src: 'افتراضنا من الديك' },
    { key: 'qRed', label: 'احتمال دخول العناية · أحمر', min: 0, max: 1, step: 0.01, kind: 'assumption', src: 'افتراض' },
    { key: 'qYellow', label: 'احتمال دخول العناية · أصفر', min: 0, max: 1, step: 0.01, kind: 'assumption', src: 'افتراض' },
    { key: 'qGreen', label: 'احتمال دخول العناية · أخضر', min: 0, max: 1, step: 0.01, kind: 'assumption', src: 'افتراض' },
    { key: 'edDelayMinH', label: 'من الطوارئ إلى العناية: أقل مدة (ساعة)', min: 0, max: 48, step: 0.5, kind: 'assumption', src: 'افتراض' },
    { key: 'edDelayMaxH', label: 'من الطوارئ إلى العناية: أطول مدة (ساعة)', min: 0, max: 48, step: 0.5, kind: 'assumption', src: 'افتراض' },
    { key: 'level', label: 'مستوى التخطيط', min: 0.5, max: 0.99, step: 0.01, kind: 'choice', src: 'P80 افتراضيًا، والمستشفى يختار' },
    { key: 'futures', label: 'عدد المستقبلات لكل تحديث', min: 200, max: 20000, step: 100, kind: 'choice', src: '2,000 كما في الديك' }
  ];

  function clone(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }

  function clean(p) {
    var out = clone(PARAMS);
    for (var i = 0; i < META.length; i++) {
      var m = META[i], v = Number(p && p[m.key]);
      if (!isFinite(v)) v = PARAMS[m.key];
      out[m.key] = Math.min(m.max, Math.max(m.min, v));
    }
    if (out.edDelayMaxH < out.edDelayMinH) out.edDelayMaxH = out.edDelayMinH;
    out.capacity = Math.round(out.capacity);
    out.ratio = Math.round(out.ratio);
    out.futures = Math.round(out.futures);
    out.seed = (p && isFinite(Number(p.seed))) ? Number(p.seed) >>> 0 : PARAMS.seed;
    return out;
  }

  // Seeded random numbers, so the same inputs always give the same forecast.
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function poisson(rng, lam) {
    if (lam <= 0) return 0;
    var L = Math.exp(-lam), k = 0, p = 1;
    do { k++; p *= rng(); } while (p > L);
    return k - 1;
  }
  function normal(rng) {
    var u = 1 - rng(), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function gamma(rng, k) {
    if (k < 1) return gamma(rng, 1 + k) * Math.pow(rng(), 1 / k);
    var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      var x, v;
      do { x = normal(rng); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      var u = rng();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
    }
  }
  function betaDraw(rng, a, b) { var x = gamma(rng, a), y = gamma(rng, b); return x / (x + y); }
  function quantile(sorted, q) {
    var pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  }
  function r1(x) { return Math.round(x * 10) / 10; }

  var WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var SHIFT_HOURS = [7, 15, 23];
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // The next n shift starts (07:00, 15:00, 23:00) strictly after now.
  function shiftStarts(now, n) {
    var out = [], d = new Date(now.getTime());
    d.setMinutes(0, 0, 0);
    while (out.length < n) {
      d = new Date(d.getTime() + 3600000);
      var h = d.getHours();
      if (SHIFT_HOURS.indexOf(h) >= 0) {
        var end = new Date(d.getTime() + 8 * 3600000);
        out.push({
          offMin: Math.round((d.getTime() - now.getTime()) / 60000),
          hour: h,
          weekday: WEEKDAYS[d.getDay()],
          dmy: pad(d.getDate()) + '/' + pad(d.getMonth() + 1),
          start: pad(h) + ':00',
          end: pad(end.getHours()) + ':00'
        });
      }
    }
    return out;
  }
  function rosterFor(p, hour) { return hour === 7 ? p.rosterDay : (hour === 15 ? p.rosterEve : p.rosterNight); }

  // Nurses needed for a planning bed count: ceil(min(beds, capacity) / ratio), on the one-decimal value shown.
  function nursesFor(bedsShown, p) {
    var b = Math.min(bedsShown, p.capacity);
    return Math.ceil(b / p.ratio - 1e-9);
  }

  var TRIAGES = ['red', 'yellow', 'green'];

  /* Forecast the unit for the next 9 shifts.
     Baseline: today's census, each patient leaves with a constant hazard (mean stay = meanLosDays),
       ordinary admissions arrive as a Poisson stream (admitsPerDay). Counts only.
     Signals: each reported patient arrives with probability drawn from the ledger, Beta(a, b),
       and goes to the ICU with the probability for their triage colour.
     The baseline and the signals use separate random streams, so a new signal can only add beds. */
  function forecast(params, signals, ledger, now) {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var p = clean(params);
    var shifts = shiftStarts(now, 9);
    var N = p.futures, step = 30, H = shifts[shifts.length - 1].offMin;
    var hz = 1 - Math.exp(-step / (p.meanLosDays * 1440));
    var lam = p.admitsPerDay * step / 1440;
    var meanLosMin = p.meanLosDays * 1440;
    var q = { red: p.qRed, yellow: p.qYellow, green: p.qGreen };
    var S = shifts.length, i, f, s;
    var total = [];
    for (s = 0; s < S; s++) total.push(new Float64Array(N));
    var sigs = signals || [];
    var la = ledger ? ledger.a : p.priorA, lb = ledger ? ledger.b : p.priorB;

    for (f = 0; f < N; f++) {
      var rb = mulberry32((p.seed + Math.imul(f + 1, 2654435761)) >>> 0);
      var c = Math.round(p.census), si = 0;
      for (var t = 0; t <= H; t += step) {
        while (si < S && shifts[si].offMin <= t) { total[si][f] = c; si++; }
        var d = 0;
        for (i = 0; i < c; i++) if (rb() < hz) d++;
        c = c - d + poisson(rb, lam);
      }
      if (sigs.length) {
        var rs = mulberry32(((p.seed ^ 0x9E3779B9) + Math.imul(f + 1, 40503)) >>> 0);
        var paCall = betaDraw(rs, la, lb);
        for (var g = 0; g < sigs.length; g++) {
          var sg = sigs[g];
          var pa = (sg.arrived === null || sg.arrived === undefined) ? paCall : sg.arrived / Math.max(1, sg.total);
          for (var k = 0; k < TRIAGES.length; k++) {
            var tri = TRIAGES[k], n = (sg.counts && sg.counts[tri]) || 0;
            for (var j = 0; j < n; j++) {
              var arrives = rs() < pa, icu = rs() < q[tri];
              var delay = (p.edDelayMinH + rs() * (p.edDelayMaxH - p.edDelayMinH)) * 60;
              var los = -Math.log(1 - rs()) * meanLosMin;
              if (!arrives || !icu) continue;
              var ta = (sg.atMin || 0) + (sg.etaMin || 0) + delay;
              for (s = 0; s < S; s++) {
                var at = shifts[s].offMin;
                if (at >= ta && at < ta + los) total[s][f] += 1;
              }
            }
          }
        }
      }
    }

    var out = shifts.map(function (sh, idx) {
      var arr = Array.prototype.slice.call(total[idx]).sort(function (a, b) { return a - b; });
      var mean = 0; for (i = 0; i < arr.length; i++) mean += arr[i]; mean /= arr.length;
      var plan = r1(quantile(arr, p.level));
      var roster = rosterFor(p, sh.hour);
      var nurses = nursesFor(plan, p);
      return {
        offMin: sh.offMin, hour: sh.hour, weekday: sh.weekday, dmy: sh.dmy, start: sh.start, end: sh.end,
        p10: r1(quantile(arr, 0.1)), p50: r1(quantile(arr, 0.5)), p90: r1(quantile(arr, 0.9)),
        plan: plan, mean: r1(mean),
        overCapacity: plan > p.capacity ? r1(plan - p.capacity) : 0,
        roster: roster, staffedBeds: Math.min(p.capacity, roster * p.ratio),
        nurses: nurses, gap: nurses - roster
      };
    });
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    return { shifts: out, futures: N, level: p.level, ms: Math.round(t1 - t0), params: p };
  }

  // The reliability ledger for ambulance pre-alerts: Beta(a, b), updated with what actually arrived.
  function ledgerInit(p) { var c = clean(p); return { a: c.priorA, b: c.priorB, calls: 0, reported: 0, arrived: 0 }; }
  function ledgerUpdate(l, arrived, reported) {
    return { a: l.a + arrived, b: l.b + (reported - arrived), calls: l.calls + 1, reported: l.reported + reported, arrived: l.arrived + arrived };
  }
  function ledgerMean(l) { return l.a / (l.a + l.b); }

  return {
    PARAMS: PARAMS, META: META, clean: clean,
    forecast: forecast, shiftStarts: shiftStarts, nursesFor: nursesFor,
    ledgerInit: ledgerInit, ledgerUpdate: ledgerUpdate, ledgerMean: ledgerMean,
    _rng: { mulberry32: mulberry32, poisson: poisson, betaDraw: betaDraw, quantile: quantile }
  };
});
```

## Appendix B · reference HL7 layer (`hl7.js`)
```js
/* Tebyan HL7 v2 layer v0.1
   Pre-alerts arrive as ADT^A14 (pending admit), one message per reported patient, with our own ZPA segment:
   ZPA|signal id|n/total|triage|cause code|ETA minutes
   No PID segment: Tebyan takes counts only, so a message that carries patient identity is refused. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TebyanHL7 = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SEG = '\r';
  var TRIAGE_CODE = { red: 'RED', yellow: 'YELLOW', green: 'GREEN' };
  var CODE_TRIAGE = { RED: 'red', YELLOW: 'yellow', GREEN: 'green' };
  var IDENTITY_SEGMENTS = ['PID', 'NK1', 'GT1', 'IN1', 'DG1', 'OBX'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ts(d) {
    return '' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  }

  function a14(o) {
    return [
      'MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|' + ts(o.at) + '||ADT^A14^ADT_A05|' + o.controlId + '|P|2.5',
      'EVN|A14|' + ts(o.at),
      'PV1|1|E|ICU',
      'ZPA|' + o.signalId + '|' + o.index + '/' + o.total + '|' + TRIAGE_CODE[o.triage] + '|' + o.cause + '|' + o.etaMin
    ].join(SEG);
  }

  function parse(msg) {
    var lines = String(msg).split(/\r\n|\r|\n/).filter(function (l) { return l.length > 0; });
    var segs = lines.map(function (l) { return l.split('|'); });
    var out = { segments: segs.map(function (s) { return s[0]; }), ok: false };
    var msh = null, zpa = null;
    for (var i = 0; i < segs.length; i++) {
      if (segs[i][0] === 'MSH') msh = segs[i];
      if (segs[i][0] === 'ZPA') zpa = segs[i];
    }
    if (!msh) return out;
    out.sendApp = msh[2] || ''; out.sendFac = msh[3] || '';
    out.recvApp = msh[4] || ''; out.recvFac = msh[5] || '';
    out.time = msh[6] || ''; out.type = msh[8] || ''; out.controlId = msh[9] || ''; out.version = msh[11] || '';
    if (zpa) {
      var nt = (zpa[2] || '').split('/');
      out.zpa = {
        signalId: zpa[1] || '', index: Number(nt[0]), total: Number(nt[1]),
        triage: CODE_TRIAGE[zpa[3]] || null, cause: zpa[4] || '', etaMin: Number(zpa[5])
      };
    }
    out.ok = true;
    return out;
  }

  // Checks one parsed pre-alert. Returns { ok, reason } with an Arabic reason when refused.
  function validate(m) {
    if (!m || !m.ok) return { ok: false, reason: 'رسالة غير مفهومة: لا يوجد مقطع MSH.' };
    for (var i = 0; i < m.segments.length; i++) {
      if (IDENTITY_SEGMENTS.indexOf(m.segments[i]) >= 0) return { ok: false, reason: 'الرسالة فيها بيانات هوية (' + m.segments[i] + '). تبيان يقبل أعدادًا فقط.' };
    }
    if (m.type.indexOf('ADT^A14') !== 0) return { ok: false, reason: 'نوع الرسالة ليس تنبيهًا مسبقًا (ADT^A14).' };
    if (!m.controlId) return { ok: false, reason: 'رقم الرسالة (MSH-10) ناقص.' };
    if (!m.zpa) return { ok: false, reason: 'مقطع ZPA ناقص.' };
    if (!m.zpa.triage) return { ok: false, reason: 'لون الفرز غير معروف. تبيان لا يخمّنه.' };
    if (!(m.zpa.etaMin >= 0)) return { ok: false, reason: 'وقت الوصول غير صالح.' };
    return { ok: true, reason: '' };
  }

  function ack(m, ok, at, reason) {
    var id = (m && m.controlId) || 'UNKNOWN';
    return [
      'MSH|^~\\&|TEBYAN|ICU-DEMO|' + ((m && m.sendApp) || '') + '|' + ((m && m.sendFac) || '') + '|' + ts(at) + '||ACK^A14^ACK|ACK-' + id + '|P|2.5',
      'MSA|' + (ok ? 'AA' : 'AR') + '|' + id + (ok ? '' : '|' + String(reason || '').replace(/[|\r\n]/g, ' '))
    ].join(SEG);
  }

  return { a14: a14, parse: parse, validate: validate, ack: ack, ts: ts, SEG: SEG };
});
```
