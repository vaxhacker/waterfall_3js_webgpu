# Four stereo send experiment

The release processor keeps its existing JavaScript mix and SIMD peak limiter. This experiment replaces only the sum of the four post-fader tracks into Dry and sends A and B, in a private build of the same AudioWorklet. No studio routing changes are required.

From a checkout with the locked development dependencies, WABT 1.0.39 and Chromium, run the following on a permitted test machine. Set WAT2WASM and CHROMIUM to executable paths if needed.

    node tools/mixer-wasm/bench.mjs --check
    node tools/mixer-wasm/bench.mjs > four-results.json

The first command checks 768 blocks each of modern and vintage playback against the original mix. Every send and dry sample is compared before effects, along with both stages of each gain, the targets and heard flags, meter messages and both final output channels. The deterministic input covers silence, one moving strip, rapid reversals, a partially settled glide, signed zero, a blank replacement cassette, head scrub, rewind and moving the Master during Stutter. A missing processor, short trace, nonfinite sample or difference fails the run.

The second command adds four paired 1,536-block offline measurements per mode in ABBA ABBA order and two live virtual-output runs per mode. The browser stays offline. A real audio device is never needed. Live results require valid playback counters spanning 80 to 120 percent of elapsed time and no increase in either underrun count or lost duration. Missing counters are reported as null and fail the live check. The wall time includes completion delivery. Optional blockMs contains p50, p95, p99 and maximum callback times after warmup, only when the worklet exposes a timer.

Every run checks the meter shape, finite values and report count. Expect 69 reports in each correctness trace and 139 in each timed run. The two tape changes reset the report clock. In timed runs, signal records the largest absolute sample seen in each ear across every 32nd output block. Both ears must show activity. This sparse check detects a silent run. Only the correctness trace checks every sample. Invalid raw playback counters cannot qualify a virtual run. A missing, backwards or entirely zero-duration worklet clock leaves blockMs null.

The module owns one fixed 64 KiB page per processor. Each 128-frame block at 48 kHz uses one synchronous call with no extra render block. A settled strip processes adjacent samples in pairs. A moving strip instead processes the two ears at one time, advances both gain stages and checks both residuals. Both paths preserve the original order of accumulation and round to f32 after each source. Cassette changes replace the strips, so the harness rebinds all fourteen planes and eight glide references on each load.

These measurements cannot establish pointer responsiveness or physical output latency. For a production decision, check both modes on target browsers and hardware under load, including the worst callback times against the 2.67 ms render interval. Keep the existing implementation if coverage is missing, sound differs, or tail times regress.
