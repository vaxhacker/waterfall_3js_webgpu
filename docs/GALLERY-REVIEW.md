# Reviewing a scene library

[Open the gallery](https://thewaterfall.co/) · [Scene numbers](CATALOG.md#scenes) · [Review history](reviews/JURY.md)

There are two ways to review the pictures. The [browser test](../tests/quality.mjs) runs the app in Chrome, including screen size, display configuration and real image decoding. The [offscreen test](../tests/gallery-native.mjs) runs WebGPU locally to compare frames at a known simulation time. Neither writes pictures into the app. The library, tour previews and hover view render in the browser from current settings.

## Start with a few shots

Start the app with `npm run dev`. Open the library, look at the current card, then move to an adjacent one. Check the first image after **Load**, hold the preview to watch water move and try **Morph to** from a very different scene. The first view should show the subject even before a particle effect fills in. Orbit to each side and look for daylight under the land, plants hovering over the water or a straight cut through the toes of the waterfall.

For a repeatable capture, the existing Playwright suite can use a local Chrome installation.

```sh
npm run play -- --test --background --quality --small --scenes=0,363,369
```

The test arguments use **zero-based** indices. Subtract one from the number in [the catalog](CATALOG.md). Scripts also write the scene title. Use that title to identify scenes across releases.

## Check for stationary bands

A single frame can hide a stripe that hangs in the same place for the whole drop. After changing falling water or lake contact, use a short sequence. These examples need the native binding described below.

```sh
node tests/gallery-native.mjs --fall-motion --indices=0 --width=768 --tag=opening-day
node tests/gallery-native.mjs --fall-motion --indices=0 --width=384 --height=832 --tag=opening-phone
node tests/gallery-native.mjs --fall-motion --indices=0 --width=384 --height=832 --box=.33,.21,.47,.64 --lean=.08 --tag=slit
node tests/gallery-native.mjs --fall-motion --scene="Fault Line" --width=768 --box=.26,.89,.57,.97 --tilt=-.17 --tag=basin
```

Each run fixes the camera, disables film grain and lets five frames settle. It samples 36 frames at 30 fps unless you set `--frames`. Open the first, middle and last images together, for example `.cache/review-opening-day/000-first.png`, `000-middle.png` and `000.png`. Repeat with a new tag after the change. Match the title, settings, device, renderer, resolution, camera and frame count on both sides. Check the scene name if the catalog changed.

The default box covers the middle of Hidden Sanctuary. Choose a different area with `--box=left,top,right,bottom` in fractions of the image. For a lake seam put the box across the point of contact. Keep banks and the sky out of the box.

Read `picture.bands` in the adjacent JSON file. The numbers use brightness from 0 to 255.

Follow a thin diagonal line with `--lean`. This shifts the bottom of the measurement box by a fraction of the frame width. The example moves it about 31 pixels to the right. Negative values move left. The report records that distance in pixels as `shiftX`. The saved pictures and full-frame comparison stay unchanged.

For a sloping waterline use `--tilt` instead. The right edge moves vertically by a fraction of the image height. A negative value moves it up. The basin example uses the 768 × 432 crop from Fault Line in 1.15.0. Use the title to restore its saved camera and molten lake. The old bookmark opens Caldera and index 61 now selects The Great Red Spot. Find the crease in your own shot first and adjust the box and angle for that camera. The JSON records the actual offsets in pixels as `shiftX` and `shiftY`.

- `columnDip` measures the darkest narrow slit relative to the lighter water on both sides. `rowDip` looks for a dark horizontal cut. The shoulders lie a tenth of the box width or height away. Check the same box and lean before and after a change.
- `columnRms` measures persistent vertical stripes. `rowRms` measures horizontal bands. They measure local contrast after averaging the sequence, so a passing clump has less influence than a fixed line.
- Check `motion` (mean absolute brightness change per frame) and `mean` alongside the pictures. Hiding the stream or blurring the whole image also lowers the contrast scores.
- `sequence` covers every RGBA byte, including outside the box. An identical digest means the full sequences matched. Use it as a control on the same device. A difference alone does not establish a regression.

### Check the lip of Hidden Sanctuary and Carmine Returns

A stationary fold near the lip can disappear before it reaches the middle of the drop. After a change to water lighting, foam, or the opening camera, check both stock views on the native adapter.

```sh
node tests/gallery-native.mjs --check-crest
node tests/gallery-native.mjs --check-crest --width=384 --height=832
```

Each command looks up both scenes by title. Use `--list` to verify the selection. The first command captures 960 × 540, the second 384 × 832. The existing motion study reads 36 frames at High detail. It measures both the narrow lip and the upper fall from each readback, including the slant in portrait. There are no extra draws for the second region.

Open the original stills and the adjacent JSON in `.cache/review-crest-desktop` and `.cache/review-crest-phone`. Pass a distinct `--tag` to keep a second run. Compare `picture.crest.roll` and `picture.crest.upper`. Both retain the full sequence hash used by `picture.bands`. A failed check saves both scenes before it exits.

The limits in `tests/crest-motion.mjs` come from matched native NVIDIA captures before (`88d810a49`) and after the 1.17.0 foam repair in #484. Both regions have limits on stationary contrast and the deepest groove. Motion must stay within 80–125% of the earlier value and average brightness within eight levels. A solid patch that pulses can satisfy those two checks. Each frame must also retain at least two levels of horizontal detail, measured as the mean absolute brightness difference between neighboring pixels in each row. The lowest observed value after the fix was 2.85 at the lip of Carmine Returns in portrait.

The check verifies simulation time, camera position, direction, roll and projection. If the camera, content or GPU changes, compare both areas on the same device and inspect the first, middle and last stills before recalibrating. Use `--fall-motion` for other sizes, crops or scene edits. A portrait render cannot verify device performance or flicker safety.

### Scan the whole gallery for curtains

Use the opening camera and actual preset grain. Start with a small group or scan every scene at both aspect ratios. A native Dawn device is required for capture. Add `--list` to inspect the selection without rendering.

```sh
node tests/gallery-native.mjs --scan-curtains --indices=0,9,31,333 --tag=sample
node tests/gallery-native.mjs --scan-curtains --indices=all --width=512 --height=288 --tag=wide
node tests/gallery-native.mjs --scan-curtains --indices=all --width=320 --height=692 --tag=phone
```

Open `.cache/review-wide/curtains.html` and `.cache/review-phone/curtains.html` locally. Filter by name, number, severity, crest or visible gap. Switch between the first, middle and last frames, toggle the marks and open an original PNG to check the pixels. Keep each report with its PNGs and `curtains.json`. Use distinct tags for comparisons. Starting a capture replaces the aggregate for that tag.

The default scan covers all scenes at 512×288 on High. It settles for five frames and measures 36 more at 30 fps with camera movement disabled. Use `--scene="Hidden Sanctuary"` for a single name, or choose `--indices`. You can also set `--quality=Low`, `--quality=High`, `--quality=Ultra` and `--frames` (at least nine). Compare runs with matching options. A short scan samples only the opening view.

The detector projects the main and side streams using the camera and simulation at the middle frame. It looks for light ridges and dark grooves that keep their contrast against **both** shoulders through three time windows while nearby water moves. It checks several widths and slopes and follows bent streams. Solid lines mark candidates. A separate pass marks likely openings between jets with dashed lines. These marks are excluded from the score. The JSON includes the projected bounds, measured lines, contrast, coverage, local motion and sequence hashes.

- **Review** starts at 18 and **possible** starts at 9. Inspect the marked region in motion. Ice, foreground rock, deliberate streams and strong filters can all look like hanging sheets.
- **Quiet** means the measured area had no signal above those thresholds. Thin seams, brief crests and water outside the projected area can escape detection.
- **Unresolved**, **out of view** and **no flow** do not count as passing views. Check the framing, movement and scene settings before diagnosing a defect.

This survey ranks images for human review. It exits unsuccessfully on capture or measurement errors. Keep the calibrated `--check-crest` checks above for pass or fail decisions on the two known regressions.

## A complete pass

The native test uses the project’s existing esbuild installation. List mode needs no graphics device. This example checks that the eight variation pads can be applied to all starting settings.

```sh
node tests/gallery-native.mjs --list --indices=all --variations=base,v0,v1,v2,v3,v4,v5,v6,v7
```

To render, set `CASCADE_DAWN` to an existing Dawn Node binding compatible with your Node version. The optional script uses ImageMagick’s `convert` to decode the local WebP materials. No package is added to the app.

```sh
node tests/gallery-native.mjs --indices=all --quality=High --tag=opening
node tests/gallery-native.mjs --indices=374 --variations=base,orbitLens:0,orbitHold:0,orbitTurn:40 --tag=glass
node tests/gallery-native.mjs --indices=0-4 --width=384 --variations=base,macro1:0,macro1:100,v0,v1 --tag=faders
```

Each tag selects a separate folder under `.cache/review-`. A PNG and a small JSON record identify the camera, elapsed water time, variation, brightness and the difference from the first selected variation. The first frame advances one 30 Hz display interval. Use `--frames=30` for one second of playback, `--panel=0.2` to shift the composition for an open panel, or `--width=1280` to examine materials. Use a width divisible by 64 so each row satisfies the WebGPU copy alignment.

A run loads the full texture array and the 8K sky before the first image. It follows the same 120 Hz physics and control clocks, feedback connections, camera, wave solver and render passes as the app. Material decoding and resampling, the display surface and timing differ from the browser. There is no external music, user input, browser compositing or HDR display in this test. A still cannot tell whether a transition stutters. [Timing and browser tests](PERFORMANCE.md) cover those separately.

### Render the six Cinematic views

Use `--showcase` to load the cameras in the order shown in Performance → Graphics. It selects Cinematic with Fractured slabs and defaults to Ultra. Each folder holds six PNGs with matching JSON records. Check that the two records for each view have the same eye, look direction and simulation time. [Compare the six pairs](reviews/PHOTOGRAPHIC-LIGHT.md#six-views-at-two-seconds).

```sh
node tests/gallery-native.mjs --showcase --list
node tests/gallery-native.mjs --showcase --light=0 --width=1536 --frames=60 --tag=cameras-0
node tests/gallery-native.mjs --showcase --light=100 --width=1536 --frames=60 --tag=cameras-100
```

After a change to the views, regenerate the picker from the full-light run. Keep the vertical order in sync with `cinematicShots`.

```sh
cd .cache/review-cameras-100
convert water-level.png in-the-spray.png copper-dusk.png split-rock.png fern-canopy.png falling-silk.png -resize 320x180 -append -quality 86 ../../src/ui/samples/cinematic.webp
cd ../..

### Compare stone and coastal surfaces

Use the same camera and simulation time for each surface. The native gallery loads the selected surface maps before taking the picture. Use a hyphen for each space in a surface or preset name.

```sh
node tests/gallery-native.mjs --indices=0 --width=1536 --quality=Ultra --tag=stones --variations=base,bed:Travertine,bed:Rose-granite,bed:Malachite,bed:Blue-agate,bed:Rippled-sand
node tests/gallery-native.mjs --indices=0 --tag=textures --variations=texture:Dry-canvas,texture:Lavender-mist,texture:Gilt-ruins,texture:Ash-valley,texture:Mosaic,texture:Megalith,texture:Arcade-dusk,texture:High-resolution
```

### Compare ice and frost

[The Sundog Passage comparison](reviews/GLACIER.md) shows before and after frames and how to run the 18-shot material test. Use it after editing bank shading, material scale, ice uniforms or the camera.

### Compare the ten video filters

Use the same camera and fixed first frame for each format. The following example covers a daylight waterfall and a dark neon landscape. The first image in each series is the reference without a filter. A full-strength format here affects the display only. File encoding is a separate choice.

```sh
node tests/gallery-native.mjs --indices=0,441 --width=640 --quality=High --tag=formats --variations=filter:None,filter:JPEG,filter:GIF,filter:Interlaced,filter:BBS-ANSI,filter:CRT,filter:Game-Boy,filter:VHS,filter:Halftone,filter:DOS,filter:VGA
node tests/video-filters.test.mjs
```

Set `CASCADE_DAWN` as above for both commands to include the GPU chart. The chart compares 2,048 samples per mode at zero, 35% and full strength, varies block size and advances time. It checks the palette limits, bypass and mix, and verifies that a stationary input stays still except in Interlaced and VHS.

## Read the evidence

- Inspect both very dark frames and large white patches. A dark window can be intentional and a bright plunge can contain detailed layers. The statistics help locate candidates for a closer look.
- For an edited fader, check whether it needs a live source, water contact, elapsed time or a new note. Some changes affect the sound alone. Compare at the same time before changing the recipe.
- Check the actual settings, pin the suspicious point in [Probe](PROBE.md) and retry with shadows, reflection and depth of field separately. Prefer a repair to the shared model when the failure occurs on more than one bank.
- Recheck revised shots from a cold start, then with the tour’s own timing and movements. Keep authored exceptions legible through the normal controls.
