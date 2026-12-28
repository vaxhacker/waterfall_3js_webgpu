# TheSquirts

What changes if the console comes before the sampler? Which filters leave headroom when you sweep both together? TheSquirts runs production DSP on deterministic stereo probes, records the response after each device and lets you replay a single trial. It stays outside the shipped simulator.

For a quick check, run `node --test tests/hardware.test.mjs`. The test compares each bank twice, first with its individual presets and then with all controls held fixed except the machine or room program. Different results establish that the selector changes the sound. They tell us nothing about how closely it matches a physical unit. See the [hardware notes](../../docs/audio/HARDWARE.md) for the behaviors and sources behind each model.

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
| quick | 50 | 42 solo blip runs plus two 42-device permutations, each forward and reversed, with and without an extra dry feed |
| survey | 410 | 42 solos, all eight long-chain permutations in those four variants and eight more probes on every device |
| deep | 12,758 | The survey plus all 1,764 ordered pairs under seven signals each, for 26,418 stage readings overall |

The plan rotates through 32, 44.1, 48 and 96 kHz and stereo, left, right, mono and opposite-polarity input. It samples combinations across the plan. A single pair does not cover every possible combination. Blips stress transients, blooms exercise decay, a moving whistle exposes modulation and a continuous zipper carrier exposes switching artifacts. A logarithmic chirp, two impulses and a loud–quiet–loud overload step complete the pair probes. The survey also includes digital silence. During motion, controls either sweep out and back or jump every three 128-frame blocks. Each echo adds 450 ms to the short pair window to let slow heads speak. Use the longer solo or audition runs to judge tails.

## Read the evidence

`run.mjs` writes one JSON object per line. The header holds the format version, suite, seed, bank names and measurement columns. Each trial contains a chain of one-based bank entries, signal settings and one row per processor, in signal order. The footer holds the patch differences from the defaults and overall counts. Keep the file with the revision you ran. Without `--out` only the console summary is retained.

- **Peak, RMS and DC** are linear amplitudes. DC is the larger absolute channel mean. The offline map converts amplitudes to dBFS. `overFrames` counts frames with either channel above unity. A floating-point peak above one is a headroom warning. Check the actual output path before calling it clipping.
- **Step** is the largest sample change in either ear. `stepFrame` locates it. `first` is the first frame above 0.000001, or −1. Compare against the stimulus and account for group delay before attributing an edge to the algorithm.
- **Side** is the RMS of (L − R) / 2. Correlation is normalized channel cross-power, reported as zero if either side is silent. Inspect both before summing a wide tail to mono.
- **Tail** covers the time after the probe stops. `last20ms` checks the end of the window. Low, body and high use overlapping first-order bands at 180 Hz and 4 kHz. Residual compares each stage to its own input without aligning latency.
- **Failures** include nonfinite values, runaway peaks above 16, idle leakage above 0.0000001, and dead output on non-silent solo or dry-fed runs. A serial stack can legitimately fall to zero after repeated filtering and quantization. The parallel variant adds 18% of the original dry stimulus at every later input so the remaining stages still get exercised.

The adapters restore the dry wire for the three processors that emit a difference signal. Echo and the six algorithmic room networks use 56% wet. Each stage owns its history. There is no interstage normalization, final limiter, browser mixer, external room EQ, speaker or sound card in this measurement. A passing run cannot establish perceptual quality, real-time performance or hardware accuracy.

## Judge blind

```sh
node tests/the-squirts/masks.mjs .cache/masked 1973
```

This creates 24 dry/X/Y trios in 48 kHz, 16-bit stereo. Give listeners only the WAV directory. Keep the adjacent `masked.key.json` private until votes and timestamps are recorded. The first 21 trios compare devices within a family. The last three reverse a seven-device chain. Order is randomized by seed.

The key includes untreated measurements, endpoint warnings, audition gains and identities. Each trio uses a common RMS target with sample peaks at or below 0.7. Only the listening copies get an 80 ms fade. Time effects get 5.5 seconds. Listen at a comfortable level, check attacks and releases, and repeat in mono. A preference at one setting is a reason to investigate. Repeat a suspected glitch with static controls, another rate and the raw output before editing DSP.
