# Fix plan · work contract (Wed 2/12, 12:00)

`TEBYAN_FIX_PLAN.md` (project root) is the spec; this file says **who builds what, against which data**, so seven
people can work at once. Read the spec sections named for your stream, then this file, then the code.

## 0. Rules for everyone (hard)

- `tests/lock.json` never changes; never run `tests/update-lock.js`. Counts only. Every number on screen comes from
  the server (the adapter has no `Math.`; a test checks). Simulation stays visible. No outbound URLs in `src/` or
  `console/` (test 13 scans every file there, binaries included).
- Never kill `node.exe` or `msedge.exe` by image name (`taskkill /IM`, `Stop-Process -Name`, `pkill`): only the PID
  you started. The owner has private Edge windows open.
- Never deploy, never touch `cloudflare/`, `film/`, `tools/film/`, `dist/`, `backups/`. No git, no network calls
  outside 127.0.0.1. Run node with the keys unset: `env -u OPENAI_API_KEY -u ANTHROPIC_API_KEY node …` (bash) or
  `Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue` in your own PowerShell window. Never print env vars.
- Files are UTF-8 with LF endings. Do not write files through bash heredocs that contain backslashes (`\t`, `\a`
  get mangled here); use the Write/Edit tools.
- **Ownership.** Edit only the files your stream owns (§2). A *shared* file (marked S) is edited only with the
  Edit tool, in small hunks inside your own functions, re-reading when an edit fails because someone else changed
  the file. Never rewrite a shared file whole, never reformat it, never move someone else's code.
- **Strings.** Every word on screen comes from `console/i18n/{ar,en}.json`. Do **not** edit those two files by hand:
  write your keys to `tools/i18n/strings-<stream>.json` as `{ "key": ["عربي", "English"] }` (null deletes a key)
  and run `node tools/i18n/add.js tools/i18n/strings-<stream>.json`. It merges into both files under a lock. Prefix
  new keys with your stream's namespace (§2). Arabic: Jordanian-clinical register as the existing strings; English:
  plain. Western digits.
- **Tests.** New tests go in your own new file `tests/fix-<stream>.test.js`. You may change an existing test only
  where your stream changes that behaviour on purpose; say which assertion and why in your report. Run your own
  tests often; run the full `npm test` before you report. Tests start servers on free ports, so parallel runs are
  safe. A failure in another stream's area: note it in your report, do not fix it.
- **Your dev server and stills:** your own port and CDP port (§2). Start the server with
  `node -e "require('./src/server/main.js').start({httpPort:<port>, mllpPort:0, dataDir:require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tebyan-<stream>-')), quiet:true})"`
  in the background and stop it by its PID. Stills: `CDP_PORT=<cdp> node tools/shots.js http://127.0.0.1:<port> <scratch-dir> "<script>"`
  (read the header of `tools/shots.js`). Put stills in your scratchpad, not in `docs/screens/`.
- **Look (art direction v6 + fix plan §3):** colours only through `var(--…)` tokens from `console/style.css`; data
  colours are levels (stable/warning/critical/info), never the brand teal/petrol. Numbers and text never fade in;
  only a change highlight animates, and `prefers-reduced-motion` turns it off. Touch targets ≥ 44px. One primary
  button per task, using `h.busy(button, 'send'|'save')` so it shows «جارٍ الإرسال…»/«جارٍ الحفظ…» at once.
  P80, times and ids isolated LTR (`c.ltr()` in the adapter, `h.ltr()` in the view). Never «100%»: `c.pct()` prints
  `>99.5%`. A before/after pair of shares: `c.pair(now, before)` (one decimal when the whole percents would match).
  «مصادر الأرقام» under every forecast: `h.sourcesLink()`. A disabled control says why: `h.disable(button, reason)`.
- **Film hooks.** The film (`tools/film/take.js`) frames elements by selector. Put the `data-film="…"` attributes
  listed in §5 on your elements; keep them stable once added.
- **Deadline: 15:45.** Then stop, leave the tree green for your files, and report (§6). Work in the order of your
  list: the first items matter most. Whatever is not done goes into your report's "not done" list.
- Log every decision that goes beyond the spec as one line in your report (the integrator writes `docs/DECISIONS.md`).

## 1. Shared helpers already in place (use them; do not duplicate)

- Adapter `ctx(dict)` (`console/adapter.js`): `c.T c.R c.L c.num c.pct c.pct1 c.pair c.ltr c.range c.signed c.hhmm c.when …`.
- View `TebyanView.h` (`console/view.js`): `el txt clear segs btn label disable icon card cardHead pageHead guard
  stopBlock meta setMeta flash DecisionCard logo busy sourcesLink ltr H`.
- Strings already added: `busy.send busy.save src.link pct.over chg.pair chg.tiny chg.none state.retry state.failed`.
- `tools/i18n/add.js` (strings), `tools/shots.js` (stills; honours `CDP_PORT`).

## 2. Streams, owners, ports

| Stream | Owns (S = shared, Edit-only, own hunks) | i18n prefix | Port / CDP |
|---|---|---|---|
| **S1 server data** | `src/engine/engine.js` (additions only), `src/server/state.js`, `src/sim/**`, `src/hl7/**`, `config/nurse-pool.json` (new), `config/calls.json`, `tests/make-fixtures.js`, `tests/fixtures/*`, `src/server/api.js` (S: the new data routes), `tests/requests.test.js`, `tests/m6-*.test.js`, `tests/ems*.test.js`, `tests/hl7*.test.js`, `tests/feed.test.js`, `tests/ledger.test.js` | `srv.` | 18101 / 9371 |
| **S2 server access** | `config/rbac.json`, `src/server/session.js`, `src/server/scope.js` (new), `src/server/health.js` (new), `src/server/main.js`, `src/server/api.js` (S: `/state`, `/events`, session, users, health routes), `tests/helpers.js`, `tests/rbac.test.js`, `tests/api.test.js`, `tools/checkpoint.js`, `tools/gen-system-doc.js`, `docs/SYSTEM.md` | `acc.` | 18102 / 9372 |
| **B1 shell & look** | `console/app.js`, `console/view.js` (frame, sign-in, roles page, drawer → demo bar, account menu; the helpers block is S), `console/style.css`, `console/index.html`, `console/i18n.js`, `tests/console.test.js` (S: the shell/i18n tests), `tests/contrast.test.js`, `tests/stage.test.js` (`tools/ui-check.js` moved to a separate worker at 12:30) | `sh.` | 18103 / 9373 |
| **B2 nursing & beds** | `console/pages-decide.js` (risk, requests, alerts, why), `console/pages-network.js` (network, transfers), `console/pages-whatif.js`, `console/pages-beds.js` (new: capacity, myrequests), `console/decide.css` | `nb.` | 18104 / 9374 |
| **B3 admin, platform, reports** | `console/pages-admin.js` (units, planning, users ← moved here from pages-signals.js), `console/pages-platform.js` (health, hakeem, hospitals + detail, assumptions, audit), `console/pages-reports.js` (briefing, ledger), `console/admin.css` | `ap.` | 18105 / 9375 |
| **C Tonight & 72h** | `console/pages-tonight.js`, `console/floorplan.js`, `console/tonight.css`, `console/adapter.js` (S: `tonight`, `hours72`, `strip`, `distModel`, `fanModel`, `decisionModel` and new tonight helpers), `console/charts.js` (S: the fan chart) | `tn.` | 18106 / 9376 |
| **D EMS & signals** | `console/pages-ems.js`, `console/pages-signals.js` (incoming, ems-sent, orlist, census; *not* users), `console/ems.css`, `console/audio/**` (read-only unless a call file is wrong) | `em.` | 18107 / 9377 |

New script tags (`pages-beds.js`) go into `index.html` through B1: B2 creates the file, B1 adds the tag right after
`pages-network.js` when it first edits `index.html` (B1 does this at once; the file may start empty).
The users page moves: B3 copies its `page('users', …)` block into `pages-admin.js` and then deletes it from
`pages-signals.js` (one cut); D does not touch that block.

## 3. Data contract (S1 + S2 build it; everyone codes against it)

S1 adds these to `state.snapshot()` **first** (by 12:45, real values or honest stubs with the right shape), then
makes them real. S2 scopes the snapshot per role. Names are final; if something must change, S1/S2 changes this
file too and says so in the report.

### 3.1 New fields (S1)

- `forecast.shifts[i].bed_odds`: array of length 21; `bed_odds[k]` (k = 1..20) is the share of the 2,000 futures
  needing **at least k beds** (same rounding as `p_short`: one decimal); `bed_odds[0] = null`. Built from the
  futures' totals (or `hist`). Tests: `bed_odds[staffed_beds + 1] === p_short`,
  `bed_odds[staffed_beds + 3] === p_short_plus1` (ratio 2), lock unchanged. Cross-check only (never tune): tonight
  after the fire call ≈ 15: 67.9, 16: 48.5, 17: 31.1, 18: 18.1, 19: 9.1, 20: 3.4.
- Coverage per shift: `roster` stays the **confirmed** roster (base + confirmed extras); new `roster_planned`,
  `staffed_beds_planned`, `p_short_planned` (re-counted on the same futures at the planned roster),
  `planned_extra` (approved or assigned, not yet confirmed), `confirmed_extra`.
- `times`: `{ scenario: ISO, scenario_label_ar, scenario_label_en, engine_run_at: real ISO (+02:00) of the last
  engine run, data_at: real ISO of the last data received (HL7, call, OR list, census) or null, tonight_label_ar:
  «الليلة · الخميس 26/11», tonight_label_en: "Tonight · Thu 26/11" }`.
- `unit.now`: `{ label_ar, label_en, start, end, roster, staffed_beds, census }`: the shift running at the scenario
  clock (for Tonight's «الآن» view).
- `hospital`: `{ id: 'A', name_ar, name_en }` (from `config/network.json`, the `self` entry).
- Requests (spec §5): `status` ∈ `pending → approved → assigned → confirmed → on_shift`, or `declined`,
  `cancelled`. Each: `{ id, shift_key, extra, status, unit_ar, unit_en, requester_role: 'icu', owner_role:
  'nursing', reason_ar, reason_en, created_at, history: [{ status, at, role, note_ar, note_en }], nurse: null |
  { id, qual_ar, qual_en, pool_ar, pool_en } }`. Approve raises **planned** coverage only; confirm raises the
  roster (`extras`) and recomputes.
- `nurse_pool`: `[{ id: 'N-014', qual: 'icu'|'general', qual_ar, qual_en, pool_ar, pool_en, eligible: bool,
  assigned: [shift_key] }]` from `config/nurse-pool.json` (IDs and qualifications only, no names).
- Transfers (spec §5): `stage` ∈ `proposed → awaiting_receiver → accepted → awaiting_transport → departed →
  arrived → complete`, or `cancelled` (before departed). `history: [{ stage, at, role }]`. The census changes only
  at `departed`; until then the effect is `planned` (`census.planned_out`, labelled «مشروط بالتنفيذ»).
- Alerts (spec §1.4), re-evaluated after **every** input over all 9 shifts: `{ id, shift_key, weekday_ar,
  weekday_en, date_dmy, start, severity: 'warning'|'critical', status: 'new'|'ongoing'|'rising'|'falling'|'closed',
  p_at_trigger, p_now, p_prev, triggered_at, updated_at, closed_at, owner_role: 'nursing', acked: null | { role, at },
  cause_ar, cause_en, history: [{ at, p, status }] (last 8) }`; plus `alert_policy: { warn, urgent, scope_h: 72,
  text_ar, text_en }`.
- Signals (EMS calls): add `status: 'active'|'cancelled'|'replaced'`, `ack_at`, `replaces`, `replaced_by`.
- OR lists: `cancelled` is `null` until recorded; add `corrections: [{ at, from, to, reason }]`.
- `planning_preview`: `[{ level: 0.75|0.8|0.9, label: 'P75'|'P80'|'P90', nurses: [9], changed: n }]`, from the same
  futures (no new engine run needed).

### 3.2 New endpoints (S1 implements; S2 adds every one to `config/rbac.json` `endpoints` at once)

| Endpoint | Role (act) | Body → result |
|---|---|---|
| `POST /requests/decide` | nursing | `{request_id, decision: approve\|decline}`; a second approve → **409** |
| `POST /requests/assign` | nursing | `{request_id, nurse_id}`; nurse already on that shift → **409**; not eligible → 400 |
| `POST /requests/confirm` | nursing | `{request_id}` (must be `assigned`) → roster rises, recompute |
| `POST /requests/start` | icu | `{request_id}` (must be `confirmed`) → `on_shift` |
| `POST /requests/cancel` | icu | `{request_id}` (not yet confirmed) |
| `POST /transfers/advance` | beds | `{transfer_id, to}`: the next stage or `cancelled` |
| `POST /orlist/reconcile` | icu | `{list_id, cancelled}`: `cancelled` required, 0..total |
| `POST /orlist/correct` | icu | `{list_id, cancelled, reason: 'entry_error'\|'or_update'\|'late_cancel'}`, logged |
| `POST /orlist` (send list) | super | as today (the simulated Hakeem list) |
| `POST /census` (send update) | super | as today |
| `POST /prealert/cancel` | ems | `{signal_id}`: HL7 cancel (ADT^A27) over MLLP; the forecast drops the signal |
| `POST /prealert/update` | ems | `{signal_id, red, yellow, green, cause, eta_min}`: a cancel plus a new pre-alert with `replaces` |
| `POST /settings/units/preview` | admin | as `/settings/units`, applies nothing, returns the per-shift effect |
| `POST /users/role`, `POST /users/active` | admin | `{user_id, role}` / `{user_id, active}`; this session only (S2) |

### 3.3 Per-role `/state` (S2: `src/server/scope.js`, lists in `config/rbac.json` → `"state"`)

Every signed-in payload has the FRAME: `version, mode, role, clock, clock_label_ar, clock_label_en, times, hospital`.
A session with no role gets the FRAME only (tests get the full snapshot through a start option, §4 S2).

| Role | Keys besides the FRAME |
|---|---|
| ems | `receiver` (`{accepting}`), `calls`, `signals` (own calls only: id, received_at, counts, total, cause, eta_min, acks_aa, status, ack_at, replaces, replaced_by; no `arrived`), `choices` |
| icu | `unit, feed, stop_message_ar, stop_message_en, forecast, contrib, decisions, alerts, alert_policy, signals, or_lists, census, requests, ledger, params, choices` |
| nursing | `unit, feed, stop_message_ar, stop_message_en, forecast, contrib, decisions, alerts, alert_policy, requests, nurse_pool, ledger, ledger_priors, or_ledger, settings, params, signals, census, choices` |
| beds | `unit, feed, stop_message_ar, stop_message_en, network, transfers, census, census_updates, decisions, params` |
| admin | `unit, feed, settings, planning_preview, users, audit` (this hospital) |
| super | `feed, health, hl7_recent, hospitals, params, audit, log_recent, or_script, or_lists, census_updates, choices` (**no** `forecast`, `contrib`, `decisions`, `requests`, `alerts`, `network`) |

EMS never gets `forecast, network, params, requests, alerts, log_recent, unit, feed, census, contrib, decisions`.
If your page needs a key its role does not get, add it to that role's list in `config/rbac.json` → `"state"` (the
one exception to ownership; one small Edit) and say so in your report. Never give EMS hospital data.

### 3.4 Workspaces (S2 in `config/rbac.json`; B1 draws the menu from the session)

`session.view()` gains `menu: [page ids in order]` (first = home), `hospital`, and `account: { role, hospital }`.
Pages reachable but not in the menu stay in the matrix (`assumptions` for icu/nursing/beds through
«مصادر الأرقام»). Pages no longer in any menu: `why` (a panel in Tonight and 72h), `alerts` (inside risk; a banner
on Tonight), `orlist`, `census` (their actions move: super sends lists and census from `hakeem`; ICU records OR
cancellations in `incoming`).

| Role | Menu (home first) |
|---|---|
| ems | `ems-new`, `ems-sent` |
| icu | `tonight`, `hours72`, `incoming`, `myrequests`, `briefing` |
| nursing | `risk`, `requests`, `whatif`, `hours72`, `ledger` |
| beds | `network`, `transfers`, `capacity` |
| admin | `units`, `planning`, `users`, `audit` |
| super | `health`, `hakeem`, `hospitals`, `assumptions`, `audit` |

No «للاطّلاع» stamps anywhere. Super has no clinical page in its matrix.

### 3.5 S2 as built (12:30; additions only, no name above changed)

- `GET /session`: `menu` (`[]` signed out), `hospital: {id, name_ar, name_en}`, `account: {role, hospital}` (`hospital`
  null for ems and super; `account` null signed out), `roles[i] = {id, home, menu}`, `pages` = every page the role may
  open (menu first, then `assumptions`), `acts`, `sections` (old shell), `matrix` (admin only).
- Acts (for `ses.acts`): `requests:create` (icu, checked on Tonight), `requests:decide|assign|confirm` (nursing),
  `requests:start|cancel` (icu, «طلباتي»), `alerts` (nursing, on `risk`), `network` (beds: decide a transfer),
  `transfers` (beds: advance a stage), `ems-new`, `ems-sent` (ems: send / update or cancel), `incoming` (icu: arrivals,
  OR reconcile and correct), `whatif` (nursing), `units`, `planning`, `users` (admin), `hakeem` (super: OR list and
  census), `tonight` (icu). An endpoint of the matrix not built yet already answers 403 to the roles it refuses.
- `/state` extras: `users: [{id: 'U-101', role, hospital: 'A', status: 'active'|'inactive', changed}]` (admin; this
  session's copy; `POST /users/role {user_id, role}` and `POST /users/active {user_id, active: bool}` answer
  `{user, users}`; 404 unknown id, 400 a role other than icu/nursing/beds/admin, 409 the last active admin; the state
  version does not change, so use the answer or refetch). `audit: [{seq, at, role|null, hospital: 'A'|null, event,
  action_ar, action_en, detail}]` newest first (admin: hospital A only; super: all, and platform lines have
  `hospital: null`; for super the shift forecast numbers are left out of `audit` and `log_recent`). `health` as §4 S2
  item 6 plus `data.feed_connected`, `engine.run_at`, `last_check.report` (`'test-report.txt'`, served as text).
  `hospitals: [{id, name_ar, name_en, self, units: [{id, name_ar, name_en, capacity, ratio, roster: {day, eve, night},
  census_now}], data: {kind: 'live'|'assumption', fresh, data_at}, integration: {status: 'connected'|'cut'|'demo',
  status_ar, status_en, message_at}}]`. EMS `receiver: {accepting}` = the feed is connected.
- Tests: `startServer()` turns `testFullState` on; `http(port, 'GET', '/state')` reads as a session that never signs
  in (the whole state, plus every extra above); `http(port, 'GET', '/state', undefined, { as: 'icu' })` reads that
  role's payload. Scope tests start with `startServer({ testFullState: false })`.

### 3.6 S1 additions (13:20; §7 item 9; additions only, no name above changed)

Every value is the engine's (or the measured count); pages print these as they are and never subtract or divide.

- `forecast.shifts[i].nurse_balance`: whole number, `roster − nurses_needed` (= −`gap`; the confirmed roster).
  Tonight's KPI is the tonight row's value (after S001: 8 − 9 = −1).
- `forecast.shifts[i].bed_balance`: whole number, `staffed_beds − ceil(p80)` (`p80` has one decimal; a bed is whole,
  as in `nurses_needed` and the network's `free_p80`). Negative = beds short at P80.
- `forecast.shifts[i].sources`: `{ current, routine, signals: [{ id, mean }], or_list, total, staffed }`: the mean
  census at the shift start over the same 2,000 futures, split by origin. `current` = patients in the unit now who
  are still there; `routine` = ordinary admissions still there; `signals` = each active EMS call's arrivals still
  there, in the order of `signals` (`[]` without a call; a call that brings nobody, 0 arrived, is left out);
  `or_list` = Hakeem OR-list patients still there (0 without a list; a fourth source, draw it only when > 0). One
  decimal, rounded like `share()` (toFixed(1)). `total` = the mean census (the parts add up to it within ±0.1 of
  rounding; `total` may differ from `mean` by 0.1 at an exact half); `staffed` = that shift's `staffed_beds`.
  Tonight after S001 (fixture): 11.9 + 2.3 + S001 1.3 = 15.5 vs 16.
- `unit.now.free_staffed`: whole number, `staffed_beds − census` now (negative = patients above the staffed beds).
  `unit.now.occupancy_pct`: whole number, `round(census × 100 / unit.capacity)` (14/20 → 70).
- Network cells (built at night, documented here): `network.horizons[k] = { key: 'now'|'h24'|'h48'|'h72', label_ar,
  label_en, shift_key, shift_label_ar, shift_label_en }` (h24/h48/h72 = the 1st/2nd/3rd 07:00 shift start in the
  72 h list); `network.hospitals[j] = { id, name_ar, name_en, self, travel_min, capacity, census_now, cells, … }`;
  `cells[k] = { key, free_p80, p_no_free, band, staffed_beds, p80, free, free_p10, free_p50 }`. `free_p80` = free
  staffed beds at P80 (`staffed_beds − ceil(p80)`, signed; `free` is the same number); `p_no_free` = % of the
  futures with no free staffed bed (need ≥ staffed beds; `share()`, one decimal). `now` uses the measured census:
  `free_p80` = staffed beds now − census now, `p_no_free` = 100 when that is ≤ 0, else 0. `band`: `room` (≥ 2),
  `tight` (0–1), `short` (< 0).
- The fixtures carry all of these after `node tests/make-fixtures.js` (S1 regenerates them).

## 4. Streams in order of work

**S1 server data:** (1) the §3.1 fields with the right shapes, by 12:45 (stubs allowed), and regenerate the
fixtures (`node tests/make-fixtures.js`, full snapshots); (2) `bed_odds` real + tests; (3) request steps, nurse pool,
planned/confirmed coverage, the two 409 tests (overlap, second approval); (4) alerts re-evaluated after every input,
statuses, history, policy; (5) transfer stages (census at departed only); (6) OR list: explicit count, correction
with a reason; (7) EMS cancel/update over HL7; (8) `times`, `unit.now`, `planning_preview`, units preview; (9) fix the
existing tests that change on purpose (approval now raises planned coverage only; transfers move counts at
departed). Keep `/decisions` working: the Tonight card's approve creates a request; the nursing card approves;
the network card approves a transfer (→ `awaiting_receiver`).

**S2 server access:** (1) `config/rbac.json`: `endpoints` for every §3.2 route (at once, so nothing new is open),
`workspaces`, `state` lists, the pruned matrix, the new page ids (`myrequests`, `capacity`), acts; (2)
`session.view()`: `menu`, `hospital`, `account`; (3) `src/server/scope.js` + `/state` per role, and a
`testFullState` start option that `tests/helpers.js` `startServer` turns on by default so the older tests still read
the full snapshot (the scope tests start without it; production and the stage never pass it); (4)
`tests/fix-scope.test.js`: per role, the payload has no key outside its list; EMS has none of the forbidden keys;
(5) a consistency test: workspaces ⊆ matrix, every menu page reachable, every act's endpoint allowed by the matrix,
the role cards' page lists (`role.<id>.pages` i18n or `ses.roles[i].menu`) match the workspaces; (6) `health`
(super): `{ service: {ok}, data: {fresh, data_at}, engine: {ok, ms (measured, a number), futures}, app_version,
model_version, last_check: {at, build_id, tests, pass, fail} | null }`; `tools/checkpoint.js` writes
`console/build.json` and `console/test-report.txt` (strip URLs and absolute paths from the report so test 13 stays
green); (7) `users` (fictional accounts, ids only, role, hospital, status; change role / deactivate for this session
only), `hospitals` (from `config/network.json`: units, data freshness, integration status), `audit` (readable
summary + technical detail, role and hospital; admin sees this hospital only); (8) regenerate `docs/SYSTEM.md`.

**B1 shell & look:** (1) bug §1.1: after any role switch, refetch `/state` and render; a page shows a skeleton while
the state is not this role's (`state.role !== ses.role`) and an error block with «أعد المحاولة» (`state.retry`)
instead of a blank area; (2) bug §1.2: a language switch re-renders the whole page in one frame, `document.title`
included; (3) the §2.3 shell: right-side menu from `ses.menu` (no sections, no stamps), top bar (hospital and unit
large, shift, the three times of §1.6 from `state.times`, feed status, account menu: role, hospital, language, sign
out), phone bottom sheet (< 768px), the demo bar «تجربة الأدوار · محاكاة» (role switch, reset, feed cut, story
mode; visually apart from the product; hidden in film mode `?film=1` except what the film needs), replacing the
drawer «أدوات المحاكاة»; role cards on the roles page list each role's real menu; (4) §3 look: canvas `#F6F8F7`,
calm 1px borders, the teal-and-orange double line **only** on the sign-in page, the official logo mark small in the
header (no «ت» square), IBM Plex Sans Arabic 400/600 (+700 hero number) and Inter for English, cards rules, the
`.is-busy` look; (5) §8: 44px targets (header buttons too), focus survives partial re-renders; (6)
`tools/ui-check.js` (headless Edge via `tools/cdp.js`, CDP 9373): for every role → every other role, with a call, a
request and a transfer in the session, the home page renders content (no blank main, no page errors); for every page
of every role, AR→EN→AR leaves no string of the other language on screen and `document.title` matches; prints a
table, exits non-zero on failure. Update `tests/console.test.js`/`contrast.test.js`/`stage.test.js` for the shell.

**B2 nursing & beds:** (1) نظرة الخطر (`risk`): shifts sorted by risk, open requests and time-to-act, alerts inside
(spec §1.4: policy, statuses «جديد، مستمر، تصاعد، انخفض، أُغلق», risk at trigger and now, short history; an old
alert never looks current), and the request decision with the nurse steps (approve → assign from the pool → confirm;
planned «مخطط» vs confirmed; «9% إذا تأكّد التكليف»); (2) الطلبات (`requests`): a proper table: requester, unit,
shift, count, reason, owner, time, status history; actions per status; (3) `myrequests` (ICU «طلباتي»: own requests,
their steps, cancel before confirmation, «مباشرة المناوبة» start); (4) الشبكة (`network`): sortable comparison table
with the small charts, values and a numeric axis on every chart, beds free **now** first, one line each for
«احتمال ما في سرير» vs the ICU's «احتمال نقص التمريض», and say why P10–P80 vs P10–P90 (or unify); (5) النقلات
(`transfers`): the stages with history and the next action; planned occupancy «مشروط بالتنفيذ»; (6) `capacity`
«السعة والإشغال»: census now, admitted/discharged/out, planned out, capacity, staffed beds; (7) ماذا لو (`whatif`):
§8 names on − and +, radio groups for single choices; (8) every chart: an axis, a table alternative, the issue time.

**B3 admin, platform, reports:** (1) health (§1.7): measured time (`<1 ms` under 1 ms), app and model versions, the
last check with date and build id linked to `test-report.txt`, three states «الخدمة تعمل» / «البيانات حديثة» /
«المحرك صالح لإنتاج توقع»; (2) users (moved here): search, status, change role, deactivate (session only); (3)
hospitals + a detail view per hospital (units, data freshness, integration status); (4) hakeem: «نوع الرسالة» and
«تصنيف الحدث» columns; super sends the simulated OR list and census update here; (5) assumptions: human-readable
names and a source type علمي / افتراض الفريق / إعداد المستشفى; (6) audit: readable summary first, technical detail on
expand, role and hospital; (7) units & rosters: dated shifts, preview before applying (`/settings/units/preview`);
(8) planning & alerts: P75/P80/P90 in plain words, preview of how many shifts change (`planning_preview`), radio
group; (9) briefing: every change source, data times, planning level, a handover line; (10) ledger: the learning of
signal arrivals; say plainly that forecast-vs-actual accuracy needs real data and is not shown.

**C Tonight & 72h:** The floor plan follows the owner's image `design/refs/floorplan-reference.png` exactly
(owner, 12:08: «اعمل نفس كيف راسم beds لا اكثر ولا اقل»): two columns of 10 beds facing a central corridor, the image's
bed glyph, station, doors, walls; it does not mirror with the language; the addendum's data sits inside that look.
(1) Tonight decision-first (spec §4): context (hospital, unit, shift with date, freshness) →
the answer → المطلوب · المجدول · الفجوة · احتمال النقص (gap and risk apart, one line each) → main action
«اطلب ممرضًا إضافيًا» (`h.busy`) → its effect («الاحتمال بعد الإضافة 9%», from `bed_odds` / `p_short_plus1`) → why
(the call, link to the signal, before/after with `c.pair`) → the floor plan (addendum, between the decision panel
and the strip) → next shifts (9, riskiest marked, each with its own action) → details (expandable: the 2,000
futures, P80 «خطة بتكفي في 8 من كل 10 ليالي محتملة», `h.sourcesLink()`); the ICU alert banner; the «ليش تغيّر
الرقم» panel (from the old `why` page) inside Tonight; (2) the floor plan in `floorplan.js` (addendum items 2–8: 20
beds in two rows, nurse station, doors, key panel «المفتاح», decision panel on the right, brackets per bed pair,
dashed amber «بدون ممرض», dashed teal «مخطط», solid confirmed, «الآن»/«الليلة · متوقع» toggle, 1.5 s highlight with
delta on change, bracket draw-in, table alternative, a label per bed); (3) 72h (spec §7): today and the selected
shift marked, table toggle, an action for the selected shift (ICU: ask; nursing: open risk for that shift), at
most 12 background paths lighter than the planning line, the why panel; (4) tests: move the Tonight/72h tests out
of `tests/console.test.js` into `tests/fix-tonight.test.js` and rewrite them for the new page (every number equals
the fixture's field).

**D EMS & signals:** (1) EMS page (spec §6), in this order: the active call and its start time; play/pause/replay;
the transcript; review fields (red, yellow, green, total checked against the sum, ETA, receiving hospital), editable
before sending, unsure words marked «تحقق من هذا»; «تأكيد وإرسال» (`h.busy`); «استلم المستشفى النداء · {time}»;
update or cancel the call (`/prealert/update`, `/prealert/cancel`); a compact selector of the 4 calls with an AR/EN
switch; voices, Piper, HL7 and AA/AR details in a collapsed «تفاصيل المحاكاة والتكامل»; the privacy line
«للمستشفى بتوصل الأعداد بس» (no claim that audio never leaves the device); one column below 1200px; (2)
`ems-sent`: own calls with status and ACK time, update/cancel; (3) `incoming` (ICU): signals with arrivals, and the
OR list with the fixed cancellation flow (§1.3: empty field «عدد العمليات الملغاة من أصل 4», confirm «ستسجّل إلغاء
N من 4 عمليات», later correction with a reason, logged); (4) keep `orlist`/`census` page code usable as components
for B3's hakeem page if handy (export builders on `TebyanView.h` only if B3 needs them; otherwise leave them).

## 5. Film hooks (`data-film`)

- Shell (B1): `menu`, `topbar`, `times`, `demo-bar`, `demo-role`, `demo-reset`, `demo-feed`, `demo-story`, `account`.
- Tonight (C): `tn-context`, `tn-answer`, `tn-numbers`, `tn-risk` (the risk number), `tn-action` (primary
  button), `tn-effect`, `tn-why`, `tn-banner` (alert banner), `floor` (plan), `floor-panel` (decision panel),
  `floor-key`, `floor-toggle`, `strip`, `tn-details`, `dist`, `why-panel`; each bed `data-bed="1".."20"`; each
  bracket `data-nurse="<n>" data-kind="confirmed|planned|uncovered"`.
- 72h (C): `h72-chart`, `h72-table-toggle`, `h72-action`; keep `.fan-col` on the shift columns.
- EMS (D): `ems-pick`, `ems-active`, `ems-player`, `ems-play`, `ems-words`, `ems-fields`, `ems-send`, `ems-ack`,
  `ems-update`, `ems-cancel`.
- Nursing (B2): `risk-list`, `risk-alerts`, `req-<id>` on each request row/card, buttons `req-approve`,
  `req-assign`, `req-confirm`; `requests-table`.
- Beds (B2): `net-table`, `net-charts`, `tr-<id>`, `tr-advance`, `capacity`.
- Platform (B3): `health-states`, `users-table`, `hospital-<id>`.

## 6. Report (each stream, at the end, ≤ 40 lines)

Done (by item number) · not done · files touched outside your own (and why) · tests added/changed (names) ·
the `npm test` summary line · decisions beyond the spec · anything the integrator must know.

## 7. Visual targets (owner, 12:29) — read before you go on

`docs/ui-ux/target-screens/README.md` and its five images are the **visual targets** for Tonight, the floor plan,
risk, network and ems-new. Look at your images with the Read tool. Every number on them must come from the state
(the engine), never typed in. The fix plan's rules still hold; where an image and the plan disagree, these
integrator decisions apply:

1. **Tonight = screen 1** (`tebyan-screen-1-allaila.png`): the question as the title «الليلة: هل يكفي جدول
   الليلة؟», the subtitle line, the KPI row (bed occupancy with a ring, staffed beds free now, tonight's nurse
   balance, tonight's risk with «كان 12% قبل إشارة S001»), the 2,000-futures histogram, the 72 h chart, alerts,
   «ليش تغيّر الرقم؟» with the one primary button, the demand-sources sankey, the shift heatmap. The fix plan's
   one-line answer, plain-word P80 and `h.sourcesLink()` go inside this layout.
2. **The floor plan = screen 2** (`tebyan-screen-2-tawzee-alasirra.png`), drawn exactly as the image (no more, no
   less), as the second view of Tonight: a two-tab switch at the top of Tonight («لوحة الليلة» / «توزيع
   الأسرّة»), the view kept in the UI state, no new page id and no rbac change. It shows "now" (occupied beds) and
   "tonight" (odds, coverage) at once, so the addendum's «الآن / الليلة» toggle is dropped. The addendum's planned
   (dashed «مخطط») and confirmed (solid) brackets, the 1.5 s change highlight, the table alternative and the
   per-bed labels stay.
3. **Risk = screen 3**, **network = screen 4**, **ems-new = screen 5**.
4. **Sidebar and top bar** take the images' look (dark petrol sidebar at the reading start with the approved logo
   `console/logo.png` used as is, role line with the account menu, hospital pill, icon menu with a teal active
   pill and count badges; top bar with the «HL7 · محاكاة» feed pill, the scenario time and the two real times).
   The menu items follow `config/rbac.json` workspaces, **not** the images' older sectioned menus.
5. **One time direction:** time runs in the reading direction in every chart and every table: right to left in
   Arabic, left to right in English, so a chart and the table under it line up.
6. **Data colours stay levels:** 31% with a one-nurse gap is *warning* (amber), as the addendum says, not the
   images' red; critical is 40%+ or a gap of 2+. Above-threshold bars use the level colours.
7. **EMS:** the images' line «الصوت والنص بيقيان هنا، على جهاز الإسعاف» is **not** used (the fix plan forbids
   claiming the audio never leaves the device); column 1 carries «للمستشفى بتوصل الأعداد بس» instead. The six HL7
   rows with AA stay visible in column 3 as the image shows.
8. **Known image defects** (README): do not copy the garbled role line or the malformed «26/11»; write «أقل من
   1%», never «أقل 1%»; no stray commas.
9. **New server fields** (S1, by 13:15): per shift `nurse_balance` (roster − nurses_needed) and `bed_balance`
   (staffed_beds − p80); `unit.now.free_staffed`, `unit.now.occupancy_pct`; per shift `sources` for the sankey
   (`{current, routine, signals: [{id, mean}], total, staffed}`, means over the same futures); the network's
   now/+24/+48/+72 cells per hospital (free staffed beds at P80 and the odds of no free staffed bed). The browser
   never subtracts or divides: use these fields.
10. **Film hooks added:** `tn-kpis`, `tn-hist`, `tn-fan`, `tn-sankey`, `tn-heat`, `tn-view-dash`,
    `tn-view-floor` (Tonight); `risk-chart`, `risk-table`, `risk-whatif` (risk); `net-arrow`, `net-proposal`
    (network); `ems-col1`, `ems-col2`, `ems-col3`, `ems-hl7`, `ems-library` (EMS). The §5 hooks stay where their
    element still exists (`tn-risk` = the risk KPI, `dist` = the histogram, `why-panel` = the why card,
    `tn-action` = its button, `strip` = the heatmap, `floor-panel` = the floor plan's decision panel).
