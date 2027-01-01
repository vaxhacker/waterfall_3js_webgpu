# Frame timing and tour performance

Try [Detail 30](https://thewaterfall.co/?lite=detail) for an integrated GPU. [Laptop](https://thewaterfall.co/?lite=1) and [Ultra light](https://thewaterfall.co/?lite=ultra) cut more work before the first frame. [Device limits](GUIDE.md#device-limits) lists every profile.

## Opening the scene

For the optional single-scene player, native pixel sizes and the cross-browser startup suite, see [Light player and editor startup](LIGHT-PLAYER.md).

[Preview 24 startup measurements](reviews/START-24.md#first-frame) separate starting the worker, submitting the first frame, finishing it and revealing the scene. The browser can start the GPU and load terrain while the main script downloads. A software renderer still takes considerably longer to draw.

## Open windows

[Preview 32 window measurements](reviews/FIELD-GUIDE-32.md#window-cost) separate main-thread work from the intervals between frames. Waterfall Designer can draw its moving sheet on a worker. Sky, glass and video monitors pace their own updates during edits. A paused camera gets one last refresh at rest.

The studio benchmark (`node tests/studio-window-performance.mjs --background`) tests the Apps preview, mixer, EQ and individual instruments separately from the water renderer. The Apps preview with a moving background went from 50.1 to 16.7 ms at the 95th percentile in software Chrome. The EQ and heavy glass blur still cost more. For a slower machine, lowering blur or folding an unused window preserves the scene settings.

## Audio under load

The Into K-Space playback study compared 24 and 48 ms output buffers, measured missed playback on two CPUs and checked how the same windows handle blur, movement and folding under contention. [Repeat it](GUIDE.md#check-the-sound).

## Smaller GPUs in 1.4

The browser test changed all six profiles, switched back to Auto fit and measured the positions of the dialog and its controls. Each stayed in place. A 16K scene request remained capped at a 640-pixel long edge. Reloading retained the manual choice and temporary links respected the lower limits. See [the test](../tests/device-limits.mjs).

The renderer now skips scanned objects outside each face of a local reflection. Across 19 openings with active probe faces, the six views submitted 115,614,891 scan indices, down from 469,270,206. This is a 75.36% reduction for that part of the render. The comparison (`tests/gallery-native.mjs --compare-scans`) covers 231 command frames and 42 readbacks. These results measure submitted geometry and image agreement. Timing on a physical integrated GPU is still open.

Low detail uses a 1024 × 1024 sun map when shadows are enabled. That is one ninth the texel count of the 3072 × 3072 High and Ultra map. Disabled shadows keep only a one-texel binding. The active and cached shadow maps resize together.

### Rain on the Desktop

| Earlier scene | Revised scene |
| --- | --- |
| ![Broad curtain, bright mirrored water and two layers of soap bubbles](media/bubbles-orig.webp) | ![Four strands above a clearer pool, with the bubbles still in motion](media/bubbles-new.webp) |

The [revised scene](reviews/CATALOG-14.md#group-06) keeps two layers of refractive soap bubbles moving. The background plants stay still so their sun shadows can be reused. Setting the pool reflection to zero removes its extra mirror pass. The four narrower channels leave the pool bed visible. The same approach gives the fish more room in **Please Move the Mouse**. These are editable scene choices.

| Scene | Change in submitted vertices and indices | Earlier median | Revised median |
| --- | ---: | ---: | ---: |
| Rain on the Desktop | −48.2% | 1,123.5 ms | 631.3 ms |
| Please Move the Mouse | −40.3% | 1,142.6 ms | 788.4 ms |

At High quality over 30 warm frames of Rain on the Desktop, draw calls went from 1,960 to 1,020. Submitted vertices and indices fell from 306,804,690 to 158,785,020. Background shadow refreshes fell from 20 to zero in this interval.

The separate timing run used Dawn and Mesa llvmpipe with two CPU threads at 768 × 432, High. It measured render submission through queue completion in the order new, old, old, new, discarding the first three frames of each run. Each median covers 14 remaining frames per version. These software measurements compare workloads. They cannot predict browser FPS on a laptop or phone.

### Touch screens

**iPhone and iPad** use the 512-pixel atlas and less ground tessellation. This also covers an iPad in desktop mode with a trackpad. Auto fit starts with a 960-pixel ceiling or a lower saved estimate. The app can earn a 1280-pixel ceiling under sustained load. Manual limits still control resolution. The atlas stays compact.

The first frame requests the standard WebGPU limits, waits for terrain and texture work and compiles the core render pipelines one at a time. The renderer keeps at most one frame in flight until the first completion, then at most two. An interrupted start leaves a marker in this tab for five minutes. Reload during that time to try Ultra light without overwriting the saved profile. A completed frame clears the marker. Blocking tab storage disables this recovery path. The simulator itself does not reload after a graphics failure.

In a tour, the hold builds the next scene's terrain in the worker and compiles its shaders, still one at a time. Before a morph it also creates the second world, which the morph draws anyway. A cut or fade swaps the terrain in place and keeps one world. In eight tour changes at 960 pixels, the iPhone's resource requests reached 110.5 MiB in the hold and 119.5 MiB in the morph. The morph peaks at the same figure without preparation.

Other touch screens start at High with a 1920-pixel long edge ceiling, unless a lower measured level or software renderer applies. A narrow desktop window keeps its desktop maps. Manual limits apply immediately. On these devices, reopen the page to switch texture sets.

| Material choice | Per layer | 24-layer RGBA atlas incl. mipmaps | Optional galaxy |
| --- | ---: | ---: | ---: |
| Desktop or Unrestricted outside iOS and iPadOS | 2048 × 2048 | 512 MiB | 8192 × 4096 |
| Other touch screens or Laptop | 1024 × 1024 | 128 MiB | 2048 × 1024 |
| iPhone, iPad, Ultra light or Battery | 512 × 512 | 32 MiB | 2048 × 1024 |

Atlas estimates count pixel storage only. They exclude framebuffer memory, the optional sky texture, simulation buffers and driver allocation overhead. The small sets load the same 25 compact files. The browser resizes them for a 512-pixel atlas. The complete set totals 2,833,388 bytes against 25,059,678 bytes for all high-resolution files. The online build fetches 12 opening layers for Hidden Sanctuary and requests other layers on demand. The single-file edition already includes both sets. If a texture allocation runs out of memory, the loader releases it and tries the next smaller size.

Opening **Hidden Sanctuary** with Auto fit and no saved limits gave the following WebGPU resource requests in a command audit. Totals count buffers and textures including mip levels, array layers, depth and one output texture. They exclude CPU allocations, the browser compositor, driver overhead and shader compilation. These estimates cannot establish the cause of a particular device reset.

| Screen and device pixel ratio | Preview 35 | Preview 36 |
| --- | ---: | ---: |
| iPhone, 390 × 844 at 3× | 266.0 MiB | 68.9 MiB |
| iPad, 1366 × 1024 at 2× | 293.8 MiB | 77.6 MiB |
| Same iPad with a primary fine pointer | 677.8 MiB | 77.6 MiB |

### Reproducing the mobile checks

- `node tests/mobile-start.test.mjs` checks the Apple mobile budget, recovery state, launch order and device detection. `node tests/texture-budget.test.mjs` checks texture sizes, allocation fallback and automatic quality.
- `npm run play -- --test --smoke-only --phone` exercises touch and a desktop-style tablet in Chrome with SwiftShader. The 390 × 844 screen at scale 2 loaded twelve compact layers with ten mip levels. Pinch zoom, pointer release, opening Caldera and Gallium, and both screen orientations passed.
- The 1366 × 1024 tablet test reports a Mac user agent, a fine pointer and five touch points. It reached the first frame with a 512-pixel texture atlas, a 960-pixel canvas long edge and no saved override. A physical iPhone and iPad running WebKit still need to confirm launch reliability, sustained speed and battery use.

## Dragging the ground

About 125 settings change the ground: cliffs, banks, buildings. While one of them moves, a worker builds the land. It works on one land at a time and then takes the newest settings, so steps in between are skipped. The ground on screen stays until the next one is ready, together with the water, the sound and whatever falls on it.

A finished land goes to the graphics card in up to four pieces, one a frame, into a second buffer beside the one on screen. That buffer is kept for the next land and given back about a second after the last edit. Phones have room for one land and send it whole.

The first building, or the first stone face, in a scene without any also needs a shader that most scenes go without. The land waits for it as well, so it compiles beside the picture and not inside a frame. OPEN WIDE asks for it as its window opens.

The waves run on over the new ground. They start again in a pool of another size or place, and in a paused scene whose pool floor or banks changed, since nothing moves the shore there. Saved pictures always show the newest settings, and Photo opens once their ground is there.

`node tests/ground-edits.test.mjs` checks the waves, the pieces and that the land is byte for byte the one built at once. The tests on dragging in `tests/release-audit.test.mjs` follow the settings through the app with a slow worker.

## Tour scrubbing in Preview 36

Drag the playhead across a cut and back. The renderer holds the most recent complete frame while the terrain worker prepares the next scene. Releasing the playhead restores the playback resolution. Escape cancels the gesture.

The [command tests](../tests/tour-scrub.test.mjs) sample five positions around a cut from Victoria Falls to Blue Until Morning in one gesture. They request terrain twice, reuse both meshes on return, check the two scene clocks during a blend and release the private GPU targets at the end. A second test discards late worker results after cancellation.

| 3840 × 2160 output at 100% render scale | Scene pass | Pixels per scene pass |
| --- | ---: | ---: |
| Playback | 3840 × 2160 | 8,294,400 |
| Desktop drag | 896 × 504 | 451,584 |
| Apple mobile drag | 640 × 360 | 230,400 |

These are render target sizes in a simulated WebGPU command stream. Actual drag latency also depends on terrain preparation, the number of scenes in the transition and the GPU. A lower device limit still wins. The editor monitor reuses the rendered frame.

## Tour levels in 1.3

The full library audit covered 430 scenes at two sample rates, 12 additional rate checks and 60 full tours. The table here focuses on four new tours.

The browser rendered an earlier 1.3 draft of each tour in stereo through its stored mix at level 55. Durations include the return to the first scene and the output tail. The last column compares stable passages on the two sides of each transition. The first three tours kept all 22 transitions under 2 dB. The last two rows compare the same nine scenes played with base controls and with growing branches, flowing dye and wet rock driving the sound.

| Tour | Seconds | RMS in dBFS | Peak in dBFS | Largest step |
| --- | ---: | ---: | ---: | ---: |
| [The Rain Camera](rain-camera.md) | 241 | −22.39 | −10.08 | 1.85 dB |
| [In One Breath](MATCH-CUTS.md) | 53 | −22.92 | −11.05 | 1.35 dB |
| [Reverse Label](REVERSE-LABEL.md) | 131 | −22.77 | −10.77 | 1.36 dB |
| [Living Score](LIVING-SCORE.md), base | 172 | −28.06 | −11.87 | 2.16 dB |
| Living Score, sensors active | 172 | −27.71 | −11.69 | 1.72 dB |

The original offline test page could omit processors that need a secure context. These results use the corrected browser setup and check for the requested processors before rendering. The comparison covers signal levels. Audio devices, room acoustics and listening volume vary.

## Cinematic close-ups

**Performance → Graphics → Cinematic** starts off. It adds detail to the main view without changing the scene file, water simulation, plant placement or collision surfaces. The comparisons below use Ultra at 1280 × 720 with the same camera and three simulation frames in each pair. The right column uses Fractured slabs at 4K, 70% displacement, 100% vegetation, Dense waterfall and Light detail at zero. Open either image to inspect the edges at full size.

| Ultra | Ultra with Cinematic |
| --- | --- |
| ![Hidden Sanctuary before](reviews/cinematic/sanctuary-before.webp) | ![Hidden Sanctuary with Cinematic](reviews/cinematic/sanctuary-after.webp) |
| ![Through the Ferns before](reviews/cinematic/ferns-before.webp) | ![Through the Ferns with Cinematic](reviews/cinematic/ferns-after.webp) |

**Light detail** starts at 100% when Cinematic is enabled. See the [shot guide and GPU measurements](reviews/PHOTOGRAPHIC-LIGHT.md). Both photographic looks use it in the Physical view. A value of zero keeps the earlier lighting, including the eight-sample ambient occlusion. It leaves the geometry and selected scan in place. The main image and Photo use the chosen lighting. Miniatures and benchmark runs bypass it.

With ambient occlusion on, the full setting measures a surface normal from four neighbours and tests three distances along eight directions in the depth buffer. Each direction contributes its strongest nearby obstruction and a bounded amount of reflected colour. It costs more than the original screen-space shading. Intermediate slider values evaluate both versions. Turn off ambient occlusion to skip both and keep the other lighting changes. Offscreen objects cannot contribute to this effect.

Displacement fades at the nominal waterline. Floods and tides move past this fixed band, and collisions use the original rock. The scan supplies colour. The shader estimates local relief from its brightness, which can also pick up changes in pigment. The shader filters the grain at distance and softens it on wet surfaces. The pool uses the variation in the wave normals across a pixel to soften unresolved highlights. The existing colour controls still apply after this lighting.

The site requests only the chosen rock scan. Both resolutions use the same 4096 × 4096 source. The 2K option downsamples before upload. With mipmaps, a single RGBA texture adds about 21 MiB at 2K or 85 MiB at 4K, excluding decode buffers. Switching scans releases the previous texture. Compact atlases and failed loads keep the original stone. The offline edition embeds all three files, adding about 8.7 MiB to the HTML.

The main camera can split a close scanned rock into four triangles per face, or an especially close placed boulder or plant into sixteen. The extra triangle budgets for scans are 320,000 for rocks and up to 540,000 for plants. Reflections retain the ordinary meshes. Vertex displacement moves each axis by less than 2 cm at full strength and fades near the waterline.

At 1× Sheet tessellation, Dense waterfall takes Ultra from 152 to 228 cells per side. At 2× it goes from 304 to 456. Adaptive Performance can step back to the standard grid and lower the visible detail budget. Fixed captures keep the requested detail. Scored tests use the original settings.

## Motion detail and printing in 1.2.1

### Can the camera move past a leaf without a flash?

We held each shot at 3.17 seconds, disabled film grain and shifted the projection by 0, ¼, ½, ¾ and 1 pixel. Seven views at 512 × 288 and 768 × 432 ran in High detail on Dawn with software Vulkan. **Rainforest A.M.** uses the same settings on both revisions, since its new camera alone changed mean brightness by about 21%. All seven tests compare against 1.2.0.

For each pixel we measured the second difference `Yₜ₊₁ − 2Yₜ + Yₜ₋₁` in 8-bit display luma, excluding the six-pixel border. **RMS** measures how far the result departs from a uniform change. **P99** measures the threshold for the largest one percent of changes. A steep edge crossing a pixel can raise either value even in a clean image. **Detail** tracks average spatial gradient because simply blurring the picture would also lower both scores.

| View | 512 RMS | 512 P99 | 512 detail | 768 RMS | 768 P99 | 768 detail |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hidden Sanctuary | -7.7% | -10.7% | -3.0% | -4.7% | -5.9% | -2.0% |
| First Snow | -0.4% | -0.7% | +0.2% | -0.3% | -0.4% | 0.0% |
| Hemp Garden | -1.0% | -0.6% | -0.6% | -1.0% | -0.8% | -0.5% |
| Rainforest A.M. | -7.0% | -12.2% | -2.9% | -5.9% | -10.5% | -2.5% |
| The Dreaming Reef | -0.9% | -0.6% | -0.7% | -0.7% | -0.7% | -0.8% |
| The White Cut | -0.2% | 0.0% | -0.4% | 0.0% | 0.0% | 0.0% |
| The Sun at Your Back | -7.0% | -9.8% | -2.8% | -4.9% | -7.5% | -2.0% |

Spray and leaf edges made the largest difference in the two forest views and **The Sun at Your Back**. **The White Cut** exposed a problem in the first revision. Adding horizontal and vertical frequencies suppressed diagonal hatching that still fit on the screen, costing 20.5% of local contrast at 512. Using the larger component to test resolution brought the loss down to 0.4%. The small RMS changes in that view and **First Snow** are inconclusive.

[Per-scene results](reviews/pan-study.json) include absolute values, mean luma and the 95th percentile of gradient magnitude. For a browser comparison run `npm run play -- --test --background --quality --pan --gallery` at 512 or replace `--gallery` with `--small` for 768. Append `--scenes=0,329` to sample just two shots in this version. The [browser study](../tests/pan-study.mjs) saves five PNGs and measurements per scene under `.cache/after-pan-WIDTH`. It keeps the app’s normal paused opening and compositor. Use the same machine and scene data for comparisons. These figures measure image stability. Frame rate, interactive latency and real-time cost on a discrete GPU need separate measurements.

### Full-size photo checks

[Photo](GUIDE.md#print-a-frozen-frame) keeps the live water in place. It interleaves full views at subpixel offsets, accumulates in linear display light and feeds rows into a PNG compression stream. **Slow shutter** follows a private simulation trajectory for each layer. For each time step, the image includes current wave, particle and optical state. Eight samples across ¼ s show distinct water motion at 704 × 396 in [three exposures](../renders/Shutter.webp).

| Hidden Sanctuary | Samples per pixel | Passes | PNG bytes | Elapsed |
| --- | ---: | ---: | ---: | ---: |
| 3840 × 2160, first run | 4 | 16 | 10,576,834 | 66.08 s |
| 7680 × 4320, revised | 1 | 16 | 38,147,614 | 74.76 s |
| 15360 × 8640, revised | 1 | 64 | 133,047,577 | 324.23 s |

These are completed software Vulkan renders, including PNG encoding. The 16K file was checked for chunk integrity, decoded byte count and recovery of the saved scene. The proof viewer reads native pixel regions from the rendered layers. A complete 16K RGBA frame would use about 531 MB before work buffers, so the app streams a smaller overview and decodes individual regions for inspection. Clipboard size and memory limits vary by browser.

![Matching 16K crops. On the left, repeated dots interrupt the reflected ripples. On the right the same wave crosses a shared mirror view.](../renders/Reflection-16K.webp)

An early print shifted the reflected view with each interleaved sample. That produced the periodic dots at left, especially at the center of the pool. The revision at right shares one mirror projection for each fixed pose and addresses it from each sample’s actual ray. Open the image at native size to compare. Fine residual grid patterns can still appear near high-contrast edges at 8K. Try more samples and a larger per-pass budget where memory allows.

## Spatial reconstruction in 1.2

For a steady screen size try [Performance → Render scale](GUIDE.md#device-limits). At 75% the renderer shades about 56% of the pixels, then reconstructs the image with one [WebGPU pass](../packages/waterfall-core/src/gpu/reconstruction.wgsl). It runs after a two-scene composition. Native skips it entirely. The world, UI and final picture each keep independent resolution controls. This is single-frame spatial filtering. It works without motion vectors.

![Native, simple resize at 67%, reconstructed 67% and reconstructed 50%, with the same detail regions in four scenes](../renders/Reconstruction.webp)

The columns show **native**, **67% with bilinear resizing**, **67% with reconstruction**, and **50% with reconstruction**. Open the image at actual size to inspect the spray, threads at the lip, buildings and lens. The shader uses a bounded cubic correction and follows the most continuous diagonal in a twelve-texel neighbourhood. The comparison used 40% sharpness. Higher values can exaggerate speckling.

### Matched software study

Each cell gives **elapsed time relative to native · luma PSNR in dB**. Lower time and higher PSNR are better. The target was 768 × 432, High detail, on Dawn with a software Vulkan adapter. We reset the camera and simulation, loaded the texture atlas, advanced seven groups of eight water ticks, rendered a warm frame, then timed one complete draw to queue completion per setting. This small sample includes CPU scheduling noise. It estimates the cost of drawing these views on this machine. Hardware frame rates, browser compositing and 4K timings need separate tests.

| View | 75% | 67% | 50% |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 79% · 31.01 | 70% · 30.21 | 61% · 28.16 |
| One Step from the Edge | 85% · 37.50 | 68% · 36.16 | 63% · 32.81 |
| Rain on the Desktop | 86% · 26.80 | 97% · 26.05 | 69% · 24.65 |
| Reservoir of Air | 77% · 31.02 | 88% · 30.43 | 53% · 28.21 |
| A Fire in the Snow | 78% · 31.00 | 79% · 30.12 | 61% · 27.72 |
| Liquid Negative | 84% · 37.51 | 77% · 36.88 | 55% · 27.99 |
| Catchment | 78% · 30.19 | 73% · 29.41 | 60% · 27.53 |
| Blackwater Exchange | 75% · 27.92 | 65% · 27.30 | 61% · 25.19 |
| The White Cut | 62% · 19.03 | 73% · 13.68 | 51% · 13.55 |
| Nobody at the Terminal | 77% · 26.41 | 73% · 25.29 | 60% · 22.44 |
| **Median** | **78% · 30.59** | **73% · 29.77** | **60% · 27.63** |

At 67%, the median PSNR for bilinear resizing of the same source buffers was 29.66 dB. The most visible difference was contrast. The median ratio of high-frequency detail to native was 0.58 with reconstruction and 0.45 with bilinear resizing, measured as the RMS difference from each pixel to its four direct neighbours. Texture phase matters. Fine hatching in The White Cut changes spacing at smaller sizes. For print looks and very fine lettering, stay at Native.

Eight samples of One Step from the Edge span 117 ms. We compared adjacent-frame luma differences with the same native sequence. The RMS difference from native was 4.60 code values at 67%, compared with 4.75 for bilinear resizing. This narrow check cannot predict shimmer on every surface. At 50% fast droplets can disappear between samples. The pass reads only the current frame, so it does not carry a trail across a cut.

[Reconstruction tests](../tests/reconstruction.test.mjs) cover profile validation, size rounding, single-pass composition, native bypass, wave state, diagonal edges and extended color. For a browser check run `npm run play -- --test --limits --smoke-only`.

## Scene changes in 1.1.3

- At 4K High SDR, the end of a live transition reused display targets that previously required another 187.22 MiB of allocations. The command audit checks the original wave grid stays with its own scene. Blending still draws two scenes every frame.
- With Rain on the Desktop the preparation test skipped 502,200 invisible hemp vertices. Two bank passes now submit about 2.76 million vertices, down from 3.77 million. The amount saved depends on the scene.
- In a 64-switch Chrome test, 53 samples previously caught a panel revealing itself again. With the same element kept open across theme changes, that count fell to zero.
- Preparing both A/B settings in one loop took a median 0.186 ms over 1,024 measured steps here. Running the two independent interpolations took 0.242 ms. This measures JavaScript work alone.

To reproduce, run `node tests/fader-study.mjs`, `node tests/scene-handoff.test.mjs` and `npm run play -- --test --switch`. Repeat the last command with `--theme-switch`, `--limits` or `--crossfader --smoke-only`. Add `--background` to limit CPU contention during browser checks. Compare hardware with the live monitor. The command counts and software-browser tests above cannot establish your laptop's frame rate.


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

Version 1.0.1 lets the [frame pacer](../packages/waterfall-core/src/sim/frame-pacing.ts) submit between batched queue notifications. Its adaptive limit is at most 18 outstanding submissions, or two during startup and on software adapters. The [pacing tests](../tests/pacing.test.mjs) model delayed and missing notifications with and without timestamps. The [trace tests](../tests/frame-log.test.mjs) replay 100 FPS, 10 FPS, a full queue with zero submissions, then recovery. These are synthetic checks. They do not measure a graphics card.

## Getting High to run smoothly

1. Check the adapter label. **Software adapter** means rasterization is using a CPU path. **GPU unavailable** in the timing row means the browser did not provide timestamp queries. These are independent.
2. Compare **High** at fixed **1080p** and **4K** in the same scene at the same aspect ratio. The latter has four times as many pixels. With reflections enabled, [High](../packages/waterfall-core/src/gpu/renderer.ts) uses a half-width, half-height reflection and a 256² wave grid. At 4K, Ultra uses a full-resolution reflection and a 512² grid. **Performance → Ultra pool reflections → Half size** halves each side of that reflection. On a shared RTX 4090 at 1080p, medians across ten scenes put the reflection pass at 4.5–6.9 ms on Ultra before it filled depth, 2.2–3.2 ms after, and 0.9–1.5 ms at half size. High fell from 1.8–2.5 to 0.9–1.5 ms. The depth fill changed no byte of the picture. Half size changed 0–13% of pixels by more than two levels out of 255.
3. For interactive viewing, try Auto with a target the display supports. The [resolution governor](../packages/waterfall-core/src/sim/performance.ts) can scale Auto dimensions and budget a smaller incoming image for the next blend. Fixed output dimensions stay fixed. Actual FPS depends on the scene, browser and hardware.
4. If only transitions stutter, compare a longer hold and a cut against a morph. A longer hold gives the worker and staged vertex uploads more time. A cut avoids rendering both worlds together.
5. For a browser comparison, keep the monitor enabled in both runs. Use the same scene, quality, camera, dimensions, output range and refresh rate. Capture several repeats after assets finish loading. Compare p95 and maximum gaps alongside averages.

## What the files contain

**Download trace** and **Apps → Event Viewer → Export debug** include the selected scene, recent edit history, device order, audio decks, speaker delay status and event summaries. Open the monitor before reproducing a graphics problem to include frame timings. The audio and edit details are available even with the monitor closed.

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

## Where version 1.1 spends CPU time

The largest gain during interaction was on the upstream river. The contact test can rule out airborne drops before doing an expensive search along a curved channel. With a pinned pour above the Horseshoe lip, the simulation used **0.78 ms** of the 16.67 ms frame budget at 60 Hz, down from **9.25 ms**. The rest of the frame still has to fit, including drawing and presentation.

| Work on a single CPU thread | Before | After | Reduction |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary, full landscape | 394.26 ms | 189.61 ms | 52% |
| Hidden Sanctuary, preview landscape | 175.03 ms | 102.96 ms | 41% |
| The Lost Spillway, full landscape | 516.02 ms | 224.87 ms | 56% |
| The Lost Spillway, preview landscape | 211.34 ms | 113.59 ms | 46% |
| Pinned pour with 340 bodies, Horseshoe profile | 9.253 ms | 0.783 ms | 92% |
| Same terrain and pour, Victoria profile | 1.780 ms | 0.196 ms | 89% |
| Same terrain and pour, Natural profile | 0.529 ms | 0.113 ms | 79% |
| Lunar Dub, evaluate live settings | 0.237 ms | 0.146 ms | 38% |
| Bees in the Amp, evaluate live settings | 0.446 ms | 0.138 ms | 69% |
| Blend settings between the first two scenes | 0.252 ms | 0.174 ms | 31% |

These are paired medians from the development builds before and after the CPU changes, measured with Node 20.20.0. Both versions ran on the same machine in alternating order. Each row measures a separate task. The landscape work runs on scene changes, while the final six rows cover work repeated during motion.

- **Landscape.** Five fresh builds per version and detail level include [mesh generation](../packages/waterfall-core/src/gpu/landscape.ts), terrain, the scanned surface field and grounding plants. Reuse coordinates and leaf profiles, then traverse triangle indices directly. The resulting buffers matched byte for byte in 16 scene and detail combinations. Browser scheduling, uploads, compilation and drawing are outside this measurement.
- **River.** Load Niagara's terrain and pin a pour at x = −0.72, z = −4. Each sample advances the [simulation](../packages/waterfall-core/src/sim/dynamics.ts) by two 1/120-second ticks. Each version ran three rounds of 45 warm-up frames and 60 measured frames, giving 180 samples per profile. The median body count was 340 and the paired runs finished in identical states.
- **Live controls.** Reuse the [settings](../packages/waterfall-core/src/sim/modulation.ts) that remain unchanged during a frame. Compare animated and blended settings at three positions for each of the 376 scenes in the test build, then time 1,497 samples per version for each example.

## Historical Showcase study

Two saved [Chrome Showcase profiles](../tests/tour-performance.mjs) used SwiftShader, a reduced canvas, shortened holds and two laps each. Each file contains 106 draws including 12 morph starts. The table adds the measured tour-advance and stage-draw sections. The partner constructor is nested in those sections. Adding it again would double count. These elapsed CPU times exclude much of the rest of the frame, asynchronous GPU work and presentation.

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

[Preparing the next stage](../packages/waterfall-core/src/gpu/stage.ts) during the hold moved work away from the transition. The two initial draws still took 567.6 and 650.1 ms, accounting for 82% of the summed measured sections in the staged profile. That is why opening **Tours** from a free stage now asks the existing landscape worker to prepare the first Showcase cue. Playback starts immediately when requested. Pressing **F** directly or choosing Showcase before preparation finishes can still take the cold path.

Before the 1.1 landscape changes, an isolated Node 20.20.0 run measured **Grand Canyon · The Lost Spillway** after one warmup. In five fresh-cache pairs, the median synchronous geometry build took **539.259 ms** and a cache hit took **0.055 ms**. The vertex array alone occupied 76,157,376 bytes. A cache hit still needs GPU uploads and drawing. The lookup measurement cannot predict the end-to-end gain from opening Tours.

### Returning to the first scene

The next scene in a tour is often far away in the library. [While the final shot holds](../packages/waterfall-core/src/launch.ts), the worker can prepare the first scene for another run. This also keeps a speculative neighboring preset out of the queue. The normal player still ends a non-looping tour.

The two compressed runs below each covered 106 draws and 12 morph starts. The first lap followed preparation in the Tours menu. The second began directly after the first. The script advances the tour by 0.2 s at each draw so the software adapter can exercise the transitions.

| Measured CPU sections | Prior prefetch | Tour-aware prefetch |
| --- | ---: | ---: |
| Opening draw after Tours | 61.2 ms | 70.3 ms |
| Opening draw on immediate replay | 366.5 ms | 10.3 ms |
| First morph start | 27.2 ms | 26.4 ms |
| Other 11 morph starts, mean | 1.34 ms | 1.30 ms |
| All draws, p95 | 27.2 ms | 7.3 ms |
| Draws over 16.67 ms | 6 | 4 |

Replay improved in this pair. The first opening was slower, and two later hold frames still took 56.4 and 43.3 ms during the first lap. The first transition exceeded a 60 Hz CPU budget too. A longer real-time hold gives the worker more chances to finish, but uploads, initial program setup and GPU work can still delay presentation. Judge playback on a graphics card with a frame trace.

## Startup and previews

### Firefox on an ultrawide display

Laptop (`?lite=1`), Ultra light (`?lite=ultra`) and `?lite=quick` use the Quick shaders on desktop. Use one option alone, without a scene link. Quick keeps the controls and camera framing at the window size and starts the water at a lower resolution with simpler shaders. It caps playback at 30 FPS. Remove the query for the usual picture. See [Quick startup and results](FIREFOX-QUICK.md).

The [startup suite](GUIDE.md#verification) for Firefox, Opera and Google Chrome measures the time from navigation until the launch screen disappears. It also checks that four main frames complete and the simulation clock advances. A queue notification can arrive late in Firefox. Neither milestone measures physical display time.

On a GeForce RTX 3080 Ti with a Xeon E5-2687W v3, Firefox 162.0.2 on Linux ran the hosted 1.28.0 opening from a local server. The test used a virtual X display and explicitly enabled WebGPU in each temporary profile. With no bandwidth limit, a fresh profile took 26.40 s at 3440 × 1280 and 26.42 s at 1920 × 1080. Both returned in 3.57 s. Auto fit started the ultrawide canvas at 1920 × 714.

The first WebGPU pipeline requests overlapped for about 21 seconds. Even after the opening scene was ready, compiling effects for a possible next scene could delay the fade. On Firefox with early pipelines, the first prediction now fetches terrain only. An immediate scene change may have to wait for its shaders.

Two first visits per version at 3440 × 1280, Unrestricted, 24 Mbit/s. The comparison uses the same opening assets and a rebuilt script for the change. Each cell lists both runs in seconds.

| Milestone | 1.28.0 | First prediction fetches terrain only |
| --- | ---: | ---: |
| First main frame completion | 24.81, 24.21 | 24.29, 24.40 |
| Launch screen hidden | 28.26, 27.51 | 24.90, 25.17 |
| Fourth main frame completion | 30.66, 30.01 | 24.92, 24.80 |
| Launch screen hidden on repeat | 3.45, 3.35 | 3.34, 3.39 |

The change reduced the pause after the first frame. The initial pipeline cost remains. One separate Auto fit repeat with the change reported a WebGPU out-of-memory error before the first frame. It did not recur in two further pairs under the same conditions.

### A desktop start after preview 36

Compiling shaders takes most of a first visit. The page now loads its [shaders in a file of their own](../packages/waterfall-core/src/first-pipelines.ts) and starts compiling when the graphics device is ready, before the app arrives. Each pipeline gets a [module with only the code it uses](../packages/waterfall-core/src/gpu/shader-source.ts), and the opening scene's own effects compile beside the shared passes. Before this the first frame built six pipelines one after another. Scene copies, tour copies and search indexes are [built when first read](../packages/waterfall-core/src/sim/once.ts). The [instrument editors](../packages/waterfall-core/src/ui/instrument-studios.ts), about a quarter of the app, load behind the opening.

Medians of five interleaved visits per build, with quartiles in brackets, on an RTX 4090 in headless Chrome 154 at 1280 × 720. A first visit had an empty browser and driver cache. The laptop rows slow the network to 24 Mbit/s and the processor by four, not the graphics card. The machine was busy with other work and had four cores to give, so compare the columns and not the seconds.

| Milestone | Before | After |
| --- | ---: | ---: |
| First visit, app code has run | 1.8 s (1.7–1.9) | 0.7 s (0.5–0.9) |
| First visit, first frame finished | 39.7 s (34.2–47.0) | 31.0 s (22.4–33.3) |
| Return visit, first frame finished | 9.0 s (8.8–12.0) | 4.6 s (4.4–6.0) |
| Laptop, first visit, app code has run | 6.1 s (5.7–6.1) | 2.8 s (2.6–2.8) |
| Laptop, first visit, first frame finished | 39.8 s (32.6–43.6) | 24.6 s (24.4–35.5) |
| Laptop, return visit, first frame finished | 14.5 s (10.9–16.2) | 6.4 s (6.1–7.5) |
| Laptop, first visit, longest main-thread task | 4.5 s | 1.8 s |

Script for a first visit stays at 2.9 MB compressed. About half a megabyte of it no longer holds up the start. Requested textures and buffers peak at 694 MB in both builds, and at 656 MB before the first frame.

Phones, tablets and software adapters start compiling when they did before. An iPhone or iPad still compiles one pass at a time. The [phone test](../tests/mobile-start.test.mjs) requests the same 68.9 and 77.6 MiB for a first frame as before. Phones fetch the instrument editors after the first frame.

### Earlier startup measurements

The [earlier startup measurements](GUIDE.md#measurements-during-development) used Chrome 154 with SwiftShader at 384 × 216. Those single runs preceded the current scene set. First submission moved from 1,049 to 1,107 ms. The first queue completion moved from 13,577 to 11,731 ms and the first twelve material layers from 84,216 to 45,218 ms. Detailed assets finished earlier while initial submission was slightly slower.

A cold 1.1 run in Chrome 154.0.8037.57 used SwiftShader at 384 × 216. The first content paint arrived at **252 ms**. The first WebGPU submission arrived at **1,088 ms**, and its queue notification at **16,159 ms**. The next four submissions advanced the simulation clock. The landscape worker reported ready at 16,483 ms and the first twelve material layers at 49,802 ms. The run made one geometry request and zero canvas readbacks. Resource requests initiated by the first submit totaled 4,060,205 encoded bytes. The longest recorded main-thread task was 271 ms.

The launch clip is visible while the software device works. The delay between submission and completion includes outstanding work and notification delivery. This run cannot estimate launch latency on a 4090.

The [desktop test](../tests/performance-trace.mjs) measures from clicking **Live tiles** to observing the attached preview canvas and to its first queue notification. The first number includes the 360 ms debounce, setup and browser scheduling. The second includes raster work and notification delay. In the 1.1 desktop run the preview was attached after **546 ms** and the queue notification arrived after **2,976 ms**. That run used SwiftShader and a fresh profile. A previous gallery hover measurement timed only Lit and layout.

### Library pictures

The pictures of the scene and tour libraries [come with the app](../packages/waterfall-core/src/sim/shipped-pictures.ts), 6.8 MB for 531 scenes. A tour shows its first scene. Before, each visitor's graphics card drew them one at a time, and again after every update. A card downloads its picture when it scrolls into view and stops if it leaves. After 8 seconds without an answer the page draws the scene. Start downloads none of them.

[`npm run pictures`](../build/scene-pictures.mjs) builds the app and draws what is outdated: the scenes whose [finished settings](../build/picture-source.mjs) changed, or all of them after a change to the code or textures that draw them. A scene's own sound settings don't count. A picture that still looks the same keeps its file. The [list](../packages/waterfall-core/src/sim/shipped-pictures.json) names, for each picture, the look it was drawn from, so a merge of two branches can't hide an old one. A [test](../tests/pictures.test.mjs) fails while a scene or tour has no current picture. If one is missing anyway, and in the offline edition, the page draws it.

The scene library builds the cards around the current scene first and [the others between frames](../packages/waterfall-core/src/ui/browser.ts). Later collections hold their place, so the list keeps its length. Scrolling further than the cards reach builds the ones in view at once.

Chrome with an RTX 4090 at 1440 × 900 on a busy computer (load 28 to 55), first visits, three to five runs each. From the click until every picture in view is there:

| | 1.4.0 | With pictures |
| --- | ---: | ---: |
| Scene library, 10 pictures | 2.4 to 4.0 s | 0.30 to 0.64 s |
| Tour library, 11 pictures | 2.4 to 5.3 s | 0.24 to 0.61 s |

On a 1.6 Mbit/s line, scrolling through the whole scene library finished 9 to 110 of 513 downloads. The last cards had their pictures 0.6 to 1.0 s after the scroll ended in four runs, and 2.6 s in a fifth.

### Scene library in 1.2

The [library](../packages/waterfall-core/src/ui/browser.ts) shares its event handlers across cards. Lit keeps the full grid while a search is active, so clearing the query can restore the same buttons. [Chrome 154.0.8037.57 at 1200 × 800](../tests/ui-performance.mjs) timed 25 samples after two warmups, including Lit updates and synchronous layout. Opening includes removing the component. Hover samples average ten card changes. The two development builds had different catalog sizes as scenes were added.

| Browser CPU work | 409 presets, median | 417 presets, median | 409 presets, p95 | 417 presets, p95 |
| --- | ---: | ---: | ---: | ---: |
| Open the library | 22.8 ms | 17.0 ms | 39.2 ms | 19.2 ms |
| Search for Lunar Falls and clear | 20.0 ms | 10.0 ms | 30.1 ms | 12.0 ms |
| Change the inspected card | 0.25 ms | 0.24 ms | 0.31 ms | 0.27 ms |

A second run with 417 presets measured 17.6 ms median and 26.6 ms p95 for opening, 7.5 and 7.8 ms for search and clear, and 0.24 and 0.30 ms for hover. Both open medians still exceed a 60 Hz frame budget before painting or drawing the preview.

[A separate WebGPU test](../tests/preview-study.mjs) enables library autoplay, opens Hidden Sanctuary twice and takes a screenshot before each close. Each column is one run with a fresh Chrome profile, SwiftShader, a 1440 × 900 window and a paused 360 × 225 main canvas. Times start at the click for each visit.

| Milestone | Before | 1.2, run 1 | 1.2, run 2 |
| --- | ---: | ---: | ---: |
| First visit, request a live canvas texture | 771 ms | 279 ms | 355 ms |
| First visit, first queue notification | 9,064 ms | 5,867 ms | 6,232 ms |
| First visit, insert the detail image | 9,078 ms | 5,885 ms | 6,250 ms |
| First visit, second queue notification | 14,041 ms | 10,950 ms | 11,408 ms |
| Reopen, insert the cached detail image | 189 ms | 28 ms | 31 ms |
| Reopen, request a live canvas texture | 177 ms | 7,443 ms | 6,966 ms |
| Reopen, first queue notification | 10,327 ms | 13,232 ms | 12,662 ms |
| Reopen, second queue notification | 18,455 ms | 19,753 ms | 19,143 ms |

On first entry the [thumbnail renderer](../packages/waterfall-core/src/gpu/scene-stills.ts) copied a 384 × 216 live opening and scaled it to 256 × 144, saving a second rendering of the same scene. On return the image decoded by 29 and 31 ms. Both 1.2 runs still had one older live draw outstanding. The software renderer waited for that draw before requesting another texture. **Live motion took longer to return** in both runs. An intermediate version submitted a second live draw immediately. It requested the texture at 29 ms but still waited until 12,892 ms for the first notification. These timings include browser scheduling and work left in the software queue. They do not measure presentation on a graphics card.

Only packages/waterfall-core/public preset openings can supply a thumbnail. With reduced motion, the library starts with stills. The [browser check](../tests/pictures.mjs) follows the same generated image from a preset card to the detail panel, tour list, selected tour and cue editor. It checks that the main scene and camera stay unchanged. The [interface test](../tests/interface.mjs) uses an isolated HTTPS origin to verify that the next library can use a saved cover without drawing it again and that changing the release version invalidates that cover.

The [preview pacer](../packages/waterfall-core/src/ui/preview-pacer.ts) remembers outstanding work across selections. On a software adapter it admits one live draw and wakes the latest selection when that draw finishes. Hardware retains the adaptive queue for browsers that batch completion notifications. In a [deterministic test](../tests/pictures.test.mjs), 100 rapid software selections started just the first and last, while five hardware submissions could proceed before the first notification.

## Reproducing the study

| Command | Scope |
| --- | --- |
| `node tests/pacing.test.mjs` | Deterministic pacing and trace checks |
| `node tests/performance-study.mjs --cpu` | Measure landscape, preview, pinned pour, live settings and morph costs for this checkout. Run it on each version of interest with the same Node version and no other load. |
| `npm run test:firefox -- --headed` | First visit and repeat in Firefox after `npm run build` |
| `npm run play -- --test --startup` | Cold startup, material readiness, mesh requests and queue notifications |
| `npm run play -- --test --desktop` | Live tile response and rotation |
| `npm run play -- --test --background --interface --ui-performance` | Lit and layout timings, responsive controls and preview cancellation |
| `npm run play -- --test --background --smoke-only --pictures --preview-study` | First and repeat library opens, live texture requests, queue notifications and image decode |
| `npm run play -- --test --background --smoke-only --pictures` | Reduced motion, rapid search and real preset images reused across tour views |
| `node tests/pictures.test.mjs` | Shipped pictures, cache versions, aborted jobs, request priority and shared live openings |
| `npm run play -- --test --quality --small --scenes=355,357,362,389` | Render the river, impact, maple and power station in Chrome at High and 768 × 432. Scene numbers here start at zero. |
| `npm run play -- --test --benchmark` | Unscored course, score download, scene restoration and trace download |
| `npm run play -- --test --tour-performance` | Two compressed laps with direct entry |
| `npm run play -- --test --tour-performance --prewarm` | First lap after waiting for Tours preparation, second lap with direct entry |
| `node tests/performance-study.mjs .cache/tour-profile.json .cache/tour-prewarm.json` | Summarize the two generated files and measure opening geometry. Omit both paths to run the geometry check alone. |

The WebGPU browser tests explicitly request SwiftShader. For sustained hardware results, use the in-app monitor and scored courses in the actual browsers and report the adapter, browser version and display refresh rate.
