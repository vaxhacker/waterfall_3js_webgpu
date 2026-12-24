# Into K-Space under load

A player reported the sound dropping out during a long listen and returning on a click. Two different things can sound like that. The patch can stop producing samples, or the browser can fail to deliver a full buffer. This test checks both.

## Listening and recovery

The browser plays the shipped patch in a fresh profile. A silent AudioWorklet tap observes the master output sample by sample. It records the longest run below −120 dBFS and the peak. Dropped samples at the device come from [browser playback stats](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/playbackStats) when available. A missing reading stays unknown. Separately, the test watches for an unexpected context replacement or a stopped audio clock.

Each long cycle plays continuously, simulates a hidden document with a throttled event loop, returns to the foreground, forces the context to suspend, checks automatic recovery, plays a Bitshift transition, and jumps back to Into K-Space. Node counts and heap size are sampled after releasing the outgoing deck. Forced collections make retained memory easier to compare, and introduce some load of their own.

In one isolated 24 ms control run, the probe recorded 417.75 seconds over seven cycles at 48 kHz. No silence or missed playback was reported. The heap read 16.3 to 16.7 MiB. The test saw 549 to 569 nodes and 55 to 61 oscillator or buffer sources at cycle boundaries.

A second run requested 900 seconds with two logical processors reported to the browser and 48 ms base latency. Completing the final cycle brought the measured output to 955.50 seconds, including 16 recoveries. The graph had no silent run. Other tests shared the machine. Chrome reported 15 underruns totaling 720 ms. After collection, heap use stayed between 16.3 and 16.9 MiB. The 16 samples showed 546 to 575 nodes and 54 to 63 active sources. These two long runs had different background loads, so use the paired runs below for comparison.

## Under CPU contention

Each of four runs paired the sound test with the window study in separate Chrome processes under the same two-logical-CPU test restriction. We took alternating buffer lengths in ABBA order. Chrome on Linux used software rendering and reported base latency equal to the requested buffer in these runs. The requested duration was 75 seconds. Each completed three cycles, about 85.5 seconds of probed output. The main graph never generated a silent interval, including in the worst run.

| Run | Buffer | Underruns | Missed playback | Peak amplitude |
| --- | ---: | ---: | ---: | ---: |
| 1 | 24 ms | 39 | 936 ms | 0.218 |
| 2 | 48 ms | 10 | 480 ms | 0.213 |
| 3 | 48 ms | 4 | 192 ms | 0.218 |
| 4 | 24 ms | 62 | 1,488 ms | 0.217 |

Compare [time lost](https://developer.mozilla.org/en-US/docs/Web/API/AudioPlaybackStats/underrunDuration) because a single missed 48 ms buffer costs twice as much as a missed 24 ms one. At equal listening time the totals were **2,424 ms and 672 ms**. That is 72% less missed time in this small stress test. There were still glitches. These measurements do not identify what happened on an individual listener’s machine.

The simulator requests **48 ms** for output on a browser reporting one to four logical processors. The two-CPU result motivated that conservative threshold. Four is a policy choice, and hardware concurrency is an imperfect proxy for spare CPU. Other machines and browsers without a usable count keep 24 ms. [The browser decides the actual buffer size](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/AudioContext). The longer buffer trades an extra 24 ms of output delay for headroom. It leaves the input context, pulse clock, recording rate and visual profile alone.

## Windows sharing those CPUs

The graphics workload is an instrumented UI harness at 1440 × 900. These values are medians across the four runs. UI times measure a requested update through forced layout. Frame intervals also include browser painting, compositing and contention. See the [stacked window study](STUDIO-WINDOW-PERFORMANCE-15.md) for the reference scene and measuring method.

| View | Median UI time | 95th percentile UI time | 95th percentile frame interval |
| --- | ---: | ---: | ---: |
| No windows | 1.20 ms | 2.85 ms | 16.75 ms |
| Agate hover preview | 1.50 ms | 5.90 ms | 58.40 ms |
| Agate open | 1.70 ms | 5.80 ms | 75.00 ms |
| Agate folded | 1.30 ms | 4.05 ms | 16.70 ms |
| Three instrument windows | 1.50 ms | 5.25 ms | 58.30 ms |
| Three plus Master | 1.40 ms | 5.40 ms | 83.25 ms |
| All folded | 1.35 ms | 4.90 ms | 25.05 ms |
| Live stack at 76% opacity, 44 px blur | 5.45 ms | 11.75 ms | 125.05 ms |
| Same opacity, blur off | 3.95 ms | 8.45 ms | 83.45 ms |
| Opaque stack, 44 px blur setting | 3.95 ms | 7.25 ms | 83.40 ms |

Folding an idle window helps. On this software compositor, reducing backdrop blur also helps, but it leaves a large amount of work. None of these numbers represents waterfall frame rate on a discrete GPU.

## Repeat

Run the first command for a long recovery check. For a stress comparison, run the last two commands together in separate terminals on Linux, then repeat with `--reported-cpus=2`. Alternate the order for a second pass. `--two-cores` restricts available CPUs for the test. `--reported-cpus` overrides the count reported to the simulated player in the test browser only. Confirm the printed `baseMs` and `sampleRate` before comparing results.

```sh
npm run play -- --test --background --audio-soak --seconds=900
npm run play -- --test --background --two-cores --audio-soak --seconds=75 --reported-cpus=8
npm run play -- --test --background --two-cores --window-performance
```

[Probe](../../tests/playback-soak.mjs) · [Interruption test](../../tests/audio-lifecycle.mjs) · [Buffer choice](../../src/sim/audio-playback.ts) · [Preview 17](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PREVIEW-17.md)
