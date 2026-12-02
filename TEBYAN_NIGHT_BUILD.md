# Tebyan · night build (Tue 1/12 → Wed 2/12)

Owner: Abdelrahman. He is asleep while you work, so you work alone tonight and **ask nothing**. Decide, log every decision in `docs/DECISIONS.md`, and keep going.

The final is Thu 3/12 at 11:40. The demo will be a **video**, and the whole product must also run on the public link: https://tebyan-haac.abdalrhmankurdi12.workers.dev

---

## 0. The one problem to solve

The owner's verdict on the current build: "I don't see any forecasting. Anyone who looks would say this is a stock-management system: a few tabs lined up in one place."

He is right. The engine computes 2,000 futures for every shift, but the screen shows four numbers. Tonight's job:
- make the **forecast** the visible heart of every screen;
- give the system a clear, justified structure: roles, sections, pages, access;
- add the radio call (two languages, several voices);
- ship it on the link, with a professional demo film (§9): music, voice-over, cuts, zoom-ins and zoom-outs.

The owner's order: **do everything in this file**. Nothing is cut. Shut the PC down only when everything is finished.

The approved look is in `design/refs/Forecast.dc.html` and `design/refs/Radio.dc.html`. Read their markup, styles and data before styling anything. Their numbers came from the same engine (see §4.3).

---

## 1. Rules for tonight (never break them)

1. **Unattended.**
   - Never ask or wait for an answer. Unsure? Choose the safest reading of this file, log it in `docs/DECISIONS.md`, and continue.
   - First thing: stop the PC from sleeping (`powercfg /change standby-timeout-ac 0`, `powercfg /change hibernate-timeout-ac 0`). Note the old values so you can restore them in §12.
2. **The stage path never breaks.**
   - The scripted fire call (2 red, 3 yellow, 1 green, FIRE, 30 min) must always give `tests/lock.json` exactly.
   - New features add fields; they never change existing numbers.
3. **Checkpoints.** After every block in §11:
   - run `npm test` until it is all green;
   - copy the project, without `node_modules`, to `backups/<HHMM>-<block>.zip`;
   - deploy to the link (§8) only if green.
   - **Loop guard.** A block still red after 45 minutes: restore the last backup and try a different approach. Still red after another 45 minutes: park it, log why, finish everything else, then come back to it before §12. Never stop the night on one block.
4. **Counts only, as before.**
   - No patient names, IDs, diagnoses or free text inside Tebyan: not in the API, state, log or HL7.
   - Radio transcripts stay on the Civil Defence side (§7) and never reach Tebyan.
5. **Every number from the engine.** Never hardcode or tune a value to match a slide or this file. The expected values in §4.3 are cross-checks, not targets.
6. **Simulation is visible.** Every screen and every video frame shows the simulation badge. The voices are synthetic, and the UI says so.
7. **No LLM calls and no API keys anywhere.** The app itself makes zero outbound requests at runtime: fonts and audio are bundled.
8. **Allowed downloads tonight, build-time only.** Record each one in `docs/LICENSES.md` (source, version, license).
   - Piper TTS and its voices (official GitHub releases and the `rhasspy/piper-voices` Hugging Face repo);
   - the Readex Pro, Reem Kufi and IBM Plex Mono font files (official Google Fonts GitHub repo, OFL);
   - ffmpeg if missing;
   - npm dev dependencies you truly need (Playwright and Remotion are fine);
   - music and sound effects for the film, only with a license that allows this use: CC0, or CC BY 4.0 with credit (§9).
9. **Do not touch** anything outside this project folder, any other Cloudflare project, or any git remote.
   - No git push, and no paid services.
   - Cloudflare: only the existing `tebyan-haac` worker, plus the resources §8 allows (a Durable Object binding, and an R2 bucket only if §9 needs it).
10. **No time limit.**
    - Do every block in §11, all of it.
    - Shut down only when everything is finished (§12).

---

## 2. Carry-over (do these inside the blocks where they belong)

- **Addendum 2 (contrast).**
  - text ≥ 4.5:1;
  - big numbers ≥ 7:1, weight ≥ 500;
  - marks that carry meaning ≥ 3:1 and ≥ 2px;
  - amber, green, red and blue as fills behind dark text, never as text on a light background;
  - a contrast test over `style.css`;
  - P10–P90 bands get 2px edges at 3:1.
- **Number ranges** («2012–2016», «13–18») never break across lines.
- **Stage-path test.** Two consecutive full runs, each after a reset and in its own session, both match the lock (the second call gets a new signal ID).
- **Cloud honesty.** On the cloud build, the status bar must not claim "MLLP 127.0.0.1:2575". Show «HL7 · محاكاة» instead. Locally, keep the real endpoint.

---

## 3. The system: roles, sections, pages, access

This is the structure. Implement it exactly. Every page exists for a named role and a stated reason. If you find a page with no reason, it does not ship.

### 3.1 Roles (six, plus the visitor)

| Role (AR · EN) | Who in reality | Why the role exists | Home page |
|---|---|---|---|
| الإسعاف · الدفاع المدني · Civil Defence EMS | dispatcher or paramedic, **outside** the hospital | The earliest signal comes from them. Showing their side proves that only counts leave. | نداء جديد |
| مشرف/ة التمريض · العناية المركزة · ICU charge nurse | runs tonight's shift in the unit | The main user of the forecast. Acts per shift: asks for nurses, records arrivals. | الليلة |
| إدارة التمريض · Nursing management | director of nursing | Owns the nurse pool. Decides requests, watches risk across shifts, tests scenarios. | نظرة الخطر |
| إدارة الأسرّة · Bed manager | patient-flow coordinator | Decides transfers across the hospital network («لا نقل بدون موافقة»). | الشبكة |
| أدمن المستشفى · Hospital admin | the hospital's IT and operations | Configures units, rosters, planning level, alert thresholds and users, for **this** hospital only. | الوحدات والجداول |
| سوبر أدمن · تبيان · Platform super admin | the Tebyan or Hakeem platform team | Owns integrations, model assumptions, all hospitals, audit and system health. | صحة النظام |

The **visitor** sees only the sign-in page and the story mode (§6).

### 3.2 Sign-in (simulated, no passwords)

1. **Sign-in page.**
   - The Tebyan logo (the owner's `logo.png`) and the line «كم ممرضًا تحتاج العناية الليلة؟ تبيان بيحسبها على 2,000 مستقبل محتمل.»;
   - the AR/EN switch;
   - the button «الدخول عبر حساب المستشفى (محاكاة)»;
   - a second button «شاهد العرض · دقيقتان» (story mode).
2. **Choose your role.** Six cards. Each shows the role, one line on what it does, and its home page. Small print: «محاكاة: لا كلمات سر. في التجربة، الدخول عبر نظام المستشفى.»
3. **Session.** The chosen role is stored in the session (§8). Switching role means signing out and back in, or using the simulation drawer (§5.8).

### 3.3 Sections and pages

Navigation is grouped by **section**. Each role sees only the sections and pages it may open (§3.4). Desktop: a compact top bar with the sections, as in the reference board. Phone: a bottom sheet.

| Section | Page (AR · EN) | Purpose: why it exists |
|---|---|---|
| التوقع · Forecast | الليلة · Tonight | One question, answered with odds: will tonight's roster be enough? |
| | الـ 72 ساعة · 72 hours | The coming 9 shifts as a fan of futures, the risk per shift, and a time scrubber. |
| | ليش تغيّر الرقم · Why it changed | Which signal moved the forecast, and by how much. Trust comes from explanation. |
| | ماذا لو · What-if | Test a decision before taking it. Nothing is saved. |
| الإشارات · Signals | نداء جديد · New call (EMS) | The radio call becomes counts. Only counts leave. |
| | النداءات المرسلة · Sent calls (EMS) | What was sent and whether the hospital accepted it (AA/AR). |
| | الإشارات الواردة · Incoming signals | Every signal that changed the forecast; record how many actually arrived. |
| | قائمة العمليات · OR list | Tomorrow's booked operations as a signal, with the cancellation odds learned over time. |
| | تحديثات الإشغال · Census updates | Admissions and discharges as counts (ADT, no identity). |
| القرارات · Decisions | طلبات الممرضين · Nurse requests | Ask for, approve or decline extra nurses for a shift. |
| | التنبيهات · Alerts | Risk crossed a threshold: who was told, and when. |
| | الشبكة · Network | Where a staffed bed is likely free, across 6 fictional hospitals, over 72 hours. |
| | النقلات · Transfers | Suggested transfers and their decisions; none happens without a yes. |
| التقارير · Reports | ملخص المناوبة · Shift briefing | One printable A4 page for the charge nurse: the number, the odds, the decisions. |
| | سجل الموثوقية · Reliability ledger | How Tebyan learns which signals come true (ambulance arrivals, cancelled operations). |
| الإدارة · Administration | الوحدات والجداول · Units & rosters | Capacity, nurse ratio, roster per shift (07/15/23). A change recomputes this session only. |
| | المستخدمون والأدوار · Users & roles | Fictional accounts (IDs only, no names), and the access matrix rendered from `config/rbac.json`. |
| | التخطيط والتنبيهات · Planning & alerts | Planning level (P75/P80/P90, default P80) and alert thresholds (default 25% and 40%). |
| المنصة · Platform | صحة النظام · System health | Last recompute time, futures, feed status, version, test results. |
| | التكامل مع حكيم · Hakeem integration | Feed status, HL7 traffic (AA/AR), the OR-list and census simulators. |
| | الافتراضات ومصادرها · Assumptions | Every parameter with its value, kind and source. Read-only. |
| | المستشفيات · Hospitals | The six fictional hospitals using Tebyan, and their status. |
| | سجل التدقيق · Audit log | Every action, with filters. |

### 3.4 Access matrix

**A** = act, **V** = view, **–** = no access. Keep this in `config/rbac.json`. The server enforces it on every endpoint: a 403 with the reason in the session language. The Users & roles page renders it.

| Page | EMS | ICU | Nursing | Beds | Admin | Super |
|---|---|---|---|---|---|---|
| الليلة | – | A (request nurse) | V | V | V | V |
| الـ 72 ساعة | – | V | V | V | V | V |
| ليش تغيّر الرقم | – | V | V | V | – | V |
| ماذا لو | – | A | A | – | – | V |
| نداء جديد | A | – | – | – | – | V |
| النداءات المرسلة | V | – | – | – | – | V |
| الإشارات الواردة | – | A (record arrivals) | V | V | – | V |
| قائمة العمليات | – | V | V | – | – | A (simulator) |
| تحديثات الإشغال | – | V | – | V | – | A (simulator) |
| طلبات الممرضين | – | A (create) | A (decide) | – | – | V |
| التنبيهات | – | V | A (acknowledge) | V | – | V |
| الشبكة | – | – | V | A (decide) | – | V |
| النقلات | – | – | V | V | – | V |
| ملخص المناوبة | – | V (print) | V | – | – | V |
| سجل الموثوقية | – | V | V | – | – | V |
| الوحدات والجداول | – | – | V | – | A | A |
| المستخدمون والأدوار | – | – | – | – | A | A |
| التخطيط والتنبيهات | – | – | V | – | A | V |
| صحة النظام | – | – | – | – | V | V |
| التكامل مع حكيم | – | – | – | – | V | A |
| الافتراضات ومصادرها | – | V | V | V | V | V |
| المستشفيات | – | – | – | – | – | A |
| سجل التدقيق | – | – | – | – | V | V |

Write the reasoning behind each role and page into `docs/SYSTEM.md`, in Arabic and English, from §3.1 and §3.3. That file is what the team will quote when judges ask "why this page?".

---

## 4. Forecast first: rules and engine extensions

### 4.1 Rules for every screen

- **F1.** Every role's home opens with a **forecast visual**: a distribution, fan, probability heatmap or timeline. Never a table first. Tables may follow below.
- **F2.** Every forecast number shows its horizon («الليلة», «خلال 24 ساعة») and its uncertainty (a range or a probability).
- **F3. Words.**
  - Use «احتمال», «متوقع», «المدى المعقول», «2,000 مستقبل محتمل».
  - Never «مخزون», «stock», «inventory», «الكمية المتوفرة».
- **F4.** Change is shown as movement:
  - before/after rings;
  - the fan lifting;
  - the distribution sliding;
  - the futures being redrawn when a signal lands.
- **F5.** Now versus future is explicit: a time axis on key pages (now · +8 h · +16 h … +72 h). Time runs right to left in Arabic and left to right in English. Numeric axes (beds) always run left to right.
- **F6.** One hero per screen. Name it in `docs/DESIGN.md` for every page.

### 4.2 Engine and server extensions (server-side only; the browser does no forecast math)

Add these per shift, without changing any existing field:
- **`p_short`:** the share of the 2,000 futures where beds needed > staffed beds (roster, plus approved extras, × ratio).
- **`p_short_plus1`:** the same with one more nurse.
- **`hist`:** counts per bed value, for all 9 shifts.
- **`paths`:** 24 fixed futures (indices 0, 83, 166, … 1909), bed values per shift, before and after the last change.

Also add:
- **`contrib`:** per active signal, its effect on each shift: Δ mean beds, Δ P80 and Δ `p_short`. Compute it by re-running without that signal; common random numbers make this clean. Also report the remainder as «تفاعل» (interaction).
- **What-if:** `POST /whatif`, pure, returns a forecast and changes no state. It takes:
  - extra calls (from §7's presets);
  - nurse absent or extra on a shift;
  - census change.

  Logged as an event, never applied.
- **Alerts:** when any shift within 24 h has `p_short` ≥ threshold (defaults 25%, then 40% as urgent), create an alert for nursing management with time, shift, odds and cause. The ICU page shows «أُبلغت إدارة التمريض». Alerts can be acknowledged.
- **Network:** keep 600 futures per hospital. Add per hospital and horizon:
  - free staffed beds at P10, P50 and P80;
  - the probability of **no** free staffed bed.
- **Planning level** (P75, P80, P90) is a per-session setting. The default P80 gives the lock.

### 4.3 Cross-check values (reference engine, scripted scenario)

These came from the same engine as the lock (`design/refs/reference_forecast_data.json` has the full data).

**Tonight (Thu 26/11 23:00, roster 8, 16 staffed beds):**

| | `p_short` | `p_short_plus1` | Futures over 16 beds |
|---|---|---|---|
| Before the call | 12.1% | 2.0% | 241 |
| After the call | 31.1% | 9.1% | 623 |

**`p_short` after the call, all 9 shifts:** 26.6, 31.1, 11.7, 35.6, 36.6, 18.4, 38.3, 37.6, 19.9.

**Before:** 4.3, 12.1, 4.7, 22.2, 25.8, 12.0, 28.9, 30.4, 14.3.

**Tonight's histogram** (beds 7 to 25):
- before: `2,6,16,37,110,208,337,396,386,261,141,60,28,8,2,2,0,0,0`;
- after: `2,2,2,15,50,100,179,292,389,346,262,180,114,37,18,8,3,0,1`.

If your port differs, do not tune anything. Find the cause, log it, and report it.

---

## 5. Pages (what each shows)

Copy and layout for Tonight and the radio call follow the two reference boards. For every page, design its empty, loading and error states, and its feed-cut state: hide the forecast numbers and show the stop message.

### 5.1 الليلة · Tonight (ICU home)

As in `Forecast.dc.html`.

**Hero:**
- «احتمال ألّا يكفي {roster} ممرضين الليلة» with a big % (gradient text, ≥ 7:1);
- a meter;
- «في {n} ليلة من 2,000…»;
- after a change, «كانت {x}% قبل {signal}».

**Beside it:**
- the 2,000-futures distribution (the before ghost, after bars, a shortage tail in amber);
- the lines «16 · ما يغطيه 8 ممرضين» and «18 · مع ممرض تاسع».

**Decision strip:**
- the need at P80 versus the roster, with the status pill;
- «ممرض تاسع ينزّل الاحتمال من {a}% إلى {b}%»;
- the button «اطلب ممرضًا للمناوبة», which creates a request.

**When the alert fired:** the line «أُبلغت إدارة التمريض الساعة {t}».

### 5.2 الـ 72 ساعة · 72 hours

- **Fan chart:** the P10–P90 band with edges, the P80 gradient line, the previous P80 dashed, the staffed-beds step line, capacity 20, and the 24 paths faint.
- **Per shift:** a risk pill, need versus roster, and the time.
- **Time scrubber:** drag or arrow keys select a shift. Its distribution shows beside the fan.
- **On recompute:** the paths fade out and redraw in a stagger. Show «2,000 مستقبل خلال {ms} ms».

### 5.3 ليش تغيّر الرقم · Why it changed

A waterfall per selected shift:
- baseline;
- each signal's contribution (with its cause and counts);
- interaction;
- the total.

Both in beds at P80 and in `p_short` points. One sentence on top, e.g. «نداء الحريق زاد احتمال النقص الليلة 19 نقطة».

### 5.4 ماذا لو · What-if

- **Toggles:**
  - add a call (choose one of the 4 presets);
  - nurse absent or extra on a shift;
  - census ±2.
- **Output:** risk per shift, current versus scenario side by side, and the change in need.
- **Label:** «تجربة فقط، ما بتتغيّر الخطة».

### 5.5 EMS: نداء جديد · New call

As in `Radio.dc.html`.

**Call library (§7):** 4 calls × 2 languages, with language and voice badges.

**For the selected call:**
- a play button;
- a waveform with progress;
- the transcript revealed word by word in sync with the audio;
- the extracted fields highlighted (cause, total, triage counts, ETA);
- the privacy gate «يطلع: أعداد فقط»;
- the counts card;
- «أرسل الأعداد» → 6 HL7 rows filling in → AA.

**Before sending:** a confirmation chip shows the parsed counts. A parse that fails or does not add up is refused, with the reason, and nothing is sent.

### 5.6 Nursing management: نظرة الخطر, requests, alerts

**Home:**
- a probability heatmap of the 9 shifts (one unit row today, built so units can be added);
- open requests;
- unacknowledged alerts;
- three «الآن» cards (tonight's odds, pending decisions, latest signal).

**Requests:** approve or decline. An approval adds the extra nurse and recomputes, so tonight's odds drop to the `plus1` value.

### 5.7 Bed manager: الشبكة, النقلات

For hospitals A–F (fictional):
- a mini fan (P10–P80 band and P50 line) over now, +24, +48 and +72 h;
- the odds of no free bed;
- the bands room, tight and short;
- the distance in minutes.

**Suggested transfer card:** approve or decline. Every decision is logged. Add the note: «توجيه الإسعاف قبل ما يطلع من الموقع: هدف يحتاج الدفاع المدني، غير مبني».

### 5.8 Simulation drawer (every page, not part of the product)

A small button «أدوات المحاكاة» opens a drawer. Label: «ليست جزءًا من النظام».

It holds:
- reset this session;
- cut or restore the Hakeem feed (manual only, as decided);
- play story mode;
- switch role.

The header keeps a read-only feed status.

### 5.9 Shift briefing, ledger, admin, platform

- **Shift briefing:** print CSS for A4 and a print button. It carries:
  - unit, shift, odds, need versus roster;
  - signals, decisions;
  - the generated time and «محاكاة».
- **Ledger:** both Beta curves (ambulance arrivals, operation cancellations), before and after reconciliation.
- **Admin pages:** edit units, rosters, planning level and thresholds per session, with «استرجاع الافتراضي».
- **Platform pages:** read-only views of existing state, except the simulators on the integration page.

---

## 6. Story mode (on the link, and the source of the video)

«شاهد العرض» runs the whole story in the visitor's own session, with captions. It has pause, skip and exit, and it ends on the sign-in page. It plays in the UI language: Arabic with the Arabic call, English with the English call. Target 1:50–2:00.

| Time | Screen | What happens | Caption (AR · EN) |
|---|---|---|---|
| 0:00 | Sign-in | Role «مشرف/ة التمريض» chosen | تبيان: كم ممرضًا تحتاج الليلة؟ · How many nurses tonight? |
| 0:06 | Tonight | Odds 12%, 8 nurses enough; 2,000 futures | 2,000 ليلة محتملة · 2,000 possible nights |
| 0:16 | 72 hours | The fan; scrub to tonight | 72 ساعة قدّام، مش أرقام مخزون · 72 hours ahead |
| 0:26 | EMS | Radio call plays; transcript; fields light up | نداء لاسلكي من موقع الحريق · A radio call from the scene |
| 0:44 | EMS | Privacy gate; 6 HL7 → AA | يطلع أعداد فقط · Only counts leave |
| 0:52 | Tonight | Futures redraw; 12% → 31%; need 8 → 9 | النداء غيّر الليلة · The call changed tonight |
| 1:04 | Why it changed | Fire call +19 points | ليش تغيّر الرقم · Why the number moved |
| 1:12 | Tonight → Nursing | Alert fires; request one nurse; approve | قرار برقم: ممرض تاسع ← 9% · A decision with a number |
| 1:28 | Network | Hospital with room; transfer approved, logged | لا نقل بدون موافقة · No transfer without a yes |
| 1:40 | Drawer | Feed cut → numbers hidden, stop message; restore | بلا بيانات، بلا توقع · No data, no forecast |
| 1:52 | Close | Logo + «أعداد فقط · 2,000 مستقبل · كل إشارة» + simulation note | |

The «2,000 ليلة محتملة» and «النداء غيّر الليلة» moments must be the visual peaks: the distribution slides, the fan lifts and the futures redraw.

---

## 7. Radio calls: two languages, several voices

### 7.1 Scripts (exact text; the transcript shown equals this text)

| # | Cause | Counts (R/Y/G) | ETA | Arabic (Jordanian radio style) | English |
|---|---|---|---|---|---|
| 1 (stage) | FIRE | 2/3/1 | 30 | مستشفى، هون إسعاف الدفاع المدني. معنا حريق، ستة مصابين: اثنين حالتهم حرجة، ثلاثة متوسطة، وواحد بسيط. واصلين خلال نص ساعة. حوّل. | Hospital, this is Civil Defence ambulance. We have a fire, six injured: two critical, three moderate, one minor. Arriving in thirty minutes. Over. |
| 2 | RTA | 1/2/1 | 15 | مستشفى، هون إسعاف الدفاع المدني. حادث سير، أربع مصابين: واحد حالته حرجة، اثنين متوسطة، وواحد بسيط. واصلين خلال ربع ساعة. حوّل. | Hospital, Civil Defence ambulance. Road traffic collision, four injured: one critical, two moderate, one minor. Arriving in fifteen minutes. Over. |
| 3 | COLLAPSE | 3/4/2 | 45 | مستشفى، هون فرق الدفاع المدني. انهيار مبنى، تسع مصابين: ثلاثة حالتهم حرجة، أربعة متوسطة، واثنين بسيط. واصلين خلال ثلاث أرباع الساعة. حوّل. | Hospital, Civil Defence. Building collapse, nine injured: three critical, four moderate, two minor. Arriving in forty-five minutes. Over. |
| 4 | HAZMAT | 0/1/2 | 60 | مستشفى، هون إسعاف الدفاع المدني. تسرّب غاز بمصنع، ثلاث مصابين: ولا حالة حرجة، واحد متوسط، واثنين بسيط. واصلين خلال ساعة. حوّل. | Hospital, Civil Defence ambulance. Gas leak at a factory, three injured: no critical, one moderate, two minor. Arriving in one hour. Over. |

After each call, the hospital desk answers in a **second voice**: «وصل، حوّل.» / "Copy, over."

### 7.2 Voices and sound

- **TTS:** Piper, offline.
  - Arabic: `ar_JO-kareem` (medium).
  - English: two different voices (for example `en_US-ryan`, `en_GB-alan`).
  - A second Arabic voice: a Windows built-in Arabic voice if one is installed. Otherwise kareem with a pitch shift (ffmpeg `asetrate` plus `atempo`).
  - Alternate the voices across the calls.
- **Radio chain (ffmpeg):**
  - highpass 300 Hz, lowpass 3,400 Hz, light compression and saturation;
  - noise at about −30 dB;
  - a push-to-talk click before and a squelch tail after.
- **Loudness:** −16 LUFS.
- **Output:** `console/audio/call-<n>-<ar|en>.mp3` and the desk replies. Log the durations.
- **Word timing:** for the transcript sync, from the TTS phoneme timing if available, else proportional to characters. Store it in `console/audio/calls.json`.
- **Listening check.** You cannot listen, so measure each file instead: its duration, peak level and loudness. Report the numbers. The owner will listen in the morning.

### 7.3 The parser lives on the Civil Defence side

- Put it in `src/sim/ems/` (the EMS simulator), never in Tebyan's server.
- It reads the transcript (Arabic or English) and outputs only `{cause, red, yellow, green, eta_min}`:
  - number words 0–20 in both languages, and digits;
  - «ولا» / "no" means 0;
  - triage words: حرجة/critical/serious → red, متوسطة/moderate → yellow, بسيطة/minor → green;
  - ETA phrases: ربع ساعة 15, نص ساعة 30, ثلاث أرباع الساعة 45, ساعة 60, and the English equivalents.
- A total that does not equal the sum, or a missing field, is refused. Never guess.
- Tebyan receives the HL7 messages only. Tests prove no transcript text appears in Tebyan's state, API or log.

---

## 8. On the link: per-session state

The link is now the demo host. Every visitor must get their **own** simulation:
- **Session cookie** (HttpOnly, SameSite=Lax, 2 h idle expiry).
- **State per session** in a Durable Object (one per session, or a keyed store). SSE per session.
- **Reset, feed cut, calls and approvals affect only that session.** Test it: two sessions in parallel never see each other's changes.
- **Session data** holds the role and the language.
- **Static assets** (fonts, audio, logo) are served from the worker. No outside requests.
- **Local mode** (`npm start`) keeps working with in-memory sessions.
- **Deploy** with the existing wrangler login, at each green checkpoint. If a deploy fails, keep the last good one and log it.

---

## 9. The film (a professional demo video)

**Goal:** a complete product film of about 2:00, with music, voice-over, cuts, zoom-ins, zoom-outs and sound design. It is built from real footage of the product (story mode), never from mock screens. Every number on screen comes from the engine.

### 9.1 Pipeline

1. **Raw takes.** Record each shot as its own clip from story mode with Playwright:
   - viewport 1440×810 CSS pixels at device scale 2 (2880×1620 frames), so 1.5–2× zoom-ins stay sharp;
   - 60 fps if smooth, else 30;
   - no system cursor; add an animated pointer in the edit where a click matters.
2. **Edit in Remotion** (npm dev dependency; free for a small team). If Remotion fails twice, use ffmpeg (`zoompan`, `xfade`, `drawtext`).
   - Composition 1920×1080, 30 fps.
   - Zooms and pans ease in and out (no linear moves). Cuts land on the music's beats.
   - Title cards and lower thirds use the design system (§10): Readex Pro, the page colour, the two-line teal and indigo stripe as the transition wipe.
3. **Voice-over** with Piper TTS.
   - Arabic narrator: a different voice from the Arabic paramedic, or the same voice without the radio filter, slower and warmer.
   - English narrator: a different voice from the English paramedic.
4. **Music.** One instrumental track, no lyrics (lyrics would fight the voice-over and the radio call).
   - License: CC0, or CC BY 4.0 with the credit in the end card and in `docs/LICENSES.md`. Sources such as incompetech.com, the Free Music Archive or Pixabay Music.
   - Never a commercial song or anything with unclear rights.
   - Mood: a low tense pulse at the start, building at the radio call, resolving at the decision.
5. **Sound design.** Soft UI clicks, whooshes on transitions, a low hit when the risk jumps, the radio squelch. Use CC0 sources or generate them with ffmpeg.
6. **Mix.**
   - Music ducks 12 dB under the voice and 18 dB under the radio call.
   - Final loudness −14 LUFS integrated, true peak −1 dBTP.
7. **Colour.** Keep the UI colours true; no grading that shifts the brand colours.

### 9.2 Shot list (target 2:00)

| # | Time | Shot and camera | Arabic narration | English narration |
|---|---|---|---|---|
| 1 | 0:00 | Black. Kinetic title, slow push-in. Low pulse. | كل ليلة، تسأل العناية المركزة سؤالًا واحدًا. | Every night, an ICU asks one question. |
| 2 | 0:06 | Second title, then a cut to the sign-in screen. | كم ممرضًا نحتاج الليلة؟ | How many nurses do we need tonight? |
| 3 | 0:12 | Tonight: zoom out from the 12% to the full screen, then into the distribution. | تبيان يحسب الجواب على ألفي ليلة محتملة، لا على رقم واحد. الليلة، ثمانية ممرضين يكفون في ثمانٍ وثمانين بالمئة منها. | Tebyan answers it across two thousand possible nights, not one guess. Tonight, eight nurses are enough in eighty-eight percent of them. |
| 4 | 0:24 | 72 hours: pan along the fan; the scrubber moves. | وينظر اثنتين وسبعين ساعة إلى الأمام، مناوبةً مناوبة. | And it looks seventy-two hours ahead, shift by shift. |
| 5 | 0:34 | Cut to EMS. The radio call plays (music ducks). The transcript lights up. Zoom into the extracted counts, then the privacy gate. | نداء من موقع حريق. يخرج منه أرقام فقط: لا أسماء، ولا نص. | A radio call from a fire. Only counts leave: no names, no text. |
| 6 | 0:52 | Cut to Tonight. The futures redraw (whoosh, low hit), the distribution slides, zoom in on 12% → 31%. | في ثوانٍ، يعيد تبيان الحساب. احتمال ألّا يكفي ثمانية ممرضين الليلة يقفز من اثني عشر إلى واحد وثلاثين بالمئة. | In seconds, Tebyan recomputes. The chance that eight nurses won't be enough tonight jumps from twelve to thirty-one percent. |
| 7 | 1:08 | Why it changed: zoom on the fire call's bar. | ويشرح السبب: نداء الحريق وحده أضاف تسع عشرة نقطة. | And it shows why: the fire call alone added nineteen points. |
| 8 | 1:16 | The alert reaches nursing management; one nurse requested; approved; zoom in on 31% → 9%. | القرار يأتي مع رقمه: ممرض تاسع يخفض الاحتمال إلى تسعة بالمئة. توافق إدارة التمريض، فيُغلق النقص. | Every decision comes with its number: a ninth nurse cuts the risk to nine percent. Nursing management approves, and the gap closes. |
| 9 | 1:34 | Zoom out to the network fans; the transfer is approved and logged. | وحين تمتلئ وحدة، يرى مدير الأسرّة أين ينتظر سرير له ممرض، ولا نقل من دون موافقة. | When a unit fills up, the bed manager sees where a staffed bed is waiting, and nothing moves without a yes. |
| 10 | 1:46 | The feed is cut: the numbers disappear and the stop message shows. Hold. | وإن انقطعت البيانات، يتوقف التوقع. تبيان لا يخمّن. | And if the data stops, the forecast stops. Tebyan never guesses. |
| 11 | 1:54 | End card: logo, «أعداد فقط · ألفا مستقبل · كل إشارة», the simulation note, the music credit. | تبيان. اعرف الليلة، قبل أن تأتي. | Tebyan. Know tonight before it arrives. |

Rules for the narration:
- **Numbers are words**, so the TTS reads them well.
- **Test them against the engine.** Add a test that checks each number in the narration against the engine output: 12.1 → twelve, 31.1 → thirty-one, 9.1 → nine, 88%, 19 points. If the engine differs, rewrite the line to the engine's number; never the reverse.
- **End card note:** «محاكاة: بيانات ومرضى وهميون · الأصوات مولّدة».

### 9.3 Outputs (in `dist/video/`)

| File | Narration | Music, radio, sound | Captions |
|---|---|---|---|
| `tebyan-film-ar.mp4` | Arabic | yes | Arabic, burned in |
| `tebyan-film-ar-novo.mp4` | none (for a live voice-over) | yes | Arabic |
| `tebyan-film-en.mp4` | English | yes | English |
| `tebyan-film-en-novo.mp4` | none | yes | English |

- **Encoding:** H.264, CRF 18, preset slow, AAC 192k.
- **On the link:** encode `tebyan-film-ar.mp4` to 24 MB or less and serve it at `/video`. If it cannot fit without visible artefacts, put it in an R2 bucket named `tebyan-video` and serve it through the worker.
- **Checks you can run without watching:**
  - `blackdetect` (no black frames except shot 1);
  - `freezedetect` (no freeze over 2 s except intended holds);
  - `ebur128` loudness;
  - durations;
  - a contact sheet of shot midpoints in `docs/screens/film-contact-sheet.png`.

  Log every result in the report.
- **Stills:** save stills of every story step in `docs/screens/` (AR and EN).

## 10. Design system

- **Tokens** (from the reference boards):

  | Token | Value | Use |
  |---|---|---|
  | page | `#F4F5FA` | page background |
  | card | `#FFFFFF` | cards |
  | ink | `#0B1324` | main text |
  | ink-2 | `#475166` | secondary text |
  | muted | `#5F6B80` | labels |
  | line | `#E4E7EF` | borders |
  | teal | `#0E8F8F` | marks |
  | indigo | `#4F46E5` | marks, accent text |
  | gradient | `#0E8F8F` → `#4F46E5` | marks |
  | deep gradient | `#0B6E6E` → `#4338CA` | behind white text |
  | shortage fill | `#F59E0B` → `#EA580C`, dark text `#1F1300` | shortage |
  | big risk number | `#9A3412` → `#7C2D12` | the hero % |
  | ok | `#DCFCE7` fill, `#14532D` text | «العدد يكفي» |
  | triage | `#DC2626`, `#CA8A04`, `#16A34A` | always next to the word |
  | before (ghost) | `#94A3B8`, dashed | earlier values |

- **Signature elements:**
  - a two-line stripe under the header (teal 2px, then indigo 2px);
  - cards with a 22px radius, a 1px border and a 3px gradient top line;
  - one hero number per screen.
- **Fonts:** Readex Pro for UI and numbers, Reem Kufi for the wordmark, IBM Plex Mono for codes. All bundled as woff2.
- **English mode:** a full LTR mirror. Charts flip their time axis (§4.1 F5). Every string comes from `console/i18n/{ar,en}.json`, and server-written text follows the session language. Test that no key is missing in either file.
- **Motion:** 700–900 ms ease-out for data; a staggered redraw of the futures; everything still under `prefers-reduced-motion`.
- **Phone width:** every page works at 390px wide.

---

## 11. Order of work (do every block; the times are pacing targets only)

| Block | Target | Content |
|---|---|---|
| A | 23:45 | Prevent sleep, backup, read this file and the refs; create `config/rbac.json`, i18n scaffolding, `docs/SYSTEM.md` |
| B | 01:45 | Engine extensions (§4.2) and their tests; Tonight and 72 hours redesigned forecast-first |
| C | 03:00 | Sign-in, roles, sections, RBAC on every endpoint; per-session state; first deploy |
| D | 04:00 | Radio calls: TTS, radio chain, transcript sync, parser on the EMS side, EMS pages |
| E | 05:00 | Nursing management (heatmap, requests, alerts), network fans and transfers, Why it changed, story mode |
| F | 06:30 | The film: raw takes, music, sound, Arabic voice-over, edit, Arabic outputs, the link video |
| G | 08:30 | What-if, shift briefing, ledger page, admin and platform pages, English strings, English film versions |
| H | 09:00 | Final tests, final deploy, backups, `dist/tebyan-usb.zip` (project, no node_modules, plus the films and the runbook) |

Late is fine; missing is not. Every block gets done. Parked blocks (§1, rule 3) are finished before H.

---

## 12. Finish: morning report and shutdown

Run this only when every block in §11 is done.

1. Write `MORNING_REPORT.md` in the project root (copy it to `docs/`). Keep it short:
   - **Done, by block:** what works, with the link and page names.
   - **Tests:** passed and failed counts; lock unchanged yes or no; the cross-check values from §4.3.
   - **Film:** files, durations, sizes, loudness, the check results, the music track and its license, and the link to `/video`.
   - **Cut or broken:** what and why.
   - **Check first:** the 3 things the owner should look at first in the morning.
2. Restore the power settings you changed.
3. Stop the local servers, save everything, then run:
   `shutdown /s /t 300 /c "Tebyan night build done. Report: MORNING_REPORT.md"`
   (a 5-minute delay, so the owner can cancel with `shutdown /a` if he is awake).
