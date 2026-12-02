# Tebyan (تبيان) · UI feature list

Use this file to brief a designer or an AI (ChatGPT, v0 or Figma AI) to design the screens. Every number in the examples is real output from the Tebyan engine for the demo scenario. Do not invent other numbers.

---

## 0. Paste-ready prompt (short version)

> Design a **light-theme, Arabic right-to-left web app** called **«تبيان» (Tebyan)** for a Jordanian hospital. It forecasts how many **ICU beds and nurses** a unit needs over its **next 9 shifts (72 hours)**. It updates the moment an **ambulance pre-alert** arrives, and it shows the **gap between the nurses needed and the nurses on the roster**.
>
> The app has **4 accounts (roles)**, each with its own screen:
> 1. **Ambulance dispatcher** (الإسعاف · الدفاع المدني) presses **one button**, «حاكِ مكالمة الإسعاف». It sends the one scripted call: «حريق · 6 مصابين: 2 أحمر، 3 أصفر، 1 أخضر · الوصول خلال 30 دقيقة». There is no form, and nothing can be typed or picked. After the hospital accepts all 6 messages, the button reads «أُرسلت المكالمة» until the demo is reset.
> 2. **ICU charge nurse** (منسّقة العناية المركزة) sees tonight's need, for example «الحاجة 9 ممرضين، على الجدول 8 · ينقص ممرض واحد». She sees which alert caused it and taps **«اطلب ممرضًا إضافيًا»**.
> 3. **Nursing management** (إدارة التمريض) sees every staffing request and the 72-hour staffing table, and taps **«وافق»** or **«ارفض»**. Approving adds a nurse to that shift, so the gap closes.
> 4. **Integration & audit** (التكامل والتدقيق) shows the hospital-system feed (Hakeem) status with an on/off switch, the live HL7 message log, the append-only audit log, the reliability of ambulance alerts (80% → 75%), and every assumption with its source.
>
> **Style:** calm, clinical, world-class SaaS. Think Stripe Dashboard, Linear (light), Apple Health and the NHS design system.
> - White cards on a soft grey page.
> - One blue accent. Green means enough, amber means short. Red, yellow and green are used only for triage.
> - Big clear numbers and plain Arabic sentences.
> - Real buttons, generous spacing, rounded corners (12–16 px) and subtle 1 px borders.
> - **No dark theme, no gradients, no glassmorphism, no stock photos of patients, no emoji.**
>
> **It is a simulation:** show a visible badge «وضع المحاكاة · مرضى وهميون» on every screen.
>
> **Counts only:** there are no names and no text inputs anywhere, only steppers, chips and buttons.

---

## 1. Hard rules (every screen)

| Rule | What it means in the UI |
|---|---|
| **Counts only** | No patient names, IDs, birth dates, diagnoses or free text, ever. No text input fields at all: use steppers, chips, segmented controls and buttons. Say «أعداد فقط: لا أسماء ولا نص حر.» near the alert form. |
| **Numbers come from the engine** | The UI never calculates forecast numbers. It shows what the server sends. Mockups must use the demo numbers in §9. |
| **Simulation is visible** | Show the badge «وضع المحاكاة · مرضى وهميون» in the top bar on every screen. The clock is the simulation clock: «الخميس 26/11 · 09:30». |
| **Arabic first** | Right to left. Western digits (0–9). Times written as «من 23:00 حتى 07:00», never "23:00–07:00", which flips in RTL. Ranges such as 13–18 are shown left to right. |
| **Offline** | No web fonts and no external images. System fonts: Segoe UI or SF Arabic. |
| **Accessible** | Touch targets of at least 44 px. Status shown as text and colour together, never colour alone. Visible keyboard focus. |
| **Feed cut = no numbers** | When the hospital feed (خط حكيم) is cut, every forecast number disappears and the stop message shows. Forms are disabled and show the reason. |

---

## 2. The full demo story (one flow across all accounts)

1. **Start.** On the role picker «اختر حسابك» (simulation, no passwords), choose **الإسعاف**.
2. **Ambulance dispatcher** presses «حاكِ مكالمة الإسعاف», the one scripted call:
   - **cause:** حريق (fire);
   - **ETA:** 30 minutes;
   - **patients:** 2 red, 3 yellow, 1 green.
   - The app shows that 6 HL7 messages went out and the hospital acknowledged all 6 (6/6 AA). The button then reads «أُرسلت المكالمة»: one call per demo.
3. **Switch to منسّقة العناية.** A new-alert banner appears.
   - **Tonight's card** changes from «الحاجة 8 ممرضين · على الجدول 8 · العدد يكفي» to «الحاجة 9 ممرضين · على الجدول 8 · ينقص ممرض واحد».
   - **The card explains why:** «ارتفعت الحاجة من 8 إلى 9 بعد تنبيه الإسعاف S001 (حريق · 6 مصابين · 30 دقيقة)».
   - **She acts:** she taps «اطلب ممرضًا إضافيًا لهذه المناوبة», and the request status shows «بانتظار موافقة إدارة التمريض».
4. **Switch to إدارة التمريض.**
   - The request appears in the inbox: «الخميس 26/11 · مناوبة 23:00 · +1 ممرض · بسبب تنبيه S001».
   - Management taps «وافق». The shift's roster becomes 9 and its status turns «العدد يكفي».
   - The 72-hour table shows the other short shifts, so management can act on them too.
5. **Back in العناية**, tonight's card now reads «العدد يكفي», with a note «تمت الموافقة على ممرض إضافي».
6. **Patients arrive.** The ICU nurse records «وصل 4 من 6» on alert S001. The reliability of ambulance alerts updates from 80% to 75%.
7. **Switch to التكامل والتدقيق.** Cut the feed with «افصل خط حكيم»:
   - every forecast number on every screen disappears, and the message «انقطع خط حكيم الساعة 09:30. توقّف التوقع: لا أرقام حتى يعود الخط، ولا يقبل تبيان إشارات جديدة.» shows;
   - a new alert is refused with «خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.»;
   - reconnect, and everything returns;
   - the audit log shows every step above.
8. **Presenter:** «إعادة ضبط العرض» resets everything before the next judge.

---

## 3. Shared shell (all accounts)

- **Top bar** (right to left):
  - logo «تبيان»;
  - unit «العناية المركزة · 20 سريرًا · ممرض لكل سريرين»;
  - **account switcher**: 4 tabs, each with an icon and a name;
  - simulation badge (dashed outline);
  - clock «الخميس 26/11 · 09:30» with the caption «ساعة المحاكاة»;
  - **feed status pill** «خط حكيم يعمل» (green, with a small live dot) or «خط حكيم مقطوع» (amber);
  - **the feed switch** «افصل خط حكيم» / «أعد وصل الخط». This is the only way the feed is cut: a manual demo switch. There is no automatic detection, and nothing may claim there is.
- **The clock never moves:** it is fixed at «الخميس 26/11 · 09:30» for the whole demo.
- **Notifications:** a toast or banner when something happens in another account, for example «تنبيه مسبق جديد من الإسعاف: 6 مصابين · حريق · 30 دقيقة» or «تمت الموافقة على طلب ممرض إضافي». Each has a link to the relevant screen.
- **Feed-cut state:** a full-width amber banner under the top bar on every account, plus the per-screen behaviour described in each section.
- **Server lost** (the local server stopped): a grey banner «انقطع الاتصال بخادم تبيان المحلي. تأكد أنه يعمل.»
- **Phone width:** everything stacks into one column, and the account switcher becomes a bottom tab bar.

---

## 4. Account 0 · Role picker «اختر حسابك»
- The title «من أنت في هذا العرض؟» and a subtitle «دخول تجريبي، بدون كلمات مرور. كل البيانات وهمية.»
- **4 large cards.** Each has an icon, a role name, a one-line purpose and a button «ادخل»:
  1. «الإسعاف · الدفاع المدني»: «أرسل تنبيهًا مسبقًا بأعداد المصابين قبل وصولهم.»
  2. «منسّقة العناية المركزة»: «اعرف كم ممرضًا تحتاج الليلة، واطلب الناقص.»
  3. «إدارة التمريض»: «وافق على طلبات الممرضين للمناوبات الـ 9 القادمة.»
  4. «التكامل والتدقيق»: «خط حكيم، رسائل HL7، السجل، والافتراضات.»
- **A small footer:** «كل رقم في تبيان من المحرك نفسه · counts only · simulation».

---

## 5. Account 1 · Ambulance dispatcher «الإسعاف · الدفاع المدني»

**Goal:** fire the one scripted call with one click (team decision, addendum 1).

- **One big card:**
  - an ambulance icon and a small caption, «المكالمة التي ستصل إلى المستشفى»;
  - the call in plain text: «حريق · 6 مصابين: 2 أحمر، 3 أصفر، 1 أخضر · الوصول خلال 30 دقيقة». Each triage word sits **next to its colour dot**;
  - **one button**, «حاكِ مكالمة الإسعاف»;
  - the note «أعداد فقط: لا أسماء ولا نص حر.» with a lock icon.
  - There are **no steppers, no chips and no inputs**: nothing can be typed or picked.
- **After the hospital accepts all 6 messages (6 × AA):**
  - the button becomes disabled and reads «أُرسلت المكالمة» until «إعادة ضبط العرض»;
  - below it: «استلم المستشفى 6 من 6 رسائل (AA)», with the 6 messages (triage dot and word, `ADT^A14`, `S001-1` … `S001-6`, «قُبلت (AA)»);
  - a button «شاهد أثرها في العناية المركزة».
- **Failure** (refused, 400, or any AR): show the Arabic reason under the button and keep the button enabled.
- **Feed cut:** the button is disabled and shows «خط حكيم مقطوع، فلا يقبل تبيان تنبيهات جديدة حتى يعود.»
- **Side card, «مكالمات هذا العرض»:** the call with its status, «بانتظار تسجيل الوصول» or «وصل 4 من 6».

---

## 6. Account 2 · ICU charge nurse «منسّقة العناية المركزة»

**Goal:** know tonight's need in one glance, understand why it changed, and act.

1. **The hero «الليلة» card** for the shift «الخميس 26/11 · من 23:00 حتى 07:00»:
   - a **big number**: nurses needed (9), with «ممرضين مطلوبين»;
   - next to it: «على الجدول 8»;
   - a status tag: «ينقص ممرض واحد» (amber) or «العدد يكفي» (green);
   - a visual of nurse slots: 9 needed, 8 rostered and 1 missing, for example 10 small pills where 8 are filled, 1 is amber and 1 is empty;
   - a sentence: «العناية المركزة، الخميس 26/11 من 23:00 حتى 07:00: الحاجة 9 ممرضين بمستوى P80، وعلى الجدول 8. ينقص ممرض واحد.»;
   - **why it changed**: «ارتفعت الحاجة من 8 إلى 9 بعد تنبيه الإسعاف S001 · حريق · 6 مصابين · بعد 30 دقيقة» (shown only after an alert);
   - **beds**: «17 سرير مطلوب بمستوى P80 · المدى المعقول 13–18»;
   - **the primary action** (only when short): «اطلب ممرضًا إضافيًا لهذه المناوبة». After tapping, the status reads «طُلب · بانتظار موافقة إدارة التمريض», and after approval «تمت الموافقة · الجدول الآن 9».
2. **«المناوبات الـ 9 القادمة» (72 hours):** a horizontal strip of 9 shift cards running right to left, grouped by day (الخميس، الجمعة، السبت، الأحد). Each card shows:
   - the time («23:00»);
   - «الحاجة 9» and «الجدول 8»;
   - a status tag (an amber icon and «ينقص 1», or a green «يكفي»);
   - a small bar for beds at P80.
   - Tapping a card opens it in the hero card. Every short card has its own «اطلب ممرضًا» button.
   - An optional compact chart above the strip shows the beds needed per shift: a P80 line with a soft P10–P90 range band, the line from before the last alert as a faint dashed line, and the staffed-beds level as a dashed step line.
3. **«تنبيهات الإسعاف الواردة»** (incoming alerts): cards for S001 and the rest, each showing «حريق · 2 أحمر · 3 أصفر · 1 أخضر · بعد 30 دقيقة».
   - The action «سجّل الوصول» opens a small control: «وصل [−] 4 [+] من 6» and «سجّل».
   - Afterwards the card shows «وصل 4 من 6».
4. **«موثوقية التنبيهات»** (small): «تقدير وصول المُبلَّغ عنهم: 80% · Beta(8,2)», which becomes 75% · Beta(12,4) after recording 4 of 6.
- **Feed cut:** the hero card and the strip hide every number and show the stop message. Buttons are disabled.

---

## 7. Account 3 · Nursing management «إدارة التمريض»

**Goal:** approve or decline staffing requests, and see staffing risk across 72 hours.

1. **The «طلبات الممرضين» inbox:** a card per request:
   - «الخميس 26/11 · مناوبة 23:00 · العناية المركزة · +1 ممرض»;
   - the reason «الحاجة 9 والجدول 8 · بعد تنبيه S001»;
   - the time requested;
   - buttons **«وافق»** (primary) and **«ارفض»** (secondary). There is no free-text reason field.
   - Tabs: «بانتظار القرار» (pending), «تمت الموافقة» (approved) and «مرفوضة» (declined).
2. **«المناوبات الـ 72 ساعة»:** a table, or a heatmap grid, with one row per shift:
   - the shift;
   - **الحاجة**;
   - **على الجدول**, including approved extras («8 + 1»);
   - **الفجوة**;
   - the status;
   - an action, «أضف ممرضًا», which creates and approves a request in one step.
   - Summary chips at the top: «5 مناوبات ينقصها ممرض · 4 تكفي».
3. **«ماذا لو؟»:** not in this version.

---

## 8. Account 4 · Integration & audit «التكامل والتدقيق»

1. **«خط حكيم»** (the hospital-system feed):
   - a status card with a big state («يعمل» / «مقطوع»), the endpoint `MLLP 127.0.0.1:2575`, the last message time, and messages accepted and refused;
   - an explanation: the cut is manual, from the switch in the top bar. While cut, every forecast number disappears, and any new alert, request or arrival record is refused.
2. **«رسائل HL7»:** a table with the time, triage (dot and word), the type `ADT^A14`, the control ID, the ACK (AA or AR) and the reason when refused. Expanding a row shows the raw message, with segment names in bold.
3. **«السجل»:** the append-only audit log, showing the time, the event (in Arabic), the details and the actor «unauthenticated (SIMULATION)».
4. **«الافتراضات»:** a table of all 18 parameters, with the Arabic label, the value, a kind tag and the source. The kind tags are معطى، مثال، افتراض الفريق، افتراض and اختيار.
5. **«موثوقية التنبيهات»:** Beta(8,2) = 80%, and the history of reconciled alerts.
6. **«إعادة ضبط العرض»:** resets everything before each judge.

---

## 9. Real numbers for mockups (demo scenario)

**The scripted call:** fire, ETA 30 minutes, 2 red, 3 yellow, 1 green.

| Shift | Before the alert: P80 beds / nurses needed / roster | After the alert |
|---|---|---|
| الخميس 26/11 · 15:00 | 15 / 8 / 8 · يكفي | 17 / 9 / 8 · ينقص 1 |
| **الخميس 26/11 · 23:00 (الليلة)** | **16 / 8 / 8 · يكفي** | **17 / 9 / 8 · ينقص 1** |
| الجمعة 27/11 · 07:00 | 16 / 8 / 9 · يكفي | 18 / 9 / 9 · يكفي |
| الجمعة 27/11 · 15:00 | 17 / 9 / 8 · ينقص 1 | 18 / 9 / 8 · ينقص 1 |
| الجمعة 27/11 · 23:00 | 17 / 9 / 8 · ينقص 1 | 18 / 9 / 8 · ينقص 1 |
| السبت 28/11 · 07:00 | 17 / 9 / 9 · يكفي | 18 / 9 / 9 · يكفي |
| السبت 28/11 · 15:00 | 17 / 9 / 8 · ينقص 1 | 18 / 9 / 8 · ينقص 1 |
| السبت 28/11 · 23:00 | 18 / 9 / 8 · ينقص 1 | 18 / 9 / 8 · ينقص 1 |
| الأحد 29/11 · 07:00 | 18 / 9 / 9 · يكفي | 18 / 9 / 9 · يكفي |

- **Tonight's reasonable range (P10–P90):** 12–17 before the alert, 13–18 after.
- **Reliability of ambulance alerts:** 80% · Beta(8,2), then 75% · Beta(12,4) after recording 4 of 6.
- **Unit:** 20 ICU beds, 1 nurse for every 2 beds. The roster is 9 at 07:00, 8 at 15:00 and 8 at 23:00.

---

## 10. Visual direction (light)

- **Palette:**

  | Role | Colour |
  |---|---|
  | Page | #F5F6F8 |
  | Cards | #FFFFFF |
  | Borders | #E4E7EC |
  | Text | #101828 |
  | Secondary text | #475467 |
  | Accent (buttons, selection, focus) | #1D4ED8 |
  | **Enough** | #067647 |
  | **Short** | #B54708, with #FEF0C7 as its soft background |
  | Triage red / yellow / green | #D92D20 / #CA8504 / #079455 |

  Colours carry meaning only, and the triage colours are used only next to the triage words.
- **Type:** Segoe UI or SF Arabic. Big numbers 56–96 px, semibold, with tabular digits. Body 15 px with an Arabic line height of 1.6. Labels 13 px in the secondary text colour.
- **Shapes:** cards with 16 px radius, a 1 px border and very soft or no shadow. Tags and pills 24–28 px high with an icon and a word. Buttons 44 px high.
- **Motion:** numbers roll when they change, bars and lines glide (about 600 ms), and new rows fade in. Everything stays still under "reduce motion".
- **References:**
  - the NHS design system (cards, tags, confirmation panels, plain language);
  - Stripe Dashboard and Linear in light mode (calm, precise);
  - Apple Health (big numbers, gentle colour);
  - LeanTaaS iQueue and Qventus (hospital capacity and staffing forecasting);
  - Saudi Sehhaty / Tawakkalna (native Arabic RTL).

---

## 11. Do not
- Add an «اشرحلي» button, an AI chat, or any LLM call. There is no API key anywhere.
- Claim the system detects feed loss by itself. The cut is a manual demo switch.
- Move the clock. It stays at «الخميس 26/11 · 09:30».
- Use a dark theme, gradients, glassmorphism, neon, 3D, stock photos of patients or emoji.
- Add any text input, name, ID or free-text note.
- Show any number that isn't in §9, or invent "AI accuracy" figures.
- Use colour as the only signal; every status needs a word.
- Write time ranges with a dash inside Arabic text; write «من … حتى …».
