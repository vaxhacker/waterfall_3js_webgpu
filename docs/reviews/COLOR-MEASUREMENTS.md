# Color interaction review

The review followed one task through the editor. Isolate the waterfall, reduce its brightness, compare the result, reset that material, choose a palette and change a stop, then tint the scene shadows. A second pass used a narrow viewport and touch. These are browser observations and pixel measurements, without a moderated user study.

## What moved

The first local correction introduced an extra row of material controls. Crossing zero hid the EQ and palette strength rows, moving the mixer back up under the pointer. The selected material also repeated a control from the mixer. The same problem occurred in Palette, where zero strength removed the stop editor.

| Interaction | Previous movement | Current movement |
| --- | ---: | ---: |
| First material edit | 52 px down | 0 px |
| Material mix from 1% to 0% with Palette active | 63 px up | 0 px |
| Palette mix from 0% to 67%, measured at the transfer controls | 235 px | 0 px |

The revised checks at 1440 and 320 CSS pixels compare the positions and dimensions of the same DOM nodes through zero, 0.1%, 55%, 100% and back. They also cover overall Color mix, EQ and Tone. The largest measured movement was zero. Controls remain available at zero with an explanation of why the change may be invisible.

The active material now owns one set of local corrections. The seven faders each set a material value for the selected property. Selecting or adjusting a row also selects the target. The displayed maximum strengths combine the relevant mix settings. A pixel can receive less because of the mask and material coverage.

[Materials before](color/materials-67-before.png) · [Materials after](color/materials-67-after.png)

## Color selection

Palette maps image tones to five stops. The active stop has a larger ramp and an editable field, approximately 487 × 112 CSS pixels in the desktop fixture, up from 194 × 93. Tints explicitly names the destination and exposes its amount. Tints remain active during grade comparison, so grade controls are absent from Tints. Choosing a color for an unmodulated zero-strength shadow tint brings the amount to 20%.

[Palette before](color/palette-before.png) · [Palette after](color/palette-after.png) · [Tints before](color/Tints-before.png) · [Tints after](color/Tints-after.png)

The shared field uses OKLCH lightness vertically and chroma relative to the sRGB boundary horizontally. The hue strip preserves that relative position. Arrow keys adjust the field and Shift gives fine control. Numeric chroma beyond the boundary is limited with feedback. The native picker and HEX entry edit the same scene parameters. The EQ hue input targets the source hue. The conversion follows [Ottosson’s Oklab matrices](https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab) and [CSS Color 4](https://www.w3.org/TR/css-color-4/#color-conversion-code). A browser reference check for 60% lightness, 0.1 chroma and 30° hue matched #b4685c.

Color presets now apply on selection. The shared preset component keeps its previous confirmation behavior by default. No history behavior was added.

## What the measurements mean

The slate reads the graded whole image before film, bloom and lens effects. The five swatches summarize brightness bands. The peak hue is the center of the busiest chromatic bin. Neutral counts samples below the EQ neutral threshold. HDR counts samples with any linear RGB channel above one. It does not indicate display clipping. Holding readings freezes the slate and shared chart. Holding compare temporarily bypasses grading while the window and sliders remain visible. Releasing restores the grade.

The paired screenshots above use a controlled Lit fixture. [The live WebGPU view](color/palette-webgpu.png) shows Hidden Sanctuary. The live slate reported 21,504 samples. A separate 360 × 225 texture comparison with time and camera paused found 9,131 strongly selected waterfall pixels. Their mean linear green fell from 1.116 to 0.205 at −3 EV. Across all 81,000 pixels, 63,391 were unchanged. Reset returned the mean absolute RGB difference from 0.12256 to zero. Holding compare left the window at full opacity and the same bounds. Editing a palette stop also changed the graded texture.

## Verification

- `npm run check` and `node tests/color.test.mjs` passed, including five color tests.
- The Color portion of `npm run play -- --test --background --interface` passed in isolation, including desktop, 320 px, touch at 2× device scale, keyboard, reduced motion, preset behavior, mapping and endpoint geometry. The entire unrelated interface suite was outside this pass.
- `npm run play -- --test --background --smoke-only --color` ran the live checks above. The test then matched both Shadows HEX and Copy Shadows HEX. The locator now requires an exact match. The remaining live tint, copy, search, routing and compact checks await a rerun.
- Biome reported style warnings and informational diagnostics on the changed file set, with no errors.
