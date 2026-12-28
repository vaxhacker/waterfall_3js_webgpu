# Scene clipping review

Set `CASCADE_DAWN` as described in [Gallery review](../GALLERY-REVIEW.md). Run the following command to inspect two scenes at three times.

```sh
node tests/scene-clipping.mjs --indices=177,182 --frames=1,46,121 --tag=falls
```

Omit `--indices` to scan all presets. Use `--camera-only` to check solid geometry without Dawn. Frame numbers start at 1 at 30 Hz. The default quality is High.

Read `.cache/clipping-falls.json` once `complete` is true. The lens test checks the near plane. The water probe checks wet samples against solid meshes from two directions. It counts sustained crossings and returns after air. Depth is projected in metres. A crossing in at least three lanes needs review if it covers more than 2% of wet samples or reaches deeper than 30 cm. Landings on boulders can end inside the rock without a warning.

To check the small left cascade in Hidden Sanctuary and the landings in First Snow and Where the Pennies Went, run

```sh
node tests/scene-clipping.mjs --indices=0,3,369 --quality=Ultra --cinematic --frames=1,46,121 --tag=landings --strict
```

Use `--cinematic` to sample the full Cinematic geometry budget, including the denser sheet on Ultra. The GPU suite runs this check for all three scenes. With `--strict`, the command exits with an error when a scene needs review or a requested frame has no wet samples. Camera-only runs check just the lens.

A curtain can turn across a shelf and stay outside the rock. Within 3.4 m of the pool, `sideways` measures sustained horizontal travel within a vertical span of 22 cm. Two overlapping stretches of the same wet lane must both cover that distance. The report flags three or more lanes over 60 cm as `runs sideways`. On coarse grids two lanes suffice if they span at least 4% of the grid. It skips slides, side streams, dry gaps and the last 22 cm above the pool.

The native scan uses the scene shader to position solids, including the skiff, line, lantern and wheel, at each sampled time. It applies the world warp to both solids and water and compares the water with the local resting pool height. The CPU-only camera scan sees untransformed meshes.

Inspect flagged views in motion, especially the crest and landing. Some contact is intentional. Missing water samples are inconclusive. The probe does not cover spray or lighting.

## Hidden Sanctuary’s left cascade

Follow the thin cascade between the ferns and the main fall. Its outer edge used to pass through the upper bank and come back into view lower down. Setting **Gather side jets** to 9% moves the small streams inward while keeping the camera and rock formations fixed. To compare the old path, set the control to 0%.

The close-ups plot samples from the left stream at frame 46 in Ultra with Cinematic geometry. Cyan shows visible water. Orange marks samples at least 8 cm inside the rock by the two-ray test. The horizontal rows show the sampling grid. The full-color views use the same scene time on High with compact textures.

| Before · 0% | After · 9% |
| --- | --- |
| ![Orange samples along the left bank](sanctuary-bank-before.png) | ![The cascade clears the rock](sanctuary-bank-after.png) |
| ![Desktop view with the small cascade against the bank](sanctuary-896-before.webp) | ![Desktop view with the small cascade farther inward](sanctuary-896-after.webp) |
| ![Portrait framing before the adjustment](sanctuary-384-before.webp) | ![Portrait framing with the same camera after the adjustment](sanctuary-384-after.webp) |

## A folded pool

Hidden Sanctuary at 640 × 360, High, frame 1, Gorge, Origami, amplitude 1.1, frequency 0.59 and rate 0. The foreground hides much of the contact. Use the native clipping test to measure the water behind it.

| Flat cutoff | Local cutoff |
| --- | --- |
| ![Before the fix](fold-before.webp) | ![After the fix](fold-after.webp) |
