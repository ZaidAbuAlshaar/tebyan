# Target screens: visual reference (2026-12-02)

Made in the ChatGPT chat "Tebyan UI Design Summary". Every number was checked against
`tests/fixtures/state-after-call.json` and the engine output after the S001 fire call.

## Files
Downloaded by Chrome to `C:\Users\User\Downloads`. Copy them into this folder:

| File | Role | Page (rbac.json) | What it shows |
|---|---|---|---|
| tebyan-screen-1-allaila.png | icu | tonight | KPIs 70% (14/20), 4 staffed beds free now, nurse balance −1 (8 scheduled, 9 needed), risk 31% (12% before S001). Histogram of 2000 futures, 10–25 beds (623 of 2000 above 16 = 31%). 72 h fan P10–P90, median, staffed step 16/16/18…, capacity 20. Sankey: current 11.8 + routine 2.4 + S001 1.3 → 15.5 vs 16 staffed. Shift heatmap: bed balance, nurse balance, risk. Logo pasted in from the approved logo file. |
| tebyan-screen-2-tawzee-alasirra.png | icu | (floor plan, no page id yet) | 14 occupied. 8 nurses × 2 beds = 16 staffed. Beds 17–20 have no nurse. bed_odds: 13 → 92%, 14 → 83%, 15 → 68%, 16 → 49%, 17 → 31%, 18 → 18%, 19 → 9%, 20 → 3%. 31% → 9% with +1 nurse. |
| tebyan-screen-3-nazrat-alkhatar.png | nursing | risk | Risk per shift after/before S001: 27/31/12/36/37/18/38/38/20 vs 4/12/5/22/26/12/29/30/14. Threshold 25%. Roster vs need table. R001. Alerts N002/N001. What-if: nurse absent 68%, +1 nurse 9%. |
| tebyan-screen-4-alshabaka.png | beds | network + transfers | 6 fictional hospitals × now/+24/+48/+72: free staffed beds at P80, plus P(no free bed). T001 A → C, 18 min, within 24 h, "no transfer without approval". |
| tebyan-screen-5-nidaa-jadeed.png | ems | ems-new | Real call-1 transcript (console/audio/calls.json), 2 red / 3 yellow / 1 green, ETA 30 min, 6 HL7 messages AA, call library of 4 calls × 2 languages. |

## Rules when implementing
- These images are visual targets only. Every number on screen must come from the engine/state, never typed in from an image.
- Sidebar items per role follow config/rbac.json (the images already match it).
- Use the approved logo file as is; never redraw it.
- Pick one time direction for charts and tables. The images mix left-to-right charts with right-to-left tables.
- "Nurse absent 68%" was derived, not read from the engine's what-if: 7 nurses → 14 staffed beds → bed_odds[15] after S001 = 67.9%. If the live what-if shows a different value, the live value wins.

## Known defects in the images (do not copy)
- Screen 1: at full zoom the role line under the logo is garbled, and the "2" in «26/11» in the subtitle is malformed.
- Screen 4: «لا سرير: أقل 1%» should read «أقل من 1%». Stray comma after 51% and 53% in row د.
