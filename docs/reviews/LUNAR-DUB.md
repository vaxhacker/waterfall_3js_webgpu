# Where the four jets land

Open **Lunar Dub** and watch the silver arcs for at least three seconds. The first beads reach the pool about 2.7 seconds after launch. Each jet should raise a small rim, throw a few smaller beads and leave a widening ripple. Turn **Spray** down to zero to isolate the rim. **Splash crown** controls its height.

## What the simulation tracks

Each primary drop keeps its origin when the nozzle moves or switches off. At a downward pool crossing the existing contact supplies the pressure impulse and the Drops sensor event. Calling the manual Splash tool here would double the pressure and create an unrelated sensor event.

[High-speed imaging by Zhang and colleagues](https://doi.org/10.1017/jfm.2011.396) shows that the liquid sheet and its breakup depend on speed and viscosity. [Wang and colleagues](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/analysis-of-highspeed-drop-impact-onto-deep-liquid-pool/EA1176C1DB539BBAB00F3EDA2FF151B9) distinguish the initial spray from droplets released by the expanding crown. WaterfallSim represents the larger rim and a few outgoing droplets. It does not resolve the initial sheet, trapped air or cavity collapse.

For a drop of diameter D and downward speed U, the simulation uses We = ρU²D/σ and Re = ρUD/μ. It converts the editor’s surface tension and dynamic viscosity to SI units. The response weakens as surface tension or viscosity increases, and as the liquid freezes or its sand fraction grows. The cutoffs and visual scale in [pour.ts](../../packages/waterfall-core/src/sim/pour.ts) are rendering choices. Neither experiment calibrates a low-gravity mercury fountain.

## Keeping a crown visible

At 60 frames per second on the original preset, the first six seconds gave 2,061 pressure inputs and no crowns. The renderer shares eight rings among all contacts. Updating a ring for every bead would erase it before it could rise.

- A cluster within 55 cm and 0.32 simulation seconds shares one fixed origin and birth time. All parcels still use the usual wave solver.
- A new cluster uses a free slot or the oldest eligible wake. A pour retains its slot for at least 0.6 seconds and through its crown’s flight. Taps, skips and object wakes keep priority through their full ripple and crown lifetimes.
- Up to eight smaller drops fly under the usual gravity and drag. They have no nozzle marker, so their own impacts end the sequence. Their spread leaves the nozzle’s random sequence alone.
- The [regression tests](../../tests/pour-impact.test.mjs) cover the four landing sites, the renderer’s draw commands, pool contacts, secondary drops, crowded frames and saved motion.

Files retain the marker on airborne parcels and a bit per ring indicating which wakes can be reused sooner. Older files load with unmarked drops and protected wakes. Short links still omit transient throws. The preset and its address are unchanged.

## Checking the image

The reflective pool covered the rim when the renderer drew it into the refraction image. Above water, the main view now draws the rim over the pool and before the beads. The mirror still draws its own copy. An immersed camera sees the rim through the refracting surface.

The same six-second run now produces 44 crowns, starting at 2.71 seconds. At 2.93 seconds all four landing sites have a live crown. Matched software WebGPU renders at 640 × 360 and 320 × 512 showed the rims disappear when **Splash crown** was set to zero at that instant. The expanding ripples remained visible.

| Original | Splash crown 0 | Splash crown 1 |
| --- | --- | --- |
| ![The jets land without a rim](lunar-dub/before-640.webp) | ![Ripples at the four landings](lunar-dub/crown-off-640.webp) | ![Crowns at the waterline](lunar-dub/after-640.webp) |
| ![Portrait before the fix](lunar-dub/before-320.webp) | ![Portrait with the rim hidden](lunar-dub/crown-off-320.webp) | ![Portrait with a raised rim](lunar-dub/after-320.webp) |

## Other nozzles

To check manual pours in water at normal gravity, open **Palm Spring**. Place the nozzle at X = 0 m and Z = 4 m, set its height to 2.4 m and its exit speed to 3.6 m/s. Try Stream, Fan, Shower, Helix and Fountain. Release Pour after a tenth of a second. The beads already in the air should still make a splash. The automated check uses this setup for all five nozzles.

The comparison below holds Pour open until 0.53 seconds so the stream and the splash are visible together. Set outlet count to 4, swirl speed to 0.25 Hz and jet breakup to 0.03. Use a 3° cone for Stream, Shower and Helix and a 22° cone for Fan.

| Nozzle and radius | Original | With splashes |
| --- | --- | --- |
| Stream, 0.06 m | ![Original Stream](lunar-dub/stream-before.webp) | ![Stream landing](lunar-dub/stream-after.webp) |
| Fan, 0.65 m | ![Original Fan](lunar-dub/fan-before.webp) | ![Fan landing](lunar-dub/fan-after.webp) |
| Shower, 0.52 m | ![Original Shower](lunar-dub/shower-before.webp) | ![Shower landing](lunar-dub/shower-after.webp) |
| Helix, 0.34 m | ![Original Helix](lunar-dub/helix-before.webp) | ![Helix landing](lunar-dub/helix-after.webp) |

The [other camera views and individual frames](lunar-dub/) use the same Lunar Dub settings as the first comparison. The frame numbers count from launch at 60 frames per second. The stills use the startup materials and a cleared GPU wave history so each shot starts from the same state. The pressure counts come from a separate run with the wave upload schedule active.
