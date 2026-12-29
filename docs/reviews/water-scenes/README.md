# Three waterfall openings

**First frame, same river** · *We made the river sit perfectly still for the class photo.*

[![A white curtain of water spills between mossy boulders into a turquoise pool](../../postcards/sanctuary.webp)](https://thewaterfall.co/#p=cwmo43)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Full size](../../postcards/sanctuary.webp)

Use the paired captures below for a controlled comparison. Focus on the edge of the falling sheet, then the patch where it hits the pool.

[000-before.webp](000-before.webp) · [000-tuned.webp](000-tuned.webp)

Each pair uses the same camera, seed and first frame at 1/30 s. These are
the app's native WebGPU renders on Dawn with Vulkan llvmpipe, saved as WebP
at quality 90. The left column is release-next7 at `da5f1e226`. The right
column changes the preset values only.

| Before | After |
| --- | --- |
| ![Hidden Sanctuary before](000-before.webp) | ![Hidden Sanctuary after](000-tuned.webp) |
| ![Niagara before](135-before.webp) | ![Niagara after](135-tuned.webp) |
| ![Victoria before](136-before.webp) | ![Victoria after](136-tuned.webp) |

* **Hidden Sanctuary** keeps the small side stream distinct. Less spray
  and stronger shading reveal rock through the thin edges. Edited links
  that left out the old spray setting still open at 129%.
* **Niagara** keeps a broad green roll at the brink. More water between
  the pushes softens the repeated scallops down the face.
* **Victoria** uses the Billows recipe. Light comes through separate
  streams and the gaps between them stay visible against the cliff.

To reproduce with a local Dawn binding, set `CASCADE_DAWN` as in
[Gallery review](../../GALLERY-REVIEW.md) and run the following on each
revision with a distinct tag.

```sh
node tests/gallery-native.mjs --indices=0,135,136 --width=960 --quality=High --frames=1 --tag=tuned
```

These stills show the opening view. They do not measure motion or mobile
frame time.

---

[↑ reviews](../README.md) · [Postcards](../../postcards/README.md) · [WaterfallSim](../../../README.md)
