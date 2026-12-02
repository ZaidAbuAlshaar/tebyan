# Tebyan · runbook for the stage (HAAC 2026 final, Thu 3/12/2026, 11:40)

Tebyan runs on one laptop and needs no internet. The screens are in Arabic; these steps are written so anyone on the team can run them.

## 0. What you need
- **The stage laptop,** with Node.js 20 or later. Check with `node --version` in PowerShell.
- **The USB stick,** with two files:
  - `tebyan-usb.zip`: the app, the tests, the docs and the four films, in one `tebyan` folder (rebuild it on the dev PC with `python tools/usb_zip.py`);
  - `tebyan-fallback.mp4`: the fallback video (1 min 27 s, 1920×1080, real screen, no sound).
- **A link to share (not for the stage):** https://tebyan-haac.abdalrhmankurdi12.workers.dev is a hosted copy on Cloudflare. Every visitor gets their own simulation, and it gives the same locked numbers. It needs the internet, so **never use it on stage**; see `cloudflare/README.md`.
- **Rules on this laptop:**
  - Wi-Fi off during the demo; nothing needs the internet.
  - Never run `run_all.py`.
  - No API keys and no logins in the window that runs Tebyan: no `ANTHROPIC_API_KEY`, no `OPENAI_API_KEY`, no `ant auth login`. The preflight checks for keys (names only, never values).

## 1. Install on the stage laptop (once, before Thursday)
1. Copy both files from the USB stick to the Desktop.
2. Right-click `tebyan-usb.zip`, choose Extract All, and extract to the Desktop. This gives `Desktop\tebyan-usb\tebyan`; you can move that `tebyan` folder up to `Desktop\tebyan`.
3. Open PowerShell in that folder:
   ```powershell
   cd $HOME\Desktop\tebyan
   ```
4. Check Node:
   ```powershell
   node --version
   ```
   It must be v20 or later. If Node is missing, install the Node LTS before Thursday. This needs the internet once.
5. Run the full test suite. Every line must end in `ok`, with 0 failed (128 tests):
   ```powershell
   npm test
   ```
6. Run the preflight. Every line must say `OK`, and the last line must say «جاهز»:
   ```powershell
   npm run preflight
   ```
   If it says a key is in the environment, clear it for this window only, then run the preflight again. Your saved key stays for other projects. For example:
   ```powershell
   Remove-Item Env:OPENAI_API_KEY
   ```
   The preflight also prints test 15's speed (p95) on this laptop. Write it in the log at the end.

## 2. Cold start rehearsal (do it twice, with Wi-Fi off)
1. Turn Wi-Fi off, and unplug any network cable.
2. Restart the laptop.
3. Open PowerShell in `Desktop\tebyan`. If the preflight asked you to clear a key, clear it again; a new window starts with it.
4. Run `npm run preflight`. All lines must say OK.
5. Start Tebyan:
   ```powershell
   npm start
   ```
   It prints `http://127.0.0.1:8080`. Leave this window open the whole time.
6. Open Edge at `http://127.0.0.1:8080` and press F11 for full screen.
7. Run the demo path (section 4) once, from start to end, then click «إعادة ضبط العرض».
8. Fill one line of the log (section 7).

Then repeat steps 2 to 8 a second time.

## 3. Before each judge (30 seconds)
1. Click «إعادة ضبط العرض» at the bottom of the sidebar.
2. Press `0` for the start page and check:
   - it reads «8 ممرضين مطلوبين · على الجدول 8 · العدد يكفي»;
   - the status bar says «خط حكيم يعمل».
3. **Keys:**
   - `1`–`5` open the accounts and `0` is the start page;
   - the arrow keys move along the shift timeline;
   - **D** shows or hides the presenter's checklist «مسار العرض» in the sidebar.
   - The checklist is hidden by default and after every reset. Keep it hidden while judges are looking.

## 4. The demo path (about 2 minutes)
If you need a reminder, press D: the checklist ticks each step off by itself and rings the next one. Press D again to hide it.

| # | Do | The judges see | Say |
|---|---|---|---|
| 0 | Start page (`0`) | «كم ممرضًا تحتاج العناية المركزة الليلة؟» and tonight's 8 of 8 | "A weather forecast for ICU beds and nurses, 9 shifts ahead." |
| 1 | `1` الإسعاف → «حاكِ مكالمة الإسعاف» | The six HL7 messages fill in, one per casualty, each «قُبلت (AA)» | "Civil Defence pre-alert: a fire, 6 casualties, counts only. No names, no free text." |
| 2 | «شاهد أثرها في العناية المركزة» (or `2`) | Tonight goes from 8 to **9** against a roster of 8, with «ينقص ممرض واحد» and «ارتفعت الحاجة من 8 إلى 9 بعد تنبيه الإسعاف…». On the timeline the dots move up, and a ring stays where each one was. | "2,000 possible futures, recomputed in milliseconds." Hover two or three shifts: the bar under the chart reads each one. |
| 3 | «اطلب ممرضًا إضافيًا لهذه المناوبة» | A pill: «طُلب R001 · بانتظار موافقة إدارة التمريض» | "One action, one click." |
| 4 | `3` إدارة التمريض → «وافق» | Tonight's roster becomes 9 and the shift turns «العدد يكفي» | "Nursing management approves; the plan updates everywhere." |
| 5 | `5` التكامل → «حاكِ قائمة العمليات» | Four heart and brain operations for tomorrow arrive as SIU^S12. In `2` العناية: «+2.7 سرير متوقع عند الجمعة 27/11 · 15:00», and Friday afternoon rises on the timeline. | "Cancellations start at 9.3% (Jordan University Hospital, 2012–16), and the ledger learns." |
| 6 | `4` إدارة الأسرّة → «وافق على النقل» | Six hospitals (A is ours) with free ICU beds with a nurse: now, +24, +48 and +72 h. The suggestion moves one patient to مستشفى ج, 18 minutes away. The decision is logged under «قرارات النقل». | "No transfer without a yes. Telling the ambulance where to go before it leaves the scene needs Civil Defence: a goal, not built." |
| 7 | The switch at the top: «خط حكيم يعمل» → off | An amber strip on every account and no numbers anywhere. A new call would be refused. | "If the feed stops, Tebyan stops and says so. It never guesses." |
| 8 | The switch again | The numbers come back. | |
| 9 | Optional: `2` → «سجّل ما حدث فعلًا», 4 of 6 arrived → «سجّل الوصول» | Ambulance reliability goes from 80% to 75% (Beta(12,4)) | "Every recorded outcome teaches the next forecast." |
| + | Optional, any time: `5` → «حاكِ تحديث الإشغال» | Hakeem's ADT messages: 2 admitted, 1 discharged, no identities. The census goes from 14 to 15, and the forecast follows. | "The census comes from counts-only ADT, not from a name list." |

Then click «إعادة ضبط العرض» before the next judge.

## 5. If something goes wrong
- **The page says it lost the server, or is blank:** the PowerShell window was closed or stopped. Run `npm start` again, then press F5 in Edge.
- **The server says «المنفذ 8080 مستخدم» (port in use):** Tebyan is already running in another window. Use that one, or close it and start again.
- **Any number differs from the path above:** click «إعادة ضبط العرض» and start again from step 0.
- **The feed won't come back:** click the switch once more. «إعادة ضبط العرض» also reconnects it.
- **Anything else, or less than a minute left:** play `tebyan-fallback.mp4` full screen and talk over it.

## 6. What the numbers are
- **The clock:** the simulation clock is fixed at Thu 26/11 09:30. Tonight is Thu 26/11 23:00–07:00.
- **Before the call:** the P80 beds for the 9 shifts are `15 16 16 17 17 17 17 18 18`, and tonight needs 8 nurses against a roster of 8.
- **After the scripted call:** `17 17 18 18 18 18 18 18 18`, and tonight needs 9 against 8. Every run after `/reset` gives exactly these numbers; `tests/lock.json` and `tests/stage.test.js` check it.
- **After the operating list as well:**
  - P80 `17 17 18 21 21 21 21 20 20`;
  - the list's expected added beds: +2.7 at Fri 15:00;
  - tonight is unchanged, because no operation ends before Fri 11:30.
- **Network after the call:**
  - this ICU (A) has 4 free staffed beds now and 0 at +24 h, so the suggestion is to move one patient to C (7 free now, 5 at +24 h);
  - B and D are short;
  - C, E and F have room.
- **The data is simulated:** «وضع المحاكاة · مرضى وهميون» is on every screen.

## 7. Rehearsal log
| # | Date and time | Laptop | Wi-Fi | Preflight | Cold start (ms) | Test 15 p95 (ms) | Demo path | Notes |
|---|---|---|---|---|---|---|---|---|
| 0 | 1/12 22:20 | dev PC (not the stage laptop) | on | OK after clearing one key in the window | 142 | 31.7 | full path, recorded as the fallback video | rehearsal of the scripts, not a stage run |
| 1 | | stage | off | | | | | |
| 2 | | stage | off | | | | | |

## 8. The film (night build §9)
- **Files** (in `dist/video/`, also on the USB):
  - `tebyan-film-ar.mp4`: Arabic narration, Arabic subtitles, about 2:08.
  - `tebyan-film-ar-novo.mp4`: no narration (for a live voice-over), short Arabic captions.
  - `tebyan-film-en.mp4` and `tebyan-film-en-novo.mp4`: the same in English, about 1:48.
- **On the link:** https://tebyan-haac.abdalrhmankurdi12.workers.dev/video plays the Arabic film (a web copy, 24 MB or less). It answers byte ranges, so Safari plays it and a seek starts at once.
- **Loudness:** −14 LUFS, true peak −1 dBTP. Play it at a normal system volume. The radio call is the loudest moment by design.
- **Rebuild after a change to the product or the look:**
  1. Takes: `node tools/film/takes.js ar` (and `en`). It needs no running server; it starts its own fresh ones, so every shot shows the same call, request and transfer (S001, R001, T001; decision 90). It also measures where the camera goes in each language (`film/src/marks-ar.json`; decision 89).
  2. Copy `film/takes/*` to `film/public/takes/`.
  3. In `film/`, run `node scripts/timeline.mjs`, then `python scripts/music.py src/timeline-ar.json public/audio/music-ar.wav` (and `en`).
  4. Run `node scripts/render.mjs`, then `node scripts/check.mjs`, then `node scripts/web.mjs`.

  All of it is offline. Every number in the film comes from the engine (`tests/narration.test.js` checks the narration).
