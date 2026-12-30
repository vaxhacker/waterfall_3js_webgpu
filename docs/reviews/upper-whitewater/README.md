# Upper Whitewater Falls

Follow the stream between the trees and over the first ledge. In 1.25.0 a wall of rock hid that drop. The solid mesh inside the cliff extended above its last sample and through the water. Sampling the undercut up to the stream bed keeps the wall inside the cliff. As the water leaves the ledge, its surface now clears the edge.

The pairs use the same camera, terrain seed, flow and simulation time. These are native WebGPU frames at High quality, eight frames into playback at 30 fps. The portrait view uses the opening camera at 448 × 896. The detail below uses a closer camera aimed at the lip.

| 1.25.0 | Corrected |
| --- | --- |
| ![The upper channel ends above a bare wall](desktop-before.webp) | ![Water drops from the channel to the first shelf](desktop-after.webp) |
| ![The wall hides the first drop in close-up](lip-before.webp) | ![The sheet clears the undercut and lands on the shelf](lip-after.webp) |
| ![The second tour angle shows a break in the stream](side-before.webp) | ![The first drop joins the lower cascades in the second tour angle](side-after.webp) |
| ![The shelf appears to be the source in portrait](phone-before.webp) | ![Water flows from the top in portrait](phone-after.webp) |

The geometry test in `tests/lake-cliff.test.mjs` checks both mesh resolutions. The WebGPU test in `tests/rock-slide-pictures.test.mjs` draws the same view with and without the moving sheet and checks water coverage across the lip.
