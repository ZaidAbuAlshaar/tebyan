# Fonts (art direction swap, Wed 2/12; night build §10, rule 8)

Downloaded at build time from the official Google Fonts repository (github.com/google/fonts, branch main). All are under the SIL Open Font License 1.1; the license texts are in `docs/licenses/fonts/`. The woff2 files keep every name record, including the copyright and license entries.

| File in `console/fonts/` | Source file | Version | License | Change |
|---|---|---|---|---|
| `plex-arabic-regular.woff2`, `-medium`, `-semibold`, `-bold` | `ofl/ibmplexsansarabic/IBMPlexSansArabic-Regular.ttf`, `-Medium`, `-SemiBold`, `-Bold` (downloaded 2/12/2026 08:55) | 1.101 | OFL 1.1 (reserved name «Plex») | **not modified**: converted to woff2 only (all 1,706 glyphs), because a subset would be a Modified Version that may not carry the reserved name |
| `inter.woff2` | `ofl/inter/Inter[opsz,wght].ttf` (downloaded 2/12/2026 08:55) | 4.001 | OFL 1.1 (no reserved name) | subset to Basic Latin, Latin-1, general punctuation, arrows and math signs (802 of 2,933 glyphs, both axes kept); woff2 (fontTools 4.56) |
| `plex-mono-regular.woff2`, `plex-mono-medium.woff2` | `ofl/ibmplexmono/IBMPlexMono-Regular.ttf`, `-Medium.ttf` (downloaded 1/12/2026 23:3x) | 2.3 | OFL 1.1 (reserved name «Plex») | **not modified**: converted to woff2 only |

Removed on 2/12: Readex Pro and Reem Kufi (the v4/v5 display and body faces), with their license texts. Nothing ships or renders with them any more; the film uses the same Plex Sans Arabic, Inter and Plex Mono files (copied to `film/public/fonts/`).
