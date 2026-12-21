# Studio windows in preview 15

On this Linux software compositor the main cost of stacked windows was repeatedly blurring the same area. The exposed Mixer still uses the selected glass. Three fully enclosed instruments below it keep their controls, tint, gradient, borders and shadows. The Mixer blurs the combined result once. This changes a small number of pixels in the stack.

## Browser measurements

The same 1440 × 900 headless Chrome 154.0.8037.57 fixture used six logical CPUs and SwiftShader with GPU compositing disabled. Times are milliseconds. The two UI columns show the median and p95 from a requested Lit update through forced layout. The last two columns show the p95 interval between animation callbacks. Each row uses five warmup updates, 40 timed updates and 80 callback gaps.

| Windows | UI before | UI after | Callback before | Callback after |
| --- | ---: | ---: | ---: | ---: |
| No panels | 1.2 / 2.1 | 1 / 1.3 | 16.8 | 16.8 |
| Apps Agate preview | 1.5 / 5.2 | 1 / 1.3 | 50.1 | 33.4 |
| Forced preview tick | 1.3 / 4.7 | 1.1 / 1.5 | 50.1 | 33.4 |
| Agate | 1.5 / 4.5 | 1.2 / 1.7 | 50 | 33.4 |
| Agate folded | 1.5 / 5.7 | 1 / 1.2 | 16.7 | 16.7 |
| Three instruments | 1.9 / 3.8 | 1.2 / 4.3 | 100 | 50 |
| Three + Mixer Master | 2.5 / 5.1 | 1.2 / 1.5 | 150 | 50.1 |
| Three + Mixer audio routes | 3.6 / 6.1 | 3.5 / 3.9 | 133.4 | 50.1 |
| All folded | 1.1 / 1.4 | 1 / 1.2 | 33.4 | 16.7 |
| Hidden by help | 1 / 2.7 | 0.9 / 1.2 | 66.7 | 50.1 |
| Stack 44px 76% | 3.9 / 8.3 | 3.5 / 4 | 166.7 | 50.1 |
| Stack 0px 76% | 3.8 / 7.3 | 3.6 / 4 | 50 | 33.4 |
| Stack 44px 100% | 3.8 / 4.7 | 3.4 / 3.9 | 50 | 33.4 |

The paired moving-canvas check restored all four filters and their polling on the same page, then enabled the optimization. Its p95 gap went from 100.1 to 50 ms. The canvas repaints a full field of moving stripes every frame. The reference and optimized runs share the same Master EQ, Glue, Tape and Converter rack. Chrome used 218.44 and 388.76 ms of renderer thread time per wall second, respectively. The faster run completed more frames each second. This comparison does not establish a reduction in total CPU use.

This test isolates the studio shell, real muted Web Audio and browser composition. It does not render terrain or measure a physical GPU. The browser quantizes many gaps to multiples of 16.7 ms. Run-to-run variation is especially visible for single panels and Apps. There are no timing thresholds in CI.

## Invalidation and appearance

- Window movement, resizing, folding, focus changes and theme edits trigger a single batched geometry check. Any partially exposed edge keeps the filter. Fully enclosed panes qualify at 75% or higher opacity with at least 16 px of frosting, or when opaque. Translucent themes with less frosting retain independent filters and polling.
- VisibleMeter readers stop on covered panes. The audio graph and control state stay live. On a wind-only update neither the open rack nor the Agate preview rerendered the instrument tree. Synth tone and Rings pan still updated when routed. The checks restore current values with the signal clock stopped after a fold or Help, then edit the active route using the keyboard.
- With playback stopped, default glass over yellow and blue stripes changed 42,422 of 1,296,000 pixels. RGB root mean squared error was 0.126 on the 0–255 scale. The largest channel change inside the 20 px inset was 2. The separate opaque Orbita test changed 0 interior pixels.

## Reproduce

Run `npm run play -- --test --background --window-performance`. The fixture writes raw samples and commit counts to `.cache/studio-windows.json`, a live stack to `.cache/studio-stack.png` and a frozen pair to `.cache/stack-reference.png` and `.cache/stack-frozen.png`. The independent toolbar and interface checks use `--toolbar` and `--interface` in place of `--window-performance`.
