# Which light is making the picture?

The sun sets the shadow direction. The brightest part of a shot can come from somewhere else. In **The Two Operators**, the magenta key lights the air in front of the waterfall. Turn off mist lighting and lamp flare, and the cyan rim has a larger effect than the key. In **After Closing**, the main source is the ceiling. In **Moon Crossing the Spray**, the moon has about five times the impact of the primary sun on the displayed image.

## Try it in the editor

1. Load **The Two Operators** and pause. Open **Simulation → World → Key light**. Drag the dot on the overhead map. Right is +X, upstream is −Z and the usual viewing bank is +Z. The map stays fixed as you orbit. The short white and blue lines mark the average lip and impact. They use the same [water landmarks as camera shots](../../packages/waterfall-core/src/sim/shot.ts). They do not track individual droplets or displaced rocks.
2. Drag **Y** to change height from −2 to 22 m. Use **Aim** to turn the beam around the lamp and **Tilt** to raise or lower it. Zero bearing points upstream, +90° points along +X and negative tilt points down. The amber sector shows the beam's vertical cross section. The line on the map shows direction, with no claim about range or occlusion.
3. Use arrows on the focused control, Shift for ten steps and Escape during a drag to restore its starting values. The usual sliders still offer exact entry, pins and mapping. Placement leaves Power, beam width and other lamps alone. With Power at zero, raise it to see the result. At 180° half-angle, a point source shines in all directions. Narrow **Beam & aim → Beam half-angle** to see aiming affect it. A strip can still rotate.
4. To try a failing bulb, raise **Fluorescent response** beside Power. In **World → Fluorescent circuits**, set **Circuit motion** and **Failing starts** to 1, then resume. Turn down response to reduce the dip on just this lamp. The graph shows an example over one restart period from clock zero. Its height represents a fraction of Power. It is independent of playback position. A zero response keeps that lamp steady. Device reduced motion suspends the changes. Frozen photos and scored runs keep their starting preference until they finish.
5. For a visible fixture, raise **Strip light → Tube length**. Set **Visible tube** to zero to keep the light and hide the housing. For permanent dead bulbs use **World → Liminal spaces → Fluorescents → Broken fixtures**. This affects gallery tubes only. **Tube brightness** controls both their appearance and their spill.

## What changed in six frozen views?

These are **measurements of displayed image changes**, in 8-bit RGB levels. A larger number means the edit changed more of the frame, changed some pixels more strongly, or both. The values cannot be added into percentages of illumination. They include reflections, haze, exposure, grading and the response of the display transform.

| Preset | Mean absolute change when each setting goes to zero |
| --- | --- |
| Hidden Sanctuary | Light intensity **38.84**, Sky fill 8.59, Sunlit spray 0.68 |
| The Two Operators | Light in mist **33.96**, Key power 32.65, Rim power 5.05, Lamp flare 2.26, Light intensity 1.19 |
| Three Colors of Noon | Primary intensity **66.67**, Second sun 8.21, Third sun 2.97. Keeping both discs and cutting only Second sunlight or Third sunlight gave 2.66 each. |
| Moon Crossing the Spray | Moonlight **12.54**, Light intensity 2.51, Sky fill 1.59 |
| After Closing | Tube brightness **46.84**, Sky fill 5.46, Light intensity 0.92, Circuit motion 0.70 |
| Amber Lens | Light intensity **24.23**, Key power 9.25, Machine garden lamp brightness 4.32, Light on pool 1.40 |

**Where you look matters.** In The Two Operators, removing Key changed a rectangle around the magenta lamp by 100.58 levels. Removing Rim changed it by 0.07. Over the cyan beam on the right, Rim changed 42.80 and Key changed 35.30. The two rectangles start at (150, 62) and (266, 124) from the top left and measure 84 × 62 and 61 × 46 pixels.

**Shared effects matter.** With the original mist and flare, switching off both lamps changed 38.27 levels. After setting both Light in mist and Lamp flare to zero and taking a fresh reference, switching off Key changed 0.31, Rim 0.56 and both together 0.87. Most of the visible effect in this view comes from the light reaching the camera through the air. The mist and flare controls act on the lamps’ own contributions. Assigning the same change to both the lamp and the effect would count it twice.

### Method and limits

A local copy of the [offscreen gallery test](../../tests/gallery-native.mjs) ran with the full material atlas, Dawn on Vulkan, Mesa 25.2.8 llvmpipe, High quality, 448 × 252 SDR, no panel offset and the first 1/30 s frame. Each edit started from the preset. Camera position, view direction and time matched across each comparison. Repeating each original frame gave zero difference. The metric is the sum of absolute RGB byte differences divided by three times the pixel count. The luma values below use the gallery’s display weights of 0.2126, 0.7152 and 0.0722 for red, green and blue. A steady first frame says little about motion, the duration of outages or user preference.

To repeat the comparison, configure a local Dawn binding as in the [gallery review](../GALLERY-REVIEW.md). The test copy marked every uploaded layer ready with `source.mask = 2 ** m.layers.length - 1` after `source.mipmaps(0, m.layers.length, 0)`. Use that same mask for a full-resolution comparison, then run

```sh
node tests/gallery-native.mjs --tag=lighting --indices=235 --width=448 --quality=High --frames=1 --variations=base,keyPower:0,rimPower:0,lampMist:0,lampFlare:0,sunlight:0
```

The [Chrome component check](../../tests/light-panel.mjs) exercises the [placement control](../../packages/waterfall-core/src/ui/light-placement.ts) separately. In Chrome 154, dragging The Two Operators' key from X/Z (−2, −1) to (8, 9) m emitted eight position edits. Escape restored the original coordinates. A touch tap moved only X/Z. Turning the dial from 151° to 0° and 90° changed only azimuth. Rendering those two bearings independently changed 31.14 and 28.90 levels against the original. The [model tests](../../tests/light-edit.test.mjs) compare directions and the example trace with the values sent to the GPU.

## How the renderer combines sources

The [main surface shader](../../packages/waterfall-core/src/gpu/scene.wgsl) adds colored diffuse and glossy terms. [The shared lighting code](../../packages/waterfall-core/src/gpu/common.wgsl) adds more terms in `rig()` for receivers such as stone, the liquid sheet and pool. A surface normal, viewing angle, material, visibility or distance can suppress one source and favor another. Light intensity, local Power and Sky fill have different scales. Their slider values alone cannot rank the lights.

| Source | What reaches the image |
| --- | --- |
| Sky & sunlight | The primary direction drives the sun disc, highlights and the [single sun shadow map](../../packages/waterfall-core/src/gpu/renderer.ts). Sky mode sets the palette. Choosing Moonlight here colors the primary light blue. Lightning can briefly add to the same lighting term. |
| Multiple suns | Each [companion](../../packages/waterfall-core/src/gpu/suns.wgsl) has its own disc and corona. Power scales both the sky image and surface light. Spill scales only the surface contribution, which also fades across the horizon. Neither companion has a separate depth shadow. |
| Planets & moons | [Orbital illumination](../../packages/waterfall-core/src/sim/lighting.ts) scales with the lighting control, the square of the sine of angular radius and the lit fraction. A zero radius or zero lighting control cuts that contribution. **Moonfall → Great moon** uses a [separate disc and spill](../../packages/waterfall-core/src/gpu/veil.wgsl) with its own phase, height and Moonlight on the falls. |
| External sky and fill | Sky brightness scales the backdrop and its filtered reflections. Sky fill scales a hemisphere tint on supported surfaces. Starlight depends on Star brightness. A bright spot in a panorama can reflect in water without becoming a second shadow caster. |
| Key, Fill and Rim | All three use the same model. Near a point, or the nearest point of a strip, the incoming scale is approximately Power × circuit level × cone weight ÷ (distance² + source radius²). Color temperature, green bias, hue and saturation tint it. The [visible tube](../../packages/waterfall-core/src/gpu/practicals.wgsl), surface lighting, [mist and flare](../../packages/waterfall-core/src/gpu/illumination.wgsl) have distinct paths. Flare tests camera visibility. The surface calculation has no local depth shadow. |
| Gallery and emissive props | The [circuit model](../../packages/waterfall-core/src/sim/ballast.ts) supports 12 bays with two fixtures each. [Gallery shading](../../packages/waterfall-core/src/gpu/liminal.wgsl) blends nearby rows. Other objects can emit visible color, contribute a reflection, or explicitly light surrounding material. Examples include [inspection lamps](../../packages/waterfall-core/src/gpu/machines.wgsl), [station windows](../../packages/waterfall-core/src/gpu/station.wgsl), forge, fire and crystals. The renderer does not bounce every glowing pixel into nearby geometry. |
| Spray and lens effects | [Free droplets and mist](../../packages/waterfall-core/src/gpu/falls.wgsl) have their own sky and directional scattering paths. The surface lamp loop does not run on every bead. [Post-processing](../../packages/waterfall-core/src/gpu/post.wgsl) can spread a bright feature far beyond the surface it lights. |

## Skylight around the banks

Pause **Hidden Sanctuary** and open **Apps → SunO)))**. Leave **Sky fill** above zero and move **Bank lightmap** from 0% to 100%. Watch the low plants and the rocks beside the pool. Sheltered areas receive less sky light. The slider starts at 0% so older scenes keep their lighting.

The renderer estimates how much sky the surrounding terrain blocks in eight directions. Each renderer bakes a 256 × 256 map on first use and updates it when its terrain changes, including when you place a rock. The map uses 256 KiB of texture data. It stores height, the blocked fraction of sky and two components that describe where the obstruction lies. A face turned toward an opening receives more sky fill than a face turned toward a wall. Horizontal surfaces retain the previous average. Opposite walls cancel the directional change. Moving the camera, changing the sun or adjusting the slider reuses it. Sky color and intensity stay live.

The map stores one surface height per cell. Shading fades away from that surface, so the map cannot resolve stacked ledges or the underside of a cave. It affects diffuse sky fill on bank stone and foliage. Direct light, spray and water keep their own lighting. Reflections already show the shaded banks.

## Brighter spray, softer shadows and stable highlights

- **Try the existing controls first.** In Hidden Sanctuary, raising **Fluid → Falling water → Airborne water → Sunlit spray** from 1.12× to 2× lifted mean display luma in the impact area from 192.63 to 195.59. A dark right-bank patch stayed at 24.46. The impact rectangle was (147, 152), 144 × 29 pixels, and the bank was (348, 54), 64 × 56. These mixed pixels include background. A little more spray brightness here needs no new lamp.
- **Separate softness from lift.** Raising **World → Stone and shadows → Shadow softness** from 1.22× to 2.5× changed 0.17 RGB levels across the frame. Raising **Celestial light → Shadow lift** from 0.12 to 0.20 lifted mean display luma from 95.38 to 99.33. The first widens the surface shadow filter. The second allows more direct light in shadow. [Spray visibility](../../packages/waterfall-core/src/gpu/nappe.wgsl) uses a cheaper single comparison. Sun disc radius changes the drawn sun. Lamp Edge softness feathers the cone.
- **Check motion separately.** Try **Render → Motion detail → Spray stability**, **Wet highlights** and **Shadow contact**. Compare a slow, repeatable pan and a stationary frame. Check temporal variation on wet rock, peak clipping in spray and loss of crisp droplet edges. No pan result can be inferred from the stills above.
- **If colored spray is still missing**, test a bounded local scattering term on the mist billows first. Reuse the existing lamp colors, phase, cone and attenuation, and keep a fast path when all lamps are off. Compare against the existing Light in mist pass to avoid applying the same effect twice. For a beam leaking through rock, test one optional shadowed spotlight before budgeting shadows for every source. Measure GPU time, memory and flicker on both a phone and a desktop. These are proposals. This review leaves the lighting shaders and preset brightness unchanged.

## Lessons from Unity URP and Blender

**Unity 6 URP** separates the main directional light from additional lights. Default Forward allows one main and up to eight additional lights per object. Forward+ removes that per-object limit. Additional-light shadow resolution, soft filtering and main-light cascades have separate costs. [URP limits](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/lighting/light-limits-in-urp.html), [additional-light loop](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/use-built-in-shader-methods-additional-lights-fplus.html) and [pipeline asset](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/universalrp-asset.html).

URP's [Lit material](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/lit-shader.html) separates visible emission from whether other objects receive that light through global illumination. Its [Rendering Debugger](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/features/rendering-debugger-reference.html) can isolate lighting features. Counting lights helps estimate cost. To tell an artist which light matters, measure the change at their chosen surface.

**Blender** distinguishes a spot's cone edge from the softness of cast shadows, and area lights represent extended emitters. Its spot size is the full cone angle, so a 60° Blender spot corresponds to a 30° half-angle here. [Light objects](https://docs.blender.org/manual/en/latest/render/lights/light_object.html?highlight=lumens). [Cycles](https://docs.blender.org/manual/en/5.0/render/cycles/light_settings.html) can illuminate from lamps, the background and emissive objects. [EEVEE](https://docs.blender.org/manual/en/5.3/render/eevee/world_settings.html) stores world lighting in a probe. [Cycles Light Groups](https://docs.blender.org/manual/en/latest/render/layers/passes.html) can isolate selected sources into separate passes for compositing.

**A practical next diagnostic** would reuse a pinned Probe sample. Freeze the scene, report the active sources at that material, then measure one group's effect on a small patch at a time. Show changes in linear RGB before grading and the corresponding displayed difference separately. Keep sky reflection, emission, mist and lens effects distinct. Only report a percentage if every included term is measured in the same linear buffer and their sum reproduces the reference within a stated tolerance. Leave unmeasured terms labeled and avoid writing diagnostic switches into scene settings.
