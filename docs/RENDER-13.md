# Renderer 1.3 performance and fidelity

The reference is the same 1.3 candidate with Wet patterns, Dye, branches, material masks and print curves, before this renderer pass. Both versions use the same scenes, meshes, clocks, light directions, wave steps, render sizes, shadow cadence, quality levels and Photo rays. Measurements here cover software WebGPU. A 4K desktop GPU and an integrated laptop GPU need separate traces.

## Geometry on screen and in sunlight

The terrain worker groups 128 adjacent triangles per box. Only plain stone with fixed coordinates qualifies. The camera and its reflection test the boxes separately, including the unshifted reflected lens in an interleaved Photo. Removing a range requires twenty consecutive invisible boxes. Short gaps, animated plants, river edges, architecture, warped projections and snapped vertices keep their original draws. Every retained triangle keeps its vertex IDs and order. The main solid depth fill uses the same ranges as the material pass.

The shadow map uses the sun’s viewpoint, independent of the camera. In a large planted gorge with a steady sun and moving foliage, the first animated refresh after the initial draw saves fixed terrain and scanned stone in light space. Later refreshes start with a full depth copy and rasterize the complementary geometry. Wind, branches, machines, channel deformation and cutout foliage keep their own depth tests. A changed light, different terrain, warp, Low quality, disabled shadows or released targets retire the copy. Previews never reserve it. The main view and its transition partner share a limit of one 3072 × 3072 depth image, **36 MiB**. The cost is a full copy per refresh and an extra pass on the first save. A held pose with unchanged shadow inputs performs no copy.

Submitted work in High detail, at the same camera pose, from `node tests/webgpu-study.mjs --refresh` on each tree. The test advances the simulation clock through two shadow refreshes after the initial draw. The first two columns combine the main and reflected bank draws with the solid depth fill. The last two include every draw on that refresh.

| Scene | Bank vertices before | After | Shadow bank vertices before → after | Shadow scan indices before → after | Draws before | After |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hidden Sanctuary | 3,748,572 | 3,042,780 | 1,286,505 → 167,145 | 4,585,437 → 1,317,306 | 64 | 80 |
| One Step from the Edge | 3,748,572 | 1,551,708 | 1,286,505 → 167,145 | 4,585,437 → 1,317,306 | 53 | 85 |
| Rain on the Desktop | 3,990,900 | 3,336,564 | 1,380,459 → 206,955 | 5,804,565 → 2,536,434 | 50 | 68 |
| Reservoir of Air | 270,126 | 270,126 | 90,042 → 90,042 | 0 → 0 | 21 | 21 |

The extra calls make this a tradeoff. A view of the whole gorge can remove fewer triangles. The same script without `--refresh` measures a repeated hold and prints all ten test scenes. These are command counts. The renderer still has to shade the visible pixels.

## Inactive work and resource limits

* A disabled mirror binds a fresh black texel and releases the reflection pair. At 3840 × 2160 that saves about 94.9 MiB on Ultra or 23.7 MiB on High. A cut cannot leave the old reflection in a material with residual gloss. The existing intrinsic reflection rules for blood, magma and mud remain in force.
* Sky capture and post-processing have their own frame layouts. The largest scene or post layout uses 12 sampled fragment textures, down from 16. The full material and height masks still fit. Sky inputs survive wave-buffer flips and unrelated target changes. Each of the five sky filters reads just the preceding level.
* Shafts and lamp haze can skip the 16 highlight taps when both bloom and halation are off. With all four off, finishing skips nine glow reads per pixel. Signal damage computes its noise only where enabled. Zero grain keeps the stock, contrast and exposure and skips four filtered noise samples per output pixel.
* A queued scene requests optional pipelines with `createRenderPipelineAsync`. Shared layouts, in-flight work and masked variants survive a handoff. Every way to another scene waits for its land and its pipelines, and the scene on screen plays on until then: a pick, a morph, the die, a tour that starts, Next and the end of a hold. A morph waits for what a blend of the two draws as well, and for its mesh, so it starts late instead of stopping on the way. The clock of a tour neither runs on nor catches up. For a scene that comes beside another, the pipelines begin one after the other, so the picture stays smooth. If one fails twice, the scene on screen stays, and a tour passes over the scene that needs it. Only a pick made in the middle of a morph or a fade holds the last picture still. While a scene plays, a desktop compiles the effects of every other scene one at a time, so a later switch seldom has to wait. During the hold of a tour it goes on with the three stops after the next one instead. A quick one goes first. The slow ones follow only once frames kept coming while an effect compiled, and a browser that stops drawing for one, as Firefox does, prepares no more. An effect starts only while the scene holds its pace, never in a recording, a pause or a hidden page, and slow frames beside it never lower the resolution. A phone still draws first and keeps its own pipeline. Compute setup, texture uploads, mesh construction and surprise effects can still cost time.
* Frozen Photo retains one world-space caustic image and sky for each held pose. Eight Ultra rays with a 512 × 512 wave grid and three spectral bands submit 4,718,592 beam indices instead of 37,748,736. The eight views each still shade the pool and their own subpixel image. Moving shutters, new batches, wave steps and material changes invalidate reuse. A print from a lower-detail live view keeps its actual wave grid.

## Scene changes and startup

Run the current `tests/webgpu-study.mjs` script with `node tests/webgpu-study.mjs --refresh --compile` on both trees to count creation requests after the renderer constructor on a fresh mock device. Each scene gets a prefetch and a staged blend request. The draw follows all promise completions. The two shadow pipelines previously built in the constructor now appear among queued requests when shadows are enabled. A disabled shadow setting needs neither pipeline.

| Scene | Async requests before → after | Synchronous preparation before → after | Synchronous first draw before → after |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 0 → 7 | 3 → 0 | 2 → 0 |
| Rain on the Desktop | 0 → 5 | 1 → 0 | 2 → 0 |
| Masked effects | 2 → 27 | 7 → 0 | 16 → 0 |

The last row adds a height mask, rain, shards, ice, lenses, toasters and shutter history. These counts say where compilation starts. A real driver's completion time can exceed the interval before the cut.

Opening geometry now uses the existing landscape worker while the main thread creates the common shader modules and pipelines. A missing or blocked worker falls back to the synchronous path. The worker's ten-second timeout also applies to opening. The scene key is read again before the first draw.

In the isolated worker check on Chrome 154 with two logical CPUs, preparing Hidden Sanctuary synchronously took 279 ms hosted and 261 ms from a file. The hosted worker took 485 ms and the offline worker 423 ms, with 30 and 26 animation callbacks respectively. A cache hit then took under 1 ms. Worker startup and transfer increase elapsed time in isolation. Overlap with the rest of loading determines what happens in the application.

A cold hosted launch of the default **In One Breath** tour used real Chrome 154.0.8037.57 with SwiftShader, a 384 × 216 viewport and two logical CPUs. Each row comes from the same pair of launches. Times are milliseconds from navigation except for the long task duration.

| Launch event | Before | After |
| --- | ---: | ---: |
| First contentful paint | 364 | 368 |
| Longest reported main-thread task | 486 | 490 |
| First submission to the canvas | 1,593 | 1,735 |
| First queue completion | 51,324 | 49,378 |

The worker finished by 1,651 ms. The startup resource measurement rose from 5.45 MB to 6.74 MB. The same 1.28 MB terrain worker script formerly requested for the next scene now arrives before the first frame. The first submission came 142 ms later in this pair. The second submission also arrived later, at 8,921 ms versus 1,597 ms. Neither run had a complete picture then. Software rendering dominated time to the first complete picture. One pair cannot establish a startup speedup or a reliable difference in long task duration. The worker lets controls and loading feedback run during terrain preparation. A slow transfer may still delay the first picture.

## Matched image checks

The native WebGPU pairs used Dawn with Vulkan on Mesa llvmpipe 25.2.8, LLVM 20.1.2, one raster thread and all 24 decoded 2048 × 2048 material layers. The comparison waited for queue completion and read back images separately after each frame. Setup includes first-use shader compilation. Both renderers share a driver cache and the reference starts first, so the paired timings exclude setup. Across the runs below, 949 images matched byte for byte and 12 unused reflection images matched as uniform black at different sizes.

With High detail at 512 × 288, each scene contributed an initial draw, two advancing warm-up frames and nine timed frames. The simulation advanced two fixed steps per frame while the camera turned. All **492** comparisons matched byte for byte, including the first frame, shadow refreshes and every mip of the sky. The timing columns sum the nine timed frames for each scene.

| Scene | Texture comparisons | Before, ms | After, ms | Less time |
| --- | ---: | ---: | ---: | ---: |
| Hidden Sanctuary | 168 | 14,080 | 12,489 | 11.3% |
| One Step from the Edge | 168 | 10,253 | 8,800 | 14.2% |
| Rain on the Desktop | 156 | 9,837 | 8,408 | 14.5% |
| Total | 492 | 34,170 | 29,697 | 13.1% |

The largest changes occur on frames with a shadow refresh. For example, on One Step from the Edge the three refreshes took 1,520, 1,499 and 1,345 ms before and 1,044, 1,112 and 872 ms after. The in-app `gpuMs` sample starts after shadow work. Use queue completion or a device trace to study that difference.

A second High run stressed Hidden Sanctuary at 448 × 252 with Wet patterns, Dye, branches, a height mask, digital breakup and shutter history. The **189** comparisons included both pigment surfaces and all mask attachments. Six timed frames took 10,121 → 9,104 ms. Cold shader work remains expensive. In this run the first advancing warm-up cost 4.69 → 12.71 seconds, following initial draws of 62.04 → 9.95 seconds. Driver cache order makes those startup costs unsuitable for comparing frame rates.

Two Low checks at 512 × 288 turned off shadows, reflections, bloom, halation and lamp haze. With shafts off, three timed frames took 3,084 → 2,991 ms. Setting shafts to 30 gave 3,187 → 3,073 ms. These short runs primarily test the disabled paths. Of 168 comparisons, 156 matched byte for byte. Each remaining comparison verified that a large unused mirror and its replacement texel were both completely black.

For frozen Photo, eight Ultra exposures of Hidden Sanctuary at 384 × 216 per pass covered all four interleaved offsets of a 768 × 432 print with two rays per output pixel. **112** comparisons matched byte for byte, including linear light, the caustic map, the reflected image, depth, shadow depth and every sky mip. After the first exposure set up the shared light, the other seven took **8,680 → 5,537 ms** in total, a 36.2% reduction on this software path. Every exposure still renders its own refracted water surface.

### Chrome image and timing

The final High build and the reference produced identical 571,655-byte PNGs for Hidden Sanctuary in Chrome 154 at 768 × 432. The test used the single-file application, six logical CPUs, SwiftShader and a fixed camera at 3.17 seconds after material readiness.

An earlier version of the culling and shadow changes used a shorter threshold of ten invisible boxes per range. On that build a full nine-frame timing in Chrome was effectively flat. Total time to queue completion was 379,291 → 380,616 ms, up 0.35%. Median CPU submission time was 0.9 → 1.0 ms. The repeat with the final renderer finished the image comparison but terminated with status 143 before reporting all nine timings. The final browser timing remains unverified.

## Reproduction

Run `node tests/render-13.test.mjs` and `node tests/webgpu-audit.test.mjs` for command and resource checks without a GPU. The tests exercise moving and snapped cameras, branch growth, light changes, shared resources, filter and mask bindings, early cuts and failed compilation hints.

The paired readback runner takes two local source trees and an existing Dawn Node binding. Use the candidate as the working directory and pass the other tree as the first argument. Its dependencies must already resolve. The default fixture supplies deterministic test material layers. To use decoded scene materials, set `CASCADE_MAPS` to a local directory holding the 24 raw 2048 × 2048 RGBA layers named in the script.

```sh
export LP_NUM_THREADS=1 CASCADE_DAWN=/path/to/dawn.node
node tests/render-pairs.mjs /path/to/reference 0 390 370
WIDTH=448 FRAMES=6 PATCH='{"patternMix":85,"dyeEnabled":true,"riverEnabled":true,"dyePaper":80,"maskBloom":80,"gradeFloor":1,"branchCover":1,"branchRoots":0.5,"vineRock":1,"vineReach":1,"growSeconds":5,"glitch":0.24,"shutter":0.52}' node tests/render-pairs.mjs /path/to/reference 0
WIDTH=512 FRAMES=3 PATCH='{"quality":"Low","reflection":0,"shadows":false,"bloom":0,"halation":0,"shafts":0,"lampMist":0}' node tests/render-pairs.mjs /path/to/reference 0
WIDTH=512 FRAMES=3 PATCH='{"quality":"Low","reflection":0,"shadows":false,"bloom":0,"halation":0,"shafts":30,"lampMist":0}' node tests/render-pairs.mjs /path/to/reference 0
PHOTO=1 WIDTH=384 PATCH='{"quality":"Ultra"}' node tests/render-pairs.mjs /path/to/reference 0
```

The runner alternates which renderer goes first, waits for queue completion and compares intermediate and final images outside the timed interval. The normal run records an initial draw and two advancing warm-up frames separately. It then times nine draws with two fixed steps and a small camera turn per draw. Photo mode compares eight frozen linear-light exposures, two rays at each of four interleaved offsets.

For the browser, run `--switch --opening` on the candidate. It compares both preparation paths in one build. Use the current startup and quality test scripts on both trees for the other two measurements. The background option limits the test processes to a small CPU set on Linux. Adding `--two-cores` confines them to two logical CPUs. The worker check compares all terrain vertices, bounds, heights and scan placements for hosted and offline workers. The launch check stops after the first completed frame. The timed quality check first records a composited image, then measures production stage submission and queue completion at the same display size in a separate texture. Rendering and presentation can overlap during normal use.

```sh
npm run play -- --test --background --two-cores --switch --opening
npm run play -- --test --background --two-cores --startup --first-frame
npm run play -- --test --background --quality --small --scenes=0 --timed
```
