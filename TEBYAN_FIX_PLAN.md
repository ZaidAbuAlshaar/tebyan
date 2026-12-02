# Tebyan · fix plan (Wed 2/12) — supersedes TEBYAN_ART_DIRECTION.md

This file merges three things into one order of work:
- a hands-on review of all six roles and 23 pages (confirmed bugs and UX);
- the owner's role-distribution complaint, plus one data leak found by testing;
- the art direction.

If `TEBYAN_ART_DIRECTION.md` is already applied, keep it and apply the amendments in §3. If it is not, apply it **with** those amendments.

Rules from `TEBYAN_NIGHT_BUILD.md` §1 still hold:
- the lock is unchanged;
- counts only;
- every number from the engine;
- simulation visible;
- backups and green tests at each checkpoint;
- decisions logged in `docs/DECISIONS.md`.

Work alone and do not ask. **The film is the target:** render it by 20:00 at the latest (§9). Whatever is not done by then is listed in the report, and the film shows what is done.

---

## 1. Confirmed bugs (first, in this order)

1. **Empty Network page after a role switch.** Switching from Nursing management to Bed manager showed the header and footer but no content, until a reload.
   - Fix the state transition.
   - Add a loading state, and an error state with «أعد المحاولة» instead of a blank area.
   - **Test:** switch every role to every other role, with existing calls, requests and transfers in the session; each home page renders its content.
2. **Language switch leaves the page title and description in the old language** (seen on Hospitals) until you leave and come back.
   - The whole page, including `document.title`, re-renders in the same frame.
   - **Test:** for every page, switch AR→EN→AR and assert there is no string from the other language.
3. **OR cancellations default to 4 of 4.** One click can record the whole list as cancelled.
   - The field starts empty, labelled «عدد العمليات الملغاة من أصل 4».
   - Before saving, show «ستسجّل إلغاء N من 4 عمليات».
   - Allow a later correction, with a reason, logged.
4. **Alerts do not follow the forecast.** After the OR list, Fri 15:00 reached 60–61%, but Alerts still showed only the old call's 31% and 27%.
   - Re-evaluate the alerts after **every** input: call, OR list, census, arrivals, approvals, settings.
   - Scope: all 9 shifts in the 72 hours. Show the policy on the page.
   - Statuses: «جديد، مستمر، تصاعد، انخفض، أُغلق».
   - Show the risk at trigger time and the risk now, and keep a short history.
   - An old alert never looks current.
5. **Rounded change reads as no change** («الخطر 5% وكان 5%»). When |Δ| < 1 point, show one decimal («4.6% ← 5.1%») or «تغيّر أقل من نقطة مئوية».
6. **Real time and simulation time are mixed.** Show three separate times wherever they matter:
   - scenario time («وقت السيناريو: الخميس 26/11 · 09:30»);
   - last engine run (real date and time);
   - last data received (real date and time).

   «الليلة» always carries its date.
7. **System health** shows «0ms» and a fixed «npm test passed» sentence with an internal path. Replace with:
   - the measured time (`<1 ms` when under 1 ms);
   - the app and model versions;
   - the last check, with its date and build id, linked to the test report;
   - three separate states: «الخدمة تعمل» / «البيانات حديثة» / «المحرك صالح لإنتاج توقع».

## 2. Roles: distribution and data (the owner's complaint)

**Problem in numbers:**

| Role | Pages shown | View-only |
|---|---|---|
| Nursing management | 16 | 12 |
| Super admin | 24 | 18 |
| Bed manager | 9 | 8 |
| ICU | 12 | 8 |

Every role sees most of one global menu, stamped «للاطّلاع».

**Leak:** from the EMS session, writes are blocked correctly (403), but `GET /state` returns the hospital's whole internal state to Civil Defence: the forecast, network, 23 parameters, requests, alerts and audit log.

### 2.1 Workspaces (flat menus, 3–5 pages each, most of them actionable)

| Role | Pages, in order (the first one is home) |
|---|---|
| الإسعاف · الدفاع المدني | نداء جديد · النداءات المرسلة |
| مشرف/ة التمريض | الليلة · الـ 72 ساعة · الإشارات الواردة · طلباتي · ملخص المناوبة |
| إدارة التمريض | نظرة الخطر · الطلبات · ماذا لو · الـ 72 ساعة · سجل الموثوقية |
| إدارة الأسرّة | الشبكة · النقلات · السعة والإشغال |
| أدمن المستشفى | الوحدات والجداول · التخطيط والتنبيهات · المستخدمون والأدوار · سجل التدقيق (this hospital) |
| سوبر أدمن | صحة النظام · التكامل مع حكيم · المستشفيات · الافتراضات · سجل التدقيق |

- **No more «للاطّلاع» stamps.** If a control is unavailable to a role, it is disabled, with the reason on focus or hover.
- **«ليش تغيّر الرقم»** becomes a panel inside الليلة and الـ 72 ساعة. **Alerts** live inside نظرة الخطر (Nursing) and as a banner on الليلة (ICU).
- **«الافتراضات ومصادرها»** opens from a «مصادر الأرقام» link under every forecast, not from a menu, except for the super admin.
- **The super admin** sees no clinical pages: hospital data stays separate. In the demo, other roles open only from the demo bar (§2.3).
- **Role descriptions match reality.** Every page that says it manages something has the actions:
  - Users & roles: change a role and deactivate an account (this session only), with search and status;
  - Hospitals: a detail page per hospital (units, data freshness, integration status);
  - OR list: the super admin sends the simulated list; the ICU records cancellations;
  - the access matrix in `config/rbac.json`, the buttons and the role cards all say the same thing. Add a test that checks this.

### 2.2 Data scoping on the server

`GET /state` and SSE return, per role, only what that role's pages need:

| Role | Receives |
|---|---|
| EMS | its own calls, their ACKs and the scenario time. **No hospital data at all.** |
| ICU | its unit's forecast, signals, its requests, its alerts, contrib, ledger summary |
| Nursing | the forecast, requests, alerts, what-if, ledger |
| Beds | the network, transfers, its unit's capacity and census |
| Admin | settings, users, this hospital's audit, integration status |
| Super | health, integrations, hospitals, assumptions, audit; **no** shift forecast detail |

**Tests:** for each role, the payload has no keys outside its list, and EMS receives none of `forecast`, `network`, `params`, `requests`, `alerts`, `log_recent`.

### 2.3 Shell and navigation

- **Desktop:** a right-side menu with the role's pages. A top bar for context:
  - hospital and unit names, large and clear;
  - the shift;
  - the three times (§1.6);
  - feed status;
  - the account menu.
- **Phone:** a bottom sheet.
- **Account menu:** a real menu (role, hospital, language, sign out). Today it sends you back to the role picker.
- **Demo bar.** A separate, clearly marked bar «تجربة الأدوار · محاكاة» holds:
  - role switching;
  - reset;
  - the feed cut;
  - the story mode.

  It replaces «أدوات المحاكاة» and is visually distinct from the product.

## 3. Amendments to TEBYAN_ART_DIRECTION.md

- **Keep the identity; strengthen the system.** Teal stays the identity. Use canvas `#F6F8F7` (light off-white, not beige) and calm 1px borders.
- **The teal and orange double line** appears **only** on the sign-in page, as the signature. Everywhere else it is gone: orange is a warning colour, not decoration.
- **Logo:** use the official logo mark, small, in the header, everywhere. Remove the separate «ت» square.
- **Type:** one Arabic family (IBM Plex Sans Arabic), two main weights (400, 600), plus 700 for the hero number. Inter for English. Important operational details are never the smallest text on screen.
- **Cards** hold a decision or a group of information, never a single paragraph. No full-width single-row layouts with empty space under them (the requests page): use a reading width or a proper table.
- **Buttons:** one primary per task. Pressing it shows «جارٍ الإرسال…» or «جارٍ الحفظ…» at once.
- **Motion:** numbers and text never fade in. Values appear at once; only the change highlight animates.
- **Bidi:** isolate P80, times and request, call and transfer IDs as LTR.

## 4. Tonight: decision first, forecast as the evidence

Order on the page, top to bottom:

| Zone | Content |
|---|---|
| Context | hospital, unit, shift with date, data freshness |
| The answer | «تحتاج مناوبة الليلة ممرضًا إضافيًا» (or «العدد يكفي الليلة») |
| Supporting numbers | المطلوب 9 · المجدول 8 · الفجوة 1 · احتمال النقص 31% |
| Main action | «اطلب ممرضًا إضافيًا» |
| Effect of the action | «الاحتمال بعد الإضافة 9%» |
| Why | «نداء حريق: 6 مصابين، الوصول خلال 30 دقيقة» with a link to the signal, and the before/after («12% ← 31%») |
| Next shifts | the 9 shifts in time order, the riskiest highlighted, each with its own action |
| Details (expandable) | the 2,000-futures distribution, P80, the assumptions and sources |

Two rules for this page:
- **Keep the gap and the risk apart.** The gap (need versus roster at P80) and the shortage risk (`p_short`) are two different numbers, explained in one line each.
- **Explain P80 in plain words:** «خطة بتكفي في 8 من كل 10 ليالي محتملة». The symbol goes into the details.

**The film still gets its forecast moments:** the risk jumping 12% → 31%, the 72-hour strip, and the details opening to show the 2,000 futures.

## 5. Decisions follow real steps (approval is not execution)

- **Nurse:**
  - steps: طلب ← موافقة ← تخصيص ممرض مؤهل ← تأكيد التكليف ← مباشرة المناوبة;
  - the assignment picks from a fictional nurse pool (IDs and qualification only, e.g. «N-014 · تمريض عناية حثيثة · مجمع التمريض»; no names);
  - approval raises **planned** coverage, labelled «مخطط»; confirmation raises **confirmed** coverage;
  - both are visible, and the risk shows both («9% إذا تأكّد التكليف»);
  - a nurse cannot be assigned to two overlapping shifts (test);
  - two approvals of the same request: the second gets 409 (test).
- **Transfer:**
  - stages: مقترح ← بانتظار قبول المستشفى المستقبل ← مقبول ومحجوز ← بانتظار النقل ← غادر ← وصل ← مكتمل / ملغى;
  - census changes only at «غادر»;
  - approval changes only the **planned** occupancy, labelled «مشروط بالتنفيذ».
- **In the film,** the chain stays fast: the request, the approval (planned 9%), the assignment and the confirmation, shown in a few seconds.

## 6. EMS: the call is the centre

Order on the page:
1. **The active call** and its start time.
2. **Play, pause, replay.**
3. **The transcript.**
4. **Review fields:** red, yellow, green, total, ETA and the receiving hospital (the demo hospital). They are editable before sending, and the total is checked against the sum. A word the parser was not sure of is marked «تحقق من هذا» instead of shown as fact.
5. **«تأكيد وإرسال».**
6. **«استلم المستشفى النداء · {time}».**
7. **Update or cancel the call** (a cancel sends a cancellation; the forecast drops the signal).

The call library shrinks to a compact selector of 4 calls with an AR/EN switch. Voice names, Piper, the HL7 details and AA/AR move into a collapsed «تفاصيل المحاكاة والتكامل».

**Privacy line, short:** «للمستشفى بتوصل الأعداد بس». Do not claim on screen that the audio never leaves the device.

The page stacks into one column below 1200px wide: no broken «رسالة 1 من 6» rows.

## 7. Other pages (only these changes)

- **نظرة الخطر:** shifts sorted by risk, with open requests and time-to-act.
- **الـ 72 ساعة:**
  - today and the selected shift clearly marked;
  - a table toggle as an alternative to the chart;
  - an action for the selected shift;
  - 12 background paths at most, lighter than the planning line.
- **Requests:** requester, unit, shift, count, reason, owner, time, and the status history.
- **Alerts:** as in §1.4: severity, owner, time, status, current value, action, and the history of the risk.
- **Network:**
  - a sortable comparison table **with** the small charts;
  - the values and a numeric axis on every chart;
  - beds free **now** first;
  - «احتمال ما في سرير» explained against the ICU's «احتمال نقص التمريض»: they are different quantities, so say so in one line each;
  - explain why the network uses P10–P80 and the ICU P10–P90, or unify them.
- **Shift briefing:** every change source, data times, the planning level, and a handover line.
- **Ledger:** keep it as the learning of signal arrivals. Say clearly that forecast-versus-actual accuracy needs real data and is not shown.
- **Units & rosters:** dated shifts; preview the effect before applying a change.
- **Planning & alerts:** plain explanations of P75/P80/P90 and a preview of how many shifts change.
- **Hakeem integration:** the two «النوع» columns become «نوع الرسالة» and «تصنيف الحدث».
- **Assumptions:** human-readable names, with a source type: علمي / افتراض الفريق / إعداد المستشفى.
- **Audit:** a readable summary first, technical details on expand, with role and hospital.
- **Every chart:**
  - an axis with counts or percentages;
  - a table alternative;
  - the forecast's issue time.
- **Never «100%»:** show «أكثر من 99.5% ضمن المحاكاة».

## 8. Accessibility (cheap, do it)

- Touch targets of at least 44px, including the header buttons (today 32–34px).
- Single choices (planning level, shift) as radio groups, not checkboxes.
- Every − and + button has a name («زِد عدد الواصلين»).
- The shift selector announces a name and a value.
- Keyboard focus survives partial re-renders.

## 9. The film and the story

1. **Update the story mode** to the new flows: decision-first Tonight, the EMS review and confirm, the nurse assignment, the transfer stages, the demo bar.
2. **Keep the shot list of `TEBYAN_NIGHT_BUILD.md` §9.2**, adapted to the new screens. The narration numbers are still checked against the engine.
3. **Render all four versions by 20:00 at the latest.** Fix `/video` (404 this morning) and put the Arabic web version there. Deploy.

## 10. Not today (list them in the report, under «بعد النهائي»)

- Real security: SSO, encryption, device and session management.
- Concurrency hardening beyond the two tests in §5: out-of-order and lost messages, retries after a network drop.
- Safari, Firefox and PWA testing, and a full phone pass beyond the stacking in §6.
- Model calibration against real data.
- Departments other than the ICU, the national command centre, and EMS routing (slide 10 marks it as a goal that needs Civil Defence).

## 11. Report

Update `MORNING_REPORT.md`:
- what was done from each section;
- the role payload test results;
- before and after screenshots of Tonight, EMS, Network and Nursing in `docs/screens/`;
- the film files and their checks;
- the «بعد النهائي» list.

Do not shut down the PC.

---

## Addendum to TEBYAN_FIX_PLAN.md §4 (Tonight): the unit floor plan

The owner wants the ICU floor plan in the reference image: 20 beds in two rows of 10,
nurse station in the middle, doors, a key panel, and the decision panel on the right.
Build it as the centre of Tonight, between the decision panel and the next-shifts strip.
The 2,000-futures distribution moves into the expandable details.

1. Engine (server side): per shift, bed_odds[k] = share of futures needing at least k beds,
   for k = 1..20.
   Tests:
   - bed_odds[staffed + 1] equals p_short;
   - bed_odds[staffed + 3] equals p_short_plus1 (ratio 2);
   - the lock is unchanged.
   Tonight after the fire call should give about 15: 67.9, 16: 48.5, 17: 31.1, 18: 18.1,
   19: 9.1, 20: 3.4. Cross-check only; never tune.
2. Drawing:
   - thin petrol architectural lines on white, beds numbered 1-20, each bed showing
     its number and its % (one decimal under 10%);
   - fill strength follows bed_odds;
   - beds covered by a nurse are teal, the first uncovered beds are warning amber
     with an amber outline, and beds under 1% are an empty outline.
3. Nurses:
   - one bracket per nurse over each bed pair (1-2, 3-4, ...), so roster 8 covers 1-16;
   - the first uncovered pair gets a dashed amber bracket «بدون ممرض»;
   - a planned extra nurse is a dashed teal bracket «مخطط»; a confirmed one is solid.
4. Toggle «الآن» / «الليلة · متوقع»:
   - «الآن» shows the census as filled beds (14) and today's day-shift coverage;
   - «الليلة» shows bed_odds and tonight's coverage.
5. Key panel («المفتاح»):
   - covered, uncovered, planned nurse, a probability scale 0-100%;
   - one line: «رقم السرير = ترتيبه بالحاجة (لو احتجنا 17 سريرًا)، مش سرير أو مريض معيّن».
6. Decision panel (right), as in the image:
   - shift and time, required 9 / scheduled 8;
   - «خطر النقص 31%» as warning (amber, not red);
   - an arrow, then «بعد ممرض إضافي 9%» as stable green;
   - one primary button.
   Its numbers equal bed_odds at the coverage edge.
7. Motion:
   - when a signal lands, the beds whose odds changed highlight for 1.5 s, with their delta;
   - when a nurse is planned, the new bracket draws in.
8. Accessibility:
   - a table alternative (bed, odds, covered or not);
   - every bed has an accessible label («سرير 17: احتمال الحاجة الليلة 31%، بدون ممرض»).
9. Film: in shots 6 and 8, show beds 15-18 rising after the call, then the ninth nurse's
   bracket covering 17-18 as the risk drops to 9%.

---

## Owner note on the floor plan (Wed 2/12, 12:08)

The owner sent the reference image (saved as `design/refs/floorplan-reference.png`) with this line:

> اعمل نفس كيف راسم beds لا اكثر ولا اقل

(Draw the beds exactly as the image draws them: no more, no less.)

Read with the addendum above:
- The layout is the image's: two columns of 10 beds facing a central corridor (beds 1–10 in the left room, top to bottom; 11–20 in the right room), not two horizontal rows. Bed numbers on the outer side. The nurse station (a desk with two screens) in the corridor, double doors at the top and the bottom, grey outer walls, bay partitions.
- Each bed is the image's bed: the mattress, the pillow and the bedside screen toward the corridor. Nothing is added to the drawing beyond what the image shows and the addendum's data asks for.
- The key panel keeps the image's three entries (ICU bed, wall, door); the decision panel keeps the image's order (header, the night shift and its hours, required and scheduled, the risk, an arrow, the risk after one more nurse, one button).
