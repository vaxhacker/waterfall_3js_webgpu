# Skógafoss at pool contact

[Watch the comparison video](impact-comparison.mp4) · [Alternate the two builds at the same instant](impact-switch.webp)

Look at the foam beside the rock on the left. The change is subtle at
normal speed. The video replays the same push at quarter speed starting
at 2.4 seconds. At 7.2 seconds it switches between builds in a 2× close-up
of the pool, 408 ms after contact.

The upper views use matching crops of the app output. The lower view
shows where the pixels differ, with contrast increased 4× for visibility.
It is the mean absolute difference of the three 8-bit RGB channels,
multiplied by four and capped at 255. Darker areas changed less.
The same-instant WebP alternates the original crops once a second
without increasing contrast.

![Quarter-speed replay with the difference below](impact-motion.webp)

Both builds use the same camera and simulation clock. All seven frames
before contact matched exactly. In the 29 frames after contact, 96.7%
of pixels with an average absolute channel difference of at least 10
out of 255 were in the lower third of the view. The largest number of
such pixels occurred 475 ms after contact.

## Still frames

One manual push lands to the left of the waterfall's center. Follow the
white crest below the falling sheet, then the foam in the foreground.
Each row compares the same instant in two builds. The original scene
already has whitewater.

| After contact | Before · `bf9d32370` | After · `2ddcd8bc3` |
| --- | --- | --- |
| 175 ms | ![Original pool at 175 ms](181-114-before.webp) | ![Pool with the new impact at 175 ms](181-114-after.webp) |
| 408 ms | ![Original pool at 408 ms](181-121-before.webp) | ![Pool with the new impact at 408 ms](181-121-after.webp) |
| 742 ms | ![Original pool at 742 ms](181-131-before.webp) | ![Pool with the new impact at 742 ms](181-131-after.webp) |

The [frame 25 ms before contact](181-108.webp) was pixel-identical across
builds. At 408 ms, 24,735 of 331,776 pixels differed by at least 10 levels
when averaging absolute differences across the three 8-bit RGB channels.
That includes both the pool and the spray. This check cannot separate
their contributions.

## Capture details

- Skógafoss (preset 181), High detail, compact 512-pixel materials, 768 × 432.
- Send `sim.sendSurge(-0.55, 1.5, settings)` before the first tick.
  The contact occurred 3.625 s into the simulation.
- Aim at (−1.34, 0.62, −0.80) with radius 4.45, yaw −29°, pitch 11° and
  a 42° field of view. The corresponding frames have identical camera
  positions and viewing directions.
- Run the simulation at 30 frames per second with four physics ticks
  per frame. Capture every frame from 102 through 137 for the replay.
  For the original stills, draw frames 108, 114, 121 and 131. The wave
  grid and rock contacts advance between exposures.
- Read the app's WebGPU output with the native gallery harness on Dawn
  and Vulkan llvmpipe. The stills and the same-instant WebP
  preserve the RGB values of the captured pixels. The slow-motion WebP
  and MP4 are compressed previews. The software renderer provides no
  hardware frame-time measurement.
