# From a river bend to the first splash

This note records the follow-up to the [water rendering study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Rendering%20realistic%20waterfalls%20and%20rivers.md). It covers the local 1.4 implementation. The measurements use the simulation and software WebGPU, so they establish numerical behavior and image differences. They give no hardware frame-rate prediction.

## What crosses the lip

A section across a curved river can run diagonally. Counting only forward speed times width misses water moving sideways across that section. The [river regression](../../tests/river.test.mjs) integrates the full flux

```text
Q = ∫ (surface − bed) (vz dx − vx dz)
target = riverFlow × (1 − freeze / 100) × fallDirection
error = |Q / target − 1|
```

The test takes five sections per flowing, linked river, including the sill. In the 20-scene sample, that gave 100 comparisons. It evaluates velocity at each strip midpoint and projects it onto the segment normal. Bank drag, shoals, irregular crests and the varying width are active. The original calculation could miss 1.689% in The Last Chord at 256 strips. These are the largest residuals after correcting the velocity field, including the sideways component.

| Cross-stream strips | Worst relative error, percent | Scene |
| ---: | ---: | --- |
| 16 | 0.09106 | Gullfoss |
| 32 | 0.10484 | Gullfoss |
| 256 | 0.01254 | Gullfoss |
| 1,024 | 0.000294 | Gullfoss |

Sampling at a coarser spacing can miss a narrow velocity change. The automated threshold is 0.002% at 1,024 strips. A linked river now shares the launch section’s depth and velocity. Independent rivers retain their 10 cm draft. Extreme settings still limit the draft to 2.5 cm–1.85 m and the streamwise speed to 32 m/s. A zero-flow or frozen stream is checked separately to avoid dividing by zero.

## Airborne drops and arrival time

The [water shader](../../src/gpu/falls.wgsl) launches a bead at the moving sheet with its local velocity. Linear drag approaches the local air velocity. The flight integral has a stable small-drag limit, so a zero-drag bead follows the gravity parabola. The renderer projects a visible highlight only after computing the physical motion. The [crest tests](../../tests/crest.test.mjs) evaluate shader functions directly and check reversal, pause, contact, drag and the first row at the sill.

The [impact schedule](../../src/gpu/impact-schedule.ts) carries the simulation tick of each disturbance. Before that change, batching four physics steps into a single display frame could produce a different height and foam location. In the four-tick comparison, the one-step, two-step and four-step groupings produced the same −3.2751 mm sample. The earlier large batch reached −12.533 mm. The foam centroid discrepancy fell from about 5 cm to less than a micrometre in this case. [Impact regressions](../../tests/impact-level.test.mjs) include five frame schedules and eight simultaneous outlets.

## Shadows in Before the Plunge

A hard line across the fall disappeared when disabling shadows. The change keeps sharp direct reflections and softens the shadow response of light scattered inside the water. For the same 1,024 × 576 camera at frame 7, the 99th percentile of the local greyscale differences in the fall crop (x 423–537, y 299–434) fell from 9 to 7 levels on an 8-bit scale. Turning shadows off gave 6. This is a local diagnostic, not a general perceptual score.

## Reproduce

Run `node --test tests/river.test.mjs` from the project root. For the WebGPU paths, set `CASCADE_DAWN` to the local Dawn binding and `CASCADE_MAPS` to the material cache, then run `node --test tests/crest.test.mjs tests/impact-level.test.mjs`. Confirm that the GPU subtests execute. A run without the native binding cannot establish GPU results.

These tests cover a prescribed mean channel, an analytic sheet, detached beads and a height field. They do not demonstrate fully coupled free-surface fluid dynamics, conserved spray volume across every mode or the absence of temporal shimmer on a physical display.
