# WaterfallSim 1.2 test audit

**19 December 2026 · Node 20.20.0** · [Release checklist](release/RELEASE-CHECKLIST.md) · [Studio checklist](release/STUDIO-CHECKLIST.md)

The [1.1.0 release](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0926931) passed 266 Node tests. A separate review of that snapshot exposed **17 failures in behavior across 18 checks**. It tested speed modulation twice, through physics and through the application callback. It grouped two distinct phase losses under a single heading, split into 4a and 4b below.

**All 18 checks passed on the 1.2.0 candidate.** The rerun used the current `advanceLive` entry point for routed settings and updated the test doubles for the current shell. A direct call to `Simulation.advance` still applies one fixed set of controls to an interval. The app now samples the controls on their own clock.

## Additional issues found during the 1.2 review

- [x] **Old desktop edits.** An A/B file or link could fail even with an unedited slot referring to a retired screensaver. Edited links, routes and macros could also fail when they named a removed control. Both [A/B slots](../packages/waterfall-core/src/sim/crossfader.ts) now use the [title migration](../packages/waterfall-core/src/sim/config.ts). The [18 retired keys](../packages/waterfall-core/src/sim/legacy.ts) are discarded, while supported edits and mappings survive. The [compatibility test](../tests/release-audit.test.mjs) checks that an unrelated typo in a patch still fails.
- [x] **Late probe results.** A delayed reading from the previous scene could label a paused replacement indefinitely. The [frame callback](../packages/waterfall-core/src/lab.ts) now discards obsolete readings and resamples after a load. The [regression](../tests/release-audit.test.mjs) holds the cursor still through a cut to *Golden Hour* with reduced motion enabled.
- [x] **Test selection.** Combining `--interface` with `--smoke-only` could report success after executing neither browser suite. The [build script](../build.mjs) now rejects that combination before building. Verified exit status 1.

- [x] **A failure hid later suites.** The shell stopped after the first unsuccessful group. The [CPU runner](../tests/parallel.mjs) now shares a worker budget across all three groups and reports failures as they happen. A [deliberately failing fixture](../tests/runner.test.mjs) verifies the final exit code, both remaining groups, the isolated timing check and the combined totals.

## Regression checklist

Each row describes a failing 1.1 case and the observed 1.2 outcome. The right column points to the code and a checked-in regression.

| Case | Result on the candidate | Implementation and test |
| --- | --- | --- |
| 1 · Horseshoe banks | A 0.58 m cork at x = ±10 m had zero phantom contacts in 140 samples. Previously all 140 hit. | [Channel](../packages/waterfall-core/src/sim/channel.ts) · [River](../tests/river.test.mjs) |
| 2 · First launch | Loading *Soft Reset* from *Through the Ferns* gives the same first stone position, velocity and time as a fresh launch. | [Frame order](../packages/waterfall-core/src/lab.ts) · [Cut](../tests/release-audit.test.mjs) |
| 3 · Routed time | A 10 Hz square wave finishes two seconds at the same physics time across 24–240 Hz. Irregular callbacks and an 800 ms pause preserve both clocks. | [Integrator](../packages/waterfall-core/src/sim/modulation.ts) · [Cadences](../tests/cataract.test.mjs) · [Callback](../tests/release-audit.test.mjs) |
| 4a · Sidechain | After 0.95 s of external input, both JSON and a compressed link retain 4.71377 cycles and flow of 8.92385 m³/s. | [Checkpoint](../packages/waterfall-core/src/sim/modulation.ts) · [Feedback](../tests/cataract.test.mjs) |
| 4b · A/B endpoint | Returning from an active blend to 0.001 and then exactly 0 preserves phase and flow across save and restore. | [Slots](../packages/waterfall-core/src/sim/crossfader.ts) · [Morph](../tests/cataract.test.mjs) |
| 5 · Cutoff | Curtain and spray commands persist while delayed water drains, then stop. Reverse travel drains from below. Zero delay closes immediately. | [Transit](../packages/waterfall-core/src/sim/cascade.ts) · [Draws](../tests/rendering.test.mjs) · [Reverse](../tests/release-audit.test.mjs) |
| 6 · Legacy clock | A seven-field link without transit history resumes from scene age and advances seconds and cycles once. | [Clock](../packages/waterfall-core/src/sim/cascade.ts) · [Old link](../tests/cataract.test.mjs) |
| 7 · Crossfire | Two 0.05 m stones at 24 m/s exchange momentum between ticks. A grazing miss keeps its velocity. | [Contacts](../packages/waterfall-core/src/sim/dynamics.ts) · [Shots](../tests/skipping.test.mjs) |
| 8 · Victoria head | The point 3.99 m upstream in a 4 m river is reachable even with the lip displaced. | [Inverse](../packages/waterfall-core/src/sim/channel.ts) · [Channel extremes](../tests/river.test.mjs) |
| 9 · Scaled probe | At 75% across and down a 4K output, color comes from (2880, 1620). A 1920 × 1080 depth target uses (1440, 810), including after A/B reversals. | [Probe](../packages/waterfall-core/src/gpu/probe.ts) · [Command log](../tests/rendering.test.mjs) |
| 10 · Update during fade | Reload waits through the swap and a pause. The completed snapshot names the same scene as the current cue. | [Release hook](../packages/waterfall-core/src/launch.ts) · [Paused fade](../tests/release-audit.test.mjs) |
| 11 · Cue overshoot | Both versions of Showcase end at 60 s. *Twenty falls* ends at 240 s, including at 10 Hz. | [Player](../packages/waterfall-core/src/sim/tours.ts) · [Timing](../tests/tours.test.mjs) |
| 12 · Repeated steps | Three taps advance three ticks. After a skipped frame, 27 taps drain as 24 then 3. Loading clears pending input. | [Queue](../packages/waterfall-core/src/lab.ts) · [Step budget](../tests/release-audit.test.mjs) |
| 13 · Fractional time | Saving at 8 ms and advancing 1 ms after restore produces the same next physics step. Paused files and links retain the fraction. | [Snapshot](../packages/waterfall-core/src/sim/config.ts) · [Substeps](../tests/cataract.test.mjs) |
| 14 · Möbius corners | All four diagonal exits through open sides remove the stone. End-only crossings mirror it. Klein corners still wrap. | [Seams](../packages/waterfall-core/src/sim/dynamics.ts) · [Corners](../tests/skipping.test.mjs) |
| 15 · Damaged cues | Explicit false, null, zero, an empty string, an array and an empty object each fail import. The shelf retains the original entry. | [Shelf](../packages/waterfall-core/src/sim/tours.ts) · [Invalid entries](../tests/tours.test.mjs) |
| 16 · Replay trim | Starting at 400 ms in a 440 ms clip yields two frames. A 39 ms remainder fails. | [Encoder plan](../packages/waterfall-core/src/sim/animated.ts) · [Trim boundaries](../tests/animated.test.mjs) |

## Wider checks on the candidate

These were one-time Node sweeps of the runtime registries. Several cover the same cases as the automated tests.

- [x] Compare the [catalog](CATALOG.md) against generated URLs for 417 scenes and 55 tours. All 472 unique links match. All 944 direct and edited round trips passed. Compact links omit transient throws.
- [x] Load [1.1.4](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/ec30700) scene files, short links, compressed links and adjacent A/B pairs for all 400 original presets. Load all 52 tours as files, short links and renamed compressed links. After migration, all opened. Four desktop scenarios across six formats also passed. Removed effects no longer render.
- [x] Check 2,095 save and restore attempts across 417 presets and two extreme settings combinations. Each case exercised floating objects, skips, splashes, a pour and the hearth. Camera matrices and impacts stayed finite. This checks loadability, with no claim of identical future trajectories.
- [x] Evaluate all numeric control minima and maxima at 0, 0.001, 1 and 225.7 seconds. Every [equation](../packages/waterfall-core/src/sim/equations.ts) returned a finite value. The 13 topics had 190 readings at defaults, 184 at minima and 202 at maxima.
- [x] Sample 1,919 channel points per configuration in 19 factory rivers and 36 edited variants. No point was missed. The sum of the absolute errors in upstream distance, normalized lateral position and height stayed within 0.02.
- [x] Run both Showcase variants and all 55 authored tours through [TourPlayer](../packages/waterfall-core/src/sim/tours.ts) and [SlideTrack](../packages/waterfall-core/src/sim/slides.ts) at 10, 24, 30, 60 and 144 Hz. All 285 runs ended the show or completed a lap within one callback of the declared duration.

## Repeating the checks

The focused run passed **104 tests** across seven files, including all seven new [controller and migration tests](../tests/release-audit.test.mjs). Run these commands from the project root. For the full [Node suite](../tests/simulation.test.mjs), use `npm test`. The entry point reaches all 45 test files through imports.

```sh
node tests/release-audit.test.mjs
node --test --test-concurrency=1 tests/animated.test.mjs tests/cataract.test.mjs tests/rendering.test.mjs tests/river.test.mjs tests/skipping.test.mjs tests/tours.test.mjs
```

The controller tests exercise real application methods with an inert canvas and controlled callback times. The [command recorder](../tests/gpu-commands.mjs) checks submissions and uploads. It executes no shader. The timing sweep excludes browser loading, the compositor and device latency. See [performance measurements](PERFORMANCE.md) for measured workloads.

## Separate browser and hardware checks

This audit ran locally without Chrome or a GPU. Run browser selectors separately. A passing default smoke test leaves the dedicated paths below unverified.

| Check | Command |
| --- | --- |
| [Hosted startup, update and restore](../tests/startup.mjs) | `npm run test:browser -- --startup` |
| [Hosted and offline terrain workers](../tests/scene-switch-browser.mjs) | `npm run test:browser -- --switch` |
| [A/B ownership and controls](../tests/crossfader.mjs) | `npm run test:browser -- --smoke-only --crossfader` |
| [Recording, replay, animated export and probe](../tests/browser.mjs) | `npm run test:browser -- --smoke-only --capture` |
| [Web Audio and environmental sound](../tests/environmental.test.mjs) | `npm run test:browser -- --audio` |

- [ ] On physical hardware, check HDR color and depth agreement during a scaled A/B reversal, device loss during readback, and recording or replay after a display resize.
- [x] Preserve time within a cue on update. The [release snapshot](../packages/waterfall-core/src/launch.ts) records the cue, hold state and elapsed time. The [controller regression](../tests/release-audit.test.mjs) checks fractional progress, an older snapshot without the field, invalid values and a delayed transition.
