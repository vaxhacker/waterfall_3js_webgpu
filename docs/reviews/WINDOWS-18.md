# Studio window measurements

With Apps open and a live preview, the 95th percentile gap was about one frame at 60 Hz in all four runs. The earlier implementation usually needed three frames at the same percentile. The EQ and translucent windows still show longer gaps under load.

![Live instrument menu and Agate preview](../studio/apps-18.webp)

## Method

Headless Linux Chrome 154.0.8037.57 with six logical CPUs, SwiftShader and software compositing. The 1440 × 900 test uses the production Lit windows, real Web Audio and a changing 2D canvas. It isolates the studio from scene rendering. The figures do not estimate physical GPU performance, audio latency or full-scene FPS.

Run `npm run play -- --test --background --window-performance`. The 40 timed Lit updates after five warmups span 80 animation gaps. All values are in milliseconds. The first two columns report the 95th percentile of each run. The last two columns show the median of the runs’ averages. A3 and A4 use the original snapshot. The D runs use the revised UI. D1 and D2 left the title tooltip open during the EQ probe. D3 and subsequent runs release the handle focus to match the baseline. The last run repeats the tests after restoring the zero-value CSS default during first analyser startup. D4 ran concurrently with the toolbar test, so its moving canvas and rack timings include extra CPU contention. The [benchmark](../../tests/studio-window-performance.mjs) writes screenshots and measurements under `.cache/`.

| Case | A3, A4 p95 | D p95 by run | Average gap before | Average gap after |
| --- | --- | --- | ---: | ---: |
| No panels | 16.7, 16.7 | 16.7, 16.7, 16.8, 16.8 | 17.1 | 16.7 |
| Apps Agate preview | 50.0, 50.0 | 16.8, 16.7, 16.8, 16.8 | 36.8 | 16.7 |
| Forced preview tick | 50.0, 50.0 | 16.8, 16.8, 16.8, 16.7 | 36.4 | 16.7 |
| Apps over moving canvas | 50.1, 50.1 | 16.7, 16.7, 16.7, 16.7 | 39.3 | 16.7 |
| Agate | 33.4, 50.0 | 33.4, 33.4, 50.0, 50.0 | 31.1 | 32.1 |
| Agate folded | 16.7, 16.7 | 16.8, 16.8, 16.7, 16.8 | 16.7 | 16.7 |
| Three instruments | 33.4, 50.0 | 33.4, 33.4, 50.0, 50.0 | 34.5 | 33.0 |
| Three + Mixer Master | 50.1, 66.7 | 16.7, 16.7, 33.3, 16.7 | 46.2 | 16.9 |
| One exposed edge | 66.8, 100.0 | 50.0, 33.4, 66.7, 50.0 | 68.6 | 35.8 |
| Master EQ plot | 50.1, 66.7 | 66.7, 50.0, 50.1, 50.1 | 47.6 | 36.9 |
| Moving canvas reference | 133.3, 150.0 | 116.6, 150.0, 166.7, 233.4 | 117.1 | 114.9 |
| Moving canvas | 66.7, 66.7 | 33.4, 66.7, 66.7, 83.4 | 49.5 | 41.2 |
| Stack without backdrop filter | 16.8, 16.8 | 16.7, 16.8, 33.4, 33.3 | 17.3 | 17.9 |
| Three + Mixer audio routes | 66.7, 66.6 | 33.4, 50.0, 50.0, 50.1 | 48.1 | 31.4 |
| Master insert routes | 50.1, 50.1 | 16.7, 33.4, 33.4, 50.0 | 42.4 | 21.7 |
| All folded | 16.8, 16.7 | 16.7, 16.7, 16.7, 16.7 | 16.7 | 16.7 |
| Hidden by help | 83.3, 66.7 | 83.3, 66.7, 83.5, 116.7 | 56.1 | 60.5 |
| Stack 44px 76% | 66.7, 50.1 | 50.1, 83.4, 100.0, 83.4 | 51.8 | 59.2 |
| Stack 0px 76% | 33.4, 16.8 | 33.3, 33.4, 50.0, 33.4 | 18.4 | 22.4 |
| Stack 44px 100% | 16.7, 16.8 | 16.8, 16.8, 33.4, 33.3 | 16.8 | 17.8 |

The integrated release repeated the test while other suites ran. The 95th percentile was 16.7 ms for Apps over a moving canvas, 16.7 ms for the Mixer over three instruments, 50 ms for the exposed Master EQ and 83.3 ms for a partly exposed window. The exposed edge remains a source of variation.

## Apps

The 245/255 backing and the glass tint transmit at most (1 − glass opacity) × 10/255 of the scene. At the default 76%, the combined surface is at least 99.06% opaque. The Apps list alone can skip its filter when this figure is at least 99%. Solid desktop paper also qualifies. The menu is still live. Settings at 74% keep the full selected blur. Tests confirm the same preview identity and dimensions at 75%, 74% and 76%, switch Agate to Synth, then dismiss with Escape. The menu remains readable over several bright fields. Geometric checks cannot assess every hardware transition.

The table compares matched, paused 1400 × 616 screenshots to the same page with the original blur forced back on. Values are RGB levels out of 255. A scan of the D1 pair found every difference above 2 levels within the outer five pixels. The largest AA differences occur at rounded corners.

| Background | Whole image RMS | Largest change | Maximum 20 px inside |
| --- | ---: | ---: | ---: |
| sun | 0.186 | 8 | 2 |
| lines | 0.734 | 31 | 1 |
| contrast | 0.815 | 39 | 1 |

## Mixer and instrument windows

![Mixer open with the live Master EQ](../studio/console-18.webp)

The tall console's opaque channel bank leaves 62.0% of the frame to blur at the default theme. Blue and yellow stripes behind the desk change by RMS 0.072 and at most 4 RGB levels in the 1440 × 900 frame. The exposed Agate edge differs by RMS 0.081 and at most 7. The same checks run at 1024 × 820 after a resize. A 390 × 844 phone and a 1000 × 640 landscape layout keep the original continuous live sheet.

One shared analyser serves the three Drone menu entries. Render checks verify that changing Synth tone and Rings pan skips EQ, Glue, Tape and the Rivet editor. Modulating the three Master inserts still updates the corresponding three editors. The independent menu signal returned separate 92% and 72% channels. Keyboard routing, identity, fold, modal release, scroll visibility, meter wake-up, Add FX previews, EQ disconnect, narrow layouts and stereo metering were checked in Chrome.

The largest reliable gain is the open Apps menu. The exposed EQ plot and high blur remain costly on software. A moving canvas behind the stack still shows long callback gaps under CPU load. Fast runs may spend more CPU per second because they produce substantially more frames. These window optimizations leave effect cadence, render limits and audio signal processing unchanged. [Console performance](STRIPS-18.md) covers separate changes to meter lifetimes and DSP.
