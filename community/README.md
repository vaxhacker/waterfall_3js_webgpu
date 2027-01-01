# WaterfallSim Community

Community is an opt-in scene library for WaterfallSim. Only a scene explicitly published to Community gets public stars, uses and downloads. The 551 shipped scenes remain in the simulator. Their settings, personal stars and favorite lists stay where they are. Editing a built-in and publishing creates a separate community copy with its own counts. There is no catalog upload.

Run the verification commands below to create .cache/community-screens/index.html. The 13 simulator shots use software WebGPU at a reduced render size. The 37 desktop and 37 phone shots use the project's simulator test harness with a static background and the packaged base-scene thumbnails. Use Quick tour for the 11 key screens. The sample posts and votes are local test data. Starting your preview leaves them out.

## Run it locally

Run from the repository root with Node 24 and the normal project build dependencies. The local server prints a loopback address. Two normal tabs in one browser profile share local storage. Use a separate browser profile or private window for a second player.

```sh
./community/preview.sh
```

Choose Community in the Scene library. Share → Community opens the same library. Only browsers using this local server see the prototype library. It starts empty. Stop the server with Ctrl+C. Restarting the same command preserves the library in .cache/community.sqlite. Do not share the database file. The private Cloudflare test uses a separate D1 database.

### Preview with the real Worker runtime

For a closer test of hosting, stop the default preview and run one of these commands in the same checkout. These commands need Wrangler 4 on PATH or WRANGLER_BIN set to its executable. Testing used Wrangler 4.177.0. The launcher keeps its tool state under .cache/community-tools by default. Set WATERFALL_COMMUNITY_HOME to an absolute location to keep preview tool state on a separate volume.

```sh
./community/preview.sh --d1
./community/preview.sh --d1 --test
```

The first command serves Waterfall on 127.0.0.1 port 5197. It runs the Worker separately on 127.0.0.1 port 8787 with local D1 data in .cache/community-d1. The two preview modes have separate databases. Starting the same mode again keeps the scenes. The test command starts an isolated temporary D1 database, checks hourly cleanup, runs the browser walkthrough with cross-origin requests, reads the stored results and exits. Stop a running preview before using it. Both of these modes are entirely local. Neither reads your Cloudflare login or touches the private test database.

### Optional private Cloudflare test

Stop either local mode before starting a private preview. This mode requires an existing private Worker with a D1 binding named DB, the simulator origin http://127.0.0.1:5197 and a managed widget for 127.0.0.1. Disable public routes, workers.dev, preview URLs and LOCAL_PREVIEW. Apply the schema once and provision TURNSTILE_SECRET with Worker secret storage.

Place a JSON object with the Worker name in `name` and the public widget key in `sitekey` in the ignored .cache/community-private/settings.json. The Worker name must start with waterfall-community-private- followed by lowercase letters, digits or hyphens. Use an isolated Wrangler login with XDG_CONFIG_HOME set to the preview tool directory’s cloud-login subdirectory. No Cloudflare credentials belong in this repository. Run the check first, then start the preview.

```sh
./community/preview.sh --private --check
./community/preview.sh --private
```

Only this explicit mode reaches Cloudflare. The simulator still runs on this computer. Wrangler authenticates a [remote service binding](https://developers.cloudflare.com/workers/development-testing/bindings-per-env/) from a loopback gateway to the isolated Worker. The Worker uses its own D1 database. Its public routes, workers.dev address and preview URLs are disabled. The simulator sends the publish challenge to a managed widget restricted to 127.0.0.1. The Worker checks its response with Cloudflare before accepting a post or a change to its title or tags. The game never receives the secret. Stop the preview with Ctrl+C.

The gateway only accepts requests from the simulator origin on this computer. It forwards the request method and body and only the Origin, Content-Type and challenge headers. It does not forward cookies or account credentials. Local processes and people sharing a workstation are trusted in this test. Browser profiles using the local preview see the same remote library. A link copied here cannot be opened by a friend on the public website.

The private configuration stays outside the patch under .cache/community-private. The CLI uses the workstation’s isolated Cloudflare sign-in. Access to that private session is needed to run this mode. Neither the Web Analytics site ID nor a player’s receipt can authenticate Wrangler. If the session expires, sign in to the same isolated profile and check the selected account before running the launcher. Do not share login files, widget secrets or voting receipts.

## Player flow

1. **Create.** Start with any of the 551 bundled scenes. Edit it as usual. Selecting a personal star or opening the built-in library sends no Community request.
2. **Save or share.** Open Scene library → Community. Save JSON downloads your current scene to this device. Publish to Community opens an editor in the same library. The existing Share window offers both choices and closes when it hands off to Community.
3. **Review.** Check the base picture, any flashing warning, a title of up to 80 characters and up to five tags. Separate tags with commas or spaces. Each tag can have up to 24 letters, numbers or hyphens. Edit or clear the suggested tags. An empty title becomes “Shared waterfall”. Leave personal details out.
4. **Publish.** Select Publish anonymously to send a copy of the active scene. Only publishing and editing ask for the hosted bot check. Copy scene link includes the public listing ID. A link from this private preview works only on this workstation while the preview is running.
5. **Browse.** Choose Newest or Top rated. Each tile shows the base picture, title, posting date, rating average and count, uses, downloads and tags. Filter by typing or tapping a tag. The filter searches loaded pages, 20 entries at a time. Select Load more to extend it. Tap a picture for details alongside the grid. On a phone the details take its place. All scenes goes back to the list. Pasted links in Share → Open require Look inside and can only use Waterfall’s configured service.
6. **Rate.** Tap one of the five stars on a tile, in its details or beside Back to mine during playback. A different star changes the same vote. Selecting the current star again clears it. Gold stars show this browser’s choice. The number beneath the tile is the public average and count. Four stars from one profile and five from another give 4.5 / 5 from two ratings. A fresh viewer sees that same average with no personal stars selected.
7. **Use or keep.** Use scene applies the checked settings. Back to mine restores the previous session until reload. Keep mine exits without applying the preview. In scene details, Save JSON downloads that Community scene for use through Open file, including in the standalone edition. A preview, tag search or vote never adds a use or download.
8. **Manage a post.** The publishing browser marks its own tiles “Published here”. Select the picture and Edit title and tags, then Save changes. The link, original posting time, scene body, ratings, uses and downloads stay intact. A change to the waterfall settings needs a new publication. Unpublish → Confirm removal hides a listing and blocks further reads, votes and counts. Existing copies remain usable. Clearing browser storage loses the private receipts for edits, withdrawals and votes.

Refresh totals requests the latest aggregates. The visible Community panel also refreshes every minute and when the tab becomes visible again. It fetches up to 20 visible listings in one request or just the selected scene’s aggregate counts and score. The library keeps rows in place during refresh so it never reorders a list under the pointer. Reselect Top rated for the latest ranking. A failed refresh keeps the last available numbers visible and marks them stale. No periodic request runs for a hidden tab, publication draft, empty library or closed panel.

## How the parts connect

```
Waterfall Simulator
  ├─ Built-in library, users' own files and personal stars
  │    └─ Existing simulator and local browser storage
  └─ Scene library → Community
       ├─ Local receipt per publication and per public rating
       └─ /v1 routes → Worker handler → SQLite adapter on this computer
                                      → D1 binding in the Worker runtime
```

| Layer | Responsibility |
| --- | --- |
| packages/waterfall-core/src/launch.ts, packages/waterfall-core/src/ui/scene-sharing.ts and packages/waterfall-core/src/ui/community-panel.ts | Route the library button, Share and copied links into one nonmodal browser. Handle editing, paging, explicit use, undo and downloads. |
| packages/waterfall-core/src/ui/community-stars.ts and community-client.ts | Render public totals, enforce the distinction from personal stars and keep private receipts local. |
| packages/waterfall-core/src/sim/community-scene.ts | Prepare one active scene, read it back with the existing scene parser and compute the warning before use. |
| community/worker.mjs and validate.mjs | Limit incoming data, enforce origin on writes, check the scene envelope, scope receipt digests and run bound SQL. |
| community/queries.mjs and schema.sql | Store public listings, bodies, individual votes and short-lived action receipts. Maintain the ranking, sum and count atomically. The Community UI uses the overall criterion only. Earlier category data stays readable through the API. |
| community/server.mjs and local-db.mjs | Build the simulator, bind only to 127.0.0.1 and run the same HTTP handler on local SQLite. The DB is outside the served paths. |
| community/d1.mjs and wrangler.jsonc | Exercise the same handler with local Cloudflare workerd, scheduled cleanup and a separate D1 store. |
| build/community.mjs | Validate the public endpoint and site key together. Insert them only in the hosted page. Include that change in the release fingerprint. |

The simulator receives a service endpoint from the hosted page. The test server injects it. Ordinary builds have no endpoint. The standalone file shows an offline explanation and sends no community traffic. A lost network and a service error get different notices. The hosted simulator still needs its assets for a cold start. Keep the standalone file and exported JSON if offline access matters.

The proposed public hosting plan keeps the current static game delivery and adds one Worker with one D1 database. The Worker accepts small JSON requests only. Scene bodies are existing compressed Waterfall links. No screenshot upload, file bucket, identity service, always-on server or scheduled feed refresh is needed. Hosted operation requires a DB binding, an exact allowed ORIGIN, a secret for publishing and hourly receipt cleanup. The local adapter runs one cleanup batch on startup. The private Worker has no public triggers or scheduled jobs. The hosted plan would enable the cleanup schedule.

**Offline message**

“You’re offline. Waterfall can’t reach the Waterfall Metadata Service. Built-in scenes and saved copies still work.”

**Outage message**

“The Waterfall Metadata Service is temporarily unavailable. Built-in scenes and saved copies still work.”

## Publishing and release workflow

A community post is a data write. It appears without rebuilding Waterfall or pushing to GitHub. A new post gets a fresh public ID even when it uses the same title and factory base as an older one. Existing links keep pointing to the old copy. The simulator ships its built-ins through the existing release process. There is no separate factory content job.

Keep a compatible scene decoder with the simulator. Compact links use the factory base and omit some transient physics. Store the authoring version separately. A release that changes defaults needs compatibility tests using saved examples. Saved Video Router banks stay private, so automatic switching among saved slots does not replay in the public copy. Reject damaged or unsupported scenes before opening them. Full file export remains available for oversized or archival scenes.

The publishing path omits saved A/B decks, folders, legacy author credits, saved macro and router banks and device identifiers. It replaces custom macro labels with generic labels. The Worker bounds compressed fragments to 32,768 characters and decompressed data to 65,536 bytes. It checks the public envelope. Waterfall performs the full scene validation. The preview picture is never an uploaded image.

## Anonymous participation and counts

The Community application has no account directory. Its database stores no author field, user ID, IP, tracking cookie or device fingerprint. Existing opt-in simulator analytics are separate. They can report catalog activity, including built-in rating events, and do not supply Community scores. A random private receipt authorizes one post or one vote on one listing. Only a scoped digest is stored in the database. Never place the receipt in a shared link, log, screenshot or support ticket. Anonymous votes are editable from the original profile. There is no one-person-one-vote guarantee. A public title, tag or scene may itself disclose information.

A use is a successful Use scene action. A download is an explicit Save JSON action in a published scene’s details. Waterfall cannot verify a completed disk write. Saving the current scene from the library header is local and never counts as a Community download. Previews do not count. A fresh action ID per click suppresses duplicate retries. Receipts can be pruned after a day without losing totals. The indicators count reported actions, including repeat uses. They are best effort, so offline actions, blocked requests and analytics opt-outs can leave gaps. There is no cross-device profile or replay of private activity.

Do not persist IPs, challenge headers or request bodies in application logs. Hosting providers can see network addresses. Review [Cloudflare request headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/) and [Workers logging](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) before publication. Consider [rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) if posting volume spikes.

## Lightweight publication checks

The Worker checks each title and its tags on publication and edit. It compares a normalized copy against a short English whole-word list, common links, email addresses, a few promotional phrases and conspicuous repetition. A player can correct a rejected title or tag in place. Leaving the field blank still works. The duplicate check looks for the same title and scene body in the visible library in the last minute. Retrying the original upload ID is allowed. The check uses no IP, account or browser identifier. It is a courtesy guard against repeated submissions. Simultaneous requests, different titles and disguised words can slip through. Report and takedown procedures still matter.

The two local-only previews have no CAPTCHA keys. The Worker skips verification only when LOCAL_PREVIEW is explicitly true, both origins use 127.0.0.1, and neither secret nor token is present. A missing or blank secret in hosted use blocks uploads with 503. The rest of Community stays available.

### Future hosting workflow

1. Keep community/wrangler.jsonc local. Create a separate reviewed Worker configuration with a real DB binding, hourly cleanup, the exact HTTPS simulator ORIGIN and a narrowly scoped /v1/* route. Omit LOCAL_PREVIEW. Initialize an empty database from community/schema.sql once. Back up existing data before upgrades.
2. Restrict a [managed Turnstile widget](https://developers.cloudflare.com/turnstile/concepts/widget/) to the simulator hostname. The [free plan](https://developers.cloudflare.com/turnstile/plans/) covers this use. Disable pre-clearance. Supply TURNSTILE_SECRET to the Worker through secret storage. Keep it out of the game, build environment, URLs and logs.
3. Set WATERFALL_COMMUNITY_API to /v1 on the same host or to the HTTPS Worker endpoint ending in /v1. Supply the matching public WATERFALL_TURNSTILE_SITEKEY for the hosted build. Omitting both leaves Community disabled on the web. A partial configuration fails the build. The standalone edition receives neither setting.
4. Allow the service in connect-src and the [Turnstile domain in script-src and frame-src](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) if the game uses a content security policy. Test a real challenge inside the library editor on desktop and phone before enabling public uploads.
5. Check two browsers, a withdrawal, a failed challenge, an outage and a restore rehearsal. Review the [operator guide](OPERATIONS.md). To roll back, block new writes and ship a page without the pair of public settings. Old clients can still have the old endpoint.

With this configuration, Publish anonymously and Save changes load the [widget](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/). The player’s browser contacts Cloudflare, so review the [provider’s privacy terms](https://www.cloudflare.com/turnstile-privacy-policy/) before enabling it. The script runs in the game page and the provider can see network and browser details. Leaving the editor cancels a pending challenge. An upload already sent may still complete. The Worker sends only the challenge token and widget secret to [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). It requires success, the expected hostname and the publish_scene action. Failed or unavailable verification blocks publishing. Retrying starts a fresh challenge. No challenge is required to browse, use, save, rate or withdraw a scene. The browser automation uses a simulated widget. The private preview requires a real Cloudflare challenge when publishing or editing. An interactive check remains part of acceptance testing.

## Database and API

The two local-only preview modes initialize their own storage. The SQLite adapter applies numbered schema migrations in order. For an existing D1 database, review and apply only pending migrations, in order, using the [Wrangler D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/). The local D1 launcher upgrades version 3 and refuses older versions. Migration 2 backfills category totals. Migration 3 protects publisher withdrawals from accidental restoration. Migration 4 adds the base name and tags. Older posts remain visible without either field.

Each public scene has an immutable body in bodies, a listing in presets and individual votes in ratings. The criterion_totals table stores sums and counts. The action_receipts table stores short-lived action IDs for use and download retries. Receipts older than 24 hours expire in batches of up to 500 per hour in the Worker. Monitor this backlog if reported actions exceed 12,000 per day. Cleanup never decrements the lifetime counts.

All routes use bound parameters. Writes check the exact simulator origin. The origin check limits ordinary browser requests. It cannot prove that a caller is a person.

| Route | Query and behavior |
| --- | --- |
| GET /v1/stats?ids=… | Shared summaries for 1–20 community IDs. For a single ID, append &scores=1 to include the category breakdown. Hidden listings are omitted. |
| GET /v1/presets?sort=new | browse, with new or top ordering. Pass the last sort value and ID for the next page. Deduplicate after ranking changes. |
| GET /v1/presets/:id | One detail response with settings, usage totals, Overall and the criterion breakdown. |
| POST /v1/presets | Use post and storeBody in a single batch. Bind an upload ID, receipt digest, title, tags, base scene, version and server time. Reject conflicting retries. |
| PUT /v1/presets/:id | Update title and tags using the original publication receipt and the hosted bot check. Preserve all other fields. |
| DELETE /v1/presets/:id | unpublish, bound to the ID and separate private removal digest. |
| GET /v1/presets/:id/ratings | Read up to six rows from criterion_totals by scene ID. No vote history is served. |
| PUT /v1/presets/:id/ratings/:criterion | Bind approved criterion, scoped receipt digest, integer stars 1–5 and item ID. Return fresh totals and scores in the same batch. |
| DELETE /v1/presets/:id/ratings/:criterion | clear, using item ID, criterion and scoped receipt digest. |
| POST /v1/presets/:id/actions | Count a use or download with a random action ID, server time and item ID. Return both totals. |

[Batch operations](https://developers.cloudflare.com/d1/worker-api/d1-database/) commit together. [Triggers](https://www.sqlite.org/lang_createtrigger.html) adjust the totals atomically. [UPSERT](https://www.sqlite.org/lang_upsert.html) skips identical votes. The sample [indexed score](https://developers.cloudflare.com/d1/reference/generated-columns/) smooths rankings with five 3-star votes for sorting only. Always display the true average and count.

## Support model

For this prototype the operator is the person running the local server. The [operator guide](OPERATIONS.md) covers a manual moderation decision, recovery, quotas and backups. The following support and moderation procedures are proposed for a public launch. There is no managed help desk, report queue or moderation console in the local prototype.

| Situation | Player action | Operator action |
| --- | --- | --- |
| Cannot reach Community | Keep working locally. Retry when connected. | Check service health, database binding, account quotas and the allowed site origin. Leave bundled playback alone. |
| Published scene seems missing | Check Newest and the original public scene link. | Check the listing's public ID and visibility. A missing or withdrawn ID must not silently open a different factory scene. |
| Scene will not open | Keep mine. Try a compatible Waterfall release. | Reproduce with the public ID and release numbers. Hide a broken item, fix validation or migration and retest before restoring it. |
| Lost the editing or removal receipt | Try the browser profile that published it. | Never ask for a secret. There is no identity to recover. Review takedown requests using the public scene ID and ordinary content policy. |
| Duplicate or inflated ratings | Edit the rating in the original browser. | Compare anonymous totals with vote rows. Investigate aggregate spikes. Counts cannot establish how many distinct people participated. |
| Content report | Provide the public ID and a description of the problem. | Review and hide the item if warranted. Record the content ID, reason and decision without collecting a profile. Define retention and permanent deletion before launch. |
| Data loss | A downloaded JSON copy remains usable. | Restore a tested database backup separately, verify withdrawn scenes remain hidden and confirm totals before switching traffic. |

Before public use, add reporting, restricted moderation, abuse protection, a backup and restore rehearsal and a written retention policy. Reject writes during maintenance. Disable the community endpoint in the hosted page for rollback. Existing public downloads cannot be recalled. Do not expose the local server to the Internet.

## Verification commands

Use the dedicated SSD scratch directory and Node 24. Run serially from the isolated checkout. Browser tests use muted Chrome, separate contexts and temporary SQLite databases. The multi-profile test exercises the actual Share controls and scene format with a lightweight scene host. The last three commands collect fresh screenshots and build a gallery under .cache/community-screens. The full simulator step uses software WebGPU and can take several minutes.

```sh
export TMPDIR="${TMPDIR:-$PWD/.cache/community-tools}"
mkdir -p "$TMPDIR"
export TMP="$TMPDIR" TEMP="$TMPDIR" TMPPREFIX="$TMPDIR/zsh"
export GOMAXPROCS=1
node community/check.mjs
node community/size.mjs
node --test --test-concurrency=1 community/*.test.mjs tests/scene-ratings.test.mjs
ALL_SCENES=1 node --test community/scenes.test.mjs
node community/browser.mjs
node community/offline.mjs
./community/preview.sh --d1 --test
node community/screens.mjs
node community/live-check.mjs
node community/gallery.mjs
```

The screenshots ending in 03a-title-check, 17e-owner, 17f-read-only, 17g-stale and 24-check-failed show title filtering, the publisher view, a third visitor, an interrupted refresh and a blocked bot check.

## How much space do presets take?

All 551 packaged bases fit easily in a single free D1 database. The following measurements used the 1.26.0 simulator, the same scene encoder, a new local SQLite database and the actual table definitions. No test data was uploaded. Reproduce with `node community/size.mjs`. SQLite allocation can vary between runs.

| Local measurement | Size |
| --- | ---: |
| All 551 ordinary scene exports as JSON | 101.6 MiB |
| All 551 Community bodies with built-in defaults omitted | 150.5 KiB |
| Median and largest compact body | 249 bytes and 1,292 bytes |
| Database including titles, base names, three tags, indexes and bodies | 488 KiB |
| Same database after 10 ratings per scene, 5,510 votes | 1312 KiB |
| Combined body size if all 551 posts hit the 32 KiB limit | 17.22 MiB |

An unedited factory scene needs very few settings in a compact link. A heavily edited scene can be larger. The 17.22 MiB bound covers bodies only. The service does not store the rendering engine, bundled assets or preview images. A Waterfall installation provides those and the factory settings. Storing the built-in library centrally would add a network dependency without removing that installation requirement. Only public copies go in the database.

## What $0 buys

| Limit on a Workers Free account | Allowance |
| --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100,000 requests/day across the account, 10 ms of CPU per invocation |
| [D1 operations](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read and 100,000 rows written per day, including index work |
| [D1 storage](https://developers.cloudflare.com/d1/platform/limits/) | 500 MB per database, 5 GB across the account, seven days of point-in-time recovery |

Example only. If 1,000 visitors each browse three pages and open two scenes, then the whole group casts 200 votes and posts 20 scenes, that is 5,220 API calls/day. Another 1,000 reported uses and 200 download requests bring this to 6,420 before preflights and retries. The list pages return up to 60,000 rows. Each detail request includes the scores. Measure actual rows_read and rows_written since scans, indexes and triggers affect usage. At 20 posts/day averaging 4 KiB, bodies add about 29 MiB/year before database overhead, votes and indexes. At 32 KiB each that rises to about 228 MiB/year.

Budget for refreshes separately. Three visible minutes each for 1,000 players adds roughly 3,000 requests, for about 9,420 daily in the example, plus manual refreshes and tab returns. An open scene refresh reads a single summary without settings or category data. Vote edits update those stored totals, adding writes in exchange for cheaper reads.

Check existing account usage including any analytics Worker. Free daily quotas can interrupt Community until reset. Storage stays full until data is removed or capacity increases. Profile anonymous write processing and scene validation against the 10 ms CPU limit. Keep backups and monitor usage before hitting the limit. [Workers Paid starts at $5/month plus applicable overages](https://developers.cloudflare.com/workers/platform/pricing/). No upgrade is automatic in this design.
