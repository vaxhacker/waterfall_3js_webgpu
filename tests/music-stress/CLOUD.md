# Profile WaterfallMusic on Google Compute Engine Spot

Use one dedicated, already approved VM per shard. The controller checks each
worker, uploads a clean Git revision, installs its locked dependencies and runs
Chrome, Firefox and Opera serially. It never creates, resizes or deletes VMs.
Only the operator who owns the leases should provision or retire them.

## Prepare workers

Estimate the total charge for the chosen VM count and runtime, including
disk, network, startup, profiling data, earlier spend and retries. Start with
one case to size the batch. A VM deadline includes setup and downloads.
Use the cheapest suitable approved Spot capacity and wait if unavailable.

* Require a running Spot VM with a hard runtime limit of at most one hour,
  termination action DELETE, a single auto-deleting boot disk and no service
  account. For example, the relevant flags are `--provisioning-model=SPOT`,
  `--max-run-duration=30m`, `--instance-termination-action=DELETE`,
  `--boot-disk-auto-delete`, `--no-service-account` and `--no-scopes`.
* Use matching Linux images with Node 24, npm, tar, curl, rsync and the three
  browsers installed. Minimal Debian images also need `gsettings-desktop-schemas`
  for Opera and a virtual audio output for Web Audio. A per-user PulseAudio
  session with a null sink is sufficient. Confirm the sink with `pactl list short sinks`.
  Use the normal install locations or set `CHROME_BIN`, `FIREFOX_BIN` and
  `OPERA_BIN` in the remote noninteractive shell. Allow npm registry access
  or prepare the npm cache. Keep credentials off workers.
* On the controller use Bash, Git, Node 24, rsync and gcloud with permission
  to describe the VMs. Configure noninteractive OpenSSH access by VM name as
  a non-root user with verified host keys. Set `MUSIC_STRESS_SSH_CONFIG` to
  an absolute config path without spaces to use a separate host file. An SSH alias can use
  `ProxyCommand gcloud compute start-iap-tunnel %h 22 --listen-on-stdin --project=PROJECT --zone=ZONE`
  for private instances. The controller checks the instance ID over SSH
  before transferring source. It sends tracked build inputs from HEAD and
  leaves the Git directory, local caches and account files behind.

## Run from the repository root

Set `PROJECT` and `ZONE` to your approved project and zone. Replace the sample
VM names with your prepared workers. This pilot runs three cases.

```sh
tests/music-stress/cloud.sh "$PROJECT" "$ZONE" wfm-a 1/1 1 --debug
```

Once the pilot fits the budget and remaining time, divide 100 scenarios per
browser across two workers. The count stays the same on each command. Use
distinct one-based shard indices and identical source, count and debug mode.

```bash
tests/music-stress/cloud.sh "$PROJECT" "$ZONE" wfm-a 1/2 100 &
first=$!
tests/music-stress/cloud.sh "$PROJECT" "$ZONE" wfm-b 2/2 100 &
second=$!
failed=0
wait "$first" || failed=1
wait "$second" || failed=1
test "$failed" -eq 0
```

Each command prints its unique local directory under `.cache/music-stress`.
`source.txt` records the revision, VM ID, machine type, runtime cap and shard.
`worker.log` streams the install and test output. `results/` receives snapshots
roughly every 20 seconds and a final copy, including profiles and failed
cases. A nonzero worker status, missing report or failed final transfer fails
the command. Checkpoints and profiling add load, so compare like runs.

Pass only the two completed batch directories to the report command. Expect
300 distinct results for the example. Keep the pilot separate.

```sh
node tests/music-stress/report.mjs "$FIRST_DIR/results" "$SECOND_DIR/results"
```

After preemption, preserve the logs and partial results. For example, if the
first shard stopped, use its local directory to restore completed cases on a
matching, approved replacement. Keep the commit and arguments unchanged.

```sh
MUSIC_STRESS_RESUME="$FIRST_DIR" tests/music-stress/cloud.sh "$PROJECT" "$ZONE" wfm-c 1/2 100
```

Each attempt gets its own directory. If no checkpoint arrived, omit the
variable and repeat just that shard. Compare earlier failures with the new
report. Do not merge duplicate attempts.

When the batch finishes or aborts, return the leases promptly. The owner
should verify that each instance and its boot disk disappeared, including
after automatic termination. Record Spot pricing, actual usage, retries and
the results paths in the release handoff.
