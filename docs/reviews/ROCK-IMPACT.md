# Water hitting rock

In **Hidden Sanctuary**, set flow to **1.4 m³/s**, pulse to **0** and lip projection to **1.1**. Choose Ultra photorealistic and Ultra quality. The left jet reaches the high shelf and curls over the face in front of the lower spring. On the right, a bright splash breaks into narrow strands that cascade over the lower stone into the pool. Turn mist and spray off to see the water itself. Restore the opening flow and projection, or try flow 24 with spray 200, to see the jets clear the shelves.

## Contact and release

I repeated the [original mesh check](../REALISM-REVIEW.md#1-let-the-side-jets-strike-rock-and-drain) with the first 1/30 s of the opening shot. A diagnostic compute pass ran the assembled [fallsVS](../../packages/waterfall-core/src/gpu/falls.wgsl) on the Ultra grid, using the renderer's seed 31. Starting at flight fraction 0.35 avoids the embedded feeder. I intersected successive vertices of the first skin with bank triangles and transformed solid scans. The original median hit heights were 2.93 m and 1.40 m.

| Opening frame, 153 paths per jet | Left before | Left after | Right before | Right after |
| --- | ---: | ---: | ---: | ---: |
| Paths crossing rock | 153 | 26 | 153 | 6 |
| Paths within 5 cm of a ledge | 153 | 153 | 153 | 153 |
| Paths reaching open water | 0 | 153 | 0 | 153 |
| Vertices over 5 cm behind the face | 5,322 / 7,344 | 0 / 7,483 | 2,706 / 3,433 | 0 / 3,665 |
| Median height of closest approach, m | 2.91 | 2.91 | 1.41 | 1.36 |

Small intersections remain at the contact. The median nearest vertex was 15 mm from the left rock and 20 mm from the right. Across **24 samples at five-frame intervals** during a four-second, 30 Hz run, all 7,344 paths came within 5 cm and entered the pool. One of 267,340 vertices exceeded 5 cm of projected burial, reaching 51.1 mm on the left edge at frame 51.

I measured nearest distance in 3D around the two crowns, at heights 2.40–3.30 m and 1.05–1.65 m. To test the rest of the descent, I evaluated the exposed triangle height at fixed `(x, z − y)` from the top of each window down to 2 cm above the pool. Its excess over vertex height measures burial along the projection and can overstate perpendicular depth under an overhang. I checked for open water at the first vertex below 2 cm using that same mesh at pool level. This check precedes visibility, alpha and depth tests.

## How the flow continues

* [Terrain preparation](../../packages/waterfall-core/src/sim/terrain.ts) projects the nearby lower bank and stone scans onto a 5 cm grid at 45°. This shows the tops and steep faces together. It uses the same triangles as the shoreline and keeps its resolution as the basin widens. Changing flow leaves the terrain intact. The [grass exclusion on the crowns](../../packages/waterfall-core/src/gpu/landscape.ts) stays in place.
* [RockImpact](../../packages/waterfall-core/src/sim/rock-impact.ts) samples five paths across each of three upper outlets. It brackets the first crossing along the nominal delayed flight, refines it by bisection and estimates the surface normal from the grid. It damps the incoming normal velocity, spreads the film sideways and integrates gravity downstream. Six points per path describe contact, travel along the face and release. The existing lower spring has its own trajectory.
* The original sheets follow the weighted paths. Flutter settles as they approach rock. Local foam, irregular gaps and reassigned spray particles mark the impact. Some spray remains at the weaker second plunge. [Stone shading](../../packages/waterfall-core/src/gpu/scene.wgsl) uses distance to the wet path in three dimensions so a detached strand can leave dry rock behind it.
* [Transit](../../packages/waterfall-core/src/sim/cascade.ts) extends the discharge history 16 cells beyond the main fall. Saved scenes carry that extension when it differs from the last main cell. Older saves inherit that cell's flow. For the reference frame the centre paths take an extra 0.20 and 0.38 flight times. Across 120 rendered High frames with full delay and zero smoothing, closing the feed after frame 22 left the redirected impulse initially intact. By frame 120 both were below 0.1% of their initial values. The regression checks that all falling-water and spray draws have retired by four flight times.
* The [original landing](../../packages/waterfall-core/src/gpu/landing.wgsl) loses the intercepted share. Pool shading and waves use the same delayed, reduced pressure for the new landing. If the mean of split strands falls on a dry grid cell, the pressure moves to a nearby wet cell across or downstream within the spray fan. Without a wet neighbour the redirected pressure is suppressed. In a sweep of nine flow rates and all 171 projection steps, all 2,392 active outlet centres were wet. At the reference flow the left and right impulses were 0.090 and 0.062 against an unattenuated discharge of 0.133 in solver units.

I also ran the production 256 × 256 wave solver for four steps from rest, with the original and diverted pressure on the same bed. Within 35 cm of each new landing, the 16 wet cells on the left averaged 0.0065 → 0.0180 foam coverage and 0.00154 → 0.00407 absolute vertical speed in grid units. On the right both were below 0.000001 before the change and reached 0.0144 and 0.00276 respectively.

## Visible change

These are fully textured WebGPU renders of the opening shot. I used 8-bit display luma (0.2126 R + 0.7152 G + 0.0722 B). Contrast is the standard deviation within two fixed windows just below the hits. At 1024 × 576 the left window runs from (312, 253) to (347, 290) and the right from (605, 328) to (655, 385), excluding the upper bounds. I scaled those coordinates with resolution.

| Resolution and quality | Left contrast, before → after | Right contrast, before → after |
| --- | ---: | ---: |
| 640 × 360 High | 18.5 → 31.6 | 18.1 → 39.3 |
| 1024 × 576 Ultra | 19.8 → 35.4 | 20.2 → 43.5 |
| 1920 × 1080 Ultra | 21.0 → 38.7 | 21.3 → 45.7 |
| 3840 × 2160 Ultra | 21.8 → 39.5 | 22.3 → 46.9 |

At 1080p both windows stayed below 248 luma. The central curtain window (400, 150) to (560, 330) changed by at most one channel level at all four resolutions. The 1024-wide view retained the new strands with mist and spray off. An overhead view showed the left shelf free of grass, with foliage partly obscuring the exit near pool level.

I isolated the wet film by setting only its shader return to zero in a diagnostic build. On left and right close-ups at 1024 × 576 the film changed 8,548 and 6,802 pixels by more than three levels in at least one channel. Mean luma there fell from 78.7 to 71.7 and 78.6 to 73.4 respectively. The wet edge can also catch a bright glint. In a separate side view with mist off, toggling spray changed 2,036 pixels by the same criterion within a 180 × 180 window around the right contact. This includes any other drops in that window.

The original and revised 1024-wide opening, flood, held, reversed, dry, fully frozen and Film frames matched byte for byte. So did the 640-wide hard-floor, Honey and river controls.

## Cost and limits

A warm, alternating comparison on Dawn Vulkan with Mesa llvmpipe 25.2.8, LLVM 20.1.2 and two raster threads used 20 pairs after three warm-ups at 640 × 360 Ultra. The timer covers simulation through queue completion. Median time was 1,783 ms before and 1,765 ms with diversion. The 95th percentile was 1,901 and 1,935 ms. This measures the implementation before the last adjustment to flutter and dry-cell placement. The small differences sit within run-to-run variation on a shared software renderer. Hardware frame rates remain unmeasured.

The path calculation alone averaged about 37 µs for 1,000 warmed trickle updates. Each eligible full landscape stores 100 KiB of extra CPU height data. The uniforms add 1,552 bytes per camera and 48 bytes of payload in the existing 256-byte wave step. Steady flow keeps the same pass, draw, texture and particle counts. Water draws can continue briefly after cutoff. All vertex readback stays in diagnostics.

The model targets free water jets in unpatterned Gorge scenes on High and Ultra with either photorealistic look. It tapers with gathering, ice and the water fraction. Other liquids alone, channels, Power station, hard floors and nonpositive fall speeds bypass diversion. Inverting the camera leaves the world-space paths alone. The local projection covers the lower four metres around the outlets and cannot resolve every overhang. The five paths approximate a moving cross-section. A change of throw can move a path suddenly between neighbouring ledges. Very steep blocked routes keep their authored flight.

Run the [regression tests](../../tests/rock-impact.test.mjs) from the project root. The optional Dawn test compares actual sheet vertices against bank triangles and the shoreline with and without the landing uniforms. It requires an existing native Dawn binding.

```sh
node tests/rock-impact.test.mjs
CASCADE_DAWN=.cache/dawn.node LP_NUM_THREADS=2 node tests/rock-impact.test.mjs
CASCADE_DAWN=.cache/dawn.node LP_NUM_THREADS=2 node tests/crest.test.mjs
```
