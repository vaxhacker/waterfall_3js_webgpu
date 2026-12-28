# Low pool reflections through 1100 px

An eligible Low view now keeps its screen-space pool reflection as automatic resolution climbs from 960 to 1100 px. One constant sets both the automatic Low ceiling and this reflection boundary. The rule uses the effective quality and longer internal edge. Manually sized Low views in that range also qualify. Nothing selects a path by card, scene or preset.

High, Ultra, views above 1100 px, photos, active rays, boiling surfaces, liquid metal and the existing geometry exclusions keep their old paths. The smaller mirror for suspended objects is retained. No changes to default quality, scaling, simulation, shaders or authored settings.

## Playback

WaterfallSim 1.21.0 at 31fa781fb compared with 18783f3e9 on nine rented Linux machines. Fresh Chrome 159 pages with WebGPU hardware checks, Hidden Sanctuary, Laptop via ?lite=1, 1920 × 1080, DPR 1, 30/s cap. Each card ran original, changed, changed, original on the same host. The clock starts after the first canvas submission completes and the lab is ready. Each column averages the corresponding two 20-second windows. Rates measure submissions. A p95 interval is the 95th percentile of gaps between submissions within a window. Width is the internal scene width averaged over submissions.

| GPU | Submissions/s before → after | p95 ms | Width px | Original runs | Changed runs |
| --- | ---: | ---: | ---: | ---: | ---: |
| GTX 1070 | 15.42 → 26.62 | 116.8 → 64.5 | 787 → 1100 | 11.85 / 19.00 | 26.65 / 26.60 |
| GTX 1080 Ti | 20.20 → 25.85 | 68.3 → 53.9 | 875 → 1100 | 16.40 / 24.00 | 25.95 / 25.75 |
| GTX 1650 | 11.02 → 26.45 | 151.8 → 56.0 | 783 → 877 | 9.15 / 12.90 | 27.05 / 25.85 |
| GTX 1660 SUPER | 22.47 → 28.55 | 82.1 → 49.8 | 701 → 1100 | 22.30 / 22.65 | 28.60 / 28.50 |
| RTX 2060 | 24.85 → 29.22 | 64.2 → 41.9 | 903 → 1100 | 23.55 / 26.15 | 29.20 / 29.25 |
| RTX 3050 | 23.50 → 28.77 | 67.9 → 47.1 | 707 → 1100 | 23.60 / 23.40 | 28.70 / 28.85 |
| RTX 3060 | 27.90 → 29.82 | 52.4 → 36.5 | 1002 → 1100 | 27.95 / 27.85 | 29.80 / 29.85 |
| RTX 4060 | 28.90 → 29.22 | 42.2 → 45.3 | 1100 → 1100 | 29.15 / 28.65 | 29.10 / 29.35 |
| RTX 5060 Ti | 29.85 → 29.82 | 34.1 → 34.1 | 1100 → 1100 | 29.90 / 29.80 | 29.80 / 29.85 |

The older cards benefit most. The 4060 p95 worsened by 3.1 ms and the 5060 Ti was essentially flat. Small differences are inconclusive. The GTX 1650 host lacked marketplace verification. All nine reported the expected NVIDIA hardware. Host CPU, drivers, contention and startup caches varied. These numbers describe one browser scene and do not predict presentation rates across the catalog.

## Image review

At 1100 × 619 the Low pass cannot see all off-camera content. Look for the reflected flame, the shape of the falls and the edge of the pool. Review motion as well as stills. The first two pairs are fixed-time native renders on RTX 3050. Each is the last of 123 steps at 1/30 second.

| Scene | Before | After |
| --- | --- | --- |
| Hidden Sanctuary | ![Hidden Sanctuary before](000-before.png) | ![Hidden Sanctuary after](000-after.png) |
| A Fire in the Snow | ![Fire before](034-before.png) | ![Fire after](034-after.png) |

[Portrait pool edge](portrait.png) is a separate 619 × 1100 Chrome readback on GTX 1660 SUPER with the change enabled. It has no matched baseline.

We also captured both scenes with native Dawn on GTX 1070, GTX 1080 Ti, RTX 2060, RTX 4060 and RTX 5060 Ti. For each card the original and changed PNG files matched byte for byte for High and Ultra at 1100 × 619 and Low at 1280 × 720. That is 30 pairs after nine fixed steps, 1024 material atlas, no active rays. The harness checked the effective quality and recorded the mirror width. Coverage is limited to those settings and frames.

## Repeating the check

Use the same machine and driver for both revisions. Start each browser observation in a fresh context. Keep the scene visible and record internal width alongside the count of canvas submissions. Exclude software adapters, background tabs and device loss. For the fixed-time image comparison, set CASCADE_DAWN to a local Dawn binding and run this on each revision with distinct tags.

    node tests/gallery-native.mjs --low-study --profile=Laptop --indices=0,34,16,176,226,283,18,37,192,196 --frames=123 --tag=baseline

Native queue-completion times depend on scene order. For example, on GTX 1070 the revised Hidden Sanctuary took 36.1 ms median first and 114.9 ms last in two five-scene runs. Use matched orders and keep both observations.
