# Audio downloads and licenses

Everything here was downloaded at build time on 1 December 2026 by `node tools/audio/fetch.js`, into its own folder under `.build/`. Nothing in this list ships inside the app. What ships is the audio the tools made: `console/audio/*.mp3` and `film/assets/vo/*/*.wav`.

Sources allowed by `TEBYAN_NIGHT_BUILD.md` §1.8: Piper's official GitHub releases (`rhasspy/piper`) and the `rhasspy/piper-voices` Hugging Face repo. No other source was used. `.build/downloads.json` holds the same record in machine form.

## Piper (the TTS engine)

| Item | Value |
|---|---|
| Source | https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip |
| Version | release `2023.11.14-2` (Piper 1.2.0), the latest release of `rhasspy/piper`. The repo is now archived. |
| File | `.build/piper/piper_windows_amd64.zip`, 22,477,236 bytes, unpacked to `.build/piper/piper/` |
| sha256 | `f3c58906402b24f3a96d92145f58acba6d86c9b5db896d207f78dc80811efcea` (GitHub publishes no digest for this release; computed here) |
| License | MIT (`rhasspy/piper`) |
| Bundled parts | eSpeak NG data and `espeak-ng.dll` (GPL-3.0), `piper_phonemize.dll` (MIT), ONNX Runtime (MIT), `libtashkeel_model.ort` (libtashkeel, MIT) |

The bundled eSpeak NG is GPL-3.0. It runs only on the build machine to turn text into phonemes. No eSpeak or Piper code is shipped with Tebyan, and the GPL does not cover the audio it helps produce.

## Voices

**Update, Wed 2/12 night:** the app's Arabic calls and the Arabic desk reply now use Google Gemini 3.8 Flash TTS voices (Daro, Arlo), the same voices as the films, not kareem. The takes are in `tools/audio/takes/`; see "Gemini voices" in `docs/LICENSES.md`. The Piper voices below are still used for English.

All four come from `rhasspy/piper-voices` (repo license tag: MIT), pinned to tag `v1.0.0` (commit `375a0fe641dea077c2a47b4e9a056d6da521eed3`). The tag was chosen because several files on the repo's `main` branch now say "Requires Piper 1.5 or higher", and the only Piper allowed tonight is 1.2.0. The model weights of `ar_JO-kareem-medium`, `en_US-ryan-high` and the lessac voices are byte-identical on both branches.

Each voice has three files: `<voice>.onnx`, `<voice>.onnx.json` and `MODEL_CARD`, at `https://huggingface.co/rhasspy/piper-voices/resolve/375a0fe641dea077c2a47b4e9a056d6da521eed3/<path>/<file>`.

| Voice | Used for | Path in the repo | `.onnx` size | `.onnx` sha256 |
|---|---|---|---|---|
| `ar_JO-kareem-medium` | Arabic paramedic (voice a, and voice b pitched down 3 semitones); Arabic hospital desk; Arabic film narrator | `ar/ar_JO/kareem/medium` | 63,201,294 | `9e95cab07b679da603bba17c4dec7ab3111320571964ee95c0379603c086491e` |
| `en_US-ryan-high` | English paramedic, voice a; English desk | `en/en_US/ryan/high` | 120,786,792 | `b3990d7606e183ec8dbfba70a4607074f162de1a0c412e0180d1ff60bb154eca` |
| `en_GB-alan-medium` | English paramedic, voice b; English desk | `en/en_GB/alan/medium` | 63,201,294 | `0a309668932205e762801f1efc2736cd4b0120329622adf62be09e56339d3330` |
| `en_GB-northern_english_male-medium` | English film narrator | `en/en_GB/northern_english_male/medium` | 63,201,294 | `57a219ae8e638873db7d18893304be5069c42868f392bb95c3ff17f0690d0689` |

The `.onnx` hashes match the Hugging Face LFS record, and `fetch.js` refuses a file that does not. The configs and model cards are small text files with no published hash; their sha256 are in `.build/downloads.json`.

### What each MODEL_CARD says about the license

| Voice | Dataset (from the MODEL_CARD) | License line in the MODEL_CARD | What that means |
|---|---|---|---|
| `ar_JO-kareem-medium` | https://github.com/AliMokhammad/arabicttstrain/ | "See URL" | That GitHub repo declares **no license** (checked 1 Dec 2026). Fine-tuned from the US English lessac voice. |
| `en_US-ryan-high` | RyanSpeech, https://www.kaggle.com/datasets/roholazandie/ryanspeech | **CC BY-NC-SA 4.0** | Non-commercial, share-alike, with attribution. Trained from scratch. |
| `en_GB-alan-medium` | Mycroft mimic3 voice `en_UK/apope_low` (Alan Pope's voice) | "See URL" | The mimic3 voice folder's LICENSE reads "Copyright 2022 Mycroft AI, All Rights Reserved". Fine-tuned from the US English lessac voice. |
| `en_GB-northern_english_male-medium` | OpenSLR 83, http://www.openslr.org/83/ | **CC BY-SA 4.0** | Attribution and share-alike; commercial use allowed. Fine-tuned from the US English lessac voice. |

Three of the four were fine-tuned from Piper's lessac voice, whose data (Blizzard 2013, Lessac Technologies) is under a research licence: https://www.cstr.ed.ac.uk/projects/blizzard/2013/lessac_blizzard2013/license.html

**For the owner.** These voices are fine for a non-commercial competition demo, and the UI and the film already say the voices are synthetic. Before any commercial use, review them again. Two need attention first: ryan is non-commercial (CC BY-NC-SA 4.0), and kareem's dataset has no declared license. The narrator, northern_english_male, has the most open dataset license (CC BY-SA 4.0), which is why it was chosen over lessac.

### Credits line (for the film's end card or LICENSES.md)

> Voices: Piper TTS (MIT) with the voices kareem, ryan (RyanSpeech, CC BY-NC-SA 4.0), alan (Alan Pope / Mycroft) and northern_english_male (OpenSLR 83, CC BY-SA 4.0), from rhasspy/piper-voices.

## Not used

- **A Windows Arabic voice.** This PC has only English voices: System.Speech lists Microsoft David and Zira, and OneCore lists David, Mark and Zira. So the second Arabic voice is kareem pitched down 3 semitones with ffmpeg (`asetrate` + `aresample` + `atempo`). No download was needed.
- **ffmpeg** was already installed (`C:\ProgramData\chocolatey\bin\ffmpeg.exe`, 8.0.1, gyan.dev essentials build). Nothing was downloaded for it.
