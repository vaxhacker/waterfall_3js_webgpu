# WaterfallMusic · TheSquirts · PR #865

Tested on WaterfallSim 1.27.0. At `4285ee5eb4` we reran the Music programs, parameter sweep, all channel pairings, live MIDI sessions and combined exports. The earlier control interaction log and individual Studio audio measurements at `9dc78b2ddb` apply to the unchanged control surfaces and Studio implementations. [View the app changes](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/865) or [check the 64 source revisions](sources.tsv). The three columns are the PR number, the original stack tip and the reviewed tip.

| Exercise | Result |
| --- | --- |
| [Music bank](programs.log) | 60 default and factory programs, 1,440 MIDI patterns and 624 stereo probes. |
| [Parameter sweep](sweep.jsonl) | 8,293 control fields across 62 devices. All 20,845 cases passed, with 285,384 paired note attacks, 850 audio probes, 422 additional measurements of the first pass and 72,936 modulation readings. |
| [Every generator paired with every channel device](pairs.jsonl) | 180 pairings, 2,520 cases and 199,197 paired attacks. Every bypass matched the original wire events. Adjacent channels stayed unchanged. |
| [Live edits](live.jsonl) | 96 simulated sessions, 48,768 edits, 666 stalls and 192 channel disarms. All 84,117 attacks released. Both timestamped and locally buffered ports finished with no queued notes, pressure, bend or sustain. |
| [Browser controls](ui.jsonl) | 10,494 native range changes and 2,944 keyboard events on custom sliders across the 62 device faces and the mixer. All 4,096 fader, program, pan and expression values matched the sequencer. |
| [Offline Web Audio](replay.jsonl) | 25 Studio audio units, 16,292 patch updates, 785 renders, 70,876,800 stereo frames. Three sample rates from 44.1 to 96 kHz. |
| [Combined output](ensemble.jsonl) | All 62 devices enabled in each of 23 offline renders. 23,060 note attacks, 1,331,887 stereo frames. Highest sample 0.59375. Peak signed PCM magnitude 19,456. No invalid samples or samples at either PCM limit. |
| [Three passes per export](repeats.jsonl) | 23 further mixes, 3,995,631 stereo frames. Highest sample 0.59375. Peak PCM magnitude 19,456. No invalid samples or samples at either PCM limit. |
| [Independent deep rack run](deep.json) | 42 original processors, 1,764 ordered pairs, 12,758 trials and 26,418 stages. Zero failures. |

## Repeating notes

Glassfin, Rain Weir and Moss Grid render the initial pass separately so the end of the pattern cannot sound before the first strike. On every later pass the previous tail overlaps the new attacks. [Two transport regressions](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/4285ee5eb4ddc9b39b328a07066b52fcdc215d40/tests/sdk-music.test.mjs#L660) exercise the clock, a seek, edits and a stateful effect. The repeated export check uses a silent in-memory buffer to extend the bounce to three passes. The per-device table counts a first pass and its paired repeating pass as one render.

## Peaks before and after the mixer

The individual tests measure floating-point signals upstream of the master output protection. They flag any sample above unity and reject nonfinite values or a runaway peak above 16, following the checks in TheSquirts. The chart records linear sample peaks. These tests do not measure intersample true peaks or judge sound quality.

There were 9 Studio runs above unity outside the intentional overload signal, all on Bent Reed Saloon. Peak 1.22825. The harness sent all 23 over-range renders, including the overload trials, through the app’s export path as in-memory buffers. The maximum final magnitude was 0.59375, with 0 PCM samples at the limits.

The independent deep rack run found two ordinary pre-output peaks. Trial 3650 put tape 2 through itself and peaked at 1.07787. Trial 5582 put vent 2 through itself and peaked at 1.18989. The remaining 985 over-range stage readings were deliberate overloads. These are separate from the 62-device WaterfallMusic run.

## Coverage by device

The controls column counts declared parameters including fields behind grids, alternate pages and selectors. For each parameter the sweep keeps the others at factory defaults and selects each extreme. It also checks all low, all high, alternating, random extremes and seeded intermediate values. The face column counts range inputs and custom sliders on the initial editor surface. Some surfaces use buttons or drawings. The browser run sends events to mounted controls and the parameter run covers the full model. Only the 64 mixer values have direct per-event state checks.

| Device | Controls | Cases | Face sliders | Audio renders | Raw peak outside overload |
| --- | ---: | ---: | ---: | ---: | ---: |
| catchwater | 74 | 217 | 18 | — | — |
| oxbow | 37 | 143 | 15 | — | — |
| foamreader | 411 | 891 | 8 | — | — |
| sunbreak | 428 | 925 | 1 | — | — |
| splitcurrent | 154 | 376 | 3 | — | — |
| forklight | 292 | 652 | 6 | — | — |
| floodgate | 769 | 1,606 | 6 | — | — |
| springheads | 206 | 481 | 13 | — | — |
| onedrop | 527 | 1,123 | 7 | — | — |
| patchcreek | 261 | 591 | 2 | — | — |
| lockstep | 242 | 552 | 8 | — | — |
| pebblegrid | 568 | 1,204 | 2 | — | — |
| negspace | 19 | 106 | 13 | — | — |
| braided | 66 | 200 | 8 | — | — |
| fishladder | 218 | 504 | 32 | — | — |
| glassfin | 27 | 123 | 21 | 123 | 0.999758 |
| rainweir | 33 | 136 | 18 | 136 | 0.678141 |
| mossgrid | 47 | 163 | 43 | 163 | 0.620484 |
| soundings | 67 | 203 | 52 | 203 | 0.677778 |
| frostmill | 78 | 225 | 74 | 225 | 0.514848 |
| stairwell | 8 | 85 | 4 | — | — |
| cleave | 21 | 111 | 5 | — | — |
| jetsteps | 14 | 96 | 13 | — | — |
| canyonchoir | 26 | 121 | 22 | — | — |
| rockecho | 15 | 99 | 12 | — | — |
| tideglass | 35 | 139 | 22 | — | — |
| lightlog | 7 | 83 | 3 | — | — |
| glaciermill | 39 | 147 | 32 | 28 | 0.402775 |
| glasslake | 71 | 210 | 8 | 30 | 0.8 |
| floodbell | 11 | 91 | 9 | 27 | 0.152325 |
| eightings | 36 | 140 | 21 | 28 | 0.324708 |
| foldwater | 68 | 205 | 45 | 30 | 0.558953 |
| beaconrock | 91 | 251 | 21 | 31 | 0.436557 |
| slatequarry | 851 | 1,770 | 11 | 69 | 0.770836 |
| facets | 70 | 209 | 20 | 30 | 0.24371 |
| windover | 154 | 376 | 5 | 34 | 0.579945 |
| mouthriver | 16 | 101 | 6 | 27 | 0.253941 |
| mangrove | 281 | 630 | 12 | 40 | 0.623755 |
| cavern | 22 | 113 | 7 | 27 | 0.590563 |
| threeweirs | 33 | 134 | 11 | 28 | 0.983223 |
| opalfall | 238 | 545 | 17 | 38 | 0.562424 |
| spillway | 120 | 309 | 46 | 32 | 0.311684 |
| shoal | 58 | 184 | 12 | 29 | 0.339264 |
| ferry | 32 | 133 | 17 | 28 | 0.698862 |
| fourotters | 25 | 119 | 11 | 27 | 0.995619 |
| wildrice | 26 | 121 | 24 | 28 | 0.392786 |
| millwheel | 38 | 145 | 36 | 28 | 0.999329 |
| bentreed | 67 | 204 | 3 | 30 | 1.22825 |
| icesieve | 29 | 126 | 9 | 28 | 1 |
| chophouse | 144 | 357 | 7 | 33 | 0.816518 |
| highmist | 23 | 115 | 17 | 27 | 0.94 |
| sprayglass | 28 | 125 | 17 | 28 | 0.610722 |
| eddyfield | 20 | 108 | 12 | — | — |
| compassrose | 101 | 270 | 8 | — | — |
| wavebuoys | 30 | 128 | 15 | — | — |
| headwater | 80 | 229 | 7 | — | — |
| loadeddice | 15 | 99 | 16 | — | — |
| sounding | 20 | 109 | 11 | — | — |
| fourshores | 26 | 121 | 9 | — | — |
| tracefossil | 528 | 1,125 | 10 | — | — |
| manymouths | 84 | 236 | 26 | — | — |
| longrapids | 168 | 405 | 16 | — | — |

## Reproduce

Use a checkout of `4285ee5eb4` with repository dependencies installed, Node 24 and local Chrome. Copy the eight `strip-*.mjs` files from this folder into the checkout’s `.cache` directory. Run the commands at the repository root. Use a fresh output directory for every run. The JSONL writers append. The browser runs use a local build, offline Chrome and muted audio. Signals are synthetic or generated inside WaterfallMusic. No MIDI port, external audio file, external preset or speaker is needed.

```sh
out=$(mktemp -d .cache/wfm-squirts-XXXXXX)
node .cache/strip-banks.mjs
node tests/the-squirts/music.mjs --focused --out "$out/music"
node .cache/strip-sweep.mjs "$out/sweep.jsonl"
node .cache/strip-pairs.mjs "$out/pairs.jsonl"
node .cache/strip-midi-live.mjs "$out/live.jsonl"
npm run test:sdk:studio -- --keep
node .cache/strip-ui.mjs "$out/ui.jsonl"
node .cache/strip-audio.mjs "$out/replay.jsonl" --replay
node .cache/strip-ensemble.mjs "$out/ensemble.jsonl"
node .cache/strip-ensemble.mjs "$out/repeats.jsonl" --repeat
node tests/the-squirts/run.mjs --suite deep --seed 1973 --out "$out/deep.jsonl"
node tests/the-squirts/map.mjs "$out/deep.jsonl" "$out/map.html"
```

To replay one unit, append a device ID after the output path for `strip-sweep.mjs` or before `--replay` for `strip-audio.mjs`. The Studio rows use the measurement columns listed in [deep.json](deep.json). Web Audio readings can vary between Chrome builds. No listening test or physical MIDI validation was performed.
