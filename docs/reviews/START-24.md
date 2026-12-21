# Snow across the valley

[Open WaterfallSim](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Weather controls](../REGIONAL-WEATHER.md) · [Sound settings](../audio/BLKH0LE.md)

## Follow the flakes

These views use Hidden Sanctuary at the same time, 36 m from the falls. Both draw **7,250 snowflakes**. Look at the ridges on either side, then at the rock in the foreground.

| Earlier field | Preview 24 |
| --- | --- |
| ![Snow confined to the center of the valley](../studio/valley-clear.webp) | ![Snow reaches the edges, ridges and foreground](../studio/valley-snow.webp) |

The old field was a 23 × 19 × 13 m box above the falls. The renderer now repeats world positions at different spacings and orientations, choosing the nearby part of each particle’s path as the camera moves. Wind, fan wash and gravity still move the particles in scene time. The surface height used at contact includes waves.

We split each render into five columns and three rows. We measured which pixels changed with the precipitation draw enabled and disabled, leaving the rest of the scene intact. The last two columns count changed pixels across the outer fifth on each side. Tests used the production renderer and textures on software Vulkan through Dawn.

| View | Regions with visible particles, out of 15 | Left | Right |
| --- | ---: | ---: | ---: |
| Snow at 36 m, High, 768 × 432 | 8 → 15 | 0 → 3,471 | 0 → 3,723 |
| Snow at 36 m, Low, 512 × 288 | 8 → 15 | 0 → 2,261 | 0 → 2,376 |
| Snow, Low, 320 × 640 | 13 → 15 | 3,092 → 3,142 | 1,986 → 3,316 |
| Looking down 70°, High | 9 → 15 | 0 → 4,365 | 0 → 3,563 |
| Reverse view with 21° roll, High | 11 → 15 | 166 → 3,522 | 0 → 4,004 |
| Drizzle, Low | 6 → 15 | 0 → 392 | 0 → 224 |
| Rain, Low | 8 → 15 | 0 → 5,782 | 0 → 4,638 |
| Sideways rain, Low | 7 → 15 | 0 → 5,737 | 0 → 4,738 |
| Hail, Low | 8 → 15 | 0 → 3,483 | 0 → 3,554 |

The fully submerged High shot dropped from 7,221 changed pixels to zero. With precipitation disabled, 44 of 45 comparison pairs were identical. In the Low hail view an old bounce calculation also moved leaves. Separating those paths changed ten pixels by more than six levels. A bright white sky can still hide white flakes. This test measures precipitation in the air. It doesn't measure snow accumulation or the size of the physical collision field.

## APOLLO through BLKH0LE

**Mix** blends the direct radio with the reverb. At 100% only the return remains. Turning it up exposed a real problem. The first reflections were quiet and the default **Duck** pushed the return down by another 12 dB during speech.

We rendered the same six seconds of APOLLO’s monitor recording at 90% through the Recording strip, with other sources and sends silent. The meter is at the Master output. Results are RMS in dBFS. Compare the last column to the first.

| Recording insert | Dry | 34% | 50% | 75% | 100% |
| --- | ---: | ---: | ---: | ---: | ---: |
| Earlier | −30.2 | −33.7 | −36.0 | −41.8 | −51.9 |
| Preview 24 | −30.2 | −31.8 | −32.0 | −32.6 | −32.8 |

The revised wet signal brings up early reflections, compensates partially for blending two decorrelated signals and reserves deep ducking for higher settings. The changes are outside the feedback path. Bypass matched the dry signal and the same fully wet insert on Master measured −32.6 dBFS. A separate set of 60 stress renders reached a peak of 0.916 before Master. Quiet signals, long predelays and **Hold** can still intentionally leave silence.

## A/B Mix

[![The loop picker follows the width of the field below it](../studio/mix24.webp)](../studio/mix24.webp)

The Loop field now includes the diagram, direction and arrow. Grab the two marks over the fader to narrow the loop. Moving the fader still changes the mix independently. **Delay** stays in place on wide displays and is inactive during one-pass playback.

| Chrome viewport | Previous field / open menu, px | New field / open menu, px |
| --- | ---: | ---: |
| 1,366 × 768 | 641 / 258 | 336 / 336 |
| 390 × 844 | 281 / 258 | 315 / 315 |
| [320 × 568](../studio/mix24-small.webp) | 211 / 258 | 245 / 245 |
| 740 × 360 | 597 / 258 | 313 / 313 |
| 704 × 630 | 561 / 258 | 297 / 297 |

The 35 image pairs and 132 layout checks used the production Lit controls over a still image. The isolated Chrome interaction test included drag, keyboard, focus return, touch emulation and trimming down to one tick. The full software WebGPU run passed surface and camera ownership and the A, center and B views. It was stopped during loop gestures after about 25 minutes. That end-to-end loop test is still open.

## First frame

Chrome 154 ran a clean visit to a production bundle at 24 Mbit/s, 45 ms simulated latency and 384 × 216 on six logical CPUs. This is a software-rendering stress test. The numbers are individual runs and include different background workloads.

| From navigation | Preview 23 | Preview 24 candidate |
| --- | ---: | ---: |
| Request GPU | 2.51 s | 0.06 s |
| Start terrain worker | 3.01 s | 0.14 s |
| App initialized | 2.50 s | 2.05 s |
| Opening landscape ready | 3.66 s | 2.34 s |
| Submit first frame | 3.71 s | 2.55 s |
| GPU finishes first frame | 58.56 s | 60.36 s |
| Loading screen hidden | 72.33 s | 60.36 s |
| Fourth frame finished | 100.07 s | 102.75 s |
| Longest main-thread task | 1.11 s | 0.48 s |

Overlapping downloads and indexing scene defaults by reference improved the time to first submission. The simulation still takes about a minute to render on this software adapter. We removed a wait behind the second frame before dismissing the loading screen on software. Hardware retains the transition. A cached revisit transferred zero bytes for the main script, landscape worker and terrain archive. It still spent about six seconds switching documents and submitted at 7.21 s. There is no general FPS claim here.

A separate Mesa llvmpipe experiment measured only pipeline initialization, with the same shader entry points. Three synchronous runs took 4.62–5.41 s. The two asynchronous runs with reduced modules took 3.07–3.13 s. Across two synthetic-material frames, all 28 compared texture and mip readbacks matched. Chrome SwiftShader serialized the async work and delayed the first upload, so software now gets the texture atlas first.

A follow-up in the smallest texture tier found twelve separate waits behind queued frames. Twelve 512 × 512 RGBA base layers occupy 12 MiB combined. They still decode one at a time and now wait together before replacing the starter view. The original local startup test hit its 240 s timeout twice. After grouping the waits, the detailed materials were ready in 79.45 s with all twelve layers present. The simulated release check passed deferral, reload and restoration of the edited flow. Larger atlases keep their previous memory limits.

Reproduce the browser samples from the repository with `npm run play -- --test --background --startup --network`. To check the new field on an available native adapter, follow the [GPU test setup](../TEST-AUDIT.md) and run `npm run test:gpu`.

## Inspection

Open **K0LORS** with **G** to see the live Color EQ. Press **7** for the Loupe. The small ring marks the sky pixel being magnified when there's no room for the glass at the pointer. Hatching marks the edge of the frame. The glass reads the final image, including the sky, with no depth test. [See a top-edge sample](../studio/loupe-sky.webp).
