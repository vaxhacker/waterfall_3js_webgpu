# Why Color edits could leave the picture unchanged

This review covers the preview before the Color window redesign. The first screen highlighted seven material percentages at 100% while all three corrections on every material were zero. Setting all seven percentages to zero in Hidden Sanctuary produced an identical frame. Changing Waterfall brightness to −3 EV changed 20,766 of 92,160 pixels. Color mix and Mask then had measurable effects.

## What the opening scene showed

The shipped renderer produced a fixed 384 × 240 Hidden Sanctuary frame with compact textures at High quality. A strong difference means a change of at least 8 of 255 in any final RGB channel. This threshold makes small changes easier to distinguish in the results. Repeat renders before and after the measurements were identical.

| Starting point | Single action | Pixels changed | Strong differences |
| --- | --- | ---: | ---: |
| Opening frame | Color mix to 0 | 0 | 0 |
| Opening frame | Bypass Color | 0 | 0 |
| Opening frame | Mask → At the brink | 0 | 0 |
| Opening frame | Set all seven material mixes to 0 | 0 | 0 |
| Opening frame | Waterfall brightness to −3 EV | 20,766 | 19,163 |
| Opening frame | Waterfall saturation to −100 | 19,931 | 14,978 |
| Opening frame | Waterfall hue shift to +120° | 20,236 | 18,047 |
| Waterfall at −3 EV | Color mix to 50 | 20,496 | 18,527 |
| Waterfall at −3 EV | Color mix to 0 | 20,766 | 19,163 |
| Waterfall at −3 EV | Waterfall mix to 0 | 20,766 | 19,163 |
| Waterfall at −3 EV | Mask → At the brink | 19,356 | 17,751 |
| Opening frame | Middle gray from 25 to 42 | 0 | 0 |
| Curve mix at 100 | Middle gray from 25 to 42 | 92,160 | 92,160 |

In headless Chrome, the Waterfall slider moved to −3 EV while the camera and clocks stayed fixed. Mean green at 9,107 samples inside the waterfall fell from 1.117 to 0.205 in the linear scene buffer. Reset returned every RGB sample to the starting value. At 1440 × 900 the original window overlapped an estimated 79% of the strong Waterfall changes, based on its bounds projected onto the offscreen frame. Some of that area remained visible through the translucent window.

Across 455 authored presets, 150 enabled a source grade, 8 enabled the tone curve and 297 enabled neither. Of those 297, 150 used tints that stay active during Color bypass. These counts describe saved settings before live modulation.

## What each control needs

[The RGB test](../../tests/color-evidence.test.mjs) varies one stored field per comparison, using the renderer’s uniforms and assembled WGSL. It feeds 111 samples to each of seven materials. The chart varies altitude, wetness and speed over grays, HDR highlights and 24 hues at four light levels. It checks both translucent and opaque source tags.

| Family | Fields | Changed RGB alone from neutral | Changed strongly with matching input |
| --- | ---: | ---: | ---: |
| Master mix and bypass | 2 | 0 | 2 |
| Material corrections and strengths | 42 | 21 | 42 |
| Hue bands and neutrals | 93 | 34 | 93 |
| Mask | 10 | 0 | 10 |
| Palette and cycling | 52 | 1 | 52 |
| Tone | 8 | 1 | 8 |
| Tints | 32 | 8 | 32 |
| **Total** | **239** | **65** | **239** |

Each of 231 deliberately blocked edits left both scene and printed RGB unchanged at float precision. Eight tint amounts have independent strength and survive bypass. The test also verifies that material corrections stay on their source and tone controls leave the scene meter unchanged. Its printed values precede display filters. A UI gesture may change several fields at once.

A separate full-frame sweep at 0.613 seconds found 55 individual changes in Hidden Sanctuary and 205 after enabling each relevant stage. The remaining 34 edits affected absent props, fire or missing source hues in bands 6–8. All 34 worked in a second 256 × 160 scene with fire, five suspended spheres and blue-violet through pink tints. Bleach start peaked at 7 codes in Hidden Sanctuary and 145 with exposure at +2 EV and bleach rate at 45. The sweep reset the optical clock for each comparison. Rate edits take effect as time advances in the running app.

## Rendering failure with Follow mask

The preview rejected an entire WebGPU command buffer when a spatial effect followed a restricted mask with visible fire or suspended lenses. The reproduction used Hidden Sanctuary with `fire=true`, `orbCount=5`, `bloom=170`, `maskBloom=100`, `gradeFloor=5.65` and `gradeCeiling=7.1`. Dawn rejected target 3 in both `flameFS` and `sphereFS`.

[CoveragePipelines](../../src/gpu/coverage.ts) adds a fourth target for the spatial mask. The two custom fragment outputs carried radiance, depth and two material maps but omitted that target. [FlameSample](../../src/gpu/elements.wgsl) and [OrbPixel](../../src/gpu/suspended.wgsl) now forward the matte from `gradeSample`, retaining flame opacity and the opaque lens tag. The regression test compiles both four-target variants on Dawn.

A separate 256 × 160 render after this repair exercised all 69 linked controls. These include 56 material strengths, six A/B controls and seven Follow mask amounts. Each changed final RGB with its effect active. Each changed zero pixels when its effect was off or there was no second scene. Bloom at 170 with Follow mask at 100 on the restricted frame changed 15,829 pixels. The ordinary frame repeated exactly. These controls belong to their own effects and are counted separately from the 239 Color fields.

## Other ways edits disappear

- **Material selection.** The old radio button chose which material to edit. The adjacent percentages scaled existing corrections. Group edit copied seven strengths into document memory, excluding corrections, palette colors and mask limits. Isolate wrote zero to the other materials. Sampling a palette for Waterfall only also zeroed the six other palette strengths. Resetting the palette alone preserved those levels.
- **Mask.** [The shader](../../src/gpu/zones.wgsl) multiplies height, wetness and speed coverage. Inverting an unrestricted mask excludes every source. Increasing feather at full range or swapping the full endpoints changed zero pixels, although the old UI reported a restriction. Mask affects source grading and opted-in effects. Tone and tints remain independent. Amber inspection replaces the grade. On the old Mask page, inspection stayed on through a Color mix edit. Ordinary material edits cleared it. A zero material mix hid the material even in inspection.
- **Palette.** At 100% palette strength with neutrals included, Height, Wetness and Speed erased all three Waterfall corrections with light retention at zero. At 85% retention brightness worked but hue and saturation still changed zero pixels. Luminance preserved brightness and suppressed hue and saturation to at most one code in one pixel. Hue mapping with no light retention suppressed brightness. A single warning tied to zero retention missed most of these cases.
- **Hue selection.** EQ matches the source hue before material shift and palette. [The histogram](../../src/gpu/color-scope.wgsl) reads the graded scene, and the eyedropper defaults to Display. After +165° shift on all materials the peak moved from 189° to 353°. A 30° band at +3 EV centered on 353° or a sampled display red of 356.8° changed zero of 40,960 pixels. Centering on the original 189° changed 20,407. Use a source measurement when selecting an input band.
- **Live settings.** A fully weighted absolute route held Waterfall brightness at 0 EV through a −2 EV edit. A mapped macro at its endpoint held +1.5 EV. Moving the macro to center restored the edit. The old Color window also skipped updates when only a live tint or dye changed. With Sky hue on LFO A, the EQ and Palette source menus could retain `#5da3ef` while the live tint became `#795def`.
- **First edits.** Dragging a tone point enabled a silent curve even when its mix was routed. Its individual shape sliders left the curve at zero. Palette stop edits and the neutral hue picker enabled their stages in the absence of a direct route. Their neighboring sliders could leave the stage silent. Consistent first-edit behavior needs to respect bypass, explicit zero levels and modulation ownership.

## Reproduction

Use the existing local Dawn binding and browser runner from the project root.

```sh
CASCADE_DAWN=.cache/dawn.node CASCADE_COLOR_EVIDENCE=.cache/color-evidence.json node tests/color-evidence.test.mjs
CASCADE_DAWN=.cache/dawn.node node tests/color.test.mjs
npm run play -- --test --background --smoke-only --color
```

The optional JSON records each trial value, prerequisite settings, blocking settings, RGB differences, affected materials and mapping experiments. Without Dawn the trial coverage check runs and the two GPU tests explicitly skip. The baseline review used software WebGPU on Dawn llvmpipe and Chrome SwiftShader. The offscreen scene sweeps were separate diagnostics. The automated chart verifies shader response, while the browser test exercises actual gestures.
