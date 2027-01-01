# Low pool reflections through 1100 px

An eligible Low view now keeps its screen-space pool reflection as automatic resolution climbs from 960 to 1100 px. One constant sets both the automatic Low ceiling and this reflection boundary. The rule uses the effective quality and longer internal edge. Manually sized Low views in that range also qualify. Nothing selects a path by card, scene or preset.

High, Ultra, views above 1100 px, photos, active rays, boiling surfaces, liquid metal and the existing geometry exclusions keep their old paths. The smaller mirror for suspended objects is retained. No changes to default quality, scaling, simulation, shaders or authored settings.

## Playback

WaterfallSim 1.21.0 at 31fa781fb compared with 18783f3e9 on 16 rented Linux machines. Fresh Chrome 159 pages with WebGPU hardware checks, Hidden Sanctuary, Laptop via ?lite=1, 1920 × 1080, DPR 1, 30/s cap. Each card ran original, changed, changed, original on the same host. The clock starts after the first canvas submission completes and the lab is ready. Each column averages the corresponding two 20-second windows. Rates measure submissions. A p95 interval is the 95th percentile of gaps between submissions within a window. Width is the internal scene width averaged over submissions.

| GPU | Submissions/s before → after | p95 ms | Width px | Original runs | Changed runs |
| --- | ---: | ---: | ---: | ---: | ---: |
| GTX 1070 | 15.42 → 26.62 | 116.8 → 64.5 | 787 → 1100 | 11.85 / 19.00 | 26.65 / 26.60 |
| GTX 1080 Ti | 20.20 → 25.85 | 68.3 → 53.9 | 875 → 1100 | 16.40 / 24.00 | 25.95 / 25.75 |
| GTX 1650 | 11.02 → 26.45 | 151.8 → 56.0 | 783 → 877 | 9.15 / 12.90 | 27.05 / 25.85 |
| GTX 1660 SUPER | 22.47 → 28.55 | 82.1 → 49.8 | 701 → 1100 | 22.30 / 22.65 | 28.60 / 28.50 |
| RTX 2060 | 24.85 → 29.22 | 64.2 → 41.9 | 903 → 1100 | 23.55 / 26.15 | 29.20 / 29.25 |
| RTX 3050 | 23.50 → 28.77 | 67.9 → 47.1 | 707 → 1100 | 23.60 / 23.40 | 28.70 / 28.85 |
| RTX 3060 | 27.90 → 29.82 | 52.4 → 36.5 | 1002 → 1100 | 27.95 / 27.85 | 29.80 / 29.85 |
| RTX 3060 Ti | 28.42 → 29.45 | 45.8 → 39.7 | 1100 → 1100 | 27.70 / 29.15 | 29.50 / 29.40 |
| RTX 3070 | 27.92 → 28.75 | 53.0 → 51.3 | 1100 → 1100 | 28.55 / 27.30 | 28.85 / 28.65 |
| RTX 3070 Ti | 28.10 → 28.32 | 64.3 → 64.2 | 1100 → 1100 | 28.65 / 27.55 | 28.55 / 28.10 |
| RTX 3080 | 29.15 → 29.20 | 46.2 → 43.2 | 1100 → 1100 | 29.25 / 29.05 | 29.20 / 29.20 |
| RTX 3080 Ti | 29.27 → 29.35 | 43.3 → 44.3 | 1100 → 1100 | 29.25 / 29.30 | 29.40 / 29.30 |
| RTX 3090 | 29.77 → 29.85 | 36.4 → 36.0 | 1100 → 1100 | 29.80 / 29.75 | 29.80 / 29.90 |
| RTX 3090 Ti | 29.42 → 29.40 | 41.7 → 45.7 | 1100 → 1100 | 29.40 / 29.45 | 29.30 / 29.50 |
| RTX 4060 | 28.90 → 29.22 | 42.2 → 45.3 | 1100 → 1100 | 29.15 / 28.65 | 29.10 / 29.35 |
| RTX 5060 Ti | 29.85 → 29.82 | 34.1 → 34.1 | 1100 → 1100 | 29.90 / 29.80 | 29.80 / 29.85 |

The RTX 3050 and 3060 showed the clearest 30-series gains, both in submission rate and mean width. From the 3060 Ti through the 3090 Ti, the original build already held a mean width of 1100 px. The 3080 Ti, 3090 Ti and 4060 p95 gaps increased by 1.0, 4.0 and 3.1 ms respectively. The 5060 Ti was essentially flat. Small differences are inconclusive with two windows per build. See [every browser window](browser-runs.csv) for driver, architecture, count, duration, p95 and mean width.

The GTX 1650 host lacked marketplace verification. All adapters reported NVIDIA hardware. CPU, driver, contention and startup caches varied between hosts. Compare builds within a row. The browser results describe one scene close to a 30/s cap and cannot establish presentation rates across the catalog.

The seven additional 30-series hosts used matching source and tool archives. The 3070 Ti produced different asset names. After normalizing those names, comparing its JavaScript with the 3080 showed a one-digit difference in the gate audio constant from `packages/waterfall-core/src/sim/gate-kernel.ts`. Each machine used the same value for both builds.

## Where the browser cap hides differences

The RTX 4060 (Ada) and RTX 5060 Ti (Blackwell) were already close to 30 submissions/s. Their uncapped native timings below show the cost of completing each frame. Both cards are useful for checking WebGPU behavior on their respective architectures. Adding a second GPU to a host would not test a new architecture.

Native Low at 1100 × 619, from preparation through queue completion in milliseconds. Lower is better. Each cell averages two within-run medians before and after. Liquid Mandala retains the mirror as a control.

| GPU | Hidden Sanctuary | A Fire in the Snow | Liquid Mandala |
| --- | ---: | ---: | ---: |
| RTX 3050 | 80.99 → 21.76 | 53.22 → 24.41 | 90.49 → 89.53 |
| RTX 3060 | 49.44 → 14.04 | 31.09 → 15.15 | 55.17 → 55.12 |
| RTX 3060 Ti | 37.10 → 22.41 | 29.97 → 25.16 | 39.68 → 39.74 |
| RTX 3070 | 31.60 → 20.43 | 30.77 → 32.56 | 34.13 → 33.83 |
| RTX 3070 Ti | 28.99 → 18.37 | 31.03 → 31.10 | 30.58 → 30.63 |
| RTX 3080 | 24.91 → 15.56 | 26.67 → 27.15 | 26.59 → 26.54 |
| RTX 3080 Ti | 19.96 → 12.99 | 27.88 → 26.66 | 20.69 → 20.71 |
| RTX 3090 | 18.50 → 11.39 | 19.02 → 19.39 | 19.65 → 19.10 |
| RTX 3090 Ti | 17.81 → 11.27 | 20.56 → 19.69 | 18.75 → 18.83 |
| RTX 4060 | 15.00 → 12.27 | 24.55 → 23.41 | 12.47 → 12.48 |
| RTX 5060 Ti | 8.85 → 7.26 | 14.86 → 13.86 | 7.81 → 7.80 |

Hidden Sanctuary finished faster on each 30-series card, with much smaller gains when the seven additional cards rendered it last. A Fire in the Snow took longer on the 3070, 3070 Ti, 3080 and 3090. The retained-mirror control changed little. These results do not establish a universal speedup.

The RTX 3050 and 3060 ran ten scenes in the same order twice with 120 measured frames per scene. The other cards in this table ran five scenes in two orders with 60 measured frames per scene. Every run discarded three warmups per scene. Simulation steps were fixed at 1/30 second with no wait for presentation. Startup order affects these results, especially on Ampere and older cards. The [native observations](native-runs.csv) retain the run, position, and median and p95 duration for each of the five common scenes. These are end-to-end measurements on the host.

## Image review

At 1100 × 619 the Low pass cannot see all off-camera content. Look for the reflected flame, the shape of the falls and the edge of the pool. Review motion as well as stills. The first two pairs are fixed-time native renders on RTX 3050. Each is the last of 123 steps at 1/30 second.

| Scene | Before | After |
| --- | --- | --- |
| Hidden Sanctuary | ![Hidden Sanctuary before](000-before.png) | ![Hidden Sanctuary after](000-after.png) |
| A Fire in the Snow | ![Fire before](034-before.png) | ![Fire after](034-after.png) |

[Portrait pool edge](portrait.png) is a separate 619 × 1100 Chrome readback on GTX 1660 SUPER with the change enabled. It has no matched baseline.

On 12 cards we also tested High and Ultra at 1100 × 619 and Low at 1280 × 720. Both scenes above were captured after nine fixed steps with a 1024 material atlas and no active rays. A hardware check, effective quality assertion and mirror-width log accompanied every run. All 72 same-card [PNG pairs](quality-pairs.csv) matched byte for byte. The original GTX 1650, GTX 1660 SUPER, RTX 3050 and RTX 3060 cohort did not run these three controls. This covers only the sampled frames and settings.

## Repeating the check

Use the same machine and driver for both revisions. Start each browser observation in a fresh context. Keep the scene visible and record internal width alongside the count of canvas submissions. Exclude software adapters, background tabs and device loss. For the fixed-time image comparison, set CASCADE_DAWN to a local Dawn binding and run this on each revision with distinct tags.

    node tests/gallery-native.mjs --low-study --profile=Laptop --indices=0,34,16,176,226,283,18,37,192,196 --frames=123 --tag=baseline

Native queue-completion times depend on scene order. For example, on GTX 1070 the revised Hidden Sanctuary took 36.1 ms median first and 114.9 ms last in two five-scene runs. Use matched orders and keep both observations.

For the five-scene comparison run the following two orders on both revisions, using a fresh process and tag for every run. The full order was changed, original, original, changed.

    node tests/gallery-native.mjs --low-study --profile=Laptop --indices=0,34,283,18,37 --frames=63 --tag=first
    node tests/gallery-native.mjs --low-study --profile=Laptop --indices=283,18,37,34,0 --frames=63 --tag=second

The separate High, Ultra and 1280 controls used an instrumented copy of the same harness to assert effective quality, force the output size and record mirror width. The commands above reproduce the Low performance cases only.
