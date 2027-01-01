# Where to change waterfall graphics

Start with the data that an effect needs. Keep simulation outputs in world coordinates and let the renderer decide when to upload or draw them. This lets a mirror, a photo and the main camera agree about where the water lands and what blocks the sky.

## Example in this change

A bank used to remember how much sky was blocked but lost the direction of the wall. The eight horizon searches already know that direction. The bake now keeps their weighted mean in two spare components of an expanded texture. A horizontal surface keeps the old answer. A vertical face sees more obstruction toward the wall. The approximation is linear in the horizontal normal and cannot resolve overhangs.

![One wall and three receiver orientations](bank-sky.svg)

| Change | Start here | Contract |
| --- | --- | --- |
| Horizon samples or quantization | `packages/waterfall-core/src/gpu/bank-lightmap.ts`, `bakeBankLight` | Row-major grid in world XZ. R stores mean obstruction, G stores height, BA store signed XZ with neutral byte 128. |
| Allocation and invalidation | `BankLightmap.update` and `destroy` in the same file | Each renderer owns one lazy map. A new heights array or changed spacing rebakes. A size change also replaces the binding. Terrain edits must replace the heights array. |
| Projection and response | `packages/waterfall-core/src/gpu/bank-lightmap.wgsl` | Use binding 14, filter once, then decode. Apply height and edge fades. Keep the magnitude of the signed mean. |
| Which surfaces receive it | `packages/waterfall-core/src/gpu/scene.wgsl` | Pass a world-space normal. A camera-facing flip on a two-sided leaf must leave its sky direction alone. |
| Pass order and texture binding | `packages/waterfall-core/src/gpu/renderer.ts` | Sync the final terrain first. Invalidate cached groups only on a changed binding. Reuse on camera, slider and sun edits. |
| Shader assembly | `packages/waterfall-core/src/gpu/pipelines.ts` | Include the file with the landscape shaders. Verify the entry points that actually use it after pruning. |

At 256 × 256 the map costs 256 KiB per active renderer, up by 128 KiB. The default stays off. Turning the slider back down keeps an already allocated texture for reuse until destruction.

## Proposed next steps

1. **Extract uniform packing one block at a time.** Start with the four bank-light values beside the terrain spacing calculation in `Renderer.render`. Give the bank module a small writer taking an output array, terrain and strength. Keep the current field order and offsets. Compare packed bytes for live, mirror and photo frames with `readGlobal` in `tests/gpu-commands.mjs`. Leave camera overrides and upload order with the renderer.
2. **Keep visibility rules beside each light source.** Put the mist volume layout and the receiver sampler in a small shared WGSL file. Use one enable predicate for the compute writer and every reader. Test the first frame during compilation, disabling the effect and switching quality with an old volume still allocated. Place new resources next to their owning pass, following `BankLightmap` or `MistVolume`.
3. **Share the landing calculation.** Keep the crest coordinate, rock outlet lookup and displaced fraction in `landing.wgsl`. Let waves, surface foam and underwater air choose their own response. Verify a dry lane, two separated outlets, a submerged rock and both ends of the crest. Keep the pressure and particle budgets measurable separately.

Land each extraction with its affected feature. Avoid a directory-wide move while rendering branches are open. Add a shared cache only if a second effect has the same allocation, invalidation and teardown rules.

## Review a change

Run `tests/bank-lightmap.test.mjs` for the bake, cache, settings and upload path. For shader work check the assembled pipelines, then compare the same frozen camera, exposure, seed, time, resolution and quality on a GPU. Include a slow orbit and a paused terrain edit. Record peak texture bytes, first-use cost and warmed frame times separately. A numerical shader probe can verify the math. A scene capture is needed to judge the look.

The [GPU Gems ambient occlusion chapter](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-17-ambient-occlusion) describes keeping direction alongside visibility. The eight-height-horizon weighting and byte encoding here are specific to this terrain grid.
