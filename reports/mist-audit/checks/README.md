# Reproduce the mist study

Run these one-off checks from the project root after installing the repository dependencies. They use the 1.19.0 settings and renderer at a24b9edfb13f629b3a6b7f4b76c507e8cccd8a16. The checked-in tables describe that specific version. Run them on the study branch to repeat the comparison. Later changes to the catalog, scene count or shader can legitimately change the results.

## CPU checks

    node reports/mist-audit/checks/commands.mjs
    node reports/mist-audit/checks/blowback.cjs
    node --test --test-concurrency=1 tests/dryft.test.mjs tests/mist.test.mjs tests/forecast-cycle.test.mjs

Leave CASCADE_DAWN unset for CPU-only coverage. The probes use the existing build helpers and the CPU command recorder. They do not modify the source or the evidence.

- commands.mjs imports audit.mjs to compare the current controls, scenes, wind samples, weather cycle, source gates and unscoped search with the recorded data. It then verifies 13 controlled cases and eight named factory scenes.
- snapshots.mjs checks that the offline viewer embeds the selected fields from both tables. After intentionally updating the tables, run `node reports/mist-audit/checks/snapshots.mjs --embed` to replace just the two data blocks in sources.html.
- blowback.cjs checks the two-dimensional study against 45 samples from the nominal water jet in src/sim/nappe.ts. It tests matched smooth and rough edges, a wind reversal and shutoff. In the illustrative Blowback preset, the pool supplied 96.3% of weighted spray in the lip region before reversal and 0% after. Each measurement spans 12 seconds after seven seconds of settling. A single paused frame can differ from this average.

## Browser check

With Google Chrome installed, run

    node reports/mist-audit/checks/viewer.mjs

Append `--pictures` to save the two studies at desktop and phone widths under .cache/mist-study. The test loads local HTML files offline with reduced motion and hardware acceleration disabled. It checks scene selection, wind extremes and calm air, both duplicate names, the control directory, source masking and layout switching. The paired screenshots use the same paused frame. No simulator build is required.

## How to read the results

- [controls.tsv](../controls.tsv) lists 197 selected controls. The group is editorial. The jump comes from settingPlace without a scene. The indexed path can be a second way into an app-owned setting. Search path comes from pathFor. Blank owner indicates no dedicated instrument registration. Non-numeric settings have blank bounds.
- [presets.tsv](../presets.tsv) comes from presetView for all 519 zero-based indices. Flow is riverFlow in m³/s, water is the share of Water, photo identifies the two photographic looks, and requested is the mistActive settings test. Runtime gates still apply. The groundFog and impactMist columns hold saved counts. The fog and impact columns are the first two results from moteCounts. Outlet means city basin or sluice with positive drain count and flow.
- [evidence.json](../evidence.json) includes ordered search results, four samples of a repeating storm, six independent source readings and the recorded render cases. Its air section compares MoteAir placements at three seconds for 50 fog wisps and 64 impact billows with constant landing position, cover and feed. Each number is the largest paired 3D position difference in metres for that family. The value “off” means no particles were submitted. The origin wind reading is a separate weather calculation.

The candidate filter requires positive impact count, requested mist, realPlume at least 0.30, a photographic look, some water, freeze below 100% and positive river flow. The recorder in tests/gpu-commands.mjs creates validated settings and the actual renderer using a CPU recording device. Each scene starts with one tick. The controlled variants share that tick to hold the setup fixed. Each draw runs twice, awaiting look preparation. Only the last command log is read.

cloudPass checks for mistMarch. packedVeil and packedPlume are the third and fourth components of realLand. packedMist is a fraction. packedDensity is WHITEWATER strength. packedImpactOpacity is the DRYFT setting. impactDraw and fogDraw are maximum instances per matching draw at instance offsets 4096 and 0. Repeated passes are never added together. DRYFT live comes from ChamberAir.

In the preset table, tested marks the eight command checks, measuredDraw and estimatedLive match the quantities above, and ordinaryBankFactor is calculated from the packed plume via the asserted shader expression. Blank means untested. This factor applies to ordinary impact billows before any outlet replacement. Measuring visible pixels would require a separate rendering test.
