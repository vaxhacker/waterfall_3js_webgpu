# Tape transport, replay and the sound of a fast search

Turn the wheel slowly. You should hear the direction change. Throw it hard and you should still recognize the rhythm of the recording without a piercing whistle. Stop the wheel and the head should go quiet. Select Live and the unaltered speaker feed should return.

This is a listening target. The measurements below can catch particular defects. Only a level-matched listening review can decide whether a sound is pleasant.

For the wider study, start with [wire, tape materials and multitrack recording](TAPE-MEDIA.md). Then try [the head geometry bench and speed experiments](TAPE-PHYSICS.md) or follow a [PDP-11 and VAX drive between records](TAPE-DATA.md).

## Follow the tape

1. The supply reel pays out tape. The take-up reel collects it. As the radius of a pack changes, its angular speed changes even at constant tape speed. With no slip, angular speed in radians per second equals tape speed divided by pack radius. The motors manage tension and braking. A conventional capstan and pinch roller set the linear speed across the heads. Some transports use a different drive arrangement. [Tape machines and alignment](https://www.soundonsound.com/techniques/analogue-tape-machines) and the [Ampex ATR-100 manual](https://ampex.sufficiently.com/files/Ampex_ATR-100/ATR-100-1-MASTER.pdf#page=19) give useful contrasting examples.
2. On a three-head deck the erase head clears the track. The record head writes a magnetic pattern. High-frequency AC bias improves linearity. Formulation, bias and input level interact. More level can compress peaks and change the harmonics. Overbias can cost high-frequency response. Compare the [AES study of bias and input level](https://aes.org/publications/elibrary/elibrary-page/?id=19765) with [Chowdhury's physical model, sections 2–4](https://www.dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf#page=3).
3. Moving flux induces the replay voltage. At 15 inches per second, a 1 kHz tone occupies 0.015 inch per cycle. At 7.5 the same recorded pattern plays at 500 Hz. Reversing the direction reverses the order. A parked head cannot keep emitting a constant audio sample. Replay EQ, the gap, tape thickness, contact and head alignment all affect the recovered spectrum. Short wavelengths are especially sensitive to spacing and azimuth errors. Head contour can create a speed-dependent bass lift. See [magnetic tape replay practice](https://www.canada.ca/en/conservation-institute/services/conservation-preservation-publications/technical-bulletins/digitization-audio-tapes.html) and [playback loss modelling](https://dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf#page=5).
4. Distance between the record and replay heads gives a delay of distance divided by speed. A 1.5 inch path at 15 inches per second gives 100 ms. Feeding part of that replay back to record produces repeats. Changing speed during a repeat changes pitch. Each pass can lose treble or saturate differently. A faint pre-echo or post-echo caused by adjacent layers in a wound pack is a separate effect, [print-through](https://www.aes.org/aeshc/docs/3mtape/printthrough.pdf#page=1).
5. Fast winding is its own operating condition. The [ATR-100 service instructions, tape lifters](https://ampex.sufficiently.com/files/Ampex_ATR-100/ATR-100-4-duotone.pdf#page=49) describe adjusting how close tape passes to the heads during wind and how to retain cue audibility. This is a useful precedent for reducing monitor level at high speed while leaving head travel intact.

## Identify the sound before choosing a control

| What you hear | Mechanism to investigate | Experiment |
| --- | --- | --- |
| A slow pitch wander, then a faster shimmer | Wow and flutter vary the time read from tape. | Record one stable sine. Measure the movement of its zero crossings. Look for sidebands. Keep the two ears on one transport. |
| A metallic halo that follows the program | Friction can excite a stretched section of tape between guides. Scrape flutter modulates the recorded signal. | Compare a sustained high tone, a low tone and silence at the same transport speed. See [the MRL notes on scrape flutter](https://www.interstage.dk/_arkiv/Sider/Produkter/Brochure_manual/MRL/MRL_NotesOnScrapeFlutter_notes.pdf#page=1). |
| A physical squeak, sticking or shedding | Stick-slip at contact surfaces. Deteriorated binder is one possible cause. Squeal alone cannot identify a particular failure. | Keep this out of a clean monitoring path. The [Canadian Conservation Institute](https://www.canada.ca/en/conservation-institute/services/care-objects/electronic-media/video-identifying-audio-reels.html) and [IASA Journal 44](https://www.iasa-web.org/sites/default/files/iasa_journal_44_all.pdf#page=42) describe different symptoms. |
| Softened attacks, thicker midrange, less top | Magnetic history, operating level, bias and playback losses | Level-match before and after. Sweep level separately from speed. Measure harmonics on a steady tone, then compare decays on hits. |
| Hiss, brief dips or fuzzy tails | Electronic or medium noise, loss of contact, or signal-dependent modulation noise | Compare recorded silence, a steady tone and a fade to silence. Give wear and noise separate, repeatable controls in a creative deck. |
| A whistle that bends down as the wheel speeds up | Digital foldover is a candidate. A skipped high tone can reappear in a lower band. | At 48 kHz and 8×, 7 kHz maps to 56 kHz and folds to 8 kHz. Reduce bandwidth before skipping samples. Measure residual energy separately from wanted bass. |
| A rising chirp on an exact time jump | A moving head scans the intervening audio. Pitch follows instantaneous speed. | Compare the same two points using two normal-speed heads and a short crossfade. A deliberate wheel drag should still change pitch. |
| Clicks during rapid automation | Discontinuous gain, read position, a stale sample across wrap or a control updated once per block | Split the same signal at irregular boundaries. Compare both outputs, the source copy and the exact destination samples. |

## Applying this to WaterfallSim and WaterfallMusic

Keep three distinct operations. Normal replay follows the selected sample at unity rate. An exact seek changes the time address with a short transition. A hand-driven shuttle changes rate continuously. At 48× even a 200 Hz fundamental becomes 9.6 kHz. A perfect anti-alias filter still passes that component. Reduce the level of extreme shuttles as well as filtering them.

For a speed magnitude greater than one the theoretical input bandwidth limit is the sample rate divided by twice that magnitude. At 48 kHz and 8× that is 3 kHz. A moving average has sidelobes and only cancels particular frequencies. Measure across the stopband. [Smith’s windowed-sinc treatment](https://www.dsprelated.com/freebooks/pasp/Windowed_Sinc_Interpolation.html) gives a reference for bandwidth scaling. [libsamplerate’s quality notes](https://libsndfile.github.io/libsamplerate/quality.html) explain why passband and signal-to-noise measurements both matter.

- **Monitoring.** Route the jog after the speaker fader. Write only the current forward feed. Never re-record replay, shift sidechain timing, scrub the bounce or move a track’s automation clock. Keep the dry path exact at Live. A silent input with empty history should stay silent.
- **Creative processing.** WaterfallSim already has a deck in `packages/waterfall-core/src/audio/tape-deck.ts` with bias, magnetic memory, gap and azimuth, speed variation, noise and wear. Use the public deck interface for a print effect. Keep degradation opt-in. Preserve repeatable seeds for bounces. Separate motor movement from the noise of the tape and the motor.
- **Shared controls.** Volume and SCRUBZ watch one speaker head. One history per listening destination is enough. In an editor, compare live to the same recorded instant, then resume a fresh rewind without resetting the writer. Invalidate any saved instant when overwritten. Closing a view must leave the other wheel operational.
- **Audio thread.** Keep work bounded, allocate the ring once and respect the actual block length. See [AudioWorkletProcessor.process](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorkletProcessor/process). Scale ramp durations in seconds. Use the same weights on both channels and keep read positions inside written history.

## Listening and regression protocol

Start quiet. Use the same dry material, direction changes and timestamps in both passes. Shuffle the labels. Match level for timbre comparisons, then repeat at actual monitor levels to judge handoff loudness. Log device, rate, buffer, gesture, delay, head speed and the exact point of discomfort. Assess cue legibility, fatigue, transient detail, left-right stability and ease of returning to the same sound.

Use the same automated gesture against a low sine, a high sine, a chirp, a sustained buzzy horn, short noisy impacts, a long resonant decay and silence. Reverse on a transient, let go, brake, go Live and rewind immediately. Repeat at a ring boundary, after mute and on a second view. Repeat from 8 to 192 kHz and compare irregular render blocks. A good score on one alternating Nyquist tone leaves large parts of the audible band untested.

## Reproduce the speaker tests

From the root of a checkout with dependencies installed, run the short unit suite and the full wheel portion of TheSquirts. It needs no sound device.

```sh
node --test tests/jog.test.mjs
node --input-type=module <<'JS'
import { jogChecks } from './tests/the-squirts/jog.mjs'
import { jogKernel } from './src/sim/jog-kernel.ts'
const run = jogChecks({ jogKernel }, 1973, true)
console.table(run.motion)
console.table(run.monitor.sounds)
console.table(run.monitor.shuttle)
JS
```

The full wheel run exercises 1,024 gestures at each of seven sample rates. It also runs eleven deterministic signals at 48 kHz, including two 125-second passes through the two-minute buffer and ten distinct impacts in each of two trains. See [the signal generator](../../tests/the-squirts/jog-signals.mjs) and [the measurement schedule](../../tests/the-squirts/jog-sounds.mjs). These checks cover the speaker wheel. The complete release suite exercises many other devices.

### A/B results against WaterfallSim 1.24.0

The input is a sine with peak amplitude 0.5 sampled at 48 kHz. The reverse gesture requests −8× every 128 frames. Measure the final 100 blocks after 75 settling blocks. The motor finishes at −7.97× in both builds. Levels are RMS relative to a full-scale sample. The table measures all output energy. It includes both the wind-level trim and the filter.

| Input tone | 1.24.0 | Revised | What the measurement checks |
| ---: | ---: | ---: | --- |
| 197 Hz | −9.05 dBFS | −20.46 dBFS | A low cue remains audible at reduced level |
| 3,600 Hz | −15.06 dBFS | −70.47 dBFS | Just above the 3 kHz input limit |
| 6,500 Hz | −31.70 dBFS | −70.89 dBFS | Between moving-average nulls |
| 7,000 Hz | −26.67 dBFS | −97.51 dBFS | A clear foldover case |
| 12,100 Hz | −51.52 dBFS | −99.02 dBFS | High-frequency rejection |

For an exact one-second step back on the 197 Hz tone, the largest difference between consecutive samples fell from 0.2942 to 0.0129. This test deliberately puts both ends of the jump at the same phase. It isolates the sweep produced by scanning the audio between them. It cannot predict every transient or the sound of an arbitrary splice.

To hear both builds locally, save the 1.24.0 kernel and build a self-contained comparison. The output name must be unused. Open the HTML and click A or B. Both play the same four-second gesture at the same gain with synthetic test material. No network or input device is needed.

```sh
mkdir -p .cache
git show bde0973d7:packages/waterfall-core/src/sim/jog-kernel.ts > .cache/jog-124.ts
node tests/the-squirts/jog-listen.mjs .cache/jog-124.ts .cache/jog-compare.html
```
