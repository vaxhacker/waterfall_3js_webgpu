# Plateau and Floodplain

*Proposal for World → Land extensions*

Pull back from a waterfall and follow its river across high ground, over the brink and out through a low valley. **Plateau** extends the land upstream. **Floodplain** continues the lower valley downstream. Toggle each end independently. Start existing scenes with both off. Disabling an end restores its shoreline and keeps the settings for next time.

![Plan and section of the proposed river. The Plateau meets the upstream channel, the drop falls into the pool and the Floodplain begins at the downstream grid edge. Seasonal water reaches a side channel around a dry island.](land-extensions.svg)

*Concept, with heights exaggerated. The dashed white lines mark water joins. The dotted box marks the pool grid. L is the active river length, B the pool span and d the distance upstream from the lip.*

## What a wide camera reveals

At a [camera distance of 37 m](../packages/waterfall-core/src/sim/camera.ts#L185-L247), the four corner rays project well past the pool. These measurements use target (−0.72, 0, −2) m, elevation 88°, azimuth 0°, a centered 16∶9 frame and no lens override.

| Vertical field of view | Horizontal extent | Upstream to downstream |
| --- | --- | --- |
| 48° | −30.4 to +29.0 m | −18.7 to +14.3 m |
| 95° | −75.0 to +73.6 m | −43.8 to +37.1 m |

These bounds assume a flat plane at pool level, before terrain occlusion. The default [33 m pool](../packages/waterfall-core/src/sim/settings.ts) covers [x = ±16.5 m and z = −12 to +21 m](../packages/waterfall-core/src/gpu/frame/environment.ts#L68). The [floor and radial hills](../packages/waterfall-core/src/gpu/landscape.ts#L513) already surround it. The hills use 27 samples along each of 336 spokes at full detail. Three optional [projected mountain ranges](../packages/waterfall-core/src/gpu/scenery.wgsl#L1) supply the skyline.

**Reach** sets the length of the designed valley. Beyond it, continue coarse ground across the corners and side slopes to meet the skyline. Use the combined view of the main and reflected cameras, with extra room for panning. Fade each end into the side hills so the opposite bank stays put when only one end is active.

Use [Headwaters](../renders/Headwaters.webp) and [Downstream](../renders/Downstream.webp) as close-view references. Protect the mossy shoulders, narrow sight line and reflected light as the camera moves out.

## Controls

Show **Enable**, **Water**, **Reach** and an extent preview on each card. Expand it for shape and season controls. Link to [Upstream river, Pool & shoreline and Distant terrain](../packages/waterfall-core/src/ui/scene-folders.ts) for common settings. Ranges below are proposed starting points.

| Group | Editable choices |
| --- | --- |
| Each end | Reach beyond the join 8–56 m, valley width 12–72 m, side slope, left and right ridge heights 0–12 m, erosion, plant cover and an offset from Terrain seed |
| Plateau | Rolling, terraced or sheer shoulders, 1–6 ledges, bench width 1–8 m, outer grade 0–10%, bend amplitude 0–6 m, bend spacing 8–40 m, channel width 0.5–2× at the far end |
| Floodplain | Meadow, gravel bars or braided channels, mouth offset ±3 m, mouth width 1–8 m, grade 0.5–4%, 1–3 branches, split ratio, island length, bank height above low water 0.05–1 m |
| Shore on each end | Shelf width 0.2–5 m, bank softness, exposed gravel, wet fringe 0–1 m, foam retention, reed or rock density |
| Floodplain season | Off, manual or cycle, peak rise 0–1.2 m, period 30–900 s, phase, rise and retreat times, rain response, runoff delay and drying time |

Fit bends and splits between the banks. Preview structural edits while dragging. Rebuild on release and keep these edits discrete for undo and A/B. Expose continuous water, wetness and season controls to macros and modulation. Store each end independently in scenes and links.

## Where the joins belong

### Plateau

The [active river](../packages/waterfall-core/src/sim/settings.ts) runs 4–20 m. Its [support strip](../packages/waterfall-core/src/gpu/landscape.ts#L783) reaches 26 m, but the [center drops away](../packages/waterfall-core/src/sim/river-line.ts#L95) after 22 m and the [source mound](../packages/waterfall-core/src/gpu/channel.wgsl#L103) closes the stream near its head. Carry the high ground across that drop and stitch any longer reach to the strip’s last row.

With Plateau water enabled, open the mound and join the water at d = L. Reuse the [terminal surface](../packages/waterfall-core/src/gpu/falls.wgsl#L140), width, tangent and wave phase before bending outward. Match the [CPU river profile](../packages/waterfall-core/src/sim/channel.ts#L117-L161) to that join. Keep the lip’s 10 cm draft, shaped crest and [linked or independent flow](../packages/waterfall-core/src/sim/environment.ts#L51-L61). With the river off, build dry ground behind the short feeder and link to [Upstream river](../packages/waterfall-core/src/ui/river.ts#L20-L28).

### Floodplain

Eleven [closing rocks](../packages/waterfall-core/src/gpu/landscape.ts#L720) span the outlet. In **Before the Plunge** at seed 331, all 47 samples within 3 m of center on the last row of the full [prepared terrain](../packages/waterfall-core/src/gpu/preparation.ts#L28) sit 1.14–1.65 m above mean water. Changing only the pool span to 24 or 60 m still leaves every sampled point dry. Attaching a stream beyond them would leave a dam.

For a wet exit, carve through the widened banks, rocks, scanned instances and every crossed ridge before rasterizing collision heights. Match the first outer water row to [the pool’s final rendered vertices](../packages/waterfall-core/src/gpu/pool.wgsl#L302) at z = B − 12 m, including displacement, normals and foam. Blend toward the downstream current over the next few metres, dividing flow between branches. Keep the natural cap for a dry meadow.

### Shoreline and interaction

Stitch ground edges without overlapping faces. Hide distant water ends behind bends. The bed raster stops at row 255, one cell short of the rendered pool edge. At that edge [Terrain.at](../packages/waterfall-core/src/sim/terrain.ts#L107-L111) returns its −2.4 m fallback. Continue the last valid bank profile into a separate outer height sampler. Anchor roots to that ground. Use local water depth for shallow color, wet soil, foam and submerged foliage.

Keep the [wave solver](../packages/waterfall-core/src/gpu/waves.wgsl#L134) and [picking limits](../packages/waterfall-core/src/sim/dynamics.ts#L468-L508) local. Outer water would initially be visual. Let Probe identify it and explain where Drop works. Carry exiting floats around a bend and [retire them](../packages/waterfall-core/src/sim/dynamics.ts#L1094-L1107) only once hidden. Defer distant collisions and wakes.

## Seasonal water

Start with flooding off. Enable it only on a wet Floodplain and keep the mouth at mean pool level. At distance s downstream, grade g and requested rise F, use a mean height of `−max(0, g × s − F)` metres. This flattens the upper reach as the flood rises. At 25 m on a 1.2% grade, a 20 cm rise moves water from −30 to −10 cm. A connected bench at −15 cm gains 5 cm of water.

For each cell, precompute the smallest rise that connects it to the channel. Compare possible paths by the highest barrier on each. This keeps isolated hollows dry until a bank overtops, following the connectivity check in the [USGS Saint Paul inundation study](https://pubs.usgs.gov/sir/2014/5079/pdf/sir2014-5079.pdf). Show the actual rise and flooded area while scrubbing. No rise can exceed the local drop below the pool.

Run the cycle on simulation time. Add a delayed pulse from active rain, drain under clear skies and hold snow until thaw. Respect [ice growth](../packages/waterfall-core/src/sim/environment.ts#L64-L87). Leave dark gravel and damp moss as water retreats. Reserve changes to mean pool level for [Flood Memory](release/ROADMAP.md#14--studio-and-living-environments), which also needs new collision and shoreline rules.

## Landscape and zone behavior

- In Cedar ravine, bend through shaded ferns toward one gravel bar. In Redwall canyon, follow the rock strata past dry benches. In Cavern, lead the water through a low tunnel. On Frozen moon, split the ice around bare ridges.
- Preserve excavated rooms, power works and suspended hulls with [foundation exclusions](../packages/waterfall-core/src/gpu/landscape.ts#L783). Explain unavailable controls and retain their values. Keep a closed outlet for wrapped Klein and Möbius surfaces. Follow the chosen liquid and reserve seasonal runoff for water.
- Let [planned zones](release/ROADMAP.md#13--zoned-images-live-music-and-tours) combine location with surface type. A user could warm only Floodplain stone or darken wet Plateau plants. Feather across joins and omit speed where no velocity exists.

## Engineering choices and release order

**Use stitched terrain patches with lightweight outer water.** Enlarging the pool would spread the [fixed wave grid](../packages/waterfall-core/src/gpu/renderer.ts#L974) over more land. The skyline supplies no ground for shadows or roots. Consider separate simulation tiles later if distant interaction warrants their cost.

1. **Build dry land first.** Keep join rows fixed, stitch progressively coarser rows at 2∶1 spacing and blend toward the horizon before the 160 m far plane. Borrow the transition principle from [geometry clipmaps](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry). Freeze detail across Photo samples. Start with a combined target of 40,000 extra triangles on High and 12,000 on Low.
2. **Connect the river and outlet.** Keep structural inputs in [geometry keys](../packages/waterfall-core/src/gpu/field.ts#L33), account for worker buffers in the [160 MiB cache](../packages/waterfall-core/src/gpu/cache.ts#L36) and leave animation out of rebuilds. Measure frame time, memory and draw counts for preview, reflection, shadows and two worlds.
3. **Add seasonal flooding.** Test dry barriers, rising and falling stages, pause, rewind, freeze and repeatable weather. Add damp history alongside Flood Memory.

### Acceptance checks

- Compare all four switch combinations. Require unchanged legacy shots and zero extra draws with both off. Check undo, links, A/B reversal and scene reload.
- Extend the [river](../tests/river.test.mjs), [basin](../tests/basin.test.mjs) and [seed](../tests/places.test.mjs) tests across 24, 33 and 60 m pools, shortest and longest rivers and reversed flow. Require matching join vertices within 1 mm and no geometry rebuild when river width, length or bend changes.
- Orbit fully at maximum zoom-out and pan into every corner in portrait and ultrawide frames. Check for daylight through seams, exposed ends, floating roots, disappearing props and mismatched reflections.
