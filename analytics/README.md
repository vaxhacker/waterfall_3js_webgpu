# WaterfallSim analytics

**The turnstile** · *One visitor threw the same rock 36 times. It would be flattering to count this as a sold-out show.*

[![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../docs/postcards/pool.webp)](https://thewaterfall.co/#p=cwmo43)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Full size](../docs/postcards/pool.webp)

Follow the event from the browser to the worker and check the opt-in rules below before interpreting the totals.

[protocol.mjs](protocol.mjs) · [worker.mjs](worker.mjs) · [rankings.mjs](rankings.mjs)

## A scene visit and a studio session

| **Autumn in the gorge** | **Mixer** |
| --- | --- |
| [![The Multnomah Falls controls above the autumn canopy and stone bridge](../docs/postcards/ui.webp)](../docs/postcards/ui.webp) | [![Mixer with the Falls instrument open over Hidden Sanctuary](../docs/postcards/mixer.webp)](../docs/postcards/mixer.webp) |

The release script adds Cloudflare Web Analytics only to the official HTTPS site. Simulator events require an additional, explicit `WATERFALL_ANALYTICS_ENDPOINT` at staging time. Merging this code does not turn them on. Local, offline and forked copies make no analytics requests.

## Choose what to share

Use **Help → Credits → Analytics** or the WebGPU error screen. The choice stays in `waterfallsim.analytics` for that browser and origin, outside scene files. Other tabs on the same origin follow changes.

| Mode | What it allows |
| --- | --- |
| Off | Stops new simulator reports immediately. Reload to unload an existing Web Analytics script. |
| Standard (default) | Cloudflare Web Analytics plus startup, graphics health and an FPS sample without a scene identifier when the Worker is configured. |
| Extended (opt-in) | Standard plus new scene and app ratings, favorites, scene choices, app launches, tours and activity. Only offered when the Worker is configured. |

A previous off preference stays off. An old on preference becomes Standard. Unreadable storage disables collection. Reload after leaving Off to start the Web Analytics beacon. Switching out of Extended discards pending ratings. The site never uploads a saved collection or backfills earlier activity.

## What a row means

Each health event counts at most once per page load. There is no visitor or session ID and no retry queue. Closing the page, offline use and blockers can leave gaps.

| Event | Meaning |
| --- | --- |
| launch, ready | The page started, then the GPU completed its first frame. Ready time includes downloading the bundle. |
| bundle_failed, no_webgpu, startup_failed | The bundle never registered the app, the WebGPU API was absent, or the app failed before the first frame. |
| device_lost, gpu_memory, gpu_stall | A graphics device was lost, a GPU memory error occurred, or the frame watchdog fired. |
| gpu_restart, gpu_restored | Graphics recovery started or a replacement device finished a picture. |
| fatal | The simulator reported a terminal failure after reaching ready. |
| js_error, rejection | Uncaught script errors and unhandled promises. Either can be nonfatal. |
| scene | FPS over the first ten qualifying seconds of a scene, without its ID. Hidden, paused, resting, recording and blending periods are excluded. |

An abrupt tab or process death may send nothing. Never count missing ready events as crashes. Recovery and failure flags can coexist on one load. Hardware and software rendering both count.

### Extended events

| Event | What counts |
| --- | --- |
| scene_select | A pick in the library, a manual morph or an explicit scene visit. Opening the default scene, previews and tour transitions do not count. |
| scene_browse, scene_random | Previous/next navigation and random picks, kept separate from intentional choices. |
| app_launch | A catalog app changing from closed to open. Refocusing a window does not count. |
| scene_rating, app_rating | A submitted criterion and star count. A zero means the person removed the rating. |
| scene_favorite, app_favorite | Addition (1) or removal (0) of a favorite. |
| tour_start, tour_complete | Explicit starts and observed finishes matched by built-in tour name. A tour started by autoplay can finish without a manual start. |
| play, picture, sound, minute | First water interaction, picture, sound activation and first minute of eligible playback since opting in, once per page. |

Extended is capped at 120 additional events per page load. The cap leaves health reports independent. For the same item and category, changes within 900 ms are combined. A hidden page flushes the latest changes. Scene criteria are overall, picture, water, camera, sound and originality. App criteria are overall, look, controls, effect, speed and fun.

The Worker stores event, version, coarse pointer class, run label and rating criterion in `blob1…5`. The numbers in `double1…4` are milliseconds, FPS, catalog index (−1 when absent) and stars or favorite state. Timing is page age up to ten minutes for ready and errors, the FPS sample length for scene, and zero otherwise. The dataset excludes titles, scene contents, links, error messages, stacks, IP addresses and GPU model names. A request still traverses Cloudflare. No account credentials belong in browser code.

## Find popular scenes and apps

From a checkout matching the release, use the following command with an authenticated Wrangler session and account analytics read access. Replace the dataset with the production name. It queries only live rows for the version in package.json. The report maps catalog indexes to names locally. Keep the matching checkout for historical reports.

```sh
WATERFALL_ANALYTICS_DATASET=waterfall_analytics node analytics/popularity.mjs --days=7
```

The report ranks scenes by direct selections, apps by launches, tours by starts and rating categories by submission count. Use `--all` for more than the first 20 rows per table. Try `node analytics/popularity.mjs --local` after the browser test to see just the synthetic examples without signing in.

Counts describe activity among people who choose Extended. One person may submit several ratings. The report shows the sample count next to the average, separates clears and skips them in the mean. A later edit cannot replace an earlier submission that was already sent. The favorite columns count additions and removals independently. These totals cannot tell you how many people currently have an item saved.

## Verify a change

Run from the repository root with Chrome installed.

```sh
node --test tests/pages-analytics.test.mjs tests/credits.test.mjs tests/event-log.test.mjs
npm run test:browser -- --analytics
```

The browser test serves a test-only page on loopback, exercises a missing WebGPU API and a real SwiftShader first frame, opens Credits, selects Extended, rates and selects a scene, launches an app, simulates recovery and fatal callbacks, and checks opt-out across a reload. It uses a local collector by default. The actual Cloudflare Web Analytics beacon is omitted. The staging tests check its loader separately.

### Optional Cloudflare round trip

Use an isolated Workers account or check first that the name `waterfall-analytics-test` is unused. This is a real temporary deployment. Use Wrangler with Workers Scripts Write and account analytics read access. The supplied config has no public route. To test a deployed Worker, copy it to `.cache/test.jsonc`, set `main` to `../analytics/worker.mjs` and `workers_dev` to true. Keep the test binding and test origin. Do not run against production. Origin validation filters browser traffic but cannot authenticate a public client. Limit the test window and remove the test Worker after use.

```sh
RUN="loop-$(date +%s)"
wrangler deploy --config .cache/test.jsonc --var "RUN:$RUN"
# Replace ACCOUNT with the test account's workers.dev subdomain.
WATERFALL_TEST_ENDPOINT=https://waterfall-analytics-test.ACCOUNT.workers.dev/event node tests/analytics-browser.mjs --worker
node analytics/verify.mjs "$RUN"
wrangler delete --config .cache/test.jsonc
```

The verifier uses Wrangler's authenticated session server-side. It compares every field of every row, including duplicates, with the latest browser run in `.cache/analytics-events.json`. Run it before another browser test overwrites that file. A 204 confirms acceptance only. SQL visibility can lag by several minutes. If any step fails, still remove the temporary Worker. Do not share the output of `wrangler auth token`.

## Reading the results

Use a private SQL client with [Analytics Engine read access](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/). Keep its credentials out of Pages. These queries use the test dataset. For live reports use a separate dataset and filter for `blob4 = 'live'`.

```sql
SELECT blob2 AS version, blob3 AS device, blob1 AS event, SUM(_sample_interval) AS loads
FROM waterfall_analytics_test
WHERE timestamp >= NOW() - INTERVAL '1' DAY
GROUP BY version, device, event
ORDER BY loads DESC
```

```sql
SELECT blob2 AS version, blob3 AS device,
       quantileExactWeighted(0.50)(double1, _sample_interval) AS median_ms,
       quantileExactWeighted(0.95)(double1, _sample_interval) AS p95_ms
FROM waterfall_analytics_test
WHERE blob1 = 'ready' AND timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY version, device
```

Compare ready / launch and fatal / ready within the same release, device class and time window. These are approximate rates across loads. Compare startup percentiles only among successful launches.

## Separate production rollout

Deploy the collector under a separate name and dataset with no TEST_ORIGIN or RUN variables. Restrict traffic and apply rate limits at the production endpoint before enabling collection. The browser sends small text POSTs without credentials or referrers. Treat all submitted values as untrusted. The Worker validates the origin, body size and fixed fields. The public endpoint and the Web Analytics site ID are visible to visitors.

Set `WATERFALL_ANALYTICS_ENDPOINT` to the full HTTPS URL ending in `/event` in the local Pages staging environment. Use the ordinary Pages release procedure. To roll back custom events, omit that variable and restage. The Web Analytics beacon and its Off and Standard choices continue to work independently.

---

[Postcards](../docs/postcards/README.md) · [WaterfallSim](../README.md)
