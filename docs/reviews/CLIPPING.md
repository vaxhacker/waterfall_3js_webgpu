# Scene clipping review

Set `CASCADE_DAWN` as described in [Gallery review](../GALLERY-REVIEW.md). Run the following command to inspect two scenes at three times.

```sh
node tests/scene-clipping.mjs --indices=177,182 --frames=1,46,121 --tag=falls
```

Omit `--indices` to scan all presets. Use `--camera-only` to check solid geometry without Dawn. Frame numbers start at 1 at 30 Hz. The default quality is High.

Read `.cache/clipping-falls.json` once `complete` is true. The lens test checks the near plane. The water probe checks wet samples against solid meshes from two directions. It counts sustained crossings and returns after air. Depth is projected in metres.

The native scan uses the scene shader to position the skiff, line, lantern and wheel at each sampled time. Use it to check near-plane cuts around these moving objects. The CPU-only camera scan sees their untransformed meshes.

Inspect flagged views in motion, especially the crest and landing. Some contact is intentional. Missing water samples are inconclusive. The probe does not cover world warps, spray or lighting.
