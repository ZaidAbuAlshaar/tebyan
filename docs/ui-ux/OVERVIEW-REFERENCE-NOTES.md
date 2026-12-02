# Owner's Overview mockup: what to take, what to replace

Image: `tebyan-claude-brief/assets/reference-04-overview-owner.png`.

It is a **layout and polish reference** for the app shell and the Overview page. It is not a data source and not a spec for content. Read it together with the master brief and `AUDIT-2026-12-02.md`.

## Take

- **App shell:**
  - a right-hand petrol sidebar with grouped navigation;
  - a hospital/unit selector;
  - a data-freshness pill, a search field (only if real searchable items exist), notifications and the account.
- **Overview hierarchy:**
  - greeting and scope line;
  - one row of four KPIs;
  - the 72-hour forecast as the main visual, with a "now" line, a labelled capacity line and a band;
  - Alerts and tasks with severity;
  - a compact numeric shift matrix.
- **Polish:** quiet canvas, card proportions, petrol and teal balance, the alert rows with a severity tag.

## Replace or remove (each one breaks the brief or the honesty rules)

| In the mockup | Problem | Replace with |
|---|---|---|
| «مستشفى الملك عبدالله» and the building photo | A real hospital's name and image in a simulation; a decorative photo behind operational data | The scenario's own name, e.g. «مستشفى أ · العناية المركزة (محاكاة)»; no photo |
| A logo mark that is not Tebyan's | The brief: keep the approved logo | The repo's logo asset |
| «البيانات محدثة قبل دقيقتين» and «26 يناير 2025» | Fake live status and a wrong date | Three times (fix plan §1.6): scenario time «الخميس 26/11/2026 · 09:30», last engine run, last data received |
| Occupancy 86%, +4% vs last week, 28 free beds, −6 nurses, capacity 40 | Invented; the engine models one ICU of 20 beds with no weekly history | Engine values (table below) |
| CCU, ER, Surgery and Internal rows | These departments do not exist in the engine | ICU beds and ICU nurses rows for 9 shifts; network ICUs A–F as a second matrix |
| Tooltip «المتوقع 42، نطاق 46–48، درجة الثقة 82%» | The point lies outside its own range; there is no computed confidence score | Shift, P50, P10–P90, staffed capacity and gap; no confidence score |
| A solid «البيانات الفعلية» line over −24 h | No history exists in the simulation | A single "now" point (census 14) and the now boundary, with «لا يوجد سجل فعلي في المحاكاة» |
| The Sankey with 124, 86, 38… | No transition data; the brief keeps the Sankey off the Overview anyway | Remove |
| Permanent «تحليل تبيان» box with "+18% in 24 h" | Invented figure; the brief says AI stays collapsed | A collapsed «ليش تغيّر الرقم» drawer from `contrib` |
| Heatmap cells with mini bar glyphs and an inconsistent legend | The brief wants clean signed numbers | `+2`, `0`, `−1`, `—`, with the legend from the brief §4 |

## Engine values for the Overview (demo scenario, after the fire call)

These are the numbers the Overview shows. Read them from state; never hardcode them.

| KPI | Value | Field |
|---|---|---|
| ICU occupancy now | 14 of 20 (70%) | `census.now`, capacity |
| Staffed beds free now | 4 | network A `now.free` (day roster 9 × 2 = 18, minus 14) |
| Tonight's nurse balance | −1 (need 9, roster 8) | `roster − nurses_needed` |
| Tonight's shortage risk | 31% (12% before the call) | `p_short` |

**Bed balance at P80**, `staffed_beds − p80`, for the 9 shifts from Thu 15:00:

| | Thu 15 | Thu 23 | Fri 07 | Fri 15 | Fri 23 | Sat 07 | Sat 15 | Sat 23 | Sun 07 |
|---|---|---|---|---|---|---|---|---|---|
| After the call | −1 | −1 | 0 | −2 | −2 | 0 | −2 | −2 | 0 |
| Before the call | +1 | 0 | +2 | −1 | −1 | +1 | −1 | −2 | 0 |

**Nurse balance after the call:** −1, −1, 0, −1, −1, 0, −1, −1, 0.

Colour comes from the configured thresholds, not from this table.
