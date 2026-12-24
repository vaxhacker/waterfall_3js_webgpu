# Testing and measuring

[The short list of commands](GUIDE.md#verification) · [Timing commands](PERFORMANCE.md#reproducing-the-study) · [Scene numbers](CATALOG.md#scenes)

`npm test` needs only Node. Everything on this page needs something more: Google Chrome, a graphics driver, or a lot of time. Results go to `.cache/`, which git ignores.

| Question | Command |
| --- | --- |
| Do the shaders draw the right pixels? | `CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache npm run test:gpu` |
| Does the app work in Chrome? | `npm run test:browser`, or one part of it from the lists below |
| What does a scene look like? | [Review the scene library](#review-the-scene-library) |
| Did a change to the renderer change the picture? | [Compare two versions](#compare-two-versions) |
| How loud are the scenes? | [Measure the sound](#measure-the-sound) |

## After changing a scene or a tour

`npm run catalog` rewrites the scene and tour lists in the documentation. `npm run catalog -- --check` says whether they are current. [`npm run pictures`](PERFORMANCE.md) redraws the library pictures that are out of date and needs Chrome and a graphics card.

## Drivers and materials

`CASCADE_DAWN` is the path of a local [Dawn](https://dawn.googlesource.com/dawn) Node binding that fits your Node version. `CASCADE_MAPS` is a folder with the materials decoded to 2048 × 2048 raw RGBA, one `<name>.rgba` per layer. Tests that need Dawn are skipped when `CASCADE_DAWN` is not set. `npm run test:gpu` stops with a message instead, and runs each file in its own process so the driver frees its memory in between. On a software driver set `LP_NUM_THREADS=2` to keep the machine usable.

This makes the materials with ImageMagick:

```sh
export CASCADE_MAPS=.cache/maps
mkdir -p "$CASCADE_MAPS"
for layer in diff nor_gl arm rock_face_02 rock_face_02-n rock_moss_set_01 rock_moss_set_01-n \
  fern_02 shrub_02 shrub_03 canopy-0 canopy-1 earth sky0 sky1 sky2 sky3 sky4 sky5 \
  jovian-0 jovian-1 mars-map-0 mars-map-1 atmosphere
do
  convert "src/materials/$layer.webp" -resize '2048x2048!' -depth 8 "rgba:$CASCADE_MAPS/$layer.rgba"
done
```

## One part of the browser test

Add the option to `npm run test:browser --`. The [selector](../build/test-selection.mjs) refuses combinations that would hide one another.

| Option | What it checks |
| --- | --- |
| `--startup` | Cold start, an update and restoring the session |
| `--switch` | Scene changes with the hosted and the offline terrain worker. Add `--opening` to compare the two ways of preparing the first frame. |
| `--smoke-only --crossfader` | The A/B mix |
| `--smoke-only --capture` | Recording, replay, animated export and Probe |
| `--smoke-only --color` | The color window |
| `--audio` | Web Audio and the sound of the water |
| `--audio-soak --seconds=320 --steady='Into K-Space'` | Missed sound over minutes. Add `--background --two-cores --reported-cpus=8` for a machine with little processor time to spare. |
| `--window-performance` | The cost of stacked windows |

A failure that Chrome alone cannot show needs real hardware: sound through an actual output, microphones, phones, HDR screens and frame rates.

## Compare two versions

Keep the other version in its own folder with its own `node_modules`. The [pair test](../tests/render-pairs.mjs) draws the same frames with both, swaps which one goes first, and compares every texture as well as the time. The numbers after the path are scenes, counted from zero.

```sh
node tests/render-pairs.mjs ../before 0 136
WIDTH=768 WARMUP=2 FRAMES=7 TIMESTAMPS=1 node tests/render-pairs.mjs ../before 0
PATCH='{"quality":"Ultra"}' node tests/render-pairs.mjs ../before 0
PHOTO=1 WIDTH=384 node tests/render-pairs.mjs ../before 0
```

These draw one version against its own variations:

```sh
node tests/gallery-native.mjs --compare-ice --width=640 --quality=Ultra --tag=glacier
node tests/gallery-native.mjs --compare-scans --tag=visibility
node tests/gallery-native.mjs --low-study --profile=Battery --bank-cost --tag=battery
node tests/sphere-motion.mjs --all
```

`--compare-ice` takes 18 pictures of *Sundog Passage* and belongs after an edit to bank shading, material scale, ice or the camera. `--compare-scans` checks that skipping hidden rock changes no pixels. `--low-study` times eight scenes with a device profile, `Ultra-light`, `Battery` or `Laptop`. `sphere-motion` follows the hanging liquids. Give it the path of another version to draw both.

## Measure the sound

```sh
npm run play -- --test --background --balance --library --listen
npm run play -- --test --background --balance --sound-tours --full --listen
npm run play -- --test --background --balance --sound-patches --listen
node tests/studio-levels.mjs
```

The first three play every scene, tour and sound preset in Chrome without a sound device and save a WAV file each. The last reads the loudness of the recordings with FFmpeg. Append `--scenes=3` for one scene or `--tour="Dub at Low Water"` for one tour. Add `--long-listen` to the scene run for longer takes at 48 kHz, and give `studio-levels` the same option afterwards. Use `--resume` only after an interruption: a recording with the same name can be from older settings.

## Review the scene library

There are two ways to review the pictures. The [browser test](../tests/quality.mjs) runs the app in Chrome, including screen size, display configuration and real image decoding. The [offscreen test](../tests/gallery-native.mjs) runs WebGPU locally to compare frames at a known simulation time. Neither writes pictures into the app. The library, tour previews and hover view render in the browser from current settings.

### Start with a few shots

Start the app with `npm run dev`. Open the library, look at the current card, then move to an adjacent one. Check the first image after **Load**, hold the preview to watch water move and try **Morph to** from a very different scene. The first view should show the subject even before a particle effect fills in. Orbit to each side and look for daylight under the land, plants hovering over the water or a straight cut through the toes of the waterfall.

For a repeatable capture, the existing Playwright suite can use a local Chrome installation.

```sh
npm run play -- --test --background --quality --small --scenes=0,363,369
```

The test arguments use **zero-based** indices. Subtract one from the number in [the catalog](CATALOG.md). Scripts also write the scene title. Use that title to identify scenes across releases.

### A complete pass

The native test uses the project’s existing esbuild installation. List mode needs no graphics device. This example checks that the eight variation pads can be applied to all starting settings.

```sh
node tests/gallery-native.mjs --list --indices=all --variations=base,v0,v1,v2,v3,v4,v5,v6,v7
```

To render, set `CASCADE_DAWN` as [above](#drivers-and-materials).

```sh
node tests/gallery-native.mjs --indices=all --quality=High --tag=opening
node tests/gallery-native.mjs --indices=374 --variations=base,orbitLens:0,orbitHold:0,orbitTurn:40 --tag=glass
node tests/gallery-native.mjs --indices=0-4 --width=384 --variations=base,macro1:0,macro1:100,v0,v1 --tag=faders
```

Each tag selects a separate folder under `.cache/review-`. A PNG and a small JSON record identify the camera, elapsed water time, variation, brightness and the difference from the first selected variation. The first frame advances one 30 Hz display interval. Use `--frames=30` for one second of playback, `--panel=0.2` to shift the composition for an open panel, or `--width=1280` to examine materials. Use a width divisible by 64 so each row satisfies the WebGPU copy alignment.

A run loads the full texture array and the 8K sky before the first image. It follows the same 120 Hz physics and control clocks, feedback connections, camera, wave solver and render passes as the app. Material decoding and resampling, the display surface and timing differ from the browser. There is no external music, user input, browser compositing or HDR display in this test. A still cannot tell whether a transition stutters. [Timing and browser tests](PERFORMANCE.md) cover those separately.

### Compare the video filters

Use the same camera and fixed first frame for each format. The following example covers a daylight waterfall and a dark neon landscape. The first image in each series is the reference without a filter. A full-strength format here affects the display only. File encoding is a separate choice.

```sh
node tests/gallery-native.mjs --indices=0,441 --width=640 --quality=High --tag=formats --variations=filter:None,filter:JPEG,filter:GIF,filter:Interlaced,filter:BBS-ANSI,filter:CRT,filter:Game-Boy,filter:VHS,filter:Halftone,filter:DOS,filter:VGA
node tests/video-filters.test.mjs
```

Set `CASCADE_DAWN` as above for both commands to include the GPU chart. The chart compares 2,048 samples per mode at zero, 35% and full strength, varies block size and advances time. It checks the palette limits, bypass and mix, and verifies that a stationary input stays still except in Interlaced and VHS.

### Read the evidence

- Inspect both very dark frames and large white patches. A dark window can be intentional and a bright plunge can contain detailed layers. The statistics help locate candidates for a closer look.
- For an edited fader, check whether it needs a live source, water contact, elapsed time or a new note. Some changes affect the sound alone. Compare at the same time before changing the recipe.
- Check the actual settings, pin the suspicious point in [Probe](PROBE.md) and retry with shadows, reflection and depth of field separately. Prefer a repair to the shared model when the failure occurs on more than one bank.
- Recheck revised shots from a cold start, then with the tour’s own timing and movements. Keep authored exceptions legible through the normal controls.
