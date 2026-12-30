# Phosphor on an RTX 3060

30 December 2026 UTC · Standalone SDK consumer · headless Linux Chrome 159.0.8154.112 · NVIDIA 580.173.02 · 12 GiB

Start with **Split geode** and **Ricochet** at 92% Strength. Set **Performance → Graphics → Resolution** to 4K. Listen for two different bass strikes and watch the smaller images inherit the first one's direction. For the most expensive combination that held 60 fps in this test, try **Double helix** with **Julia glass**. That look adds a second fractal pass over the woven field.

## What the application submitted

These short, display-paced runs measured the standalone build before integration with the examples launcher and WaterfallScript. The last two rows use the earlier control build. The packaged PR build has not been timed on this GPU. FPS includes a readback at the end of each timed window. The p95 columns show the 95th percentile interval between frame submissions, in milliseconds. For 60 Hz, one interval is 16.67 ms. Smaller intervals are better.

| Build and look        | HD fps | 4K fps | 8K fps | HD p95 | 4K p95 | 8K p95 |
| --------------------- | -----: | -----: | -----: | -----: | -----: | -----: |
| Nova engine           |   59.9 |   59.9 |   59.9 |   17.0 |   17.0 |   16.9 |
| Glass loom            |   59.9 |   59.9 |   59.9 |   16.9 |   17.0 |   16.9 |
| Velvet rift           |   59.9 |   59.9 |   59.9 |   16.9 |   16.9 |   16.9 |
| Double helix          |   60.1 |   59.9 |   60.0 |   16.9 |   17.0 |   17.0 |
| Split geode           |   59.9 |   59.9 |   59.9 |   17.0 |   17.0 |   17.0 |
| Flux spiral           |   58.8 |   46.5 |   19.8 |   18.3 |   21.9 |   53.7 |
| Ghost signal          |   12.6 |    5.2 |    3.7 |   92.7 |  302.4 |  312.8 |
| Previous Flux spiral  |   43.4 |   43.4 |   19.7 |   24.2 |   23.9 |   56.1 |
| Previous Ghost signal |    5.0 |    2.0 |    2.0 |  204.8 |  535.3 |  503.0 |

HD means 1920 × 1080. The 4K and 8K backing stores were 3840 × 2160 and 7680 × 4320. At 8K the new looks evolve a 3840 × 2160 field, then compute full-size lighting and color. Double helix also evaluates a full-size fractal. The stage ran in a 1280 × 720 viewport. The measurement covers the application and its GPU work through submission and a final readable frame. Physical scanout, video capture, streaming, long thermal runs and a real listener's tab remain untested.

## Where the time went

The table shows the median and 95th percentile of the **sum of timed WebGL operations per frame**, in milliseconds. The timer surrounds each draw, mipmap generation and orbital history copy. It excludes JavaScript, Canvas drawing, uploads, synchronizing with the compositor and CPU pixel effects. The numbers cannot simply be subtracted from the frame interval because work can overlap. All 9,534 WebGL timer queries returned usable results across 3,096 frames.

| Look         | HD median | HD p95 | 4K median | 4K p95 | 8K median | 8K p95 |
| ------------ | --------: | -----: | --------: | -----: | --------: | -----: |
| Nova engine  |      1.31 |   1.51 |      2.29 |   4.13 |      3.00 |   3.16 |
| Glass loom   |      1.54 |   2.32 |      2.34 |   3.95 |      3.05 |   3.32 |
| Velvet rift  |      1.91 |   2.04 |      3.54 |   3.64 |      3.19 |   3.41 |
| Double helix |      2.81 |   2.96 |      3.93 |   4.10 |      5.58 |   5.79 |
| Split geode  |      1.52 |   1.64 |      3.34 |   3.57 |      3.09 |   3.24 |
| Flux spiral  |      1.32 |   2.14 |      2.44 |   3.27 |     11.55 |  14.23 |
| Ghost signal |      3.62 |   4.44 |      7.79 |  10.55 |      7.90 |  11.88 |

- **Double helix** at 8K used a median 0.71 ms on the moving field, 0.11 ms on mipmaps, 0.95 ms on display shading, 3.29 ms on the orbit and 0.52 ms on its history copy. The card averaged 54% busy, 119 W and 1,945 MHz across five samples in this window. Clock changes help explain why some 8K GPU readings are close to their 4K equivalents. Treat whole-card samples as context.
- **Flux spiral** still draws many curves in Canvas. Reducing subdivisions at smaller projected radii helped at HD. At 8K the full geometry remains and 94% of intervals exceeded 33.33 ms. The 14.23 ms p95 on the measured GPU work alone leaves little time at 60 Hz.
- **Ghost signal** combines the orbit, Bash, analog rack and Toaster. At 4K the median frame interval was 153.5 ms while the measured GPU operations used 7.79 ms. In the earlier uncapped test the old version spent 72.9 ms per 4K submission in getImageData alone, including waits. The new budget shrinks only the wet effects. Their last measured 4K raster fell from 1280 × 720 to 304 × 171. This trades detail for speed. Ghost still missed 30 fps on every measured interval. The slowest control has only six frames, so its tail statistics are especially uncertain.

## What to change next

1. Remove the round trip through JavaScript pixels for the common displacement returns. A 49 × 37 mesh of two floats per vertex costs 14,504 bytes to upload. Keep the image and history on the same device. Thirteen looks in the 43-look review use only this kind of CPU insert. The public Studio VideoEffects pass already handles the mixer. An optional displacement texture plus independent Bash and rack passes would let clients keep the full chain on the GPU. Compare with the existing public example in `examples/video` before adding another path.
2. Preserve the output size while treating the orbit and lighting budgets independently. Test one shared context for the two stages in Double helix and Solar corona. Measure both elapsed GPU time and full-frame intervals with live video before choosing that architecture.
3. Give each sound an independent visual role. Ricochet uses Sens0R strike strength and timing. The next useful input is stereo spectral detail for local gaps in the strands. A filter bank is unnecessary for this experiment because the SDK already exposes stereoLines. Test equal-RMS notes at different frequencies.

## Reproduce

Use the installed browser and project dependencies. Run these on a Linux hardware host with NVIDIA EGL. The offline harness starts a fresh muted browser. The only audio source is the example's bundled demo. Headless GPU setup follows [Chrome's hardware verification guidance](https://developer.chrome.com/blog/supercharge-web-ai-testing). This machine exposed the device through ANGLE OpenGL ES. The Vulkan browser configurations failed the capability probe. Software results were rejected.

```sh
node tests/sdk-phosphor-timing.mjs .cache/sdk/phosphor.html > timers.jsonl
node tests/sdk-phosphor-timing.mjs before.html --controls >> timers.jsonl
```

Each case seeks to 3 seconds, warms for 1.4 seconds and records for at least 2.65 seconds. All use Julia glass at 92% except Split geode, which uses Ricochet at 92%. The harness closes the editor, checks the backing store and renderer, reads the stage before and after, and rejects missing light, browser errors and a paused player. The timer extension is [EXT_disjoint_timer_query_webgl2](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query). Only complete, available query sets without a disjoint flag count. Fresh runs may differ with driver, CPU, Chrome and thermal state. One paced run per combination gives a diagnosis, not a long-run guarantee.

An earlier **uncapped** sweep covered 24 cases on the previous and intermediate builds. Chrome sometimes accepted thousands of submissions and then took over nine seconds to drain. I stopped the repeat after one full sweep to use the same rental for paced GPU queries. Use that first sweep for call costs and queue behavior only. Discard the interrupted repeat. Its script is `tests/sdk-phosphor-bench.mjs`. The headline tables use the separate, completed paced test.

These SHA-256 checksums identify the local HTML builds used for the measurements.

| Build               | SHA-256                                                            |
| ------------------- | ------------------------------------------------------------------ |
| Previous control    | `1e1c98550ce45905cc8ddae021a0b5ae8bb645ef39934f557aabc5aaa10be93b` |
| Intermediate        | `f61dd9c256a9d2160517fe7f2dff7823e5e6f17b7faf993f3fae243c1b4dff1b` |
| Measured standalone | `668fc805879f2ca2973fd41e2445582aa06cd74eca49b54e1346f50d2d07b4e5` |
