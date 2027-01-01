# Cliff studies

## From the first ledge to the foot of the wall

In 1.25.0, solid rock hid the first drop at Upper Whitewater. Once the water was visible, a second problem stood out. Shelves wrapped around the cove in continuous black stripes, and the bed beside the falls looked polished. The first comparison shows both repairs.

![The original opening and the new wall, with a close look at the upper lip](00.webp)

To try the new controls, open **World → Lake cliff** and choose a preset. On a phone, expand **All controls together**. Look along a sunlit edge as you raise **Cliff fractures**, then zoom in and change **Rock grain** and **Cliff lichen**. Only the first dial rebuilds the land.

## Three different shores

All three pictures start from Miners Falls. Only the Lake cliff preset changes. Follow the left edge of the water and the sky above it.

| Split headland | Lichen cove | Mineral ribbons |
| --- | --- | --- |
| ![A projecting cliff leaves the horizon open at left](split.webp) | ![A wooded bowl with pale patches above the splash](lichen.webp) | ![Mineral streaks running down a dark overhang](mineral.webp) |
| Deep joints and an exposed point. The left wall falls away. | The trees close in and patches of lichen collect along shelves. | The wall hangs over the pool and dark seep lines follow the stone. |
| 95 / 92 / 3 | 38 / 74 / 94 | 9 / 32 / 6 |

The numbers give fractures, grain and lichen as percentages, in that order. Each preset also changes the shoreline, caves, overhang, ledges, trees, shallows and seep intensity.

<details>
<summary>Find the controls on desktop and phone</summary>

![Upper Whitewater opens at 84, 90 and 38 in the Lake cliff panel](picker-950-start.webp)

| Preview a change | After applying Mineral ribbons |
| --- | --- |
| ![Lichen cove selected with a description of the pending change](picker-390-choose.webp) | ![Mineral ribbons applied and the new controls on the same screen](picker-390-end.webp) |

</details>

## One change at a time

Miners Falls keeps its camera and light throughout. Start on the sunny wall to the left. Deepening the joints changes the shape and the shadows, adding grain breaks up the large planes, then growth changes the dry surfaces.

| 0 / 0 / 0 | 100 / 0 / 0 |
| --- | --- |
| ![All three dials at zero, showing the underlying strata](flat.webp) | ![Fractures alone, showing slabs and notches](broken.webp) |
| **100 / 100 / 0** | **100 / 100 / 100** |
| ![Grain adds small cavities and relief to the shelves](grain.webp) | ![Lichen at its maximum covers exposed ledges](growth.webp) |

The last panel is a stress test. At 100% the green competes with the iron staining, especially on the right. The Miners scene uses **61 / 85 / 43** to leave room for both.

<details>
<summary>How the texture works, with the original scans and extracted channels</summary>

![Top row, two source scans and the packed WebP. Bottom row, shading, height and lichen masks.](map.webp)

The top row shows [Marble Cliff 01](https://polyhaven.com/a/marble_cliff_01) by Amal Kumar and [Lichen Rock](https://polyhaven.com/a/lichen_rock) by Rico Cilliers, followed by the packed map. Both scans come from [Poly Haven under CC0](https://polyhaven.com/license).

Read the lower row left to right. Red combines brightness and ambient occlusion to darken cracks. Green supplies height for the wet highlights. Blue isolates the pale colonies from their host stone. The shader projects the map in three directions and at two scales so grain follows a corner. The chosen stone supplies the color. Water suppresses growth.

One 181,780-byte WebP streams when a wall needs it. The full copy is 1024 square, the compact copy 512 square. The cliff and Basalt gorge share a sampler slot. While the map loads, the shader uses procedural detail. A selected Cinematic scan takes priority. See the [source files and rebuild steps](../../../packages/waterfall-core/src/materials/shore/README.md).

</details>

## Twelve annotated comparisons

These pairs isolate the cliff changes. The left side uses 46b37165d, with the first drop already repaired. The right side uses the new cliff. Amber and green numbers mark the same coordinates. Each lower strip enlarges the same rectangle from both frames.

### Upper Whitewater Falls

![Two walls and the first drop, with the shaded bend enlarged](01.webp)

The pale wall at left was almost blank. Across the water, dark lines swept around the bend like contour lines on a map. Joints now change the profile of both walls. The protected channel still has smooth turns where it carries the stream. Some of the cap near the tree line still looks too square.

### Looking Glass Falls

![Looking Glass in shade with a close-up of its broken strata](02.webp)

The continuous black shelf above the pool made the white column look pasted onto a backdrop. Softer light reaches the underside and darker cuts now cross the long bands. The broad sweep of the cave remains more regular than the photograph below.

### Miners Falls

![The wet stain and sunny ledges at Miners Falls](03.webp)

Mineral streaks already gave this wall a sense of scale. The missing piece was depth. The most useful change is where a short ledge now breaks across a streak on the sunlit side. The open pool still exaggerates the width of the real chute.

<details>
<summary>Three reference photographs and what the game still misses</summary>

The cameras and water levels differ. Compare the rock around the water, especially where a bright edge turns into shadow. These photographs were used for reference only.

| Upper Whitewater | Looking Glass | Miners |
| --- | --- | --- |
| ![Vitebskiy’s photograph of the top of Whitewater](top.webp) | ![McMannis’s photograph of the overhanging lip at Looking Glass](glass.webp) | ![NPS photograph of the narrow chute at Miners](miners.webp) |
| The top shelf splits the white flow. Two dark blocks project into the channel below. The game has more orderly terraces and a wider pool. | Thin plates angle out of the dark roof. The pale slab above the lip is almost smooth. The game still shows more layers there. | A broad pitted face ends at one deep seam on the right. Dark streaks on the left pass through several beds. The simulated wall is warmer and the plunge is less confined. |

- [Top of the Whitewater Falls, NC](https://www.flickr.com/photos/49851388@N02/4576679975/) by Stanislav Vitebskiy, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Converted to WebP.
- [Looking Glass Falls](https://www.flickr.com/photos/billmcmannis/54462709046/) by Bill McMannis, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Resized and converted to WebP.
- [Miners Falls plunges over the Pictured Rocks escarpment](https://npgallery.nps.gov/AssetDetail/fa9d4cfd-155d-4519-3ea4-16eff89482a6), National Park Service, Pictured Rocks National Lakeshore, public domain. Resized and converted to WebP. The park’s [guide to mineral staining](https://www.nps.gov/places/pictured-rocks-cliffs.htm) explains why the streaks matter.

</details>

<details>
<summary>Coastal erosion and a view from under the roof · 04 to 05</summary>

![Torrey Pines Falls at low sun, with the near bluff enlarged](04.webp)

At Torrey Pines, heavy green coverage would compete with the low sun. The bluff uses 6% lichen and 90% grain. The dark line at the base still follows the high-water mark, while cracks cross the upper face.

![Munising Falls looking up into the recess](05.webp)

At Munising the camera is under the lip. The underside used to read as a hole cut out of the sky. You can now follow stone around the corner into the ceiling. The long seam at water level is still prominent.

</details>

<details>
<summary>Three cuts through the Carolina wall · 06 to 08</summary>

![The opposing shoulders at Linville Falls](06.webp)

Linville uses 92% fracture because there are several sharp changes of direction. The outer wall now catches light in short sections. The lower pedestal still has a comparatively square outline.

![A thin ribbon of white against the shade of Moore Cove](07.webp)

At Moore Cove the water is only a thread. A quieter geometry setting of 26% leaves the thread visible. Most of the change comes from the shaded underside and the mottling in the recess.

![Window Falls seen through a narrow opening](08.webp)

At Window Falls the hardest edge needs to be the opening around the water. The dark roof now picks up enough light to see the overhang while the bright steps below remain distinct.

</details>

<details>
<summary>Glare, grazing light, a smooth control and snow · 09 to 12</summary>

![A backlit wall in The Sun Stays on the Rim](09.webp)

Strong joints interrupt the dark bands on either side of the beam. The brightest part of the rim still loses detail to glare.

![Reflected sunset light under the ledges of The Cliff Is Still Warm](10.webp)

At sunset the lower faces used to disappear into pure black. A little reflected light separates the underside of one bed from the front of the next. The straightest sunlit edges remain conspicuous here.

![Stone Mountain Falls retains a long, pale slab](11.webp)

Stone Mountain uses just 10% fractures. A smooth ramp is the point of this scene. The smaller change here is intentional.

![Icicle attachment points and winter rock at Munising](12.webp)

The winter wall carries less grain than the daytime version. Check between the icicles and below the snowy rim. The rock recedes behind the ice and the central plume remains bright.

</details>

## The first drop at Upper Whitewater

The last sampled row of the solid interior used to sit at 5.4 m. The first landing here is higher. Connecting that row straight to the underside of the river bed let solid rock protrude through the falling sheet. The interior now follows the full height of the undercut. A separate correction keeps the departing sheet clear of a downward-facing lip.

| 1.25.0 | Reworked cliffs |
| --- | --- |
| ![The bare wall in the opening view](../upper-whitewater/desktop-before.webp) | ![Water flows over the top in the opening view](opening.webp) |
| ![Rock protrudes through the sheet at the lip](../upper-whitewater/lip-before.webp) | ![The sheet clears the crest and lands on the first shelf](lip.webp) |
| ![The second tour angle shows a break in the stream](../upper-whitewater/side-before.webp) | ![Water connects to the lower drops from the second angle](tour.webp) |

<details>
<summary>Phone view at 448 × 896</summary>

| 1.25.0 | Reworked cliffs |
| --- | --- |
| ![The stream appears to start halfway down the cliff](../upper-whitewater/phone-before.webp) | ![The stream starts above the first shelf in portrait](phone.webp) |

</details>

### Water contact and remaining limits

The [clipping review](../CLIPPING.md) sampled all 44 Lake cliff scenes at frames 1, 46 and 121 on High. All 132 camera and water reports match the crest repair at 46b37165d. No camera intersections were detected. Upper Whitewater stayed below the review threshold.

Two earlier warnings remain. In both cases, three of the 170 sampled paths across the falling sheet enter the bank and reappear near the upper edge on some frames. These samples deserve a closer look in motion even though the main curtain is continuous in the opening stills.

| Linville Falls · frames 1 and 46 | High Shoals Falls · frames 1 and 121 |
| --- | --- |
| ![Linville has a divided first lip and a continuous main cascade](521-after.webp) | ![The main flow clears the upper lip at High Shoals](544-after.webp) |

## All 22 matched views

Open [the local comparison viewer](index.html) from a checkout in a browser. It runs offline. Drag the slider, then click a joint to see it at 3×. Tab to the picture and press Enter to zoom at the center. The viewer also gives the three dial values for every scene.

Each pair uses the same settings for the camera, seed, flow, light and time. Native WebGPU, High quality, eight frames at 30 fps. The viewer uses 1152 × 648 images. The original release comparison above uses 1024 × 576 and 448 × 896. Review images are WebP copies of the captures.

<details>
<summary>Ten additional comparisons with notes</summary>

### Spray Falls

Look through the spray to the left. Red ledges stay warm while their upper edges break into shorter patches. The three dials are 42 / 76 / 9.

| Before | After |
| --- | --- |
| ![Spray Falls before the cliff changes](445-before.webp) | ![Spray Falls with the new surface](445-after.webp) |

### Bridalveil Falls

Compare the sunlit ramp above the cave mouths. The long slope needs to stay readable at this angle. The three dials are 17 / 87 / 5.

| Before | After |
| --- | --- |
| ![Bridalveil Falls before the cliff changes](449-before.webp) | ![Bridalveil Falls with the new surface](449-after.webp) |

### Chapel Falls

Follow the dark rock on the right into the spray. Small colonies catch on exposed shelves. The three dials are 36 / 67 / 56.

| Before | After |
| --- | --- |
| ![Chapel Falls before the cliff changes](453-before.webp) | ![Chapel Falls with the new surface](453-after.webp) |

### High Falls

Compare the right bank with the pale ramp. Keep the broad sheet of water as the brightest shape. The three dials are 54 / 58 / 12.

| Before | After |
| --- | --- |
| ![High Falls before the cliff changes](528-before.webp) | ![High Falls with the new surface](528-after.webp) |

### Triple Falls

Look at the outside of the right bend. A few fractures separate the wall from the foreground steps. The three dials are 38 / 54 / 20.

| Before | After |
| --- | --- |
| ![Triple Falls before the cliff changes](529-before.webp) | ![Triple Falls with the new surface](529-after.webp) |

### Dry Falls

Look through the spaces between the three streams. The wall behind the curtain no longer reads as a black slot. The three dials are 40 / 74 / 54.

| Before | After |
| --- | --- |
| ![Dry Falls before the cliff changes](533-before.webp) | ![Dry Falls with the new surface](533-after.webp) |

### Cullasaja Falls

Trace the thin ledges across the left shoulder. Diagonal splits break across the sunlit bands. The three dials are 60 / 80 / 32.

| Before | After |
| --- | --- |
| ![Cullasaja Falls before the cliff changes](534-before.webp) | ![Cullasaja Falls with the new surface](534-after.webp) |

### Catawba Falls

Look at the shadowed right wall. The green still competes with the steps in direct sun. The three dials are 82 / 76 / 68.

| Before | After |
| --- | --- |
| ![Catawba Falls before the cliff changes](541-before.webp) | ![Catawba Falls with the new surface](541-after.webp) |

### High Shoals Falls

Check the deep seams either side of the upper drop. The lower ledges stay wide and pale. The three dials are 88 / 76 / 28.

| Before | After |
| --- | --- |
| ![High Shoals Falls before the cliff changes](544-before.webp) | ![High Shoals Falls with the new surface](544-after.webp) |

### La Jolla Shores

Follow the rusty runoff lines above the sand. Short weathered sections vary the long beach-facing wall. The three dials are 37 / 71 / 21.

| Before | After |
| --- | --- |
| ![La Jolla Shores before the cliff changes](550-before.webp) | ![La Jolla Shores with the new surface](550-after.webp) |

</details>

<details>
<summary>Shadow measurements and settings for all 22 views</summary>

The first two percentages give the fraction of the whole frame below 8 on a 0–255 brightness scale, using 0.2126 R + 0.7152 G + 0.0722 B before WebP conversion. The last three columns show settings in percent.

Moore Cove is the clearest example of a dark roof opening up. At Upper Whitewater the fraction barely changes, even though the shape of the wall is different. The night scene should still be dark. These figures help find lost shadow detail and include sky, foliage and water as well as stone.

| Scene | Before | After | Fractures | Grain | Lichen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Upper Whitewater Falls | 0.10% | 0.10% | 84 | 90 | 38 |
| Looking Glass Falls | 8.38% | 2.76% | 62 | 72 | 44 |
| Miners Falls | 12.98% | 10.96% | 61 | 85 | 43 |
| Torrey Pines Falls | 2.48% | 0.35% | 63 | 90 | 6 |
| Spray Falls | 13.13% | 9.21% | 42 | 76 | 9 |
| Munising Falls · Winter | 10.41% | 7.08% | 31 | 48 | 6 |
| Munising Falls | 5.17% | 0.38% | 31 | 75 | 34 |
| Bridalveil Falls | 3.95% | 3.45% | 17 | 87 | 5 |
| Chapel Falls | 4.85% | 4.64% | 36 | 67 | 56 |
| The Sun Stays on the Rim | 13.07% | 9.61% | 87 | 79 | 11 |
| The Cliff Is Still Warm | 20.97% | 15.47% | 49 | 91 | 31 |
| Linville Falls | 2.80% | 1.81% | 92 | 84 | 32 |
| Moore Cove Falls | 17.18% | 2.44% | 26 | 86 | 14 |
| High Falls | 3.86% | 3.00% | 54 | 58 | 12 |
| Triple Falls | 2.91% | 2.46% | 38 | 54 | 20 |
| Dry Falls | 11.22% | 2.67% | 40 | 74 | 54 |
| Cullasaja Falls | 2.07% | 1.69% | 60 | 80 | 32 |
| Catawba Falls | 4.05% | 2.93% | 82 | 76 | 68 |
| High Shoals Falls | 5.28% | 2.68% | 88 | 76 | 28 |
| Stone Mountain Falls | 4.63% | 1.99% | 10 | 52 | 8 |
| Window Falls | 9.76% | 2.59% | 38 | 90 | 52 |
| La Jolla Shores | 3.80% | 2.00% | 37 | 71 | 21 |

</details>

<details>
<summary>All 44 refreshed gallery thumbnails</summary>

![All Lake cliff scenes in gallery order](gallery.webp)

The gallery renderer checked 551 scenes. Only the 44 that use Lake cliff changed their picture files. The other 507 kept their previous images. Read left to right in gallery order. The last row runs from Torrey Pines Falls to La Jolla Shores.

</details>
