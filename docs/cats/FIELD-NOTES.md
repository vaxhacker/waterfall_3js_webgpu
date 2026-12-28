# FELIS field notes

The settings in **Body** separate the shape of the trunk from the length and motion of the tail. Try **Stand → Body → Manx → Compare bodies**. Switch on **Match tail types**, then use **Clay** and **Data → Side view** to see which differences survive without the coat and long tail. Switch on **Rulers** to follow the joints. Gold feet are the rig's planted contacts. The scale bar is in the image plane. The tail angle is measured in the model's side plane and stays the same when the camera moves.

## Body shape

The [Cat Fanciers’ Association Manx description](https://cfa.org/breed/manx/) informed the higher rump, compact build and round head. I checked the silhouette against the published render of [Alexander3dart's Manx cat](https://sketchfab.com/3d-models/manx-cat-9df5bdec27d44321bc4955524becf416). That comparison is qualitative. No third-party mesh was used. The photos below carry the measurements. A tailless silhouette by itself cannot establish a breed, including for photograph 35 in the [earlier review](MEASUREMENTS.md).

Source photographs were resized proportionately to 576 px wide. I marked back height above the local support line at mid-trunk (H), the chest-to-rump span one third of H below that point (W), and depth down to the belly at mid-trunk (D). These are approximate image distances, in pixels. The support line, hair fringe and far feet can shift the readings by roughly 5–15 px. A kitten and oblique views limit the comparison.

| Source | W | H | D | W/H | D/H |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Tabby rumpy, Michelle Weigold](https://commons.wikimedia.org/wiki/File:A_Rumpy_Manx_Cat.jpg) | 340 | 240 | 142 | 1.42 | 0.59 |
| [Black and white rumpy, EliasAlucard](https://commons.wikimedia.org/wiki/File:Manx_Minus_rumpy_behind.jpg) | 417 | 292 | 185 | 1.43 | 0.63 |
| [Riser kitten, Michelle Weigold](https://commons.wikimedia.org/wiki/File:Rumpy_Riser_Manx_Kitten.jpg) | 393 | 274 | 158 | 1.43 | 0.58 |

Other views included [a stumpy, ThomasVenelli](https://commons.wikimedia.org/wiki/File:Orange_Stumpy_Tail_Manx.jpg), [a Maughold cat, David Pickersgill](https://commons.wikimedia.org/wiki/File:Manx_cat%2C_Maughold_churchyard_-_geograph.org.uk_-_525536.jpg) and [a tailed Manx, Gerald England](https://commons.wikimedia.org/wiki/File:Manx_cat_with_a_tail_-_geograph.org.uk_-_7667085.jpg). A seated hindquarter or hidden chest makes the same horizontal measurement unreliable.

### What changed across 36 trials

Run `node tests/felis-study/profiles.mjs`. It renders transparent 512 × 320 side views of the standing clay model at time zero, neck drop 0.25, 66 cm across. It omits the tail and measures alpha above 127 at mid-trunk and across the corresponding row. The grid crosses four back adjustments with three croup heights and three belly depths. The ranking uses `hypot(W/H − 1.42, 2 × (D/H − 0.60))`, an artistic weighting that emphasizes the shallow abdomen seen in the initial comparison.

| Trial | Back, croup, belly adjustments in cm | W/H | D/H | Score, lower is closer |
| --- | --- | ---: | ---: | ---: |
| 0, starting point | 0, 0, 0 | 1.4470 | 0.5397 | 0.1237 |
| 11, closest ratios | −1.25, 0, +1.4 | 1.4164 | 0.5941 | 0.0123 |
| 14, chosen | −1.25, +0.6, +1.4 | 1.4152 | 0.5858 | 0.0289 |

Trial 14 keeps a little more height at the rump. The extra 5.5% head scale and 0.935 face depth are visual choices. The last row of the program repeats the measurement with these head changes. The values describe one stylized model, with no claim about a population average. Moving the hip also moves the hind feet and the start and end of their last swings into the drinking pose.

## Tail observations

Use **Stand → Body → Full**. **Low trail** and **Upright** are presets for carriage. **Tip flick** follows a changing curve. **Natural** retains the original gait and settling motion. Rumpy leaves one hidden root. Riser, Stumpy and Full use 4, 7 and 22 model links at 1.34 cm, for 5.36, 9.38 and 29.48 cm from the anchor. The visible tuft is shorter. Link counts are drawing choices, independent of vertebra counts. The short forms have their own limited movement.

For the black-and-white gait footage by Bishop, Pai and Schmitt I inspected the 293 × 240 frames and used the visible root-to-tip chord. Positive angles rise from the rearward horizontal. Coordinates below start at the upper left. Picking either end is uncertain by several pixels. The recording overlay reads 125 fps and the file plays at about 30 fps. These frame times identify poses and give no normal-speed timing target.

| Source and playback seconds | Approximate root → tip | Reading |
| --- | --- | --- |
| [S001, low approach](https://commons.wikimedia.org/wiki/File:Whole-Body-Mechanics-of-Stealthy-Walking-in-Cats-pone.0003808.s001.ogv) at 5.0, 6.5, 7.0 | (196,130) → (228,151), (150,130) → (173,151), (135,130) → (156,151) | About 33–45° down |
| [S002, high carriage](https://commons.wikimedia.org/wiki/File:Whole-Body-Mechanics-of-Stealthy-Walking-in-Cats-pone.0003808.s002.ogv) at 5.0, 6.0, 7.5 | (198,106) → (191,55), (168,106) → (173,56), (124,105) → (130,59) | Within about 8° of vertical |

On the default Walk model, 150 samples at 60 Hz gave an initial low range of −51.4° to −39.2° and upright range of 79.0° to 92.0°. After tuning, **Low trail** runs from −44.3° to −33.7° and **Upright** from 83.2° to 95.7°. These are fits to the same observations, without independent validation.

### Hook and release

I stepped through [Black Cat walking, Dzkouslavia](https://commons.wikimedia.org/wiki/File:Black_Cat_walking.webm) from 5.75 to 8.25 s in quarter-second increments. The cat stops and turns its head. A hook folds, opens and comes back while the front feet stay down. [Emmy at rest, Mateus2019](https://commons.wikimedia.org/wiki/File:Hauskatze_Emmy_wedelt_mit_dem_Schwanz_%28anim.%29_%E2%80%94_Mattes_2017-02-17.gif) shows another instance of the tip moving with little displacement at the root. The table uses the walking clip alone, sampled at 384 × 216.

| Button | Video time | Root → tip | Observed | Model |
| --- | ---: | --- | ---: | ---: |
| Hook | 6.00 s | (110,75) → (100,16) | 80° | 76.6° |
| Drop | 6.25 s | (134,73) → (70,57) | 14° | 15.2° |
| Lift | 7.00 s | (136,90) → (134,28) | 88° | 90.1° |
| Ease | 7.75 s | (125,98) → (71,49) | 42° | 41.0° |

The 11 sets of three tangent angles in `profile.ts` interpret the base, bend and tip. Cubic interpolation carries velocity across time samples. The lead-in at 5.75 s bridges the loop after the 8.25 s pose, giving an authored period of 2.75 s. Sideways sweep, the path between key poses, and the floor constraint are inferred. A single view cannot recover depth, joint torques, motivation or a general behavior model.

[Drinking in Madrid, Luis García](https://commons.wikimedia.org/wiki/File:Drinking_cat_%28Madrid%2C_Spain%29_01.webm) and [slow-motion drinking, Raimond Spekking](https://commons.wikimedia.org/wiki/File:Drinking_cat%2C_slow_motion.webm) show the muzzle. They do not establish tail movement during lapping. The default withdrawal and settling at the bank are animation choices. See the [contact study](MEASUREMENTS.md) for the approach and waterline.

## Face and coat

The 24 muzzle shafts start in four rows on each side. The eight brow hairs have separate roots. Length changes the distance integrated along the shaft, spread sets the initial elevation, forward angle rotates the base and bend changes distal curvature. Thickness controls shading coverage including the brows. The longest displayed length is a rig value scaled with the head. These controls and the wind response are estimates. See [grooming notes](GROOM.md) and [paw and whisker review](MEASUREMENTS.md#paws-coat-and-whiskers).

The library samples the same seeded pigment field used to paint the surface. White at the bottom of the sample can describe the feet. A flat swatch cannot show occlusion, curvature or wet hair. All 288 recipes are combinations. None is a genetic prediction.

Only original studio captures are included here. The reference files stay outside the repository and the app makes no network requests for them.
