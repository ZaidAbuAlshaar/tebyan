# Tebyan · tech stack, models and AI (Wed 2 Dec 2026)

Tebyan forecasts ICU beds and nurses for the next 9 shifts (72 hours) and recomputes when an ambulance pre-alert arrives. It is a simulation demo for HAAC 2026: counts only, no patient data.

**The short answer on AI:**
- **The product uses no AI at runtime:** no machine-learning model, no LLM and no outbound network call. The forecast is a seeded statistical simulation (Monte Carlo).
- **AI was used only to build the project and to make its media:** the code (Claude Code), the voices (Gemini TTS), some film footage (Veo) and the transcript checks (Whisper, run locally).

## 1. The product at runtime
| Part | What it is |
|---|---|
| Language | Plain JavaScript (CommonJS), no build step. Node.js ≥ 20 (this PC: v22.23.0). |
| Dependencies | **None.** Only Node built-ins: `http`, `net`, `fs`, `path`, `crypto`. `tests/offline.test.js` enforces this. |
| Network | HTTP 8080 and HL7/MLLP 2575, both bound to 127.0.0.1. Works fully offline. The browser talks only to its own server (fetch + `EventSource('/events')`). |
| Storage | Flat files in `data/`, no database: `log.jsonl` (append-only, fsync), `inbox.hl7` (fsynced before every ACK), `ledger.json` and `or-ledger.json` (atomic temp + rename). |

**Server modules (`src/`):**
- `engine/engine.js`: the forecast, the staffing maths, and the ambulance and OR ledgers.
- `hl7/message.js`, `hl7/mllp.js`, `hl7/receiver.js`: HL7 build, parse, validate, MLLP framing, the inbox with de-duplication, the ACKs.
- `sim/ems.js`, `sim/ems/parser.js`, `sim/hakeem.js`, `sim/clock.js`: the simulated Civil Defence and Hakeem senders. The call parser uses fixed word rules, no ML. The fixed scenario clock is Thu 26/11/2026 09:30.
- `server/`: the HTTP API, SSE, static files, security headers and video byte ranges (`api.js`); one source of truth (`state.js`); cookie sessions; per-role scoping of `/state` (`scope.js`); the audit log; health with a sha256 fingerprint of the model (`health.js`); the six-hospital network (`network.js`).

## 2. The forecasting engine (`docs/BRIEF.md` Appendix A → `src/engine/engine.js`)
- **Method:** a seeded Monte Carlo simulation (mulberry32, seed 20261126) of the unit's census in 30-minute steps.
  - Discharges at a constant rate (mean stay 3.5 days); routine admissions as a Poisson stream (4.5 a day).
  - **2,000 futures** over 9 shift starts. Separate random streams for the baseline, ambulance signals and OR lists, so a new signal can only add beds.
- **Priors:**
  - Ambulance arrivals: Beta(8,2).
  - ICU odds by triage colour: red 0.60, yellow 0.20, green 0.02.
  - ED-to-ICU delay: 1–3 h.
  - OR cancellations: Beta(0.93, 9.07) = 9.3% (PMID 28835881).
  - ICU odds after surgery: cardiac 0.9, neuro 0.6.
- **Outputs per shift:**
  - P10 / P50 / **P80 (the planning level)** / P90;
  - nurses needed = ceil(min(P80, capacity) / ratio), against the roster;
  - the odds of a shortage, a histogram of the 2,000 futures, and where the demand comes from.
  - Each network hospital runs 600 futures.
- **Learning:** only Beta-Binomial updates of the two ledgers (how many announced patients really arrived; how many operations were cancelled).
- **Locked:** the scripted call's numbers are frozen in `tests/lock.json` (id `acc2e14212bd`).

## 3. Integration: HL7 v2.5 over MLLP
- **Ambulance pre-alert:** `ADT^A14` + ZPA, one message per injured person; `ADT^A27` + ZPC to cancel or update a call.
- **Hakeem:** `SIU^S12` + ZOR for the OR list; `ADT^A01` / `ADT^A03` + ZCN for census changes.
- **Refused segments:** PID, NK1, GT1, IN1, DG1, OBX (no identities ever), and unknown senders.
- **MLLP:** 0x0B … 0x1C 0x0D framing, 1 MiB limit. **ACKs:** AA, or AR with an Arabic reason; a duplicate gets AA but is not counted twice.
- **Simulators:** `npm run ems`, `npm run orlist` and `npm run census` are real MLLP clients.

## 4. The console (UI)
- **No framework:** `console/index.html` loads 18 plain-JS files and 5 stylesheets. Charts and the floor plan are hand-drawn SVG (`charts.js`, `floorplan.js`).
- **Languages:** Arabic (default, RTL) and English, about 1,600 keys each in `console/i18n/`; plurals via `Intl.PluralRules`.
- **Fonts and icons:**
  - Fonts, bundled under SIL OFL 1.1: IBM Plex Sans Arabic, Inter and IBM Plex Mono.
  - Icons: Lucide (ISC), copied into `console/icons.js`.
- **Roles:** `config/rbac.json` defines six roles with 22 pages, enforced by the server (403):
  1. Civil Defence ambulance
  2. ICU charge nurse
  3. Nursing management
  4. Bed management
  5. Hospital admin
  6. Super admin
  - Sign-in is simulated (no passwords).
  - The role picker shows the four-step demo path, then the two admin roles.

## 5. Tests and checks
- `node --test` with `node:assert/strict`: **186 tests in 37 files**, all passing. The latest report is `console/test-report.txt`.
- `tests/lock.json` pins the engine's reference numbers byte for byte.
- `npm run preflight` (`tools/preflight.js`): stage checks on 127.0.0.1, the lock, and no AI API keys in the environment.

## 6. Hosted copy (for sharing a link only; the stage runs offline)
- Cloudflare Workers plus one Durable Object per visitor. The console is served as static assets. The `fs`, `net` and `http` modules are swapped for in-memory shims in `cloudflare/shims/`.
- Deployed with `npx wrangler deploy` (Wrangler 4.x); the live URL is in `cloudflare/README.md`.

## 7. Tooling (`tools/`)
- `checkpoint.js` runs the tests, writes the build record and zips a backup.
- `usb_zip.py` builds the stage USB archive.
- `cdp.js`, `shots.js` and `ui-check.js` drive headless Microsoft Edge over the DevTools protocol.
- `film/take.js` and `film/takes.js` record the real product frame by frame (`timeshim.js`) for the films.
- `audio/build.js` builds the radio calls; `audio/takes.py` checks the Gemini voice takes.

## 8. Audio and films (build time only)
- **Radio calls:** ffmpeg 8.0.1 radio chain (300–3400 Hz band, compressor, soft-clip, limiter, hiss, squelch), −16 LUFS.
- **Films:**
  - Remotion 4.0.534 with React 19.2 and TypeScript 5.9, 1920×1080 at 30 fps. The films: Film, Intro, Canvas and Round.
  - Python scripts (numpy, soundfile, scipy) cut the voices, music and clips; ffmpeg masters every film to −14 LUFS and −1 dBTP.
- **Music and sound effects (not AI):**
  - "Epic Trailer" by The_Mountain and "Arabic Epic" by Alec_Koff, from Pixabay (Pixabay Content License).
  - 19 Pixabay sound effects, plus a small set made in code (CC0).

## 9. AI models and tools used
| Purpose | Model / tool | Where | Notes |
|---|---|---|---|
| Writing the code, tests, docs and film code | **Claude Code** (Anthropic) | the whole repo | `docs/BRIEF.md` is a brief for Claude Code. This session ran on Claude Opus 5.5. |
| UI target mock-ups | **ChatGPT** (OpenAI) | `docs/ui-ux/target-screens/` | The team's design targets; the code is not from it. |
| Arabic and English voices | **Gemini 3.8 Flash TTS** (Google AI Studio, free UI) | films; the app's Arabic calls | Voices **Arlo** (narrator, hospital desk reply) and **Daro** (paramedic). Labelled as AI voices on screen. |
| English voices in the app | **Piper TTS 1.2.0** (offline, VITS) | `console/audio/*-en*.mp3` | Voices ryan, alan, northern_english_male. |
| Checking every voice take | **faster-whisper large-v3** (Whisper weights, run locally on CPU) | `tools/audio/takes.py`, `film/scripts/vo2.py` | Blind transcripts and word timings; every number is checked. |
| Film footage | **Veo** (Google Gemini app) | pitch intro clips A, B2, D | Free on the team's account. |
| Film footage | **Veo 3.1 Fast / Lite** via the **OpenRouter** video API | intro clip C2; the 8 canvas-film clips | $0.96 + $4.02. `gemini-omni-1.2-flash` was tried once and not used. |
| At runtime, in the product | **None** | — | The forecast is a statistical simulation; no model is called. |

Sources: `docs/BRIEF.md`, `docs/DECISIONS.md`, `docs/LICENSES.md`, `docs/licenses/audio.md`, `docs/AUDIO.md`, `film/assets/*/SCRIPT.md`, `film/package.json`, `cloudflare/wrangler.jsonc`.
