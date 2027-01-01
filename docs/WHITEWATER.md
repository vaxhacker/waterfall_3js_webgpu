# Reading the plunge pool

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43). Aim just below the foot of the fall and zoom in. In **Fluid → Whitewater**, choose **Sea glass**. Watch a patch travel past a stone. Fresh bubbles catch narrow highlights in the sun. Farther downstream the spaces between them widen as the film drains.

![Water striking the pool in Hidden Sanctuary](media/whitewater.webp)

## Three ways to change the surface

| Try | Look for | Follow up |
| --- | --- | --- |
| **Spindrift** | Long strips of lace stretching across the current | Increase **Foam eddies**, then turn up **Raft shear** to tear the strips apart |
| **Sea glass** | Uneven cells with smaller bubbles between the rims | Increase **Size sorting** and **Microbubbles**. Thin the walls with **Film thickness** |
| **Fresh snow** | A closely packed blanket of small cells over a newly broken wave | Lengthen **Foam lifetime** and shorten **Drain time** to see holes in an older raft |

A recipe says how water breaks up. The **Water color** of a scene belongs to its river, so every recipe leaves it as it is.

![Wide cells and a fine foam blanket seen from the same camera](media/film.webp)

**Air entrainment** controls new bubbles. Set it to zero and follow the old foam as it drifts away. **Impact ripples** still wrinkle clear water. **Surface foam** blends between the simpler shading and the wet film. **Splash entrainment** applies specifically to impacts. Try pouring water, then skipping a flat stone beside it.

Open **Live equations → Waves** and change **Bubble diameter**. In close views you can compare the wall width and microbubble spacing with the projected footprint of a pixel. At a distance, the fine rings disappear and the broad light and shade of the raft remain. Pause and orbit for a closer look.

## What moves with the water

The [wave solver](../packages/waterfall-core/src/gpu/waves.wgsl) carries two quantities along the same current, the covered fraction *C* and the liquid it contains *C·L*. Moving the product keeps a tiny wet patch from rehydrating an entire cell. Solid neighbours reflect the sample and keep foam on the water side of the bank. The [contact field](../packages/waterfall-core/src/gpu/foam-state.wgsl) combines impact, current, eddies and vortex flow. Rock wetness and liquid fraction share the last word of a four-word cell.

For a timestep *h*, old coverage decays by *exp(−h/τᶠ)*. Its liquid fraction decays by *exp(−h/τᵈ)*. A source *S* from falling water or a breaking wave turns over a fraction *1 − exp(−hSk)* of the remaining dry material. New splashes arrive wet. The separate clocks let a raft live longer than the liquid in its walls.

The [film shader](../packages/waterfall-core/src/gpu/foam-detail.wgsl) starts with rounded pockets of different sizes. As they drain, nearby pockets cut off each other's expansion. The nearest two weighted distances describe the wall. Two overlapping samples follow the flow and take turns resetting while invisible. A smaller field fills gaps. Both layers account for motion and pixel size before drawing individual rims.

The [lace shader](../packages/waterfall-core/src/gpu/foam-lace.wgsl) decides where foam covers the pool. It builds one height from holes of three sizes, bent by noise and drawn out along the current. The logarithm of the carried coverage gives the age of a raft. An older raft has a higher waterline on that height, so its holes widen until threads and flecks are left. Foam thus keeps a sharp edge as it ages, and thins only a little. Stained water keeps its own rafts, and the lace fades out as the stain comes in. Two copies ride the current and take turns, at a different moment in each place. Their heights are mixed before the edge is cut, so no edge appears twice. Below fresh foam, fine bubbles turn the water pale.

A submerged stream can transmit light well beyond the visible end of its air boundary. The [pool shader](../packages/waterfall-core/src/gpu/pool.wgsl) fades from the visible jet to an estimated path through the basin. It reserves capillary rims for solid objects. The depth estimate uses a plane at the selected basin depth where the opaque buffer cannot see the floor.

## Water on rock

Open **Jog Falls** and set **Fluid → Whitewater → Rebound spray → Rock spray** to zero. The water still lands on the rock of the banks and runs down over it, with a little spray. Turn it back up and the hit throws drops and mist. Boulders placed by hand only break the water when it is above zero.

[The search](../packages/waterfall-core/src/sim/rock-contact.ts) follows 33 paths down the main curtain until each meets the rock. Stone that stands more than half a meter above the hit is a wall beside the water, so nothing lands on it. Water that has come down into a dip ends there and does not climb the next rock. Without Rock spray, whatever lands lower than half a meter stays hidden in the foam. [The shader](../packages/waterfall-core/src/gpu/rock-spray.wgsl) lays the sheet over a slightly rounded copy of the rock and moves some of the pool's droplets up to the hit. The number of droplets stays the same.

Scenes with a hard floor or the shapes of Niagara, Victoria, Multnomah and Latourell don't use it.

## Bounds and tests

This is a height-field model with two transported quantities and procedural films. It cannot track every three-dimensional bubble, simulate gas compression or conserve the volume of an overturning wave. [Cummings and Chanson’s planar jet study](https://staff.civil.uq.edu.au/h.chanson/reprints/ichem99.pdf) informed the separation of entry and bubble formation. [Guided Bubbles and Wet Foam](https://alexey.stomakhin.com/research/siggraph2022_whitewater.pdf) informed the visual distinction between wet pockets and draining films.

[GPU tests](../tests/foam.test.mjs) check both clocks, inlet cutoff, solid cells and the simulated light path. A 128 × 128 sampling grid compares resolved cells and distant rafts, including frames just before and after each animation reset. Set `CASCADE_DAWN` to an existing Dawn Node module for the optional shader tests. The ordinary suite checks control mapping, save and restore and both camera passes without requiring a GPU.
