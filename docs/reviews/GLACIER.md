# Snow and ice at Sundog Passage

[Open the scene](https://thewaterfall.co/#p=2r2qu5) · [Gallery checks](../TESTING.md) · [Surface research](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Photoreal%20waterfall%20surfaces.md)

![Snow caps, blue ice walls and a pair of sundogs frame the falling water](../media/sundog.webp)

The scene uses a narrower halo to expose the edge of the sun. In the two 512 px catalog captures the fraction of pixels above luma 247 fell from 7.29% to 1.69%. The waterfall and the two lights stay legible against the brighter ledges.

## Compare the bank material

The two frames below keep the earlier camera, light and geometry fixed at 1792 × 1008. Look at the rocks to the left of the pool and then follow the ice up the face. The old foreground carried a second stone texture. Its shadows, grain and highlights stopped abruptly at the edge of the mesh.

| Earlier surface | Shared ice material |
| --- | --- |
| [![Stone scans stand out against the ice](../media/ice-before.webp)](../media/ice-before.webp) | [![Blue ice continues from the pool to the upper ledge](../media/ice-after.webp)](../media/ice-after.webp) |

Both photographic texture modes now shade the scanned rocks and generated banks with the same [world-space ice field](../../src/gpu/glacier.wgsl). Its fractures, grain, milky air pockets and projected relief follow position in metres. The snow favors upward-facing ledges. Red light attenuates faster than blue as depth increases. Smooth ice reflects more at a grazing angle and snow mutes the glint.

The change also fixes an interaction between two sets of controls. Drip rate and icicle radius used to alter the color of the cliff. They now affect the hanging ice. **Blue ice depth** and **Crystal scale** control the banks.

## Test one control at a time

The [test](../../tests/glacier-light.mjs) starts from the revised camera. It disables falling snow, growth, modulation and hanging ice, draws a reference, then renders eight changes. It runs once per photographic mode. The command below expects the optional local Dawn binding and cached maps described in the [gallery instructions](../TESTING.md).

```sh
LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache node tests/gallery-native.mjs --compare-ice --width=640 --quality=Ultra --tag=glacier
```

At 640 × 360 the two modes returned the same readings in this isolated scene. A pixel counts when the absolute differences across its three 8-bit channels sum to more than three. Measurements use the raw GPU readback, before saving these WebP illustrations.

| Isolated change | Pixels changed | Mean absolute error per channel |
| --- | ---: | ---: |
| Icicle radius and drip speed, with no icicles | 0.00% | 0.00 |
| Larger crystals | 56.45% | 6.21 |
| Fractures off | 12.51% | 0.66 |
| Shallower blue ice | 62.27% | 8.42 |
| Frost at maximum | 37.05% | 7.34 |
| Air pockets off | 63.81% | 14.52 |
| Larger texture scale setting | 56.29% | 5.88 |
| Relief off | 27.06% | 1.01 |

Reducing blue depth increased red relative to blue by 8.59 levels averaged over the frame. The regression requires an exactly unchanged image for the first row, visible responses for the remaining rows and the expected direction of the color shift.

These are appearance and control checks on software WebGPU. The ice uses a procedural optical approximation. The test leaves the underlying silhouettes in place and gives no measurement of hardware frame rate, temporal shimmer or the physical thickness of a glacier.
