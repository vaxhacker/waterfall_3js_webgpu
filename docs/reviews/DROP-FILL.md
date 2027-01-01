# A door, a steel ball and a rising pool

**Design study · [Pick ideas by ID](../IDEAS.md)** · [Hard floor](../HARD-FLOOR.md) · [Plateau and Floodplain](../LAND-EXTENSIONS.md)

**Judge the upgrade in one shot.** Drop a door on one corner. A fan of water flies up. The other end slaps down a moment later and the door rocks to rest with a wet edge. Sink a steel ball beside it and watch the door rise with the water.

## Ten picks in priority order

| ID | Proposed change | Effort | What to look for |
| --- | --- | --- | --- |
| F01 | Route water that hits rock to an open channel. | Medium | Every litre reaches storage, overflow or a drain. |
| F02 | Float every shape at the right depth. | Medium | Cork rides higher than rubber in both pools. |
| F03 | Let doors, crates and drums tumble and settle. | Large | A falling corner can turn the whole object. |
| F04 | Give close objects bevels, contact shadows and wet edges. | Medium | A turning crate catches light along its braces. |
| F05 | Shape splashes and trailing wakes around the actual hit. | Large | A flat slap and a glancing strike leave different tracks. |
| F06 | Make submerged objects raise the waterline. | Large | Lift the ball out and the level returns. |
| F07 | Join the pour into a stream with a measured flow. | Medium | It narrows, breaks into drops and delivers the same litres at every quality. |
| F08 | Let the basin fill, overflow and drain. | Large | Rising water reaches each connected shelf in order. |
| F09 | Catch a pour in an open pail and tip it out. | Large | The pail gets heavier and spills over its low rim. |
| F10 | Send overflow down a floodplain. | Large | A side channel opens, retreats and leaves a wet bank. |

## What happens today

The [ordinary pool](../../packages/waterfall-core/src/sim/ripples.ts) has a fixed mean level. The CPU samples swell, rings and the vortex. Fine waves stay on the GPU. [Hard floor](../../packages/waterfall-core/src/sim/hard-floor.ts) starts dry and moves water and horizontal momentum across 80 × 80 cells at 60 Hz. It already supports hollows, drains, floating bodies and wet saves. Its walls follow the original shoreline. An impact pushes water sideways but reserves no space for a solid.

These checks used the working simulation at 120 Hz, still water at 997 kg/m³, gravity 9.81 m/s² and buoyancy 1. Flow, pulse, wind, current, ripple, spray, floor relief, travel delay and drains were zero unless specified.

| Isolated test | Measured result |
| --- | --- |
| Drop from 1.6 m, radius 21 cm. Measure submerged sphere volume after 24 s in the pool and on a floor under 1.1 m of water. | **Pool / floor** was 36.8% / 41.1% for Cork, 84.6% / 75.2% for Ball and 99.1% / 94.3% for Rubber. The floor matched the density ratio in all three. Rubber sat 3.7 cm too low in the pool. |
| Same release, first contact | Cork and Steel both entered at 5.232 m/s and wrote exactly the same ring (0.604) and wave strength (1.538). Steel passed through the nominal 2.9 m bed and retired at 1.725 s. On the floor it settled. |
| Two aligned solids of radius 50 cm, at rest, one [pair solve](../../packages/waterfall-core/src/sim/dynamics.ts#L143-L211) | Doors 1.10 m apart along their length still overlapped by **58 cm**. Crates starting 95 cm apart moved to a **20 cm air gap**. |
| Closed 3 × 3 m flat tank, initial depth 1.05 m. Sink a steel sphere of radius 50 cm with Wake strength zero. | Water stayed at 9.45 m³. The surface rose **0 cm**. The excluded 524 L should raise it **5.82 cm**. |
| Three seconds of waterfall at 10.5 m³/s | The flat floor retained 31.500 m³. On [Hidden Sanctuary terrain](../../packages/waterfall-core/src/gpu/preparation.ts), 26.282 m³ arrived and 5.218 m³ landed on blocked cells. No depth cap was reached. |
| Three seconds of Continuous pour, then let the last drops land | Drop scale 0.5×, 1× and 2× delivered **147, 1,147 and 9,128 L** respectively. A separate 113 mL drop through the center of a cold throwable Oil drum reached the floor. |

**Two local fixes to keep.** Before the [withdrawal fix](../../tests/hard-floor.test.mjs#L48-L76), reversing 10.5 m³/s on a dry flat floor for one tick gave 54 negative depths totaling −87.5 L. The scene failed to reopen. Withdrawals now stop at dry and remove momentum proportionally. In the existing *Nothing but Rings* comparison at 34.6 s, [balanced impacts](../../packages/waterfall-core/src/gpu/waves.wgsl) brought mean raw grid height over 12,371 wet cells from −0.317 to within 0.000001 of zero.

## How to make the change visible

**F01 · Follow the missing water.** Carry intercepted flow along a connected downslope path with a travel delay. Record unreachable water, drains, overflow above the 1.5 m cell cap, terrain edits and airborne drops separately. Keep the existing [hydrostatic reconstruction](https://www.math.ntnu.no/conservation/2003/044.html) and its quiet-pond test.

**F02–F03 · Share the shape.** The [body solver](../../packages/waterfall-core/src/sim/dynamics.ts#L791-L822) uses linear immersion in the pool and river. Reuse the floor’s spherical cap fraction `u²(3 − 2u)` there, with `u` the submerged fraction of diameter. For boxes and drums, clip a simple convex hull against the local water plane and apply lift at the submerged centroid. [Jolt’s volume calculation](https://jrouwe.github.io/JoltPhysicsDocs/5.7.0/_polyhedron_submerged_volume_calculator_8h_source.html) shows how to integrate clipped tetrahedra. Sample several patches under long doors to follow a crest.

Replace constant 0.6 rad/s yaw with orientation, angular velocity, inertia and drag relative to the current. Keep swept spheres for balls. Expand the broad phase to include corners, use oriented boxes and a cylindrical drum hull, and test several supports against the submerged terrain. Let friction bring a resting crate to sleep. Use the same dimensions for the mesh, Probe, flame position and [mass readout](../../packages/waterfall-core/src/sim/equations.ts#L378-L390).

**F04–F05 · Make contact legible.** I compared nine Low frames at 512 × 288 and six High frames at 704 × 396 in *Nothing but Rings* with automatic throws and weather off (Dawn Vulkan, llvmpipe). At both settings the handle read as a flat oval and steel reflected turquoise underneath even on dry rock. The [shader](../../packages/waterfall-core/src/gpu/falls.wgsl#L3687) paints braces and brass onto flat faces and tints downward reflections with the liquid. Recess the panels, bevel the braces and reflect the actual bed. Follow the local waterline even on the drum. Leave a drying band that rotates with the object.

Sweep the contacting footprint through the surface. Use normal speed and displaced volume per tick for the crown, tangential speed for its lean and the trailing wake. Tune cavity and bubble release by finish. [Duez and colleagues](https://arxiv.org/abs/cond-mat/0701093) found that wettability influences air entrainment. Drive the existing sound pickup from that same timed event.

**F06–F08 · Separate water from occupied space.** For connected basin cells solve `water volume = Σ(area × max(level − bed, 0)) − immersed solid volume`. Cache the terrain’s height–volume curve. Add measured inflow, subtract drainage and spill over the lowest outlet. Iterate lift and level together. On the shallow floor subtract occupied space from cell capacity and route excess through open faces. Draw water back on exit. Keep waves centered around that level. Update picking, banks, reflections, wetness, foam and bed contacts together. Preserve the fixed-level default for existing scenes.

In the drum close-up, [Pour](../../packages/waterfall-core/src/sim/pour.ts) looked like stacked glass beads right down to the rim. The rate sets a particle count. For measured pours carry litres per tick independently of bead size. Draw the intact jet from recent nozzle poses, using cross-section `Q / speed`, then hand its volume and momentum to droplets at breakup. [Chentanez and Müller](https://matthias-research.github.io/pages/publications/hfFluid.pdf) describe this transfer between water surfaces and particles. Preserve existing nozzle recipes and amounts.

**F09–F10 · Start small.** Give one pail its own clipped liquid plane, capacity curve and moving center of mass. Test a swept stream against its opening and walls. Transfer liquid exactly once, including water crossing a submerged rim. Start with a 10 L pail under 5 L/s for three seconds. Expect 10 L inside and 5 L outside after landing. Add damped slosh later. The existing oil drum has a fuel surface and a quench behavior. Keep those intact.

At Hidden Sanctuary’s last valid terrain row, all 47 samples within 3 m of center stood 0.83–1.45 m above the pool. Carve the outlet first. Feed the proposed [downstream reach](../LAND-EXTENSIONS.md#floodplain) only what crosses its sill. Use a coarse channel and connected storage for side pools. A low hollow behind a higher bank stays dry until overtopped.

## Interaction and cost

Keep [Drop and Pour](../../packages/waterfall-core/src/lab.ts#L960-L1054) on the canvas. Show the projected first hit while aiming. The current flick normalizes the drag and launches at 55% of Throw speed. Label the actual speed. Show litres per second beside Pour and depth, stored volume and spill rate in Probe. Let a direct grab lift or tip the pail, with keyboard equivalents. Preserve pinch and cancel. Save pose, contents and emission phase in JSON and photo forks. Keep the current short-link exclusions explicit. Ordinary throws expire after 30 s, so a filled pail needs a persistent slot.

- **Protect the gesture.** At 3× Continuous pour for four seconds the CPU registered 5,698 contacts. The [32-hit queue](../../packages/waterfall-core/src/gpu/impact-schedule.ts#L9) admitted 3,264 at 30 fps and all at 60 fps. Bin by tick and location before upload, retaining the strongest individual impacts. Reserve solid capacity. A slow, high pour filled all 4,096 slots and the next Drop was ignored.
- **Measure separately.** Two CPU ticks with 64 cork balls took a median 0.049 ms in the pool, 0.330 ms on a fully wet floor and 0.665 ms with floor plus 3× Pour (Node 20, 180 warmups, 240 samples, no terrain or drawing). The [renderer](../../packages/waterfall-core/src/gpu/solid-instances.ts#L87) submits 3,456 vertices per solid per view. Batch indexed near and far meshes by projected size. Keep the 100 KiB floor upload and CPU contacts independent of GPU readback. Compare Low and High, mirror on and off, at fixed camera paths before raising budgets. Hardware frame rates remain unmeasured.
