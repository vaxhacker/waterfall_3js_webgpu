# Opening and switching scenes in 1.27

The opening files grew by 35,409 bytes (0.65%) between 1.26.1 and 1.27. The changes here recover 522,071 bytes (9.51%) relative to 1.27. A switch to a new effect can still spend seconds waiting for the GPU driver. A fast download alone cannot predict when the water will start moving.

## Download and offline page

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

## Browser visits

The inputs were 1.26.1 (`cb3a7af96b`, build `a85d017a215dc112`), 1.27.0 (`5584e218e`, build `28ac3eb9e823970a`) and a local build (`b4e16f4c8b59b657`) incorporating the startup work from #872 (`fd025f7ee`). The local timing build preceded the gallery signature refresh and omitted the separate example pages. All 551 gallery scenes were redrawn and none needed replacement images. The first timing build weighed 4,967,773 opening bytes and the refreshed build (`074423b7cf23fe54`) weighed 4,967,772. The download table uses the final build (`2f29c70e2e361a4d`), which also guards a toolbar change event after its menu disconnects. The hosted Music comparison uses the production package before these last two changes.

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

**Repeat first paint regressed locally in all five rounds.** The median paired delay was 580 ms. Even the first moving preview was later in four of five pairs. The static cover, moving preview and playable scene can move in different directions. Investigate the interval before the opening script executes and the work between script evaluation and first paint. Compare an immediate reload with a return after the queue drains.

Frame intervals use the application's submissions to WebGPU. Each sample discards 30 intervals and measures the next 120. The canvas stayed at 1280 × 720 in all 15 samples. There were eight local gaps over 50 ms across 600 intervals, against one in 1.27 and five in 1.26.1. Profile those stalls before claiming a sustained frame rate improvement.

The final color pass (`finish`) was the last outstanding opening pipeline to resolve in all twelve traced cold visits. The first full frame completed a median 177 ms after that callback in the local build. Try submitting this pass earlier alongside water, then repeat the same test. The order of completion does not tell us how much time any shader spent compiling.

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

## Scene changes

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

The local Multnomah cut had terrain by 1,624 ms and effects by 37,729 ms. These waits overlap. On the first Rain cut, effects were already ready and terrain arrived at 927 ms, leaving a large gap before the first frame. Instrument shader creation, texture uploads and queue completion separately before changing more terrain code. Repeating a scene in the same tab measures a different path.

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

1. Start the slowest missing water, mist and rock variants during the preceding tour hold or an intentional preview. Reuse the same pipeline request on selection, skip obsolete hints and compare stalls on the current scene. Keep the handheld and software limits.
2. Test the final color pass earlier in the cold pipeline order. Compare both preview and full frame times. A warm driver cache can hide the cost.
3. Measure cover paint after a quiet reload, then after four frames. Trace the outstanding draws and module evaluation before moving more work ahead of the cover.
4. Keep large unchanged editor assets at stable URLs across upgrades. Compare bytes for a returning visitor and for a new one separately.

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
node tests/load-profile.mjs dist --cuts --resume
node tests/load-profile.mjs dist --phone
node tests/load-profile.mjs dist --offline --materials
```

The timing script rejects a software adapter. It starts a local server with browser caching and no request interception. Cold and repeat visits share a profile. The optional pipeline trace records request and callback times, including queueing. Concurrent requests overlap. The resume test checks the selected scene, a saved flow of 6.3, the Basalt gorge region and pause state. The offline test opens the standalone file directly. Add `--materials` to wait for the upload mask of all twelve terrain layers. Use a fresh driver cache where available and keep that choice consistent for all builds.
