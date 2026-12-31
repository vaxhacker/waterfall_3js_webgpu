# How burst length changes limiter recovery

At the same 200 ms release setting, a 5 ms burst left **0.88 dB** of gain reduction about 10 ms after it ended. A one-second burst left **5.61 dB**. In this test the same quiet carrier came through 4.73 dB lower after the sustained burst.

These observations come from measurements of a reference peak limiter. This lab fits a model to the slow gain stage. It does not identify the internal implementation or alter application playback. The tests use synthetic samples and rounded readings. They run offline with Node.js, without a plugin or audio device.

## Try it

Run from the project root.

```sh
node tests/audio-lab/limiter/check.mjs
node tests/audio-lab/limiter/trace.mjs 5 200 -6
node tests/audio-lab/limiter/trace.mjs 50 200 -6
node tests/audio-lab/limiter/trace.mjs 1000 200 -6
```

The trace takes burst length in milliseconds, release in milliseconds and burst peak in dBFS. It prints a CSV row at 1 ms after the level drop and whenever the strongest follower changes. For the 50 ms example, the model selects followers 2 through 7 in succession. The first change happens at 3.69 ms. The gain returns to unity at 102.71 ms. Follower labels and switch times are predictions.

## Why the slopes change

Each channel takes the absolute peak of the **next 128 frames**, excluding the current frame. Link moves its peak toward the larger channel peak. The peaks can occur at different instants. For driven peaks of 1 and 4, a 40% link produces targets of 2.2 and 4.

Eight followers independently smooth that target. Follower `k` has attack time `1 + 31 k/7` ms and release time `2 + (releaseMs − 2) k/7` ms. Each sample closes the fraction `1 − exp(−1/(48 timeMs))` of the gap to the target. The largest envelope determines gain as `1/max(1, envelope)`. A short hit lets the fast followers build up most. A long loud section gives the slower ones time to catch up and dominate the tail.

In `recovery.mjs`, call `recovery(left, right, options)` for the left side and swap the inputs for the right. Supply equal-length, latency-aligned sample arrays at 48 kHz. The returned `gain` is linear, before output trim. The corresponding `winner` is −1 at unity. The default drive is a linear factor of 4. Link and Transient are fractions from 0 to 1. Transient blends the slow gain toward unity by half the square of the setting. The offline calculation assumes silence beyond the arrays, so include a quiet tail.

## Measurement protocol

A continuous 3 kHz sine starts at −36 dBFS. After 200 ms, its amplitude rises to the test peak for one burst and drops to the original level. Both channels carry the same signal. The panel used Drive +12, Output 0, full link, shape C, Transient 0, Detector Order I, and disabled oversampling, levelling and quantization. The output was aligned by the reported 159 frames.

The nominal 200 ms setting used normalized Release 0.7237. The fitted terminal time was 199.986746 ms. For the 72 readings in `check.mjs`, measure `20 log10(abs(4 input/output))` four frames after each indicated millisecond, on a carrier peak. The table below gives a subset for a −6 dBFS burst.

| Burst | Cut at 1.08 ms | Cut at 10.08 ms | Cut at 40.08 ms | Cut at 90.08 ms |
| --- | ---: | ---: | ---: | ---: |
| 5 ms | 3.34 dB | 0.88 dB | 0.00 dB | 0.00 dB |
| 50 ms | 5.84 dB | 4.85 dB | 2.79 dB | 0.51 dB |
| 1000 ms | 5.99 dB | 5.61 dB | 4.36 dB | 2.28 dB |

Four separate Transient observations use a 16 ms burst and 1000 ms release. Those tests average power for 160 frames starting 480 frames after the drop, then subtract the nominal 12 dB. A linear factor of 4 is 12.0412 dB, so the two measurement conventions differ slightly.

## Limits

Across 80 original burst tests at 48 kHz, the largest slow-stage error from 1 ms after the drop was 0.000022 dB over 1,571,640 samples with absolute input above 0.004. The public check repeats a small selection of readings. It also verifies stereo linking on synthetic staggered peaks.

During the **first millisecond**, the largest error reached 1.11 dB. A separate asymmetric stereo test with 40% link and zero Transient had a worst error of 0.78 dB. A fast peak catcher still matters. This model offers no ceiling guarantee, true-peak protection, or validation at other sample rates.
