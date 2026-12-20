# WaterfallSim 1.2 · Sound and music

[1.3 levels and listening notes](LEVELS-13.md) · [Sound archive](REVIEW.md) · [36 mixes](MIXES.md) · [Tour levels](TOURS.md) · [Catalog](../CATALOG.md) · [Guide](../GUIDE.md#build-the-soundtrack)

Aggregate numbers describe the full 1.2 run. The tables and downloads retain the scenes and cue sequences still in the library.

Try [Dub at Low Water](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1vpbx2w) for five original dub techno arrangements, or [300% Electronica](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=z3asz8) for nine scenes with individual synth patterns and matching visual tempos. Open **Sound → Make sound**, start at a low level and enable audio. Some scenes flash or move quickly.

All 417 scenes produced sound in the stereo test. The largest measured differences between consecutive scenes are now the two sides of [Signal Check](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=10nt399). Its quiet droplets and bells leave space for microphone and tab audio during calibration. In the 55 tours, the same two changes were the only steps larger than 6 dB between stable holds.

## Where to listen

| Open | What to listen for | Try this |
| --- | --- | --- |
| [Camp at Blue Hour](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1yq8lif) | Bird phrases over crickets and a low fire | Press **L** for the mixer. Solo Birds, Crickets or Fire. |
| [Macaw Crossing](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=x5wqys) | Macaw calls moving with the flock | Under **Voices**, adjust call level and chance. A flyby can pass without a call. |
| [Nothing but Rings](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=321m52) | A water tap aligned to the first skip in each group | Open **Rhythm**. The single hit repeats every 3⅓ seconds at 72 BPM. |
| [First World.wrl](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1d0cnlc) | The keyboard line above filtered water grains | Compare Grains and Synth in the mixer. Check the change of room in [Worlds on a Wire](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=weotl3). |
| [Heather Honey](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vfmdk9) | A low bed continuing between the drops | In **Water**, change the swell amount and listen to the gaps. |

The **Fire** strip has separate flame, timber and ember levels. In **Voices → Fire**, change the activity or spread, or try Banked coals, Pine logs, Open furnace and Cold hearth. Fire sound is independent of the visual switch. This lets a scene keep a furnace offscreen or play just a few sparks. **Voices → Harmony** adjusts the stereo spread of the bells.

All 25 scenes with a visible fire use the Fire strip. Thirteen more use a flame or spark component. All 22 scenes with macaws have calls enabled. Across the gallery, 69 scenes have independent birdsong and 68 have crickets. Use the [control changes](control-changes.csv) to find the exact settings for a scene.

## What changed

The [original jury](../reviews/JURY.md) used three model reviewers. Their scores still describe the earlier evidence. This review measures the revised audio and carries the same scenes forward. Of the first 400, 377 have revised sound controls and 23 keep their previous values. The studio has [36 complete mixes](MIXES.md), including 14 revisions and five additions.

| Measurement | Earlier 400 | Same scenes now | All 417 now |
| --- | ---: | ---: | ---: |
| Median level, dBFS RMS | −25.03 | −25.92 | −25.92 |
| Median integrated loudness, LUFS | −22.8 | −23.8 | −23.8 |
| Highest true peak, dBTP | −9.1 | −10.7 | −10.7 |
| Largest channel imbalance, dB | 5.22 | 1.67 | 1.67 |
| Scenes with channels over 2 dB apart | 22 | 0 | 0 |
| Adjacent scene levels over 6 dB apart | 67 of 397 | 2 of 399 | 2 of 416 |

* **Ice.** The previous mix of [Ice Cathedral](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16stvdc) fell silent at full freeze because its master followed the water completely. Follow scene now sits at 25%. The revised scene measured −28.13 dBFS RMS. A separate test with the water frozen solid still produced −28.88 dBFS RMS.
* **Viscous liquids.** [Maple After Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1l4doxy) went from −31.50 to −27.63 dBFS RMS. A shallower swell and more continuous sound raised [Heather Honey](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vfmdk9) from −43.38 to −28.94 dBFS RMS.
* **Treble.** In a 14-second passage from Customs on Europa through First World.wrl and Wireframe Island and back again, the loudest 100 ms of treble fell from −29.78 to −34.67 dBFS. The loudest full-band block fell from −15.42 to −20.63 dBFS. This check subtracts the output of a one-pole low-pass filter at 1.3 kHz. In a separate 24-second render of First World.wrl, grain energy between 1.3 and 4.6 kHz was 3.11 dB below the score before channel processing.
* **Tours.** On [The Grand Tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=prot2o), the step into Venus fell from 11.77 to 3.50 dB. The step into Jupiter fell from 6.36 to 1.77 dB, and into Neptune from 13.00 to 5.04 dB. Factory tours now preserve your master level, including zero. User-authored cues retain their saved volume behavior.

## How to read the numbers

The [scene measurements](REVIEW.md) use separate 12-second stereo renders at 32 kHz, with a 55% master, a reproducible random stream and the scene’s starting camera radius. Automation runs at 25 updates a second. RMS and channel comparisons skip the opening second. Integrated loudness and true peak use the complete 16-bit WAV and FFmpeg’s EBU R128 meter.

The earlier comparison uses the archived audio settings. For 39 scenes we repeated the earlier render using effective river flow and the frozen fraction. That exposed the previous silence in Ice Cathedral. The two catalog comparisons involving this silent render have no finite RMS difference. The other 361 earlier renders used the same discharge as before. This explains the difference from the original jury’s raw-flow figures.

[Continuous playback](TOURS.md) uses both sound decks and the written cue timings. Across the same 52 tours, 81 of 351 measurable changes were above 6 dB before the revisions, including two involving a dropout. Now two are. The current 55 tours covered 7,310 seconds including recording tails. Across 379 exits, the highest sample peak was −8.87 dBFS. After each opening half-second, no 100 ms block fell to −100 dBFS or lower. Six continuous transitions have no stationary hold for a step comparison.

An additional 62 scenes ran for 36 seconds at 48 kHz with a different random seed. The highest sample peak was −10.50 dBFS, with channel differences up to 1.77 dB. We also checked 300% Electronica, First World.wrl and Heather Honey at 44.1 and 96 kHz. These are offline measurements. Moving the camera, live input, personal mixer settings, speakers and headphones can all change the listening experience.

## Repeat the checks

With the project dependencies and Chrome installed, run these commands from the project root.

```sh
npm run play -- --test --audio
npm run play -- --test --balance
npm run play -- --test --balance --library --listen
npm run play -- --test --balance --sound-tours --full
```

The scene command writes JSON and WAV files to `.cache/listening/`. The tour command writes `.cache/sound-tours-full.json`. To check one case, append `--scenes=351` to the scene command or `--tour="Dub at Low Water"` to the tour command. The runner starts IDs at zero. The [scene data](review.csv) gives both the catalog number and the preset ID.

With FFmpeg installed, this command reports integrated loudness and true peak for First World.wrl.

```sh
ffmpeg -hide_banner -nostats -i .cache/listening/351.wav -af ebur128=peak=true -f null -
```
