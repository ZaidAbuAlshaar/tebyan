# Layout v2: decision first (proposal, 2 Dec 2026, 23:45)

Covers «الليلة» (icu), «نظرة الخطر» (nursing) and «الشبكة» (beds). The components stay the same; only their order and sizes change. Every number still comes from the engine. The three PNGs here are 1440×900 targets drawn with the after-S001 numbers.

## Rules for every role home page
1. **Row 1 is the decision.** One full-width hero card with three zones, read right to left: the answer in words, then the number with its proof, then the single action and its effect. One primary button per page.
2. **Row 2 is the evidence** that explains the number.
3. **Row 3 is the outlook or detail.** Anything else becomes a link or is collapsed.
4. Secondary facts (occupancy, free staffed beds now) become small chips in the header, not KPI cards.
5. Each number appears once per screen. Today 31% appears 4 times on «الليلة».
6. Decision and evidence fit above the fold at 1366×768. Content is at most 1120 px wide, with 16 px gaps; card radius and borders stay as they are.
7. With nothing to decide, the hero shows the calm state in the same slot, so the page does not jump: «العدد يكفي الليلة» / «لا قرارات بانتظارك» / «لا اقتراح نقل الآن».

## «الليلة» (tonight.png)
- Header chips: «الإشغال الآن 70% · 14 من 20», «أسرّة لها ممرض متاحة الآن 4».
- Hero, right to left:
  - «الليلة تحتاج ممرضًا إضافيًا» with «8 مجدولون · 9 مطلوبون عند P80».
  - 31% and «كان 12% قبل إشارة الإسعاف S001», with a mini histogram of the 2,000 futures cut at 16.
  - «اطلب ممرضًا إضافيًا» with «31% ← 9%», «يذهب الطلب لإدارة التمريض للموافقة» and a link to «توزيع الأسرّة».
- Row 2: «ليش تغيّر الرقم؟» (the sentence plus the existing Sankey) next to the alerts.
- Row 3: the 9-shift heatmap with the tonight column outlined.
- The fan chart moves to «الـ 72 ساعة» and is reached by a link. Remove the 4 KPI cards and the separate histogram card.
- The bed-layout view stays inside the app shell (sidebar and top bar), like every other view.

## «نظرة الخطر» (risk.png)
- Hero: «قرارات بانتظارك»:
  - Zones: R001 «ممرض واحد إضافي لمناوبة الليلة», then «31% ← 9%» (if confirmed), then «موافقة» / «رفض».
  - Underneath: a stepper «الموافقة ← تخصيص ممرض ← تأكيد التكليف».
  - In step 2 the nurse pick is a compact select, not a list of 8 radio buttons.
- Row 2: the 9-shift risk bars (after vs before S001). The 25% threshold is a dashed line with its label in the legend; no label may cross the line.
- Row 3: the roster-vs-need table, next to the alerts and «ماذا لو».

## «الشبكة» (network.png)
- Hero: T001:
  - What: «انقل مريضًا واحدًا من مستشفى أ إلى مستشفى ج · 18 دقيقة · خلال 24 ساعة».
  - Why: «أ بعد 24 ساعة: 0 · لا سرير 21%»; «ج: 7 الآن · 5 بعد 24 ساعة».
  - Action: «موافقة» / «رفض» with «لا نقل بدون موافقة · الاقتراح ليس حجزًا».
- Row 2: the network table, with A at +24 h outlined and row C tinted.
- Row 3: «الأسرّة الفارغة لكل مستشفى، على محور واحد», collapsed by default.

## Do not change
Test ids, routes, role pages, the copy, the numbers, the colours, the logo.
