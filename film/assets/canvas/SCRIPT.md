# Tebyan business model canvas film: «الكانفس الحي» (Wed 2/12 night)

**The ask (user, 2/12 night):**
- «طيب لو بدنا نعمل فيديو bussines model canvas explination بس بطريقة كثير جديدة شو بتقترح». Three concepts were proposed. The recommended one, «الكانفس الحي» (the living canvas), was built when the user sent the canvas itself (`Tebyan-Business-Model-Canvas.pdf`) without picking; another concept can still replace it.
- "i need only for the bussines model". How we read it: the film is about the business model only, so it shows no product screens. The three cards that were to show the app (value proposition, key resources, key activities) show footage instead.

**What it is:**
- 52.7 s (1582 frames at 30 fps, 1920×1080), in Arabic (`Canvas-ar`) and English (`Canvas-en`).
- **The PDF's canvas comes alive.** A heartbeat line sweeps in and draws the canvas in the PDF's layout: five cards on top, four below, the cost structure wide. Then, on the music's downbeats and in the PDF's order, the heartbeat reaches each card: it lights up and opens to the full frame as a live shot, with the question a judge would ask, then the canvas's answer in one to three statements, one per downbeat. It closes back into its place on the next card's downbeat, still playing, with its answer in two lines.
- **In the music's silence before the drop** the whole canvas is alive: nine shots playing in their cards, a heartbeat running across them all.
- **On the drop**, the PDF's title, a line per half bar: «بينباع للمستشفيات. بينستخدم عند محطة التمريض. وسعره… بالسرير.» / "Sold to hospitals. Used at the nurses' station. Priced per bed." It settles into the header over the canvas.
- **Dead stop** two bars after the drop; the canvas holds 2.5 s for the presenter.
- **Only the PDF's numbers and qualifiers.** Each qualifier the PDF gives is on screen as a dashed pill: «أسعار مقترحة» (proposed prices), «مستهدفين» (targets), «خطتنا» (our plan), «محاكاة، P50» (simulation, P50). Partners are names only, no logos.
- **Honesty:** every open card is labelled «فيديو مولّد بالذكاء الاصطناعي» / "AI-generated footage"; the end note says the scenes are AI-generated and the prices proposed. The hospital clip's made-up signage is blurred.
- **Music:** music A (the films' "Epic Trailer", 110 BPM), from 10.457 s into the track, so its build starts on the first card and its pre-drop silence falls on the living canvas. +2 dB from the drop. Every card opens on one of its downbeats.

**Build:**
1. `python -I -X utf8 film/scripts/canvas.py` grades and loops the clips into `film/public/video/canvas-<key>.mp4` (crossfaded loops, so a card can play as long as it needs), cuts the music to `film/public/audio/canvas-music.wav`, and writes `film/src/canvas-<lang>.json` (every frame time, the text and the sound effects).
2. `node film/scripts/render.mjs Canvas-ar Canvas-en` renders to `dist/video/tebyan-canvas-<lang>.mp4`, mastered to −14 LUFS and −1 dBTP.

## The timeline

One bar is 2.18 s. Times are the same in both languages.

| Bars | Time | Picture | Sound |
|---|---|---|---|
| 0–2 | 0.0–4.4 s | The heartbeat sweeps across the dark frame. «9 أسئلة لازم يجاوبها أي مشروع.» on its first beat, «هاي أجوبتنا.» on its second; then it draws the nine cards, one after another, and the header comes in. | A heartbeat; the monitor's beep on each beat; a tick as each card is drawn. |
| 2–4 | 4.4–8.7 s | Card 1, customer segments: the nurses' station at night. | Each card: the beep and a swish as it opens, a pop on each next statement. |
| 4–8 | 8.7–17.5 s | Card 2, value proposition: the ICU ward at night (the intro's clip D). Three statements, the last «33% شفتات إضافية أقل». | The music's build comes in. |
| 8–9 | 17.5–19.6 s | Card 3, channels: the hospital from the air at blue hour. | |
| 9–11 | 19.6–24.0 s | Card 4, customer relationships: a training room, nurses and a trainer. | |
| 11–14 | 24.0–30.5 s | Card 5, revenue streams: a row of beds, slowed. «3 دنانير للسرير بالشهر.», then the 200-bed hospital, then break-even. | |
| 14–16 | 30.5–34.9 s | Card 6, key resources: a hospital server room. | |
| 16–17 | 34.9–37.1 s | Card 7, key activities: an engineer setting up the station's computer with a nurse. | |
| 17–18 | 37.1–39.3 s | Card 8, key partners: a meeting over Amman. | |
| 18–20 | 39.3–43.6 s | Card 9, cost structure: hands on a laptop at night. | |
| 20–21 | 43.6–45.8 s | The whole canvas alive, nine shots in their cards; a heartbeat runs across them and lights each card; a slow push-in. | The music's own silence; one strong heartbeat in it. |
| 21–22.5 | 45.8–49.1 s | **Drop.** A flash and a shake; the title, a line per half bar. | A boom, a hit and a sub drop; a hit on each next line. |
| 22.5–23 | 49.1–50.2 s | The title settles into the header over the canvas. | |
| 23 | 50.2 s | **Dead stop.** A small flash; the note fades in at the bottom. | A boom and a hit, then silence. |
| 23–24.2 | 50.2–52.7 s | The hold. **The presenter starts here.** | Silence. |

## The footage

Nine clips, one per card. Prompts are in `film/assets/canvas/prompts/`, the clips and each job's status in `film/assets/canvas/footage/`. All are documentary-style, set in Amman, with no readable text asked for. Gemini's "Create video" was greyed out that night (the day's limit was used by the intro), so the new clips were made with Google Veo 3.1 through OpenRouter's video API, on the user's credit: 720p, 6 s, 16:9, no sound.

| Card | Shot | Prompt | Model | Cost |
|---|---|---|---|---|
| 1 Customer segments | A charge nurse in a hijab at the nurses' station at night, a colleague passing behind | `f1-station` | Veo 3.1 Fast | $0.48 |
| 2 Value proposition | The ICU ward at night (the intro's clip D, made with Gemini) | intro prompt D | Gemini | — |
| 3 Channels | A limestone hospital at blue hour from the air, an ambulance at the door; its made-up signs are blurred in `canvas.py` | `f3-hospital` | Veo 3.1 Fast | $0.48 |
| 4 Customer relationships | Four nurses and a trainer in a hijab at a wall screen | `f4-training2` (take 1 from `f4-training` is kept unused: the trainer did not look Jordanian) | Veo 3.1 Fast | $0.48 + $0.48 |
| 5 Revenue streams | A row of empty beds, tracking along it, slowed to 0.62 | `f5-beds` | Veo 3.1 Fast | $0.48 |
| 6 Key resources | A hospital server room, a dolly along the racks | `f6-servers` | Veo 3.1 Lite | $0.18 |
| 7 Key activities | An engineer plugs into the station's computer, a nurse points and nods | `f7-setup` | Veo 3.1 Fast | $0.48 |
| 8 Key partners | A doctor, a man in a suit and a younger man at a laptop, Amman's limestone through the windows | `f8-partners` | Veo 3.1 Fast | $0.48 |
| 9 Cost structure | Hands typing on a laptop at night, coffee, city lights | `f9-desk` | Veo 3.1 Fast | $0.48 |

In all, $4.02 of OpenRouter credit ($4.34 before, $0.32 after). Each clip is graded like the intro's and looped with a crossfade; a clip is mirrored in the language whose words would cover its subject (`mirror` in `canvas.py`).

## The words

The exact text of every card in both languages is in `TEXT` in `film/scripts/canvas.py`; it follows the PDF and adds nothing to it.
