# Six new rolls in Darkroom

[Start the simulator](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Picture controls](../VIDEO.md#darkroom) · [Studio map](../STUDIO-MAP.md)

Freeze a frame with a bright sky, dark rock and green leaves. Open **Apps → Darkroom** and pick **White orchard**. Watch the leaves as you lower **Film wet/dry**. At 0% you can compare the same light through the same camera. At 100% you see the full print.

![Plum grove with cartridge, preview, camera meter and print and grain controls](../studio/film-darkroom-19.webp)

*Darkroom at 900 px with the Plum grove render fed to its paused monitor.*

## Contact sheet

All seven frames below were rendered with the same scene, camera position and instant. Each recipe sets exposure, ISO, stock, contrast, grain and halation together. Select a cartridge under **Stock emulation** to change just the color response. The miniature landscape shows what happens to the same nine reference colors on each roll.

| Clear base | Pale negatives · DELTA 400 | Station at midnight · DELTA 3200 |
| --- | --- | --- |
| ![Original scene in color](../studio/film-0-19.webp) | ![Fine grain on a bright monochrome print](../studio/film-9-19.webp) | ![Coarser grain lifting dark stone](../studio/film-10-19.webp) |

| Blue plate · ORTHO PLUS | White orchard · SFX 200 |
| --- | --- |
| ![Pale blue water and dark warm rock](../studio/film-11-19.webp) | ![Bright leaves stand out against a dark pool](../studio/film-12-19.webp) |

| Plum grove · Purple | Amber sky · Turquoise |
| --- | --- |
| ![Purple foliage framing a cool pool](../studio/film-13-19.webp) | ![Deep cyan rock with a golden sky](../studio/film-14-19.webp) |

### What changes

- **Pale negatives** uses fine grain and a slight S-curve to keep detail in the mist. **Station at midnight** lifts the toe of the curve and gives the shadows larger grains. These two studies draw on ILFORD’s [DELTA 400](https://www.ilfordphoto.com/delta-400-professional-35mm) and [DELTA 3200 technical sheet](https://www.ilfordphoto.com/wp/wp-content/uploads/2025/07/DP3200_F25.pdf).
- **Blue plate** gives very little weight to red, so warm cliffs get dark and the sky stays light. **White orchard** brightens regions where green dominates and darkens blues. The effect approximates a filtered infrared photograph using only RGB. See ILFORD’s [ORTHO PLUS](https://www.ilfordphoto.com/ortho-plus-35mm) and [SFX 200](https://www.ilfordphoto.com/sfx-200-35mm).
- **Plum grove** shifts leaves toward violet and blue toward green. **Amber sky** turns blue toward gold. Both keep neutral foam close to neutral. Their references are Lomography’s [Purple film guide](https://shop.lomography.com/us/lomochrome-purple-35-mm-iso-100-400-2021-formula) and [Turquoise examples](https://www.lomography.com/magazine/347414-colorshifting-101-lomochrome-turquoise).

These are creative interpretations of film. They do not model the physical response of a negative, developer, paper or scanner.

## How to check it

The [swatch comparison](../../tests/film-palette.mjs) sends 876 samples through the production WGSL color function on software WebGPU. The largest absolute channel difference from the [independent TypeScript reference](../../src/sim/film-palette.ts) was below 0.00000023. This checks agreement between the menu and renderer. The captured image also includes exposure, lighting, grain and subsequent effects.

**Stock strength** scales the color transform. **Film wet/dry** blends both the color and print contrast, and scales halation and grain. Camera gain stays fixed. With wet fraction `w`, print contrast `c` and stock amount `m`, the shader receives contrast `1 + (c − 1)w` and stock amount `mcw / (1 + (c − 1)w)`. This blends the contrast and color stages in one pass. [Tests](../../tests/darkroom.test.mjs) cover both endpoints and partial mixes. The 0% render of White orchard matched the bypass image byte for byte.

The [native gallery test](../../tests/gallery-native.mjs) accepts `--film-samples --indices=0 --width=832 --quality=High` with the project's Dawn test setup. It produces all twelve raw responses, fifteen finished prints, a bypass and five wet/dry steps. The [Chrome test](../../tests/darkroom-device.mjs) checks keyboard selection, cancel, power, gain, material sends, routing and layout.
