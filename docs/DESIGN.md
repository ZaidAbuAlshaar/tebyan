# Tebyan console · design (v3: light, editorial, five accounts)

On 1/12/2026 the owner turned down two dark designs, then a light card design, as "basic" and "AI-looking". He asked for something interactive, very clean, and not like a template. This file records what was built instead. The feature list for other designers is still `docs/UI_FEATURES.md`. Screenshots of every step are in `docs/screens/`.

## What makes it look designed, not generated
- **No card grid.** Sections are separated by hairlines and space, like a well-set report, not by bordered boxes. Only three things sit on a tinted surface: the live readout on the start page, the transfer suggestion, and the timeline readout.
- **No icon tiles.** Icons are 16 px strokes, used sparingly.
- **Statuses are filled pills with dark text and an icon** («ينقص ممرض واحد» on amber, «العدد يكفي» on green). This was a dot and coloured text before Addendum 2; on a projector, coloured text washes out.
- **One big number per screen,** large and bold (weight 600 since Addendum 2): tonight's nurses at 128 px. Everything else is small and quiet.
- **A product frame, not a landing page:** a sidebar with the five accounts (01–05) and their keys, a live demo path that ticks itself off, a top bar with the page title and the feed switch, and a status bar like an IDE's (simulation badge, feed, MLLP endpoint, clock, last compute).
- **Real interaction:** the 9 shifts are one interactive timeline. Hover reads a shift aloud, a click or the arrow keys select it, and the hero follows. When a signal arrives, every mark glides to its new height while a ring stays at the old one.

## The frame
- **Sidebar (right, in RTL):**
  - the logo and the unit;
  - «الحسابات»: 01 الإسعاف, 02 العناية المركزة, 03 إدارة التمريض, 04 إدارة الأسرّة, 05 التكامل والتدقيق. Each shows its key on hover, plus badges for open alerts, pending requests, or a transfer suggestion.
  - «مسار العرض»: six steps (call, request, approval, operating list, transfer decision, arrivals). They tick off from the server state, the next one is ringed, and each one jumps to its account. It is hidden by default and shown with the D key (Addendum 2), so the judges never see a script.
  - «إعادة ضبط العرض» and the key hint «1–5 للحسابات · 0 للبداية».
- **Top bar:** the account's title and one-line job on the right; on the left, the only feed switch (addendum 1, B), «● خط حكيم يعمل» with a toggle.
- **Feed cut:** a single amber strip under the top bar on every account, with the server's sentence. Every number disappears.
- **Status bar:** «وضع المحاكاة · مرضى وهميون» in the dashed outline from §5b, the feed state, `MLLP 127.0.0.1:2575`, the frozen clock, and «آخر حساب: 2,000 مستقبل خلال … ms».

## The accounts
| Key | Account | Route | The one job | Primary action |
|---|---|---|---|---|
| 0 | البداية | `#/` | A statement, tonight's live number, the five accounts as a numbered list | «ابدأ العرض من الإسعاف» |
| 1 | الإسعاف · الدفاع المدني | `#/ems` | The one scripted call (addendum 1, A) and a manifest of its 6 HL7 messages, which fill with ACKs | «حاكِ مكالمة الإسعاف» |
| 2 | العناية المركزة | `#/icu` | Tonight's need and why it moved, what feeds the forecast, the 9-shift timeline, and recording what happened | «اطلب ممرضًا إضافيًا لهذه المناوبة» |
| 3 | إدارة التمريض | `#/staff` | Approve or decline nurse requests; the 72-hour table | «وافق» / «ارفض» / «أضف ممرضًا الآن» |
| 4 | إدارة الأسرّة | `#/beds` | Free ICU beds with a nurse in hospitals A–F (now, +24, +48, +72 h), the suggested transfer, decisions | «وافق على النقل» / «ارفض» |
| 5 | التكامل والتدقيق | `#/ops` | Feed status, the simulated Hakeem messages (operating list SIU^S12, census ADT), HL7 log, audit log, every parameter | «حاكِ قائمة العمليات» / «حاكِ تحديث الإشغال» |

## The timeline (ICU)
- One column per shift, right to left in time, grouped by day.
- In each column:
  - the soft bar is P10–P90;
  - the dot is the planning level (P80), teal or amber when short, with its value above it;
  - the hollow ring is the P80 before the last change;
  - the dashed green tick is the beds the roster can staff;
  - an amber stem joins the tick to the dot when the shift is short.
- The capacity is a dashed line labelled «السعة 20»; the gridlines are 10 and 15.
- Under each column: the start time, «الحاجة 9», «الجدول 8», and the state of any request.
- The readout bar under the chart says the hovered shift (or the selected one) in a full Arabic sentence, with ranges written «من 13 إلى 18», so no dash direction is involved.
- The browser only places marks between a floor of 40% of capacity and a ceiling of capacity + 4. That is geometry, not forecasting.

## Visual system
- **Eleven tokens** in `console/style.css` `:root`, enforced by `npm test`:
  - page #FFFFFF, surface #F7F8FA (frame and wells), hairline #E4E7EC;
  - text #101828, secondary #475467;
  - accent #11978E (the logo's teal as a mid-tone);
  - enough #279B57, short #C97208;
  - triage red #D92D20, yellow #BD7C03, green #079455.
- **Projector rules (Addendum 2), all measured by `tests/contrast.test.js`:**
  - text is always --text or --text-2, at least 4.5:1 on whatever is behind it;
  - teal, green and amber are fills that carry dark text (about 5:1) or marks (3.5:1 on white), never text;
  - big numbers are 7:1 or more at weight 600 (measured 17.75:1);
  - lines that carry meaning are at least 2px;
  - no glow.
- **Colour means something:**
  - teal acts or is selected, green is enough, amber is short, grey is tight;
  - triage colours appear only beside the triage word.
- **Type:**
  - Segoe UI or SF Arabic, with tabular numbers;
  - numbers are set light and large;
  - Consolas only for HL7 types, control IDs, times in the log, and the endpoint.
- **Shapes:** 9–11 px radii on buttons; no border on surfaces; one shadow in the whole file, on toasts, because they float.
- **Motion:**
  - pages ease in over 320 ms;
  - numbers roll when they change;
  - timeline marks glide over 760 ms;
  - manifest rows arrive one by one;
  - the current demo step breathes.
  - All of it stops under `prefers-reduced-motion`.

## Unchanged rules
- Every forecast number comes from `/state`. The browser computes only geometry.
- Counts only, and no text input anywhere.
- The simulation badge is on every screen.
- Offline, under a strict CSP, with system fonts only.
- Times are written «من … حتى …», ranges left to right.
- A redesign touches only `view.js` and `style.css`, plus `adapter.js` for new words. `npm test` guards the tokens, the bans and the rules above.

## Night build: one hero per page (F6), console v4
| Page | Hero | Forecast visual first (F1) |
|---|---|---|
| الليلة | the % that 8 nurses won't be enough tonight (gradient, 7:1) | the 2,000-futures distribution beside it |
| الـ 72 ساعة | the fan of futures over the 9 shifts | yes: band, P80, 24 futures, time axis now → +72 h |
| ليش تغيّر الرقم | the one-line cause («… زاد احتمال النقص الليلة 19 نقطة») | the waterfall in points and in beds |
| ماذا لو | the trial column (scenario %) against now | the per-shift risk pills |
| نظرة الخطر (nursing home) | the probability heatmap of the 9 shifts | yes |
| الشبكة (beds home) | the suggested transfer card | six mini fans of free staffed beds |
| نداء جديد (EMS home) | the transcript with its fields underlined | the call's waveform and timeline (EMS has no forecast access, §3.4) |
| الوحدات والجداول (admin home) | the roster steppers | the fan of what the roster covers |
| صحة النظام (super home) | the recompute timeline | yes (a timeline) |
| ملخص المناوبة | the A4 summary of tonight | — (a report) |
| سجل الموثوقية | the two Beta curves | yes (distributions) |
| other lists (requests, alerts, transfers, incoming, sent, OR list, census, users, assumptions, audit, Hakeem, hospitals) | the list itself | they follow the forecast pages and are reached from them |
