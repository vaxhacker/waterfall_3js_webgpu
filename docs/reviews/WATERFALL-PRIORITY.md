# Moving water first

The loading view shows the falling sheet, terrain, sky and broad pool motion from its first frame. After two moving frames it can spend more work on foam and ripples, then rock texture, then haze and glints. The full renderer replaces it as soon as the selected scene is ready, even if the preview has just started.

The [priority policy](../../packages/waterfall-core/src/sim/render-priority.ts) advances only when the previous draw completed in time for another regular frame. A late frame holds the current level. A hidden tab cannot accumulate detail credit. A scene switch starts a new sequence. A paused or reduced-motion opening gets the finished preview in a single draw. Light and lower device limits use a smaller surface and slower cadence. Full only skips this view.

## Desktop

| Previous preview | First moving pair | Pool detail | Settled preview |
| --- | --- | --- | --- |
| ![Previous desktop preview](waterfall-priority/desktop-before.png) | ![Moving sheet on desktop](waterfall-priority/desktop-moving.png) | ![Pool and foam on desktop](waterfall-priority/desktop-pool.png) | ![Finished desktop preview](waterfall-priority/desktop-settled.png) |

## Narrow

| Previous preview | First moving pair | Pool detail | Settled preview |
| --- | --- | --- | --- |
| ![Previous narrow preview](waterfall-priority/narrow-before.png) | ![Moving sheet in a narrow view](waterfall-priority/narrow-moving.png) | ![Pool and foam in a narrow view](waterfall-priority/narrow-pool.png) | ![Finished narrow preview](waterfall-priority/narrow-settled.png) |

## Reproduce the comparison

Use the [native capture script](../../tests/loading-priority-native.mjs) from the new checkout with a hardware WebGPU adapter and CASCADE_DAWN set. Run it from each checkout with the same GPU and driver. Supply separate output directories. The first command runs on 9ab87452b and the second on the candidate.

```sh
node "$candidate/tests/loading-priority-native.mjs" .cache/priority-before
node "$candidate/tests/loading-priority-native.mjs" .cache/priority-after --check-detail
```

The test drives the production loading view with a synthetic clock and reads back a real offscreen render texture. It allows the water to move for frames 1 and 2, then freezes water time. The images compare frame 2 of the previous preview with frames 2, 11 and 61 of the new one. The two later images isolate changes in shading. A frame count here measures neither browser launch time nor sustained frame rate.

On the integrated Radeon in a Ryzen 9 7950X3D with RADV Mesa 25.2.8 the measurements were as follows. Each count is the number of pixels that changed.

| Preview dimensions | Movement, frames 1 to 2 | Refinement, frames 2 to 11 | Refinement, frames 2 to 61 | Settled preview versus previous preview |
| --- | ---: | ---: | ---: | ---: |
| 1024 by 576 | 161,992 | 391,012 | 557,573 | 1 |
| 390 by 844 | 212,950 | 107,476 | 281,481 | 2 |

The previous preview changed zero pixels after water time stopped. At the end of refinement the largest difference from that preview was one level in an eight-bit color channel. Both views detached without a GPU error. These pictures show the temporary preview throughout. The final scene still uses the regular renderer.
