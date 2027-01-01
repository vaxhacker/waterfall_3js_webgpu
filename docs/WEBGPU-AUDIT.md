# WebGPU work per frame

## Picking a live resolution

Start at **Native** to inspect spray, leaves, hatching and lettering. For slow draws try **Performance → Render scale → 85%**, then **75%**. These settings shade about 72% and 56% of the scene pixels at the same output size. The [spatial reconstruction pass](../packages/waterfall-core/src/gpu/reconstruction.wgsl) estimates edges from the current image. A droplet between input samples can still disappear. The [scale study](PERFORMANCE.md) covers sharpness and motion.

The [WebGPU feature list](https://www.w3.org/TR/webgpu/) exposes no DLSS switch. [NVIDIA Streamline](https://developer.nvidia.com/blog/how-to-integrate-nvidia-dlss-4-into-your-game-with-nvidia-streamline/) uses native graphics APIs. [DLSS Super Resolution](https://github.com/NVIDIA-RTX/Streamline/blob/main/docs/ProgrammingGuideDLSS.md) takes depth, motion vectors and jitter. A browser temporal upscaler would have to handle moving water, refraction, spray and history resets on cuts. Camera motion alone misses those changes. [AMD’s temporal upscaling guide](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-upscaler/) describes reactive masks for particles.

## Where the work changes

- The main camera and the pool reflection [fill depth](../packages/waterfall-core/src/gpu/scene.wgsl) for solid banks and buildings before shading their materials. Both draws share the same render pass, pipelines and less-equal test. This trades extra vertices for a chance to skip hidden fragments. Previews skip the extra draw. On Low both views use it only [within a geometry budget](reviews/LOW-GPU.md).
- [Scans](../packages/waterfall-core/src/gpu/scan-visibility.ts) use separate camera and reflection lists. Bounds allow for wind, fans and growth. Warps and snapped projections bypass frustum culling. The sun keeps offscreen casters. Leaf edges retain draw order.
- [Plant preparation](../packages/waterfall-core/src/gpu/preparation.ts) records whole hemp fans. Skipping invisible fans can increase draw calls at partial density. Vines keep their original offsets.
- [Static panoramas](../packages/waterfall-core/src/gpu/static-sky.ts) can reuse six levels of reflection radiance. The visible sky still updates every draw. Uploads, lighting edits, movement and lightning can trigger fresh captures.
- [Index buffers](../packages/waterfall-core/src/gpu/renderer.ts) use 16 bits where the last vertex fits. Water tessellation stays intact. Two camera lists add 64 KiB per renderer. Disabling shadows replaces a full stage’s 36 MiB sun map with one depth texel before driver alignment. Re-enabling shadows, editing a fan or changing plant variation refreshes the map.

## Matched draws

Run `node tests/webgpu-study.mjs` to [count submissions](../tests/gpu-commands.mjs) on the second draw of ten High views at 16∶9 and simulation time 3.17 s. Counts exclude driver caching and cannot establish frame time.

| Sum over ten holds | Earlier | Revised |
| --- | ---: | ---: |
| Scan indices including leaf edges and reflections | 65,282,424 | 38,551,698 |
| Terrain vertices in material draws | 20,589,672 | 18,580,872 |
| Additional solid vertices for depth | 0 | 8,807,130 |
| Total terrain vertices | 20,589,672 | 27,388,002 |
| Sky capture and filtering passes | 60 | 36 |
| Draw calls | 361 | 350 |

**One Step from the Edge** went from 10,488,180 to 1,710,792 scan indices. **Hidden Sanctuary** went from 46 to 51 draws while submitting 669,600 fewer terrain vertices for material shading.

## Software timing and image checks

Median elapsed time was **71% of the earlier renderer** across these views. Scene medians ranged from 62% in Liquid Negative to 87% in Reservoir of Air. One of 80 timed pairs took longer. This software result includes scheduling noise and excludes browser presentation. Other adapters can spend more time on vertices, and [conditional discard can limit early depth rejection](https://developer.nvidia.com/blog/advanced-api-performance-shaders/).

Dawn used Mesa llvmpipe 25.2.8, software Vulkan on one CPU thread, at 704 × 396 High SDR. Both versions used identical full material and galaxy maps. Each settled camera had seven groups of eight water ticks before the warm frame. Eight pairs alternated render order at fixed simulation time. Timing ran from renderer entry to queue completion before readback. Each scene contributed its median revised-to-earlier ratio.

All 90 warm and timed pairs matched byte for byte in display color, depth, opaque color, linear pool color, mirror and level zero of the sky radiance texture.

A separate 512 × 288 test varied quality, scale, wind, fans, growth, warps and art styles. Each of ten setups had a warm frame and six steps of 1/60 s with 0.08 radians of extra camera yaw per step. All 70 pairs matched the same six readbacks. The median elapsed ratio across sequences was 84%, with individual medians from 66% to 96%.

Run `node tests/webgpu-audit.test.mjs` for command checks. Set `CASCADE_DAWN` to an existing Dawn Node binary to add pixel checks with synthetic materials. On Linux this fixture uses Vulkan. On hardware, use the [frame monitor](PERFORMANCE.md#reading-the-monitor) with matching cameras, dimensions, profiles and refresh rates. Compare p95 gaps, queue pressure and GPU samples during warm holds, pans and blends.
