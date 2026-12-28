# WebGPU

## Follow a pixel

For the pool, start at `poolFS` in [pool.wgsl](../../src/gpu/pool.wgsl). Find its files in the `surface` family in [shader-library.ts](../../src/gpu/shader-library.ts). Follow `poolWater` in [pipelines.ts](../../src/gpu/pipelines.ts) for its render targets, depth state and the lake and stain variants. [Renderer](../../src/gpu/renderer.ts) chooses a variant for the current view and binds the scene color and depth it samples.

The first picture can start compiling before the rest of the app loads. Keep the modules imported by [first-pipelines.ts](../../src/first-pipelines.ts) small. Put vertex buffer layouts and strides in a file the pipeline and the mesh writer can both import. See [deer-layouts.ts](../../src/gpu/deer-layouts.ts). The opening needs no mesh builders.

## Change a shader

- Keep fixed shader code in a `.wgsl` file. Use a pipeline override for constants that are fixed for one pipeline, as the [sky monitor](../../src/gpu/monitors/sky.wgsl) does. Use a uniform for a value that changes every frame.
- A family shares declarations across files. [ShaderSource](../../src/gpu/shader-source.ts) starts at the selected entry points and follows the names and functions they use. A later declaration with the same name replaces the earlier one. Keep such overrides small and intentional. For example, `bankWater` in [slide-stone.wgsl](../../src/gpu/slide-stone.wgsl) supplies the extra wetness on a slide.
- To omit a feature from a cheaper variant, put its named gate first in the condition. A block guarded by `if (atLake() && nearBank)` can disappear on a dry bank. With `if (atLake() || nearBank)`, the second condition can still be true. Supply a fallback for any uses of the gate outside those blocks.
- The linker handles the declaration and gate patterns above. It leaves WGSL type checking to the driver. For a new variant, exercise both paths in [shader-modules.mjs](../../tests/shader-modules.mjs) and test the declarations each includes in [shader-source.test.mjs](../../tests/shader-source.test.mjs).

## Check a change

Run `npm run format:wgsl` to format all shader files. The project pins the formatter and its WGSL plugin for Node 20. The production build compacts shader text using the same [helper](../../src/gpu/shader-text.ts) as the linker. The standalone page uses it too. The packer keeps line breaks between statements for compiler diagnostics.

```sh
npm run check:wgsl
npm run build
node --test tests/standing-alone.test.mjs tests/shader-source.test.mjs
node tests/shader-modules.mjs
```

Open `.cache/shaders.html` in Firefox. It checks both scene modules and instrument pipelines, including their entry points and override constants. With a Dawn binding, set `CASCADE_DAWN` and run `npm run test:gpu`. See [Verification](../GUIDE.md#verification) for hardware and browser checks. A successful compilation alone cannot tell you whether the same pixels reached the screen.
