# Measure the equalizer signal path

Run from the repository root with Node 20 or later and the project dependencies installed. The probe builds the local TypeScript modules in memory with esbuild. It runs offline without an audio device.

```sh
node tests/audio-lab/eq-probe/check.mjs
node tests/audio-lab/eq-probe/check.mjs --json
```

Both commands run the same assertions. The default prints a summary. The JSON report includes the resolved dials for every render, 38 sampled frequencies from 20 Hz to 20 kHz, and bandwidth measurements. Each `bells[].readingIndex` points to the corresponding zero-based entry in `readings`. Each curve reports `quietDb`, `loudDb` and `displayDb` relative to unity gain.

## What the probe checks

| Board | Test | Expected response |
| --- | --- | --- |
| Proportional width | Lower mid at 1 kHz, Medium, +2, +5, +10 and +14 dB | Q rises from 1.20 through 1.50 and 2.00 to 2.40. Tight doubles those values. Cuts give the same widths. |
| Fixed width | Same gains with Q set to 1 | Q stays at 1.00. |
| Quadratic width | Same gains in Medium | Q rises from 0.881 to 2.358. For the 10 kHz high shelf, +5 dB in Range II and +10 dB in Range I give identical samples. |
| Asymmetric width | Mid at 1.3 kHz with bass switched out | Q is 0.83 at +8 dB and 3.70 at −8 dB. In a separate test, switching the 120 Hz band in at zero gain adds 0.45 dB at its tap. |
| Extended passive model | Bass tap 60 Hz, Lift and Cut both 5, Shift 0 | The gain relative to the neutral board is −0.274 dB at 60 Hz and reaches −1.950 dB at 170 Hz. |
| Basic and extended passive models | Peak 7 at 10 kHz, Width 5, add a shelf cut of 5 at 7 kHz | The 10 kHz peak drops by 2.211 dB on the basic model and stays fixed on the extended model. At 7 kHz the drops are 2.507 and 3.609 dB respectively. |

The passive boards use a 150 Ω source and a 1,200 Ω load. Their dial positions are unitless. To measure how bass controls interact, compute the joint gain in dB minus each isolated gain, then add the neutral gain back once. At 60 Hz this residual is +0.1805 dB with both controls at 5 and −0.1097 dB with both at 10. A fixed gain correction cannot remove both errors.

## Measurement method

Each of the 49 cases starts with a fresh processor, amplifier disabled and channel drift zero. Both channels receive the same one-second, 48 kHz signal. Positive impulses of 0.0125 and 0.45 occur at frames 4,800 and 24,000. For each impulse, the probe evaluates the next 16,384 samples starting at that frame with the Goertzel recurrence. It divides by the actual input sample before converting magnitude to dB. It checks finite, identical stereo output and requires the two levels and the displayed response to agree with the quiet measurement within 0.001 dB.

Bell widths use the two frequencies where the response has fallen halfway from the signed center gain toward zero in dB. The search bisects on either side of the center down to a bracket smaller than 0.001 Hz. With `w(f) = tan(π f / 48000)`, the reported Q is `w(center) / (w(high) − w(low))`. This accounts for digital frequency warping. The extended passive model bass dip uses a separate integer-Hz scan from 20 to 500 Hz.

The checks cover linear response at the listed settings. Matching these curves alone says little about distortion, stereo crossfeed or behavior under automation.

## Cross-check magnitude, phase and channel routing

The 38 spot measurements use exact frequencies. For example, rounding 60 Hz to the nearest FFT bin here would measure 58.59375 Hz instead. Keep those spot measurements alongside the FFT.

For each pulse the test transforms a copy of 16,384 samples starting at the pulse. The rectangular window preserves the start of the impulse. Dividing by the actual pulse amplitude yields the complex transfer response without one-sided doubling. The test compares bins 7 through 6,826 with the filter response at those exact bin frequencies. At each level the complex error must stay below 0.00001 and the magnitude error below 0.001 dB. Above −60 dB the wrapped phase difference must stay below 0.02 degrees. Three bins also cross-check the separate spot calculation.

A one-frame delay preserves unity gain but shifts phase by a quarter turn at 12 kHz. That control makes a timing error visible even when the magnitude curve is perfect. The first setting on each model also runs with one channel silent, then the other. An unintended channel copy could pass an identical stereo test. The isolated tests require zero output on the silent side and an unchanged active side.
