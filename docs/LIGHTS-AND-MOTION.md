# Lights and motion

[After Closing](https://thewaterfall.co/#p=1nbf9nm) · [Temple of the Glowing Orb](https://thewaterfall.co/#p=153v32c) · [Three Windows Past Midnight](https://thewaterfall.co/#p=1884736)

![Green strip lighting across the municipal pool, a canvas mill on a jetty and three phosphor screens beside a moonlit fall](media/fixtures.webp)

Find fixtures, light in mist and fluorescent faults in **Apps → [Beamz](reviews/LIGHT-21.md#beamz)**. Drag on the waterfall to aim the selected lamp. The Circuit page drives the fault. Turn up the lamp’s circuit mix to put it on that circuit. Leave it at zero on any other lamps that should stay steady.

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

## A mill with cloth and timber

In **Temple of the Glowing Orb**, open **World → VRML worlds → Temple & windmill**. Turn **Orb pavilion** down to zero. Set **Windmill** to 1.16×, **Mill X** to 3.7 m and **Mill Z** to 4.25 m. Set **Sail speed** to zero and open **Canvas & masonry**. Try **Canvas spread** at each end of its travel. The spars stay visible with the canvas furled. Turn **Sail angle** to study the leading edges. Change **Sail billow** for the amount of curve, then restart the sails. Set **Sail speed** to 0.085 Hz for one revolution every twelve seconds.

Use **Exposed brick**, **Roof patina** and **Mill weathering** for the shell. Turn the assembly with **Model heading**. **Jetty length** and the mill’s two position controls set its relationship to the water. The [Illinois Windmills construction guide](https://www.illinoiswindmills.org/mill-construction) informed the relationship between the cap, the sail stock and the tower. The mill is a clock-driven model. For machinery that responds to the flow, visit [The Drowned Forge](FORGE.md).

## Three signals after midnight

Open **Three Windows Past Midnight** and go to **World → Classic screensavers**. In **Picture tubes**, set **Signal offset** to zero and **Hue per screen** to zero to synchronize the little displays. Increase offset to show three moments of one rotation. **Route to screens** moves the drawing from open space onto the faceplates.

- **Four dimensions** controls the projections. Change **XW rotation** and **WY precession** one at a time. Increase **Fourth-axis eye** to flatten the difference between the near and far cubes.
- **Picture tubes** controls the image. Try a slight loss of **Vertical hold** before adding **Horizontal drift**. **Raster lines** and **Scanline depth** set the texture.
- **Oscilloscope** supplies a second signal. Change **Scope ratio** near a small whole number. Assign a slow LFO with a small range to make a nearly closed trace drift in and out of register.

The screens, settings and timing are available in other scenes. [Keep a URL, a still or an animation](GUIDE.md#catch-the-splash) after changing them.
