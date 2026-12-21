# Studio window performance

**For a busy desk, try Apps → UI Settings → Backdrop blur → 0.** This now skips backdrop filtering, including the old 125% saturation pass at zero blur. Setting Window opacity to 100% also skips the filter behind opaque panels. The default 21 px blur, 76% opacity and meter intervals are unchanged.

## Chrome measurements

The 20 December 2026 comparison used the same minified browser fixture before and after the preview 14 UI changes. Headless Chrome 154.0.8037.57 on Linux reported SwiftShader and software compositing. The viewport was 1440 × 900 with the background budget of six logical CPUs.

Each cell gives the median and p95 elapsed milliseconds for one Lit update through forced layout. The final column gives the p95 gap between animation callbacks in milliseconds. The scene renderer and physics were off. These gaps include the browser's scheduling and painting costs and cannot predict the frame rate of a live WebGPU scene.

| Workload | Before | After | Callback p95 before → after |
| --- | ---: | ---: | ---: |
| Toolbar only | 1.7 / 4.7 | 1.0 / 1.4 | 16.7 → 16.7 |
| Apps open on Agate | 1.8 / 5.2 | 1.0 / 1.4 | 50.1 → 50.0 |
| Agate preview refresh alone | 1.6 / 4.8 | 1.1 / 1.7 | 50.0 → 50.0 |
| Agate window | 2.3 / 4.9 | 1.3 / 1.9 | 33.4 → 33.4 |
| Agate folded | 2.8 / 5.4 | 1.1 / 1.3 | 16.7 → 16.7 |
| Agate, Tiny Acid and Rivet | 3.2 / 3.7 | 1.7 / 2.6 | 83.4 → 83.4 |
| Three instruments plus Mixer | 4.3 / 5.1 | 2.4 / 3.2 | 116.7 → 133.4 |
| Same four windows with audio modulation | 5.2 / 5.9 | 3.3 / 4.7 | 116.7 → 133.3 |
| Four folded, audio modulation | 4.3 / 5.0 | 1.2 / 1.4 | 33.3 → 33.3 |
| Four hidden by Help, audio modulation | 4.9 / 5.5 | 0.9 / 1.1 | 66.7 → 66.7 |

The four-window stack used the Master EQ, Glue, Tape and Converter rack. An LFO moving only wind previously redrew 111 sliders and 27 channel strips per tick. Afterward it redrew zero of either. Adding synth filter and Rings pan routes redrew one slider and two instances of the strip. Visible stereo meters continued reading the real muted Web Audio graph. Folded and hidden windows made zero stereo meter reads after settling.

Chrome's renderer main-thread CPU time per wall second fell from 218 to 121 ms folded and from 97 to 65 ms behind Help. It went from 188 to 204 ms with the wind-only stack visible. Callback tails varied across runs. The lower synchronous update cost did not reliably improve frame pacing under stacked translucent glass.

## Glass and movement

In the revised wind-only case, overriding just the four window filters dropped callback p95 from 133.4 to 33.4 ms. The median Lit time changed only from 2.4 to 2.3 ms. Repeating the audio modulation case with real appearance controls yielded the following callback gaps.

| Backdrop blur and window opacity | Before p95 | After p95 |
| --- | ---: | ---: |
| 44 px, 76% | 116.8 ms | 116.8 ms |
| 0 px, 76% | 66.8 ms | 33.3 ms |
| 44 px, 100% | 133.3 ms | 33.4 ms |

An opaque clock window over alternating yellow and blue stripes matched all 331,884 pixels inside a 20 px inset with and without filtering. Only 106 of 383,724 pixels differed along the outside edge. In the 30-step pointer drag, measuring both panel dimensions before writing coordinates removed a forced layout between writes. Chrome reported 68 → 61 total layouts and 8.0 → 5.4 ms total layout time across the gesture. Those counts also include unrelated meter activity.

## Repeat the check

Run the same script from each source tree with local dependencies and Chrome installed. Use the baseline flag on the older tree to omit the new render-count and filter assertions. Keep the viewport, browser version and CPU budget fixed. Save the first JSON before rerunning.

```sh
node tests/studio-window-performance.mjs --background --baseline
node tests/studio-window-performance.mjs --background
npm run play -- --test --background --toolbar
```

The [fixture](../../tests/studio-window-performance.mjs) saves samples in `.cache/studio-windows.json` and the stack in `.cache/studio-stack.png`. It advances the signal clock by 1/30 s every two animation callbacks, warms up five times, then collects 40 updates and 80 callback gaps. The preview-only row forces a refresh each sample. The production preview timer stays at 160 ms. A separate diagnostic tick counts Lit commits. Chrome thread counters include warmup, audio scheduling and independent meter timers. Faster callbacks also do more work per second. The test exercises pointer drag, Home, fold, Help, restoring a routed control without another tick and keyboard route editing.
