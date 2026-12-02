# Pitch intro sound effects (Wed 2/12 evening)

Downloaded from Pixabay Sound Effects (cdn.pixabay.com), one recording per folder (`sound.mp3`), unmodified.

**Licence:** the Pixabay Content License. It allows free use, commercial use included, and modification. No attribution is required.

**Why:** round 3, the user rejected the intro's synthesized effects («مش هو يعمل المؤثرات، يجيب من برا»). Round 4, the sound still did not fit the film («كل اشي يكون لابق مع كله»): the radio had to sound like a real ambulance radio, the heartbeat had to be strong. These replace all the intro's effects; the films keep their own set in `film/public/audio/sfx/`.

**How they are used:** `film/scripts/intro.py` cuts, layers, fades and levels them into `film/public/audio/intro-fx/` and, for the radio call, into `film/public/audio/intro-radio-<lang>.wav` (the clean narration take through a radio chain: the siren and cab behind the voice, a speech codec, static, squelch).

## Used in the intro

| Folder | Title | Author | Page | Becomes |
|---|---|---|---|---|
| film-special-effects-ambulance-siren-363656 | Ambulance Siren | u_xg7ssi08yr | https://pixabay.com/sound-effects/film-special-effects-ambulance-siren-363656/ | `intro-radio-*.wav`: the siren behind the paramedic (band-limited, under his voice) |
| film-special-effects-misc-police-siren-int-onboard-002-34156 | MISC_Police_Siren_Int_Onboard_002 | freesound_community | https://pixabay.com/sound-effects/film-special-effects-misc-police-siren-int-onboard-002-34156/ | `intro-radio-*.wav`: the engine and road inside the cab (below 450 Hz only) |
| film-special-effects-radio-static-6382 | Radio Static | freesound_community | https://pixabay.com/sound-effects/film-special-effects-radio-static-6382/ | `intro-radio-*.wav`: the channel's static while the key is down |
| film-special-effects-squelch-106250 | Squelch | freesound_community | https://pixabay.com/sound-effects/film-special-effects-squelch-106250/ | `intro-radio-*.wav`: the squelch burst as the paramedic keys up |
| film-special-effects-088524-walkie-talkie-83500 | 088524_Walkie Talkie | freesound_community | https://pixabay.com/sound-effects/film-special-effects-088524-walkie-talkie-83500/ | `intro-radio-*.wav`: the beep and squelch tail as he lets go («حوّل» / "Over") |
| film-special-effects-intense-cinematic-heartbeat-sound-effect-584627 | Intense Cinematic Heartbeat Sound Effect | LensPulse | https://pixabay.com/sound-effects/film-special-effects-intense-cinematic-heartbeat-sound-effect-584627/ | `heart.wav`: its strongest lub-dub, the heartbeat through the intro |
| film-special-effects-heartbeat-single-383748 | Heartbeat - Single | Universfield | https://pixabay.com/sound-effects/film-special-effects-heartbeat-single-383748/ | `heart.wav`: the deep thump layered under each lub and dub |
| technology-heart-monitor-beep-153306 | Heart Monitor Beep | Universfield | https://pixabay.com/sound-effects/technology-heart-monitor-beep-153306/ | `ecg-beep.wav`: the monitor's beep on each heartbeat |
| film-special-effects-cardiac-arrest-189742 | Cardiac Arrest | Liecio | https://pixabay.com/sound-effects/film-special-effects-cardiac-arrest-189742/ | `alarm.wav`: ten of its beeps (from about 10.2 s), put back on the music's eighth notes |
| film-special-effects-intensive-care-140956 | Intensive Care | SoundReality | https://pixabay.com/sound-effects/film-special-effects-intensive-care-140956/ | `room-monitor.wav`: the ventilator under the ICU scene |
| film-special-effects-hallway-79679 | hallway | freesound_community | https://pixabay.com/sound-effects/film-special-effects-hallway-79679/ | `room-monitor.wav`: the room air under the ventilator |
| household-the-ambience-room-tone-139064 | The Ambience Room Tone | SoundsForYou | https://pixabay.com/sound-effects/household-the-ambience-room-tone-139064/ | `room-night.wav`: the bedroom under the chat |
| film-special-effects-slow-cinematic-clock-ticking-357979 | Slow Cinematic Clock Ticking | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-slow-cinematic-clock-ticking-357979/ | `clock.wav`: its tick and tock, placed on the music's beat |
| film-special-effects-phone-vibration-372472 | Phone Vibration | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-phone-vibration-372472/ | `buzz-a.wav`, `buzz-b.wav`: its two buzzes, for the two messages |
| film-special-effects-ui-pop-sound-316482 | UI Pop sound | 47313572 | https://pixabay.com/sound-effects/film-special-effects-ui-pop-sound-316482/ | `pop.wav`, and `tick.wav` (the same pop, pitched up) |
| film-special-effects-cinematic-impact-transition-sfx-537386 | Cinematic Impact Transition SFX | Liecio | https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-transition-sfx-537386/ | `swell.wav`: its swell and impact, the impact on the cut into the music |
| film-special-effects-cinematic-impact-boom-05-352465 | Cinematic Impact Boom 05 | Universfield | https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-boom-05-352465/ | `boom.wav`, `boom-stop.wav`: «حريق», the drop, the stop |
| film-special-effects-cinematic-impact-hit-352702 | Cinematic Impact Hit | Universfield | https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-hit-352702/ | `hit.wav`, `hit-stop.wav`: «مصابين», «سرير 4», «بيكفّوا؟», the drop, the stop |
| film-special-effects-sub-drop-short-232033 | Sub drop short | BRVHRTZ | https://pixabay.com/sound-effects/film-special-effects-sub-drop-short-232033/ | `sub.wav`: the low end under the drop |

## Downloaded and measured, not used

Candidates from the same searches (round 3: "heart monitor", "monitor alarm", "hospital", "phone vibration", "clock ticking", "room tone", "cinematic impact", "riser", "whoosh", "pop"; round 4: "walkie talkie", "radio static", "squelch", "police radio", "ambulance siren", "siren interior", "heartbeat", "sub drop", "reverse boom", "impact transition"). Round 3's riser and whoosh are among them: round 4 dropped both. They are kept only for reference.

| Folder | Title | Author | Page |
|---|---|---|---|
| film-special-effects-heart-monitor-beep-151929 | Heart Monitor Beep | Universfield | https://pixabay.com/sound-effects/film-special-effects-heart-monitor-beep-151929/ |
| film-special-effects-heart-monitor-hospital-ambience-430219 | Heart Monitor Hospital Ambience | FadingEmbersAudio | https://pixabay.com/sound-effects/film-special-effects-heart-monitor-hospital-ambience-430219/ |
| film-special-effects-unhealthy-heartbeat-monitor-intensifies-430216 | Unhealthy Heartbeat Monitor Intensifies | FadingEmbersAudio | https://pixabay.com/sound-effects/film-special-effects-unhealthy-heartbeat-monitor-intensifies-430216/ |
| film-special-effects-hospital-death-437890 | hospital Death | MagiaZ | https://pixabay.com/sound-effects/film-special-effects-hospital-death-437890/ |
| film-special-effects-heart-monitors-beeping-in-the-hospital-430212 | Heart Monitors Beeping in the Hospital | FadingEmbersAudio | https://pixabay.com/sound-effects/film-special-effects-heart-monitors-beeping-in-the-hospital-430212/ |
| film-special-effects-cell-phone-vibration-352298 | Cell Phone Vibration | Universfield | https://pixabay.com/sound-effects/film-special-effects-cell-phone-vibration-352298/ |
| film-special-effects-new-notification-09-352705 | New Notification 09 | Universfield | https://pixabay.com/sound-effects/film-special-effects-new-notification-09-352705/ |
| film-special-effects-message-notification-199577 | Message Notification | Universfield | https://pixabay.com/sound-effects/film-special-effects-message-notification-199577/ |
| film-special-effects-clock-ticking-sound-effect-240503 | Clock Ticking Sound Effect | 11325622 | https://pixabay.com/sound-effects/film-special-effects-clock-ticking-sound-effect-240503/ |
| film-special-effects-cinematic-boom-171285 | Cinematic Boom | LordSonny | https://pixabay.com/sound-effects/film-special-effects-cinematic-boom-171285/ |
| film-special-effects-cinematic-riser-03-414575 | Cinematic Riser 03 | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-cinematic-riser-03-414575/ |
| film-special-effects-whoosh-cinematic-376875 | Whoosh Cinematic | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-whoosh-cinematic-376875/ |
| film-special-effects-simple-whoosh-382724 | Simple Whoosh | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-simple-whoosh-382724/ |
| clean-minimal-pop-467466 | Clean Minimal Pop | DRAGON-STUDIO | https://pixabay.com/sound-effects/clean-minimal-pop-467466/ |
| film-special-effects-aggressive-huge-hit-logo-139134 | Aggressive Huge Hit Logo | Alex_Kizenkov | https://pixabay.com/sound-effects/film-special-effects-aggressive-huge-hit-logo-139134/ |
| musical-beeping-234071 | Beeping | Yo-Tu | https://pixabay.com/sound-effects/musical-beeping-234071/ |
| musical-ekg-6149 | ekg | freesound_community | https://pixabay.com/sound-effects/musical-ekg-6149/ |
| film-special-effects-heart-monitor-beep-96554 | heart monitor beep | freesound_community | https://pixabay.com/sound-effects/film-special-effects-heart-monitor-beep-96554/ |
| film-special-effects-heart-monitor-floor-noise-73878 | Heart monitor floor Noise | freesound_community | https://pixabay.com/sound-effects/film-special-effects-heart-monitor-floor-noise-73878/ |
| film-special-effects-fm-radio-static-82334 | FM Radio Static | freesound_community | https://pixabay.com/sound-effects/film-special-effects-fm-radio-static-82334/ |
| film-special-effects-squelch-79991 | squelch | freesound_community | https://pixabay.com/sound-effects/film-special-effects-squelch-79991/ |
| film-special-effects-military-radio-communication-222904 | Military Radio Communication | u_wxn5lzrjy3 | https://pixabay.com/sound-effects/film-special-effects-military-radio-communication-222904/ |
| film-special-effects-police-radio-chatter-30048 | Police radio chatter | freesound_community | https://pixabay.com/sound-effects/film-special-effects-police-radio-chatter-30048/ |
| film-special-effects-radio-test-73691 | Radio Test | freesound_community | https://pixabay.com/sound-effects/film-special-effects-radio-test-73691/ |
| film-special-effects-walkie-talkie-police-indonesian-1-376023 | walkie talkie police indonesian - 1 | iqbalfirdaushasan | https://pixabay.com/sound-effects/film-special-effects-walkie-talkie-police-indonesian-1-376023/ |
| technology-radio-beep-2-487087 | Radio Beep 2 | backroomsaudiouoloads | https://pixabay.com/sound-effects/technology-radio-beep-2-487087/ |
| film-special-effects-radio-106544 | Radio | freesound_community | https://pixabay.com/sound-effects/film-special-effects-radio-106544/ |
| city-ambulance-6399 | Ambulance | freesound_community | https://pixabay.com/sound-effects/city-ambulance-6399/ |
| city-ambulance-siren-wail-369632 | Ambulance Siren Wail | u_xg7ssi08yr | https://pixabay.com/sound-effects/city-ambulance-siren-wail-369632/ |
| city-wail-and-yelp-74703 | Wail and Yelp | freesound_community | https://pixabay.com/sound-effects/city-wail-and-yelp-74703/ |
| city-whelen-wail-76759 | Whelen Wail | freesound_community | https://pixabay.com/sound-effects/city-whelen-wail-76759/ |
| film-special-effects-heartbeat-cinematic-trailer-sfx-181154 | Heartbeat - Cinematic Trailer SFX | kontraa | https://pixabay.com/sound-effects/film-special-effects-heartbeat-cinematic-trailer-sfx-181154/ |
| film-special-effects-heartbeat-02-225103 | Heartbeat 02 | BRVHRTZ | https://pixabay.com/sound-effects/film-special-effects-heartbeat-02-225103/ |
| film-special-effects-thudding-heartbeat-372487 | Thudding Heartbeat | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-thudding-heartbeat-372487/ |
| film-special-effects-heartbeat-sound-372448 | Heartbeat Sound | DRAGON-STUDIO | https://pixabay.com/sound-effects/film-special-effects-heartbeat-sound-372448/ |
| film-special-effects-heartbeat-tense-377250 | Heartbeat (tense) | PWLPL | https://pixabay.com/sound-effects/film-special-effects-heartbeat-tense-377250/ |
| film-special-effects-deep-reversed-boom-with-reverb-14652 | Deep reversed boom (with reverb) | freesound_community | https://pixabay.com/sound-effects/film-special-effects-deep-reversed-boom-with-reverb-14652/ |
| film-special-effects-reverse-boom-198654 | Reverse Boom | primalhousemusic | https://pixabay.com/sound-effects/film-special-effects-reverse-boom-198654/ |
| film-special-effects-boom-4b-reverse-in-466743 | Boom 4b (reverse in) | Foxwagen | https://pixabay.com/sound-effects/film-special-effects-boom-4b-reverse-in-466743/ |
| musical-deep-sub-drop-450456 | Deep Sub Drop | DRAGON-STUDIO | https://pixabay.com/sound-effects/musical-deep-sub-drop-450456/ |
| film-special-effects-boom-geomorphism-cinematic-trailer-sound-effects-123876 | BOOM Geomorphism (Cinematic Trailer Sound Effects) | SUBMORITY | https://pixabay.com/sound-effects/film-special-effects-boom-geomorphism-cinematic-trailer-sound-effects-123876/ |
| film-special-effects-reverse-slam-198652 | Reverse Slam | primalhousemusic | https://pixabay.com/sound-effects/film-special-effects-reverse-slam-198652/ |
| film-special-effects-heartbeat-01-brvhrtz-225058 | Heartbeat 01 - BRVHRTZ | BRVHRTZ | https://pixabay.com/sound-effects/film-special-effects-heartbeat-01-brvhrtz-225058/ |
