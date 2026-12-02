Tebyan · addendum 1: team decisions (Tue 1/12, evening)
Read this after `TEBYAN_BUILD_FROM_ZERO.md`. Where the two differ, this file wins. Apply it now, whatever milestone you are on. If a part is already built, change it, then run `npm test` again.
A. Pre-alert: one button, no form
This replaces "Pre-alert form" in §5 and that tile in 5b.

* Remove the steppers, cause chips and ETA chips. Nothing on the tile can be typed or picked.
* One button: «حاكِ مكالمة الإسعاف».
* Under it, in plain text: «حريق · 6 مصابين: 2 أحمر، 3 أصفر، 1 أخضر · الوصول خلال 30 دقيقة». Put each triage word next to its colour dot, as in 5b.
* Keep the note «أعداد فقط: لا أسماء ولا نص حر.»
* A click sends exactly `{"red":2,"yellow":3,"green":1,"cause":"FIRE","eta_min":30}` to `POST /prealert`.
* After 6 AA ACKs:
   * the button is disabled and reads «أُرسلت المكالمة» until `/reset`;
   * that makes one call per run.
* If the send fails (503, 400 or any AR), show the Arabic reason and keep the button enabled.
* While the feed is cut, the button is disabled and shows the 503 reason.
* The API and `npm run ems` still accept other counts. Only the console is fixed to this one call.
* New test: the body the console sends equals the preset exactly.

B. Feed cut and the clock
These add to §4, §5 and test 9.

* Manual cut only. The cut comes only from the header switch. Do not build automatic detection, and do not write anything that claims it exists.
* Reconcile while cut.
   * `POST /reconcile` also returns 503, with the same Arabic reason;
   * the ledger control is disabled.
* Fixed clock. The simulation clock is fixed at Thu 26/11/2026 09:30. No timer and no control moves it. `tests/lock.json` assumes the call happens at the clock time, so a moving clock would change the locked numbers.
* Additions to test 9:
   * reconcile gives 503 while the feed is cut;
   * the clock is unchanged after a cut and a reconnect.

C. Decided not to build

* No «اشرحلي».
   * no «اشرحلي» button and no LLM call of any kind;
   * rule 0.3 stands;
   * no API key in the project, its config or the environment it runs in.
* No slide 8 copy.
   * the console does not copy slide 8, and the look is 5b;
   * if the team picks another direction later, only `console/style.css` and `console/view.js` change.

D. Order and freeze

* Milestone 6 starts after the final (Fri 4/12 or later), never before.
* Milestone 5 runs on the laptop that goes on stage. If that is not this machine:
   * install Node 20 or later on it;
   * copy the folder over by USB;
   * do the two cold starts with Wi-Fi off there;
   * measure test 15 there.
* Freeze. Once milestone 5 is green and the fallback video is recorded, stop. No code changes until after the final.

Report
Send the three lines in §9, plus one line saying which of A–D are done.
