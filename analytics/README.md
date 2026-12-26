# WaterfallSim analytics

The release script adds Cloudflare Web Analytics only to the official HTTPS site. Simulator events require an additional, explicit `WATERFALL_ANALYTICS_ENDPOINT` at staging time. Merging this code does not turn them on. Local, offline and forked copies make no analytics requests.

**Help → Credits → Allow analytics** controls both collectors. A failed WebGPU startup also offers the checkbox. The existing default is on. Clearing the checkbox stops new simulator reports immediately. Reload to unload an already running Cloudflare Web Analytics script or to start a disabled collector. The choice is stored per origin and browser in `waterfallsim.analytics`. Storage read failure disables collection. No preference goes into scene files.

## What a row means

The client reports each event at most once per page load. Counts represent affected loads. No visitor or session ID is needed. There is no retry queue. Blockers, closing the page and offline use can leave gaps.

| Event | Meaning |
| --- | --- |
| launch, ready | The page started, then the GPU completed its first frame. Ready time includes downloading the bundle. |
| bundle_failed, no_webgpu, startup_failed | The bundle never registered the app, the WebGPU API was absent, or the app failed before the first frame. |
| device_lost, gpu_memory, gpu_stall | A graphics device was lost, a GPU memory error occurred, or the frame watchdog fired. |
| gpu_restart, gpu_restored | Graphics recovery started or a replacement device finished a picture. |
| fatal | The simulator reported a terminal failure after reaching ready. |
| js_error, rejection | Uncaught script errors and unhandled promises. Either can be nonfatal. |
| play, picture, sound | First water interaction, picture callback or sound activation. |
| scene, minute | First scene to accumulate ten eligible seconds and first minute of eligible playback across scenes. Hidden, paused, resting, recording and blending periods are excluded. |

An abrupt tab or process death may send nothing. Never count missing ready events as crashes. Recovery and failure flags can coexist on one load. Hardware and software rendering both count.

The Worker stores the event, app version, coarse pointer class and server-defined run label in `blob1…4`. The numbers in `double1…3` are milliseconds, FPS and catalog index. Group the index by release. The scene sample describes the first qualifying scene only. Timing is page age (capped at ten minutes) for ready and errors, accumulated eligible time for playback, and zero otherwise. No scene contents, links, error messages, stacks, IP addresses or GPU model names go into the dataset. A request still traverses Cloudflare. No Cloudflare account credentials belong in browser code.

## Verify a change

Run from the repository root with Chrome installed.

```sh
node --test tests/pages-analytics.test.mjs tests/credits.test.mjs tests/event-log.test.mjs
npm run build
node tests/analytics-browser.mjs
```

The browser test serves a test-only page on loopback, exercises a missing WebGPU API and a real SwiftShader first frame, opens Credits, simulates recovery and fatal callbacks, and checks opt-out across a reload. It uses a local collector by default. The actual Cloudflare Web Analytics beacon is omitted. The staging tests check its loader separately.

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

Set `WATERFALL_ANALYTICS_ENDPOINT` to the full HTTPS URL ending in `/event` in the local Pages staging environment. Use the ordinary Pages release procedure. To roll back custom events, omit that variable and restage. The Web Analytics beacon and its checkbox continue to work independently.
