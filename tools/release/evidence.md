# Release evidence and time accounting

Use the release checkout or any local Git clone containing the candidate commit. Run after verification. The report covers only the jobs in the plan. Keep the original release audit, artifact checks and decision with the release owner.

    node tools/release/evidence.mjs collect /path/to/plan.json /path/to/new-report.json
    node tools/release/evidence.mjs compare /path/to/earlier.json /path/to/later.json

## Collect a completed release

This example describes three original receipts for five stages of 1.21.0. Set the full commit and tree IDs, absolute physical checkout, original launcher receipt directory and path to the completed audit. Update the package version and count from the approved inventory for each release.

```json
{
  "head": "FULL_COMMIT",
  "tree": "FULL_TREE",
  "checkout": "/release/rc210",
  "receipts": "/release/checks",
  "audit": "/release/audit-210d.json",
  "jobs": [
    { "name": "interface", "stages": ["interface"], "browser": { "version": "1.21.0", "files": 772 } },
    { "name": "windows", "stages": ["windows", "toolbar"], "browser": { "version": "1.21.0", "files": 772 } },
    { "name": "changedControls", "stages": ["all", "phone"] }
  ]
}
```

Give each job a unique name from the completed audit's proof object. Use only original receipts with explicit Starting and Finished lines. A completed audit supplies the original check ID, log SHA-256, recorded mask and log filename. Package jobs additionally use the audited group names, build stamp, verification count and package pin. The command requires the original job to be direct, successful and recorded on the given commit, tree and checkout. Refer to the original receipt for a shared result. Do not splice retries together.

For an independent measurement omit audit and provide check and sha256 on every job. Use the SHA-256 of the raw log bytes, excluding the launcher's display header. For browser jobs provide the exact packageLine and a reviewed groups array. When using browser timing output, add timings set to true, requested set to the expected worker count and alone set to the complete list of isolated group names. One timed suite is supported per receipt. The CLI checks the group inventory, concurrent sessions and isolation. Keep the existing checks for actual app behavior and saved artifacts in place.

The seconds object gives elapsed wall time between the first start and last end, occupied time across the union of intervals, overlap as summed job duration less occupied time, and gaps between jobs. Queue time is summed separately. Gaps in a subset can include other work. Submitting the same output path twice fails.

## Compare declared inputs

For a deterministic offline job, supply an optional inputs object with files (nonempty repository-relative file list), argv (exact command and arguments) and environmentDigest (lowercase SHA-256 of the reviewed tool, external script and environment manifest). Keep secrets out of plans. Include every dependency and the case list. Each snapshot uses the file modes and Git blob IDs at the job commit. A missing file or symlink fails collection.

Compare two fresh reports by job name. Missing declarations produce no match. The output includes the two heads and receipt IDs, equality of declared inputs and raw logs, and always sets skip to false. Log times can change even for identical results. This comparison cannot discover undeclared dependencies or establish equivalent coverage. Run all required jobs on every candidate.
