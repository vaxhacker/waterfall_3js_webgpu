# Preview 16 · what changed on screen

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Studio checklist](../release/STUDIO-CHECKLIST.md) · [Scene reviews](CATALOG-14.md)

## From the library to a moving scene

Open **Tours** with **F**. Hover or focus a title to inspect the opening and closing shots. Select a title to load its opening in a held state. Water can still move. **Play tour** releases the hold, **Present** gives the arrow keys control and **Edit tour** exposes the sequence. Opening an instrument or a tour never grants audio permission.

[![The six stops in In One Breath shown alongside the tour list](../studio/tours-1440.webp)](../studio/tours-1440.webp)

Chrome rendered the following views with real, in-app thumbnails. The measurements are CSS pixels, rounded to the nearest pixel. The last column tracks the Play control before and after hovering a different title.

| Window | Dialog | Play target | Vertical change |
| --- | --- | --- | --- |
| [1440 × 910](../studio/tours-1440.webp) | 908 × 588 | 206 × 38 | 0 |
| [820 × 556](../studio/tours-820.webp) | 787 × 454 | 167 × 38 | 0 |
| [390 × 844](../studio/tours-390.webp) | 374 × 771 | 148 × 38 | 0 |

The [theme test](../../tests/tour-appearance.mjs) switches between one and four stops, with a long title and the high-contrast Acid Test theme. An earlier phone layout moved the Play target by 70 px on a two-shot tour. Giving every strip the same height fixed it. The title truncates to leave time and playback controls in place at 320 px.

The [first-visit test](../../tests/tour-entry.mjs) opens a fresh profile, hovers, selects, edits, closes the window, plays, stops and reloads. The [recovery tests](../../tests/release-audit.test.mjs) retain the edited waterfall from old sessions and keep retired automatic players off. A link to a named tour still plays that tour.

## Floating glass and metal

At a fixed time and camera, the change is clearest inside the smaller reflected shapes. Follow the lower edges in [Nickel Orchard](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=16l4gbg) and look for the waterfall through the center of [Rain Made of Mirrors](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=di1xsl).

| Before | Preview 16 |
| --- | --- |
| [![Silver spheres with the original sky reflection](../studio/before-393.webp)](../studio/before-393.webp) | [![Nickel Orchard with local reflections in the pool](../studio/after-393.webp)](../studio/after-393.webp) |
| [![The earlier green glass transmission](../studio/before-400.webp)](../studio/before-400.webp) | [![Water, cliffs and sky through glass](../studio/after-400.webp)](../studio/after-400.webp) |

A scene cube map supplies the surroundings. The material shader checks a bounded set of nearby shapes for a second hit. Low detail draws a smaller floating-forms pass on the pool. Hidden Sanctuary, which has none, returned identical pixels across the comparison. In Nickel Orchard, 2,922 of 2,933 tagged mirror pixels changed. Pixel differences establish where the work took effect. Visual inspection remains necessary for the quality of the result.

The secondary lookup has a finite range. The effect cannot reproduce an infinite chain of reflected copies. Software rendering was slower for some transparent scenes, especially Catchment. Results vary by adapter and resolution.

## Inspect the frame

[![A frozen detail beside live water in Loupe](../studio/loupe-controls.webp)](../studio/loupe-controls.webp)

Use **7** or the Loupe on the tool dock. Inspect at an edge, pin a point, choose **Freeze**, wait and switch to **Split**. The frame held in memory disappears when you return to Live or close the tool. The [pixel test](../../tests/loupe-gpu.mjs) compares each half against a separate readback and covers HDR texture values, resizing and disposal. The [browser test](../../tests/loupe-browser.mjs) checks the tool on the actual stage.

## Sound checks

- [APOLLO](../audio/APOLLO.md) uses 12 edited NASA reels and 72 indexed exchanges. The [city](../audio/2815.md) is synthesized, including the passing engines, tires and far-off sirens.
- [Field recorder](../GUIDE.md#hear-a-long-sound) has four additional licensed recordings. Sample comparisons check repeat boundaries and alignment between two decks. A failed fetch retains the last good recording.
- [BLKH0LE](../audio/BLKH0LE.md) is a separate optional insert. The 240-second decay program measured a 15.01 dB drop over the first minute.
- Chrome checks for Strata and Brïn Éo measured entry within four samples of the scheduled downbeat. Immediate entry remains the default. Water and wildlife triggers remain immediate.

## Reproduce

Run each browser journey separately with a fresh profile. The timed tour harness shortens holds and transitions to make two six-shot laps practical on a software renderer.

```sh
npm run play -- --test --background --interface
npm run play -- --test --background --smoke-only --first-visit
npm run play -- --test --background --smoke-only --tour
npm run play -- --test --background --smoke-only --pictures
npm run play -- --test --background --tour-performance
npm run play -- --test --background --audio
```

Software WebGPU checks exercise real shader code and read back the output. Hardware display brightness, native HDR presentation, physical audio latency and the performance of an individual laptop need hardware checks.
