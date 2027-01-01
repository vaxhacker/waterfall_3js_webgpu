# Suspended spheres in motion

**Capacitor Beach** had a visible flash on snare hits. At 1.617 s, the original drum mapping raised Sphere glow from 0.020 to 0.136 in a single frame. The score runs even when sound is muted. The kick also shifted Film thickness by 72 nm at 2.15 s. In **Pocket Archipelago**, a kick changed the refracted view by moving the image plane 43.8 cm in a frame.

Both [presets](../../packages/waterfall-core/src/sim/reverse-label.ts) keep their editable kick, snare and hat assignments. Local mapping ranges limit the same hits to about 0.026 glow, a 6 nm shift and 2.4 cm of image travel. The drum sounds and their timing are unchanged. A separately saved scene with its own explicit routes keeps its settings.

## Tests with the score running

The [motion check](../../tests/sphere-motion.mjs) uses the production WebGPU renderer and the complete 24-layer material atlas. These measurements used Dawn on Vulkan with llvmpipe, Mesa 25.2.8, at 512 × 288 on High. The reference uses the 1.3 lens shader, sphere placement and Reverse Label presets. Both sides render the same surrounding scene.

| Scene | Frames at 30 Hz | Peak change in mean luma, before → after | Peak share of pixels changing by more than 12 levels, before → after |
| --- | ---: | ---: | ---: |
| Capacitor Beach | 26 | 17.03 → 1.20 | 99.46% → 3.36% |
| Pocket Archipelago | 12 | 2.15 → 0.38 | 38.24% → 11.18% |

The clock starts at 1.45 s for Capacitor Beach and 1.20 s for Pocket Archipelago. The camera follows the preset. The test drops two warmup frames. It reads material ID 103 from the linear image and measures the final display RGB values on a 0–255 scale. Only pixels occupied by a sphere in **both** frames contribute to the comparison. Luma uses weights 0.2126, 0.7152 and 0.0722. A change in any one channel counts toward the area. Each column gives the largest change across consecutive frames.

As a separate control, holding just the sphere routes steady in the original 1.3 build reduced the peak change in Capacitor Beach from 16.81 to 0.28 luma levels. Reducing the original route amounts to 1% still gave a 4.41-level jump. This is why the presets now map a small portion of each control's range.

## Reflections, refraction and merging

The [shader](../../packages/waterfall-core/src/gpu/suspended.wgsl) measures how far a reflected or transmitted ray turns across a pixel. It selects a filtered sky level and widens narrow sunlight and lamp highlights accordingly. On High and Ultra, a pixel that spans several background texels can use four bilinear samples along the projected refraction axes. The offsets are bounded at the critical angle. Low and previews retain one background sample. This work stays inside the existing sphere pass, with no saved frame history.

In **Nickel Orchard** the central sphere switches partners at about 0.43 s. Previously an entire liquid bridge could move from one side to the other between two frames. The [sphere field](../../packages/waterfall-core/src/sim/suspended.ts) now narrows the bridge as the nearest two candidates approach a tie. Uncontested pairs retain the chosen merge strength. In an isolated High render of the sphere pass, 156 silhouette pixels changed at the switch, down from 517 with the same shader and the previous pairing rule. This check used a synthetic backdrop with shadows disabled and sampled the two poses 1/60 s apart.

## Fixed-camera check across the library

The second pass disables modulation routes, settles the camera and starts at 3.17 s. The simulation advances two 1/120 s ticks per frame. After warmup, the test measures 12 frames per scene and 18 for Capacitor Beach.

**Temporal RMS** is the root mean square of `Y(t+1) − 2Y(t) + Y(t−1)` where the same pixel has the sphere ID in all three frames. Smooth linear changes give zero. Genuine motion, moving water seen through glass and film grain can all contribute. **Spatial contrast** is the mean length of the horizontal and vertical luma differences between neighboring sphere pixels. It helps show how much detail the filtering removes.

| Scene | Temporal RMS before | After | Spatial contrast before | After |
| --- | ---: | ---: | ---: | ---: |
| Catchment | 12.60 | 11.87 | 15.35 | 14.93 |
| Two Bodies, One Shadow | 6.33 | 5.91 | 6.98 | 6.93 |
| Nickel Orchard | 10.18 | 7.80 | 15.85 | 14.28 |
| Twelve Places at Midnight | 19.91 | 12.52 | 19.17 | 16.96 |
| Quadratic Bloom | 10.57 | 8.05 | 12.54 | 12.09 |
| Spare Parts for the Sun | 11.78 | 7.88 | 9.61 | 9.06 |
| Static in the Fruit Bowl | 15.01 | 13.38 | 12.70 | 11.58 |
| The Orchard Is Weightless | 14.10 | 11.85 | 15.28 | 14.62 |
| Rain on Both Sides | 7.92 | 7.52 | 15.95 | 15.44 |
| Capacitor Beach | 3.13 | 2.81 | 9.78 | 9.50 |
| Pocket Archipelago | 9.71 | 9.63 | 13.81 | 13.71 |

Temporal RMS fell in all 11 sequences. The biggest reduction came in Twelve Places at Midnight, which also saw the steepest drop in local contrast, about 11.5%. Capacitor Beach lost about 2.8% of its local contrast in this test.

In a separate pause test, four consecutive Capacitor Beach renders at 3.17 s matched byte for byte in both linear color and display output. A synthetic backdrop also produced repeatable isolated sphere draws on Low, High and Ultra. These are short, deterministic software-rendered checks. They do not measure hardware frame rates or cover every camera angle, impact, quality profile or user mapping.

## Reproduce

The [unit tests](../../tests/suspended.test.mjs) exercise two bars of the drum pattern with both clocks, the partner handoff, volume preservation and GPU commands. With a local Dawn binding they also execute the intersection shader.

```sh
node --test tests/suspended.test.mjs tests/lens-contacts.test.mjs tests/break-score.test.mjs
```

For the pixel checks, set `CASCADE_DAWN` to an existing Dawn Node binding and `CASCADE_MAPS` to a directory containing the 24 decoded 2048 × 2048 RGBA files from [the material atlas](../../packages/waterfall-core/src/gpu/materials.ts). Each file uses its WebP basename with a `.rgba` extension. The optional reference path should point to a trusted local 1.3 source tree. Run both commands from the current tree. Omit `--all` for just the two active score checks.

```sh
node tests/sphere-motion.mjs --all /path/to/version-1.3
node tests/sphere-motion.mjs --all
```
