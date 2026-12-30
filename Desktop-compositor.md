# Desktop compositing after 1.25.0

[Open the interactive comparison after extracting the archive](Desktop-profile.html) · [Previous profiling round](First-round.md)

The reviewed revision is **4009fa343**. The timing runs compare **2e994854c** with **6731306d9**, which introduced the CSS fallback behavior retained in the final revision. The last change leaves the toolbar alone with WebGPU glass and preserves keyboard focus for installed apps. Neither change applies to the timed CSS cases. PR #771 already shipped in 1.25.0. Both sides include the subsequent translation, shared send pictures, and Mixer grouping work. The measurements below are additional savings over those changes. They should not be compounded with the earlier figures because the machine load and available CPU cores changed.

## Results

CSS fallback drags took **52.5–56.4% less time** and consumed **55.2–69.7% less total Chrome CPU**.

The software CSS path completed all 24 measured drags faster. The largest saving came from avoiding repeated captures behind stationary windows. The first movement still cost an extra 15 to 43 ms at the median and the renderer main thread used up to 10% more CPU. The benefit is strongest on sustained drags. Very short adjustments may feel slower.

### CSS fallback

| Window | Median elapsed (ms) | Median change | Chrome CPU (ms) | First gap (ms) | p95 gap (ms) | Faster pairs |
|---|---:|---:|---:|---:|---:|---:|
| WaterfallScript | 1,757.3 → 806.9 | -54.1% | 1,690.0 → 655.0 | 53.5 → 68.4 | 60.2 → 30.7 | 6/6 |
| Mixer | 1,857.2 → 882.1 | -52.5% | 1,865.0 → 835.0 | 49.9 → 73.8 | 55.4 → 27.3 | 6/6 |
| Agate | 1,882.2 → 882.2 | -53.1% | 1,825.0 → 775.0 | 52.3 → 94.8 | 60.5 → 25.2 | 6/6 |
| Installed app | 1,773.9 → 773.7 | -56.4% | 1,665.0 → 505.0 | 21.2 → 52.0 | 58.3 → 20.2 | 6/6 |

[Median, range and win counts for all metrics](frames-table.md) · [Individual samples](frames.log)

### Discarded trial with shared WebGPU glass

The first version paused the toolbar’s native blur even when the shared scene sample was active. On SwiftShader, 14 of 16 trials finished faster and all consumed less Chrome CPU. But the longest pause increased in 14 of 16 trials. In a sequence of 35 gaps the 95th percentile excludes the largest one. This made the pauses easy to miss.

| Median of each drag’s longest gap | Before | Trial |
|---|---:|---:|
| WaterfallScript | 205 ms | 699 ms |
| Mixer | 940 ms | 989 ms |
| Agate | 170 ms | 469 ms |
| Installed app | 291 ms | 588 ms |

[Three repeat drags](repeat.log) (timing rows only) put WaterfallScript’s pause between moves two and three on the same page at 1,033, 536 and 512 ms. This was exploratory. The baseline later had irregular multi-second timeouts and the comparison was stopped. Those samples are excluded from the summaries.

[Other layer checks](layers.log) found long early WaterfallScript pauses even with a backdrop-filter layer hint (465 ms) and a neutral opacity filter (446 ms). Those are diagnostic single runs. The shared workstation had periods of heavy contention.

The final code leaves the toolbar stable with shared glass. The table below documents the trial only. **Do not use these numbers to predict the final code’s WebGPU performance.**

| Window | Median elapsed (ms) | Median change | Chrome CPU (ms) | First gap (ms) | p95 gap (ms) | Faster pairs |
|---|---:|---:|---:|---:|---:|---:|
| WaterfallScript | 4,528.6 → 4,158.5 | -8.2% | 9,055.0 → 7,855.0 | 125.1 → 115.1 | 142.4 → 116.8 | 4/4 |
| Mixer | 5,700.7 → 4,826.2 | -15.3% | 11,280.0 → 9,545.0 | 98.3 → 107.8 | 148.1 → 133.1 | 3/4 |
| Agate | 5,118.0 → 4,974.7 | -2.8% | 10,310.0 → 9,545.0 | 93.3 → 98.9 | 165.1 → 139.8 | 3/4 |
| Installed app | 4,608.3 → 3,594.3 | -22.0% | 9,090.0 → 6,905.0 | 140.4 → 125.5 | 162.2 → 129.8 | 4/4 |

[Median, range and win counts for all metrics](active-table.md) · [Individual samples](active.log)



The first gap runs from move 1 to move 2. It excludes the press. The p95 column takes the median of each drag’s 95th percentile over the 35 consecutive gaps. CPU sums Chrome processes, including the software compositor, and can exceed elapsed time on two cores.

## Why it worked

A WaterfallScript trace over the Mixer spent about 1.5 seconds drawing and swapping frames in the software compositor, versus about 0.17 seconds of renderer thread CPU. In isolated cold diagnostics, suppressing only the stationary Mixer’s native filter cut software GPU-process CPU from 1,490 to 670 ms. Disabling every visible backdrop filter brought it to 270 ms. Smaller blur kernels still sampled the backdrop. See [the isolation runs](probe.jsonl) and [filter variants](alt.jsonl). These diagnostic runs include extra inspection work.

The desktop now does two things.

1. Installed app frames reuse the shared WebGPU scene sample and overlapping title treatment. An installed frame can still take focus when a covering app closes, even before the desktop draws the new front window. Folded windows keep their own CSS behavior. A window returns to CSS when the shared sample goes away.
2. With the CSS fallback, native filters on the toolbar, window frames and Mixer edges pause during a captured title drag. An extra layer of the selected tint keeps text readable. This leaves the terminal’s own transparency alone. Release, cancellation, or removal ends the temporary treatment. No scene quality setting changes.

The first implementation applied an inherited property to the entire Mixer. Moving its state onto a named CSS container reduced WaterfallScript style recalculation from 66.5 ms to 30.0 ms and its first move gap from 85.1 ms to 68.4 ms in separate six-pair batches. See the [discarded implementation’s timings](speed-table.md) for comparison. The final version still repaints when the native filter switches.

## One diagnostic trace per window

Each value is the sum of CPU durations for a single named event, in ms. Parent and child events can overlap. The paired results above exclude tracing.

| Window | Software compositor, draw and swap | Main thread, style and layout tree | Main thread, paint |
|---|---:|---:|---:|
| WaterfallScript ([before](timing-base-tool.json.gz) · [after](timing-next-tool.json.gz)) | 1507.8 → 364.3 | 9.0 → 22.4 | 1.4 → 10.1 |
| Mixer ([before](timing-base-console.json.gz) · [after](timing-next-console.json.gz)) | 1443.1 → 383.8 | 7.8 → 17.4 | 155.1 → 159.2 |
| Agate ([before](timing-base-agate.json.gz) · [after](timing-next-agate.json.gz)) | 1489.4 → 391.4 | 7.4 → 22.8 | 55.1 → 65.9 |


## Visual checks

Open each recording to compare two drags aligned at pointer down. The clips play at recorded speed. Recording adds overhead, so use the unrecorded results for timing comparisons. The CSS fallback has the most visible change during motion.

| Window | At rest | During drag | Released | Recording |
|---|---|---|---|---|
| WaterfallScript | [Before](deskstart-base-tool.png) · [After](deskstart-next-tool.png) | [Before](probe-base-tool.png) · [After](probe-next-tool.png) | [Before](deskrest-base-tool.png) · [After](deskrest-next-tool.png) | [Compare](tool.mp4) |
| Mixer | [Before](deskstart-base-console.png) · [After](deskstart-next-console.png) | [Before](probe-base-console.png) · [After](probe-next-console.png) | [Before](deskrest-base-console.png) · [After](deskrest-next-console.png) | [Compare](console.mp4) |
| Agate | [Before](deskstart-base-agate.png) · [After](deskstart-next-agate.png) | [Before](probe-base-agate.png) · [After](probe-next-agate.png) | [Before](deskrest-base-agate.png) · [After](deskrest-next-agate.png) | [Compare](agate.mp4) |
| Installed app | [Before](deskstart-base-app.png) · [After](deskstart-next-app.png) | See clip | [Before](deskrest-base-app.png) · [After](deskrest-next-app.png) | [Compare](app.mp4) |
| Clock on phone | [Before](phone-base-start.png) · [After](phone-next-start.png) | [Before](phone-base-drag.png) · [After](phone-next-drag.png) | [Before](phone-base-end.png) · [After](phone-next-end.png) | Touch |

Across WaterfallScript, Mixer and Agate the [mid-drag inspection](guide.jsonl) found 14 visible native filters before and zero afterward. In the unrecorded screenshot pass, no released pixel changed by eight or more luma levels. Minor differences remain in the live controls. The installed Clock exercise on a phone also checked cancellation, no blur, full opacity, a custom desktop surface, and reduced transparency.

## Measurement and validation

Chrome 154.0.8037.57, Linux, 1440 × 900, muted, reduced motion, two shared CPUs at idle priority. Each fresh page used the actual Lit window fixture, a fixed preview image, 35 mounted Mixer strips and real Playwright mouse input. All runs include pointer down, 36 moves, release, and five animation frames to settle. The two builds matched at the beginning and end of each drag. The installed app is a minimal 600 × 405 sample window, with no external app workload.

The CSS batch used disabled hardware acceleration and no glass feed, with six measured pairs after warm-up. The WebGPU batch used SwiftShader with the same preview supplied to GlassMonitor as a texture, four measured pairs after warm-up, and a fresh software browser for each pair. The CSS run alternated order. The discarded WebGPU run started with each version twice. Its warm-up preceded an equivalent CSS syntax correction, and all four counted pairs use the trial source. The [sample header](active.log) lists the raw files. The feed stayed active for every measured WebGPU drag. A separate functional test used a changing synthetic scene. Do not compare raw times between the two backends or extrapolate them to a physical GPU, a running waterfall simulation, or a particular device’s frame rate.

[Measurement script](bench.mjs) · [Summary calculations](result.py) · [Pixel comparisons](pixels.log)

[78 focused tests](units2.log) and [lint](lint2.log) passed. Lint reported project warnings and informational diagnostics. The [window fixture](final-drag.log), [gesture and meter checks](mixed.log), [phone checks](final-phone.log) and [SwiftShader glass test](glass.log) passed. The meter check compared 1,666 observed states with independently measured bounds and found no mismatches.

The first scratch phone fixture mistakenly cleared inherited theme settings. Restoring the original tokens before each case resolved that setup error. The motion-only fixture also lacked a stage, so the backdrop assertions now run separately in the complete Lit fixture. A lint rerun required explicit style queries and a cleanup loop. The CSS timing, desktop and phone checks, traces, and recordings were repeated after the correction. The first active WebGPU functional check preceded that syntax change in the inactive fallback. The [final browser check](focus.log) passed on 4009fa343. It exercised the CSS fallback, unchanged toolbar blur while dragging with shared glass, keyboard focus after closing a fully covering app, and returning to native CSS when the last app folds. This check did not produce a new timed WebGPU drag series.

No TypeScript source changed in this round. The previous follow-up passed the project type check. This pass did not run the full release suite, physical GPU checks or a physical audio device. PR #771 remains unchanged.
