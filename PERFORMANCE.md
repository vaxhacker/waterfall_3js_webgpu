# Frame timing and Showcase performance

For a first test, use **High**, **Auto** resolution and **Performance → Quality lock → 60 FPS** on a 60 Hz or faster display. Open **Show monitor**, leave the tab visible and reproduce the slowdown. Choose **Download trace** immediately after the next stall. The download stays on your device.

The reported Firefox pattern of smooth playback, roughly 10 FPS and then no visible frames still needs a run on the affected hardware. We can distinguish several ways it can happen. Browser submission timing alone cannot establish which frames appeared on screen.

## Reading the monitor

The graph runs left to right over eight seconds. Each column keeps the longest interval between submissions in that slice of time. The dashed line is 16.7 ms, the budget at 60 FPS. A 30 FPS budget is 33.3 ms. Gaps of 100 ms or more reach the red ceiling. **Max gap** retains the full value. Amber ticks mark callbacks which encountered a full queue.

**FPS** counts submissions in the last second. The mean interval and **1% low** use completed intervals in the graph window. The counter can reach zero before a long interval ends. **Waiting** reports elapsed time since the previous submission after half a second. A blocked main thread can also freeze the monitor itself. Check the trace after recovery.

| What repeats in the trace | What to examine next |
| --- | --- |
| `callbackMs` approaches 100 ms with short CPU draws and few queue skips | Animation callbacks are sparse. Compare a visible, focused tab at the same refresh rate in a second browser. Check a browser performance recording for main-thread work outside the render callback. |
| `cpuMs` spikes just before a slow callback | Inspect the scene, output dimensions and phase. Compare first entry, a repeat and a steady shot. Geometry generation, uploads, resizing and synchronous driver calls can all appear here. |
| Regular callbacks, rising **Queue full**, and several notifications arriving together | Check `atMs + completionMs` for batches and compare with sampled `gpuMs`. Queue latency includes earlier work and delayed promise delivery. The queue limit protects the browser if progress stops. |
| Regular callbacks and **Paced** skips while the queue has room | The renderer waited for its next submission deadline. Compare the GPU samples and the frame budget. A display running faster than the scene can render will have some paced skips. |
| Long GPU samples, especially at high resolution or during a blend | Repeat at 1080p with the same quality and camera. Compare the same scene without a morph. A blend renders two scenes, and the timer covers only the active renderer. |

Version 1.0.1 lets the [frame pacer](src/sim/frame-pacing.ts) submit between batched queue notifications. Its adaptive limit is at most 18 outstanding submissions, or two during startup and on software adapters. The [pacing tests](tests/pacing.test.mjs) model delayed and missing notifications with and without timestamps. The [trace tests](tests/frame-log.test.mjs) replay 100 FPS, 10 FPS, a full queue with zero submissions, then recovery. These are synthetic checks. They do not measure a graphics card.

## Getting High to run smoothly

1. Check the adapter label. **Software adapter** means rasterization is using a CPU path. **GPU unavailable** in the timing row means the browser did not provide timestamp queries. These are independent.
2. Compare **High** at fixed **1080p** and **4K** in the same scene at the same aspect ratio. The latter has four times as many pixels. With reflections enabled, [High](src/gpu/renderer.ts) uses a half-width, half-height reflection and a 256² wave grid. At 4K, Ultra uses a full-resolution reflection and a 512² grid.
3. For interactive viewing, try Auto with a target the display supports. The [resolution governor](src/sim/performance.ts) can scale Auto dimensions and budget a smaller incoming image for the next blend. Fixed output dimensions stay fixed. Actual FPS depends on the scene, browser and hardware.
4. If only transitions stutter, compare a longer hold and a cut against a morph. A longer hold gives the worker and staged vertex uploads more time. A cut avoids rendering both worlds together.
5. For a browser comparison, keep the monitor enabled in both runs. Use the same scene, quality, camera, dimensions, output range and refresh rate. Capture several repeats after assets finish loading. Compare p95 and maximum gaps alongside averages.

## What the files contain

**Download trace** saves up to the last 4,096 monitored main-canvas callbacks, about 34 seconds at 120 Hz. The summary covers that buffer. Hiding the monitor or starting a scored test clears its live history. A paused simulation, a hidden tab or a menu that suspends drawing breaks the timing interval. Gallery previews have their own render loop.

| Trace field | Definition |
| --- | --- |
| `atMs`, `kind` | Monotonic page time after the draw submitted, or at a skipped callback. Kinds are `submit`, `queue` and `paced`. |
| `callbackMs`, `frameMs` | Time between monitored callback entries, and between successive submitted draws, respectively. |
| `pending`, `limit` | Outstanding submissions awaiting notifications and the active limit when deciding whether to draw. |
| `cpuMs` | Wall time from callback entry through simulation, command encoding and submission. It can include waits in the browser or driver. |
| `completionMs` | Time from draw submission to the queue completion handler. Add this to `atMs` to locate the notification. |
| `gpuMs` | Optional asynchronous timestamp sample from the first reflection or opaque pass through the active renderer's output pass. Earlier simulation and shadow work, the other renderer and compositor presentation are outside the interval. |
| `scene`, `phase`, `quality`, `width`, `height` | Zero-based preset index, preparation or blend state, detail setting and actual output dimensions for each submitted draw. |

The monitor attempts a GPU sample every fifth draw when timestamp queries are available. A busy readback or a pending result can leave a sample absent. Missing measurements produce a null summary. The distribution fields give the count, arithmetic mean, nearest-rank 95th percentile and maximum in milliseconds.

**Download results** keeps the Waterfall Sim v1 score. Each of three fixed SDR scenes warms up for 2.5 seconds and measures eight seconds. Its `frames` array uses the browser animation timestamps of submitted frames. The score averages 80% average FPS and 20% slowest-one-percent FPS across scenes, normalized to 1,000 points at 60 FPS. Wall-clock diagnostics are separate and do not enter the score. **Quick check** uses Low at 320 × 180 and has no score.

## Showcase study

Two saved [Chrome Showcase profiles](tests/showcase.mjs) used SwiftShader, a reduced canvas, shortened holds and two laps each. Each file contains 106 draws including 12 morph starts. The table adds the measured tour-advance and stage-draw sections. The partner constructor is nested in those sections. Adding it again would double count. These elapsed CPU times exclude much of the rest of the frame, asynchronous GPU work and presentation.

| CPU measurement | Before staging | With staging |
| --- | ---: | ---: |
| First draw of each lap, mean | 594.15 ms | 608.85 ms |
| First morph start of each lap, mean | 575.10 ms | 16.45 ms |
| Other ten morph starts, mean | 486.36 ms | 0.82 ms |
| All 12 morph starts, maximum | 592.0 ms | 32.1 ms |
| Later hold frames, maximum | 0.7 ms | 51.6 ms |
| All draws, median | 0.4 ms | 0.6 ms |
| All draws, p95 | 558.2 ms | 17.1 ms |
| Draws over 16.67 ms | 16 of 106 | 6 of 106 |

[Preparing the next stage](src/gpu/stage.ts) during the hold moved work away from the transition. The two initial draws still took 567.6 and 650.1 ms, accounting for 82% of the summed measured sections in the staged profile. That is why opening **Tours** from a free stage now asks the existing landscape worker to prepare the first Showcase cue. Playback starts immediately when requested. Pressing **F** directly or choosing Showcase before preparation finishes can still take the cold path.

An isolated Node 20.20.0 run on the current sources measured **Grand Canyon · The Lost Spillway** after one warmup. In five fresh-cache pairs, the median synchronous geometry build took **539.259 ms** and a cache hit took **0.055 ms**. The vertex array alone occupied 76,157,376 bytes. A cache hit still needs GPU uploads and drawing. The lookup measurement cannot predict the end-to-end gain from opening Tours.

## Startup and previews

The [earlier startup measurements](README.md#measurements-during-development) used Chrome 154 with SwiftShader at 384 × 216. Those single runs preceded the current scene set. First submission moved from 1,049 to 1,107 ms. The first queue completion moved from 13,577 to 11,731 ms and the first twelve material layers from 84,216 to 45,218 ms. Detailed assets finished earlier while initial submission was slightly slower.

The [desktop test](tests/performance-trace.mjs) measures from clicking **Live tiles** to observing the attached preview canvas and to its first queue notification. The first number includes the 360 ms debounce, setup and browser scheduling. The second includes raster work and notification delay. A previous gallery hover measurement timed only Lit and layout.

## Reproducing the study

| Command | Scope |
| --- | --- |
| `node tests/pacing.test.mjs` | Deterministic pacing and trace checks |
| `npm run play -- --test --startup` | Cold startup, material readiness, mesh requests and queue notifications |
| `npm run play -- --test --desktop` | Live tile response and rotation |
| `npm run play -- --test --benchmark` | Unscored course, score download, scene restoration and trace download |
| `npm run play -- --test --showcase` | Two compressed laps with direct entry |
| `npm run play -- --test --showcase --prewarm` | First lap after waiting for Tours preparation, second lap with direct entry |
| `node tests/performance-study.mjs .cache/showcase-profile.json .cache/showcase-prewarm.json` | Summarize the two generated files and measure opening geometry. Omit both paths to run the geometry check alone. |

These browser tests explicitly request SwiftShader. For sustained hardware results, use the in-app monitor and scored courses in the actual browsers and report the adapter, browser version and display refresh rate.
