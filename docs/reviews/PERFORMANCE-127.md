# Opening and switching scenes in 1.27

The opening files grew by 35,409 bytes (0.65%) between 1.26.1 and 1.27. The first round recovered 522,071 bytes (9.51%) relative to 1.27. A switch to a new effect can still spend seconds waiting for the GPU driver. A fast download alone cannot predict when the water will start moving.

## Final desktop comparison

With the scheduling and automatic reflection changes together, the local build (`e917f35c2bc04671`) removed 521,549 bytes from the 28 opening files in 1.27.0 (`28ac3eb9e823970a`). The total was 4,968,296 bytes, down 9.50%. The standalone HTML grew 11,738 bytes to 139,695,621. Its largest script was 27,393,721 bytes.

For these four pairs, local went first in pairs one and four. We used a fresh profile and driver cache per run, the same RTX 4090 and three low priority logical CPUs. Hosted Chrome used a 1280 × 720 viewport, 24 Mbit/s and 45 ms latency. Each reload began after four moving frames. All times are medians in milliseconds. The gap counts include all intervals at each stage.

| Milestone | 1.27.0 | Final local |
| --- | ---: | ---: |
| Cold paint | 252 | 218 |
| Cold preview | 4,196 | 3,735 |
| Cold main frame | 21,087 | 19,677 |
| Cold reveal | 21,530 | 20,115 |
| Reload paint | 4,086 | 550 |
| Reload preview | 5,928 | 2,575 |
| Reload main frame | 8,612 | 4,087 |
| Reload reveal | 9,018 | 4,481 |
| First 120 measured intervals per run, median / p95 | 16.6 / 30.3 | 16.9 / 34.8 |
| Next 480 intervals per run, median / p95 | 16.8 / 29.8 | 16.7 / 25.7 |
| Gaps over 50 ms, first 480 intervals across runs | 9 | 9 |
| Gaps over 50 ms, next 1,920 across runs | 40 | 26 |

Cold preview and all three reload milestones improved in every pair. The cold scene appeared sooner in three pairs and took 1,295 ms longer in one. The paired median gain was 932 ms for cold reveal and 4,627 ms for reload reveal. The first interval sample still had a higher p95 in three of four pairs. Across all 2,400 intervals per build, gaps over 50 ms fell from 49 to 35.

Workstation load varied. The first pair ended at 896 × 504 in 1.27 and 1024 × 576 locally. The other three ended at 1280 × 720. In the second pair only the local run dropped below High water rays. In the last two pairs both versions reached Ultra automatically at 1280 × 720. The longest gaps in those two runs were 444 and 484 ms in 1.27, against 43 and 45 ms locally. Both local runs compiled all four survey passes asynchronously before the upgrade. Avoid extrapolating these measurements to a fixed quality benchmark, a phone or another driver.

## Scheduling the next scene

A first load of 1.27 was already asking the GPU to compile the following waterfall when the cover came down. That work can still be running on the next navigation. On this machine an immediate reload could spend more than two seconds reaching its first adapter request.

An ordinary opening now measures the current scene alone. Once automatic sizing has settled and the frame governor has counted two steady samples, the simulator can request neighboring terrain. Shader prediction runs one effect at a time, with the existing checks for stalled frames. It scans the catalog incrementally within the same one millisecond budget. This budget controls when the loop starts another candidate. One shader request can still take longer.

A tour or an already chosen random destination keeps its earlier preparation. Selecting a scene bypasses the prediction gate. Holding the pointer or keyboard focus on a Previous or Next button for 120 ms starts preparing that specific cut on an eligible desktop. A quick button press without a hint may have less work ready than with the earlier eager strategy.

### Experiments discarded

In four interleaved runs per build, a fixed 1.2 second delay improved median repeat paint from 2,672 to 298 ms but caused 21 gaps over 50 ms across 480 intervals, up from one. With the same delay and an earlier final color pass, cold reveal took 17,315 ms at the median, against 14,696 ms with the delay alone. The combined trial had 47 long gaps. Neither trial is in the follow-up.

### Isolating the reload change

We interleaved five visits each to shipped 1.27, the first local build and the scheduling change alone (`66f948063b5a5d84`). Every visit had its own Chrome profile and shader cache directory. The reload immediately followed four moving frames. Chrome used 24 Mbit/s with 45 ms latency and three low priority CPU threads on an RTX 4090. Milliseconds below are medians. Gaps count all intervals.

| Milestone | 1.27.0 | First local build | Scheduling change |
| --- | ---: | ---: | ---: |
| Cold paint | 200 | 188 | 284 |
| Cold preview | 4,725 | 3,959 | 3,886 |
| Cold reveal | 20,786 | 17,053 | 18,807 |
| Reload adapter request | 3,964 | 3,504 | 220 |
| Reload paint | 4,064 | 4,092 | 748 |
| Reload preview | 6,232 | 5,481 | 2,098 |
| Reload reveal | 8,963 | 7,514 | 4,062 |
| Gaps over 50 ms in the first 600 intervals | 12 | 1 | 13 |
| Gaps over 50 ms in the following 2,400 intervals | 21 | 15 | 31 |

Reload paint, preview and reveal improved in all five comparisons against each baseline. Cold reveal was slower in three pairs against 1.27, with a median paired delay of 981 ms. The workstation got busier as the run went on. Automatic sizing reduced the 1280 × 720 canvas on both the shipped and scheduling builds in some visits. The final scheduling visit alone accounted for 36 of its 44 long gaps. This series shows a consistent reload benefit and leaves cold launch and playback unresolved.

### Automatic reflections

When water rays reached Ultra, synchronous requests for `recordFace`, `filterFace`, `fillLightGrid` and `probePoolFS` preceded several long gaps. In one trace all eight available submissions were outstanding for about 480 ms while the browser continued to send animation callbacks. The same pattern occurred in 1.27. The follow-up starts those four passes asynchronously after three good samples. The upgrade still takes six. The grid and reflection textures are allocated only on use.

We also tested the upgrade directly at 1280 × 720, holding automatic sizing still and feeding six qualifying samples to the water ray governor. These runs compare the scheduling build with and without asynchronous reflection preparation. They do not simulate a natural upgrade on a slow computer.

| Controlled test in run order | Longest gap across 600 intervals | Synchronous survey requests during the upgrade |
| --- | ---: | ---: |
| Scheduling alone | 1,334 ms | 4 |
| With reflection preparation | 233 ms | 1 |
| With reflection preparation | 556 ms | 1 |
| Scheduling alone | 2,076 ms | 4 |

The pool probe was the remaining synchronous fallback in both controlled runs with preparation. Its asynchronous request took 1,363 and 2,944 ms respectively. A forced upgrade can still arrive before the driver finishes. The two natural upgrades in the final comparison needed no fallback.

### Final switch, restore and touch checks

One additional sequence ran the final build and then 1.27. Each started in a fresh browser with a fresh driver cache. Times are milliseconds from selection to the first completed GPU submission for the chosen scene. The last completion before each cut was the same shader entry point in both runs.

| Destination | 1.27.0 | Final local | Last pipeline |
| --- | ---: | ---: | --- |
| Multnomah Falls | 34,875 | 23,443 | `mistSprayFS` |
| Rain on the Desktop | 20,387 | 11,229 | `fallsFS` |
| Space Two | 13,156 | 4,792 | `finish` |
| Rain on the Desktop again | 165 | 129 | None |
| Grand Canyon · The Lost Spillway | 35,323 | 22,196 | `fallsFS` |
| Carmine Returns | 18,425 | 20,919 | `poolFS` |
| Hidden Sanctuary | 610 | 775 | None |
| Spray Falls | 24,080 | 22,376 | `rockFS` |

Six cuts were faster in this sequence. As in the earlier sequences, driver state, background load and the preceding selection affect each wait. The first Rain cut had its mesh at 554 ms, primary effects at 3,394 ms and terrain-dependent effects at 11,116 ms. The latter now has its own milestone, `terrainEffectsReadyMs`. The same cut from a warm cache took 129 ms total.

Carmine Returns started its final pool program 22 ms after selection and finished it at 20,632 ms, against 37 and 18,219 ms in the release. There is little room to move this request earlier within the cut. Reducing the cost of compiling that program or starting it on intent would address the measured delay. Hidden Sanctuary had no new shader callbacks. Its worker took 521 ms against 472 ms. The remainder of the difference came after the mesh arrived.

The edited, paused Multnomah session restored with the same flow, scene and region in both builds. It revealed at 5,527 ms locally and 28,912 ms in 1.27. One 390 × 844 touch emulation on the desktop showed a slower local cold preview (5,589 vs 4,882 ms), a cold reveal of 34,814 vs 35,550 ms and a repeat reveal of 5,398 vs 13,371 ms. This single observation needs a physical device check.

The local standalone page revealed at 25,826 ms. All twelve full-resolution terrain layers were present at 26,379 ms. Both workers passed. The desktop toolbar check verified that a short crossing and a touch entry issued no hints. Holding the pointer prepared the next scene and the return without moving the active scene. Both button selections succeeded. The slow download check interrupted the starter, disabled stream decompression, then recovered the intended scene.

## First round downloads and offline page

| Bytes | 1.26.1 | 1.27.0 | Local build |
| --- | ---: | ---: | ---: |
| 23 static JavaScript files | 3,450,129 | 3,484,194 | 3,416,354 |
| Terrain worker | 290,944 | 292,224 | 292,383 |
| Landscape mesh | 1,342,184 | 1,342,184 | 887,457 |
| Starter atlas | 241,912 | 241,912 | 241,912 |
| Index and cover image | 129,267 | 129,331 | 129,668 |
| **28 opening files** | **5,454,436** | **5,489,845** | **4,967,774** |
| Offline HTML on disk | 139,303,797 | 139,683,883 | 139,693,593 |
| Largest script in offline HTML | 70,759,810 | 71,137,865 | 27,391,693 |

The first five rows use default Node gzip for text and unchanged bytes for images and binary files, before hosting adds analytics. The browser can also start optional video, textures, version checks and background work before revealing the scene. Each download count assumes an empty cache. On an upgrade from 1.26.1, just six static JavaScript URLs survived in 1.27, so a returning user could still fetch 3.43 MB of scripts.

The mesh stores differences between consecutive components, with each byte position grouped together before gzip. The restored bytes match the full original file. Browsers without gzip streams request the original instead. A same-build reload reused the mesh from cache. Offline, 31 full-size textures now live in separate data blocks. This keeps them out of the main script without giving up full resolution. The standalone file grew by 9,710 bytes.

### Other pages

The hosted WaterfallMusic HTML went from 9,366,316 gzip bytes in 1.26.1 to 9,332,231 in 1.27 and 4,303,015 in the local production build. Matching complete data URLs against the current site's assets lets the page refer to those files instead. The standalone edition still embeds its own assets. This measures the document only. Opening individual instruments can trigger further requests.

The 1.27 hosted directory grew by 28.3 MB on disk. Wallpapers accounted for 23.5 MB and example pages for 4.5 MB. These files stay outside the main simulator's opening set.

## First round browser visits

The inputs were 1.26.1 (`cb3a7af96b`, build `a85d017a215dc112`), 1.27.0 (`5584e218e`, build `28ac3eb9e823970a`) and a local build (`b4e16f4c8b59b657`) incorporating the startup work from #872 (`fd025f7ee`). The local timing build preceded the gallery signature refresh and omitted the separate example pages. All 551 gallery scenes were redrawn and none needed replacement images. The first timing build weighed 4,967,773 opening bytes and the refreshed build (`074423b7cf23fe54`) weighed 4,967,772. The download table uses the first round’s final build (`2f29c70e2e361a4d`), which also guards a toolbar change event after its menu disconnects. The hosted Music comparison uses the production package before these last two changes.

Chrome 154.0.8037.57 ran headless on an RTX 4090 with native Vulkan, three shared low-priority logical CPUs and a fresh browser profile and shader cache directory per build. Hosted visits used 24 Mbit/s with 45 ms emulated latency. The desktop viewport was 1280 × 720. The touch viewport was 390 × 844 on the same desktop hardware. This does not estimate an iPhone's performance.

The preview and main frame times use queue completion, which can precede display. Reveal is when the launch cover hides. The repeat navigation begins just after four moving frames, so it includes work outstanding from the first page.

### Five desktop visits per build

Medians in milliseconds. Each round used a fresh profile per build. The order was local / 1.27 / 1.26.1, then 1.26.1 / 1.27 / local, 1.27 / local / 1.26.1, local / 1.26.1 / 1.27 and 1.27 / 1.26.1 / local. The last four rounds traced asynchronous pipeline calls.

| Milestone | 1.26.1 | 1.27.0 | Local build |
| --- | ---: | ---: | ---: |
| Cold first contentful paint | 188 | 228 | 220 |
| Cold application registered | 2,476 | 2,703 | 2,458 |
| Cold terrain ready | 3,333 | 3,629 | 3,366 |
| Cold first moving preview | 3,484 | 3,883 | 3,539 |
| Cold main frame complete | 12,314 | 12,089 | 11,508 |
| Cold reveal | 12,741 | 12,541 | 11,960 |
| Cold longest main thread task | 805 | 936 | 673 |
| Repeat first contentful paint | 2,532 | 2,500 | 2,712 |
| Repeat first moving preview | 4,158 | 4,117 | 4,101 |
| Repeat main frame complete | 5,667 | 5,655 | 5,419 |
| Repeat reveal | 6,086 | 6,052 | 5,830 |
| Repeat longest main thread task | 604 | 609 | 426 |
| Hidden Sanctuary submission gap, median / p95 | 16.7 / 30.4 | 16.7 / 29.2 | 16.6 / 27.8 |
| Gaps over 50 ms per 120 intervals, median count | 1 | 0 | 2 |

**Cold preview regressed in 1.27 in all five rounds.** The local preview improved over 1.27 in four rounds and the longest main thread task fell in all five. The difference between the two cold reveal medians is 581 ms. Comparing the five runs pair by pair gives a smaller median improvement of 72 ms, with three faster and two slower. The first local cold reveal took 24,971 ms. The other four took 11,910–12,755 ms. Keep the outlier in the result.

**Repeat first paint regressed locally in all five rounds.** The median paired delay was 580 ms. Even the first moving preview was later in four of five pairs. The static cover, moving preview and playable scene can move in different directions. The follow-up above traces this interval through the first GPU adapter request.

Frame intervals use the application's submissions to WebGPU. Each sample discards 30 intervals and measures the next 120. The canvas stayed at 1280 × 720 in all 15 samples. There were eight local gaps over 50 ms across 600 intervals, against one in 1.27 and five in 1.26.1. The follow-up measures another 480 intervals per run to catch later stalls.

The final color pass (`finish`) was the last outstanding opening pipeline to resolve in all twelve traced cold visits. The first full frame completed a median 177 ms after that callback in the local build. The earlier color pass trial above tested this observation. The order of completion does not tell us how much time any shader spent compiling.

The driver cache matters even on the first visit in a fresh browser. The separate startup transfer check ran the refreshed build after gallery generation, using the existing driver cache directory. Its first preview completed at 3,314 ms, the main frame at 3,561 ms and reveal at 3,990 ms. A fresh browser profile alone does not reproduce a fresh driver cache. Keep this one observation separate from the comparison above.

### Other visits

The following are single observations, in milliseconds. They identify cases to repeat on an idle system. The local touch start was slower than 1.27 despite transferring fewer bytes. Offline and resume were quicker than 1.27 in this pass. The local resume was still slower than 1.26.1.

| Visit | 1.26.1 | 1.27.0 | Local build |
| --- | ---: | ---: | ---: |
| Touch cold preview | 3,483 | 3,443 | 3,774 |
| Touch cold reveal | 15,010 | 14,246 | 14,863 |
| Touch repeat reveal | 6,504 | 5,693 | 5,447 |
| Offline preview | 4,003 | 4,015 | 3,275 |
| Offline reveal | 15,119 | 15,300 | 13,781 |
| Offline longest main thread task | 1,632 | 1,486 | 1,152 |
| Resume edited, paused Multnomah Falls | 12,713 | 17,740 | 15,093 |
| Spray Falls submission gap, median / p95 | 21.7 / 39.7 | 30.3 / 57.8 | 21.6 / 41.3 |

## First round scene changes

Time in milliseconds from a cut to the first GPU queue completion for the destination. The first sequence ran local, 1.27 and 1.26.1 after each repeat desktop visit. Background preparation and the preceding scene affect each result.

| Destination | 1.26.1 | 1.27.0 | Local build |
| --- | ---: | ---: | ---: |
| Multnomah Falls | 28,640 | 30,323 | 37,843 |
| Rain on the Desktop | 14,195 | 14,143 | 17,313 |
| Space Two | 6,662 | 6,983 | 9,299 |
| Rain on the Desktop again | 181 | 129 | 137 |
| Grand Canyon · The Lost Spillway | 27,816 | 25,785 | 16,049 |
| Carmine Returns | 20,138 | 11,318 | 11,020 |
| Hidden Sanctuary | 681 | 515 | 656 |
| Spray Falls | 14,975 | 24,611 | 13,673 |

The local Multnomah cut had terrain by 1,624 ms and effects by 37,729 ms. These waits overlap. On the first Rain cut, effects were already ready and terrain arrived at 927 ms, leaving a large gap before the first frame. The follow-up adds a clock for the terrain-dependent passes. Repeating a scene in the same tab measures a different path.

A second pass reversed the build order, traced pipeline callbacks and used the refreshed local build. Times again start at scene selection. The final column identifies the last asynchronous pipeline callback observed before each cut completed. It was the same entry point across all three builds. The absence of a callback can mean the pass was already available.

| Destination | 1.26.1 | 1.27.0 | Local build | Last pipeline |
| --- | ---: | ---: | ---: | --- |
| Multnomah Falls | 50,416 | 39,523 | 18,741 | `mistSprayFS` |
| Rain on the Desktop | 18,047 | 27,766 | 8,929 | `fallsFS` |
| Space Two | 10,243 | 12,614 | 4,847 | `finish` |
| Rain on the Desktop again | 222 | 213 | 142 | None |
| Grand Canyon · The Lost Spillway | 39,434 | 42,625 | 17,486 | `fallsFS` |
| Carmine Returns | 27,252 | 31,266 | 14,792 | `poolFS` |
| Hidden Sanctuary | 1,909 | 660 | 486 | None |
| Spray Falls | 37,511 | 23,843 | 19,229 | `rockFS` |

Grand Canyon, Spray Falls and Carmine Returns improved over 1.27 in both sequences. Multnomah Falls, Space Two and the first visit to Rain went in opposite directions between runs. The initial cold reveal of 1.26.1 alone varied from 12.8 to 23.1 seconds between the two sequences. The second Spray Falls run also ended at 1152 × 648 in 1.27 versus 1280 × 720 in both other builds. Avoid attributing absolute differences to a code change from these samples.

**Why Rain still waited.** The scene's `effectsReadyMs` field only times its initial effect group. In the second local run the terrain was ready at 423 ms. A separate `fallsFS` request began at 16 ms and resolved at 8,810 ms. Preparation finished at 8,816 ms, submission at 8,830 ms and queue completion at 8,929 ms. The same gap was visible in 1.27, with that shader resolving at 27,573 ms. Read the terrain-dependent work alongside the initial group using `--cuts --pipelines`.

## Where to look next

1. Repeat the two slower cuts and the first 120 intervals at fixed size on an idle device. Measure the touch opening on physical hardware.
2. Measure whether the pool probe can start earlier when the driver is slow. Check the rate of unused requests on devices that stay at High.
3. Start the slowest missing water, mist and rock variants during the preceding tour hold or an intentional preview. Reuse the same pipeline request on selection, skip obsolete hints and compare stalls on the current scene. Keep the handheld and software limits.
4. Reduce compile work for the most expensive variants while keeping each render path and output identical. Reordering the final color pass alone lost time in the trial above.
5. Compare a quiet reload with a navigation while a shader is compiling. The immediate reload test covers navigation just after four moving frames.
6. Keep large unchanged editor assets at stable URLs across upgrades. Compare bytes for a returning visitor and for a new one separately.

## Verification

Chrome checked both the hosted and standalone workers against synchronous terrain. With an empty browser cache it fetched the packed scans and starter atlas once each. An immediate repeat fetched neither. With gzip streams disabled at 6 Mbit/s, the retry test interrupted the starter download and recovered Carmine Returns with the original mesh. The standalone page completed all twelve full-detail terrain uploads. The hosted pages check opened all 14 examples on desktop and touch layouts. Dawn accepted 260 shader modules and 19 monitor pipelines.

## What changed on the CPU

These are isolated Node 24 observations on a shared workstation. They measure individual operations. They cannot be added to predict frame rate or total launch time.

| Work measured | 1.27.0 | Local change | Check |
| --- | ---: | ---: | --- |
| Predicting shaders across 551 scenes, unrestricted | 3,177 ms | 212 ms | Median of five paired CPU sweeps, identical job lists on a mock device |
| First compact save across 64 distinct edited scenes | 615 ms | 64 ms | Retained heap fell from 49.02 to 1.09 MiB after collection |
| Spray Falls cliff construction | 351 ms | 335 ms | Eight pairs, 83,712 samples and three vertex buffers identical |
| Steady camera writes | 101 µs | 79 µs | Median across 31 pairs, changing grades still require new values |
| Create the 48 kHz peak limiter | 282 µs | 109 µs | Matched 216,432 output samples and 1,296 meter snapshots |
| Toolbar mount in a DOM fixture | 11.28 ms | 2.45 ms | 41 pairs, hidden controls created on first use, excludes layout |
| Update a vote among 400 loaded cards | 1.62 ms | 0.05 ms | Template preparation with mocked geometry, one card rebuilt |

All 551 presets produced identical sparse edits and 1,102 compact reads matched by value. Some restored objects enumerate fields in a different order. In two synthetic tests the active stereo K-weighted meter cost 5–11% more CPU in 1.27 than in 1.26.1. Check that result on an isolated audio thread before changing the meter. The limiter change only speeds up construction.

## Repeat the checks

Run from the project root with the built directories available. Each line of output is JSON. The ordering of the directories sets the order of the runs. Use several fresh profiles in alternating order and keep GPU, CPU allocation and background load constant.

```sh
node tests/load-bytes.mjs ../old/dist ../released/dist dist
node tests/load-profile.mjs dist ../released/dist ../old/dist --cadence --pipelines
node tests/load-profile.mjs dist --sustain --pipelines
node tests/load-profile.mjs dist --survey
node tests/load-profile.mjs dist --browse
node tests/load-profile.mjs dist --cuts --resume --pipelines
node tests/load-profile.mjs dist --phone
node tests/load-profile.mjs dist --offline --materials
```

The timing script rejects a software adapter. It starts a local server with browser caching and no request interception. Cold and repeat visits share a profile. The optional pipeline trace records request and callback times, including queueing. The sustained check discards 30 intervals, samples 120, then records another 480 separately. With pipeline tracing enabled it includes long tasks, browser animation gaps, canvas sizes and outstanding pipeline requests. The browse test requires a desktop build with the button hints.

Use `--survey` on its own for a controlled transition. It holds the opening size and device profile and sends the automatic water ray governor 60 fps and a 4 ms GPU time at each normal reporting interval. The output flags this input as `controlledSurvey`. The recorded submissions, pipeline requests and queue counts are real. Keep these results separate from natural playback. For a full queue the trace lists the first and last animation ticks observed at capacity and the initial frame count. Concurrent requests overlap. The resume test checks the selected scene, a saved flow of 6.3, the Basalt gorge region and pause state. The offline test opens the standalone file directly. Add `--materials` to wait for the upload mask of all twelve terrain layers. Use a fresh driver cache where available and keep that choice consistent for all builds.
