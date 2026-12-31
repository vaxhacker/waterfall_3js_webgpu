# How wide is the bell, and do the bass controls add?

Two measurements help when comparing the built-in filters with reference equalizers. The first predicts the shoulders of a lower-mid bell. The second measures how much two bass controls change one another.

Run from the repository root with Node 20 or newer. The checks use only the small numeric tables in `measurements.mjs`. They require no installed plug-in and leave the application unchanged.

```sh
node tests/audio-lab/equalizers/check.mjs
```

## Lower-mid bell

At the middle width setting and a gain dial of +10 dB, the reference bell measured +11.118 dB at 966 Hz and +8.147 dB at 1530 Hz. The shoulder is still high roughly two thirds of an octave above the center. When comparing the proportional-width model, match the center frequencies first, then compare the shoulders at the same frequency ratios.

`lowerMid(position, width, gainDb)` in `model.mjs` returns the fitted center in Hz, peak in dB, Q and a `responseDb(hz)` function. For example, `lowerMid(0.8, 1, 10).responseDb(1530)` predicts the second reading above. The model accepts frequencies from 20 Hz to 20 kHz.

- Position is the normalized frequency parameter from 0 to 1. Interpolate linearly between the measured centers at tenths of the dial.
- Width is the zero-based index of the three settings labeled 0.7, 1.4 and 2.5. The measured Q describes a bell with the same bandwidth at half the peak gain in dB.
- Gain is the signed dial value in dB, from −14 to +14. The normalized gain parameter is `0.5 + gainDb / 28`.

The fit used all three widths at ±5 and ±14 dB, with position 0.8. A cubic through the origin approximates peak gain. For the lower and upper half-gain frequencies, the fitted Q is the warped center divided by the difference between the two warped frequencies. A separate intercept per width plus terms in signed and absolute gain predicts log Q. For the bell shape, prewarp the frequency axis using `tan(π f / 96000)`. The 96 kHz scale fit the shoulders of these 48 kHz renders. That observation alone cannot identify the processor’s internal sample rate.

The checks compare predictions with six measured frequencies per setting, from 80 Hz to 19 kHz. The two groups below were excluded from the coefficient fit. The model form was chosen after inspecting the sweeps, so these numbers describe a retrospective check.

| Reserved settings | Readings | RMS error | Largest error |
| --- | ---: | ---: | ---: |
| 16 gains and widths at position 0.8 | 96 | 0.001705 dB | 0.004745 dB |
| 7 positions from 0.75 to 0.85 at +14 dB, middle width | 42 | 0.000771 dB | 0.001160 dB |

These are errors at the sampled points. The checks make no prediction of phase, latency, saturation, other bands or other host rates.

## Bass boost and cut

The reference measurement at the 60 Hz tap illustrates why a single boost curve and a single cut curve can mislead. At 60 Hz, adding the separate responses for two dials set to 5 predicts +0.187 dB relative to neutral. Measured together they give +3.145 dB. The difference is +2.958 dB. The dial numbers are positions on a 0–10 scale.

For each frequency, take four absolute gain readings at the same input level. Use `interactionDb(neutral, boostOnly, cutOnly, together)` to subtract the two isolated changes from the combined change. This removes any fixed trim. Independent cascaded filters give zero.

| Frequency | Interaction at boost 10 and cut 10 |
| ---: | ---: |
| 60 Hz | +15.891 dB |
| 180 Hz | +10.737 dB |
| 1000 Hz | −1.675 dB |

The change even reverses sign, which a global gain adjustment cannot reproduce. When comparing the extended passive model, measure the combined response and locate the dip above the bass boost. This calculation is a diagnostic for the measured settings. It does not interpolate unmeasured taps or dial positions.

## Repeat the measurements

Both sets use a host at 48 kHz stereo with a 128-frame host block. Allow 1.25 seconds of silent preroll, rounded down to a whole block. Send a single-sample impulse of amplitude 0.0125 in both channels at frame 4800 of the capture. Align by the reported 49-frame latency. Keep the 256 samples before the aligned pulse and 16,384 samples starting at the pulse. Zero-pad the window to 48,000 samples and compute `20 log10(abs(FFT) / 0.0125)` for one channel. Integer bin indices then give the requested frequencies in Hz. Padding refines the sampling grid without increasing the original window’s frequency resolution.

- For the bell measurement, enable the equalizer, use stereo with saturation and high-pass off and other gains at zero. Vary lower-mid frequency, width and gain at the settings given above. Subtract the gain at each frequency with all bands flat.
- For the bass measurement, disable saturation with high-pass off, neutral output, 60 Hz bass, zero octave shift and other gains at zero. Measure every combination of boost and cut at 0, 5 and 10. The reference uses half-unit steps, so the corresponding step indices are 0, 10 and 20. Keep absolute dB readings for the interaction calculation.

The reference data come from input and output measurements. The equations are estimates that can be evaluated independently of either plug-in.
