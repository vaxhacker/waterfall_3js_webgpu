# What the river leaves behind

[Open The Fourteenth Mark](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=193w8w9) · [Take The Sunken Meridian tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=4gwsgb) · [Visit A Wizard’s Palace](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1g421vt) · [Build checks](../release/STUDIO-CHECKLIST.md)

![The camera stays still while the pond covers the steps and the two bronze gauges](../studio/meridian-tide-22.webp)

Watch the steps on the left. Over 21 seconds, the water climbs fourteen 10 cm divisions, holds at the top, drains and pauses. The two lanterns barely clear the crest. The tread faces dry first. A sheen lasts longer inside the joints.

## Flood memory

Open **Simulation → Fluid → Flood memory** on any open pool. **High water** holds a fixed height. Select **Drawdown** while the water is high to see the damp outline. **Still pool** turns the feature off. The hard floor uses a separate film solver, so switch it off in **Pool & shoreline** first.

![The white cursor marks the current level. Two shaded profiles compare exposed surfaces with crevices.](../studio/gauge-22.png)

| To change | Adjust |
| --- | --- |
| The height of a stationary pond | Set **Flood pulse** to 0 and drag **Pool rise**. A 0.75 m rise covers the lower half of the two rulers. |
| The height of the crest | **Flood pulse** fills a percentage of the distance from Pool rise to 1.40 m. The lunar tide adds to that level. |
| How long the landing stays underwater | **Flood period** gives the length of a cycle. **Crest hold** gives its fraction at the top. |
| Whether a short surge leaves a line | **Soak time** is how long half the remaining dry pores take to fill. |
| How quickly the line disappears | **Drying time** is the exposed half-life. **Pocket retention** extends this up to nine times in the sheltered parts. |
| The finish on a recently uncovered step | **High-water stain** changes darkness and glints. **Wet moss** deepens the green in damp cracks. Neither changes the pond height. |

The graph traces the prescribed rise. The marker includes the tide. The two profiles record wetness by elevation. **Pause** holds the water and the drying clock. **Scene JSON** and **Copy URL** preserve that history. A regular scene link starts fresh.

## The Sunken Meridian

[![Two birds guard a sun gate around the waterfall](../studio/ibis-gate-22.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cpmk9q)

[The Ibis Gate](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cpmk9q) opens on the entire ruined city. The arch bridges the cascade. Its supports and stairs occupy the collision map, leaving the space below the arch open to the water.

| [The Fourteenth Mark](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=193w8w9) | [The Bronze Meridian](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1j2p5bf) |
| --- | --- |
| ![Low water exposes the stone steps and the bronze flood scales](../studio/fourteenth-22.webp) | ![Fixed compass with a verdigris rim in moonlight](../studio/bronze-meridian-22.webp) |

**Simulation → World → Flooded city** has five arrangements and ten controls. Set the gate, galleries, birds, stairs, gauges and dial separately. Change the two glass colors’ light levels, bronze patina and gilding independently of the architecture. **Bronze dial** at zero removes the compass and its base. Only the night shot uses it.

## A Wizard’s Palace

[![A crooked hat drifts between the lit towers and the viewer](../studio/wizard-palace-22.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1g421vt)

Open **Simulation → World → A Wizard’s Palace**. Start with **Star gate** and change the curve of the roofs. **Arcade bays** adds arches along the banks. **Gate span** leaves room for a wider spillway. The stone, copper and window light have separate controls.

| [The Missing Astronomer](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=jch3mc) | [Winter Orrery](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=xtq3c9) |
| --- | --- |
| ![Close view of the embroidered hat, brass and moonstone](../studio/astronomer-22.webp) | ![Copper spires between a winter moon and the sun](../studio/winter-orrery-22.webp) |

**Wizard hat** sets the brim diameter. Place it over open water with **Hat X** and **Hat Z**. Turn the brooch toward the camera, change the felt hue and adjust the moonstone. **Hat drift** gives the width of the eddy. Zero keeps the brim in one place while it bobs. The hat follows the surface and draws a small wake. It has no rigid-body contacts or simulated displacement.

## How the waterline works

The flood curve prescribes the level of the reservoir. A shared height goes into the wet cells of the GPU wave field, the reflection plane, the foot of the falls, object contacts, picking and stone launches. This assumes an external inflow and outflow. It cannot predict discharge into another basin.

Each of 36 levels at 6 cm spacing holds a separate exposed and sheltered wet fraction. Filling and draining use exponential rates. At a half-life of *T*, the remaining fraction after *t* seconds is 2<sup>−t/T</sup>. The shader interpolates adjacent heights, varies the contact line with the stone grain and uses the local slope and texture to distinguish pockets. This makes two points at the same height dry differently without keeping a second simulation per rock. It does not track individual puddles flowing from one crack to another.

Darkening and the narrow specular film take cues from [Jensen, Legakis and Dorsey on wet materials](https://www-graphics.stanford.edu/~henrik/papers/egwr99/) and [Lagarde and Harduin on drying, porosity and puddles](https://seblagarde.wordpress.com/wp-content/uploads/2013/08/gdce13_lagarde_harduin_light.pdf#page=61). The simulator uses its own elevation history and surface approximation.

## Checks

The High renders above use the application shaders and texture atlas on Dawn with a software Vulkan adapter. Measurements describe those frames. They cannot predict a particular graphics card’s frame rate.

| Fixed camera comparison | The Fourteenth Mark, 896 × 504 | First scene, 768 × 432 |
| --- | ---: | ---: |
| Baseline versus empty memory, same height | 0 | 0 |
| Raise the pool to 0.75 m | 220,653 | 175,966 |
| Recently drained versus dry at the same height | 17,731 | 45,447 |
| Six seconds later with maximum pocket retention | 10,266 | 31,504 |
| Six seconds later with zero pocket retention | 660 | 1,823 |
| Ten minutes later versus a steady low pool | 0 | 0 |
| Bypass with a full wet history versus off | 0 | 0 |

Counts include pixels where the sum of absolute differences in the three 8-bit RGB channels exceeds three. Every zero row also matched byte for byte in RGB. The test holds the wave field, camera and lighting fixed, gives both materials three seconds underwater, then varies the drying time. Run [the comparison](../../tests/flood-samples.mjs) through `tests/gallery-native.mjs` with `--indices=460 --quality=High --width=896 --flood-samples`.

[Wet cells and buoyancy](../../tests/flood.test.mjs) cover 589,824 GPU cells over nine levels, a duck grounding and floating free, height bounds, broken saves and restore. [Bank culling](../../tests/render-13.test.mjs) changes the flood and tide at a stationary camera. [The city](../../tests/meridian.test.mjs) and [the palace](../../tests/palace.test.mjs) check geometry, controls and program isolation.

I recorded 36 seconds per scene from the browser mixer at 48 kHz in stereo. Across the six scenes, average levels ranged from −28.57 to −24.57 dBFS RMS. Peak levels ranged from −14.45 to −12.04 dBFS. These measurements check headroom. They don't tell us how a speaker or a particular pair of headphones will sound.

### A check against Preview 21

With flooding off, the two builds matched on all 42 readbacks for Hidden Sanctuary. The strict [paired comparison](../../tests/render-pairs.mjs) flagged four one-bit differences in the 16-bit opaque and color buffers on the first frame of Orchid Gate. Its displayed frame matched. A diagnostic run that continued past the mismatch crashed in the native software renderer while hosting both builds in one process. I could reproduce the crash there. Its cause remains open.

I then rendered Orchid Gate and Slow Water Radio in separate processes using [the gallery renderer](../../tests/gallery-native.mjs) at High, 512 × 288 with four frames per scene. Both versions finished. On the fourth frame Slow Water Radio matched exactly. Orchid Gate differed at one pixel in 147,456, by one level on an 8-bit channel. The strict comparison remains unchanged.

With both players running Preview 22, all 120 readbacks matched. Previews 21 and 22 also completed the same three scenes together with readback disabled. This narrows the failure to the cross-build readback case we tested. Its cause is still unknown.
