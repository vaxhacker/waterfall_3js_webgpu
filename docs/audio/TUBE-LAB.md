# WaterfallMusic tube lab

Run from the checkout root after installing the project's dependencies. The lab bundles the Amp and Pedal processors from the working tree, generates electrical test signals in memory and prints one JSON document. It opens no sound device. Use the same Node version, machine and checkout for comparisons.

```sh
npm run --silent test:valves -- --rates 48000 --quality 0,1,2
npm run --silent test:valves -- --effect Pedal > pedal.json
npm run --silent test:valves -- --rates 48000 --quality 0 --patch '{"audioAmpRecovery":100}'
npm run --silent test:valves -- --rates 48000 --quality 2 --patch '{"audioAmpCircuit":1,"audioAmpInput":1,"audioAmpOutputModel":1}'
node --test tests/guitar-bench.test.mjs
```

Amp is the default. Each run covers 44.1, 48 and 96 kHz unless narrowed with `--rates`. Quality numbers select Matched (0), High (1) and Linear (2). The bench sets Mix, Quality and Bypass. Other controls in `--patch` override both the small-signal and stress settings. Use a vintage Circuit for the reactive output and a vintage Circuit with Stock preamp for the direct input. Change one setting per comparison to isolate its effect.

## Reading one row

**Phase.** The lab places a 0.001-peak impulse 512 frames into the phrase to leave room for pre-ringing. It measures the compensated offline output at 1, 6 and 16 kHz. These runs use the device's ordinary knob defaults plus your patch.

- `wetDegrees` is the phase of the fully wet signal relative to the impulse, wrapped to ±180°.
- `mix50DeficitDb` compares the magnitude of the internal 50% blend with the arithmetic mean of dry and wet magnitudes. A negative value measures cancellation relative to that ideal sum.
- `mix1PlusDryDb` compares an equal average of a 1% internal blend and an untouched parallel track to the dry input. This exposes cancellation outside the insert. It models the sum of those two phrases without other bus processing.
- `streamingLatencyFrames` is the delay the processor reports to a streaming caller. The offline render accounts for this delay. A zero here can coexist with frequency-dependent phase shifts.

**Bass.** Compare `gainDb` at 30, 50 and 55 Hz when adjusting Recovery. The brief impulse used for phase also contains startup transients, which can obscure the steady bass response. Instead, each frequency gets an independent fully wet 0.001-peak sine with the same knob settings as the phase test. Measure the fundamental from 500 to 700 ms after startup with 512 additional frames for the filter.

**Stress settings.** The remaining measurements use 100% Mix, with the Amp grid at +18 dB or the Pedal on Distortion, 12AX7, +23 dB Gain and 100% Width. The `driven` object lists explicit overrides to the device defaults. The left channel is measured with identical input on both channels. A floating-point peak of 1 is the 0 dBFS reference. The lab does not clip its output.

**Harmonics and folded energy.** One window is 2,048 frames at 44.1 and 48 kHz or 4,096 at 96 kHz. The input repeats nine complete windows. The eighth window is measured without taper, leaving one for the end of the offline filter. The single tones have peak 0.6 at bins 43 and 737. At 48 kHz those frequencies are 1,007.8125 and 17,273.4375 Hz. Read each row's frequency before comparing across rates.

- `harmonicsDbc` gives H2 through H9 in order, stopping at 20 kHz. Where H2 is in band, `thdDbc` combines all harmonics from H2 through 20 kHz by power. Values in dBc are relative to the fundamental within the same measurement.
- `residualDb` is 10 log₁₀ of off-harmonic power divided by total harmonic power including the fundamental, from 20 Hz through 20 kHz. More negative values mean less unwanted energy. Residual includes settling and noise, and misses any aliases that coincide with harmonics. Compare `previousResidualDb` from the seventh window to check settling.
- `spurHz` and `spurDbc` identify the strongest off-harmonic line. `h11FoldDbc` measures the bin where H11 would fold. Other products can reach the same bin. Check total residual alongside this line.
- `imd` uses simultaneous bins 693 and 737 at 0.18 peak each. It reports the difference component and third-order products 2f₁ − f₂ and 2f₂ − f₁ relative to the upper primary. All dB readings have a −240 dB floor.

**Recovery.** A 35 ms burst at 0.78 peak precedes a 10 ms probe at 0.0078 peak by a gap of 5, 20 or 100 ms. Both signals use 1 kHz with 1 ms edge ramps. For each gap, subtract the burst-only render sample by sample. Compare the resulting probe's 1 kHz amplitude with a probe played alone. Negative `changeDb` indicates suppression. This measurement includes the whole device. For an independent plate-level comparison see [the ngspice procedure](VALVES.md#overload-recovery-in-waterfallmusic).

**CPU.** A fresh stereo streaming instance processes 128-frame blocks of a 0.3-peak sine for roughly 100 ms of audio per pass. One warm-up pass precedes three timed passes. `medianCpuMsPerStereoSecond` normalizes their median to one second of stereo input, excluding initialization and preparation. `cpuScope` is the current thread where Node supports that counter and the whole process otherwise. Repeat runs before interpreting small differences. Browser deadlines require a separate real-time test.

## Timing a change

From the repository root, use a trusted local Git revision for the baseline. Use `HEAD` to test uncommitted changes or `HEAD^` to check the latest commit. The comparison builds both versions in memory and executes code from both.

```sh
npm run --silent test:valves:performance -- --baseline HEAD^ --quality 0
npm run --silent test:valves:performance -- --baseline HEAD^ --quality 2 --rate 48000 --pairs 9 --blocks 32
```

The test alternates the order of two processors on 128-frame blocks of generated stereo input. It measures streaming CPU time for the Original and US narrow Reactive amps, tube and plain pedals, and a measured cabinet. Each processor keeps its history across passes. The timer excludes setup, input copies and comparison. Two warm-up pairs precede the timed pairs.

Read `medianPairedSavingsPercent` as the median percentage of baseline CPU time saved **within each pair**. A negative value means the candidate used more CPU. Check `fasterPairs`, repeat on a quiet machine and keep the Node version fixed. Node 24 supports the per-thread timer. Every output sample, including warm-up, must match exactly and be finite. The command exits with an error if any sample fails. Timing alone never determines success.

Use `--mono` for identical inputs. With `--wasm`, both revisions must export `guitar/tubes`. The command prepares both modules and checks two-channel SIMD dispatch before timing. Use this flag to compare against older versions that started in JavaScript until prepared. Matched stereo circuits now require SIMD on first use even without the flag. Plain pedal and cabinet use no tube solver and act as controls.

SDK clients using `guitar/kernel` can await `prepareTubes()` from `@waterfallmusic/sdk/guitar/tubes` in each worker before creating stereo processors. The scalar `ampStage(...).tick(sample)` entry point is a separate API. A failed stereo program must surface an error.

A compile error stays cached in that worker. After correcting the cause and receiving a new user request, call `resetFailedAudioKernels()` from `@waterfallsim/sdk/audio/kernel` in the same worker, then await `prepareTubes()` again. The reset clears **all failed compiles** in the shared loader. It leaves successful modules and pending work alone. It cannot repair a malformed instance or restart a stage that trapped during processing.

For direct SDK use, `tubeStage(left, right?)(a, b, length)` processes a prefix
of each active buffer in place. Supply a nonnegative integer sample count
that fits both active channels. The active stereo prefixes must be disjoint.
Views into the same buffer are fine when those prefixes do not overlap.
The unused buffer can be empty for mono. Discard an in-place processor
render if it fails. Earlier blocks may already have been written.
A bad count throws `RangeError` before writing output or moving either
circuit forward. A damaged sample (non-finite when converted to Float32)
acts like a zero input for one sample, so an existing tail can continue.
Valid samples retain their double precision.

## Comparing circuit changes

At 48 kHz, a 1% Amp blend mixed equally with a separate dry track measured
−26.95 dB at 6 kHz in Matched and +0.05 dB in Linear. The corresponding
Pedal measurements were −27.33 and −0.02 dB. The phase of the converted
dry path matters even when very little wet signal is present.

For a second comparison, use `--quality 0 --rates 48000` with
`--patch '{"audioAmpCircuit":1,"audioAmpPreamp":0,"audioAmpInput":0,"audioAmpOutputModel":0}'`.
Change only the last two numbers to select a row. US narrow uses its Stock
preamp here. A positive change means the probe was stronger after the burst
than in isolation.

| Grid input | Speaker load | 5 ms gap | 20 ms gap | 100 ms gap |
| --- | --- | ---: | ---: | ---: |
| Coupled | Standard | −51.50 dB | −5.36 dB | −1.33 dB |
| Coupled | Reactive | −51.52 dB | −5.53 dB | −1.33 dB |
| Direct | Standard | +0.31 dB | −0.01 dB | 0.00 dB |
| Direct | Reactive | +0.31 dB | −0.02 dB | 0.00 dB |

For this burst, input coupling explains nearly all the change at 5 ms.
Reversing polarity or changing the final half-cycle can alter the result.
Compare the [circuit description](VALVES.md#input-coupling-and-the-power-stage),
[output calibration](POWER-TUBES.md) and [grid-current study](GRID-STUDY.md)
before drawing conclusions about any particular amplifier.

## Optional blind comparison

```sh
node tests/valves/bench.mjs --abx recovery-trial --compare '{"audioAmpRecovery":100}'
node tests/valves/bench.mjs --abx mix-trial --patch '{"audioAmpMix":50}' --compare '{"audioAmpQuality":2}'
```

Choose a new directory for each run. This mode uses one rate, defaulting to 48 kHz. It starts with the stress settings in Matched mode, applies `--patch` to both references and then applies `--compare` to one reference. Mix and Quality can be set directly in either patch. Identical outputs are rejected.

Each 1.3 second excerpt combines the three burst/probe gaps and a two-tone segment at 2,500 and 4,180 Hz. The lab applies one constant gain per excerpt after processing. It matches whole-excerpt RMS at or below 0.05 and limits the larger sample peak to 0.25 by reducing the shared RMS target. This preserves each attack's relationship to the quiet probe. RMS matching does not guarantee equal perceived loudness.

Give the listener only A.wav, B.wav and X1.wav through X8.wav. These are dual-mono float WAV files. Reference order is randomized and every X is independently drawn from A or B. Keep the player level fixed, turn off playback normalization and record all eight choices before revealing `key.json`. This checks whether the listener can tell the two settings apart on these probes. Preference and resemblance to a physical amplifier require separate evidence.
