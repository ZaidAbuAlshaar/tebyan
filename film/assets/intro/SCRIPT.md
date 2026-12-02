# Tebyan pitch intro: three teasers, then the hand-off (Wed 2/12 evening)

**The ask (user, 2/12 evening):**
- Round 1: an intro that plays before the pitch, "not a full video, just a 30 s intro". It must not explain the idea; it sets the stage for the presenter. No data, and a very strong hook.
- Round 2: «حط في السكريبت… كمان تيزر وكمان تيزر». Two more teasers next to the Civil Defence call, all three before the video starts. No ending on «تبيان»: it ends on «خلّينا نحكيلكم عشان تعرفوا أكثر عن مشروعنا», and that's it.
- Round 3: «مش هو يعمل المؤثرات، يجيب من برا… او يحسن». Every sound effect is now a real recording from Pixabay, in place of the ones made in code.
- Round 4: «الأصوات… مش لابقة مع الفيديو… بدنا كل اشي يكون لابق مع كله»: the radio must sound like a real ambulance radio, the heartbeat must be really strong, and the transitions, the edits and the music must all fit together.
- Round 5: «الفريم الاولى يكون اشي حقيقي… صورة حريق وصورة اسعاف وناس تتحرك بشبه الأردن»: the first scene is real-looking footage from the first frame, made with Gemini video.
- Round 6: «لو عملنا بعد الاسعاف كانو اشي بالicu يكون كمان فيديو؟»: the ICU teaser plays over Gemini footage too.
- Round 7: «معاي 6$ على open router استخدمهم وزبطلي فيديو ما صار»: the shots that hadn't come out are in: the fire (B2, from Gemini) and the paramedic on the radio in the cab (C2, made with Veo 3.1 Fast on the user's OpenRouter credit).

A first 35 s concept with new narration lines was dropped in round 1 because it explained the idea.

**What it is:**
- About 34.2 s: three dramatized teasers, the ICU's one question, then the hand-off.
- **No name and no logo.** The last words on screen are «خلّينا نحكيلكم… عشان تعرفوا أكثر عن مشروعنا.»
- No numbers, charts or product screens on screen. The only figures are clock times and bed numbers inside the scenes.
- **Teaser 1 is footage from the first frame,** three AI clips cut on the downbeats (prompts in `film/assets/intro/VEO-PROMPTS.md`): a night street in an Amman-like hillside neighbourhood, the ambulance coming up through the neighbours, the fire above the roofs (A, Gemini); the burning balcony of a limestone block, the camera pushing in (B2, Gemini); the paramedic on the radio in the ambulance's cab (C2, Veo 3.1 Fast on OpenRouter). The English cut mirrors the cab shot, so its words, set on the left, don't cover him.
- **Teaser 2 is footage too:** an ICU ward at night, the patient of bed 4 in front and the nurse far away at another bed. One clip from prompt D, cut into three shots on the beat with the alarm and the words, under the ECG trace.
- Both say they are AI-generated: «مشهد تمثيلي · فيديو مولّد بالذكاء الاصطناعي».
- No new voices:
  - teaser 1 is the film's radio call (Daro), rebuilt as an ambulance radio from the clean take;
  - teasers 2 and 3 have no voice;
  - the narration is the film's lines 01 and 02 (Arlo).
- **One beat grid and one piece of music.** Music A (110 BPM) plays from the first frame: its own quiet opening under the three teasers, opening up scene by scene, then its build from the downbeat after the chat. Every cut lands on one of its downbeats.
- **The heartbeat is the thread:** it comes in under the end of the call, carries the cut to the ICU, races, stops when the alarm goes, and comes back in the silence before the drop.
- **Sound effects:** 19 real recordings from Pixabay Sound Effects (Pixabay Content License), cut, layered and levelled by `intro.py`. Sources and authors: `film/assets/sfx-pixabay/LICENSE.md`. Under teaser 1, each shot's own sound (the street, the fire, the cab) runs low and muffled under the call; the ICU clip plays muted under teaser 2's own sound. The films keep their own set.
- **How it ends:** the music stops dead two bars after the drop and the frame holds, so the presenter starts in the silence.

**Build:**
1. `python -I -X utf8 film/scripts/intro.py` grades the footage into `film/public/video/`, cuts the sound effects from `film/assets/sfx-pixabay/`, builds the radio call, the street and the music, and writes `film/src/intro-<lang>.json`.
2. `node film/scripts/render.mjs Intro-ar Intro-en` renders to `dist/video/tebyan-intro-<lang>.mp4`, mastered to −14 LUFS and −1 dBTP.

## The three teasers

Each teaser carries the «مشهد تمثيلي» label in a corner (in teasers 1 and 2: «مشهد تمثيلي · فيديو مولّد بالذكاء الاصطناعي»). The music's quiet opening runs under all three, low-passed under the radio and opening up scene by scene.

| # | Time (ar) | Sound | Picture |
|---|---|---|---|
| 1 | 0.0–7.8 s | **The street, then the ambulance radio.** For the first second, the street's own sound: the siren coming up the hill and the neighbours. Then a squelch burst as the paramedic keys up (the shots' own sound drops away, muffled, under him: the street, then the fire, then the cab); his voice through a real speech codec and a small speaker, driven hard, with the siren and the cab behind him and the channel's static. The triage list is cut out: «مستشفى، هون إسعاف الدفاع المدني. معنا حريق، ستة مصابين… واصلين خلال نص ساعة. حوّل.» A walkie-talkie beep as he lets go. A heartbeat comes in under his last words. | **Footage from the first frame** (AI-generated, labelled so), three shots on the downbeats: the hillside street at night, the ambulance far up the hill under the fire (0.0 s); the burning balcony of a limestone block, the camera pushing in, as «حريق» lands with a low boom (3.4 s), then «مصابين»; the paramedic on the radio in the cab, red and blue lights on the dashboard, «بالطريق» (5.6 s); he lowers the radio on the beep as he lets go. His voice runs as a live trace along the bottom. When he lets go, the footage fades into the petrol of the monitor and the trace flattens into one green line at the monitor's height. |
| 2 | 7.8–12.2 s | **The monitor at 2:40 at night.** Match cut on a downbeat. A ventilator breathes in the room. Three strong heartbeats on the beat, each with the monitor's beep. On the fourth beat the rhythm breaks: the monitor goes frantic on the music's eighth notes, with a hit. It cuts off dead with the picture. | **Footage of the ICU at night** (AI-generated, labelled so), coming out of the petrol around the green line in four frames, three shots on the beat: the ward, the patient of bed 4 in front and the nurse far away (7.8 s); a punch-in on the patient as the alarm goes (9.4 s); the nurse at the far bed (10.5 s). Over it, «العناية المركزة · 2:40 ص» and the green ECG trace drawing the heartbeats we hear; the frame punches on each. On the alarm the trace turns red and fibrillates, the room turns red, the frame flashes red on the beat (under 2 flashes a second), and «سرير 4» slams in. Two beats later, over the nurse: «والممرضة… عند سرير 9.» |
| 3 | 12.2–16.5 s | **The night nurses' group chat.** Smash cut on a downbeat to a quiet bedroom, a clock ticking on every beat. The phone buzzes on the bedside table as the message lands; a soft tick when someone starts typing. Then nothing when they stop, and one more buzz. A swell rises into the music. | A plain chat window (no app's look), «تمريض العناية». مشرفة الشفت, 2:43 ص: «في حدا بيقدر ييجي هسّا؟». Three typing dots appear… and disappear. 2:51 ص: «حدا؟» In its last frames the phone flies at the camera and past it. |

## Then the question and the hand-off

| Time (ar) | Sound | Picture |
|---|---|---|
| 16.5 s | The swell's impact on the downbeat where music A's build comes in (the chords go on as in the track). | Cut to the question with a soft flash; the frame settles. |
| 17.3–20.8 s | Arlo (film line 01): «كل ليلة، العناية المركزة بتسأل نفس السؤال:» | Kinetic type. «العناية المركزة» lands on a beat. |
| 21.2–23.6 s | Arlo (film line 02): «الممرضين اللي على الجدول… بيكفّوا؟» | «بيكفّوا؟» slams in huge on a downbeat, with a hit and a shake. |
| 25.3–27.2 s | The music's own pre-drop silence. Two heartbeats in it, then the track's own pickup into the drop. | The frame goes dark and one line sits in the silence: «وما حدا بيعرف… لحد ما يوصلوا.» It pulses with the two heartbeats. Then three frames of black. |
| 27.2 s | **DROP**: a boom, a hit and a sub drop with the music's own. | «خلّينا نحكيلكم…» slams in with a flash and a shake, and a teal bar draws under it. |
| 29.6 s | The next downbeat. | «عشان تعرفوا أكثر عن مشروعنا.» comes in under it. |
| 31.8 s | Dead stop on the second downbeat after the drop, with a boom and a hit. | A small flash, then the frame holds. The note fades in: «مشهد تمثيلي · الفيديو والأصوات مولّدة بالذكاء الاصطناعي · موسيقى…». |
| 31.8–34.1 s | Silence. | The hold. **The presenter starts here.** |

**English (`Intro-en`):** the same cut on the same grid (34.2 s), with the English takes and text:
- teaser 1: the same footage, with the cab shot mirrored so the words on the left don't cover the paramedic, labelled "Dramatization · AI-generated footage"; the radio call: "…six injured… Arriving in thirty minutes. Over.";
- teaser 2: the same footage and label; "ICU · 2:40 AM", "BED 4", then "The nurse… is at bed 9.";
- teaser 3: "ICU nurses", Shift supervisor: "Can anyone come in now?", the typing dots, then "Anyone?";
- line 01: "Every night, the ICU asks the same question:";
- line 02: "Is the roster enough?";
- on screen: "…and nobody knows until they arrive.";
- the hand-off: "Let us tell you…" and then "…so you know more about our project."

**Data:** none on screen. The paramedic says «ستة» and «نص ساعة» as part of the story. The clock times (2:40, 2:43, 2:51) and the bed numbers are part of the scenes, not data.

**Footage** (AI video, prompts in `VEO-PROMPTS.md`):
- Teaser 1, three clips, cut by `SHOTS` (and `CLIP_FILE`) in `intro.py`:
  - `film/assets/intro/footage/a/gemini-a.mp4` (10 s, 720p 24 fps, Gemini, 2/12 20:53, prompt A): the street.
  - `footage/b/gemini-b.mp4` (10 s, 720p 24 fps, Gemini, 21:37, prompt B2): the fire, from 3.4 s.
  - `footage/c/veo-c.mp4` (8 s, 1080p 24 fps, `google/veo-3.1-fast` on OpenRouter, about 21:49, prompt C2): the cab, from 2.4 s. The English cut mirrors it (`MIRROR_LTR` in `intro.py`).
  - Not used: `footage/c/omni-c-unused.mp4`, the same prompt from `google/gemini-omni-1.2-flash` (a Paris street through the windshield).
- Teaser 2: `film/assets/intro/footage/d/gemini-d.mp4` (10 s, 720p 24 fps, made 2/12 21:24 from prompt D), cut by `ICU_SHOTS` in `intro.py` and played muted.
