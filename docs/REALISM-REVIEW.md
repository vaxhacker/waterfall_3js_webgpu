# Photorealism review · the waterfall and its banks

## Ultra photorealistic water

Choose **Render → Texture mode → Ultra photorealistic** and set quality to **High** or **Ultra**. Start with clean, flowing water. All six scenes below use their own lighting, camera and water settings. The left column shows 1.12.1 and the right shows the revised shaders. Each pair shows the same part of a 1280 × 720 High frame after 60 steps at 30 Hz.

![Matched views of the falling water, spray, wet rock and pool before and after the lighting changes](media/water-light-comparison.webp)

| Scene, top to bottom | Where to look |
| --- | --- |
| Hidden Sanctuary | Follow the dark channels between the bright strands down to the broken foam edge. |
| Skógafoss | Watch the shaded side of the left column as it passes in front of the brighter center. |
| Victoria Falls | Compare the folds against the low sun and the gaps in the mist. |
| Niagara · Horseshoe Falls | Follow the green water over the lip into the white spray. |
| In the White Room | Look for clear water between patches of foam at the front of the raised wave. |
| Bamboo Downpour | Follow the thin streams through the spray against the dark banks. |

**White water** and **Fold shading** control how much neighboring columns screen the sun. The shader samples the thickness of a nearby fold toward the light. This approximates a shadow within the sheet. A separate highlight curve preserves the color of the moving ridges before the camera applies exposure. **Mist puffs** controls how strongly the rising cloud breaks up. **Wetness** controls the dark film and broad reflection on nearby stone.

The extra shading fades as water freezes or mixes with other liquids. Stained water keeps its own material response. Low quality and other texture modes keep their existing shading. The changes use the current frame and existing passes, so they need no extra render targets or frame history.

## Bamboo at the water’s edge

Open **Bamboo Downpour** with **Ultra photorealistic** selected. Move along the right bank and lower **Lens blur** to see individual leaves. The left column shows the earlier grove in 1.15.0. The right shows the revised grove at the same camera positions. Each crop comes from a 1280 × 720 High frame.

![Matched views of the stalk, leaf tips and branches, before on the left and after on the right](media/bamboo-comparison.webp)

Compare the [wide view from the pool](media/bamboo-grove.webp) and the [compact portrait view](media/bamboo-portrait.webp). Both show the earlier grove on the left.

The [Moso close-up from Bambu Parque](https://www.bambuparquenature.com/product-page/phyllostachys-edulis) guided the raised joints, pale wax above the scar and lengthwise fibers. The [wet golden bamboo leaves from Garmundo](https://www.garmundo.de/collections/bambus-phyllostachys-aurea) guided the arch, the narrow tips and the placement of droplets. [Marek Piwnicki’s grove](https://unsplash.com/photos/a-group-of-tall-bamboo-trees-in-a-forest-1ftVbHWmht0) shows how the joints read in shade. The simulator generates the shapes and surfaces without loading any of those photographs.

Watch the grain as the stalk sways. Each leaf joins its twig at a separate point, so the tips can flutter while their bases stay attached. Compact views keep the same roots and use shading for the joints. In close light the rings still look fairly uniform, and the water beads are surface shading. They do not run down the blade.

## Archived 1.3 review

**Keep the revised waterfall and the revised vegetation, including the short grass sheath. Spend the next rendering pass on impact with rock.** In Hidden Sanctuary at low flow, the right jet reaches a ledge about 1.4 m above the pool and seems to end there. The left jet hits a ledge at almost 3 m where a cluster of bright grass appears suspended in water. These two contacts explain more of the illusion breaking than the resolution of the water texture.

This review covers the archived 1.3 water and bank comparisons independently. The implementation priorities below are proposals. Retest the combined scene after changes to either set.

## Reproduce the look with the current controls

1. Start in **Hidden Sanctuary**. Use **Render → Texture mode → Ultra photorealistic**. Choose **Ultra** for live quality separately. Enable shadows, refraction tracing and reflections. Let materials finish loading, hold the camera in Manual and compare at fixed 1080p before trying 4K. Keep the same field of view, light, exposure and simulation time.
2. In **Clear Over the Lip**, judge whether you can see the darker channel behind the first curve. In **In the White Room**, look for separate droplets above an uneven line of foam. In **Bamboo Downpour**, check the shaded side of the nearest stalk. These shots expose three different problems that a wide view can hide.
3. For a still, try **Shift+P → 4K → Ultra → Frozen → 8 samples**. Compare 16 samples at 100% if needles sparkle. Try **1/125 s** for a short moving exposure. Photo retains the live wave grid, so choose the live quality first. See [Photo](GUIDE.md#print-a-frozen-frame).
4. For a quick lighting study, compare **Cloud bank** with the original under [Color → Tone](COLOR.md#keep-texture-in-bright-spray). Watch the slit of sky above the lip and the underside of the right overhang at the same time. Before changing global exposure, try a small reduction in sky brightness or shafts. Preserve the sunlit wet rim at the right pool edge. These suggested settings still need a matched comparison.

## Evidence from matched frames

All coordinates below refer to original PNG pixels from the upper left. The pairs are local review files. Use the names in the adjacent JSON when matching a later catalog.

| Local folder under `.cache/` | Frames and controls |
| --- | --- |
| `cascadesArt13/.cache/review-before/` → `review-final/` | 20 water pairs at 1024 × 576, Ultra quality. See the sibling `report.md` and `capture.mjs`. |
| `foliageArt13/.cache/review-before-full/` → `review-after-full/` | 18 material pairs at 1024 × 576, High quality. The grass sheath was revised after these captures. |
| `foliageArt13/.cache/review-before-feet/` → `review-finish-feet/` | 16 final contact pairs at 832 × 468, High quality. See `review-notes.md` and `summary.json`. |
| `review-opening13/` | High, 704 × 396, useful for scale and composition. Clear Over the Lip, In the White Room and One Step from the Edge are 346, 347 and 390 here. In the water pairs they are 338, 339 and 382. |

**Material loading matters.** The archived water harness uploaded the maps but left the loaded-layer mask clear. [material()](../packages/waterfall-core/src/gpu/common.wgsl) clamps unready layers to mip 3 or coarser. The full-material and foot pairs set the mask on both sides. Use the water set for the moving sheet and the full-material set for close stone and leaves. Confirm final texture quality after [the production loader](../packages/waterfall-core/src/gpu/materials.ts) marks the required layers ready.

| Shot | What improved | What remains visible |
| --- | --- | --- |
| Hidden Sanctuary, `000`, `000-lip`, `000-bank` | Dark water now winds between bright folds. The leftmost parallel strips at the lip are less conspicuous. Small highlights follow the bend. | A hard diagonal shadow cuts across the bright upper right of the sheet. It also appears from the closer `000-plain` camera with mist, spray, bloom and shafts off. |
| Clear Over the Lip, `338`, and One Step from the Edge, `382` | The turn reads as a thicker roll with smaller broken highlights. The right margin lets the cliff show through. | Some long, ruler-straight seams survive near the outer strands. Check from both banks in motion. |
| In the White Room, `339`, and `000-ground` | Fewer identical white pinpoints float against the shaded bank. Descending channels survive closer to impact. | The raised foam still has a continuous lower edge. The first clear pool just below it changes abruptly to teal. |
| Fernwater Falls, `128`, and Niagara, `136` | The narrower fall and wide curtain retain distinct silhouettes. | A row of similar bright teeth sits just downstream of Fernwater's impact. At Niagara, the large right slab and distant angular ridge compete with the crest. |
| Hemp Garden, `028-close`, and Bamboo Downpour, `131-close` | The lower-left leaf has a rib, branching veins and a taper. The near bamboo now has readable joints. | Several leaves repeat the same bright vein spacing. The bamboo joints have much the same highlight all the way around. |
| Under the Overhang, `133-root`, Wind Through Reeds, `027-root`, and River Glass, `050-feet2` | Stone grain continues through moss. The right slab in the reeds has fewer abrupt texture changes. Grass ends cleanly at the sandstone. | Deep crevices still merge into black areas. Broad planar edges remain obvious at grazing angles. |

### What changed in the pixels

For each pair, camera, view direction, time, frame count, quality, size, variant and atlas flag matched. The following use display values `Y′ = 0.2126R + 0.7152G + 0.0722B` on a 0–255 scale. Ranges exclude the upper bound. These numbers describe specific features and cannot score realism.

| Window | Before → candidate | Interpretation |
| --- | --- | --- |
| `000` middle sheet, x 400–560, y 150–330 | Standard deviation 21.4 → 27.5. Mean 190.6 → 192.7. | More separation inside the water at similar brightness. Only 0.01% of the candidate window exceeds 247. |
| `000` sky opening, x 375–575, y 15–75 | 44.95% above 247 in both | The brightest flat patch lies above the water. Check sky and the tone curve independently. |
| `131-close` main culm, x 341–359, y 180–539 | 80.22% → 2.12% below 8 | Much more detail survives in the foreground stalk. The window includes some crossing leaves. |
| `133-root` full frame | 13.63% → 20.04% below 8 | A regression to watch. Check the waterline and undercuts before deepening any occlusion. |

The water-only Film and fully frozen PNGs matched byte for byte. The archived interface test measured a maximum 5.90 cm edge separation before and zero after at sampled vertices with linear filtering. The plant study counted 761 gaps above 1 mm and 219 burials beyond 25 cm in 20,378 full-detail origins before, zero of either after. It included density-hidden plants and excluded upstream strips, vines and live deformation. These checks establish useful geometry constraints. They cannot tell whether an anchored leaf belongs in a channel.

## Ranked implementation plan

### 1. Let the side jets strike rock and drain

**Evidence.** In `000-trickle` set `flow=1.4`, `pulse=0`, `reach=1.1`. A separate Dawn probe evaluated the production [fallsVS](../packages/waterfall-core/src/gpu/falls.wgsl) with the renderer's seed 31, Ultra grid and the first 1/30 s of the opening shot. Intersecting successive vertices down each jet with the prepared bank and transformed stone triangles gave these first hits after flight fraction 0.35. The cutoff excludes the feeder inside the cliff.

| Free outlet | Paths hitting bank triangles | Median hit height | Median pixel | Centre path hit in world metres (x, y, z) |
| --- | --- | --- | --- | --- |
| Left, slot 1 | 153 / 153 | 2.93 m | (333, 245) | (−3.735, 2.906, −1.449) |
| Right, slot 2 | 153 / 153 | 1.40 m | (614, 318) | (1.942, 1.399, −1.409) |

These are sampled mesh paths at one instant, before opacity and visibility tests. The coarser [height raster](../packages/waterfall-core/src/sim/terrain.ts) first detected the corresponding median hits at 2.84 and 1.35 m. Use it to find candidates and refine against nearby triangles. A static projection of grass in the foliage copy found 42 density-eligible groups on 20 anchors crossing x 320–354, y 192–257. The anchors are buried 74 mm as designed. Wind and occlusion were excluded.

**First change.** Reserve the frequently swept part of each ledge during [plant placement](../packages/waterfall-core/src/gpu/planting.ts). Keep grass on the shoulders. Use a deterministic corridor derived from [freeOutlet](../packages/waterfall-core/src/gpu/landing.wgsl) and the two buttresses in [landscape.ts](../packages/waterfall-core/src/gpu/landscape.ts). Changing the flow live should never regenerate the landscape. Check the little grass patch with spray disabled and from above.

**Water pass.** For free outlets, precompute a few paths across each jet and across its supported range of throw. Store first contact, face normal and nearest downhill spill point. Interpolate by the arriving parcel's throw. Taper the intercepted fraction into a dark wet streak, a small fan along the face and a delayed dribble from the lower edge. Carry that fraction into [sidePressure](../packages/waterfall-core/src/gpu/landing.wgsl), [waterSpray](../packages/waterfall-core/src/gpu/falls.wgsl) and [the wave source](../packages/waterfall-core/src/gpu/waves.wgsl) so the original and redirected landings cannot both receive full strength. Check slot 4, the existing lower left outlet, before adding a second stream there.

**Pass when** the trickle visibly hits and exits both shelves, floodwater can clear them, and stopping the feed retires new splashes after travel time. Skip the work for gathered falls, upstream channels, dry or fully frozen scenes and non-water materials. Keep CPU/GPU readback in the diagnostic only.

### 2. Separate the submerged plume, surface foam and airborne mist

The [existing solver](WHITEWATER.md) already transports foam coverage and retained liquid. The [pool shader](../packages/waterfall-core/src/gpu/pool.wgsl) also applies a shallow `deepBubbles` tint. Start by varying this tint along the **refracted path**. Intersect that ray with a bounded, tilted band under the landing, clipped at the bed. Weight the interior by recent impact power and the same [plunge lobes](../packages/waterfall-core/src/gpu/plunge.wgsl) that shape the roller. Allow clear gaps and leave the Fresnel reflection on top. Use the existing foam field for islands that persist after the pulse.

Try a single analytical path length first. On Ultra, test four samples only inside the band. Let entrainment approach zero without removing clear-water ripples. [Encascada](ENCASCADA.md) tells under **Plunge pools** when falling water takes air down and how fast the bubbles rise. [Wretborn, Flynn and Stomakhin](https://alexey.stomakhin.com/research/whitewater.html) distinguish submerged bubbles from wet surface foam. This proposal approximates that separation without adding a three-dimensional fluid solver.

**Pass when** `339` shows depth through gaps in the roller and bright foam drifts into the pool. In `128`, isolate the repeated teeth with separate switches for specular, reflected color, foam and wave displacement. Change the responsible term only after this comparison.

### 3. Make the crest shadow respond to thickness and distance

[shadow()](../packages/waterfall-core/src/gpu/common.wgsl) uses a four-tap tent. [cataract()](../packages/waterfall-core/src/gpu/cataract.wgsl) already models extinction, transmission and entrained air. For the broad diffuse term, estimate the sun visibility through a short distance inside the sheet. Keep the direct glint local. Weight successive samples by remaining transmittance and limit new scattered light to the attenuated share. The [transmittance](https://pbr-book.org/4ed/Volume_Scattering/Transmittance) and [phase function](https://pbr-book.org/4ed/Volume_Scattering/Phase_Functions) treatments in *Physically Based Rendering* explain the two distinct quantities.

On Ultra, compare two extra shadow comparisons along the interior against a small blocker search at the crest. For the latter, use [Fernando's contact-hardening principle](https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf) with the renderer's orthographic sun. Scale the filter radius by blocker separation and light angle, clamp it in texels and retain a narrow filter near the blocker. Skip interior samples on transparent margins, reflection views and when shadows are off.

**Pass when** the top-right shadow in `000-plain` retains its direction but gently softens inside aerated water. The sunlit edge must stay attached to rock in `000-overlook`. Check it again while panning and when the sun grazes the cliff.

### 4. Restore depth to shaded stone and vary leaf transmission

Toggle occlusion on `133-root` before changing pigments. [post.wgsl](../packages/waterfall-core/src/gpu/post.wgsl) currently multiplies the finished color using eight differences in projected depth. First test a view-space radius and a depth discontinuity rejection, preserving the existing foam guard. Keep thin leaves from darkening an entire rock. For a larger change, move static cavity visibility into the diffuse sky contribution of the bank and scanned surfaces. Avoid multiplying direct glints, reflected sky or spray by it. [Jimenez et al., especially figure 6](https://www.activision.com/cdn/research/Practical_Real_Time_Strategies_for_Accurate_Indirect_Occlusion_NEW%20VERSION_COLOR.pdf#page=6), illustrate thin-occluder errors and lost indirect light.

On the large right slab in `000-oblique` and the ridge behind `136`, interrupt the longest straight edges with a few chipped returns in the generated geometry. Carry them into shadow, collision and mirror builds. For plants, feed the existing midrib and vein mask from [bankPigment](../packages/waterfall-core/src/gpu/growth.wgsl) into the two-sided [leaf lighting](../packages/waterfall-core/src/gpu/scene.wgsl). Reduce transmission at the thick rib, vary it gently per blade and retain the filtered average at distance. [Wang et al.](https://www.microsoft.com/en-us/research/publication/real-time-rendering-of-plant-leaves/) describe how spatially varying reflection and transmission contribute separately.

**Pass when** the same crevice is legible at two camera distances, the scanned stone keeps grain under moss, and turning the sun reveals a thinner leaf edge without glowing stalks. Keep the autumn warmth of `027` and the silhouettes in Silver Meadow.

## Cost and verification

- **Protect the fast paths.** Keep Low, thumbnails and inactive effects free of new targets. Prefer a prepared contact table, existing particle budget and shader branches confined to the affected material. Keep photorealistic changes isolated from illustrated modes. Frame `000-film` and the frozen water pair are controls for water changes only.
- **Spend Ultra selectively.** At 3840 × 2160 the [renderer](../packages/waterfall-core/src/gpu/renderer.ts) already draws a full-size mirror on Ultra. Another full-size RGBA16F surface would cost 63.3 MiB before depth or history. A half-width, half-height R16F field would cost 3.96 MiB. Test the analytical plume first. Doubling sheet subdivisions from 152 to 304 quadruples triangles per layer and does nothing for missed ledge contacts.
- **Check time as well as pixels.** Compare identical camera paths after material readiness at High and Ultra, fixed 1080p and 4K. Capture held, panning, trickle, flood and stop sequences. Inspect at least 120 consecutive frames at 30 Hz for jumps in runoff, straight seams, moving foliage halos and repeated flashes at the foam edge. Compare Frozen against short-shutter Photo. Preserve replayability and repeat with mirrors off.
- **Measure on target devices.** Alternate baseline and candidate runs after warm-up on an integrated and a discrete GPU. Report frame-time median and p95, missed frames, peak memory and startup separately. As a proposed first limit, keep each optional change within 5% of baseline p95 and the complete scene within the selected 16.7 or 33.3 ms budget. If already over budget, optimize before enabling the change by default. The [GPU timer excludes shadow and simulation work](PERFORMANCE.md), so include end-to-end frame intervals. Software Dawn results here establish geometry and image behavior only.
- **Run focused checks** with `node --test tests/cataract.test.mjs tests/foam.test.mjs tests/scene-preparation.test.mjs tests/stability.test.mjs tests/photo.test.mjs`. For shader execution use an existing `CASCADE_DAWN` binding. See [paired readback instructions](RENDER-13.md#reproduction) and compare both decks in a transition.

Local diagnostics for this review live in `.cache/realism-panel/`. The relevant outputs are `measure.txt`, `inspect.txt` and `triangles.log`. To repeat the checks with the same archived folders, run `python3 .cache/realism-panel/measure.py` for the PNG windows, `node .cache/realism-panel/inspect.mjs` for static grass and `node .cache/realism-panel/jet-probe.mjs` for the Dawn readback and triangle tests. The probe uses the working tree and an existing `.cache/dawn.node`. A later shader or geometry revision may produce different contacts.
