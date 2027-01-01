# Multnomah Falls photo materials

[The atlas](../packages/waterfall-core/src/materials/multnomah.webp) combines seven photographs. Five show the falls or Benson Bridge itself. Two show individual moss shoots in the nearby Columbia River Gorge. Their species labels come from the contributors' observations and do not establish which plants grow on a particular cliff face.

Each quadrant repeats independently. The 1024 × 1024 WebP stores sRGB color. Its local brightness gradients give the renderer a **relative relief** signal. No physical heights, roughness values or surface colors were measured on site. Light and shadow in the source photos affect that signal.

| Tile origin, px | Subject | Mean decoded RGB, 0–255 | Luma mean ± SD |
| --- | --- | --- | --- |
| 0, 0 | Fractured cliff beside the upper fall | 107, 108, 108 | 107 ± 22 |
| 512, 0 | Moss tips and stems | 103, 118, 69 | 111 ± 35 |
| 0, 512 | Benson Bridge concrete | 167, 161, 147 | 161 ± 19 |
| 512, 512 | Wet rock and vegetation above the lower pool | 94, 103, 97 | 101 ± 26 |

## How the grain behaves in motion

The renderer projects each tile along three axes in the rock's resting position. As the camera recedes, it clamps the sampling footprint near the reflected edges. The interior keeps the same coordinates across resolution levels. On the railing, the grain follows the curve of each round shaft. The collars and square feet retain their original silhouettes.

At close range the renderer samples the same wet stone and concrete tiles again at a different angle. This breaks up repeated patterns without loading another image. The **Fine detail** control sets the strength of that layer and the relief. **Texture scale** changes the spacing. Damp stone, dry stone and moss contribute to the relief in proportion to their visible coverage. Wet highlights follow the spray and rain mask independently of the grain's brightness.

The [matched views](media/multnomah/README.md#a-closer-look-at-the-textures) show the same cameras before and after the change. The GPU test in `tests/basalt-gorge.test.mjs` samples a horizontal ramp at 25 positions across four mip levels. Green tiles beside the ramp reveal any color that crosses the boundaries.

## Photo records

The four U.S. Forest Service, Pacific Northwest Region photos carry the [Public Domain Mark](https://creativecommons.org/publicdomain/mark/1.0/) on the agency's Flickr account. The corresponding Commons records also identify them as U.S. government works. All four samples use the **3,840 px wide Commons previews**. The source pages offer several sizes, so check dimensions before cropping.

| ID | Material and capture date | Source and rights record | Sample size, px |
| --- | --- | --- | --- |
| A | Cliff, 9 June 2011 | [Rainbow at Multnomah Falls](https://www.flickr.com/photos/135886671@N08/36921240342/) · [Commons](https://commons.wikimedia.org/wiki/File:Columbia_River_Gorge_National_Scenic_Area_Rainbow_at_Multnomah_Falls_-_5.jpg) | 3840 × 2552 |
| B | Bridge fascia, 7 October 1992 | [Bridge at Multnomah Falls](https://www.flickr.com/photos/135886671@N08/36256323204/) · [Commons](https://commons.wikimedia.org/wiki/File:Bridge_at_Multnomah_Falls,_Columbia_River_Gorge_National_Scenic_Area.jpg) | 3840 × 2572 |
| C | Bridge stains, 27 May 2015 | [Upper Footbridge at Multnomah Falls](https://www.flickr.com/photos/135886671@N08/25028803162/) · [Commons](https://commons.wikimedia.org/wiki/File:Upper_Footbridge_at_Multnomah_Falls-_Columbia_River_Gorge.jpg) | 3840 × 2158 |
| D | Pool walls, 27 May 2015 | [Lower Multnomah Falls](https://www.flickr.com/photos/135886671@N08/25028880632/) · [Commons](https://commons.wikimedia.org/wiki/File:LOWER_MULTNOMAH_FALLS-COLUMBIA_RIVER_GORGE_-_7.jpg) | 3840 × 2158 |

**E · Concrete grain.** Brian Grogan, 1994, Historic American Engineering Record, National Park Service. *Multnomah Falls Footbridge, looking 30 degrees north at bridge decking, railings and retaining walls.* HAER ORE,26-TROUT.V,1I-2. Courtesy of the Library of Congress, Prints and Photographs Division. The [5000 × 3605 monochrome TIFF](https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/photos/354584pu.tif) is an original survey photograph. The [file record](https://commons.wikimedia.org/wiki/Special:PermanentLink/1247030606) identifies it as a U.S. public-domain NPS work. See the [Library's HAER rights guidance](https://www.loc.gov/rr/print/res/114_habs.html).

**F and G · Moss.** Alan Weakley (whiteoak), Multnomah County, Oregon. Both iNaturalist photographs carry [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) at the **photo** level. Both samples use the 576 × 1024 large JPEG.

- **F** · [Racomitrium elongatum](https://www.inaturalist.org/observations/283543507), 23 May 2025, [photo 509500044](https://inaturalist-open-data.s3.amazonaws.com/photos/509500044/large.jpg).
- **G** · [Dichodontium pellucidum](https://www.inaturalist.org/observations/284946111), 28 May 2025, [photo 512143966](https://inaturalist-open-data.s3.amazonaws.com/photos/512143966/large.jpg).

## Crop log

Rectangles use zero-based `x,y width×height` from the upper left of the cited rendition. Coordinates refer to images as decoded, before any resizing. The deck and post samples exclude visitors. The fascia samples follow the outside face beneath the balusters.

| Source | Crop or perspective corners | Preparation |
| --- | --- | --- |
| A | `707,12 585×818` · `1454,599 492×398` · `1260,39 534×610` | Resize to 262×366, 220×178 and 239×273 respectively. Apply ImageMagick `-unsharp 0x1.25+0.68+0.02`. |
| B | `2386,1881  2932,2095  2386,1914  2932,2151` | Map top left, top right, bottom left, bottom right to 546×120. |
| C | `1650,1019  2545,1003  1650,1048  2545,1032` | Map corners in the same order to 672×110. |
| D | `203,1140 750×302` · `1040,1120 340×214` · `2420,812 486×375` | Two samples to the left of the plunge and one to the right. Keep their orientation. |
| E | `1229,2570 102×346` | Near end post. |
| E | `1580,2907 144×94` · `2210,2950 128×126` · `1890,3184 240×98` · `1716,2686 126×123` | Four deck and threshold samples. |
| F | `18,42 538×718` | Blue-green tufts, resized to 215×287. |
| G | `172,276 390×600` | Yellow-green shoots, resized to 156×240. |

## From crops to repeating tiles

1. Reduce lighting gradients in each crop using a 23 px radius neighborhood. Retain some broad variation, boost fine contrast against the 3×3 mean and soften the strongest highlights and shadows. Recenter the colors to suit the scene lighting.
2. Quilt each tile on an 8×8 grid. Score 360 candidate 86×86 px patches per position using RGB error across 22 px overlaps and a penalty for repeating a nearby source patch. Find a low-error path across each overlap and feather across four pixels. Include the opposite edge in the final row and column. Allow horizontal flips for the cliff and fascia, both axes for deck and post, and rotations and flips for moss.
3. Build the bridge from two independently quilted layers. Use 67% tinted survey grain from E and 33% fascia from B and C. Add 11% of the fascia's chroma difference from gray to preserve some mineral streaks. The result represents weathering across several years.
4. Wrap each finished tile before packing. Use offsets (94,177), (133,476), (117,101) and (477,41) in reading order. Encode WebP at quality 92, method 6. Keep filtering inside each quadrant when sampling a mip level.

For a seam check, decode the WebP and compare the mean absolute luma change across the two wrap boundaries against adjacent interior pixels along the same axis. Luma uses weights (0.2126, 0.7152, 0.0722) in encoded RGB. Across all eight boundaries the ratios ranged from 0.89 to 1.20. A half-tile roll brings both joins into the center for visual inspection.

## Rendition checksums

SHA-256 identifies the exact downloaded bytes. Image hosts can regenerate previews.

```text
A  2486f2b149036a984300677bf5679e3b388f4c74c020f8a68d151f9d5e925151
B  475e8fd342693381b922977a10c211dd20cdc2863cdf3ca5ad54002336167180
C  5ece299a6998a28a83a8b9bad7c712f5228fb319defbcec9c8ce4b24ba882f81
D  0c2ac660c6e36af25c3dbd166f1ecde5d61cae13ee6a5078ffbec3f9140f1cc2
E  4f3061abac6e0a2e7f138c532c22ddcafbc293f35a9b8148ca6ba762a9cf84f2
F  c15fc729bab094183e8a4917b34eec53f2300ed3b48ace27376f1dd0dc2d3cbb
G  b5692c4ed65bb01d2806ecc7d6b17cbaaafdf104bc9948abcf4eb711d339963d
```


## Comparison photographs

These four public-domain views appear alongside the simulator renders in the [visual review](media/multnomah/README.md). The review copies are resized WebP files. The source records above describe the separate, higher-resolution inputs to the material atlas.

| Review copy | Photographer or agency | Original |
| --- | --- | --- |
| [Frontal elevation, 2015](media/multnomah/ref-span.webp) | U.S. Forest Service · Pacific Northwest Region | [Source and rights](https://commons.wikimedia.org/wiki/File:Upper_Footbridge_at_Multnomah_Falls-_Columbia_River_Gorge.jpg) |
| [Upper path, 1992](media/multnomah/ref-path.webp) | Tom Iraci · U.S. Forest Service · Pacific Northwest Region | [Source and rights](https://commons.wikimedia.org/wiki/File:Bridge_at_Multnomah_Falls,_Columbia_River_Gorge_National_Scenic_Area.jpg) |
| [Deck and retaining walls, 1994](media/multnomah/ref-deck.webp) | Brian Grogan · National Park Service, HAER OR-36-I-2 | [Source and rights](https://commons.wikimedia.org/wiki/File:HAER_HCRH_OR-36-I-2.jpg) |
| [Ice on the lower fall, 2019](media/multnomah/ref-ice.webp) | Bart Kicklighter · U.S. Forest Service · Pacific Northwest Region | [Source and rights](https://commons.wikimedia.org/wiki/File:20190305_FS_CRGNSA_A_frozen_Multnomah_Falls_Bart_Kicklighter.jpg) |
