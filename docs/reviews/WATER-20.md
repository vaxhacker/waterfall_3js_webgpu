# Shape the liquid and the shot

[Start in Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [All controls](../GUIDE.md) · [Release checks](../release/STUDIO-CHECKLIST.md)

**Apps → Water** brings the liquid, the dye and the landing together. **Image** includes the camera. **Scene** holds the plants. You can also type a setting name in Simulation search. The results go to the same controls, including saved routes and pins.

| What you want | App | First adjustment |
| --- | --- | --- |
| Run two liquids together | [Liquid Love](#liquid-love) | Recall Amber current and move Liquid B share |
| Control how a thread piles up | [Walker House](#walker-house) | Set Maple ribbon and reduce Folds |
| Watch one dose cross the lip | [Chroma Flow](#chroma-flow) | Recall Kingfisher, switch the feed to Manual, then Dose now |
| Find a comfortable view | [GR1PH4ND](#gr1ph4nd) | Drag one of the two camera diagrams |
| Change the bank around the fall | [Growroom](#growroom) | Pick a plant shape and vary the density |

A preset in any of these windows takes effect on selection. Browsing the Apps list, opening a window or changing its tab leaves the scene alone.

## Liquid Love

![Liquid Love shows two pouring threads, their mixture and the properties of liquid A](../studio/love-20.webp)

Choose **Amber current**. Liquid A is water and Liquid B is honey. The reading under the pour describes the combined material. The controls under **Liquid A** change the starting liquid. Slide toward B to see A contribute less. **Ratio bias** changes how much of the second liquid you get at intermediate positions. **Use A only** takes B out.

![Hidden Sanctuary with water, 25 percent honey, 50 percent honey and pure honey](../studio/honey-20.webp)

Read across, then down. These are the first frames of four real WebGPU runs with the same camera and simulation time. The window above draws a simplified view from the same blend, ice, drag, fall time and contraction functions. Its crop and swirl differ from the whole scene.

The 19 settings here include material choice, optical properties and marbling. Try any of ten blends. Changing the selected substance updates its physical defaults. **Fluid** keeps quick access to the main material and fluidity.

## Walker House

![Walker House shows a wound strand of maple syrup and the controls for heat, viscosity, light and the landing](../studio/walker-20.webp)

Open [Maple After Rain](https://thewaterfall.co/#p=1l4doxy). Choose **Amber maple** to start from a single material. Adjust **Bath** for temperature, then change **Folds** and **Mound**. The 18 syrup controls share a window with eight adjustments that affect other materials too. A maple sample labeled **Preview only** means the waterfall currently contains no syrup. The [syrup guide](../SYRUP.md) explains transmission and thermal thinning.

### What happens to the small bubbles

Close to the camera, the shader looks through individual air lenses and shades the bright rim of each one. Before this change, the lenses disappeared once they became too small to resolve. Now their total projected area contributes to soft, transmitted light at that distance. The transition uses an estimate of radius weighted by area. Fine bubbles make the transition before larger ones. The fall reuses its filtered reflection, visibility and strand color.

For a random number `u` uniformly distributed between zero and one, each cell has a normalized radius `r = 0.268 × (0.22 + 0.78 × uᵇ)`. The size bias is `b`. The mean area is `π E[r²]`, scaled by the local probability of a bubble. The radius used for the fade is `E[r³] / E[r²]`. The two subpixel populations combine as `1 − (1 − A)(1 − B)`. This is a filtered shading approximation. It does not simulate the motion of individual gas molecules.

[Shader](../../packages/waterfall-core/src/gpu/cataract.wgsl) · [Numerical test](../../tests/syrup-air.test.mjs) · [Frame comparison](../../tests/liquid-frames.mjs)

## Chroma Flow

![Chroma Flow showing three warm pulses and the three color wells with eyedroppers](../studio/chroma-20.webp)

The crosshair marks the source. The moving dot follows the outlet as it sweeps. Drag the source in the diagram or pick a point in the river. **Study** shows an example if the active scene has no trace to display. The live view uses the simulation’s actual pigment positions and concentration. **Hold print** stops only the dye. The switch reads **Dye + river** when starting both together.

**Flow**, **Source** and **Pigments** organize the 28 settings. Click a well to mix a color. The eyedropper beside each pigment samples the picture. **Use K0LORS palette** brings the palette into the dye. Camera presets stay in GR1PH4ND. Read the [pulse and print walkthrough](../DYE.md).

## GR1PH4ND

![Camera plan and profile with an orange eye position and a dotted Survey path](../studio/grip-20.webp)

Drag the plan to orbit and the profile to change elevation. The arrow keys work too. Hold Shift for finer changes. The dotted path shows the programmed motion. The actual eye and target appear in orange, so you can see when bank clearance or sway alters the path. **Travel**, **Framing** and **Sway** hold 25 settings.

**River view** and **Print view** change framing only. Enable the upstream river independently for the first shot. **Reset shot** restores the starting composition and motion of the loaded scene. It leaves optics alone. Use LENS if you changed the lens or focus. The scene clock can stay paused while you move the camera.

## Growroom

![Growroom with a planted glasshouse beside a potting bench. A Northern Lights plant in flower stands under the lamp](../studio/growroom-36.webp)

The glasshouse shows the planting pattern, the density of each kind of plant and the wind from **Simulation → Motion → Plant movement**. The potted plant shows the leaf and the flower up close, including when the bank is off. **Classic fans** has a fixed finish and no flowers. Other forms let you change the details. Sheen needs flowers. The strips under the density controls run from shade to backlight. Palms keep their separate count.

Growroom has 16 settings. The drawing uses the pigments and proportions of the scene’s plants. It is drawn in code from the current settings, so automation moves it too. Its light and arrangement are a study of the controls and can differ from the final landscape. A new pattern or form keeps the water moving.

## Checks and limits

The material comparison used a software WebGPU adapter, production material maps, Hidden Sanctuary at High and 512 × 288 pixels. The table counts a pixel if the sum of absolute differences across the three 8-bit channels exceeds three. This measures a visible response to a control. It cannot establish physical accuracy.

| Change at a fixed time | Pixels changed out of 147,456 |
| --- | ---: |
| Plain water to the water endpoint of the blend | 0 |
| Pure honey to the honey endpoint | 0 |
| Water to 50% honey | 65,101 |
| Amber current with and without marbling | 53,644 |
| Golden to very dark maple | 47,727 |
| Clear maple to default trapped air | 2,012 |
| Clear maple to trapped air with Fine bubbles at zero | 774 |
| Clear maple to trapped air with Fine bubbles at 2× | 5,936 |
| Air off with both fine bubbles and reflections at maximum | 0 |

A separate sweep checked 221,400 shader samples. The largest absolute error in the fully unresolved area was 0.00000111 or less against numerical integration. Individual bubbles still require a close camera. The comparison applies to syrup in the fall. The pool has its own shading.

With the local Dawn binding and decoded maps available, reproduce the comparison from the repository root.

```sh
CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache node tests/gallery-native.mjs --liquid-samples --indices=0 --width=512 --quality=High --tag=liquids
CASCADE_DAWN=.cache/dawn.node node tests/syrup-air.test.mjs
```

The browser tests exercise the real Lit windows. At 900 CSS pixels wide, Chroma Flow measured 562 pixels high and GR1PH4ND measured 624. At 390 they measured 1,028 and 1,139. They scroll vertically on phones. The two diagrams took 0.5 and 0.4 ms respectively at the 95th percentile across 48 local draws. These timings cover drawing commands and exclude presentation. A separate WebGPU check with substitute terrain textures found no pixel differences after Reset shot.

[Browser checks for liquids](../../tests/liquid-device.mjs) · [Plant controls](../../tests/growroom-device.mjs) · [Shot and dye controls](../../tests/motion-device.mjs) · [Window navigation](../../tests/motion-window.mjs)
