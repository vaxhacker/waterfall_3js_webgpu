# WaterfallSim 1.4 rendering comparison

## What changed in the preview

On this machine the published preview took about 6–7% longer per warm frame than 1.3.0. Both passes that draw the landscape grew more expensive, even though the renderer submitted slightly fewer bank vertices and scanned mesh indices. For example, frame 4 of Hidden Sanctuary submitted 3.01 million bank vertices and 6.41 million scanned indices in 1.3.0, compared with 2.96 million and 6.20 million in the preview.

| Scene at High, 768 × 432 | 1.3.0 (7e4e416) | 1.4.0-preview.13 (43a2888) | Change |
| --- | ---: | ---: | ---: |
| Hidden Sanctuary | 1184.2 ms | 1267.6 ms | +7.0% |
| Niagara · Horseshoe Falls | 962.0 ms | 1023.5 ms | +6.4% |

The first Hidden Sanctuary render, including first use of the pipelines, took 41.2 s and 59.0 s respectively in that run. Both builds had already loaded their maps and prepared their landscape. This includes software driver compilation and excludes browser launch, networking, page setup and asset decoding. The warm samples exclude first use.

These are native Dawn Vulkan measurements on Mesa llvmpipe 25.2.8 with LLVM 20.1.2, limited to two software rendering threads. They measure work on the available software adapter. Hardware timings and browser frame rates require a separate run on the target machine.

## Renderer changes

- Reuse one full-precision wave stencil per grid vertex for the refracted sunlight map. All three wavelengths keep their own refractive index, receiver intersection, triangle order, coverage and additive blend. A 256-cell High grid prepares 66,049 corners per map in place of evaluating the stencil separately for every spectral band and vertex cache miss.
- Allocate the working buffer only with focused sunlight. It holds one 16-byte vector per corner, about 260 KiB at Low, 1.01 MiB at High and 4.02 MiB at Ultra. Retire it when focusing turns off, when grid dimensions change or when the renderer closes. Frozen photo samples reuse the existing illumination map.
- Index each spray rectangle with four distinct corners. The same two triangles retain their original winding, instance ranges, random seeds and transparency order. High Hidden Sanctuary uses 47,600 distinct corners across its main and reflected spray, compared with 71,400 submitted vertices previously.
- Keep the original terrain shading and depth fill. A separate depth shader changed 1,180 output bytes in a Hidden Sanctuary frame. An experimental material shortcut matched the final 8-bit frame but changed the half-float reflection. Both experiments were removed.

## Paired verification

The preview and patch used unchanged quality settings and the same maps on a single device. Each value is the median GPU frame time for seven warm frames. The readback count includes the initial frame and warmups.

| Scene at 768 × 432 | Preview | Patched | Frame time change | Identical texture comparisons |
| --- | ---: | ---: | ---: | ---: |
| Hidden Sanctuary, High | 1309.08 ms | 1233.19 ms | −5.8% | 140/140 |
| Niagara · Horseshoe Falls, High | 998.24 ms | 985.92 ms | −1.2% | 130/130 |
| Hidden Sanctuary, Ultra | 2233.93 ms | 2073.89 ms | −7.2% | 140/140 |

At High, the Hidden Sanctuary sunlight pass fell from 120.26 ms to 1.97 ms for preparation plus 73.33 ms for the three bands. The sum of the two pass medians was 37.4% lower. At Ultra, the corresponding pass medians were 404.75 ms before and 7.27 plus 222.76 ms after, a 43.2% reduction.

Niagara has focusing disabled. Its small change falls within the variation seen between frames and provides little evidence for a speedup from spray indexing alone. The preview and patch both keep the same render scale, mirror dimensions, shadow dimensions, material detail, simulation step, particle counts and spectral bands.

## Method

Use trusted local source trees, the project's dependencies and a compatible native Dawn binding. Set CASCADE_DAWN to the binding path. For material verification, set CASCADE_MAPS to a directory of the 24 shipped WebP layers decoded to 2048 × 2048 raw RGBA8. The harness uses the file names listed in tests/render-pairs.mjs and builds all mip levels on the device. It also accepts a synthetic atlas for a shorter smoke test.

The camera starts at the settled preset framing at simulation time 3.17. Each following frame advances two simulation ticks and increments yaw by 0.025. Comparison order alternates on each frame. The first draw and two warmups precede seven samples. Each timestamp interval runs from the first GPU pass through the last pass of the frame. Texture readback and query resolution happen after submission completes. The ordinary comparison checks each available texture at every mip level on every frame. The historical mode explicitly disables pixel equivalence and locks shared controls to the target build. Niagara's preset changed its framing between releases.

Run from the patched source directory, substituting the locations of the two clean releases. Compare each candidate to the control in its own run because host load and shader caching vary.

```sh
export LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache/maps
export WIDTH=768 WARMUP=2 FRAMES=7 TIMESTAMPS=1
mkdir -p "$CASCADE_MAPS"
for layer in diff nor_gl arm rock_face_02 rock_face_02-n rock_moss_set_01 rock_moss_set_01-n \
  fern_02 shrub_02 shrub_03 canopy-0 canopy-1 earth sky0 sky1 sky2 sky3 sky4 sky5 \
  jovian-0 jovian-1 mars-map-0 mars-map-1 atmosphere
do
  MAGICK_THREAD_LIMIT=1 convert "src/materials/$layer.webp" -resize '2048x2048!' -depth 8 "rgba:$CASCADE_MAPS/$layer.rgba"
done
HISTORY=1 CANDIDATE=../perf413 node tests/render-pairs.mjs ../baseline130 0 136
node tests/render-pairs.mjs ../perf413 0 136
PATCH='{"quality":"Ultra"}' node tests/render-pairs.mjs ../perf413 0
```
