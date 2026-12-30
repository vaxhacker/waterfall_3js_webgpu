# Operating a hosted Community

This guide covers a future public launch. The local previews and the private Cloudflare test are isolated from the live game. One maintainer could review reports manually and check usage weekly. Keep the simulator and its built-in scenes independent of Community.

## Target budget of $0 per month

Keep static hosting unchanged. Use one Worker, one D1 database and one [free managed Turnstile widget](https://developers.cloudflare.com/turnstile/plans/) for publishing and changes to titles or tags. Rating, browsing and using a scene do not display a challenge.

| Free allowance | Limit |
| --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/limits/) | 100,000 requests/day per account, 10 ms CPU per request |
| [D1 queries](https://developers.cloudflare.com/d1/platform/pricing/) | 5 million rows read and 100,000 rows written daily per account |
| [D1 storage](https://developers.cloudflare.com/d1/platform/limits/) | 500 MB per database, 5 GB per account |

For example, 1,000 daily visits with three list pages, two previews and three refreshes each generate 8,000 requests. Add 20 posts, 200 ratings and 1,200 use or download events for **9,420 requests/day** before retries and preflights. At 4 KiB per post, bodies alone add about 29 MiB/year.

Measure publish CPU, storage and actual rows read and written, including scans, triggers, indexes and receipt cleanup. Allow for other apps sharing the account. Daily quotas reset at midnight UTC. Full storage needs cleanup.

## Handle a report

Before launch, provide a private reporting channel and publish retention periods for hidden posts and backups. Ask for the public listing ID and a brief reason. Never collect receipts, IPs or profiles. Only the original profile holds the receipt for editing or removing a post. Lost receipts cannot be recovered.

Review the listing for spam, personal details or a broken scene. Record only the ID, reason, decision and date. In a restricted operator session, [bind](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) the public `pub-…` ID to `?`. Run **one** statement per decision and verify one row changed.

**Hide**

```sql
UPDATE presets SET visible = 0 WHERE id = ? AND visible = 1;
```

Check that lists and totals omit the ID and the direct link returns 404. Downloaded copies remain usable.

**Undo a mistaken hide** only after reviewing the decision. If the publisher withdrew while the post was hidden, this statement changes zero rows. Leave it hidden. The database blocks setting visibility on a withdrawn row. Migration 3 treats every previously hidden row as withdrawn.

```sql
UPDATE presets SET visible = 1 WHERE id = ? AND visible = 0 AND withdrawn = 0;
```

## Recover from an incident

- **Outage or abuse.** Check quotas, errors and Turnstile. Pause affected writes at the API. Keep publishing closed if verification fails. A [Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) leaves D1 unchanged, so check schema compatibility first.
- **Backups.** Save a [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) bookmark before migrations. The free plan retains seven days of history. Schedule [SQL exports](https://developers.cloudflare.com/d1/best-practices/import-export-data/) off peak because they block queries. Encrypt the files and rehearse imports into an empty, isolated database.
- **Data loss.** Take Community offline, preserve the current state and hidden IDs, then recover from a known good point. Time Travel overwrites the database. Reapply later withdrawals and hides, keep uncertain posts private, verify scene links and compare rating totals with vote rows before reopening.
