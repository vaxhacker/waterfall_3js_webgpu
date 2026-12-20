# Light in a moving waterfall

[Play The Two Operators](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=3g0aqz) · [Bring up Nickel Orchard](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16l4gbg) · [Play Neon Current](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=fggje8)

![Two different lamps shine through the same falling water](../studio/operators.webp)

## Put light behind the water

1. Load **The Two Operators** and pause with **Space**. Open **Simulation → Fluid → Whitewater → Backlit water**.
2. Drag **Waterfall backlight** to zero. The rock face still receives light. Increase it again to see which part of the curtain transmits the lamps’ colors.
3. Under **World → Key light** move the lamp horizontally, then along its depth axis. Repeat with **Rim light**. Keep the two colors distinct while placing the lamps.
4. Increase **Forward light bias** and orbit. The angle between each world-space lamp and the camera controls which glints brighten. **Light diffusion in water** broadens that response.
5. Resume playback. Move **Light through strands** between zero and two to watch moving folds break the light into shafts.

The Key, Fill and Rim fixtures are shared with the rest of the scene. A lamp’s power, position, color temperature, tint and flicker follow the same settings when viewed through the curtain. The model estimates thickness and directional scattering in the [sheet shader](../../src/gpu/falls.wgsl). It approximates light transport.

## Reflect the gorge

| [Nickel Orchard](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16l4gbg) | [A Ribbon with One Side](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=g2t6df) |
| --- | --- |
| ![Violet spheres reflecting both banks](../studio/nickel.webp) | ![A twisted mercury ribbon above the sunlit pool](../studio/ribbon.webp) |

Under **Fluid → Whitewater → Local reflections**, try **Sheet reflections** at zero and at one. Set **Reflection softness** low to pick out the bank. Raise **Reflection breakup** to stretch it into ripples. **Bubble diffusion** scatters the view as the sheet fills with air. **Sheet reflection gain** changes the reflected contribution independently of the sun.

Clear water reflects most strongly at a grazing angle. The metallic surface reflects much more of the world head-on. Compare the lip and the base of each fall. Local reflections support water, methane, liquid metal, oil, glue, honey, molasses, maple syrup and mixtures containing them. Fully frozen falls, inactive flows and library miniatures skip the dedicated capture.

A [local camera](../../src/gpu/local-reflection.ts) records six views of the nearby bank, planting, pool and sky. Each texel stores color and inverse radial distance. The [reflection lookup](../../src/gpu/local-ray.wgsl) uses that distance twice to compensate for the sample point moving away from the camera. Roughness and surface footprint select a filtered level. Suspended liquid shapes and the waterfall can [share the capture](../../src/gpu/renderer.ts).

The probe has one point of view. A surface hidden behind a bank cannot be recovered from that location. The renderer normally refreshes one face per frame, so moving objects can appear a few frames late. Large changes refresh all six. A frozen photo reuses the same capture for its sampling passes. Fine texture, multiple bounces and reflections of the reflecting object itself have limits.

## Draw the flow in light

![A fan of gold and pink water over a perspective grid, with palms and a sliced sun](../studio/coast.webp)

Load [Coast Road FM](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=i6d1ui). **Simulation → Render → Neon contours** controls the distant peaks, banks, sun, falling water, pool and palms separately. The falling lines use the moving sheet coordinates, so changing the waterfall shape bends the drawing. The final two cues in **Neon Current** trade the wire landscape for a moonlit cascade and low sunlight. **Motion → Heat shimmer** controls the wavering air in [Fields of Perihelion](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=ns7ac0).

| [A Slower Signal](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=18mvck6) | [Fields of Perihelion](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=ns7ac0) |
| --- | --- |
| ![Colored filament streams cross each other over the water](../studio/signal.webp) | ![Warm evening light at the lip of a broad fall](../studio/perihelion.webp) |

## What changed in the pixels

The [WebGPU tests](../../tests/webgpu-audit.test.mjs) compare the same paused view with one setting changed, then repeat the original view. These are individual red, green or blue values in a 448 × 252 readback. A pixel can contribute up to three changed values. These counts detect an inactive control and give an indication of reach. They do not score photographic accuracy.

| Comparison | Changed channel values |
| --- | ---: |
| Local reflection on water | 753 |
| Local reflection on liquid metal | 51,984 |
| The Two Operators, waterfall transmission | 44,159 |
| The Two Operators, Key power | 103,975 |
| The Two Operators, Rim power | 101,349 |
| Coast Road FM, ridge lines | 33,503 |
| Coast Road FM, rock contours | 118,442 |
| Coast Road FM, sliced sun | 122,431 |
| Coast Road FM, pool grid | 75,026 |
| Coast Road FM, falling lines | 56,528 |
| Coast Road FM, palms | 24,348 |
| Coast Road FM, heat shimmer | 139,290 |

The comparison used Dawn with a software Vulkan adapter. The screenshots here use the same renderer at 1536 × 864. No timing in this study estimates GPU frame rates on a MacBook or an RTX 4090.
