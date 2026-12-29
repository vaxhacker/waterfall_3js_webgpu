# WaterfallSim desktop review

The 1.24.0 baseline is bde0973d7. The proposed change is 2abab4731. These files contain review evidence only.

[Watch the six demonstrations and timing results](clips/walkthrough.mp4) · [Timing samples](data/trials.csv) · [Raw JSONL](data/trials.jsonl) · [Benchmark](data/bench.mjs) · [Initial one-pair checks](data/initial.txt) · [Recorded window bounds and counters](data/scenes.json)

## Measurements

![Elapsed and CPU time for each test](data/timings.png)

Chrome ran with software rendering and muted audio. The harness replays 36 positions, waits for five more frames, then reads the final bounds. Each pair runs in fresh pages and the order alternates. Pair 0 is warm-up. The CSV and JSONL include it. Times are milliseconds. In the JSONL, thread is the Chrome ThreadTime delta, layout is LayoutDuration, and p95gap is the 95th percentile of the 35 intervals between input steps. See the PR for the full interpretation.

To repeat, check out 2abab4731 with both revisions available in Git. Use local Chrome and install dependencies with npm ci --ignore-scripts. Save [bench.mjs](data/bench.mjs) as .cache/bench.mjs and run the following from the project root.

    node .cache/bench.mjs > .cache/window-timings.jsonl

## Matching views

The clips use scripted Chrome interactions and holds for readability. The test shell displays a still image from public/preview.webp. Hover tips are suppressed in the Mixer, meter grid and keyboard views for clarity. The pointer, callouts, 24-panel counter and 98-target grid are review aids. Desktop captures are 1440 × 900 and touch captures are 390 × 844. Click any panel to inspect it at full resolution.

## 01 · Window measurements

[Play MP4 · 7.0 s](clips/stack.mp4)

![Window measurements demonstration](loops/stack.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Window measurements, 02, main](stills/stack-02-main.webp)](stills/stack-02-main.webp) | [![Window measurements, 02, pr](stills/stack-02-pr.webp)](stills/stack-02-pr.webp) | [![Window measurements, 02, pr-note](stills/stack-02-pr-note.webp)](stills/stack-02-pr-note.webp) |
| [![Window measurements, 10, main](stills/stack-10-main.webp)](stills/stack-10-main.webp) | [![Window measurements, 10, pr](stills/stack-10-pr.webp)](stills/stack-10-pr.webp) | [![Window measurements, 10, pr-note](stills/stack-10-pr-note.webp)](stills/stack-10-pr-note.webp) |
| [![Window measurements, 18, main](stills/stack-18-main.webp)](stills/stack-18-main.webp) | [![Window measurements, 18, pr](stills/stack-18-pr.webp)](stills/stack-18-pr.webp) | [![Window measurements, 18, pr-note](stills/stack-18-pr-note.webp)](stills/stack-18-pr-note.webp) |
| [![Window measurements, 26, main](stills/stack-26-main.webp)](stills/stack-26-main.webp) | [![Window measurements, 26, pr](stills/stack-26-pr.webp)](stills/stack-26-pr.webp) | [![Window measurements, 26, pr-note](stills/stack-26-pr-note.webp)](stills/stack-26-pr-note.webp) |
| [![Window measurements, 36, main](stills/stack-36-main.webp)](stills/stack-36-main.webp) | [![Window measurements, 36, pr](stills/stack-36-pr.webp)](stills/stack-36-pr.webp) | [![Window measurements, 36, pr-note](stills/stack-36-pr-note.webp)](stills/stack-36-pr-note.webp) |

## 02 · Agate and Mixer

[Play MP4 · 14.8 s](clips/mixer.mp4)

![Agate and Mixer demonstration](loops/mixer.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Agate and Mixer, 01, main](stills/mixer-01-main.webp)](stills/mixer-01-main.webp) | [![Agate and Mixer, 01, pr](stills/mixer-01-pr.webp)](stills/mixer-01-pr.webp) | [![Agate and Mixer, 01, pr-note](stills/mixer-01-pr-note.webp)](stills/mixer-01-pr-note.webp) |
| [![Agate and Mixer, 02, main](stills/mixer-02-main.webp)](stills/mixer-02-main.webp) | [![Agate and Mixer, 02, pr](stills/mixer-02-pr.webp)](stills/mixer-02-pr.webp) | [![Agate and Mixer, 02, pr-note](stills/mixer-02-pr-note.webp)](stills/mixer-02-pr-note.webp) |
| [![Agate and Mixer, 03, main](stills/mixer-03-main.webp)](stills/mixer-03-main.webp) | [![Agate and Mixer, 03, pr](stills/mixer-03-pr.webp)](stills/mixer-03-pr.webp) | [![Agate and Mixer, 03, pr-note](stills/mixer-03-pr-note.webp)](stills/mixer-03-pr-note.webp) |
| [![Agate and Mixer, 04, main](stills/mixer-04-main.webp)](stills/mixer-04-main.webp) | [![Agate and Mixer, 04, pr](stills/mixer-04-pr.webp)](stills/mixer-04-pr.webp) | [![Agate and Mixer, 04, pr-note](stills/mixer-04-pr-note.webp)](stills/mixer-04-pr-note.webp) |
| [![Agate and Mixer, 05, main](stills/mixer-05-main.webp)](stills/mixer-05-main.webp) | [![Agate and Mixer, 05, pr](stills/mixer-05-pr.webp)](stills/mixer-05-pr.webp) | [![Agate and Mixer, 05, pr-note](stills/mixer-05-pr-note.webp)](stills/mixer-05-pr-note.webp) |
| [![Agate and Mixer, 06, main](stills/mixer-06-main.webp)](stills/mixer-06-main.webp) | [![Agate and Mixer, 06, pr](stills/mixer-06-pr.webp)](stills/mixer-06-pr.webp) | [![Agate and Mixer, 06, pr-note](stills/mixer-06-pr-note.webp)](stills/mixer-06-pr-note.webp) |
| [![Agate and Mixer, 07, main](stills/mixer-07-main.webp)](stills/mixer-07-main.webp) | [![Agate and Mixer, 07, pr](stills/mixer-07-pr.webp)](stills/mixer-07-pr.webp) | [![Agate and Mixer, 07, pr-note](stills/mixer-07-pr-note.webp)](stills/mixer-07-pr-note.webp) |

## 03 · Meter visibility

[Play MP4 · 10.1 s](clips/bank.mp4)

![Meter visibility demonstration](loops/bank.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Meter visibility, 01, main](stills/bank-01-main.webp)](stills/bank-01-main.webp) | [![Meter visibility, 01, pr](stills/bank-01-pr.webp)](stills/bank-01-pr.webp) | [![Meter visibility, 01, pr-note](stills/bank-01-pr-note.webp)](stills/bank-01-pr-note.webp) |
| [![Meter visibility, 02, main](stills/bank-02-main.webp)](stills/bank-02-main.webp) | [![Meter visibility, 02, pr](stills/bank-02-pr.webp)](stills/bank-02-pr.webp) | [![Meter visibility, 02, pr-note](stills/bank-02-pr-note.webp)](stills/bank-02-pr-note.webp) |
| [![Meter visibility, 03, main](stills/bank-03-main.webp)](stills/bank-03-main.webp) | [![Meter visibility, 03, pr](stills/bank-03-pr.webp)](stills/bank-03-pr.webp) | [![Meter visibility, 03, pr-note](stills/bank-03-pr-note.webp)](stills/bank-03-pr-note.webp) |
| [![Meter visibility, 04, main](stills/bank-04-main.webp)](stills/bank-04-main.webp) | [![Meter visibility, 04, pr](stills/bank-04-pr.webp)](stills/bank-04-pr.webp) | [![Meter visibility, 04, pr-note](stills/bank-04-pr-note.webp)](stills/bank-04-pr-note.webp) |
| [![Meter visibility, 05, main](stills/bank-05-main.webp)](stills/bank-05-main.webp) | [![Meter visibility, 05, pr](stills/bank-05-pr.webp)](stills/bank-05-pr.webp) | [![Meter visibility, 05, pr-note](stills/bank-05-pr-note.webp)](stills/bank-05-pr-note.webp) |

## 04 · Corner resize

[Play MP4 · 10.9 s](clips/resize.mp4)

![Corner resize demonstration](loops/resize.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Corner resize, 01, main](stills/resize-01-main.webp)](stills/resize-01-main.webp) | [![Corner resize, 01, pr](stills/resize-01-pr.webp)](stills/resize-01-pr.webp) | [![Corner resize, 01, pr-note](stills/resize-01-pr-note.webp)](stills/resize-01-pr-note.webp) |
| [![Corner resize, 02, main](stills/resize-02-main.webp)](stills/resize-02-main.webp) | [![Corner resize, 02, pr](stills/resize-02-pr.webp)](stills/resize-02-pr.webp) | [![Corner resize, 02, pr-note](stills/resize-02-pr-note.webp)](stills/resize-02-pr-note.webp) |
| [![Corner resize, 03, main](stills/resize-03-main.webp)](stills/resize-03-main.webp) | [![Corner resize, 03, pr](stills/resize-03-pr.webp)](stills/resize-03-pr.webp) | [![Corner resize, 03, pr-note](stills/resize-03-pr-note.webp)](stills/resize-03-pr-note.webp) |
| [![Corner resize, 04, main](stills/resize-04-main.webp)](stills/resize-04-main.webp) | [![Corner resize, 04, pr](stills/resize-04-pr.webp)](stills/resize-04-pr.webp) | [![Corner resize, 04, pr-note](stills/resize-04-pr-note.webp)](stills/resize-04-pr-note.webp) |
| [![Corner resize, 05, main](stills/resize-05-main.webp)](stills/resize-05-main.webp) | [![Corner resize, 05, pr](stills/resize-05-pr.webp)](stills/resize-05-pr.webp) | [![Corner resize, 05, pr-note](stills/resize-05-pr-note.webp)](stills/resize-05-pr-note.webp) |
| [![Corner resize, 06, main](stills/resize-06-main.webp)](stills/resize-06-main.webp) | [![Corner resize, 06, pr](stills/resize-06-pr.webp)](stills/resize-06-pr.webp) | [![Corner resize, 06, pr-note](stills/resize-06-pr-note.webp)](stills/resize-06-pr-note.webp) |

## 05 · Keyboard and dock

[Play MP4 · 13.6 s](clips/keys.mp4)

![Keyboard and dock demonstration](loops/keys.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Keyboard and dock, 01, main](stills/keys-01-main.webp)](stills/keys-01-main.webp) | [![Keyboard and dock, 01, pr](stills/keys-01-pr.webp)](stills/keys-01-pr.webp) | [![Keyboard and dock, 01, pr-note](stills/keys-01-pr-note.webp)](stills/keys-01-pr-note.webp) |
| [![Keyboard and dock, 02, main](stills/keys-02-main.webp)](stills/keys-02-main.webp) | [![Keyboard and dock, 02, pr](stills/keys-02-pr.webp)](stills/keys-02-pr.webp) | [![Keyboard and dock, 02, pr-note](stills/keys-02-pr-note.webp)](stills/keys-02-pr-note.webp) |
| [![Keyboard and dock, 03, main](stills/keys-03-main.webp)](stills/keys-03-main.webp) | [![Keyboard and dock, 03, pr](stills/keys-03-pr.webp)](stills/keys-03-pr.webp) | [![Keyboard and dock, 03, pr-note](stills/keys-03-pr-note.webp)](stills/keys-03-pr-note.webp) |
| [![Keyboard and dock, 04, main](stills/keys-04-main.webp)](stills/keys-04-main.webp) | [![Keyboard and dock, 04, pr](stills/keys-04-pr.webp)](stills/keys-04-pr.webp) | [![Keyboard and dock, 04, pr-note](stills/keys-04-pr-note.webp)](stills/keys-04-pr-note.webp) |
| [![Keyboard and dock, 05, main](stills/keys-05-main.webp)](stills/keys-05-main.webp) | [![Keyboard and dock, 05, pr](stills/keys-05-pr.webp)](stills/keys-05-pr.webp) | [![Keyboard and dock, 05, pr-note](stills/keys-05-pr-note.webp)](stills/keys-05-pr-note.webp) |
| [![Keyboard and dock, 06, main](stills/keys-06-main.webp)](stills/keys-06-main.webp) | [![Keyboard and dock, 06, pr](stills/keys-06-pr.webp)](stills/keys-06-pr.webp) | [![Keyboard and dock, 06, pr-note](stills/keys-06-pr-note.webp)](stills/keys-06-pr-note.webp) |

## 06 · Touch controls

[Play MP4 · 12.8 s](clips/phone.mp4)

![Touch controls demonstration](loops/phone.webp)

| 1.24.0 | This PR | Callout |
|---|---|---|
| [![Touch controls, 01, main](stills/phone-01-main.webp)](stills/phone-01-main.webp) | [![Touch controls, 01, pr](stills/phone-01-pr.webp)](stills/phone-01-pr.webp) | [![Touch controls, 01, pr-note](stills/phone-01-pr-note.webp)](stills/phone-01-pr-note.webp) |
| [![Touch controls, 02, main](stills/phone-02-main.webp)](stills/phone-02-main.webp) | [![Touch controls, 02, pr](stills/phone-02-pr.webp)](stills/phone-02-pr.webp) | [![Touch controls, 02, pr-note](stills/phone-02-pr-note.webp)](stills/phone-02-pr-note.webp) |
| [![Touch controls, 03, main](stills/phone-03-main.webp)](stills/phone-03-main.webp) | [![Touch controls, 03, pr](stills/phone-03-pr.webp)](stills/phone-03-pr.webp) | [![Touch controls, 03, pr-note](stills/phone-03-pr-note.webp)](stills/phone-03-pr-note.webp) |
| [![Touch controls, 04, main](stills/phone-04-main.webp)](stills/phone-04-main.webp) | [![Touch controls, 04, pr](stills/phone-04-pr.webp)](stills/phone-04-pr.webp) | [![Touch controls, 04, pr-note](stills/phone-04-pr-note.webp)](stills/phone-04-pr-note.webp) |
| [![Touch controls, 05, main](stills/phone-05-main.webp)](stills/phone-05-main.webp) | [![Touch controls, 05, pr](stills/phone-05-pr.webp)](stills/phone-05-pr.webp) | [![Touch controls, 05, pr-note](stills/phone-05-pr-note.webp)](stills/phone-05-pr-note.webp) |
| [![Touch controls, 06, main](stills/phone-06-main.webp)](stills/phone-06-main.webp) | [![Touch controls, 06, pr](stills/phone-06-pr.webp)](stills/phone-06-pr.webp) | [![Touch controls, 06, pr-note](stills/phone-06-pr-note.webp)](stills/phone-06-pr-note.webp) |
