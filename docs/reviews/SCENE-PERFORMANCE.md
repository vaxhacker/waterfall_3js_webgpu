# Scene changes and A/B rendering

A cold cut, an active blend and a slow steady scene have different costs. In the public 1.1.2 code a cold Rain on the Desktop landscape took **163.7 ms** of synchronous CPU work in this test. An immediate cache hit took **0.061 ms**. During a sustained blend the same two scenes kept submitting roughly **9.3 million terrain vertices per frame**, even after both landscapes were ready.

The measurements below cover source versions of 1.1.2, an isolated 1.1.3 candidate with the scene and texture handoff fixes, and a 1.2 development snapshot. The candidates include different scene content. These measurements separate CPU preparation, worker scheduling and WebGPU command counts. They cannot establish the affected browser's displayed FPS or explain a sustained 10 FPS by themselves.

## Survey of all 400 presets and 52 tours

| Count | 1.1.2 | 1.1.3 candidate | 1.2 snapshot |
| --- | ---: | ---: | ---: |
| Unique landscape cache keys | 355 | 362 | 373 |
| Adjacent presets with different keys, including wrap | 391 | 391 | 396 |
| Foliage off | 219 | 219 | 218 |
| Foliage on, hemp density zero | 102 | 102 | 102 |
| Scenes with active props | 94 | 94 | 107 |
| Scenes with generated prop geometry | 31 | 31 | 33 |
| Authored exits / morphs | 357 / 291 | 357 / 291 | 357 / 291 |
| Morph exits that change the outgoing mesh at midpoint | 14 | 12 | 12 |
| Zero-hold exits to another mesh | 6 | 6 | 6 |

The [survey](../../tests/scene-performance.mjs) evaluates settings and a halfway interpolation for each pair. It does not render 400 scenes. Interpolated vines and mud flats can change a landscape key mid-transition. In 1.2 the [stage](../../packages/waterfall-core/src/gpu/stage.ts) prepares the destination first and can then request the outgoing variant. For a cue with no hold, the player starts the following landscape during the preceding transition. A direct jump, missing worker or very short transition can still reach the synchronous fallback.

## Cold preparation

Node 20.20.0, low scheduling priority, median of three passes in fixed order. Each pass used a fresh 160 MiB CPU cache. Times include a synchronous terrain build, an immediate repeat lookup and a separate miniature build. Values in each cell follow **1.1.2 / 1.1.3 candidate / 1.2 snapshot**. Low sample counts and scheduling variation limit comparisons of small timing differences.

| Scene | Full build, ms | Miniature, ms | Vertex payload, MiB |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 174.0 / 168.5 / 174.5 | 85.8 / 92.4 / 90.7 | 49.48 / 49.48 / 49.48 |
| Golden Hour | 171.9 / 155.5 / 162.5 | 90.4 / 90.3 / 93.8 | 54.92 / 54.92 / 54.91 |
| Rain on the Desktop | 163.7 / 155.5 / 160.2 | 91.4 / 91.2 / 87.5 | 57.49 / 57.49 / 57.45 |
| Space Two | 160.2 / 119.2 / 119.8 | 86.6 / 61.5 / 63.8 | 57.86 / 37.30 / 37.30 |
| Grand Canyon · The Lost Spillway | 202.9 / 169.0 / 179.9 | 106.0 / 77.5 / 78.3 | 72.63 / 52.49 / 52.49 |

- Immediate repeat lookups took 0.045–0.100 ms across the runs. GPU uploads and drawing still follow a hit.
- In 1.1.2 each synchronous full build retained a 96 MiB vertex allocation. The previous scene was evicted on **all four** successive changes in this sequence. The candidates reserved 76 MiB with plants or 56 MiB without, with room to grow. The previous scene survived all four. Workers transfer only the used vertex range.
- With foliage off, the builder skips planting after the banks and architecture are complete. The [geometry test](../../tests/scene-preparation.test.mjs) compares solid triangle bytes and collision heights. With foliage enabled, dormant hemp remains available to the slider. At zero density the draw can skip a contiguous trailing run of hemp, preserving any vines.

## Worker and preview behavior

A rapid selection test requested Three Windows Past Midnight → Rain on the Desktop → Grand Canyon · The Lost Spillway → Rain on the Desktop. In 1.2 both the hosted worker and the offline blob completed **two full builds**. They discarded the superseded Canyon request. The latest selection took **514.5 ms hosted** and **483.1 ms offline** from the start of the burst, including the first in-flight job. Chrome delivered 31 animation callbacks during each wait. The harness requests no GPU adapter. Callbacks indicate event loop availability and do not count rendered frames.

A cold cut keeps the last canvas image visible while the worker builds the next landscape. The simulation clock resumes on readiness. A manual morph keeps the outgoing scene running. One active full build and one queued destination bound the work. A separate shared [miniature worker](../../packages/waterfall-core/src/gpu/landscape-worker.ts) served a still and a tile with **one** build, skipped a canceled request, and kept its arrays separate from full geometry. The miniature worker and its last packed result expire after 3.5 seconds idle.

## Render commands and memory

The [command recorder](../../tests/gpu-commands.mjs) runs the renderer against an accounting device. It checks bindings and buffer ranges. No driver compiles the shaders or times GPU execution. This sequence uses High SDR, paused clocks, a primed CPU destination and 80 eligible callbacks at the hidden A/B endpoint. It blends Rain on the Desktop into Space Two, reverses, resizes from 1080p to 4K and releases the pair with B active.

| Measured work | 1.1.2 | 1.1.3 candidate | 1.2 snapshot |
| --- | ---: | ---: | ---: |
| Rain first draw, submitted terrain vertices | 5,651,334 | 4,144,734 | 4,141,377 |
| Rain steady draw, submitted terrain vertices | 3,767,556 | 2,763,156 | 2,760,918 |
| First visible blend, largest vertex write, MiB | 43.40 | 27.98 | 0 |
| First visible blend, new render pipelines | 1 | 1 | 0 |
| Active blend at 1080p, live requested MiB | 309.30 | 288.74 | 288.70 |
| Active blend at 4K, live requested MiB | 448.71 | 428.15 | 428.12 |
| Leaving A/B on B at 4K, fresh display attachments, MiB | 187.22 | 0 | 0 |
| Cut back to smaller Space Two, fresh allocations, MiB | 57.86 | 37.30 | 0 |

Rain skips 502,200 hemp vertices **per terrain pass** at density zero. The first draw includes a shadow update. The steady draw in this sequence uses the reflection and main camera. A blend can raise hemp density above zero and restore the full draw. The 1.2 pair still records **27 render passes, 87 draws and 9,314,883 terrain vertices**. Rain alone at steady state records 13 passes and 39 draws.

In 1.2 the hidden endpoint spread 37.32 MiB of queued vertex writes across idle callbacks, with a largest write of 2.33 MiB. It requested two pipelines and mapped 0.17 MiB of prop data before the first visible blend. A quick throw can flush unfinished uploads. Generated prop geometry still costs CPU time, and a cold pipeline can compile synchronously if drawing overtakes preparation.

The [handoff tests](../../tests/scene-handoff.test.mjs) verify that ending a tour transition or leaving A/B with B active reuses full-size display textures and preserves the arriving grid and simulation. Collapsing the strip while retaining a live mix continues to render both scenes. The first resize from 1080p to 4K still requests 187.22 MiB. Reusing a larger vertex buffer for a smaller cut still writes 37.30 MiB and retains the larger allocation.

A 4K blend with a 1080p partner requested **142.38 MiB** of texture copies per frame, versus **47.46 MiB** for the 1080p pair. These are logical copy sizes. Actual bandwidth, memory residency, driver alignment and deferred frees are device-dependent. Live totals exclude the canvas, external assets and shared material atlas. The [24-layer atlas](../../packages/waterfall-core/src/gpu/materials.ts) alone requests about 512 MiB with mipmaps. All counted renderer allocations returned to zero at teardown.

## Reproduce and check on hardware

- Run `node tests/scene-performance.mjs` for the survey and renderer command sequence. Add `--cpu` for the three-pass CPU study. For older sources run the same script from that checkout's working directory with its dependencies available.
- Run `npm run play -- --test --switch` for the packaged hosted and offline worker checks. Run `node --test --test-concurrency=1 tests/scene-*.test.mjs` for the focused regression tests.
- Follow the [monitor guide](../PERFORMANCE.md) on the affected adapter. Compare a cold cut, a warmed repeat, an idle hold, A/B at 25% and 75%, and a completed tour transition. Keep the camera and High SDR settings fixed. Repeat at 1080p and 4K after asset loading. Save separate traces with browser version, GPU and refresh rate.
- Compare p95 and maximum submission gaps, CPU time, queue skips, completion delay and available GPU samples. A cold worker wait can appear as a long gap before the next submitted draw. The active renderer's GPU sample excludes the partner, wave solver, shadow pass and final presentation. A steady 100 ms gap after the scene is ready needs its own trace.
