# Comparing Studio with physical microphones

A mic can reject a sound behind it, soften that sound, or reverse its polarity. Measure those effects separately. In particular, equal side levels can hide a large difference at the rear.

[Studio pickup measurements](STUDIO.md) · [Measured AKG comparisons](REFERENCES.md) · [Blind listening sheet](LISTENING.md)

## What the published references tell us

These comparisons use manufacturer descriptions and the [measured Waterfall models](studio-polar.csv). The descriptions refer to different hardware designs and do not all specify a test frequency, distance or tolerance. Treat them as guides to the shape of the pattern. The physical comparison below still needs a measured reference capsule and a test capsule in the same sound field.

| Pattern | Published reference | Waterfall finding | What to check |
|---|---|---|---|
| Wide cardioid | The [Neumann KK 143](https://www.neumann.com/en-us/products/historical/kk-143--km-d) lists 4, 8 and 11 dB of rejection at 90°, 135° and 180°. | Silver pencil rejects 5.95, 9.81 and 11.04 dB at 3 kHz at those angles. | Listen for how much of a second source gets through behind the stand. |
| Cardioid | The [Schoeps MK 4](https://schoeps.de/produkte/colette/kapseln/nieren/mk-4.html) lists 6 dB of side rejection and 20–30 dB of rear rejection. | Silver pencil is close to that side value at 3 kHz, but its rear pickup is much wider. Studio condenser gives 5.87 dB at the side and 9.89 dB at the rear. | Test a tighter rear pattern at the same forward level before changing overall EQ. |
| Figure eight | The [AEA R84 manual, pages 8–11](https://aearibbonmics.com/wp-content/uploads/2022/11/R84-manual-2024V2-web.pdf#page=8) describes the opposite polarity of the two faces and some difference in their tone. | Broad ribbon has equal front and back magnitude at the three sampled frequencies. Its rear polarity reverses. | Retain polarity and time alignment. Report the noise floor at the side null. |
| Shotgun | The [DPA 2017](https://www.dpamicrophones.com/microphones/shotgun/2017/) gives about 10 dB of rejection at the side and over 20 dB near 125°. | Long shotgun rejects 26.36 dB at 90°, 28.60 dB at 125° and 28.62 dB at 180° at 3 kHz. | Listen for the difference between a narrow beam with a flat rear floor and a pattern with a distinct off-rear minimum. |

The named hardware does not define a pass mark for these models. In particular, a compact and a long interference tube can yield different patterns. A fixed EQ change affects every angle. It cannot by itself make a rear lobe narrower while preserving the front.

## Keep the room out of the measurement

In a separate software experiment, changing the mic in Waves Abbey Road Chambers reduced the upper-to-middle energy ratio in all 12 matched comparisons. Changing speaker, orientation or placement between takes reversed the apparent result in 43 of 132 unmatched comparisons. These pairs share the same 24 settings. The wet plug-in includes the loudspeaker and room. It cannot supply an isolated capsule response.

Start with a direct measurement. When investigating a reverberant recording, add the same room after both direct signals. Save a second set of takes for room changes.

## Capture a repeatable pair

Use the [substitution method described by Listen](https://www.listeninc.com/microphone-measurement/) and record the measuring distance as well as the angle. [DPA's specification guide](https://www.dpamicrophones.com/mic-university/technology/how-to-read-microphone-specifications/) explains why distance matters for directional capsules.

1. Use a repeatable source in a quiet space with the first reflection as late as possible. Mark the source and capsule positions. Keep the speaker, interface, sample rate, routing and output level fixed. Disable automatic gain, dynamics, normalization and spatial processing.
2. Put a reference microphone with a known free-field response at the marked acoustic center. Record the sweep, the background noise and the calibration file identity. Keep the raw recording. Record the preamp gain for each input.
3. Substitute the test capsule at the same point. Rotate around the capsule, keeping the source fixed. Record 0°, 30°, 60°, 85°, 90°, 95°, 125°, 135°, 150° and 180°. Repeat 0° at the end to check for drift. For stereo or asymmetric mics, measure turns in both directions.
4. Repeat the reference take. If the two reference takes disagree enough to obscure the difference being studied, fix the setup and repeat. Keep clipped takes and runs affected by movement out of the results and record the reason.
5. For proximity, repeat the reference and the test at each distance. A useful starting set is 60, 30 and 15 cm at 0° and 90°. Keep orientation and source geometry consistent. Bank, Pool and Crest are virtual positions without a conversion to centimeters.

### Reduce the measurements

Use the same source signal, time reference and window for each comparison. Preserve a timing reference when comparing polarity. A short direct-sound window limits frequency resolution. A 5 ms window spans only half a cycle at 100 Hz. A low-frequency proximity claim needs a longer clean observation or a different setup.

- **Frequency response.** Correct both paths for preamp gain. Subtract the reference spectrum in dB from the test spectrum, then add the reference mic's known response in dB. Check whether the supplied file lists response or an inverse correction before choosing its sign. Normalize a copy at 1 kHz to compare shape.
- **Directivity.** At each frequency subtract the same capsule's 0° level from its level at the measured angle. Keep gain fixed across angles. If the residual reaches the noise floor, state a lower bound on rejection.
- **Proximity.** At each distance compare the corrected 100 Hz level with the corrected 1 kHz level, then subtract the far result from the near result. Compare this change at 0° and 90°.
- **Polarity.** Inspect signed impulse responses and phase at frequencies with sufficient signal. Ignore phase at a null. Check the mono sum separately from the stereo meter.

Keep the raw levels even if you make loudness-matched listening copies. A relative shape measurement cannot establish sensitivity in mV/Pa or the sound pressure at which a preamp clips.

## Session record

| Record | Entry |
|---|---|
| Session, date and operator | |
| Source, sweep file, speaker and room | |
| Reference model, unit, calibration file and orientation | |
| Test model, unit, pattern, pad and filter | |
| Interface, sample rate, input gain for each path | |
| Distance, angle, height and acoustic center | |
| Reference before, test and reference after file names | |
| Noise floor, peak, direct window and usable frequency range | |
| Repeat spread, rejected takes and reasons | |
| Waterfall revision, model, input channels and settings | |

[Field Recorder](README.md) · [Signal path](../../packages/waterfall-core/src/audio/field/README.md)
