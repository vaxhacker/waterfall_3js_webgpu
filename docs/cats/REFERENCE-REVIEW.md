# Visual comparison after the first study

The first review compared two successive renders without checking the same shapes against real specimens. The 2,366 image measurements in PHOTO-STUDY.md covered foreground brightness and edge contrast. They did not establish the animal's shape, skeletal structure, gait or expression.

For this pass I inspected five pictures of articulated skeletons, three views of skulls, five walking-cat images and four portraits. The total counts files. Two walking images show the same pose, and the skeleton views include two product photographs from the same listing. These are visual references for an original model. None is a texture, training example or asset in the simulator.

## What changed

| Inspect | Photographic evidence | Change and remaining issue |
| --- | --- | --- |
| Back, ribs and scapulae | [FMVZ USP collection](https://commons.wikimedia.org/wiki/File%3ACat_skeleton.jpg), [Crouched mount](https://commons.wikimedia.org/wiki/File%3AFelis_catus_skeleton_noBG.jpg), [Grant Museum](https://blogs.ucl.ac.uk/museums/2020/01/17/specimen-of-the-week-391-the-domestic-cat-skeleton/) and [Two lateral views](https://www.skullsunlimited.com/products/real-domestic-cat-skeleton-sui) | The first rig showed a straight chain, a comb of lines and thin triangles. The replacement sweeps ribs around the thorax, builds separate processes over the vertebrae and broadens the blade into a fan with a ridge. The far shoulder still rides high during parts of the walk. A mounted pose cannot establish gait timing. |
| Orbit, jaw and cheek arch | [Horniman NH.0.454](https://www.horniman.ac.uk/object/NH.0.454/), [Dokkyo DKY 0645L](https://dept.dokkyomed.ac.jp/dep-m/macro/mammal/jp/specimen/DKY_0645L.html) and [Vetmeduni](https://www.vetmeduni.ac.at/en/universitaet/infoservice/presseinformationen-2022/domestication-and-its-influence-on-brain-volume-in-cats) | The old skull was a solid oval. The illustration adds recessed orbits, cheek arches, paired mandible branches, canines and smaller teeth. The socket wall and dental pattern remain simplified. |
| Legs in motion | [Low stride](https://nekochan.jp/column/article/32686), [Side stride](https://depositphotos.com/photos/walking-cat-side.html), [High carriage](https://www.macksmayportcats.com/), [Another crop](https://www.gourmetdelight.com.au/the-importance-of-a-healthy-weight-for-your-cat/) and [Outdoor example](https://magazin.animonda.de/katzenmagazin/katzengesundheit/zecken-bei-der-katze) | The earlier shoulder pierced the chest as the paw reached out. A single distance field now blends shoulders, thighs and lower limbs into the torso. The hock remains angular in deep flexion. |
| Eyes, bridge, ear margins and muzzle | [Resting face](https://www.livescience.com/animals/domestic-cats/scientists-solve-mystery-of-how-orange-cats-got-their-coats-and-why-so-many-are-male), [Front portrait](https://pethelpful.com/pet-news/orange-cats-gentle-pats-for-newborn-human-sister-sweetest-greeting), [Eye and cheek detail](https://pixnio.com/it/animali/gatti/gatto-ritratto-animali-animali-carino-occhi-testa-pelliccia-felino) and [Slit pupils](https://unsplash.com/de/fotos/orange-tabby-katze-in-nahaufnahme-LG1dNZN6cp0) | The bridge, cheeks and whisker pads now use one surface. The irises change with light and the head turns about the neck. The whisker roots are highly regular and the lid seam remains visible at high magnification. |

## Walking silhouette

For each image, choose a 13-column strip across the middle of the flank, clear of the legs. Measure the first and last warm foreground row per column. Take the median of each set. In the photographs use R − B > 22 and G < 232. On the dark studio background use R > 52 and R − B > 18. Estimate the ground line at the planted feet. Divide the gap below the abdomen by the distance from the back to the ground at that strip. Pixel coordinates start at zero at the upper left.

| Side sample | Centre column | Back | Belly | Ground | Open fraction |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low stride | 249 | 152 | 265 | 340 | 39.9% |
| Side stride | 282 | 172 | 295 | 362 | 35.3% |
| High carriage | 338 | 151 | 309 | 437 | 44.8% |
| First side render | 420 | 153 | 265 | 378 | 50.2% |
| Revised side render | 398 | 153 | 291 | 391 | 42.0% |

The side renders use the same walking time of 0.20 s, yaw of 0° and elevation of 3°. The viewport centres and scales changed. The ratio normalizes scale but cannot correct for perspective, unequal camera height, individual build or different phases of a stride. The revised value lies within these three examples. This small sample cannot validate the model or define a normal range.

## Review status

The new geometry supersedes the images in both early comparisons. Their votes remain historical. This pass is a maker's comparison. Independent review of the new version remains open. The next reviewers should compare the same physical landmarks at matched poses against additional references they have not seen. Include the lowest point of the abdomen, the exposed length of the shank, the excursion of each shoulder, the eye corners and the angle of the muzzle. Watch the motion first, then check stills at contact, midstance and release. Use both sides.

The internal view is a procedural illustration. It does not reproduce a CT scan. The skeleton, body volumes and head share the pose, but skin tension, foot pressure and joint limits need independent measurement. The hair guides still approximate wind and wetness. Rebuilding surface cells as the animal moves can change the fine texture. Test that effect separately from low-resolution playback.
