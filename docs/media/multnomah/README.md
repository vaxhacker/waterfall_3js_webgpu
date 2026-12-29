# Multnomah Falls in WaterfallSim

**Bridge inspection** · *The chief engineer left a note under the arch. We have narrowed the search to two very wet places.*

[![Benson Bridge over the lower fall in the autumn gorge at Multnomah](../../postcards/bridge.webp)](https://thewaterfall.co/#p=1qbu8ls)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) · [Full size](../../postcards/bridge.webp)

Follow the deck to the arch, then step back to the whole gorge. The comparison photographs have separate credits below.

[deck.webp](deck.webp) · [arch.webp](arch.webp) · [scene.webp](scene.webp)

[Open the three scenes and three tours](../../MULTNOMAH.md#scenes-to-import) • [Photo credits](../../MULTNOMAH-MATERIALS.md#comparison-photographs) • [Integration checks](../../MULTNOMAH-INTEGRATION.md)

## Between the falls

Open [the Apps walkthrough](../../MULTNOMAH.md#make-a-two-tier-shot-with-apps) or download [the eight-shot tour](../../examples/multnomah/between-the-falls.json). The new cameras appear in LENS when the region is **Basalt gorge**.

Each row uses the same camera, time and settings on both builds. WaterfallSim rendered these 960 × 540 frames at High quality with software WebGPU. The original renderer uses the new camera coordinates for comparison.

| Original · 31fa781fb | Updated · 0138debba |
| --- | --- |
| **Both tiers** ![The upper and lower falls with a dark channel between them](tiers/whole-before.webp) | **Both tiers** ![The blue-green pool sits behind the crossing between the two drops](tiers/whole-after.webp) |
| **Upper pool** ![A narrow basin with a pale patch under the upper fall](tiers/bowlcam-before.webp) | **Upper pool** ![Foam spreads across the wider bowl and past the two shelves](tiers/bowlcam-after.webp) |
| **Above the bridge** ![The original approach to the arch from above](tiers/top-before.webp) | **Above the bridge** ![The current narrows between the banks as it reaches the arch](tiers/top-after.webp) |
| **Spillway** ![Looking toward the brink from the original pool](tiers/spillcam-before.webp) | **Spillway** ![Streaks converge at the lip under the arch](tiers/spillcam-after.webp) |
| **Lower landing** ![A small white patch at the lower impact](tiers/foot-before.webp) | **Lower landing** ![A broken fan of foam extends into the lower pool](tiers/foot-after.webp) |
| **Tap off** ![Exposed bed after the tap shuts](tiers/dry-before.webp) | **Tap off** ![Water rests below the rock sill](tiers/dry-after.webp) |
| **Ice** ![The original upper pool at 89 percent freeze](tiers/frozen-before.webp) | **Ice** ![A dark central channel through fixed plates of ice](tiers/frozen-after.webp) |
| **Overlook** ![Opening camera across the lower pool](tiers/base-before.webp) | **Overlook** ![Same opening composition with the new lower impact](tiers/base-after.webp) |

The same three LENS views at 384 × 832 show the framing on a tall screen.

| Both tiers | Upper pool | Spillway |
| --- | --- | --- |
| ![The full course in portrait](tiers/whole-portrait.webp) | ![The upper impact in portrait](tiers/bowlcam-portrait.webp) | ![The narrow outlet in portrait](tiers/spillcam-portrait.webp) |

## From the lower pool

| 1.18 | Rebuilt scene |
| --- | --- |
| ![Original single drop beyond a flat crossing](before.webp) | ![Two drops entering separate pools](after.webp) |

[Open the autumn view at 2560 × 1440](scene-large.webp) or [inspect the arch at the same resolution](arch.webp).

The rebuilt view pulls back to include the upper lip and the lower pool. Look through the arch for the spray from the upper impact. These two frames use the same output size and each version's own starting camera.

| Earlier color settings | Current settings, same camera |
| --- | --- |
| ![Muted trees around the crossing](muted-scene.webp) | ![Maple crowns in autumn and deep green firs](scene.webp) |

| Spring variation | Closed Until the Thaw |
| --- | --- |
| ![Spring canopy](spring.webp) | ![Winter gorge](winter.webp) |

## Match the crossing to the photographs

Compare the small openings above the curve, the cap on the railing and the turn into the trail. The deck is 7 feet wide on the local scale. The gorge is compressed. The placement of individual plants and the depth of each footing are estimates.

| Public-domain reference | WebGPU render |
| --- | --- |
| ![Frontal view by the Forest Service](ref-span.webp) | ![Arch and side openings](arch.webp) |
| ![Tom Iraci's view from the trail](ref-path.webp) | ![Oblique view across the deck](aerial.webp) |
| ![Brian Grogan's engineering survey photograph](ref-deck.webp) | ![Looking along the walkway](deck.webp) |
| ![Ice behind Benson Bridge photographed by Bart Kicklighter](ref-ice.webp) | ![Winter viewed from the lower pool](vertical-ice.webp) |

## Where the bridge meets the rock

| Left support | Right support |
| --- | --- |
| ![The arch rests beneath the left end pier](left.webp) | ![The right end pier and stone return](right.webp) |

| Previous build | Revised approach from the same camera |
| --- | --- |
| ![Rock crosses the walking surface](prior-end.webp) | ![Clear trail beyond both end posts](end.webp) |

## A closer look at the textures

WaterfallSim rendered each pair on the same RTX 4090 at Ultra, 1280 × 720. The camera, light, color settings and four source tiles match. Open the images at full size to compare.

| Earlier rendering | Current rendering |
| --- | --- |
| ![Soft rock edges beside the upper fall](texture-before-moss.webp) | ![Fractures and fine moss along the wet ledges](moss.webp) |
| ![Earlier concrete grain on the balusters](texture-before-rail.webp) | ![Grain following each round shaft and its square foot](rail.webp) |
| ![Earlier stone above the left footing](texture-before-left.webp) | ![Damp stone courses, concrete and moss at the same support](left.webp) |

In **Apps → Video → LENS**, select **Wet stone** or **Railing**. Search for **Fine detail** and move it down to zero, then up to 1×. Watch the rock between the plants and the shallow pits in the rail. **Texture scale** changes the grain size.

## Switching off the bridge

**Explorer → World → Basalt gorge → Footbridge** changes the crossing. The same LENS camera looks up the channel in these Chrome WebGPU captures.

| Concrete arch | None |
| --- | --- |
| ![Bridge on](studio-canvas.webp) | ![Empty channel](removed-canvas.webp) |

| Explorer controls | LENS camera choices |
| --- | --- |
| ![Open arch with six editable sliders](gorge-390.webp) | ![Ten views in the camera strip](lens-390.webp) |

The two narrow screenshots show the individual WaterfallSim controls rendered in isolation at a 390 px browser width. Open **Apps → Video → LENS** in the simulator to move between cameras. Switch off the bridge and seven landscape views remain.

## Following the water

| Both drops | From below the deck |
| --- | --- |
| ![Full height in portrait](vertical.webp) | ![Arch in portrait](vertical-arch.webp) |

![Lower fall passing the wet ledges into the pool](pool.webp)

## Encascada

Search for **Benson Bridge** to find the article, timeline and source records.

![Multnomah Falls in Encascada](encascada.webp)

---

[↑ media](../README.md) · [Postcards](../../postcards/README.md) · [WaterfallSim](../../../README.md)
