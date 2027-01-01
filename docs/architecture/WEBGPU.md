# WebGPU

## Follow a pixel

For the pool, start at `poolFS` in [pool.wgsl](../../packages/waterfall-core/src/gpu/pool.wgsl). Find its files in the `surface` family in [shader-library.ts](../../packages/waterfall-core/src/gpu/shader-library.ts). Follow `poolWater` in [pipelines.ts](../../packages/waterfall-core/src/gpu/pipelines.ts) for its render targets, depth state and the lake and stain variants. [The pool pass](../../packages/waterfall-core/src/gpu/pool-draw.ts) chooses a variant and binds the scene color and depth it samples.

The first picture can start compiling before the rest of the app loads. Keep the modules imported by [first-pipelines.ts](../../packages/waterfall-core/src/first-pipelines.ts) small. Put vertex buffer layouts and strides in a file the pipeline and the mesh writer can both import. See [deer-layouts.ts](../../packages/waterfall-core/src/gpu/deer-layouts.ts). The opening needs no mesh builders.

## Where a frame lives

[Renderer.render](../../packages/waterfall-core/src/gpu/renderer.ts) coordinates one view. Start there to follow the order of a frame.

1. `prepareView` chooses the targets. `advanceWater` advances the live grid or the photo's copy. The world, reflections and environment use that same sample.
2. `writeCameras` packs the camera and mirror uniforms. `encodeLighting` and `prepareDraws` choose the lighting and geometry for those views.
3. `captureProbe` and `drawViews` record the local reflections, mirror and camera in sampling order. `finishFrame` composites the pool, overlays and post effects, then submits the command buffer.

The renderer reuses its camera storage. [Scene windows](../../packages/waterfall-core/src/gpu/scene-windows.ts) can read the live camera again once `queue.submit` returns. During a failed draw or a target transfer the monitors keep their own pictures. The color meter and pixel inspector wait for a submitted view.

| Question | Where to look |
| --- | --- |
| Which passes does a feature need? | [Scene hints](../../packages/waterfall-core/src/gpu/scene-hints.ts) plan ahead for live edits, cuts and incoming scenes. [Looks](../../packages/waterfall-core/src/gpu/looks.ts) keeps the previous look visible while the next one compiles. |
| Which buffers and textures does a pass read? | [Scene layouts](../../packages/waterfall-core/src/gpu/scene-layouts.ts) define slots. [Scene bindings](../../packages/waterfall-core/src/gpu/scene-bindings.ts) connect them to this view. Include every resource that may change when reusing a group. |
| Which depth and blend rules does it use? | [Scene passes](../../packages/waterfall-core/src/gpu/scene-passes.ts) declare these alongside the entry points. [Render descriptors](../../packages/waterfall-core/src/gpu/render-descriptors.ts) turn them into WebGPU descriptors. |
| When does it compile? | [Pipelines](../../packages/waterfall-core/src/gpu/pipelines.ts) starts the opening set and exposes optional passes by name. The [cache](../../packages/waterfall-core/src/gpu/pipeline-cache.ts) shares work across views. A failed request can retry. A late hint leaves the pipeline chosen by the first draw in place. |
| What happens when a map arrives? | [Scene maps](../../packages/waterfall-core/src/gpu/scene-maps.ts) sample the stream once for the lights, probes and uniform writer. Each view tracks its own transition to the new sky. |
| Which view draws the ground? | [Terrain](../../packages/waterfall-core/src/gpu/terrain-draw.ts) prepares the shared meshes. The camera, mirror and probe have different visibility budgets. [Quality levels](../../packages/waterfall-core/src/gpu/render-quality.ts) keep mesh and target sizes in step with the shaders. |
| How does the water keep time? | [Water timing](../../packages/waterfall-core/src/gpu/frame/timing.ts) takes one sample for the solver, moving materials and both camera passes. |
| Why did the image change? | Check the [camera rows](../../packages/waterfall-core/src/gpu/frame/view.ts), [lighting](../../packages/waterfall-core/src/gpu/frame/lighting.ts), [water](../../packages/waterfall-core/src/gpu/frame/water.ts) and [post-processing](../../packages/waterfall-core/src/gpu/post-processing.ts). [Frame tests](../../tests/frame-room.test.mjs) check field offsets, order and total size. |

When a new effect can start by itself, check the first few **moving** frames after a cut. An empty pool can acquire a skipping stone on the next tick. `Renderer.prefetch` requests the body, crown and glass passes for that scene while the previous picture is still playing. Keep material-only requests free of pipeline work. [Scene switch tests](../../tests/scene-switch.test.mjs) check which passes are requested. [Scene effect tests](../../tests/scene-effects.test.mjs) catch synchronous pipeline creation during a live frame.

[RenderAssets](../../packages/waterfall-core/src/gpu/render-assets.ts) holds the device resources shared by related views. Each renderer owns its [objects](../../packages/waterfall-core/src/gpu/scene-objects.ts), [terrain buffers](../../packages/waterfall-core/src/gpu/terrain-buffers.ts) and [render targets](../../packages/waterfall-core/src/gpu/render-targets.ts). The caller owns the material atlas and output. Use [allocateTogether](../../packages/waterfall-core/src/gpu/resources.ts) when a group of resources must succeed or fail together. Change the reuse key after all new bindings are ready. Exercise failure and retry in [renderer-lifetime.test.mjs](../../tests/renderer-lifetime.test.mjs).

[Scene attachments](../../packages/waterfall-core/src/gpu/scene-attachments.ts) define the clear and load operations for each view. Finish the mirror before the camera samples it. The camera borrows the final target for the scene behind the sheet until the pool needs it. When reopening a pass, preserve the coverage as well as the color. [Pass tests](../../tests/scene-attachments.test.mjs) check the order and the attachments.

[Scenery](../../packages/waterfall-core/src/gpu/scenery-draw.ts) is visible from the sun, local probes, the mirror and the camera. [Pool draws](../../packages/waterfall-core/src/gpu/pool-draw.ts) follow the opaque copy. [Overlays](../../packages/waterfall-core/src/gpu/overlay-draw.ts) keep adjacent depth writes together and split at a depth read. A shader that samples an attachment needs a separate pass from the pass writing that attachment.

[Coverage maps](../../packages/waterfall-core/src/gpu/coverage.ts) carry material amounts for the effect sends. The dry and wet textures stay in use while a slider adds or removes the optional matte. A new texture set refreshes the scene bindings and [contact shading](../../packages/waterfall-core/src/gpu/relief.ts) together. Reusing the old set after changing an attachment would leave a stale view in one of those passes.

[Water history](../../packages/waterfall-core/src/gpu/light-grid.ts) reads the previous bank and clears only the destination, even on a repeat draw of the same frame. Two fragments can hit the same address. [The shader](../../packages/waterfall-core/src/gpu/pool-paths.wgsl) marks an overlap in the sign bit of the positive depth. It retraces that sample on the next frame. Keep the two words of color and shape together when changing this format.

[Moss strands](../../packages/waterfall-core/src/gpu/moss-strands.wgsl) have translucent edges. Their draw order affects the picture. Measure the whole surface first, then process [batches](../../packages/waterfall-core/src/gpu/moss-strands.ts) in mesh order. Each triangle records which points passed the density test and how many precede it in its workgroup. A prefix sum gives each workgroup its start. This uses the same buffers that [view selection](../../packages/waterfall-core/src/gpu/moss-plan.ts) uses later. A camera move only repeats view selection.

## Change a shader

- Keep fixed shader code in a `.wgsl` file. Use a pipeline override for constants that are fixed for one pipeline, as the [sky monitor](../../packages/waterfall-core/src/gpu/monitors/sky.wgsl) does. Use a uniform for a value that changes every frame.
- A family shares declarations across files. [ShaderSource](../../packages/waterfall-core/src/gpu/shader-source.ts) starts at the selected entry points and follows the names and functions they use. A later declaration with the same name replaces the earlier one. Keep such overrides small and intentional. For example, `bankWater` in [slide-stone.wgsl](../../packages/waterfall-core/src/gpu/slide-stone.wgsl) supplies the extra wetness on a slide.
- To omit a feature from a cheaper variant, put its named gate first in the condition. A block guarded by `if (atLake() && nearBank)` can disappear on a dry bank. With `if (atLake() || nearBank)`, the second condition can still be true. Supply a fallback for any uses of the gate outside those blocks.
- The linker handles the declaration and gate patterns above. It leaves WGSL type checking to the driver. For a new variant, exercise both paths in [shader-modules.mjs](../../tests/shader-modules.mjs) and test the declarations each includes in [shader-source.test.mjs](../../tests/shader-source.test.mjs).

## Check a change

Run `npm run format:gpu` to format the WGSL, regenerate the frame offsets and format GPU TypeScript with Biome. For a shader-only edit, `npm run format:wgsl` handles just WGSL. The project pins the formatter and its WGSL plugin for Node 20. The production build compacts shader text using the same [helper](../../packages/waterfall-core/src/gpu/shader-text.ts) as the linker. The standalone page uses it too. The packer keeps line breaks between statements for compiler diagnostics.

```sh
npm run check:gpu
npm run build
node --test tests/standing-alone.test.mjs tests/shader-source.test.mjs
node tests/shader-modules.mjs
```

Open `.cache/shaders.html` in Firefox. It checks both scene modules and instrument pipelines, including their entry points and override constants. With a Dawn binding, set `CASCADE_DAWN` and run `npm run test:gpu`. See [Verification](../GUIDE.md#verification) for hardware and browser checks. A successful compilation alone cannot tell you whether the same pixels reached the screen.

## Stress live edits

Use two trusted checkouts on the same release with dependencies installed. Build each with `npm run build`. Keep the two output directories intact. The following commands run from the candidate, with the other checkout at `../before`.

```sh
node tests/rock-rebuilds.mjs ../before
npm run test:sliders -- --only flow,reflection,exposure
npm run test:sliders -- --hardware --burst --both-orders --against ../before/dist/offline.html
npm run test:sliders -- --hardware --only orbCount --dwell 800 --against ../before/dist/offline.html
npm run test:sliders -- --hardware --scaled --only slideRun,slideSteps
npm run test:sliders -- --hardware --full-scale --slides --both-orders --rounds 10 --against ../before/dist/offline.html
npm run test:sliders -- --hardware --rounds 3 --both-orders --slides --against ../before/dist/offline.html
TRACE=0 TIMESTAMPS=1 npm run test:render-stress -- ../before 0 134 0
TIMESTAMPS=1 WRAP=1 SLIDE=1 ROUNDS=2 npm run test:render-stress -- . 0 134 0
REPORT_PIXELS=1 WIDTH=768 FRAMES=24 WARMUP=0 STEP=2 node tests/render-pairs.mjs . 0 134 333 486
```

The rock rebuild comparison needs only the source and dependencies in both checkouts. It sweeps the eight rock sliders in both directions at six terrain seeds. It compares every byte of the mesh, collision data and water table. The first seed warms up the two builds. The timings cover CPU work only. Pass `.` as the reference to compare two copies of the same code.

The Chrome test uses fresh profiles and real Explorer range inputs. Add `--slides` to follow the 20 regular sliders with all eight rock controls. To test only the rock, start with `--only slideRun,slideSteps,slideLedge` so Rock slope enables the remaining controls. Each drag overshoots both ends, reverses direction and stops inside the track. After each release it checks the stored value, the value seen by the renderer and two samples of the moving picture. These come from the presentation texture after any spatial reconstruction. `--hardware` selects native Vulkan on Linux and rejects a fallback adapter. Each trusted input must emit a setting change. Across builds the test compares both complete sequences, including the intermediate values of logarithmic sliders. A change to the theme, preset or track width can change the value at the same mouse position.

By default Auto fit can change the render scale. Each visit reports `scales`, a count of observed draws at each percentage. For timing comparisons, `--full-scale` holds 100% and `--scaled` holds 67%. These modes check that both builds start with the same device limits, that every observed draw uses the requested scale and that only the reduced scale needs reconstruction. The setting belongs to the fresh browser profile.

[SlideDrag](../../packages/waterfall-core/src/sim/slide-drag.ts) rebuilds a moving slope at most once every 300 ms while a hand drags it. Releasing a changed control lets that shape through on the next draw. The camera, water and monitors keep using the same rock until then. If another edit changes the shape before that draw, it follows the usual timing.

Use `--burst` for back-to-back drags. Four rounds alternate between eight terrain controls and eight ordinary sliders. Explorer reveals and scrolls each range before the press. The next gesture can start while the previous edit still waits for a draw. `pendingAtNextPress` counts those overlaps. After the last release, all 16 final values must match the stored settings and hold for 12 draws with a moving image. `catchupMs` ends at the first matching draw. The burst summary reports each visit separately.

For a single cold effect, compare `--only orbCount` with and without `--dwell 800`. That option waits the given number of milliseconds between revealing each range and pressing it. It gives the sphere and local reflection passes time to compile. The default adds no delay. Each trial starts from the same saved setting.

In the ordinary run the last JSON line gives the median, 95th percentile and worst time in milliseconds. It breaks down the rock controls, regular controls, first round and repeats. `maxRenderMs` and `maxTerrainMs` are the slowest synchronous calls to `render` and `syncTerrain` through the first matching frame. They include time spent inside driver calls. `maxGapMs` measures the longest interval from the press through the first matching draw. It includes every frame drawn after release while an expensive rock rebuild waits its turn. `waitingDraws` counts those intermediate frames. `releaseMs` ends at the first matching draw after release, `gpuDoneMs` when its queued GPU work finishes. Neither measures display latency. `--both-orders` runs the reference, candidate, candidate and reference with fresh profiles. It reports results by order and overall. Use `--after-first` for just the reversed pair. Fresh Chrome profiles can still share a warm driver cache.

For the native runs set `CASCADE_DAWN` to the Dawn binding. `CASCADE_MAPS` selects the full atlas of decoded RGBA layers if available. Otherwise both builds use the same test pattern. The same pair of renderers survives cuts, resolution changes and simultaneous edits. Both comparisons check the cold draw before waiting for newly requested effects to finish compiling on both sides. One sequence toggles a height mask while bloom and contact shading read the scene. A failure reports the scene, round, frame and patch. The final resource counts track explicit WebGPU destruction. With `TIMESTAMPS=1` each visit reports GPU times and the zero-based index of its slowest frame. Frame and comparison counts accumulate across visits. GPU pass timings exclude the comparisons. `SLIDE=1` sweeps all eight rock dimensions in both directions, checks the collision bed and the water table, and returns to free fall. Start with a compatible gorge such as scene 0. `WRAP=1` repeats the first scene for a full reflection history cycle and redraws the same instant on both sides of the rollover.

Use `TRACE=0` to isolate changes from temporal reflections when comparing to a version with the old history race. Leave tracing on to test two independent copies of the current renderer or compare versions with the same history policy. The [paired runner](../../tests/render-pairs.mjs) also covers frozen photos and custom patches. `REPORT_PIXELS=1` checks the final RGBA bytes and reports the number of differing pixels on each frame. It fails after the sequence if any differ. The default checks intermediate textures too and stops at the first difference. Compare a failing build with itself before assigning the difference to a change.

To investigate a stall, record the cold draw and repeat with the builds in the opposite order. A new pipeline can take much longer to compile than to run. Compare the renderer timings with GPU timestamps, and check each build against itself. The strict checks copy each draw to CPU memory before the other renderer uses the device. That keeps temporary bloom targets comparable even when a later draw changes them. The harness holds both snapshots for one pair of draws. Use `REPORT_PIXELS=1` with `render-pairs.mjs` for large live outputs when you only need the final image. Readback time makes the total runtime unsuitable for estimating interactive frame rate.

Scene 486 exercises translucent moss. Two surveys of the same mesh used to choose the same points in different orders. With the full atlas, run the same build twice to check stable blending. The unit and device tests in [moss.test.mjs](../../tests/moss.test.mjs) also repeat the survey itself.

```sh
WIDTH=320 WARMUP=0 FRAMES=2 node tests/render-pairs.mjs . 485 486
```
