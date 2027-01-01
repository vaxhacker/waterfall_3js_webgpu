# Hanging moss in a moving view

Every Drop Takes the Long Way, opening frame. Both pictures are direct RGBA readbacks at 768 × 432 on the same RTX 4090. Look at the strands against the bright opening. The order of two translucent edges affects their color.

| Earlier survey | Ordered survey |
| --- | --- |
| ![Hanging strands before the change](before.png) | ![Hanging strands in mesh order](after.png) |

The earlier survey assigned slots in the order GPU workgroups arrived. In one 320 × 180 draw, the same 10,319 visible strands appeared twice, with 10,215 of them in different slots. Turning off strands and stalks gave two matching pictures. The [revised survey](../../../packages/waterfall-core/src/gpu/moss-strands.wgsl) preserved the set of 510,011 candidate sites in the three plant groups and reproduced the same order on each run.

The survey measures the whole surface first. Each triangle records its selected points and their positions in the workgroup. A prefix sum gives each workgroup its start. Large meshes reuse the same scratch space in batches of 262,144 triangles. Camera moves reuse the survey.

## Replay the camera

Use the [water comparison setup](../webgpu-reflections/README.md#replay-the-camera) with the same full atlas, starting time and camera steps. The earlier renderer is from 412cbd28e. The revised rendering code is in 1741f1722.

| Renderer pair | Unequal pixels in 25 frames (8,294,400 samples) |
| --- | ---: |
| Earlier against itself | 44,508 |
| Revised against itself | 0 |
| Earlier against revised | 51,334 |

The first and last counts vary with the order the earlier survey produced. The opening frame alone differed at 2,098 pixels across versions, before water history could affect the result.

```sh
export REPORT_PIXELS=1 WIDTH=768 WARMUP=0 FRAMES=24 STEP=2
CANDIDATE=../before node tests/render-pairs.mjs ../before 486
node tests/render-pairs.mjs . 486
node tests/render-pairs.mjs ../before 486
```

The first and third commands report a failure if they find differences. The [native test](../../../tests/moss.test.mjs) rebuilds the same bank several times and checks each strand root in order. An indexed bank spanning two batches checks that strands survive on both halves.
