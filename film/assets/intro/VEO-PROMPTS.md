# Teaser 1 footage: Gemini video (Veo) prompts

The user asked on 2/12 evening for the opening to be real footage from the first frame: «الفريم الاولى يكون اشي حقيقي… صورة حريق وصورة اسعاف وناس تتحرك بشبه الأردن».

The three shots cut on music A's downbeats under the radio call. The words on screen still come from the call. Times are for the Arabic cut; the English cut is within two frames of them.

| Shot | Time (ar) | What it shows | What lands on it |
|---|---|---|---|
| A | 0.0–3.4 s | The ambulance comes up a hillside street in Amman through the neighbours, with firelight above the roofs | The paramedic keys up at 1.0 s; «إسعاف الدفاع المدني ← مستشفى أ · العناية المركزة» |
| B | 3.4–5.6 s | The building on fire | «حريق» 0.7 s in, then «مصابين» |
| C | 5.6–7.8 s | In the cab, the paramedic on the radio, face turned away | «بالطريق»; the heartbeat comes in; he lets go and the trace flattens into the ECG line |

The footage is AI-generated, and the frame says so: «مشهد تمثيلي · فيديو مولّد بالذكاء الاصطناعي» / "Dramatization · AI-generated footage". It carries no real logos, no readable writing, and no visible injuries. The sound comes from the intro's own mix; the clips play muted.

## Style line (the end of every prompt)

> Photorealistic handheld documentary footage, like real news-camera footage shot at night on a 35mm lens; natural film grain, slightly desaturated, deep shadows, warm sodium streetlights mixed with red and blue emergency lights. 16:9. No on-screen text, no subtitles, no captions, no logos, no readable signs or writing anywhere.

## A: the ambulance arrives

> A steep, narrow street in a residential hillside neighborhood of Amman, Jordan, at night in winter: four-story apartment buildings clad in pale beige limestone, rooftop water tanks and satellite dishes, cars parked along the curb. A white boxy ambulance van with red stripes and flashing red and blue lights drives up the street toward the camera. Neighbors in winter jackets (men, some wearing red-and-white keffiyehs; women in hijabs and long coats) step aside and hurry along the sidewalk, some pointing up at orange firelight and smoke glowing above the rooftops further up the hill. The camera walks backward ahead of the ambulance, slightly shaky. Audio: approaching siren, engine, footsteps, an anxious crowd murmur.

## B: the fire

> Night. Looking up from the street at a four-story pale beige limestone apartment building in Amman, Jordan: bright orange flames and thick black smoke pour out of a third-floor window and balcony, embers drifting down. In the foreground, out of focus, the dark silhouettes of neighbors watching, and a firefighter in a reflective jacket running toward the entrance; red and blue emergency lights sweep across the stone facade. The camera slowly pushes in toward the burning window. Audio: roaring, crackling fire, glass breaking, distant sirens, indistinct shouting.

## C: on the radio

> Night. Inside the front cab of an ambulance speeding through Amman, Jordan. A tight over-the-shoulder shot from behind a paramedic in a dark navy uniform in the passenger seat: he holds a black radio handset close to his mouth and presses its talk button; his face is turned away from the camera, in shadow. Through the windshield, streetlights and pale stone buildings rush past, blurred; a red emergency light pulses across the dashboard and his shoulder. The camera shakes slightly with the road. Audio: muffled siren outside, engine roar, radio static.

## B2: the fire, reworded (2/12, about 21:36)

B without the place name and the "news-camera" phrase, and with the roofs' water tanks and satellite dishes for the look. It came out on the first try.

> Night. Looking up from the street at a four-story apartment building clad in pale beige limestone, with rooftop water tanks and satellite dishes: bright orange flames and thick black smoke pour out of a third-floor window and balcony, embers drifting down. In the foreground, out of focus, the dark silhouettes of neighbors watching; red and blue emergency lights sweep across the stone facade. The camera slowly pushes in toward the burning window. Audio: roaring, crackling fire, distant sirens. Photorealistic handheld documentary footage shot at night on a 35mm lens; natural film grain, slightly desaturated, deep shadows, warm sodium streetlights mixed with red and blue emergency lights. 16:9. No on-screen text, no subtitles, no captions, no logos, no readable signs or writing anywhere.

## C2: on the radio, made on OpenRouter (2/12, about 21:47, round 7)

The user's word: «معاي 6$ على open router استخدمهم». C reworded the way B2 was (no place name, no "news-camera"), with the radio lowered at the end for the moment he lets go, and no voices in its sound, so nothing talks under the call. Sent to OpenRouter's video API (`POST /api/v1/videos`: 8 s, 1080p, 16:9, with sound) for two models: `google/veo-3.1-fast` ($0.96, used) and `google/gemini-omni-1.2-flash` ($0.83, not used: a Paris street of mansard roofs through the windshield). The account had $6.14 before and $4.34 after.

> Night. Inside the front cab of an ambulance driving fast through a city of pale beige limestone apartment buildings. A tight over-the-shoulder shot from behind a paramedic in a dark navy uniform in the passenger seat: he holds a black radio handset close to his mouth and presses its talk button; his face is turned away from the camera, in shadow. After a few seconds he releases the button and lowers the handset a little. Through the windshield, warm streetlights and pale stone buildings rush past, blurred; a red emergency light pulses across the dashboard and his shoulder. The camera shakes slightly with the road. Audio: muffled siren outside, engine, radio static; no dialogue, no voices. Photorealistic handheld documentary footage shot at night on a 35mm lens; natural film grain, slightly desaturated, deep shadows, warm sodium streetlights mixed with red and blue emergency lights. 16:9. No on-screen text, no subtitles, no captions, no logos, no readable signs or writing anywhere.

## D: the ICU at 2:40 (teaser 2, round 6)

Asked 2/12 about 21:20: «لو عملنا بعد الاسعاف كانو اشي بالicu يكون كمان فيديو؟». Teaser 2 plays over this clip. The ECG trace, the alarm's red flashes and the words stay ours, so the clip is the calm ward at night with the nurse far away at another bed («والممرضة… عند سرير 9»). It has its own style line, since there are no streetlights indoors.

> Night, around 2:40 AM. A dim intensive care unit in a public hospital in Amman, Jordan: a long ward of beds separated by pale curtains, each bed with a glowing patient monitor and a ventilator; the ceiling lights are turned low and the nurses' station is empty. In the foreground, a patient lies still under a white blanket, face turned away in shadow, the green glow of the bedside monitor on the sheets. Far down the ward, a single nurse in navy scrubs and a white hijab is bent over another patient's bed, her back to the camera. No one else is there. The camera slowly pushes down the ward toward the distant nurse, slightly handheld. Audio: a ventilator breathing, steady monitor beeps, the low hum of the ward. Photorealistic handheld documentary footage, like real news-camera footage shot at night on a 35mm lens; natural film grain, slightly desaturated, deep shadows, cold green-blue light from the monitors. 16:9. No on-screen text, no subtitles, no captions, no logos, no readable signs, numbers or writing anywhere; monitor screens out of focus.

## Status (2/12, 22:00)

- **A:** made 20:53, used: `footage/a/gemini-a.mp4` (10 s, 720p, 24 fps).
- **B and C:** failed in Gemini five times ("Something went wrong"), at first taken for the account's video limit for the day (it was not: see D and B2 below). Until round 7, teaser 1 used three framings of A.
- **B, sixth try (about 21:20):** a softened prompt (no firefighter, no breaking glass or shouting) failed the same way.
- **D:** made 21:24 on the first try, used in teaser 2: `footage/d/gemini-d.mp4` (10 s, 720p, 24 fps). So the B and C failures were most likely those prompts, not a daily limit.
- **B2:** made 21:37 on the first try: `footage/b/gemini-b.mp4` (10 s, 720p, 24 fps), a limestone block with the fire on a third-floor balcony, the neighbours' silhouettes in front, the camera pushing in to the flames. Cut in as teaser 1's second shot in round 7 (from 3.4 s).
- **C2:** made about 21:49 on OpenRouter with `google/veo-3.1-fast`: `footage/c/veo-c.mp4` (8 s, 1080p, 24 fps), the paramedic from behind, a walkie-talkie at his mouth, red and blue lights on the dash, a blurred street through the windshield; he lowers the radio at 4.3 s. Cut in as teaser 1's third shot (from 2.4 s), mirrored in the English cut.
