# Light in a moving waterfall

[Play The Two Operators](https://thewaterfall.co/#p=3g0aqz) · [Bring up Nickel Orchard](https://thewaterfall.co/#p=16l4gbg) · [Play Neon Current](https://thewaterfall.co/#t=fggje8)

![Two different lamps shine through the same falling water](studio/operators.webp)

## Put light behind the water

1. Load **The Two Operators** and pause with **Space**. Open **Explorer → Fluid → Whitewater → Backlit water**.
2. Drag **Waterfall backlight** to zero. The rock face still receives light. Increase it again to see which part of the curtain transmits the lamps’ colors.
3. Under **World → Key light** move the lamp horizontally, then along its depth axis. Repeat with **Rim light**. Keep the two colors distinct while placing the lamps.
4. Increase **Forward light bias** and orbit. The angle between each world-space lamp and the camera controls which glints brighten. **Light diffusion in water** broadens that response.
5. Resume playback. Move **Light through strands** between zero and two to watch moving folds break the light into shafts.

The Key, Fill and Rim fixtures are shared with the rest of the scene. A lamp’s power, position, color temperature, tint and flicker follow the same settings when viewed through the curtain. The model estimates thickness and directional scattering in the [sheet shader](../src/gpu/falls.wgsl). It approximates light transport.

## Reflect the gorge

| [Nickel Orchard](https://thewaterfall.co/#p=16l4gbg) | [A Ribbon with One Side](https://thewaterfall.co/#p=g2t6df) |
| --- | --- |
| ![Violet spheres reflecting both banks](studio/nickel.webp) | ![A twisted mercury ribbon above the sunlit pool](studio/ribbon.webp) |

Under **Fluid → Whitewater → Local reflections**, try **Sheet reflections** at zero and at one. Set **Reflection softness** low to pick out the bank. Raise **Reflection breakup** to stretch it into ripples. **Bubble diffusion** scatters the view as the sheet fills with air. **Sheet reflection gain** changes the reflected contribution independently of the sun.

Clear water reflects most strongly at a grazing angle. The metallic surface reflects much more of the world head-on. Compare the lip and the base of each fall. Local reflections support water, methane, liquid metal, oil, glue, honey, molasses, maple syrup and mixtures containing them. Fully frozen falls, inactive flows and library miniatures skip the dedicated capture.

A [local camera](../src/gpu/local-reflection.ts) records six views of the nearby bank, planting, pool and sky. Each texel stores color and inverse radial distance. The [reflection lookup](../src/gpu/local-ray.wgsl) uses that distance twice to compensate for the sample point moving away from the camera. Roughness and surface footprint select a filtered level. Suspended liquid shapes and the waterfall can [share the capture](../src/gpu/renderer.ts).

The probe has one point of view. A surface hidden behind a bank cannot be recovered from that location. The renderer normally refreshes one face per frame, so moving objects can appear a few frames late. Large changes refresh all six. A frozen photo reuses the same capture for its sampling passes. Fine texture, multiple bounces and reflections of the reflecting object itself have limits.

## Draw the flow in light

![A fan of gold and pink water over a perspective grid, with palms and a sliced sun](studio/coast.webp)

Load [Coast Road FM](https://thewaterfall.co/#p=i6d1ui). **Explorer → Render → Neon contours** controls the distant peaks, banks, sun, falling water, pool and palms separately. The falling lines use the moving sheet coordinates, so changing the waterfall shape bends the drawing. The final two cues in **Neon Current** trade the wire landscape for a moonlit cascade and low sunlight. **Motion → Heat shimmer** controls the wavering air in [Fields of Perihelion](https://thewaterfall.co/#p=ns7ac0).

| [A Slower Signal](https://thewaterfall.co/#p=18mvck6) | [Fields of Perihelion](https://thewaterfall.co/#p=ns7ac0) |
| --- | --- |
| ![Colored filament streams cross each other over the water](studio/signal.webp) | ![Warm evening light at the lip of a broad fall](studio/perihelion.webp) |
