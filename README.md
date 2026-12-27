# WaterfallSim graphics comparisons

The left and right images in each pull request come from separate trees on the same NVIDIA GeForce RTX 4090. Each before image uses main 4a6fea54b. Each after image uses just the change under review. The narrow images use a 384 × 832 render target on that same card. This is a test of aspect ratio and pixel footprint, with no mobile GPU or browser UI in the capture.

| Files | After | Scene | Frame |
| --- | --- | --- | --- |
| foam | 5d2f6c80c | Hidden Sanctuary, close view | 35, six ticks per frame |
| mist | 46ee643e6 | Skógafoss, isolated veil | 65, eight ticks per frame |
| lake | 676c4cae6 | Spray Falls, lowered camera | 32, six ticks per frame |
| floor | 75321a793 | After the Test Card, level bed and closed drains | 64, eight ticks per frame |
| pool | 75321a793 | Sky Left on the Floor | 56, eight ticks per frame |

Native Dawn with Vulkan on Vast, driver 615.71.09 and Node 24.22.2. High quality, 24 decoded atlas layers, no extra streamed materials. The captures use tests/render-pairs.mjs with a fixed camera, adjustable height and a readback of the output texture. PNG encoding preserves RGB. The original paired timing harness alternates render order. Absolute timings vary with other tests on the host. Treat them as checks for large changes.

## Replay

Use adjacent base and candidate directories. Supply CASCADE_DAWN and CASCADE_MAPS as for the native tests. Copy graphics-review.mjs into the candidate tests directory and run these commands from the candidate root. Repeat with WIDTH=384 and HEIGHT=832. The output is packed 8-bit RGBA, one pair per named frame. The foam comparison uses the files ending in -35-before and -35-after. The other comparisons use the final frame.

```sh
mkdir -p ../out
export WIDTH=960 HEIGHT=540 TIMESTAMPS=1
TITLE=foam WARMUP=28 FRAMES=19 STEP=6 SERIES=1 PATCH='{"frameRadius":1.85,"framePitch":68,"frameY":0.05,"frameZ":0.05,"foamCell":10,"foamFilm":1,"foamDrift":2.2,"foamCurl":1.3,"aperture":0,"focus":1.85,"grain":0,"aa":false}' node tests/graphics-review.mjs ../base 0
TITLE=mist WARMUP=8 FRAMES=57 STEP=8 SHUTOFF=1 PATCH='{"realPlume":0.16,"realVeil":2,"aperture":0,"bowVeil":0,"frameRadius":8.5,"frameY":2.6}' node tests/graphics-review.mjs ../base 130
TITLE=lake WARMUP=8 FRAMES=24 STEP=6 PATCH='{"framePitch":21,"frameY":0.16,"frameZ":0.4,"frameYaw":-38}' node tests/graphics-review.mjs ../base 445
TITLE=floor WARMUP=8 FRAMES=56 STEP=8 PATCH='{"floorRelief":0,"floorDrain":0}' node tests/graphics-review.mjs ../base 259
TITLE=pool WARMUP=8 FRAMES=48 STEP=8 node tests/graphics-review.mjs ../base 392
```

The shutoff sets flow to zero just before frame 6. At frame 65 the water has advanced 480 ticks, four simulation seconds. For a control pair, set CANDIDATE=../base. Two runs of the unmodified renderer can differ slightly.

## Bubble filtering study

Copy foam-study.mjs to tests on the foam branch and run node --test tests/foam-study.mjs with the same native binding. Each width samples 128 × 128 centres and eight phase times. The shader compares an undeformed pixel filter and a filter using a 4 per second cross-current gradient against a uniform 6 × 6 subpixel integration. The two comparisons share one subpixel reference. The synthetic field varies locally around the same central velocity. It isolates the moving cell pattern from illumination and the rest of the scene.

foam-errors.jsonl gives the root mean square errors for coverage, scattering, rim and gleam in that order. Width is in metres and the bubble diameter is 19 mm. These measurements do not describe every flow or a human perceptual threshold.
