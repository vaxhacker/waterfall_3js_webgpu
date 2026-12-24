# Lights and motion

[After Closing](https://thewaterfall.co/#p=1nbf9nm) · [The Windmill Demo](https://thewaterfall.co/#p=12g0vln) · [Three Windows Past Midnight](https://thewaterfall.co/#p=1884736)

![Green strip lighting across the municipal pool, a canvas mill on a jetty and three phosphor screens beside a moonlit fall](media/fixtures.webp)

Find fixtures, light in mist and fluorescent faults in **Apps → [Beamz](#beamz)**. Drag on the waterfall to aim the selected lamp. The Circuit page drives the fault. Turn up the lamp’s circuit mix to put it on that circuit. Leave it at zero on any other lamps that should stay steady.

## Beamz

![Blue strip behind the fall, the beam footprint and the selected lamp’s position controls](studio/beamz-21.webp)

**Key**, **Fill** and **Rim** select a lamp for editing. Move **Power** above zero to light it. In the plan view, drag its position and use the height control for elevation. Drag across the waterfall itself to aim the fixture. Press Home to aim at the center. The scene and the instrument share the coordinates. When you switch lamps, the first one stays where you put it.

For a backlit curtain, start with **Glacier**, then change the strip length and the amount of light coming through the water. For a broken fixture, see [the last light in the baths](#the-last-light-in-the-baths). The moving Sun and Moon follow **Orrery**. Their scattered shafts have separate amounts here. At new moon the lunar shaft has no light to scatter.

![Lighting comparison on the same fall. A warm point, cyan and magenta rim, blue backlight and cool tubes change the spray, bank and reflection.](studio/beam-study-21.webp)

In reading order the pairs are unlit and Window light, Blue hour and Night swim, Glacier and Cool white, Amber wash and Service light. First compare the rim of the spray, then the reflection below it. The dark sky makes the individual lamps easier to see.

## The last light in the baths

Open **After Closing**. In **World → Liminal spaces → Fluorescents**, take **Tube saturation** down and drag **Gallery white** from warm to cool. **Phosphor bias** shifts the finish toward green or magenta. **Bank temperature split** lets the two sides disagree. Raise **White variation** to age individual fixtures.

Look at the broken strip in the water. Its visible length depends on your angle, the width of the diffuser and the moving pool. Under **Gallery spill** change **Tile bounce** to lift the walls and **Strip reflections** to change just the returned light. **Neighbor fill** softens the gap below a dark fixture.

**World → Fluorescent circuits** controls time. For a still image set **Circuit motion** to zero. If you are comfortable with changing light, try a slow restart.

1. Under **Outage & restart**, make the **Restart period** long and reduce **Starter pulse**. Try a few **Failing starts**. **Broken fixtures** stay dark across the whole cycle.
2. Under **Timing by row**, raise **Shared phase** until both banks breathe together. A little **Phase per bay** moves the interruption down the hall.
3. Change **Circuit seed** for another distribution of worn lamps. Restoring it brings back the same arrangement. Reduced motion also keeps the circuit steady.

### Place your own strip

In another scene, open **World → Key light**. Turn up its power and set the position. Aim the beam, then open **Strip light**. **Tube length** stretches the source around the center of the beam. **Tube rotation** rolls it around that axis. Turn **Visible tube** down to keep the glow without the housing. Fill and rim lights have their own copies. To check an individual light on the water, pause, adjust the angle and orbit around the highlight.

The [lamp color model](../src/sim/color-temperature.ts) computes an approximate white point from a thermal spectrum using [Wyman, Sloan and Shirley’s observer functions](https://jcgt.org/published/0002/02/01/). A neutral 6500 K setting leaves a white light white. The phosphor and hue controls are artistic adjustments. The model approximates color and omits the individual emission lines of a particular fixture.

## Which light makes the picture?

The sun sets the direction of the shadows. The brightest part of a shot can come from somewhere else: the magenta key light in **The Two Operators**, the ceiling in **After Closing**, the moon in **Moon Crossing the Spray**. To find out, pause and take one light at a time down to zero. In **The Two Operators** most of the color is light in the mist, so try **Light in mist** and **Lamp flare** as well as the lamps.

### Move a lamp on the map

1. Load **The Two Operators** and pause. Open **Simulation → World → Key light**. Drag the dot on the overhead map. Right is +X, upstream is −Z and the usual viewing bank is +Z. The map stays fixed as you orbit. The short white and blue lines mark the average lip and impact. They use the same [water landmarks as camera shots](../src/sim/shot.ts). They do not track individual droplets or displaced rocks.
2. Drag **Y** to change height from −2 to 22 m. Use **Aim** to turn the beam around the lamp and **Tilt** to raise or lower it. Zero bearing points upstream, +90° points along +X and negative tilt points down. The amber sector shows the beam's vertical cross section. The line on the map shows direction, with no claim about range or occlusion.
3. Use arrows on the focused control, Shift for ten steps and Escape during a drag to restore its starting values. The usual sliders still offer exact entry, pins and mapping. Placement leaves Power, beam width and other lamps alone. With Power at zero, raise it to see the result. At 180° half-angle, a point source shines in all directions. Narrow **Beam & aim → Beam half-angle** to see aiming affect it. A strip can still rotate.
4. To try a failing bulb, raise **Fluorescent response** beside Power. In **World → Fluorescent circuits**, set **Circuit motion** and **Failing starts** to 1, then resume. Turn down response to reduce the dip on just this lamp. The graph shows an example over one restart period from clock zero. Its height represents a fraction of Power. It is independent of playback position. A zero response keeps that lamp steady. Device reduced motion suspends the changes. Frozen photos and scored runs keep their starting preference until they finish.
5. For a visible fixture, raise **Strip light → Tube length**. Set **Visible tube** to zero to keep the light and hide the housing. For permanent dead bulbs use **World → Liminal spaces → Fluorescents → Broken fixtures**. This affects gallery tubes only. **Tube brightness** controls both their appearance and their spill.

### What each source does

The [main surface shader](../src/gpu/scene.wgsl) adds colored diffuse and glossy terms. [The shared lighting code](../src/gpu/common.wgsl) adds more terms in `rig()` for receivers such as stone, the liquid sheet and pool. A surface normal, viewing angle, material, visibility or distance can suppress one source and favor another. Light intensity, local Power and Sky fill have different scales. Their slider values alone cannot rank the lights.

| Source | What reaches the image |
| --- | --- |
| Sky & sunlight | The primary direction drives the sun disc, highlights and the [single sun shadow map](../src/gpu/renderer.ts). Sky mode sets the palette. Choosing Moonlight here colors the primary light blue. Lightning can briefly add to the same lighting term. |
| Multiple suns | Each [companion](../src/gpu/suns.wgsl) has its own disc and corona. Power scales both the sky image and surface light. Spill scales only the surface contribution, which also fades across the horizon. Neither companion has a separate depth shadow. |
| Planets & moons | [Orbital illumination](../src/sim/lighting.ts) scales with the lighting control, the square of the sine of angular radius and the lit fraction. A zero radius or zero lighting control cuts that contribution. **Moonfall → Great moon** uses a [separate disc and spill](../src/gpu/veil.wgsl) with its own phase, height and Moonlight on the falls. |
| External sky and fill | Sky brightness scales the backdrop and its filtered reflections. Sky fill scales a hemisphere tint on supported surfaces. Starlight depends on Star brightness. A bright spot in a panorama can reflect in water without becoming a second shadow caster. |
| Key, Fill and Rim | All three use the same model. Near a point, or the nearest point of a strip, the incoming scale is approximately Power × circuit level × cone weight ÷ (distance² + source radius²). Color temperature, green bias, hue and saturation tint it. The [visible tube](../src/gpu/practicals.wgsl), surface lighting, [mist and flare](../src/gpu/illumination.wgsl) have distinct paths. Flare tests camera visibility. The surface calculation has no local depth shadow. |
| Gallery and emissive props | The [circuit model](../src/sim/ballast.ts) supports 12 bays with two fixtures each. [Gallery shading](../src/gpu/liminal.wgsl) blends nearby rows. Other objects can emit visible color, contribute a reflection, or explicitly light surrounding material. Examples include [inspection lamps](../src/gpu/machines.wgsl), [station windows](../src/gpu/station.wgsl), forge, fire and crystals. The renderer does not bounce every glowing pixel into nearby geometry. |
| Spray and lens effects | [Free droplets and mist](../src/gpu/falls.wgsl) have their own sky and directional scattering paths. The surface lamp loop does not run on every bead. [Post-processing](../src/gpu/post.wgsl) can spread a bright feature far beyond the surface it lights. |

## A mill with cloth and timber

In **The Windmill Demo**, open **World → VRML worlds → Temple & windmill**. Slow **Sail speed** to zero and open **Canvas & masonry**. Try **Canvas spread** at each end of its travel. The spars stay visible with the canvas furled. Turn **Sail angle** to study the leading edges. Change **Sail billow** for the amount of curve, then restart the sails. The default 0.085 Hz is about one revolution every twelve seconds.

Use **Exposed brick**, **Roof patina** and **Mill weathering** for the shell. Turn the assembly with **Model heading**. **Jetty length** and the mill’s two position controls set its relationship to the water. The [Illinois Windmills construction guide](https://www.illinoiswindmills.org/mill-construction) informed the relationship between the cap, the sail stock and the tower. The mill is a clock-driven model. For machinery that responds to the flow, visit [The Drowned Forge](FORGE.md).

## Three signals after midnight

Open **Three Windows Past Midnight** and go to **World → Classic screensavers**. In **Picture tubes**, set **Signal offset** to zero and **Hue per screen** to zero to synchronize the little displays. Increase offset to show three moments of one rotation. **Route to screens** moves the drawing from open space onto the faceplates.

- **Four dimensions** controls the projections. Change **XW rotation** and **WY precession** one at a time. Increase **Fourth-axis eye** to flatten the difference between the near and far cubes.
- **Picture tubes** controls the image. Try a slight loss of **Vertical hold** before adding **Horizontal drift**. **Raster lines** and **Scanline depth** set the texture.
- **Oscilloscope** supplies a second signal. Change **Scope ratio** near a small whole number. Assign a slow LFO with a small range to make a nearly closed trace drift in and out of register.

The screens, settings and timing are available in other scenes. [Keep a URL, a still or an animation](GUIDE.md#catch-the-splash) after changing them.
