# TEBYAN / تبيان — UI/UX implementation master brief

**Audience:** Claude / Claude Code, product designer, frontend engineer  
**Existing product:** https://tebyan-haac.abdalrhmankurdi12.workers.dev/#/ems-new  
**Product:** Arabic-first hospital operational intelligence: forecast bed and nurse demand across the next nine shifts (72 hours), and support operational decisions.  
**Scope:** Redesign and improve the existing product, not a new generic dashboard. Preserve existing working functionality and actual engine outputs.

## 0. Instructions to Claude

Read this entire document and inspect every image in `assets/`. The three `reference-*` images are cropped from the owner's supplied screenshots. The three `target-*` images are original, illustrative visualization sketches showing the desired simplification. They are not screenshots of Tebyan or production data. Do not copy the reference products' layouts, logos, color schemes, or wording wholesale.

Before editing, inspect the repository: routes, components, authentication, role boundaries, data model, APIs, forecasting implementation, CSS/tokens, responsive behavior, and existing tests. Identify reusable features and data already available. Produce a concise route-to-component mapping and note missing data dependencies. Adapt these proposals to the actual application; do not invent routes or replace functional workflows simply to match the brief. Then implement in coherent phases. Keep the app runnable after each phase. Do not stop at a generic critique or a visual mockup if repository editing is available.

- Preserve real numerical outputs, units, business rules, and integrations. No invented accuracy, forecast intervals, live status, hospital availability or fake patient transitions. Keep simulated data conspicuously labeled as simulation.
- Arabic RTL by default, with natural Arabic copy and Western digits; ensure chart time direction, numerical labels, signs and units remain unambiguous. English can remain an existing supported option.
- Preserve approved Tebyan logo and brand assets; use the actual asset from the repo. No logo redesign.
- Use existing framework and charting libraries where practical. If a new dependency is necessary, justify it and confirm compatibility. Avoid a rewrite unless warranted by the repo.
- Distinguish presentation changes from backend-dependent features. Do not pretend an unavailable feature works. Never turn visual hiding into authorization.
- Never introduce actual clinical or dispatch automation without appropriate authorization, validation and human confirmation. This is operational decision support.

## 1. Art direction: Quiet UI × Data-driven design × Progressive disclosure

The interface must feel calm, precise, premium and institutional. Rich data visualization should be discovered when it is needed, not displayed everywhere. Each page answers a different operational question; layouts should reflect that purpose, not repeat a single card grid.

**Visual hierarchy:** one dominant visual or workflow per page, concise page title, scope and recency, one primary action, secondary detail on demand. Use generous whitespace, flat surfaces, subtle separators, and compact but legible typography. Avoid nested cards, excessive badges, saturated backgrounds, gradients, decorative charts, huge rounded corners, and AI-template styling.

**Color tokens (proposed; reconcile with approved logo):**

| Token | Value | Use |
|---|---|---|
| canvas | `#F6F8F7` | neutral page background |
| surface | `#FFFFFF` | workspace surface |
| ink / deep petrol | `#102D38` | titles, primary text, actual data |
| teal | `#0F8B8D` | selected controls, forecast, identity accents |
| muted mint | `#DDECE9` | subtle selected state / forecast context |
| border | `#E2E8E6` | quiet separators |
| secondary text | `#52686E` | metadata, labels (verify contrast) |
| warning | `#885D16` / `#F8ECCD` | attention required |
| critical | `#9C3440` / `#F8DDE0` | actionable critical gap |
| normal cell | `#F0F4F3` / `#41595D` | stable/available |

Use neutral surfaces for most of the screen, dark petrol for text and hierarchy, and restrained teal. The 75/20/5 balance is an art-direction heuristic, not a rigid pixel quota. Use warning/critical colors only for semantic meaning. No red/green-only encoding; use text and numeric signs. Check WCAG AA contrast; darken teal for small text and action labels if necessary.

**Chromatic interplay:** if brand decoration is required, use clean, interlocking hard-edge teal/petrol shapes on login, workspace selection or marketing only. Do not add these graphics behind operational data, maps or charts.

**Typography & layout:** IBM Plex Sans Arabic (or existing equivalent), Inter for English if useful, tabular digits, spacing scale 4/8/12/16/24/32, 6–12 px radii, minimal shadow, visible focus. Prefer 150–250 ms functional transitions; respect reduced-motion preferences. Support dense workstation and comfortable laptop layouts.

## 2. Approved visualization 01 — Sankey / Patient flow

### Source reference
![Owner reference: patient journey dashboard](assets/reference-01-sankey.png)

### Target simplification
![Illustrative target: quiet patient flow](assets/target-01-patient-flow.png)

**Use:** Patient Flow Analytics, advanced analysis within a hospital or authorized network. Not the primary dashboard, EMS landing screen, settings or login.

**Purpose:** Answer where patients originate, which departments they move through, where they go, and which pathways create pressure. Use actual transition counts; width encodes volume, not visual decoration. Clearly show time window, scope, source and destination, and count units. Avoid patient-identifying details.

**Interaction:** Start with an aggregated view, limit initial nodes to meaningful categories, offer filters and detail drill-down. Hover/focus highlights a path and fades unrelated flows; clicking reveals aggregate counts and context in a drawer. Provide keyboard-accessible equivalent table. Do not show a full rainbow; use muted source colors and neutrals. Keep AI collapsed by default. Do not infer transitions from bed occupancy counts or conflate them with model predictions. If transition data is unavailable, show an honest unavailable state or defer this feature.

## 3. Approved visualization 02 — Forecast fan chart

### Source reference
![Owner reference: forecast uncertainty fan chart](assets/reference-02-fan-chart.png)

### Target simplification
![Illustrative target: 72-hour forecast](assets/target-02-forecast.png)

**Use:** Forecast Intelligence as the primary visualization, and within individual department details. The main hospital overview may show a compact trend or simplified chart, not the full advanced visualization.

**Purpose:** Show what is measured now, expected demand over nine shifts, when operational capacity may be exceeded, and the uncertainty surrounding the prediction when supported.

- Actual observed history: solid petrol line. Future forecast: dashed teal line. Clear now boundary. Forecast horizon: 72 hours, nine shifts, with dates and shift names in tooltips. Display units (beds or nurses) explicitly.
- Capacity threshold: labeled line, with changes over time if staffed capacity varies. Highlight meaningful breaches, not the entire chart in red. Use an annotated time and gap when supported.
- Uncertainty bands: restrained nested teal shading, **only if** the engine supplies calibrated prediction intervals or documented quantiles. Label each level and its meaning using the actual data. Do not fabricate widening envelopes, probability levels, or statistical confidence. If none are available, draw the point forecast and explain that intervals are unavailable.
- Beds/nurses metric selector; department and relevant time filters. Tooltips show timestamp, actual or forecast, operational capacity, gap, and interval if available. Allow accessible tabular view; maintain metric/units when switching.
- No 3D chart, gratuitous animation or duplicate legends. Do not label a deterministic forecast as a probability. No misleading interpolation or smoothing that changes values.

## 4. Approved visualization 03 — Capacity heatmap / shift matrix

### Source reference
![Owner reference: resource capacity planning matrix](assets/reference-03-capacity-planning.png)

### Required target: show bed counts, not exclamation marks
![Illustrative target: numeric bed capacity heatmap](assets/target-03-bed-heatmap.png)

The owner specifically wants the capacity heatmap to replace `!` / `!!` indicators with **numeric bed values**. This brief interprets the dictated word “bits” as “beds” in context. Never use punctuation as the main metric.

**Use:** bed capacity planning, department readiness, staffing planning (with nurse counts instead of bed counts). A compact summary may link to the full matrix from Overview.

**Structure:** rows = departments; columns = nine shifts grouped by three dates (morning, evening, night). Use actual schedule timestamps; avoid assuming shift hours. Sticky row and column labels on scroll; horizontal scroll or a day selector on small screens. Show unit in the title/header so each cell can stay short.

**Bed metric semantics — proposed sign convention, implement consistently:**

`bed_balance = operational_staffed_bed_capacity - forecast_bed_demand`

| Cell | Meaning | Color treatment |
|---|---|---|
| `+3` | 3 beds projected available | quiet neutral |
| `0` | no spare operational capacity | subtle attention where clinically/operationally relevant |
| `−2` | projected shortfall of 2 beds | warning or critical based on validated policy |
| `—` | unavailable / stale / unknown input | neutral, explicit unknown state |

Arabic legend: `+3 = 3 أسرّة متاحة` · `0 = لا توجد سعة فائضة` · `−2 = عجز متوقع بمقدار سريرين`. Use proper minus sign or controlled LTR numeric spans so RTL never reverses meaning. For staffing, an analogous nurse balance using qualified available nurses and required nurses, with units clearly changed; do not mix beds and nurses in one number. Confirm capacity definitions with domain logic; distinguish licensed, physical, staffed and actually available beds. Use existing engine rounding rules or document rounding before changing them.

**Color rules:** normal cells should fade into the background. Warning/critical levels come from approved operational thresholds, not arbitrary values in this illustrative image. A positive balance is not by itself a guarantee of safety. Missing data must not look like zero or stable. Show severity via text/symbol in accessible description, not solely via color. The target PNG's values and thresholds are visual fixtures only.

**Interaction:** select a cell to open a drawer with department, date, shift, expected demand, available staffed capacity, balance, staffing context if relevant, data timestamp, source, uncertainty if computed, and applicable actions. Highlight the selected row/column subtly. Add filters for department, beds/nurses and date; retain filters across drill-down. Do not force a stacked area chart above the matrix merely because it appears in the source. It belongs only in deeper aggregate capacity analysis if it answers a distinct question.

## 5. Page-by-page product architecture

The following are proposed workspaces/views, not verified existing routes. Map to the repository and adapt rather than blindly creating duplicates.

| Page / workspace | Primary question | Main visual or workflow | Secondary detail / avoid |
|---|---|---|---|
| Overview / نظرة عامة | What needs attention now or soon? | Calm operational summary with essential KPIs, compact forecast and prioritized actions | Link to deeper analysis; no full Sankey, giant heatmap, permanent AI panel or redundant chart wall |
| Forecast Intelligence / التوقعات | What will demand be in the next 72h? | Large forecast chart (fan bands only if supported) | Metric and department filters, nine-shift table, event details |
| Department details / تفاصيل القسم | What is the situation in this specific unit? | Unit-specific forecast with capacity line and upcoming shifts | Bed/nurse balance, current state, selected-shift drawer |
| Bed Management / إدارة الأسرّة | What capacity is actually usable? | Spatial bed grid or structured operational table if bed-level records exist | Numeric shift matrix in planning tab; do not invent a floor plan or individual beds |
| Staffing / التمريض والكوادر | Where and when are qualified nurses needed? | Numeric nurse gap heatmap and roster/timeline where data exists | Qualifications, assignments, coverage and policy constraints; no decorative charts |
| Patient Flow / حركة المرضى | Which pathways create demand? | Sankey based on observed transitions | Source/destination drill-down, accessible data table |
| EMS / الإسعاف والطوارئ | Which destination is clinically suitable and operationally available? | Map-first dispatch workspace or structured destination list if location data is unavailable | Selected case, ranked eligible alternatives, route/ETA if sourced, facility capacity and acceptance confirmation; no national analytics clutter |
| Simulation / المحاكاة | What changes if a resource or scenario changes? | Baseline vs scenario comparison; clear delta | Input controls, reset, assumptions and scenario labeling. No real changes without explicit approval |
| AI Intelligence / التحليل الذكي | Why is this happening and what can be reviewed? | Contextual analysis drawer, collapsed by default | Evidence, inputs, uncertainty, action alternatives and review. No persistent chatbot on every page |
| Action Inbox / مركز التنبيهات | What requires my attention? | Prioritized queue, filters, acknowledgement and ownership | Links to relevant department, shift or case, dedupe and timestamps |
| National / الإدارة المركزية | Where are regional capacity gaps? | Regional map or hospital comparison table, aggregate by scope | Authorized cross-facility data only; drill into hospitals if allowed |
| Account & Settings / الحساب والإعدادات | Manage my identity, role and organization | Functional forms and tables | No operational charts, no decorative dashboards |
| Wallboard / شاشة العمليات | What is happening at a glance? | Large, legible read-only metrics and urgent alerts | Optional, privacy-safe, timestamps and offline status; no patient identity |
| Mobile | What quick action is needed? | Role-specific alert/action view | Responsive details; not a compressed desktop chart wall |
| Login and workspace selection | Which secure workspace am I entering? | Branded, minimal login and authorized organization/role switcher | Teal/petrol interplay only if restrained; preserve authentication and existing role logic |

## 6. App shell, roles and interactions

Design one consistent app shell, with RTL navigation, current organization/department scope, role-specific navigation, account controls and last-data-refresh indicator. Separate workspaces by actual responsibilities: hospital operations, department/bed management, nursing, EMS and authorized network administration. Use a workspace switcher only for roles the authenticated user can access. Keep admin settings separate. Respect existing permissions and enforce authorization server-side; audit sensitive actions. Do not add a fake account chooser that bypasses auth.

Use contextual drawers for details, preserve filters, selection and scroll position on return. Support shareable URL state where feasible without exposing sensitive details. Search/command palette optional if actual searchable actions exist. Use meaningful loading, empty, error, offline, stale, no permission and partial-data states. Clearly distinguish live, historical, forecast and simulation. Avoid fake live indicators. Acknowledging an alert must not silently resolve the underlying issue.

## 7. EMS specific design

Keep the map dominant with a compact case queue and contextual destination comparison. If a case is selected, show clinically required capabilities, available staffed beds (observed and forecast at arrival if supported), data freshness, travel estimate from real routing data, and reason for eligibility or exclusion. Do not treat the geographically closest hospital as automatically suitable. A facility must confirm acceptance where workflow requires it. Never claim a reservation or confirmed capacity without actual acknowledgement. Provide no-data and failed-routing states. Show alternate destinations and make the final decision explicitly human-reviewed; log the decision. Support a keyboard-operable list alternative to map interactions.

## 8. Implementation sequence and acceptance criteria

### Phase A — audit + foundation
- [ ] Inspect actual routes, screenshots at desktop and mobile, component inventory, data contracts and role enforcement; document what exists and what is missing.
- [ ] Implement shared design tokens, typography, layout, shell and reusable controls. Ensure native RTL and usable contrast.
- [ ] Separate workspaces based on real roles and data scopes. Keep existing routes and functionality working.

### Phase B — core experience
- [ ] Refine Overview to show only meaningful summary data and priority actions.
- [ ] Redesign the EMS workspace around map/list + selected case + destination details, preserving existing logic.
- [ ] Implement forecast visualization with truthful history/forecast/capacity distinction and optional real intervals.
- [ ] Implement numeric capacity heatmap: no exclamation marks as values, explicit units, positive/zero/negative/unknown semantics, nine shifts, cell drill-down. Add nurse variant only where real inputs exist.

### Phase C — advanced experience
- [ ] Add Patient Flow Sankey only if transition data is supported; otherwise document dependency.
- [ ] Improve scenario comparison, contextual AI, action inbox, settings and advanced analytics where existing functionality/data supports them.
- [ ] Design responsive behavior and optional wallboard without compromising privacy.

### Phase D — verification
- [ ] Run lint/typecheck/build/tests using repo commands. Validate no loss of existing functions. Add component/data tests where appropriate.
- [ ] Verify actual engine outputs exactly match underlying data; test zero, negative, unavailable and stale values, timezone/shift boundaries and differing unit capacity.
- [ ] Test RTL labels, numerical signs, Arabic text shaping, keyboard navigation, focus, contrast, reduced motion, responsive breakpoints and chart table alternatives.
- [ ] Test role boundaries, authorized organization selection, loading/empty/error states, simulation label and no unsupported live claims.
- [ ] Capture before/after screenshots per modified route at desktop and mobile. Document changed files, tests run, assumptions, limitations, and any deferred data-dependent features. Do not claim checks passed unless actually run.

## 9. Non-negotiable design review questions

1. What single question does each page primarily answer?
2. Is its dominant visualization genuinely necessary for that question?
3. Can the user understand current state, future state, and next action without reading every card?
4. Are normal conditions visually quiet and exceptions immediately recognizable without relying only on color?
5. Are data sources, scope, units, freshness and uncertainty honest?
6. Does the experience look like one coherent, mature product without forcing identical layouts?
7. Does the capacity matrix show actual bed/nurse numbers instead of exclamation marks?

**Final direction:** A calm surface with deep analytical detail available on demand. Design for operational clarity, not visual spectacle. The owner likes the three visualization ideas, not the original source UIs. Implement their purpose in Tebyan's own brand and only in the appropriate views.
