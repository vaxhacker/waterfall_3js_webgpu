# Reusing dial artwork speeds desktop drags

The first three commits after PR #771 cut the median time for a 36-step mouse drag by **27.2% for Mixer, 20.6% for Agate and 8.2% for WaterfallScript** against WaterfallSim 1.25.0. Elapsed time improved in **15 of 18 matched mouse runs**, and renderer CPU improved in 18 of 18. Chrome was repeatedly assigning layers to stationary send dials and rasterizing large moving editors. The changes reuse five pictures for the 93 strip dials at reset, group the Mixer bank and translate a window only while it is moving. In the separate stress test with all 93 sends customized, the follow-up saved **38.5% of renderer CPU** and **31.4% of elapsed time**. These are shared-CPU software Chrome results with the Mixer open, and cannot predict the frame rate of a running GPU scene.

## Comparing 1.25.0 to the first three commits

The baseline is **2bafb6303**, which includes #771. The first batch ends at **2e994854c**. Its three commits are a32077b79 for window motion, 820984c9b for dial reuse and 2e994854c for Mixer grouping. The first three rows are mouse runs inside the application shell. The last three move a small tool over a 35-strip paused Mixer with five input samples per frame. Negative changes mean less time. All reported times are medians of six runs, excluding one warm-up pair.

| 36-step drag | Renderer CPU (ms) | CPU change | Elapsed (ms) | Elapsed change | Faster elapsed pairs | p95 gap (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixer | 701.7 → 260.9 | -62.8% | 6,797.9 → 4,950.7 | -27.2% | 6/6 | 206.7 → 144.0 |
| Agate | 507.9 → 218.8 | -56.9% | 6,289.3 → 4,990.9 | -20.6% | 5/6 | 182.4 → 144.2 |
| WaterfallScript | 450.7 → 153.1 | -66.0% | 5,116.2 → 4,698.1 | -8.2% | 4/6 | 156.1 → 145.8 |
| Tool, reset sends | 402.6 → 112.7 | -72.0% | 1,681.8 → 781.9 | -53.5% | 6/6 | 81.1 → 34.0 |
| Tool, 19 adjusted | 374.3 → 115.3 | -69.2% | 1,571.4 → 748.0 | -52.4% | 6/6 | 47.2 → 25.2 |
| Tool, all 93 adjusted | 372.5 → 229.1 | -38.5% | 1,562.6 → 1,072.7 | -31.4% | 6/6 | 47.4 → 37.9 |

Mounting the synthetic desktop and waiting eight animation frames took **602.7 → 534.0 ms** of renderer CPU (-11.4%) and **2,816.2 → 2,757.6 ms** of elapsed time (-2.1%). These are component setup measurements on fresh pages after the bundle loaded. They exclude navigation and simulator startup.

## Window geometry costs 0.032 ms for 24 overlapping windows

The initial investigation used PR #771 at 2abab4731 before its integration into 1.25.0. The geometry microbenchmark drove the production window coverage and glass calculations through tiled windows and overlapping stacks. Five runs at each size put the median cost of one step for a dense 24-window pile at **0.032 ms** of process CPU, rising to **0.121 ms** for 48 windows. This ruled out geometry as the primary target.

These results fit the [Chromium rendering pipeline](https://developer.chrome.com/docs/chromium/renderingng-architecture). Layout calculates geometry, the browser assigns paint records to layers and commits the result, and raster workers turn those records into pixels. A transform can allow the browser to reuse a surface, but changing layer assignments or other work in the frame can still force a full update ([Chromium paint notes](https://chromium.googlesource.com/chromium/src/%2B/refs/heads/main/third_party/blink/renderer/platform/graphics/paint/README.md), [animation guidance](https://web.dev/articles/animations-guide)). The separate [timeline](https://developer.chrome.com/docs/devtools/performance/reference) and [layer diagnostics](https://developer.chrome.com/docs/devtools/layers) help distinguish those costs.

The shared window controller keeps layout coordinates stable during motion and moves the frame with a temporary translation. It writes the final coordinates back on release, cancellation, capture loss, a layout adjustment or removal. The probe and frames with their own transform use the original positioning path. The rendered rectangle stays readable for glass and meter occlusion. Keeping a transform permanently would change the containing block for fixed children. A non-popover fixed descendant can still move with its parent during capture. The temporary layer hint ends with the gesture ([CSS transforms](https://www.w3.org/TR/css-transforms-1/), [top layer](https://www.w3.org/TR/css-position-4/), [will-change](https://www.w3.org/TR/css-will-change-1/), [pointer capture](https://www.w3.org/TR/pointerevents3/)).

## Ninety-three send dials made stationary windows expensive

Each of the 31 source strips has two return sends and one haptics send. The follow-up shares the existing **144 × 144** artwork at minimum and reset values, keyed by palette and normalized position. Other readings use a live canvas. The input element remains mounted across the switch so its pointer capture, accessible name, keyboard behavior and value survive. The cache stops at twelve pictures. Encoding a PNG into a string costs time and memory, so the code never encodes a stream of intermediate positions ([canvas export](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toDataURL), [image decoding](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode)).

The first three commits and **1.25.0** ran one diagnostic pair in the editor shell with V8 sampling disabled. Each entry is the sum of CPU durations for the named trace events over one drag, in milliseconds. Workers can run concurrently and events can nest. These columns cannot be added to estimate elapsed time. The scene names link to the earlier and later traces for the DevTools Performance panel.


| Window and trace files | Layer assignment | Commit | Paint | Raster tasks |
| --- | ---: | ---: | ---: | ---: |
| Agate [before](round-one/light-base-agate.json.gz) / [after](round-one/light-next-agate.json.gz) | 311.5 → 62.0 | 86.2 → 47.1 | 26.6 → 60.6 | 991.1 → 76.8 |
| Mixer [before](round-one/light-base-console.json.gz) / [after](round-one/light-next-console.json.gz) | 303.8 → 55.3 | 74.8 → 41.2 | 251.4 → 167.0 | 1,138.3 → 63.2 |
| WaterfallScript [before](round-one/light-base-tool.json.gz) / [after](round-one/light-next-tool.json.gz) | 289.7 → 49.7 | 71.6 → 45.6 | 12.6 → 1.2 | 98.3 → 6.5 |

Agate's paint work **increased by 34.0 ms** in this trace even as raster work fell. The [paired metadata](round-one/light.jsonl) and [trace summarizer](round-one/phases.py) preserve that distinction.

## One layer helps when all sends are customized

The final change gives the strip bank one compositor grouping hint. It uses will-change for opacity without changing opacity, so the browser can separate the whole bank from the editor below it. It avoids assigning one hint per send or strip. Chrome reported one additional opacity layer. The cost is a potentially persistent extra surface while the Mixer is open, and its memory impact on hardware remains unmeasured.

On **1.25.0**, [the layer tree](round-one/dial.log) reports **98 → 4 canvas layers** and **103 → 40 overlap layers** at reset. Five distinct pictures cover 93 strip sends. One additional dial in the device editor shares its picture too. With all 93 strip sends customized, 97 canvas layers remain. Directly disabling the grouping hint in the follow-up isolates its effect ([trace CPU totals](round-one/dial-phases.log)).

| CPU time assigning layers in one trace | 1.25.0 | Follow-up with grouping disabled | Final follow-up |
| --- | ---: | ---: | ---: |
| Default Mixer | 277.0 ms | 77.0 ms | **41.9 ms** |
| All 93 strip sends customized | 278.0 ms | 294.4 ms | **135.4 ms** |

These traces count stage work. The paired runs at the top measure elapsed time separately.

## Controlled drags reveal the limits of the measurements

Both versions used Chrome 154.0.8037.57 headless at 1440 × 900, reduced motion, muted audio, disabled GPU acceleration and one shared, low-priority Linux CPU. The browser queue serialized these jobs. Each pair used a new page per version. Both versions used the same build inputs except for the changed TypeScript and CSS. The older code came from Git. The paired timings use minified production components. **TypeScript compiled on the same low-priority core during the timed runs.** Competition for CPU time stretched wall-clock measurements and contributed to the wide ranges. This is especially important for WaterfallScript. It used less renderer CPU in all six comparisons, but elapsed time fell in only four. The reported seconds include waiting for automated input and idle frames. They do not measure the latency of an individual mouse move.

Each scenario ran one warm-up pair, then **six measured pairs** in alternating order. The tables compare medians within each version and count lower observations within matched pairs. These small samples identify repeatable differences on this machine. The workload and scheduling limits make exact elapsed times machine-specific. The frame clock limits the savings that can appear in an already smooth drag. Renderer CPU is the browser's ThreadTime delta for the test target, excluding work on other threads such as raster workers.

The [mouse harness](round-one/native.mjs) used the project's WindowFixture with real Agate, Mixer and WaterfallScript components. It showed the 35-strip Mixer, drove the title handle through 36 mouse moves, released it and waited five frames. It used a static preview behind the windows. The result includes browser scheduling and automation overhead. The 95th percentile in these rows describes gaps between received moves, not input-to-display latency. The [component harness](round-one/mixed.mjs) sent five events per animation frame for 36 frames, then waited five frames. Its 95th percentile describes gaps between animation callbacks. It exercises the drag handler and window stack without the cost of scheduling every mouse event separately.

The [raw mouse samples](round-one/native2.jsonl), [component samples](round-one/samples2.jsonl) and [summary with ranges](round-one/summary.md) include all six measured pairs per case. See the [reproduction instructions](README.md).

## The controls keep their ranges and screen positions

The [TypeScript and SDK check](round-one/tsc.log) passed with 13,340 public imports and zero SDK violations. The [78 focused tests](round-one/units2.log) and [lint command](round-one/lint2.log) passed. Lint reported 6,734 warnings and 3,246 informational diagnostics across the project.

The [browser checks](round-one/ui.log) covered desktop activation, resize grips and saved sizes, raising and covering Agate with Mixer, scrolling, viewport changes during a drag, keyboard movement, folding, Home, release, cancellation, capture loss, foreign pointer IDs and removal. At 390 × 844 the touch fixture also checked release and cancellation, folding, Home and an existing transform. **All 1,666 visibility comparisons** matched an independent measurement, including 157 partial intersections. Each send kept its native input, focus, keyboard steps and reset behavior. The same 12 value changes were observed during the keyboard and mouse exercise. An adjusted send used a live canvas, and resetting it restored its shared picture.

The six screenshot pairs show the same geometry. The images differ slightly in rendering. The default bank differed at 61,726 of 1,296,000 pixels, with 1,860 pixels (0.14%) changing by more than 16 levels in any channel. The mean of each pixel's largest channel difference was **0.12 on a 0–255 scale**. Differences are visible in the dial edges, which use image filtering at reset. The mixed pair includes three adjusted dials in view, drawn with the original live canvas. The [pixel comparison](round-one/pixels.py) reads the raw PNG files.

| Screen | 1.25.0 | Follow-up |
| --- | --- | --- |
| Before capture | [Original](round-one/base-initial.png) | [Optimized](round-one/next-initial.png) |
| During drag | [Original](round-one/base-moving.png) | [Optimized](round-one/next-moving.png) |
| After release | [Original](round-one/base-released.png) | [Optimized](round-one/next-released.png) |
| Send bank | [Original](round-one/base-bank.png) | [Optimized](round-one/next-bank.png) |
| 19 sends adjusted | [Original](round-one/base-mixed.png) | [Optimized](round-one/next-mixed.png) |
| Reset | [Original](round-one/base-reset.png) | [Optimized](round-one/next-reset.png) |

## Conclusion

The main reason to keep the grouping change is the customized Mixer. A scene that changes every send gets little from cached artwork. Grouping the console reduces the cost of comparing those live canvases with the rest of the editor. A useful next measurement is a hardware-accelerated capture while the waterfall, live meters and audio are advancing, including a smaller everyday Mixer with fewer active strips. Track raster-worker CPU, GPU memory and presented frame intervals alongside renderer time. The one extra bank surface and the behavior of fixed children during a drag are the main tradeoffs to verify.

