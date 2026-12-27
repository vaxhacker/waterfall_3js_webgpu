# Scene clipping review

Set `CASCADE_DAWN` as described in [Gallery review](../GALLERY-REVIEW.md). Run the following command to inspect two scenes at three times.

```sh
node tests/scene-clipping.mjs --indices=177,182 --frames=1,46,121 --tag=falls
```

Omit `--indices` to scan all presets. Use `--camera-only` to check solid geometry without Dawn. Frame numbers start at 1 at 30 Hz. The default quality is High.

Read `.cache/clipping-falls.json` once `complete` is true. The lens test checks the near plane. The water probe checks wet samples against solid meshes from two directions. It counts sustained crossings and returns after air. Depth is projected in metres.

The native scan uses the scene shader to position solids, including the skiff, line, lantern and wheel, at each sampled time. It applies the world warp to both solids and water and compares the water with the local resting pool height. The CPU-only camera scan sees untransformed meshes.

Inspect flagged views in motion, especially the crest and landing. Some contact is intentional. Missing water samples are inconclusive. The probe does not cover spray or lighting.

## A folded pool

Hidden Sanctuary at 640 × 360, High, frame 1, Gorge, Origami, amplitude 1.1, frequency 0.59 and rate 0. The foreground hides much of the contact. Use the native clipping test to measure the water behind it.

| Flat cutoff | Local cutoff |
| --- | --- |
| ![Before the fix](fold-before.webp) | ![After the fix](fold-after.webp) |
