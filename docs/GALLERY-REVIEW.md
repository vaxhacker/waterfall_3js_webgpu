# Reviewing a scene library

[Open the gallery](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Scene numbers](../CATALOG.md#scenes) · [Review history](../JURY.md)

There are two ways to review the pictures. The [browser test](../tests/quality.mjs) runs the app in Chrome, including screen size, display configuration and real image decoding. The [offscreen test](../tests/gallery-native.mjs) runs WebGPU locally to compare frames at a known simulation time. Neither writes pictures into the app. The library, tour previews and hover view render in the browser from current settings.

## Start with a few shots

Start the app with `npm run dev`. Open the library, look at the current card, then move to an adjacent one. Check the first image after **Load**, hold the preview to watch water move and try **Morph to** from a very different scene. The first view should show the subject even before a particle effect fills in. Orbit to each side and look for daylight under the land, plants hovering over the water or a straight cut through the toes of the waterfall.

For a repeatable capture, the existing Playwright suite can use a local Chrome installation.

```sh
npm run play -- --test --background --quality --small --scenes=0,363,369
```

The test arguments use **zero-based** indices. Subtract one from the number in [the catalog](../CATALOG.md). Scripts also write the scene title. Use that title to identify scenes across releases.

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

A run loads the full texture array and the 8K sky before the first image. It follows the same 120 Hz physics and control clocks, feedback connections, camera, wave solver and render passes as the app. Material decoding and resampling, the display surface and timing differ from the browser. There is no external music, user input, browser compositing or HDR display in this test. A still cannot tell whether a transition stutters. [Timing and browser tests](../PERFORMANCE.md) cover those separately.

## Read the evidence

- Inspect both very dark frames and large white patches. A dark window can be intentional and a bright plunge can contain detailed layers. The statistics help locate candidates for a closer look.
- For an edited fader, check whether it needs a live source, water contact, elapsed time or a new note. Some changes affect the sound alone. Compare at the same time before changing the recipe.
- Check the actual settings, pin the suspicious point in [Probe](PROBE.md) and retry with shadows, reflection and depth of field separately. Prefer a repair to the shared model when the failure occurs on more than one bank.
- Recheck revised shots from a cold start, then with the tour’s own timing and movements. Keep authored exceptions legible through the normal controls.
