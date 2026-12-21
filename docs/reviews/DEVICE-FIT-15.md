# FX preview and channel strip measurements

In the preview 15 build, an instrument leads into its linked strip. Tone is part of that strip. Add effect opens a choice of inserts. Hover and arrow keys reveal the device, and selecting an effect installs it once. The preview has no active gain control, preset selector or channel destination. It cannot focus a knob, route audio or change a setting.

[![Add effect on the Falls channel](../studio/effect-preview.webp)](../studio/effect-preview.webp)

## Preview fit

Chrome measured the scaled device in CSS pixels after two painting frames. Each device fits the available rectangle without changing its proportions. On small portrait screens the list sits above the preview, and on wider screens they sit side by side.

| Viewport | Tape | Equalizer | Glue | Reverb |
| --- | --- | --- | --- | --- |
| 320 × 568 | 296 × 147 | 296 × 150 | 296 × 147 | 264 × 160 |
| 390 × 844 | 364 × 181 | 358 × 181 | 365 × 181 | 299 × 181 |
| 812 × 375 | 538 × 268 | 538 × 272 | 538 × 267 | 506 × 306 |
| 768 × 920 | 507 × 253 | 507 × 256 | 507 × 251 | 506 × 306 |
| 1440 × 900 | 538 × 268 | 538 × 272 | 538 × 267 | 506 × 306 |

All 20 previews were centered within one pixel. The dimension that constrained scaling filled 99.8–100.1% of the available space. The 320 px version is suitable for recognition. Use the open device for precise editing. A browser emulator cannot establish touch comfort or performance on a real phone.

## One channel in two places

[![Linked channel strip after a standalone instrument](../studio/channel-strip.webp)](../studio/channel-strip.webp)

One shared Lit component renders the vertical mixer channel and the horizontal strip after an instrument in Apps. For two instruments sharing a bus, the strip edits that bus. The device Level knob adjusts just its own source. [View the mixer](../studio/mixer-links.webp).

| Available strip width | Strip height | Horizontal overflow |
| --- | --- | --- |
| 906 and 696 px | 96 px | 0 px |
| 669 px at 1.5× and 636 px | 149 px | 0 px |
| 406 px | 149 px | 0 px |
| 376 and 306 px | 219 and 217 px | 0 px |
| 266 px at 2× | 212 px | 0 px |

## Interaction checks

- Open two instruments sharing the Drone strip. Move one channel fader, check the other instrument and Mixer, and change a control from Mixer. Browsing the analog models must leave the sound untouched.
- On a fresh channel check that EQ is absent. Hover four effects, cancel, then add one. The rack must contain exactly the selected insert and preserve the instrument settings.
- Drag the Felt ridge in Brïn Éo with sound off. Both Mix and Cycle must move, and the global sound switch must stay off. Move Mix using the keyboard and check the ridge follows. The notes on all three ridges must share the cover as their positioning surface.

Run `npm run play -- --test --background --interface`. The checks live in [rack-ui](../../tests/rack-ui.mjs), [analog-ui](../../tests/analog-ui.mjs) and [brin-device](../../tests/brin-device.mjs). See also [window performance](STUDIO-WINDOW-PERFORMANCE-15.md).
