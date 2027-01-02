# TheSquirts

What changes if the console comes before the sampler? Which filters leave headroom when you sweep both together? TheSquirts runs production DSP on deterministic stereo probes, records the response after each device and lets you replay a single trial. It stays outside the shipped simulator.

For a quick check, run `node --test tests/hardware.test.mjs`. The test compares each bank twice, first with its individual presets and then with all controls held fixed except the machine or room program. Different results establish that the selector changes the sound. They tell us nothing about how closely it matches a physical unit. See the notes on [tape](../../docs/audio/TAPE.md), [compression](../../docs/audio/GLUE.md), [conversion](../../docs/audio/CONVERTER.md) and [rooms](../../docs/audio/VINTAGE-ROOMS.md) for details.

## Run the release check

Every production build checks the 48 factory patches, the WaterfallMusic sound probes, a short speaker tape and silent effects before writing `dist/version.json`. Recording a release with `WATERFALL_RECORD_PACKAGE=1 npm run build` also runs the hardware switching tests, the full deep plan, pair validation, the offline map and blind listening exports before issuing a package receipt. A failure exits nonzero. Development servers and browser test builds skip this step.

Run the same lab independently with the commands below. The first command takes a few minutes. The second runs the shorter build checks, including the Music pre-delay checks at three sample rates.

```sh
npm run audio:release
npm run audio:release -- --fingerprint
```

Keep the printed directory with the build log. The default path is `.cache/TheSquirts/<version>/<build or standalone>/<attempt>`. Point `WATERFALL_SQUIRT_ARCHIVE` at durable storage outside the checkout for disposable build hosts. Each attempt gets a fresh directory. The recorded build captures the release stamp and Git revision in `run.json`. Only `passed.json` indicates a complete run. Inspect `failed.json` and the saved measurements after a failure. An interrupted run can have neither marker. Keep the raw JSONL for further analysis. The WAVs and reports stay out of `dist`.

The full run writes `ordinary-peaks.json` for stages above 0 dBFS outside the deliberate overload probe. Each entry includes the trial to replay, stage, sample peak and number of frames over full scale. These readings are taken before output protection. The Spectra browser check also replays both A80s, both Z-Planes and a deliberately hot tape chain through the fixed guard, with the master limiter bypassed and enabled. It measures the protected sample and true peaks separately.

### WaterfallMusic sound drift

Run `node --test tests/music-drift.test.mjs` to check Music alone. The release check renders the processors in this checkout. The Music host build (`npm run test:sdk:studio`) runs the same comparison against its newly installed packages before bundling the page. Tests use synthetic signals and the Music processing options in `gear.mjs`. They never play audio or require a plug-in. The original measurements come from `efafff7316`. Protocol 2 uses `01687e033` for six new wet room captures and four corrected pre-delay rows. Their analysis windows and filters now use the same rate as each render. It makes no claim of equivalence to other products.

Inspect `music.json` and `music-changes.json` in the reported attempt directory. The host build saves its comparison under `<archive>/<version>/installed/music-*` so the results survive removal of the temporary SDK installation. Each change identifies the probe and reading, the two values, signed difference and tolerance. A new or dropped case, an invalid number or a missing reading also fails the check.

| Signal | What to inspect |
| --- | --- |
| MISTBANK | Compare 0 and 19 ms pre-delay at 44.1, 48 and 96 kHz. Check 0, 1 and 100% early diffusion on both inputs, a rapid size reversal and a shelf edit. The long test captures 15 seconds at maximum late size and feedback. |
| Reverb, BLKH0LE, High Mist Inn and Cavern Clubhouse | Check the six algorithmic rooms, four gravity models, pitched return and geometric room. Compare the first 80 ms, final 100 ms, stereo balance and strongest reflections. |
| SPACEDUB | Check all 12 ME-201 positions at 143 ms, both springs and a switch out of spring-only at 200 ms. In the two clouds, set Regenerate to zero after two seconds. |
| EQ+ | Measure six frequencies from a quiet impulse for Spillway and Spillway EX with Lift and Cut both alone and together. Repeat on Tracking Four with both gain signs and the widest and tightest lower mids. |
| AUDIOWARMER and Avenue | Drive the one- and three-band paths through loud, quiet and returning bursts. Exercise all three Avenue styles in Stock and Next. Follow the sidechain at 33 Hz as the high-pass moves 25 → 48 → 25 Hz. |

All tests use 128-frame blocks and 48 kHz unless marked otherwise. First arrival uses an absolute threshold of 0.000001. Compare it separately from the first 1% of energy and peak frames. An absent event has frame −1. Timing and polarity are exact. Allow 0.05 dB at EQ frequencies, 0.4 dB in final windows and the long tail after two seconds, 0.2 dB for other levels and 0.01 for correlation. Levels below −130 dB in both captures are ignored. These are engineering tolerances. Passing leaves listening, untested settings, browser routing and longer tails open.

The six MISTBANK decay checks use a 0.25 left impulse into fully wet Lead in marble (5 s) and Lantern choir (9 s) at 44.1, 48 and 96 kHz. Leave motion and ducking at their factory settings. Sum stereo power from the first frame above −60 dB relative to the peak, with a power floor of 1e−12. Allow 1.5 ms drift to half energy and 0.25 percentage points in the energy share during the first 80 ms after arrival. The existing first80msDb window still starts at the input hit.

The 1 and 4 kHz probes filter each ear separately with a constant-peak bandpass (Q = √2). T30 fits the reverse-integrated energy from −5 to −35 dB and extrapolates to 60 dB. Allow 25 ms drift in each estimate. A missing fit fails the check. DSP Lab uses the same estimator for T20 (−5 to −25 dB) on each quiet stereo return and prints a dash for a missing fit. Both require at least ten observations 1 ms apart, R² ≥ 0.98, at most 2 dB of missing range and final 100 ms energy at least 15 dB below the end of the fit. Treat the short lab window as a screening tool for longer tails.

For an intentional retune, inspect the reported changes, replay the affected settings and listen blind at matched levels. Review the affected lines of `music.json` against `tests/the-squirts/music-reference.json`. Commit only approved changes with the DSP edit. Change the protocol version if units, stimuli or window definitions change. Builds never replace the reference.

### Wheel, effects and scene inputs

`jog.json` records the seed, frame counts, reverse motion and peak for each sample rate. The full pass runs 1,024 gestures per rate from 8 to 192 kHz. It compares each output sample with a second head running the same commands on swapped channels and split blocks. Separate history probes reconstruct the original samples after wrap, repeated steps, mute and return to live. At 44.1, 48 and 96 kHz they fill the real two-minute tape.

`passive.json` records idle peaks while controls move on each of the 48 models. The full pass uses sweeps and jumps at four rates. It also loads the shipped BLKH0LE worklet, tries the retired note automation on every preset with no input, and requires a response to an external impulse. The browser suite separately checks every mixer insert with a silent interval followed by a pulse, plus Echo with closed sends.

The full check runs the device and scene tests before the long rack run. These cover disconnected triggers, reconnects, live mixer settings reads and the original speaker controls. Up to three processes run these seven suites, subject to available CPU and memory. Set `CASCADE_TEST_WORKERS=1` for serial checks. Each suite leaves a `.tap` log in the attempt directory. The combined build log lists the suites in their original order. A failure stops new work and the rack run waits for all seven suites to pass. The browser checks for touch, volume, broadcasting and the mixer remain separate.

### Inspect a change

Compare `fingerprint.json` with the committed `reference.json`. The lab records changes beyond tolerance in `changes.json`. It also fails on missing or renamed devices, changed preset identities, missing readings and protocol mismatches. To compare with an earlier archive as well, add `--against /path/to/fingerprint.json`. That comparison is informational in `comparison.json` and the checked-in reference always gates the build.

For an intentional change, inspect the before and after measurements, rerun the affected signals and listen blind. Review the changed device lines in the same commit as the algorithm. Copy the reviewed `fingerprint.json` to `tests/the-squirts/reference.json` and run the full lab again. No command updates the reference automatically. A probe or units change requires a protocol version change and fresh review.

| Measurement at 48 kHz | Method | Allowed difference |
| --- | --- | --- |
| Peak and RMS | Seeded stereo blips, including the silent window | 0.5 dB |
| Side fraction and correlation | Side RMS / stereo RMS, normalized cross-power | 0.025 and 0.05 |
| Tail | RMS after both inputs end | 1 dB |
| Onset, attack and transient | Unit impulse, time to 10% of peak, square root of summed stereo mean power over the next 10 ms, peak | 0.25 ms and 0.75 dB for each level |
| Frequency response | Fundamental gain for eight octave-spaced, 0.25 peak tones from 93.75 Hz through 12 kHz | 1 dB per tone |
| Harmonic distortion | Root sum of squared harmonics 2–8 relative to the 375 Hz fundamental | 2 dB |
| Isolated echo and room returns | Wet RMS and first frame above 0.000001 | 0.5 dB and 0.25 ms |

The sine detector measures both channels in quadrature over 4,096 frames after warm-up. Noise and moving sidebands are excluded from the harmonic sum. Moving heads and dynamic processing can affect these readings. Two levels both below −85 dB are treated as equivalent. A missing fundamental or silent wet network still fails.

### Find combinations worth hearing

`discoveries.json` names up to three pairs per measurement with the greatest change in tail fraction, side fraction or crest factor (peak relative to RMS). Each record gives both trial numbers, the stronger order for that measurement, the reverse value and the blind trio number. The shortlist uses matched fixed-control stereo or mono trials at 48 kHz. It excludes overload, either stage above unity, very quiet outputs and repeated pairs. A short-window tail fraction includes late arrivals. It does not estimate decay time.

Listen to `masked/` first. Trios 01–24 are the regular set. Higher numbers reproduce the shortlisted input, seed and both device orders with additional time for tails. Save preferences and timestamps before opening `masked.key.json`. A wider image or sharper attack can be useful or distracting depending on the mix.

## Make a map

From the repository root with dependencies installed, choose fresh destinations. The tools refuse to overwrite a previous run.

```sh
mkdir -p .cache
node tests/the-squirts/run.mjs --suite deep --seed 1973 --out .cache/deep-1973.jsonl
node tests/the-squirts/map.mjs .cache/deep-1973.jsonl .cache/TheSquirts.html
```

Open the HTML file locally. It includes the data and works offline. Rows feed columns. The grid colors show peak output after the second processor. Select a cell or use arrow keys. Switch between ordinary probes and deliberate overload. The buttons show all seven trials, including the one used for that cell's color. **Reverse order** keeps the stimulus, control motion, sample rate and random seed fixed. Its label gives the change in output RMS that switching would produce. Identical-device pairs have two independent instances.

The displayed command replays an individual trial. Append `--out .cache/replay.jsonl` to store its rows. Replay from the same revision with the same suite and seed. Trial numbers can change if the plan changes. For example, trial 1 isolates the first sampler.

```sh
node tests/the-squirts/run.mjs --suite deep --seed 1973 --only 1 --out .cache/replay.jsonl
```

| Suite | Trials | What it exercises |
| --- | ---: | --- |
| quick | 56 | 48 solo blip runs plus two 48-device permutations, each forward and reversed, with and without an extra dry feed |
| survey | 464 | 48 solos, all eight long-chain permutations in those four variants and eight more probes on every device |
| deep | 16,592 | The survey plus all 2,304 ordered pairs under seven signals each, for 34,224 stage readings overall |

The deep run uses up to eight workers by default, including when recording a release. Set `CASCADE_TEST_WORKERS` to limit it across commands or pass `--jobs 1` to `run.mjs` for serial execution. The `--jobs` option takes 1 through 16 and respects both the CPU allocation and `CASCADE_TEST_WORKERS`. Quick and survey runs default to one worker. A single `--only` replay always runs in one process. The evidence file keeps plan order at every worker count.

The plan rotates through 32, 44.1, 48 and 96 kHz and stereo, left, right, mono and opposite-polarity input. It samples combinations across the plan. A single pair does not cover every possible combination. Blips stress transients, blooms exercise decay, a moving whistle exposes modulation and a continuous zipper carrier exposes switching artifacts. A logarithmic chirp, two impulses and a loud–quiet–loud overload step complete the pair probes. The survey also includes digital silence. During motion, controls either sweep out and back or jump every three 128-frame blocks. Each echo adds 450 ms to the short pair window to let slow heads speak. Use the longer solo or audition runs to judge tails.

## Read the evidence

`run.mjs` writes one JSON object per line. The header holds the format version, suite, seed, bank names and measurement columns. Each trial contains a chain of one-based bank entries, signal settings and one row per processor, in signal order. The footer holds the patch differences from the defaults and overall counts. Keep the file with the revision you ran. Without `--out` only the console summary is retained.

- **Peak, RMS and DC** are linear amplitudes. DC is the larger absolute channel mean. The offline map converts amplitudes to dBFS. `overFrames` counts frames with either channel above unity. A floating-point peak above one is a headroom warning. Check the actual output path before calling it clipping.
- **Step** is the largest sample change in either ear. `stepFrame` locates it. `first` is the first frame above 0.000001, or −1. Compare against the stimulus and account for group delay before attributing an edge to the algorithm.
- **Side** is the RMS of (L − R) / 2. Correlation is normalized channel cross-power, reported as zero if either side is silent. Inspect both before summing a wide tail to mono.
- **Tail** covers the time after the probe stops. `last20ms` checks the end of the window. Low, body and high use overlapping first-order bands at 180 Hz and 4 kHz. Residual compares each stage to its own input without aligning latency.
- **Failures** include nonfinite values, runaway peaks above 16, idle leakage above 0.0000001, and dead output on non-silent solo, pair or dry-fed runs. A serial stack can legitimately fall to zero after repeated filtering and quantization. The parallel variant adds 18% of the original dry stimulus at every later input so the remaining stages still get exercised.

The adapters restore the dry wire for the three processors that emit a difference signal. Echo and the six algorithmic room networks use 56% wet. Each stage owns its history. There is no interstage normalization, final limiter, browser mixer, external room EQ, speaker or sound card in this measurement. A passing run cannot establish perceptual quality, real-time performance or hardware accuracy.

## Find out what a device really does

The probes above show that a response changed. The deep test says what the device does. It sends every recording that ships with WaterfallSim and WaterfallMusic, 59 generated sounds and a set of test tones through each device from a fresh start and lists faults in plain words. Reading the recordings needs `ffmpeg`.

```sh
npm run audio:deep -- --out .cache/deep-devices
npm run audio:deep -- --out .cache/limiter --only limiter
npm run audio:deep -- --out .cache/music --music
```

The devices sound as in WaterfallSim. With `--music` they get the sound options that WaterfallMusic sets.

It covers the 48 machines, the four master limiter modes at one drive and ceiling, the limiter programs, RIPTIDE and UNDERTOW. `devices.jsonl` has one line of readings per device. `findings.txt` has the faults. A finding is a reason to look and listen. Noise, folding and offset can be part of a machine's character. The run ends with an error when a device crashes or makes a sample that is not a number.

```sh
node tests/the-squirts/report.mjs .cache/deep-devices .cache/results.html
```

This turns a full run into a page: every device and sound at a glance, then nine charts per device and its family side by side. It holds numbers only, no recordings. Add a device to the address to open on it, as in `results.html#warm/1`.

This page and the tour below are Lit elements in `page/`. They put together what the app already has: `graph-plot`, `column-chart`, `response-plot`, `row-table` and `choice-keys` from `src/ui/`. Change a chart there, so every app gets it. Only `heat-map` is their own, because no app uses it yet and the SDK exports only what one does. It can move to `src/ui/` when an app needs it. `page.mjs` packs a page and its data into one file.

| Signal | What it answers |
| --- | --- |
| ladder | gain and harmonics at 16 levels, at 100 Hz, 1 kHz and 6 kHz |
| pair | how far a bass note moves a treble note |
| fold | the worst false tone below a loud 5, 9 or 13 kHz note |
| jump | cut while a tone is loud, how far it dips past that, the release time, and the gain over time |
| bursts | how much cut is left after 1 to 256 ms of loud sound |
| spike | how many samples before and after a peak the gain moves |
| comb | response from 30 Hz to near half the rate |
| left, quarter, hush | crosstalk, peaks between samples, and noise with nothing playing |

The test also flips between the sounds, from 250 ms each down to 3 ms. It reports the peak while flipping, the gain of a loud and a quiet tone at each speed, and whether the same beat sounds the same two and a half seconds later as it does when nothing was flipped. Run only that part with `--flips`. It takes about a tenth of the time. `--tones` runs only the readings in the table, which takes about a minute.

```sh
npm run audio:deep -- --flips --out .cache/flips
```

## Take the tour

The tour plays all 427 sounds in one unbroken stream: each one raw, then bent eleven ways. The 368 recordings are drum hits, the takes, drum pads, held notes, breaks and loops of WaterfallMusic, water, weather, birds, readings, Apollo radio and rooms. Generated sounds that only imitate one of those stay out.

| Bend | What happens |
| --- | --- |
| wobble, dive, backwards | tape speed goes up and down, falls three octaves, or runs in reverse |
| chop | one slice repeats, from 100 ms down to 6 ms |
| ring, selfFm | multiplied by a rising tone, or shifted in time by its own shape |
| sweep, tremolo, spin | a sharp filter opens and closes, the level gates, the sound circles the head |
| surge, crush | jumps of up to 40 dB, or 4 kHz and about 4 bits |

```sh
npm run audio:deep -- --tour --out .cache/tour
node tests/the-squirts/listen-tour.mjs .cache/tour.html
node tests/the-squirts/listen-tour.mjs .cache/tour-warm.html --through warm/1
```

The first command measures. `tour.tsv` has the gain for every device, sound and bend. A device may not make a sample that is not a number, and the opening sound must come back at the level it has after silence. It plays eight times in a row: `comeback` in `devices.jsonl` is the first time, `settled` the last, about five seconds later. `gone` counts the times when nothing came out. GLUE and AUDIOWARMER may be up to 3 dB off at first, because their level matching remembers the last sound through a rest. At the end nobody may be, and nobody may stay silent. A stop that falls silent is played again by itself, after a rest. If it can be heard then, something broke on the way. Only one whisper through the TB-303 may differ, by less than 25 dB, because its envelope opens further after a rest. The other two write a page to listen to, dry or through one device. Press any cell to play from there. The page contains the recordings, so keep it out of the repository.

`recordings.mjs` finds the recordings by folder, so new ones join by themselves. It unpacks those of WaterfallMusic with the app's own code. `sounds.mjs` computes the rest. `node --test tests/squirts-exact.test.mjs` proves each reading on a box whose answer is known on paper. Change a reading only together with its proof. `tests/squirts-pages.test.mjs` opens both pages.

## Judge blind

```sh
node tests/the-squirts/masks.mjs .cache/masked 1973
```

This creates 24 dry/X/Y trios in 48 kHz, 16-bit stereo. Give listeners only the WAV directory. Keep the adjacent `masked.key.json` private until votes and timestamps are recorded. The first 21 trios compare devices within a family. The last three reverse a seven-device chain. Order is randomized by seed.

The key includes untreated measurements, endpoint warnings, audition gains and identities. Each trio uses a common RMS target with sample peaks at or below 0.7. Only the listening copies get an 80 ms fade. Time effects get 5.5 seconds. Listen at a comfortable level, check attacks and releases, and repeat in mono. A preference at one setting is a reason to investigate. Repeat a suspected glitch with static controls, another rate and the raw output before editing DSP.
