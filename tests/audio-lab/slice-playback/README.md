# Which part of a slice repeats?

A four-way roll can retrigger the attack of a hit or repeat the quieter tail from an earlier pass. This offline probe puts an independent marker on each stereo channel so the choice is measurable even through a delayed or attenuated path.

Run from the repository root with Node.js 20 or later.

```sh
node tests/audio-lab/slice-playback/check.mjs
```

The check runs entirely in memory. It tests channel routing, reverse and muted slots, 230 numeric pan positions, four smoothing settings and four candidate capture locations. It also tests a dry return and swapped channels. Neither should identify a repeated source.

## Model and evidence

This experiment models separate left and right histories and a delay before repeat capture. The delay spans a cycle minus one step. The model assumes that capture reads the most recent fragment ending at the delayed trigger. It uses integer frames, steady clocks, a filled buffer and a settled wet path.

For a cycle of B frames, a step of S frames and r repeats, the fragment length is M = S / r. At boundary t the predicted interval is **[t − B + S − M, t − B + S)** in the shuffled stream. Direct playback (r = 1) uses the current slot. Reversing that earlier slot turns the tail into the original attack read backwards. The model keeps source selection independent of read direction. In `reorder`, negative indices request a reversed slot and zero requests silence. That signed notation is local to this test.

The repeat envelope uses a linear rise and fall, each spanning a fraction max(2, Smooth) / 200 of a fragment. Even at zero the predicted edge lasts 1% of the fragment. A sampled ramp starts at zero and would reach zero again exactly at the next boundary. The last sample before the boundary retains one frame's gain increment. The main splice control and the ramp for switching between repeat and direct playback are separate and excluded here.

Pan is a stationary stereo balance. For one-based row j among R rows the model interpolates from the high endpoint to the low endpoint with fraction (j − 1) / (R − 1). It scales the resulting −50…50 range to angles 0…π/2 and multiplies the two channels by √2 cos(angle) and √2 sin(angle). Center gives unity in both channels. A left-only marker stays on the left. The numeric row direction follows the audio mapping. To check the visible orientation, measure rows 3 and 7 of 9 with a left-only signal. The predicted left gains are 0.5412 and 1.3066 respectively.

These are predictions from routing and control ranges. The checks use synthetic signals. Actual host scheduling, row orientation, first-pass history, fractional fragment rounding and the compiled reader's splice envelope still need a device render.

## Identify the repeated fragment in memory

The test builds two arrays with independent sample markers. It inserts a delay of one cycle plus 73 frames, then substitutes a known fragment four times at the fourth step of the final bar. The other three candidate positions also include 17 frames of trigger displacement. One channel is attenuated and the other is attenuated and inverted. This checks whether the detector recovers both the delay and the source location.

The detector uses the middle of step three in bar four as a reference on each channel. It checks zero, one and two cycles of overall delay with a ±128-frame search around each. It then matches 256 frames from the middle of each repeat using the same search radius. Each reported offset is relative to the start of the test step after removing the reference delay. A negative correlation indicates inverted polarity.

| Candidate | Expected offset in frames | Meaning |
|---|---:|---|
| previousTail | −87,000 | Last quarter of the same slot one pass earlier |
| previousHead | −96,000 | First quarter of that earlier slot |
| currentHead | 0 | First quarter of the current slot |
| recent | −3,000 | Fragment just before the current slot |

All eight matches must agree on a source and reach 0.9 absolute normalized correlation. Otherwise the result is `inconclusive`. A missing reference, changed channel routing or a delay outside the search range can cause that result. A dry return should match only the first fragment on each side. The test uses no factory pattern or source audio.
