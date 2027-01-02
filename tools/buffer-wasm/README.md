# WaterfallMusic buffering

The transport schedules audio against one Web Audio clock. One Wasm program
plans refills, gate edges, edit timing, crossfades and preview depth. Its
memory contains timing data. There is no extra queue of samples between the
mix and the speakers.

```text
          Dungeon level 1                            level 2

   Play, seek, change output                   renderer has a new plan
             |                                           |
             v                                           v
   @---------[short]-------------[reserve]---------------+-------> seconds
   now        streams            cancellable voices      handover
              inserts            may go this far         one clock
              cold keys                                      |
   keys ---> separate preview                                 |
   gates --> 800 ms, refill at 400 ms ------------------------+
```

## Inside the bag of holding

* The page compiles the 1,369-byte embedded program while reading the saved
  song. It creates the first instance before mounting the desk. Concurrent
  callers share a promise. A refused compile or first instance leaves the
  cover in its failure state until Reload. The SDK exposes the cause.
  Synchronous callers use the same program and must await any preparation
  already in progress. There is no JavaScript scheduling substitute.
* Each transport gets a private workspace. A preview context, a standalone
  envelope call and an offline render have independent scratch. A 64 KiB
  page holds a 1 KiB header and two banks of 2,016 records. Reserve one
  record in each bank for time zero. Larger plans request whole fixed
  pages before the call, up to 16,384 pages. Memory never grows during a
  kernel call. The module imports only its memory.
* `kernel.wat` documents byte offsets, stable tie handling and the signed
  velocity counts. The bridge decodes MIDI, validates the events and
  applies the return cut for Ping-Pong. Wasm merges all events and packs
  the gain changes. The host publishes results only after the call returns
  and checks its output bounds. Ordinary JavaScript objects hold the
  outgoing lap so that the next lap can reuse the same banks immediately.
* `plan` computes the regular horizon and the extra time for cancellable
  voices. After a long tick, the latter can reach 300 ms. It decays by
  50 ms per second and resets after a gap longer than half a second.
  Explicit horizons and offline rendering keep their fixed timing.
  A known blocking edit can cover two seconds or the prepared horizon,
  whichever is longer, up to the score boundary.
* The rack host records the actual voice objects booked for a pulse.
  It visits the remaining voices and inserts at the regular deadline.
  Rechecking a pending plan compares both sets of calls. A jump or a
  committed replacement withdraws the speculative part. A listening
  modulator keeps the rack on the short window so every voice gets a
  current reading. A panel strike remains owned by the player.
* `edit` can collect note edits for 4–8 ms when the output batch is known,
  at most 32 ms and the rack has no timing pressure. Other note edits keep
  16 ms. The 16 ms installation lead stays the same. `handover` tests five
  gaps against attacks from both sides, then picks the widest available
  shorter fade if necessary. All players, gates and rack voices change at
  the same boundary.

## Reproduce the measurements

From the checkout being measured, use Node 24 and installed dependencies.
Point `BENCH` at the directory containing this revision of the scripts,
including when running inside the baseline checkout. The browser driver
accepts `CHROME_BIN`, `FIREFOX_BIN` and `OPERA_BIN`.

```sh
BENCH="$PWD/tools/buffer-wasm"
node "$BENCH/bench.mjs"
node "$BENCH/latency.mjs" chrome firefox opera
node "$BENCH/latency.mjs" --chosen firefox
node --test --test-concurrency=1 tests/sdk-music-buffering.test.mjs tests/sdk-music-scheduler.test.mjs
node tools/release/wasm.mjs --check-source
```

The last command checks the readable source with WABT 1.0.39. After editing
the WAT, run `node tools/buffer-wasm/generate.mjs` once and repeat the
check. The program ships inline and needs no network request.

## 1.32 experiment

Baseline `6cbc555d5`, one Debian 12 e2-standard-2 Spot VM, AMD EPYC 7B12,
Node 24.22.2. The first experiment includes MIDI decoding, the complete
envelope plan and copying every result back to host objects. Each revision
ran twice in A/B/B/A order. Every input size produced identical edge
counts and SHA-256 hashes across all four runs. Times below are the means
of the two per-run CPU means. Each run measured 41 warmed batches.

| Notes | Edges | Baseline ms per call | Wasm ms per call |
| ---: | ---: | ---: | ---: |
| 16 | 11 | 0.008 | 0.002 |
| 256 | 111 | 0.121 | 0.034 |
| 1,024 | 430 | 0.520 | 0.149 |
| 8,192 | 3,427 | 4.887 | 1.412 |

The first unprepared 16-note SDK call took 1.55 ms with Wasm and 0.67 ms
on the baseline. A separate eight-lane test with 64 notes per lane, 12
warm-up edits and 48 measured edits per run used a simulated 16 ms clock.
Mean thread CPU across the two runs went from 13.70 to 13.06 ms per edit.
The handover and gain traces matched. The coarse clock kept median
handover at 32 ms on both versions.

### Rendered frame latency

The browser experiment uses an isolated project and transport in the
Music page, with a constant signal into a real gain node and a silent
AudioWorklet. It stamps the edit on the audio clock, skips four warm-ups
and measures 32 changes against the first rendered sample at the new
gain. The raw context requested 512 frames at 48 kHz. A virtual output
sink supplied the clock. No loudspeaker or physical input was measured.

| Browser | Median ms before → after | p95 ms before → after |
| --- | ---: | ---: |
| Google Chrome 159 | 29.3 → 16.0 | 50.7 → 29.3 |
| Opera 143 | 33.3 → 16.0 | 50.7 → 29.3 |
| Firefox ESR 153 | 34.7 → 34.7 | 42.7 → 42.7 |

The raw Firefox context reported zero base latency. Without a known
batch the edit window stays conservative. The `--chosen` mode also checks
the path through the desk's saved audio settings. The shorter collection
window explains the latency improvement. The CPU experiment measures the
separate effect of changing the envelope algorithm.

### Stalls and startup

With 128 scheduled events per lane at 120 BPM, a simulated mixed rack
delivered all events on a steady clock. Over 31 injected gaps of 128 ms,
Trail Glass missed 12 notes before and one after. At 256 ms it missed 43
before and two after. Faucet Facets stayed on the regular clock and missed
12 and 43 respectively. Neither run sent a duplicate. These are dispatch
counts on a test clock. The first stall remains unpredictable.

The ordinary loopback desk completed Play and 20 edits in each browser
with zero reported CSP violations. A second run supplied a policy that
allowed the page scripts but denied Wasm compilation. All three left the
desk closed and displayed Reload. Allowing Wasm compilation in the test
policy restored startup in all three. This experiment leaves deployment
headers unchanged.
