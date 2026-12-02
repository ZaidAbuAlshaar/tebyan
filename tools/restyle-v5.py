# One-off: turns console/style.css (v4, gradients) into v5 «Petrol & Signal», a flat Swiss duotone.
# Owner's request, Wed 2/12 08:20: the mixed teal/indigo colours read as AI-made. Run once: python -I tools/restyle-v5.py
import re, io

p = 'console/style.css'
s = io.open(p, encoding='utf-8').read()
if '--brand: #006060' in s:
    raise SystemExit('already v5')

root_new = """:root {
  /* v5 «Petrol & Signal» (the owner, Wed 2/12 08:20): the teal-to-indigo gradients read as AI-made, so the look is
     now a Swiss duotone. Two flat colours, never mixed: petrol, from the logo, is calm, enough and action;
     signal vermilion is risk and shortage. Ink on warm paper, warm greys, hairlines, square corners. */
  --page: #F4F2ED;
  --card: #FFFFFF;
  --ink: #121212;
  --ink-2: #4D4A45;
  --muted: #69655D;
  --line: #DCD8CF;
  --well: #ECE9E2;
  --soft: #F8F7F3;
  --track: #E9E6DF;
  --axis: #CFCAC0;
  --brand: #006060;
  --brand-2: #0B7A75;
  --brand-tint: #D9ECEA;
  --brand-ink: #003D3D;
  --signal: #E4572E;
  --signal-deep: #9C2F0E;
  --signal-tint: #FBE6DC;
  --signal-tint-2: #F6C8B3;
  --signal-ink: #1A0A04;
  --risk-0: #EEEBE5;
  --calm-ink: #3D3A35;
  --ok-fill: #D9ECEA;
  --ok-ink: #003D3D;
  --ok-mark: #0B7A75;
  --stop-fill: #FDE8E7;
  --stop-ink: #7A1610;
  --stop-mark: #B42318;
  --tri-red: #D92D20;
  --tri-yellow: #CA8A04;
  --tri-green: #16A34A;
  --ghost: #A8A397;
  --ghost-mark: #857F74;
  --white: #FFFFFF;
}"""
s = re.sub(r":root \{[^}]*\}", lambda m: root_new, s, count=1)
s = re.sub(r"^/\* Tebyan console v4 \(night build §10\)\..*?\*/", lambda m: """/* Tebyan console v5: a Swiss duotone. The structure and pages are those of night build §10; the owner changed the
   look on Wed 2/12 (docs/DECISIONS.md 72): flat petrol and signal vermilion, ink on warm paper, no gradients.
   - Every colour is a token in :root; nothing else in this file names a colour.
   - Text is ink, ink-2, muted, petrol or deep signal; white only on petrol or ink.
   - Signal, triage and status colours are fills behind dark text or marks, never text.
   - Marks that carry meaning are 3:1 or more and 2px or more (tests/contrast.test.js measures every pair). */""", s, count=1, flags=re.S)

GRADIENTS = [
    ("linear-gradient(90deg, var(--deep-a), var(--deep-b))", "var(--brand)"),
    ("linear-gradient(135deg, var(--deep-a), var(--deep-b))", "var(--brand)"),
    ("linear-gradient(90deg, var(--teal), var(--indigo))", "var(--brand)"),
    ("linear-gradient(0deg, var(--teal), var(--indigo))", "var(--brand)"),
    ("linear-gradient(90deg, var(--soft), var(--well))", "var(--soft)"),
    ("linear-gradient(90deg, var(--short-a), var(--short-b))", "var(--signal)"),
    ("linear-gradient(0deg, var(--short-b), var(--short-a))", "var(--signal)"),
    ("linear-gradient(90deg, var(--risk-a), var(--short-b))", "var(--signal)"),
    ("linear-gradient(90deg, var(--risk-0), var(--well))", "var(--brand-tint)"),
]
for a, b in GRADIENTS:
    s = s.replace(a, b)

# The hero number: a flat colour, no clipped gradient text.
s = re.sub(r"\.hero-num \{[^}]*\}", ".hero-num { align-self: flex-start; font-size: 112px; font-weight: 700; line-height: 1; letter-spacing: -3px; color: var(--brand); padding-block: 4px; }", s, count=1)
s = re.sub(r"\.hero-num\.risk \{[^}]*\}", ".hero-num.risk { color: var(--signal-deep); }", s, count=1)

RENAMES = [("var(--teal)", "var(--brand)"), ("var(--indigo)", "var(--brand-2)"), ("var(--deep-a)", "var(--brand)"), ("var(--deep-b)", "var(--brand)"),
           ("var(--short-ink)", "var(--signal-ink)"), ("var(--short-a)", "var(--signal)"), ("var(--short-b)", "var(--signal)"),
           ("var(--risk-a)", "var(--signal-deep)"), ("var(--risk-b)", "var(--signal-deep)"), ("var(--risk-1)", "var(--signal-tint)"),
           ("var(--risk-2)", "var(--signal-tint-2)"), ("var(--calm-a)", "var(--brand)"), ("var(--calm-b)", "var(--brand)")]
for a, b in RENAMES:
    s = s.replace(a, b)

# Swiss corners.
for a, b in [("border-radius: 22px 22px 0 0", "border-radius: 8px 8px 0 0"), ("border-radius: 22px", "border-radius: 8px"),
             ("border-radius: 16px", "border-radius: 8px"), ("border-radius: 14px", "border-radius: 8px"),
             ("border-radius: 12px", "border-radius: 6px"), ("border-radius: 11px", "border-radius: 6px"),
             ("border-radius: 10px", "border-radius: 6px"), ("border-radius: 999px", "border-radius: 6px")]:
    s = s.replace(a, b)

# Panels are hairline boxes now; no coloured top line.
s = re.sub(r"\.card::before \{[^}]*\}", ".card::before { content: none; }", s, count=1)

def rep(a, b):
    global s
    if a not in s:
        raise SystemExit('missing: ' + a[:70])
    s = s.replace(a, b)

# The stripe: two flat lines, petrol then signal (the duotone ribbon).
rep(".stripe { flex: none; }", ".stripe { flex: none; display: flex; flex-direction: column; gap: 2px; padding-bottom: 2px; background: var(--card); }")
rep(".stripe i { display: block; height: 2px; }", ".stripe i { display: block; height: 3px; }")
rep(".stripe i:last-child { background: var(--brand-2); }", ".stripe i:last-child { background: var(--signal); }")
# Swiss type: bigger, bolder headings.
rep(".page-head h1 { font-size: 20px; font-weight: 600; }", ".page-head h1 { font-size: 30px; font-weight: 700; line-height: 1.2; }")
rep(".card-h h2 { font-size: 18px; font-weight: 600; }", ".card-h h2 { font-size: 19px; font-weight: 700; }")
rep(".hero-q { font-size: 17px; font-weight: 600; line-height: 1.35; }", ".hero-q { font-size: 19px; font-weight: 700; line-height: 1.35; }")
rep(".card-t { font-size: 17px; font-weight: 600; margin-bottom: 10px; }", ".card-t { font-size: 18px; font-weight: 700; margin-bottom: 10px; }")
# Active navigation and segments in ink (Swiss black); actions in petrol.
rep('.sections button[aria-current="true"] { background: var(--brand); color: var(--white); font-weight: 500; }',
    '.sections button[aria-current="true"] { background: var(--ink); color: var(--white); font-weight: 600; }')
rep('.seg button[aria-pressed="true"], .seg button[aria-current="page"] { background: var(--brand); color: var(--white); font-weight: 500; }',
    '.seg button[aria-pressed="true"], .seg button[aria-current="page"] { background: var(--ink); color: var(--white); font-weight: 600; }')
s = re.sub(r'\.tabs button\[aria-current="page"\]::after \{[^}]*\}',
           '.tabs button[aria-current="page"]::after { content: ""; position: absolute; inset-inline: 10px; bottom: 0; height: 3px; background: var(--ink); }', s, count=1)
# The fan: a flat band and a flat P80 line (no SVG gradients).
rep(".f-band { stroke: none; }", ".f-band { fill: var(--brand-tint); stroke: none; }")
for sel in ["f-band-st1", "f-band-st2", "f-p80-st1", "f-p80-st2"]:
    s = re.sub(r"\." + sel + r" \{[^}]*\}\n?", "", s)
rep(".f-p80 { fill: none; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }",
    ".f-p80 { fill: none; stroke: var(--brand); stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }")
s = s.replace(".f-paths path { fill: none; stroke: var(--brand-2); stroke-opacity: .14; stroke-width: 1.2; }",
              ".f-paths path { fill: none; stroke: var(--brand); stroke-opacity: .16; stroke-width: 1.2; }")
s = s.replace(".bar.over { background: var(--signal); box-shadow: inset 0 0 0 2px var(--signal); }", ".bar.over { background: var(--signal); }")
s = s.replace(".meter { position: relative; height: 10px; border-radius: 6px;", ".meter { position: relative; height: 10px; border-radius: 2px;")
s = s.replace(".meter i { position: absolute; inset-block: 0; inset-inline-start: 0; border-radius: 6px;", ".meter i { position: absolute; inset-block: 0; inset-inline-start: 0; border-radius: 2px;")

io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
body = s.replace(root_new, '')
print('leftovers:', re.findall(r"gradient|--teal|--indigo|--deep-|--short-|--risk-[ab12]|--calm-[ab]", body))
