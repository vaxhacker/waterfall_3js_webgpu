# Boiling impact comparison

Both frames show Hidden Sanctuary with 75% of the falling water evaporating. Compare the width and location of the white strip of disturbed water below the remaining threads.

| Before | After |
| --- | --- |
| ![Previous landing](before.png) | ![Aligned landing](after.png) |

The base was `bf9d32370898a064c475ef5dc43ba21775060f7f`. The new head was `d4a8ea9a3e0d0e6f9f9476193b25e01fb8a27856`. Both used the same native Dawn renderer on Mesa Vulkan (software), at 640 × 360 with the High preset and two frames of simulation. No screenshot editing was applied.

```sh
node tests/gallery-native.mjs --width=640 --indices=0 --variations=base,boilAway:0.75,boilAway:1 --frames=2 --quality=High --tag=boil
```

The 75% frames differ in 30,114 pixels. The control frames at zero and complete evaporation are pixel-identical across the two commits. The numerical tests also check 25% and 99%, including the dye speed, force and projected speed.
