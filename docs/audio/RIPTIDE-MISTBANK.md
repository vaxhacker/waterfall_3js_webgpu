# RIPTIDE and MISTBANK

Open **Mixer**, select a strip and choose **Add effect**. Each source, return and Master can hold one of each in any order. Try RIPTIDE before MISTBANK for a distorted attack in a clear room. Reverse them to push the reflections themselves into the clipper. Start with a low monitor level and match output levels when comparing settings.

Both devices use the normal rack power switch, meter, modulation and scene controls. Removing a device keeps its dials. Older scenes keep their processing order and control addresses. See [editable chains](EFFECT-CHAINS.md) for the fixed stages on each return and Master.

## RIPTIDE

Use **Narrow spark** for a little edge behind the dry hit. **Parallel bite** sums the low midrange, the presence and the top edge before clipping, with some of the dry hit beside it. Check the level after changing the filters, since the paths can add at the same frequency.

Open the waterfall menu to compare nine paths. Letters above the drop run before Drive, letters below it run after Drive and the separate stream underneath stays clean. Each filter menu shows its shape. The clipping menu plots each curve with the current Shape setting. Choose the circuit by its symbol or name.

**Pebble beach** keeps low frequencies on a separate wire. Choose route 7, set Mix to 100% and move B across a bass sound. A carries the bottom below 185 Hz. B picks the frequencies that excite the germanium stage. C takes the edge off the new harmonics above 5.7 kHz. Turn A off to hear how much weight it contributes. Try **Oxide wash** to hear the 12AU7 and biased ferric coating together.

Flatten compresses the wet input with a linked stereo detector. Each filter can be low-pass, band-pass, high-pass, notch or off. The middle knob adjusts resonance on low- and high-pass and bandwidth on band-pass and notch. Each group adds its active filters. An empty pre or post group passes its input once. An empty parallel group contributes silence. Turning a level down to −60 dB mutes a connected branch.

| Route | Before Drive | After Drive | Parallel |
| --- | --- | --- | --- |
| 1 | A + B + C | — | — |
| 2 | A | B + C | — |
| 3 | A + B | C | — |
| 4 | — | A + B + C | — |
| 5 | B + C | — | A |
| 6 | — | B + C | A |
| 7 | B | C | A |
| 8 | B | — | A + C |
| 9 | — | C | A + B |

The parallel wire leaves after Flatten. It avoids the whole drive section. The global dry wire leaves before Flatten. Route and filter type changes crossfade between two sets of filter histories over 10 ms.

1. An optional [12AX7 or 12AU7](VALVES.md) solves grid and plate currents independently in each ear. Grid drive, cathode bias and supply sag change the operating point and recovery.
2. Preamp adds up to 48 dB. Threshold sets the scale of a single clipper per ear. Shape changes the displayed curve. The two clip indicators show excursions beyond the positive and negative thresholds.
3. Circuit applies the [AUDIOWARMER](AUDIOWARMER.md) models at that scale. Germanium uses a resistor and opposed diode pair. Line Iron and Triode are compact saturation models. The optional valve above is a separate circuit. Studio 15 can use the original transfer or the Ferric and High output magnetic coatings with bias and hysteresis. Clean leaves the selected clipping curve in place.
4. An 8 Hz DC blocker follows the nonlinear path. The dry, driven and parallel signals share the same oversampling filters. They run at 4× below 80 kHz and 2× otherwise. This keeps their resampling phase matched within the insert. The filters introduce some phase delay relative to an external dry send.
5. Trim precedes the optional stereo sample limiter so positive trim still respects Ceiling. Auto makeup uses at most 9 dB of spare level. Inter-sample peaks and later stages can exceed this setting. The final Master protection stays in place.

## MISTBANK

**Buildup** spreads the wet sound over time. The first wall stays in place. Use pre-delay to move that first wall and feedback to change how long the room rings. At zero, the buildup stage is bypassed.

Try **Piano alcove** on a short note or **Snare gallery** on a single hit. Lock Mix at 100% to hear the room alone. Move Buildup between zero and the preset value. On a left impulse at 48 kHz, the time to half the stereo energy changes from 36 to 151 ms in Piano alcove and from 110 to 371 ms in Snare gallery. The control sets the sum of four all-pass delays, so the measured time depends on the room. For an immediate reflection try **Window seat**, **Rising shale** or **Silt after rain** with Buildup at zero.

**Diffusion** controls how quickly separate echoes blend into a continuous sound. **Feedback** controls how long the tail lasts. **Motion** slowly moves the delay times. To hear the difference, choose **Slate chamber** on a short isolated hit. Set Motion to zero in both sections. Mute Late, then sweep Early diffusion from 0 to 100%. Bring Late back, mute Early and repeat the sweep on Late. Leave Feedback fixed during that comparison.

For a steady center with a moving tail, try **Suspended rain**. Mid / side balance toward Mid narrows the early walls. Favoring Side on Late brings out the stereo difference. Check the mono sum, especially at the extreme Side setting. **Dotted spill** adds 375 ms of pre-delay at 120 BPM. **Lock mix** keeps this panel’s Mix value while auditioning presets. For a dedicated wet send, bypass the return’s built-in generator and set Mix to 100%.

- The dry signal feeds both the mixer and the stereo ducking detector. The optional 4× valve pair feeds only the wet path. The first wall offsets compensate for the fixed delay of its resampling filters.
- Pre-delay runs from 0 to 500 ms or follows a bar through a 64th note, straight, triplet or dotted. At 30 BPM in WaterfallMusic, a dotted bar delays the room by 12 seconds. The first wall arrives after that interval. A size change crossfades fixed taps over 32 ms.
- Each ear hears four direct wall taps and four later paths from the other side, followed by four modulated all-pass sections. Early EQ feeds both its return fader and the late network. Muting Early leaves the tail excited. Cutting a frequency with Early EQ changes what goes into the tail.
- Eight delays feed an orthogonal mixing matrix with permuted outputs. The paths each have their own modulated diffuser and frequency-dependent losses. The Late EQ sits after feedback so a boost cannot build up with each trip around the loop. Both EQs provide a bell or either shelf with ±24 dB gain and adjustable bandwidth.
- The time display estimates the early cluster and nominal midband decay. For each late path of mean duration D, feedback gain is 0.001 raised to D divided by the target decay time. Brightness, low cut and moving reads can shorten the measured decay. Feedback zero still gives one pass.
- Ducking reduces the sum of the two wet returns while the input is loud. Attack / release varies from 2 / 50 ms to 16 / 400 ms. The stored reflections keep circulating. Mix curve blends linear and equal-power fades. Output trims the mix. At zero Mix or bypass the input passes unchanged.

## Processing cost

Use **Original** in the Valve selector to skip the component solver. The Germanium pair in **Pebble beach** and the diffusers in **Slate chamber** still work. With several sources in one room, consider one MISTBANK on a return and vary each strip’s send. This shares the room and the valve pair. The valve will then respond to the sum of the sources.

An offline check on the development workstation took about 36 ms of render-thread CPU per second of stereo audio for Pebble beach and 57 ms for Slate chamber. The presets with a valve enabled took 161–247 ms per second. Each run used 48 kHz, blocks of 128 frames, two different continuous sine waves at 0.32 peak, one second of warmup and two seconds of measurement. These timings exclude the rest of the mixer and browser scheduling. They give no guarantee of uninterrupted playback on a particular device.

## Verification

Run `node --test --test-concurrency=1 tests/riptide.test.mjs tests/mistbank.test.mjs tests/studio-inserts.test.mjs` from the repository root. The tests use synthetic signals. They cover all 72 route and filter on/off combinations, harmonics, stereo linking, timing, echo density, decay, ducking, rapid edits, minified worklets, scene recall and control addresses. The [browser check](../../tests/studio-inserts-browser.mjs) exercises eight panel widths and renders both devices in sequence on Falls, both returns and Master.

### Reference measurements

| Sample rate | Reduction at the folded third | Estimated RT60 from stereo energy |
| --- | --- | --- |
| 44.1 kHz | 81.4 dB | 2.742 s |
| 48 kHz | 81.4 dB | 2.740 s |
| 96 kHz | 77.7 dB | 2.739 s |

For RIPTIDE, drive a sine at 7/32 of the sample rate, amplitude 0.25, through clean tanh with 20 dB preamp and unity threshold. Compare the amplitude at 11/32 with direct single-rate tanh over the final 2,048 of 4,096 samples. This is a single spectral component under one drive setting. Other curves and signals produce different spectra.

For MISTBANK, send a 0.6 impulse into both ears at 100% wet with Early muted, Late size 54%, Late diffusion 83% and Feedback 60%. Open both tone filters, disable motion, early diffusion, ducking and pre-delay. Reverse-integrate four seconds of stereo energy and double the interval from −5 to −35 dB. The nominal estimate is 2.715 s. The tests require 60 dB attenuation at the selected alias and decay within 5% of nominal under these conditions.

## Related designs

The [studio review](STUDIO-IDEAS.md) uses **Three Bridges** for the filter-routing design and **Drift Hall** for the two-stage room. Published routing diagrams informed the signal paths. WaterfallSim uses its own circuit models, curves, delay lengths, modulation, presets and graphics. Sound matching against commercial plug-ins remains unmeasured.
