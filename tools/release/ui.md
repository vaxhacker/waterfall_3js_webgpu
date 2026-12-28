# Release UI checks

Use the release checkout and its usual launcher, resource allocation and browser configuration. The following are the inner commands.

1. Run `node tools/release/preflight.mjs` after combining changes, before long checks. It exercises the saved mix, the two mastering assertions when the mastering suite exists, the full Apps grid at three desktop sizes, Explorer folders, macro search, forest layouts and the actual mixer insert visit helper. It never enables playback. A successful diagnostic still needs the full suites.
2. Build once with `WATERFALL_RECORD_PACKAGE=1`. Retain the printed `WATERFALL_CHECK_INPUT` and set `WATERFALL_TEST_PACKAGE=.cache/test-package.json`. Keep the same approved browser preload and CPU set throughout.
3. Use `node tools/release/ui.mjs interface 2` and then `node tools/release/ui.mjs windows 2` as separate release jobs. Each child revalidates the package. Windows smoke runs on its own. Sound, playback and timing groups still run alone. Only independent groups share the limit. Do not run a second copy of either suite in the same checkout.

For a matched pilot use 1 and 2 in alternating order on the same build. Give every attempt a new identity to prevent shared results. The existing pass lines remain authoritative alongside child exits and coverage checks. The optional `Browser timings` JSON line records the CPU budget, requested and effective pool size, failures and group intervals in milliseconds relative to that suite. Compute actual overlap from intervals. Compare group names with multiplicity, all jump cases, app IDs and replay results. If coverage differs, performance degrades, or a timeout or GPU failure appears, preserve the failed run and revert to a single worker while investigating. Never accept a partial pass.
