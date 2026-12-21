# WaterfallSim 1.4 test audit

This independent pass used an isolated development snapshot on December 20, 2026. It found a display-rate-dependent wave impulse, browser selections that could silently drop a requested test, and checks that passed with broken audio or blank frames. Measurements below describe the snapshot. The assembled release needs its own run.

## What runs

- `npm test` runs [simulation.test.mjs](../../tests/simulation.test.mjs). The original entry point reached all 85 Node test files, including three indirect imports. The [runner guard](../../tests/runner.test.mjs) brings the count to 86. It compares recursively discovered test files with static imports from the package entry point. Adding an unwired test made it fail with the omitted filename. No explicit skip, only or todo markers surfaced in the baseline.
- A plain run reported zero skips. Seventeen conditional blocks in 15 test files register only with `CASCADE_DAWN`. Browser audio uses a separate selection. The runner now prints the two states. Ten other scripts outside the Node and browser entry graphs were manual studies, performance probes or review tools.
- Browser suites return early. Asking for both `--audio` and `--toolbar` used to select only audio. The [selector](../../build/test-selection.mjs) now rejects conflicts and unknown options before building. The conflicting command exited 1. Tests cover intentional combinations such as `--audio --background`, `--interface --write-paths` and `--smoke-only --color`.

## A real timing defect

The [wave solver](../../src/gpu/solver.ts) applied the final arriving flow to every physics tick in a display frame. A command test expected that same final value. With a 0 to 20 m³/s inlet step, the last four arrivals measured 7.6384, 8.0915, 8.5463 and 9.0014 m³/s. On a 96 × 96 grid, grouping those ticks into one display frame changed 1,723 height samples by up to 5.033 mm and 1,511 foam samples by up to 0.0654 compared with four single steps.

[Cascade transit](../../src/sim/cascade.ts) now retains the arriving discharge for each tick in a fixed 128-entry buffer. It clears on reset and restore and stays out of files and links. The [impact checks](../../tests/impact-level.test.mjs) failed on the first dispatch before the fix. Afterward the full height, velocity and foam arrays matched exactly for five display schedules at one through four solver substeps on 96², 256² and 512² grids. Zero flow, a held sheet and full freeze produced no waves. Each of eight outlets also had to add measurable pressure and foam over the same strikes alone. Nine impact checks and seven rendering command checks passed. See [River flight](RIVER-FLIGHT.md) for separate strike timing and river tests.

## Does a broken implementation fail?

In disposable copies, each change below passed its earlier focused test file and failed the strengthened version. Each trial changed one behavior.

| Deliberate fault | New evidence |
| --- | --- |
| Feed right program audio into the lookahead detector | A silent key falsely reported 8.954 dB reduction |
| Charge return latency to the source stage | The two independent stage waits disagreed |
| Read historical Mid Q from the frequency control | The restored EQ lost its 1.25 Q |
| Permit a fractional detector number | An invalid patch opened |
| Replace every GPU readback with zero bytes | The orbit changed no pixels |

[Bus glue](../../tests/glue.test.mjs) passed ten tests, including the generated, minified processor source in a Node worklet harness at 32, 44.1, 48 and 96 kHz. The harness supplies 128-frame stereo buffers, separate detector channels and a message port. It checks dry plus correction gain, meter output, disconnected versus silent keys and shutdown. Stage timing covers all 20 sources and both returns.

[Sharing](../../tests/sharing.test.mjs) passed five tests. A [fixed sparse version-1 file](../../tests/fixtures/mix-v1.json) and independently packed legacy links exercise file loading, resaving, A/B, tours, band shapes, automation and silent new sources. Invalid patches must fail even on the inactive B side. A separate catalog sweep matched 430 scene and 60 tour bookmarks by title. All 438 current presets and 61 tours reopened, and all 438 edited scene links retained exact settings.

The [WebGPU comparison](../../tests/webgpu-audit.test.mjs) passed eight checks on Dawn with the llvmpipe software Vulkan adapter. Full and optimized shading matched byte for byte across five views. A camera orbit changed 96,706 to 110,948 of 112,896 RGB pixels in each view using a summed channel difference above six. The textures were synthetic.

## Scope and follow-up

The initial plain snapshot run passed 759 of 765 tests. Documentation needed missing review assets and correct handling of source line anchors. Bounds checks exposed a stale reverb source reference. All three documentation tests passed after repair.

The full isolated run with Dawn passed 794 of 799 tests in 487.7 seconds with zero reported skips. The five remaining failures covered the control index, duplicate scene tags, two scene arrangement checks and the Nickel Orchard bridge. The snapshot catalog also needed regeneration. Those items belong to the assembled scene and interface pass. Type checking and lint passed after three small lint fixes. Lint still reported warnings.

Recheck the assembled build with the following commands, supplying the local Dawn binding and material cache. Run the browser journeys separately from the Node suite. The native WebGPU command runs one suite per process, releasing device and shader caches between suites. It fails visibly if Dawn is unavailable.

```sh
npm run check
npm run lint
npm run catalog -- --check
npm test
LP_NUM_THREADS=2 CASCADE_DAWN=.cache/dawn.node CASCADE_MAPS=.cache npm run test:gpu
npm run test:browser -- --audio --background
npm run test:browser -- --interface
npm run test:browser -- --smoke-only --color
```

This pass cannot establish hardware GPU throughput, display shimmer, physical input latency, microphone permissions or listening quality. Confirm live input, channel isolation, dry and return alignment, bypass transitions and recorded playback on real devices. Verify the selected rack, Color controls and paused camera framing on desktop and touch screens.
