# Tebyan · art direction swap (Wed 2/12)

This file replaces the colours, type, shapes and motion of `TEBYAN_NIGHT_BUILD.md` §10 and the reference boards.

Everything else stays:
- pages, roles, access matrix and features;
- engine and numbers; `tests/lock.json` unchanged;
- simulation labels; counts only.

If you are still running last night's build, finish the block you are in, then do this. Render or re-render the film only **after** this swap, so the film shows the final look once.

Work alone, log decisions in `docs/DECISIONS.md`, keep `npm test` green, back up before you start.

## 1. Design DNA

Clinical Modernism · Chromatic Interplay · Swiss Typography · Hard-Edge Color Blocking · Data Visualization · Functional Motion.

**The test:** remove the logo and the screen is still recognisably Tebyan.

**Banned:**
- gradients of any kind (remove every gradient in the app and the film);
- glassmorphism;
- rounded "bubble" cards everywhere;
- coloured left-border accents on cards;
- glows and heavy shadows;
- the generic AI-dashboard look.

## 2. Colour

Brand colours and data colours are separate systems. A brand colour never carries a data meaning.

| Token | Hex | Use |
|---|---|---|
| `--teal` (Primary Teal) | `#0F8B8D` | marks, chart series, large type ≥ 24px, focus rings, active-nav underline. **Never small text** (4.1:1 on white). |
| `--petrol` (Deep Petrol) | `#102D38` | body text, headings, primary buttons (white text, 14.4:1), the app header block |
| `--canvas` | `#F6F8F7` | page background |
| `--surface` | `#FFFFFF` | panels |
| `--ink-2` | `#3E5560` | secondary text (7.9:1) |
| `--muted` | `#5B6F78` | labels (5.3:1 on white, 4.9:1 on canvas) |
| `--rule` | `#DCE3E3` | 1px rules and borders |
| `--stable` | `#16835D` | data state: stable, enough (4.7:1) |
| `--warning` | `#D69A24` | data state: warning. **Fill only, with petrol text** (5.9:1). Never text on light. |
| `--critical` | `#C63F48` | data state: critical (5.0:1; white text on it 5.0:1). Appears only when there is real danger. |
| `--info` | `#4975B8` | data state: information, signals (4.65:1) |

Mapping of meaning:

| Situation | Colour |
|---|---|
| Enough at P80 | `--stable` |
| Need above roster by 1, or a shift risk 25–39% | `--warning` |
| Need above roster by 2 or more, or a risk ≥ 40% | `--critical` |
| Signals, HL7, information | `--info` |
| The distribution's shortage tail | `--warning`; bars over the urgent line in `--critical` |

Further rules:
- **Triage colours** (red, yellow, green) stay only next to their word, for patients.
- **The orange brand stripes go.**
- **The two-colour signature** is teal and petrol side by side as flat, hard-edged blocks:
  - the header is a petrol block with a 4px teal band under it;
  - the active section gets a teal block under its label;
  - the hero risk panel is a petrol block, with the number in white and a teal meter.

## 3. Type

- **Arabic:** IBM Plex Sans Arabic (400/500/600/700).
- **English mode:** Inter (400/500/600/700).
- **Codes:** IBM Plex Mono.
- Bundle all of them locally as woff2 (OFL; add to `docs/LICENSES.md`). Remove Readex Pro and Reem Kufi; the wordmark uses IBM Plex Sans Arabic 700.
- **Numbers:** tabular everywhere (`font-variant-numeric: tabular-nums`).
- **Swiss scale:** 12 · 14 · 16 · 20 · 28 · 40 · 64 · 112 (the hero number).
  - Strong hierarchy, aligned to the grid, never centred body text.
  - Line height 1.6 for Arabic text, 1.4 for English.

## 4. Shape, grid and space

- **Grid:** 12 columns, gutter 24px, max width 1440px; 4/8px spacing system.
- **Radius:** 8px for panels, 6px for inputs and buttons, 4px for pills. Never more than 12px.
- **Shadows:** at most `0 1px 2px rgba(16,45,56,.06)`. Borders are 1px `--rule`, crisp.
- **Icons:** Lucide, the needed SVGs copied into the project (ISC license); 1.75px stroke, 20px.
- **Density:** a Comfortable/Compact switch in the user menu (spacing tokens only).

## 5. Motion (functional, never decorative)

- UI transitions 150–250ms, ease-out.
- **A forecast update never reloads the screen.** Changed values get a 1.5s highlight:
  - a `--info` outline;
  - a delta badge, for example «+19 نقطة»;
  - the before ring stays.
- Alert details open in a side panel.
- Skeleton loading instead of empty screens.
- The futures redraw stays, at 250ms per stagger step. The film may slow it down in the edit, never in the app.
- Respect `prefers-reduced-motion`.

## 6. States (every page)

Loading (skeleton), empty, error, offline, **stale data**, disabled actions (with the reason on hover or focus), and data not yet received.

**Stale data** means:
- the feed is cut, or the last message is older than 10 minutes (simulation clock);
- a badge «بيانات قديمة · آخر تحديث {t}» replaces nothing silently.

Every forecast panel shows its last update time and its source (for example «حكيم · HL7 · محاكاة»).

## 7. Decision cards (on Tonight, Nursing management and Network)

Every recommendation is a card with:
- **the decision;**
- **the reason** («احتمال ألّا يكفي 8 ممرضين الليلة 31%»);
- **the data used** (the signals, the census, the roster);
- **the uncertainty** (the P10–P90 range);
- **options**, each with its effect from the engine:
  - do nothing → the current risk;
  - +1 nurse → `p_short_plus1`;
  - move one patient out tonight → a what-if with census −1;
- **approve or decline,** logged.

Every number comes from the engine (`/whatif` is pure). The card says «القرار للمسؤول المختص».

No LLM, no chatbot.

## 8. Fixes seen on the link this morning

- **Tonight's distribution:** the tail label «… ليلة لا يكفي فيها 8 ممرضين» is clipped at the panel edge and loses its number. Keep it inside the panel.
- **Role picker:** the title «اختر دورك» sits on top of the decorative stripe. The stripes go anyway (§2); keep the title clear.

## 9. Then

1. Update the contrast test to the new tokens and the rules in §2.
2. Run `npm test`; the lock must be unchanged. Back up.
3. Deploy to the link. Check `/video`: it returned 404 this morning, so fix it.
4. Render the film (all four versions) with the new look, as `TEBYAN_NIGHT_BUILD.md` §9 says, and put the Arabic web version on `/video`.
5. Update `MORNING_REPORT.md` with:
   - what changed;
   - before and after screenshots of Tonight, EMS and Network in `docs/screens/`;
   - the measured contrast values;
   - the film files and checks.

Do not shut the PC down after this run.
