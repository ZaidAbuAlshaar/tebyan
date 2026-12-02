# Tebyan business model film: «الجولة» (Wed 2/12, about midnight)

**The ask (user, 2/12 night):**
- After «الكانفس الحي»: «بدي اكثر وحدة تكون فكرة يعني اول مرة حد بيشرحها زي هيك طريقة او حد يعملها اصلا» and «بدي الفيديو يكون لحالو».
- How we read it: the most original way to explain the canvas, in a film that stands on its own. It is not tied to the pitch intro (its own music and its own look) or to the presenter (it has its own beginning and ending, and names Tebyan itself).

**The idea: the canvas as an ICU ward on its morning round.**
- An architect's floor plan of an ICU draws itself: nine beds, five on top and four below, around the nurses' station.
- «كل يوم الصبح، الدكاترة بيعملوا جولة على المرضى.» Then «اليوم… المرضى هم نموذج عملنا.», and the beds' tags flip from «سرير 1…9» to the canvas's nine blocks.
- The round walks from bed to bed in the PDF's order. At each bed the camera stops and its chart slides in:
  - a photo strip (the canvas film's AI clip for that block, labelled);
  - «سرير n · <the block>»;
  - the judge's question («مين بيدفع؟ ومين بيستخدم؟», «قدّيش السعر؟»…);
  - the PDF's answer, one statement per downbeat, ticked off like a chart;
  - a chip for each qualifier the PDF itself gives: green for evidence («بيانات 2024», «مجرّب», «معايير»), amber for what is still a plan («مقترح», «مستهدف», «خطتنا», «محاكاة، P50»).
- A dotted thread ties the chart to its bed; the bed's tag turns teal and gets a tick once it is seen.
- The last stop, in the music's breath, is the nurses' station, with the logo on its screen: «وهون… عند محطة التمريض، بيشتغل تبيان.»
- On the drop the ward folds into the PDF's canvas: each bed becomes its card, in the PDF's layout. The title lands a line per half bar: «بينباع للمستشفيات. بينستخدم عند محطة التمريض. وسعره… بالسرير.» It settles into the PDF's header: the logo, «تبيان», «نموذج العمل التجاري» and the title line.
- The canvas holds with each card's answer and its chips, and the music ends on its own final hit and ring-out.

**Only the PDF's numbers.** Every figure and qualifier is the PDF's (`TEXT` and `CHIP` in `film/scripts/round.py`). The end note says the footage is AI-generated and the prices are proposed, and credits the music.

**Music:** C, «Arabic Epic» by Alec_Koff (Pixabay Content License), the user's first pick of the five trailer cues (17:24). 95.7 BPM; the beds land on its downbeats.
- The film starts at track bar −22 (2.96 s), the start of a phrase, so the plan draws on the track's own opening.
- The revenue bed (5) opens on the track's jump into its full section (film bar 12).
- The station sits in the track's near-silent breath (film bar 21); the ward folds on its drop (film bar 22).
- Four bars after the drop the music jumps to the track's own final hit (track bar +26, a 150 ms equal-power cross-fade on the two downbeats) and rings out.

**Build:**
1. `python -I -X utf8 film/scripts/round.py` cuts the music to `film/public/audio/round-music.wav` and writes `film/src/round-<lang>.json`. The clips are the canvas film's (`film/public/video/canvas-*.mp4`, made by `canvas.py`).
2. `node film/scripts/render.mjs Round-ar Round-en` renders to `dist/video/tebyan-round-<lang>.mp4`, mastered to −14 LUFS and −1 dBTP.

## The timeline

One bar is 2.51 s. Times are the same in both languages (71.2 s).

| Film bars | Time | Picture | Sound |
|---|---|---|---|
| 0–1 | 0.0–2.5 s | The ward's walls draw like an architect's pen; the beds, the monitors and the station appear. | The track's opening; the ward's monitors beep softly. |
| 1–2.5 | 2.5–6.3 s | «كل يوم الصبح، الدكاترة بيعملوا جولة على المرضى.» over the whole ward. | |
| 2.5–4 | 6.3–10.0 s | «اليوم…», then «المرضى هم نموذج عملنا.» The beds' tags flip to the blocks. | A hit; a tick for each tag. |
| 4–21 | 10.0–52.7 s | The round, bed 1 to bed 9 (below). | At each bed a beep and a swish; a pop for each next statement. |
| 21–22 | 52.7–55.2 s | The nurses' station: «وهون… عند محطة التمريض،» then «بيشتغل تبيان.» | The track's breath; a heartbeat. |
| 22–24 | 55.2–60.2 s | **Drop:** a flash; the ward folds into the canvas; the title, a line per half bar. | A boom, a hit and a sub; a hit on each next line. |
| 24–26 | 60.2–65.2 s | The title settles into the header; the full canvas with every answer and chip; the note. | The drop section. |
| 26–28.4 | 65.2–71.2 s | The track's final hit: the cards glow once; the canvas holds. | The track's own ending, ringing out. |

## The round

| Bed | Film bars | Block | Statements (chips) |
|---|---|---|---|
| 1 | 4–6 | Customer segments | «وزارة الصحة بتدفع.»; «ومشرفو التمريض بيستخدموه.» (بيانات 2024) |
| 2 | 6–8.5 | Value proposition | «الفجوة بتبيّن… وهي لسّا بتنسدّ.» (معايير); «33% شفتات إضافية أقل» (محاكاة، P50) |
| 3 | 8.5–10 | Channels | «عبر EHS: تجربة ← عقد.» |
| 4 | 10–12 | Customer relationships | «تجربة 90 يوم… مجاناً للمستشفى.»; «أهداف مختومة من الأول.» |
| 5 | 12–15 | Revenue streams | «3 دنانير للسرير بالشهر.» (مقترح); «مستشفى 200 سرير = 7,200 دينار بالسنة.»; «التعادل: حوالي 7 مستشفيات.» (بيانات 2024) |
| 6 | 15–16.5 | Key resources | «محرّك تنبؤ… موصول بـHL7.» (مجرّب) |
| 7 | 16.5–18 | Key activities | «بنتنبأ كل يوم… وبنقيس دقتنا.» |
| 8 | 18–19.5 | Key partners | «EHS · مركز الصحة الرقمية · جمعية المستشفيات الخاصة» (مستهدف، معايير) |
| 9 | 19.5–21 | Cost structure | «حوالي 44,000 دينار بالسنة.» (خطتنا) |

**English (`Round-en`):** the same film on the same grid, with the English text: "Every morning, doctors do a round of their patients." / "Today… the patients are our business model."; "And here, at the nurses' station, is where Tebyan works."; "Sold to hospitals. Used at the nurses' station. Priced per bed." The ward reads from the left in English and from the right in Arabic, and each clip is mirrored in the language whose words would cover its subject, as in the canvas film.
