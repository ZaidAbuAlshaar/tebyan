# Tebyan film v2: narration script (2 Dec 2026, evening)

Hook first, about 56 s. Jordanian colloquial Arabic, then English. Every spoken number is the engine's:
- 2000 futures;
- 12% before the call, 31% after it, 9% with a ninth nurse;
- the call: fire, 6 injured (2 red, 3 yellow, 1 green), 30 min.

**Voice:** Google AI Studio, Gemini TTS (voice Arlo, free), one take per language, split at the pauses. The paramedic's call is a second voice (Daro), run through a radio filter in post. The end card says the voices are AI-generated.

**Music:** Mixkit "New Bass 01" (Lily J, Mixkit Stock Music Free License). The drop at 22.9 s lands on line 06.

## Arabic (ar)

| # | Line | Picture |
|---|---|---|
| call | مستشفى، هون إسعاف الدفاع المدني. معنا حريق، ستة مصابين: اثنين حالتهم حرجة، ثلاثة متوسطة، وواحد بسيط. واصلين خلال نص ساعة. حوّل. | cold open, radio |
| 01 | كل ليلة، العناية المركزة بتسأل نفس السؤال: | Tonight, wide |
| 02 | الممرضين اللي على الجدول… بيكفّوا؟ | KPIs |
| 03 | تبيان ما بيعطيك رقم واحد. بيجرّب ألفين ليلة محتملة. | the 2000 futures |
| 04 | الصبح: خطر النقص اثناعش بالمية. | 12% |
| 05 | بعدين بيجي نداء من الإسعاف… وبيطلع منه أعداد بس. لا أسماء، ولا صوت. | EMS: words to counts to HL7 |
| 06 | وبثواني… الخطر بيقفز لواحد وثلاثين بالمية. | DROP: 12% to 31% |
| 07 | وتبيان بيحكيلك ليش. | the why card |
| 08 | العناية بتطلب ممرض تاسع… وإدارة التمريض بتوافق. | ask, then approve |
| 09 | والخطر بينزل لتسعة بالمية. | floor plan, 9% |
| 10 | ما في سرير؟ بيقترح نقل لمستشفى عنده مكان… وولا إشي بيصير بلا موافقة. | network, T001 |
| 11 | وإذا انقطع الخط؟ بيوقف… وما بيخمّن. | feed cut |
| 12 | تبيان. أعداد بس. ألفين مستقبل. كل إشارة. | end card |

## English (en)

| # | Line |
|---|---|
| call | Hospital, this is Civil Defence ambulance. We have a fire, six injured: two critical, three moderate, one minor. Arriving in thirty minutes. Over. |
| 01 | Every night, the ICU asks the same question: |
| 02 | Is the roster enough? |
| 03 | Tebyan doesn't give you one number. It runs two thousand possible nights. |
| 04 | This morning: a twelve percent risk of running short. |
| 05 | Then an ambulance calls in… and only counts come through. No names. No voice. |
| 06 | In seconds… the risk jumps to thirty-one percent. |
| 07 | And Tebyan shows you why. |
| 08 | The ICU asks for a ninth nurse… nursing management approves. |
| 09 | And the risk drops to nine percent. |
| 10 | No free bed? It proposes a transfer to a hospital with room… and nothing moves without a yes. |
| 11 | And if the feed goes down? It stops. It never guesses. |
| 12 | Tebyan. Counts only. Two thousand futures. Every signal. |

## Style prompts (AI Studio "Style instructions")

- **ar VO:** Native Jordanian speaker from Amman, colloquial Jordanian Arabic (not formal fusha). Warm, confident, energetic product-launch narrator, human and emotional, never robotic. Punchy. Leave a clear pause of about half a second between lines. Suspense on the questions, a lift of energy on «وبثواني… الخطر بيقفز», relief on «والخطر بينزل لتسعة بالمية». Say every number clearly.
- **en VO:** Confident, warm, energetic product-launch narrator, natural and human, clear diction. Leave a clear pause of about half a second between lines. Suspense on the questions, energy on the jump, relief on the drop to nine percent.
- **calls:** A Civil Defence paramedic on a two-way radio from a moving ambulance: urgent, clipped, professional (Jordanian colloquial in Arabic).

### Take 2, "hype" (Wed 2/12 evening, in the film: `vo2.py` TAKE = 'take2-hype')
The user kept Arlo but asked for more energy. Same script and lines, joined with ` <long pause> ` in one take, with "!" after lines 03, 06, 09 and 12.

- **ar VO:** Native Jordanian man from Amman, colloquial Jordanian Arabic (not fusha). HYPE promo-trailer energy: excited, punchy, fast, a big smile in the voice, like announcing a championship final. Build suspense on the questions, then explode with energy on «وبثواني… الخطر بيقفز لواحد وثلاثين بالمية», triumphant on «لتسعة بالمية», and a proud, bold finish on the last line. Every number crisp and clear. Half-second pause between lines.
- **en VO:** the same direction in English.
- **Blind transcript (faster-whisper):** all numbers heard right, some as digits ("12%", "31%", "2,000"). The Arabic heard «وبطلع», «ويدارة», «بنزل», «ولا» for the script's «وبيطلع», «وإدارة», «بينزل», «وولا». The English heard "Tebian" for Tebyan. `vo2.py` anchors accept these spellings; the captions always show the script text.
