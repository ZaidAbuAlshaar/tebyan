# Milestone 6 · server side: decisions

M6 adds three counts-only signals (OR list, census updates, hospital network) on top of milestones 1–5. This file lists every choice made where the M6 instructions left a gap, and the numbers the build produces. Like `docs/DECISIONS.md`, it explains choices; it does not change the rules.

**Timing.** Addendum 1, D, says milestone 6 starts after the final, and `docs/DECISIONS.md` item 35 notes the freeze. This build was done on 1/12 because it was explicitly requested. Whether it ships before the final is the owner's call. The lock is untouched either way (item 1).

## 1. What never moves

1. **`tests/lock.json` is byte-identical** (sha256 `acc2e142…a7f`), and `tests/update-lock.js` was never run.
   - With no OR list, `engine.forecast` creates no third random stream and adds no field to a shift. Its output is exactly milestone 5's, and tests check this both ways.
   - The server always passes `{ census: census.now }`. At 14 that is the default census, so the result is identical; a test proves it.
   - After `/reset` the census is back to 14, and the OR lists, OR ledger, transfers and suggestion are cleared. The e2e, census and network tests check that the scripted call still gives the locked numbers.
2. **`config/params.json` and `engine.PARAMS` are unchanged** (18 keys). M6 parameters live in `config/m6.json`, which `validateConfig(cfg, 'm6.json')` checks with the same five-field rules. A key that also exists in params.json is refused.
3. **Counts only.**
   - No new message kind carries a PID or a free-text field.
   - Every field is a fixed code, a number, an id of the form `L001` or `C001`, or a timestamp.
   - Anything else is refused before it is stored (item 12).

## 2. Configuration

4. **`config/m6.json`.**

   | Key | Value | Kind | Source |
   |---|---|---|---|
   | `orCancelA` / `orCancelB` | 0.93 / 9.07 | team | Jordan University Hospital 2012–16, 9.3% cancelled (PMID 28835881); strength 10 is the team's assumption, like the ambulance prior |
   | `qCardiac` | 0.9 | assumption | ICU probability after a heart operation |
   | `qNeuro` | 0.6 | assumption | ICU probability after a brain operation |
   | `networkFutures` | 600 | choice | per other hospital; this ICU stays on 2,000 |

   - The brief gives no values for the two ICU odds. I chose 0.9 and 0.6 before running anything, as round, plausible guesses: most scheduled open-heart patients go to the ICU, and many but not all scheduled brain operations do.
   - Neither value was tuned to any output. Both are labelled `assumption`, and the team should replace them with hospital data.
5. **`config/network.json`** holds hospitals A–F exactly as briefed.
   - Seeds are 20261126 + index (B = 20261127 … F = 20261131); A uses the main seed.
   - The file is validated when the server starts:
     - one `self` hospital, with travel 0;
     - each id a unique capital letter;
     - Arabic names and sources, and a valid kind;
     - travel a whole number of 1–240 minutes;
     - every number inside the params.json range for the same key, and whole where params.json is whole;
     - no unknown fields.
   - A broken file stops the server instead of showing wrong numbers.
   - A's `kind` is `given`, because its numbers are this ICU's own configuration. B–F are `assumption`, with the source «مستشفى وهمي للعرض. كل أرقامه افتراض.»
6. **The band thresholds are code constants** in `src/server/network.js`: room ≥ 2, tight 0..1, short < 0. Each `rule_ar` says the same numbers in words, so a change would have to edit both.

## 3. Engine (`forecast(params, signals, ledger, now, extras, more)`)

7. **The third stream** is `mulberry32(((seed ^ 0x85EBCA6B) + imul(f + 1, 69069)) >>> 0)`, as specified. It exists only when `more.orLists` is non-empty.
   - Per future, the cancellation probability is drawn once from Beta(orLedger), even when every list is reconciled, so reconciling one list never shifts another's random numbers.
   - Per operation, three draws in order: happens = r ≥ pCancel, icu = r < q, stay = −ln(1−r)·meanLos.
   - An operation that happens and goes to the ICU is present from its end time until end + stay. The convention is the same as for signals: at ≥ start and at < start + stay.
8. **Draws are made per slot n = 1..total, not per received operation.** A list whose operation 2 arrives late therefore keeps the draws of operations 1, 3 and 4, and a missing slot still uses its three draws.
9. **`orAdded`** (the mean OR patients at each shift start, rounded to 1 decimal) appears on shifts only when there is an OR list. The state always shows `or_added`, as 0 when there is none.
10. **The OR ledger** is updated as Beta(a + k, b + n − k). a and b are rounded to 6 decimals, because 0.93 + 1 would otherwise display as 1.9300000000000002. `mean` is rounded to 4 decimals and `mean_pct` to 1 (9.3).
11. **Tested properties.**
    - With no list, the output is identical to milestone 5.
    - A list only ever adds, at every shift and quantile, with or without the call; so does a second list.
    - A fully cancelled list, or ICU odds of 0, adds nothing.
    - More cancellations never raise the forecast.
    - The mean number of OR patients matches Σ q·(1−9.3%)·e^(−Δt/stay) within 0.15 at every shift.

## 4. HL7

12. **Messages are routed by MSH-9.**

    | Kind | MSH-9 | Segments |
    |---|---|---|
    | prealert | `ADT^A14` or `ADT^A14^ADT_A05` | as before |
    | orlist | exactly `SIU^S12^SIU_S12` | exactly MSH, ZOR |
    | census | exactly `ADT^A01^ADT_A01` or `ADT^A03^ADT_A03` | exactly MSH, EVN, PV1, ZCN |

    - The new kinds must carry the full message structure, as written in the M6 instructions. This also keeps the existing hl7 test, where a bare `ADT^A01` is refused as `TYPE`, passing unchanged.
    - Order of checks:
      1. identity segments (any kind);
      2. any segment outside the six known ones;
      3. duplicated segments;
      4. MSH-2;
      5. type;
      6. the per-kind segment set;
      7. sender per kind;
      8. receiver;
      9. control id;
      10. the kind's own Z-segment checks;
      11. the free-text field guard.
    - The A14 path keeps its milestone-2 order and every reason string.
13. **The sender is checked per kind.**
    - `EMS-SIM / CIVIL-DEFENCE-SIM` may send only A14.
    - `HAKEEM-SIM / EHS-SIM` may send only SIU^S12, A01 and A03.
    - A registered sender with the wrong kind gets a reason of its own, «جهة الإرسال مسجّلة، لكنها لا ترسل هذا النوع من الرسائل». The code is still `SENDER`.
14. **New refusal codes.**
    - `NO_ZOR`, `LIST`, `OP_TYPE` («نوع العملية غير معروف. تبيان لا يخمّنه.»), `START` («موعد العملية خارج الساعات الـ 72 القادمة.», or «غير صالح» for a date that does not exist) and `DURATION` (30–720).
    - `NO_ZCN`, `BATCH`, `EVENT` (unknown, or not matching A01↔ADMIT / A03↔DISCHARGE) and `INDEX` (1..20 operations, 1..40 movements).
    - `CONTROL_ID`, when it is not exactly `<id>-<n>`, and `FIELD`, for an extra field.
    - For census messages, EVN-1 must equal the trigger (A01 or A03), EVN and PV1 are required, and `PV1|1|I|ICU` is the fixed form.
15. **The OR time window follows the simulation clock.**
    - The start must be strictly after 26/11 09:30 and at most 72 h later; 29/11 09:30 is inside.
    - The receiver gets the clock from the state (`clock: () => state.simClock()`). On its own, it defaults to the fixed demo clock in `src/sim/clock.js`, which the server, the receiver and the Hakeem simulator now share.
16. **The TYPE reason now names all accepted types.** The old «ليس تنبيهًا مسبقًا (ADT^A14)» would be false now that three kinds exist, and no test asserted it.
17. **ACKs carry the trigger:** `ACK^S12^ACK`, `ACK^A01^ACK` and `ACK^A03^ACK`. A14 and unknown types keep `ACK^A14^ACK`.
18. **Deduplication.**
    - MSH-10 is deduplicated across all kinds, plus a per-kind slot: `P|S001#n`, `L|L001#n` and `C|C001#n`.
    - The highest S, L and C numbers are rebuilt from `data/inbox.hl7` at start, so numbering continues after a restart and after `/reset`.
    - L and C numbering counts only 3–5 digit ids. The command-line simulator uses random 6-digit ids (`L483920`), so a test run from the terminal never collides with or moves the console's L001/C001 numbering.
19. **Refusals by the state.** These messages are valid on their own, but are refused with AR, and their seen-marks are removed so a corrected resend can count:
    - a list or batch message whose total contradicts the earlier messages of the same list or batch;
    - a discharge that would take the census below 0, with the exact API sentence;
    - an admission above the census range maximum (200).
20. **`hl7_recent` rows** gain `kind`, `batch_id` (list or census id), `op_type` and `census_event`. `triage` and `signal_id` are null outside pre-alerts. The `hl7` log line also gains `kind`.

## 5. State and API

21. **Census.**
    - Each counted A01/A03 changes `census.admitted` or `census.discharged` at once.
    - The forecast and the network recompute when the batch is complete, or 400 ms after its last message, with reason `census_partial`, like pre-alerts.
    - `now = 14 + admitted − discharged − transferred_out`.
    - `census_updates` lists the batches, oldest first.
    - Calls, lists and batches are not restored after a restart, so the census restarts at 14. The ledgers and the log survive.
22. **`POST /census`** checks its body in this order:
    1. unknown or missing fields;
    2. whole numbers from 0 to 20;
    3. at least one movement;
    4. `discharge ≤ now + admit`, else «لا يمكن إخراج مرضى أكثر من الموجودين في العناية.»;
    5. the peak (`now + admit`) is at most 200.

    The simulator then sends the admissions first and the discharges after, so a valid batch never dips below 0 on its way in. The `census` log line records the counts the state actually applied.
23. **`POST /orlist` takes an empty body only.**
    - It sends the scripted list, built from the clock: the day after the clock date, at 08:00/08:30/10:00/11:00, lasting 240/180/240/180 minutes.
    - `or_script` in `/state` is built from the same function, so the console shows exactly what will be sent.
    - Other lists can only come from `npm run orlist -- --op TYPE,YYYYMMDDHHMM,MIN`.
24. **`or_effect`.**
    - It reports the first 15:00 shift on the day after the clock date (27/11 15:00).
    - `added_mean` is that shift's `or_added`, which counts all OR lists.
    - `list_id` is the latest list.
25. **The network** is recomputed inside every recompute. B–F run the engine with 600 futures each, with no signals and no OR list: only this ICU receives the call.
    - **"now"** uses the roster of the shift that contains the clock (07:00–15:00, so the day roster). Its `p80` is the census now: it is known, so every quantile equals it, and the console can show «مطلوب» on every cell the same way.
    - **The horizons h24, h48 and h72** are the first three 07:00 starts: 27/11, 28/11 and 29/11. Their labels say «بعد 24/48/72 ساعة», and `shift_label_ar` gives the exact shift. The first of them is 21.5 h after the clock.
    - **A's cells** are read straight from the main forecast shifts, so A's numbers, including approved extra nurses, always match the ICU screen.
26. **The suggestion.**
    - **The rule** is the one in the M6 instructions.
    - **`horizon`** is whichever of now and h24 is worse; a tie goes to now.
    - **The reason** is built from the numbers:
      - free = 0 gives «لا سرير فارغًا مع ممرض … (0)»;
      - a negative free gives «ينقص هذه العناية {n سرير} مع ممرض … (−n)».
    - **Its id** (T001, T002, …) stays the same while recomputes keep the same target, including across a feed cut. The numbering continues across `/reset`, like staffing requests.
    - **Decisions.**
      - Any id that is not the current suggestion gives 404, including one already decided, as specified.
      - Approving when no patient is left gives 409.
      - `transfers` lists decided suggestions only, newest first. The pending one is `network.suggestion`.
27. **A decline suppresses the suggestion** until the inputs change. The key is built from:
    - the calls (counts, arrived);
    - the census movements;
    - the OR lists (ops received, cancelled);
    - the approved transfers;
    - the approved staffing extras.

    Extras are included because they change this ICU's staffed beds, which are part of the same numbers. A feed cut and reconnect is not an input change, so the suggestion stays hidden.
28. **`state.params`** lists the params.json entries followed by the m6.json entries: 18 + 5 rows, in the same shape. `choices.or_types` lists CARDIAC «عملية قلب» and NEURO «عملية دماغ». The `forecast` log line also records `census_now`.
29. **The feed cut.**
    - `network` is null while the feed is cut, like `forecast`.
    - `census`, `census_updates`, `or_lists`, `or_ledger`, `or_script` and `transfers` stay, because they are counts and records, not forecast numbers.
    - All four new entry points return 503 with the milestone-3 reason. The state also checks the cut for OR reconciles and transfer decisions, in case it is called directly.

## 6. Numbers from a real run (clock Thu 26/11 09:30)

Free staffed beds, each with its band:

| | now | 27/11 07:00 | 28/11 07:00 | 29/11 07:00 |
|---|---|---|---|---|
| A after `/reset` | +4 room | +2 room | +1 tight | 0 tight |
| A after the call | +4 room | 0 tight | 0 tight | 0 tight |
| A after call + OR list | +4 room | 0 tight | −3 short | −2 short |
| B | 0 tight | −2 short | −3 short | −3 short |
| C | +7 room | +5 room | +5 room | +5 room |
| D | 0 tight | −1 short | −2 short | −2 short |
| E | +5 room | +4 room | +3 room | +3 room |
| F | +3 room | +2 room | +2 room | +2 room |

- **B–F** do not change with the call. They change only when a transfer reaches them; after approving T001, C shows +6/+4/+4/+4.
- **The suggestion after the call** is T001: move 1 patient from A to C («مستشفى ج», 18 min, horizon h24), with the reason «لا سرير فارغًا مع ممرض في هذه العناية بعد 24 ساعة (0)، ولدى مستشفى ج مكان الآن (7) وبعد 24 ساعة (5)، ويبعد 18 دقيقة.»
- **The OR list.**
  - `or_effect.added_mean` is 2.7 beds at Fri 27/11 15:00.
  - Tonight is unchanged at 9 nurses vs 8 on the roster, because no operation ends before Fri 11:30.
  - P80 per shift goes from `17 17 18 18 18 18 18 18 18` to `17 17 18 21 21 21 21 20 20`. Fri 15:00 then needs 10 nurses vs 8 on the roster, with P80 21, one above capacity.
- **Census after the call.**
  - +1 −2 (census 13): tonight needs 8 vs 8, and there is no suggestion.
  - +2 −1 (census 15): tonight needs 9 vs 8, and a suggestion to C appears.

## 7. Consequences for the demo and the fixtures

30. **The scripted census update removes the suggestion.**
    - After +1 −2 there are 13 patients, and 07:00 tomorrow has 1 free staffed bed. By the rule (≤ 0), there is no suggestion.
    - So the sequence "call → OR list → census update, with a suggestion pending" cannot happen with these numbers, and nothing was tuned to make it happen.
    - In the demo, decide the transfer before sending the census update.
    - Fixtures, all regenerated with `node tests/make-fixtures.js`:

      | Fixture | Sequence | Suggestion |
      |---|---|---|
      | `state-after-m6.json` | reset → call → OR list → census +1 −2, as instructed | none |
      | `state-m6-suggestion.json` (added) | reset → call → OR list | T001 → C pending |
      | `state-after-transfer.json` | reset → call → OR list → approve T001 → census +1 −2 | none |

      In `state-after-transfer.json` the census is 12, C has 16 patients, and `transfers[0]` is T001, approved.
    - The three milestone 3–5 fixtures are regenerated too. They now also carry the M6 fields.
31. **The rule looks only at now and h24.** After the OR list, this ICU is short at 28/11 07:00 (−3) and 29/11 07:00 (−2), but the suggestion is driven by h24 (0). If the team wants h48/h72 to count, that is a rule change for the owner to decide, not a tuning.

## 8. Tests

- **New test files.**
  - `tests/m6-hl7.test.js` (13 tests): the SIU/A01/A03 builders and parsing, AA and ACK types, identity refused in every kind, sender per kind, ZCN/type mismatch, unknown op type, the 72-hour window, every refusal code, dedupe and ids after a restart, and the Hakeem simulator over MLLP and its CLI.
  - `tests/m6-or.test.js` (10 tests): m6.json rules, identical output with no list, adds-only (CRN), the cancellation sweep, OR queue math, the ledger, the API end to end, and reconcile persisting across a restart.
  - `tests/m6-census.test.js` (5 tests): census.now and recompute, `/reset` back to 14 and the lock, discharge > present → 400 (and AR over raw MLLP), field rules, the partial batch and ids after a restart.
  - `tests/m6-network.test.js` (8 tests): network.json, the pure suggestion rule, six hospitals with A equal to the main forecast and B–F equal to the engine, bands, approve, decline and suppression, the feed cut with 503 on all four endpoints, unknown fields, and speed.
- **One existing test changed,** `tests/api.test.js`. Its identity-key scan forbids any key with the token `name`, except exact allowed paths. The M6 shape names hospitals (`network.hospitals.name_ar`, `network.suggestion.to_name_ar`, `transfers.to_name_ar`), so those three exact paths were added to `ALLOWED`. They are fictional hospital names, never people.
- **Speed.** A recompute now includes the 5 × 600-future network. Measured here: p50 ≈ 31 ms and p95 ≈ 32–52 ms, against 17/27 ms before M6. The target is p95 < 200 ms.
