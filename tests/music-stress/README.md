# WaterfallMusic stress tests

Run from the repository root with Node 24, the dependencies from `npm ci --ignore-scripts`
and installed browsers. The worker builds the real Music page once, serves it on
loopback and opens a new muted, headless browser and profile for each case.
Use `CHROME_BIN`, `OPERA_BIN` and `FIREFOX_BIN` for nonstandard installations.
A missing or mismatched browser fails its case. The default is one Chrome smoke test.

```sh
npm run test:music-stress -- --browsers chrome,firefox,opera --debug --profile
npm run test:music-stress -- --preset stress --browsers chrome,firefox,opera --list
npm run test:music-stress -- --preset stress --live-rack --depth 8 --browsers chrome,firefox,opera
node tests/music-stress/run.mjs --help
node --test --test-concurrency=1 tests/music-stress/*.test.mjs
```

## Size the workload

The stress preset crosses four rack families with five editing modes at two
viewport sizes, for 40 cases per browser. Increase `--count` for new seeds.
Each mode runs six bursts of eight operations by default in this preset.
The soak preset runs 300 smaller bursts per case. Size the first run before
scaling out. A single saturated desk can occupy both cores of a small VM.

* `mixed`, `synth`, `drums` and `effects` vary instruments, generators, MIDI
  processors, inserts and sends. Each desk has up to 16 MIDI tracks and 16
  audio outputs. Instruments 17 through 32 layer onto existing channels.
  Depth includes the first instrument on each track. Sequencers and additional
  layered instruments are separate. Depth 8 with 32 instruments installs
  144 active devices plus 16 PX sequencers.
* `--live-rack` replaces the first two secondary instruments with Trail Glass
  and Facets to exercise retractable and regular live MIDI scheduling. It
  defaults to 32 instruments and accepts 18–32. All primary voices, the
  seeded draws and the device count stay the same at a given size. Results
  include `metrics.buffering` just before stop. A missing voice, missing
  Wasm workspace or inactive schedule fails the case. A steady run can
  legitimately have equal lookahead windows.
* `mix` changes routing, faders and device settings. `score` edits steps and
  timing. `windows` cycles panels and device chains. `storm` combines all
  three. `baseline` keeps playback running for the same number of frame
  turns without edits. Compare per-frame statistics, as wall time varies.
* `desktop` and `phone` select 1440×900 and 390×844 CSS pixels. Both exercise
  the mounted desk through its commands and public APIs. They do not emulate
  phone hardware, external MIDI, physical input or speakers.

For a focused maximum rack, use a short run first. Repeat with `--mode baseline`
to isolate the cost of edits on the same rack.

```sh
node tests/music-stress/run.mjs --browsers chrome,firefox,opera --seed 314159 --instruments 32 --depth 8 --rounds 4 --burst 8 --timeout 190 --debug --profile
```

## Measure strip inserts

Run the same rack with each selected insert left out during construction.
Use one option per run. For example, compare a full rack to one without
Tape and one without any of the seven stress inserts.

```sh
measure_rack_inserts() {
  node tests/music-stress/run.mjs --mode baseline --family effects --seed 314186 \
    --live-rack --depth 8 --drain-ms 10000 "$@"
}
measure_rack_inserts
measure_rack_inserts --omit-insert Tape
measure_rack_inserts --omit-insert all
```

Use the exact names Drive, Glue, AUDIOWARMER, Reverb, SPACEDUB, Avenue,
Tape or `all`. Depth and seeded decisions stay fixed. No replacement fills
an omitted slot. The recorded `rack.omitted` counts plus `rack.inventory`
must match the full rack. A missing target or a remaining selected insert
fails the case. `all` leaves channel processors, sends and returns in place.
Choose an explicit mode other than `mix` or `storm`, since those pick edits
from installed devices. Compare matched runs in both orders. The difference
includes changes in the signal fed to later stages. Measure processor
time separately.

## Isolate mixer edits

Keep the seed, rack, viewport and pacing fixed. These extra modes run only when
selected explicitly. The usual stress preset still runs 40 cases per browser.

* `midi` writes channel pan and volume together. `audio` sets the corresponding
  audio strip level in dB. Both use the same seeded sequence of channels.
* `route` swaps the destinations of two MIDI channels per action. It needs at
  least two instruments. `baseline` uses the same timing with zero edits.

```sh
for mode in baseline midi audio route; do
  node tests/music-stress/run.mjs --browsers chrome,firefox,opera --mode "$mode" \
    --seed 41805 --family effects --live-rack --depth 8 --viewport phone \
    --rounds 6 --burst 4 --gap-ms 100 --drain-ms 1500 --timeout 130
done
```

To isolate a single change, pin an installed MIDI channel. `--midi-step pan`
or `volume` moves that control by one unit, down at 127 and up otherwise.
`repeat` writes the existing volume as a control. Inspect `gestures.lastMidi`
for the last channel, field, values and performance revisions.

```sh
node tests/music-stress/run.mjs --mode midi --channel 12 --midi-step pan \
  --seed 41805 --family effects --live-rack --depth 8 --viewport phone \
  --rounds 1 --burst 1 --settle-ms 340 --drain-ms 4000 --debug --profile
```

`--settle-ms` waits before the first round. `--gap-ms` waits after each round's
frame, including the last. `--drain-ms` gives deferred work more time before
measurement ends. Each defaults to zero and accepts up to 60000 ms. These
waits count toward the case timeout and the measured window. Inspect
`metrics.frames.max` for an isolated stall that can fall outside p95.

To compare mixes at the same input rate even when a browser stalls, use
`--cadence-ms` in place of `--gap-ms`. This schedules every burst up front.
The following case schedules 24 writes over 500 ms.

```sh
node tests/music-stress/run.mjs --mode midi --seed 41805 --family effects \
  --live-rack --depth 8 --viewport phone --rounds 6 --burst 4 \
  --settle-ms 340 --cadence-ms 100 --timeout 130
```

`gestures.timing.maxLateMs` reports the worst delay starting a burst.
`commit.fromDeadlineMs` and `commit.fromLastWriteMs` time the first observed
completed handover from the scheduled and actual end of the gesture. They
include the final frame, any requested drain, the fade and, on a live rack,
the wait for coverage at the current audio sample. Leave the drain at zero
for a latency probe. These times do not measure speaker output latency.

## Check audio progress

Use `--min-clock-percent 80` to require the audio clock to advance by at
least 80% of elapsed wall time. Allow several seconds with `--drain-ms`
for this check. A short burst can span only a few audio blocks. A slow
clock may indicate an overloaded graph or a slow virtual sink. Compare
the same desk playing without edits and a small desk on the same sink.

`metrics.audio.rawCounters` preserves monotonic native deltas. Loss totals
and `--max-underruns` exclude counters covering less than 80% or more than
120% of wall time, or reporting loss longer than either interval.
`counterMismatch` marks these cases. The native estimates do not measure
physical output. For live racks, `metrics.lateRefills` counts new late
refills during measurement. The buffering snapshot also includes startup.

For live edits, `commit.refills` includes observations through the final
crossfade and coverage check. It is null on error or a counter reset.
`late` counts late refill starts. `uncoveredMs` sums audio time past the
published regular schedule. `unreservedMs` counts the portion also past
the reversible voices' reserve. Each refill and schedule publication
checks the previous horizons, including extensions between refills. The
first interval may straddle the start of measurement. A handover can book
outgoing notes before the new schedule is published. These gaps alone
cannot tell whether a note was due or the output dropped a sample.

## Read the measurements

The worker waits for a nonzero master signal and moving transport before
measuring. Each burst yields a frame to the desk. For music edits the page then
waits outside the measured interval for the final revision to reach the
transport, render jobs to clear and the audio clock to pass the booked
crossfade. Live racks must still have notes scheduled beyond the observed
audio time. The original case deadline still applies. `commit.firstCoverage`
captures the first observation after the final revision and fade. Subtract
its `scheduledUntil` from `now` to see how far behind the rack was in audio
seconds. Subtract its `waitMs` from `commit.waitMs` to measure the subsequent
wait in wall time. A positive final margin cannot prove continuous playback. The result stores the initial pending state in `editAtEnd`
and this extra time in `commit.waitMs`. A
gesture counts an accepted operation, including window toggles and repeated
values. The final check cannot prove that every intermediate edit or each
individual voice produced an audible sample.

The report separates completion from audio loss. Page errors, missing devices, rejected edits,
missing frames, interrupted playback and timeouts fail a case. Use
`--max-p95 50` to limit the 95th percentile of frame gaps in milliseconds,
`--max-gap-ms 150` to limit the longest measured interval, or
`--max-underruns 0` to require a measured zero. The latter fails when
the counter is unavailable. These sample limits are optional.

Each run prints its directory under `.cache/music-stress`. Supply a new
`--out DIR` for a fixed destination. The plan records the build and harness
digests, settings and replay commands. Each case saves its own `result.json`
with the actual browser version, host resources, rack inventory, startup
times, actions, frame gaps, timer delays, long tasks, observed heap usage and
audio counters. The desk treats deferred ResizeObserver delivery as layout
work for the next frame. The report counts these separately from exceptions.
Unavailable metrics are null. Distributions sample up to 4096
values per metric and retain exact counts, totals and maxima. Short runs have
few frames, so check sample counts before interpreting percentiles.

* `--debug` saves the readable bundle and source map, prints phases and records
  the slowest observations. Default runs use a minified test bundle.
* `--profile` saves Chrome and Opera page CPU samples in `page.cpuprofile`
  and Firefox's full native recording in `firefox.json.gz`. The Firefox
  ranking counts the innermost app frame between `music-stress-start` and
  `music-stress-end` on the page's main thread. Chromium counts self samples.
  The top functions link back to original source locations when available.
  Compare rankings within the same engine, machine type and build options.
  A renderer crash or timeout may prevent a profile from being flushed.
* The audio clock measures context progress. Browser playback counters
  describe device time, which can differ from elapsed wall time. Glitches
  on a shared virtual CPU and virtual sink need confirmation on target hardware.

`report.json` ranks completed cases by browser. Inspect failed cases separately
and replay with the command in their records. Repeating the invocation with
`--out DIR --resume` retains matching completed records, including failures,
and runs any missing cases. Use a new directory for a fresh measurement.

## Distribute a batch

Run one serial worker per machine. The same seed and full case count go to
each worker. Shards rotate workloads between machines. Combine results only
from one complete set of shards. The report rejects missing or duplicate cases.

```sh
node tests/music-stress/run.mjs --preset stress --count 100 --browsers chrome,firefox,opera --shard 1/2 --out .cache/music-stress/first --profile
node tests/music-stress/run.mjs --preset stress --count 100 --browsers chrome,firefox,opera --shard 2/2 --out .cache/music-stress/second --profile
node tests/music-stress/report.mjs .cache/music-stress/first .cache/music-stress/second
```

See [Google Cloud workers](CLOUD.md) for verified Spot execution, checkpoint
retrieval and resuming after preemption.
