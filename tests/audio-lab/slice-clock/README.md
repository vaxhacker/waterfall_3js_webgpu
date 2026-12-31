# Slice timing after a step-count change

Run from the repository root with Node 20 or newer.

```sh
node tests/audio-lab/slice-clock/check.mjs
```

This offline experiment compares two possible timing rules for a linked freeze. It uses synthetic transport frames and invented pattern data. The two rules make different predictions after a step-count edit. These synthetic tests cannot determine which rule a particular device uses.

## A test with a 50 ms difference

Use one 4/4 bar at 120 BPM, with 48,000 frames per second. Change eight steps to five exactly 3/8 of the way through the bar. Engage linked freeze on the third step of the new grid, after frame 38,400 and before frame 46,560. Use a constant signal, a 55% gate and no smoothing or other effects. Frame zero is the start of the bar.

| Rule | Phase halfway through the bar | First closing edge after frame 40,000 | Gate at frame 48,000 |
| --- | ---: | ---: | --- |
| Preserve local phase on resize | 0.625 | 46,560 | Closed |
| Lock to the resized grid | 0.500 | 48,960 | Open |

The old clock completes exactly three steps before the change. A continuous clock then runs five steps per bar for another 1/8 bar, advancing 5/8 of a step. A locked clock reaches 2½ steps at halfway. The difference is 1/8 of a 400 ms step. Compare edges relative to the frame where the edit actually took effect, correcting for any processing latency. A late control update changes the prediction.

## Running other experiments

`SliceClock` takes a fixed cycle length in frames and an initial step count. Feed it nonnegative absolute transport frames. `queueSteps` replaces the pending count. Call `pulse(frame)` on the actual control event to apply the last edit. Read positions from that frame onward. The clock retains phase through multiple edits and loop wraps. A second test checks every frame across three cycles of an uneven 997-frame grid.

`read(frame, options)` uses one-based steps. The current transport step, the held playback slot and the effect lane can differ. Set `held` to a valid step and `link` to true to hold the lane index while its gate phase advances. Set `relock` to true to test the second rule. A held step without Link leaves the lane following transport. The raw gate opens strictly below its threshold, from 0 to 1. The stutter phase uses the transport subdivision even when the linked gate follows the continuous clock.

- **Control delay.** A hypothetical 1 ms delay into a 250 ms step consumes 1.6% of a four-way repeat and 12.8% of a 32-way repeat. The test measures the phase offset. It makes no assumption about the actual scheduler delay.
- **Gate smoothing.** With 25 ms open, 25 ms closed and a 100 ms linear ramp restarted at each edge, gain settles between 3/7 and 4/7. Each half-cycle traverses one quarter of the remaining distance. The check compares the analytic steady state against repeated ramp updates. The raw threshold test uses no ramp.
- **Recall.** A session can have different live and stored grids for the same selected slot. The example retains both, saves edits when leaving a slot, and models Copy as remembering a source slot. A second edit before switching slots then follows the later Paste. The experiment covers populated, distinct slots only.

The harness leaves the pulse frame, held index, gate fraction and repeat count to the caller. It does not simulate tempo changes, first buffer fill, editor persistence, random variation, or proprietary DSP internals. Running it changes no application playback or saved state.
