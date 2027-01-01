# Water reflections during a camera move

Hidden Sanctuary, frame 6 of 25. Look at the reflection in front of the falls. Both images are direct 768 × 432 RGBA readbacks from the same RTX 4090 with the full material atlas.

| Before | After |
| --- | --- |
| ![Earlier reflection history](before.png) | ![Overlapping samples rejected](after.png) |

Two displaced triangles can cover the same pixel. The old pass could store the color of one fragment with the surface of another. [The water shader](../../../packages/waterfall-core/src/gpu/pool-paths.wgsl) now flags a collision in the sign bit of the positive depth. The next frame traces that sample again. [The history owner](../../../packages/waterfall-core/src/gpu/light-grid.ts) clears only the destination bank, even on a redraw of the same instant.

## Replay the camera

Start at 3.17 seconds, advance two simulation steps per frame and turn the camera by 0.025 radians after each advance. Count a pixel once if any RGBA byte differs. Each scene contributes 8,294,400 pixel samples. The first draw matched in all three scenes.

| Unequal pixels | Hidden Sanctuary | Plitvice Lakes | Carmine Returns |
| --- | ---: | ---: | ---: |
| Earlier renderer against itself | 2,552 | 1 | 0 |
| Revised renderer against itself | 0 | 0 | 0 |
| Earlier against revised | 4,317 | 1 | 0 |

The earlier renderer is from 412cbd28e. The revised rendering code is in 1741f1722. Runs with the earlier version vary. The third row includes intentional changes to which reflections can be reused. The first two rows measure repeatability.

Install dependencies in both checkouts. From the revised checkout, set `CASCADE_DAWN` to a local Dawn binding and `CASCADE_MAPS` to the directory of 24 decoded 2048 × 2048 RGBA layers named in [the paired runner](../../../tests/render-pairs.mjs). Omitting the maps uses a small test pattern. See [Verification](../../GUIDE.md#verification) for the GPU setup.

```sh
export REPORT_PIXELS=1 WIDTH=768 WARMUP=0 FRAMES=24 STEP=2
CANDIDATE=../before node tests/render-pairs.mjs ../before 0 134 333
node tests/render-pairs.mjs . 0 134 333
node tests/render-pairs.mjs ../before 0 134 333
```

The runner returns a failure after reporting all frames if any differ. The [device test](../../../tests/light-grid.test.mjs) also forces conflicting writes and checks old stamps, depth jumps and tilted facets.
