# Photographic light in WaterfallSim

## Where to start

Open **Performance → Graphics**. On a desktop with ample GPU memory, select **Unrestricted**, turn on **Cinematic**, choose **Use Ultra** if offered, and leave the render scale at **Native**. Choose **Fractured slabs**, **4K**, **Dense waterfall** and **Light detail 100%**. Try **Water level** first. Let the scene settle for several seconds.

For a lighting comparison, pause and choose **Compare light**. Switch between 0% and your current value without changing the saved slider or the mesh budget. The **Compare** button changes the entire Cinematic setup, including the meshes. The two photorealistic looks use the new lighting in Physical view. Other looks keep their lighting.

| Study | Look here | What to judge |
| --- | --- | --- |
| Water level | The reflected curtain across the bottom third | Does the reflection follow the wave slopes without turning into a row of white dots? |
| In the spray | Where the translucent sheet becomes foam | Can you follow dark threads down the face until they disappear into the roller? |
| Copper dusk | Warm highlights against the dark bank | Is there still texture in both the rock and the reflected sun? |
| Through the Ferns | Floating leaves, left boulder and overhangs | Does the stone grain stay fixed during a slow orbit? |
| Jade Monsoon | Bamboo in front of the flash | Does the thin foliage stay separated from the sky? |
| Ember Grotto | The ceiling over the fire | Check the deepest shadows. Lower Light detail if you want a denser black. |
| Emerald Falls | The original Retro look | A control for unintended changes to stylized scenes. |

## Measurements

The comparison uses the same camera, simulation time and scene settings at 1536 × 864 after six steps at 30 Hz. The baseline was the Cinematic controls branch at 42b837ae3. Both sides use Ultra, the same Fractured slabs texture and fixed mesh quality. All nine pairs matched camera position, direction and time. The remaining views are Miners Falls, Fernwater Falls, Grand Canyon · The Lost Spillway and Moss on the Spillway.

| Existing Cinematic lighting | Light detail at 100% |
| --- | --- |
| ![Hidden Sanctuary before](cinematic/sanctuary-light-before.webp) | ![Hidden Sanctuary after](cinematic/sanctuary-light-after.webp) |
| ![Through the Ferns before](cinematic/ferns-light-before.webp) | ![Through the Ferns after](cinematic/ferns-light-after.webp) |

In Hidden Sanctuary, the fraction of pixels below 8 on the 8-bit luma scale fell from 3.18% to 0.45%. The fraction above 247 went from 1.82% to 1.65%. The change varies by scene. In Ember Grotto the dark fraction fell from 21.5% to 5.0%. These numbers flag tonal changes for visual review. They do not rate image quality.

The short film uses 900 simulated frames at 60 Hz after a one-second lead-in for each camera. Each shot lasts five seconds. The audio is the simulator’s CC0 *River falls* field recording by Tom_Kaszuba, mixed closer during the middle shot. The file plays at 60 fps regardless of the GPU time recorded below.

### GPU cost

Native Dawn on an RTX 4090, NVIDIA 580.196.07, Ultra, Hidden Sanctuary. After 24 warm-up frames, 200 advancing frames alternated 0%, 100%, 100%, 0% in groups of four. The same renderer kept its meshes and resources. GPU timestamps span the first to last pass of each frame. Other workloads were active. Treat the differences as single-run estimates. The figures exclude browser presentation, CPU work, shader startup and encoding.

| Resolution | Light detail 0% | Light detail 100% | Added median time | Finish pass at 100% |
| --- | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 12.98 ms | 13.24 ms | 0.26 ms | 0.33 ms |
| 3840 × 2160 | 40.83 ms | 41.42 ms | 0.59 ms | 1.25 ms |

The two most expensive pass groups at native 4K took 12.29 ms for the combined reflected scene and 12.45 ms for the falls and leaf edges. For a 60 Hz display, start at 1080p and check the Monitor. For a still, try Photo at 4K, Frozen, 8 samples. Try 1/60 s with moving water. Keep the frozen exposure as a reference for texture lost to motion. The supplied 4K frames use native Ultra rendering without offline accumulation.

### How fast are the new views?

A second run used the three showcase cameras, Ultra and 100% light. Each row gives the median GPU time followed by the 95th percentile in milliseconds. After 60 warm-up frames, each camera advanced for 300 frames at a simulation step of 1/60 second. The runs shared the machine with other work. Compare the views within this table cautiously. The separate alternating test above isolates the cost of the new lighting better.

| View | 1920 × 1080 | 2560 × 1440 | 3840 × 2160 |
| --- | ---: | ---: | ---: |
| Water level | 22.61 / 32.51 | 28.67 / 39.52 | 49.87 / 59.64 |
| In the spray | 20.87 / 31.13 | 27.00 / 35.98 | 45.32 / 56.10 |
| Copper dusk | 23.72 / 33.75 | 30.34 / 37.36 | 43.61 / 53.02 |

Start at 1080p for a 30 fps target. If your machine has enough headroom, try 1440p and check the slow frames in Monitor. None of these views held the 16.7 ms GPU budget for 60 fps in this run. At 4K, try lowering the pool reflection quality before giving up the extra lighting on the banks.

### Make a print

Settle the scene, then press **Shift+P**. Choose **Ultra**, **8K**, **Large**, **Path tracing**, **32 samples** and **6 indirect bounces**. The path tracing controls apply to the pool. At 16∶9 this takes four interleaved layers of 32 samples each. Keep the original PNG if you want to reload it through **Open**. The embedded scene stores the camera and settings. Cinematic options live on the device, so check them after loading.

### Remaining visual limits

* The new contact shadows and reflected colour can change as nearby objects leave the frame. Look along a wet bank while panning.
* The **In the spray** composition switches off the side jets. Turning them up in this close view can still show a dark strip where a jet crosses the pool.
* Some overhangs have angular outlines. The rock relief is estimated from colour. Its shoreline taper uses the nominal water level, which can differ from the visible surface during a flood or tide.

### Six views at two seconds

Each pair uses the same camera, simulation time and Ultra geometry. Choose a picture to see the detail at 1536 × 864. Light detail is the only control changed between columns.

| Camera | 0% | 100% |
| --- | --- | --- |
| Water level | ![Water level at 0%](cinematic/light/water-level-before.webp) | ![Water level at 100%](cinematic/light/water-level-after.webp) |
| In the spray | ![In the spray at 0%](cinematic/light/in-the-spray-before.webp) | ![In the spray at 100%](cinematic/light/in-the-spray-after.webp) |
| Copper dusk | ![Copper dusk at 0%](cinematic/light/copper-dusk-before.webp) | ![Copper dusk at 100%](cinematic/light/copper-dusk-after.webp) |
| Split rock | ![Split rock at 0%](cinematic/light/split-rock-before.webp) | ![Split rock at 100%](cinematic/light/split-rock-after.webp) |
| Fern canopy | ![Fern canopy at 0%](cinematic/light/fern-canopy-before.webp) | ![Fern canopy at 100%](cinematic/light/fern-canopy-after.webp) |
| Falling silk | ![Falling silk at 0%](cinematic/light/falling-silk-before.webp) | ![Falling silk at 100%](cinematic/light/falling-silk-after.webp) |

### Gallery and detail crops

<details>
<summary>Seven more matched gallery views, including the Retro control</summary>

| Gallery scene | Earlier Cinematic | Light detail at 100% |
| --- | --- | --- |
| Ember Grotto | ![Ember Grotto before](cinematic/light/ember-before.webp) | ![Ember Grotto after](cinematic/light/ember-after.webp) |
| Jade Monsoon | ![Jade Monsoon before](cinematic/light/jade-before.webp) | ![Jade Monsoon after](cinematic/light/jade-after.webp) |
| Miners Falls | ![Miners Falls before](cinematic/light/miners-before.webp) | ![Miners Falls after](cinematic/light/miners-after.webp) |
| Fernwater Falls | ![Fernwater Falls before](cinematic/light/fernwater-before.webp) | ![Fernwater Falls after](cinematic/light/fernwater-after.webp) |
| Grand Canyon · The Lost Spillway | ![Grand Canyon · The Lost Spillway before](cinematic/light/canyon-before.webp) | ![Grand Canyon · The Lost Spillway after](cinematic/light/canyon-after.webp) |
| Moss on the Spillway | ![Moss on the Spillway before](cinematic/light/spillway-before.webp) | ![Moss on the Spillway after](cinematic/light/spillway-after.webp) |
| Emerald Falls · Retro | ![Emerald Falls · Retro before](cinematic/light/retro-before.webp) | ![Emerald Falls · Retro after](cinematic/light/retro-after.webp) |

</details>

<details>
<summary>Three prints and four crops from Photo mode</summary>

These previews were reduced from 7680 × 4320 to 1920 × 1080. The crops below them retain the original pixel scale.

| Water level | In the spray | Copper dusk |
| --- | --- | --- |
| ![Low camera](cinematic/light/water-level-print.webp) | ![Foam and spray](cinematic/light/in-the-spray-print.webp) | ![Sunset](cinematic/light/copper-dusk-print.webp) |

| Wet bank | Water threads |
| --- | --- |
| ![Leaves and wet stone](cinematic/light/bank.webp) | ![Falling sheet](cinematic/light/ribbons.webp) |
| **Spray** | **Dusk reflection** |
| ![Mist at impact](cinematic/light/impact.webp) | ![Reflected light](cinematic/light/reflection.webp) |

</details>

<details>
<summary>Two seconds of Water level in motion</summary>

![Water level during the first shot of the film](cinematic/light/water-level-motion.webp)

</details>

### Repeat the matched views

Set CASCADE_DAWN to a local Dawn Node binding. ImageMagick supplies the decoded texture layers. Results go into the two review directories under .cache.

```sh
node tests/gallery-native.mjs --cinematic --light=0 --width=1536 --frames=6 --quality=Ultra --indices=0,25,4,523,11,2,127,193,434 --tag=original
node tests/gallery-native.mjs --cinematic --light=100 --width=1536 --frames=6 --quality=Ultra --indices=0,25,4,523,11,2,127,193,434 --tag=light
```

## Where the next work pays off

These are experiments for a future branch. Each has a shot that can disprove the improvement.

1. **Stabilize the camera in motion.** Start with a slow orbit through overlapping ferns. Record previous and current clip positions for opaque rock and foliage, including wind displacement. Reproject those surfaces and reject history at depth breaks, cuts and changes in resolution. Keep spray, changing specular highlights and transparent water responsive with a separate mask. Test a hard cut from a sunlit cliff into Ember Grotto for trails. The existing spatial pass in reconstruction.ts gives a useful baseline. [AMD’s temporal reconstruction guide](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-temporal/) explains why moving and transparent surfaces need separate treatment.
2. **Give the crest, falling sheet, mist and pool one visible history.** Track an individual surge from lip to landing. Use the impact time and position to transfer a parcel’s air content into the foam grid and the mist emission. Let the foam stretch and drain downstream. A short pulse followed by a complete shutoff should leave a delayed burst at the bottom, then residual foam. Inspect the existing release clocks, foam-state.wgsl and mist.wgsl before adding state. [Pixar’s whitewater production notes](https://graphics.pixar.com/library/Whitewater/paper.pdf) discuss flow-driven foam and separate mist.
3. **Replace inferred grain with measured relief.** At Split rock, compare matched albedo, normal, roughness and height maps against the current colour-derived microrelief. Scale them in metres. Check that pigment changes cast no false bumps, polished faces broaden at distance, and shadows agree with displaced silhouettes. [Filament’s material reference](https://google.github.io/filament/Materials.html) describes filtering specular response as the normal varies within a pixel.
4. **Make reflected colour survive a pan.** Move the bright sheet just outside the frame while watching the wet bank. The new contact effect sees only the current depth buffer. Prototype a sparse local irradiance field near the basin with visibility weights, using the existing light grid and probe code as starting points. Reject it if light leaks through thin rock. [NVIDIA’s irradiance field paper](https://research.nvidia.com/publication/2019-05_dynamic-diffuse-global-illumination-ray-traced-irradiance-fields) provides a reference for visibility-aware interpolation.
5. **Spend the 4K budget where the eye sees it.** Separate opaque reflection, water and foliage timing. Try a lower-resolution mirror with full-resolution water normals, then compare motion at the bank and small reflected leaves. Measure the slowest one percent of frames on a fixed 30-second path. Test a high-contrast pan for lost highlights before accepting the savings.

The current screen-space shading borrows the idea of rejecting distant foreground samples from [Intel’s XeGTAO discussion](https://github.com/GameTechDev/XeGTAO/blob/master/README.md). Its eight-direction estimator is specific to this renderer. The SDR shoulder scales the channels together in bright light. [Khronos’s discussion of highlight headroom](https://www.khronos.org/news/press/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-products) gives useful background. The simulator retains its own print curves.
