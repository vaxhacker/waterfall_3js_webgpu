# Reading the plunge pool

[Open Hidden Sanctuary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43). Aim just below the foot of the fall and zoom in. In **Fluid → Whitewater**, choose **Sea glass**. Watch a patch travel past a stone. Fresh bubbles catch narrow highlights in the sun. Farther downstream the spaces between them widen as the film drains.

![Water striking the pool in Hidden Sanctuary](media/whitewater.webp)

## Three ways to change the surface

| Try | Look for | Follow up |
| --- | --- | --- |
| **Spindrift** | Long strips of lace stretching across the current | Increase **Foam eddies**, then turn up **Raft shear** to tear the strips apart |
| **Sea glass** | Uneven cells with smaller bubbles between the rims | Increase **Size sorting** and **Microbubbles**. Thin the walls with **Film thickness** |
| **Fresh snow** | A closely packed blanket of small cells over a newly broken wave | Lengthen **Foam lifetime** and shorten **Drain time** to see holes in an older raft |

![Wide cells and a fine foam blanket seen from the same camera](media/film.webp)

**Air entrainment** controls new bubbles. Set it to zero and follow the old foam as it drifts away. **Impact ripples** still wrinkle clear water. **Surface foam** blends between the simpler shading and the wet film. **Splash entrainment** applies specifically to impacts. Try pouring water, then skipping a flat stone beside it.

Open **Live equations → Waves** and change **Bubble diameter**. In close views you can compare the wall width and microbubble spacing with the projected footprint of a pixel. At a distance, the fine rings disappear and the broad light and shade of the raft remain. Pause and orbit for a closer look.

## What moves with the water

The [wave solver](../src/gpu/waves.wgsl) carries two quantities along the same current, the covered fraction *C* and the liquid it contains *C·L*. Moving the product keeps a tiny wet patch from rehydrating an entire cell. Solid neighbours reflect the sample and keep foam on the water side of the bank. The [contact field](../src/gpu/foam-state.wgsl) combines impact, current, eddies and vortex flow. Rock wetness and liquid fraction share the last word of a four-word cell.

For a timestep *h*, old coverage decays by *exp(−h/τᶠ)*. Its liquid fraction decays by *exp(−h/τᵈ)*. A source *S* from falling water or a breaking wave turns over a fraction *1 − exp(−hSk)* of the remaining dry material. New splashes arrive wet. The separate clocks let a raft live longer than the liquid in its walls.

The [film shader](../src/gpu/foam-detail.wgsl) starts with rounded pockets of different sizes. As they drain, nearby pockets cut off each other's expansion. The nearest two weighted distances describe the wall. Two overlapping samples follow the flow and take turns resetting while invisible. A smaller field fills gaps. Both layers account for motion and pixel size before drawing individual rims.

A submerged stream can transmit light well beyond the visible end of its air boundary. The [pool shader](../src/gpu/pool.wgsl) fades from the visible jet to an estimated path through the basin. It reserves capillary rims for solid objects. The depth estimate uses a plane at the selected basin depth where the opaque buffer cannot see the floor.

## Bounds and tests

This is a height-field model with two transported quantities and procedural films. It cannot track every three-dimensional bubble, simulate gas compression or conserve the volume of an overturning wave. [Cummings and Chanson’s planar jet study](https://staff.civil.uq.edu.au/h.chanson/reprints/ichem99.pdf) informed the separation of entry and bubble formation. [Guided Bubbles and Wet Foam](https://alexey.stomakhin.com/research/siggraph2022_whitewater.pdf) informed the visual distinction between wet pockets and draining films.

[GPU tests](../tests/foam.test.mjs) check both clocks, inlet cutoff, solid cells and the simulated light path. A 128 × 128 sampling grid compares resolved cells and distant rafts, including frames just before and after each animation reset. Set `CASCADE_DAWN` to an existing Dawn Node module for the optional shader tests. The ordinary suite checks control mapping, save and restore and both camera passes without requiring a GPU.
