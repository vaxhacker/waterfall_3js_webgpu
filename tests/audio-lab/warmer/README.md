# Warmer recovery and peak timing

A three-millisecond burst at 48 kHz leaves about 18 dB of gain reduction 20 ms later with Auto on. The same burst with Auto off leaves about 7 dB. An offline model that smooths the peak already held by the detector reproduces this difference.

Run from the repository root with Node 20 or newer.

```sh
node tests/audio-lab/warmer/check.mjs
```

The check uses seven generated signals, 21 measured levels and separate timing assertions at 44.1, 48 and 96 kHz. It needs no plug-in or network. This experiment leaves the audio engine and saved songs unchanged.

## What was measured

The reference compressor used single-band processing, a hard knee, flat shelves, normal timing, peak limiting, unity output and a fully wet mix. Both channels received identical input. The model works on one channel and returns latency-aligned output. It is a fit to observed behavior. Several internal designs could yield the same results.

Each one-second input alternates signs every sample and contains a burst ending halfway through. The signal is for offline analysis only. **Mute monitoring** because the probe sits at Nyquist and can drive a meter close to full scale. Measure the absolute output divided by the driven input at 1, 5 and 20 ms after the falling edge. Use 20 log₁₀ of that ratio, rounding time to the nearest frame and half frames up. This measurement includes the high-pass transient.

At 48 kHz, Drive +24 dB, Speed 100 and Release ×1, the 144-frame burst steps from 0.0125 to 0.875 and back in absolute input level.

| Auto | 1 ms | 5 ms | 20 ms |
| --- | ---: | ---: | ---: |
| Off | −22.04 dB | −18.80 dB | −7.05 dB |
| On | −21.47 dB | −19.73 dB | −17.96 dB |

The 21 level checks use a tolerance of 0.02 dB. The maximum observed error was approximately 0.01673 dB. The readings informed the fit. They are regression anchors, with no claim about every signal or setting.

## The release model

1. High-pass the input at 15 Hz with a second-order Butterworth response and apply the measured drive factor D = 2^(Drive/6). Find the held peak of its absolute value.
2. Let v = Speed/100 − 1. The attack takes n = floor(0.0012 × sampleRate × 16^v) samples to cover 95% of a step. The forward peak window includes the current frame and the next n + 1 frames.
3. Feed the held peaks into two critically damped second-order low passes at 20 and 200 Hz. Add D × 10^(−0.1/20) / 1024 to both results to get slow level s and fast level f. Auto scales the release by 1.812 × (s + 0.179 f) / (f + 0.179 s).
4. The manual 95% release time is 31.2 ms × 48^v × Release. Auto uses Release^0.75 in place of Release, then applies the multiplier from step 3. The detector follows the held peak with one pole. Both the gain offset and the 0.1 dB margin are in model.mjs.

## Why preroll changes the result

The window sometimes loses a nearby peak. The observed period was 256 frames at 44.1 and 48 kHz, and 512 at 96 kHz. Count the silent lead from the start of processing. A region of n + 1 frames starts 63 frames before each period wraps. In the n + 1 frames approaching a region, the model ignores peaks inside it that fall below a running record over all such regions. The newest tap always counts. The behavior of equal peaks and very long histories remains uncertain.

At 48 kHz and Speed 100, a hit at phase 198 following a larger hit in an earlier region comes into view 58 frames early. It can disappear for 52 frames, then return at phase 193. The check exercises that timing with two synthetic peaks. Pass `phaseAware: false` to `render` for an ordinary sliding maximum. Call it once per take, since each call starts fresh.

In ten 48 kHz noise-and-impulse measurements with Auto on, the ordinary window gave residuals from −31.13 to −29.69 dB. Applying the timing rule reduced them to −89.28 through −88.78 dB. Residual means 20 log₁₀ of RMS error divided by RMS reference. The host rounded 1.5 seconds of silence down to a multiple of its block size. Comparing those takes alone cannot separate a block-size effect from the phase of that silence. Keep the boundary rule confined to measurement work.

To recreate the broadband challenge, start with 96,000 samples at 48 kHz from NumPy's `default_rng(777).uniform(-0.33, 0.33, 96000)`. Set indices 12,000 through 74,999 at intervals of 593 to +1. Silence the first 4,800 samples and multiply samples 49,500 through 57,499 by 0.12. Convert to float32 and duplicate on both inputs. Use Speed 100, Release ×1, Drive +12 or +24 dB, and block sizes 32, 64, 128, 257 and 512. For each size B set `leadFrames` to `Math.floor(72000 / B) * B`. Compare the aligned left channel using `difference(render(input, options), measured)` from the two modules here.
