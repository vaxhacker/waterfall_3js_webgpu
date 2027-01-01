# Master Stereoizer

Open Mixer → Master → Stereoizer. Old scenes leave the power off. With power on, Width 100%, Create 0% and Trim 0 dB give the original signal.

* Use Width 0% to fold both channels to mono. This changes the signal going to the speakers and stream. It also affects capture.
* Use Width 200% to double the amplitude of the existing Side. A centered sound stays centered. Turn up Create to add width to a mono source.
* Watch the peaks on this device, before limiting. At 200% a pure Side signal can gain 6.02 dB. Try Trim −6.1 dB for that case. Upstream boosts or Create can need more room.
* Keep EQ Width for the wet EQ path. Its range remains 0–160% so old routes keep their depth. With a fully wet EQ at 160% and this device at 200%, the two stages can multiply the original Side by 3.2.

## Signal

Both decks feed one instance after the shared inserts and before the linked limiter and fixed output guard. At a steady setting, let L and R be the samples reaching the device. Use ratios for Width and Create and a linear gain for Trim.

```text
M = (L + R) / 2
S = (L − R) / 2
T = width × (S + 0.35 × create × D)
output = gain × (M + T, M − T)
```

The dry path already contains S. [The graph](../../packages/waterfall-core/src/audio/stereo-image.ts) sends just the change in Side back to the left and its inverse to the right. Before limiting, the average stays at gain × M. This holds throughout the fades. A limiter or the guard can change that result downstream.

D is half the difference between two copies of high-passed Mid, delayed by 7.3 and 11.9 ms rounded to the nearest sample. Two 180 Hz high-pass sections affect only these copies. The direct sound has no added delay. A steady tone with a period equal to the difference between the taps may gain little width. Check mono, transient detail, low notes and sustained sounds when evaluating other voicings.

### Reuse

- Call `stereoImage(source, schedule)` once. The host supplies a cancellable audio-clock callback. Use `update(width, create, gain)`, or `update(1, 0, 1)` to fade to bypass. A rapid reversal cancels the pending disconnect. Call `clear()` to discard reflections on a cut, `retire()` before reusing a quiet mixer, and `close()` to disconnect.
- [Output stages](../../packages/waterfall-core/src/sim/master-output.ts) share one control owner table. It drives rack order, Explorer, PX-24 eligibility and the controls a sound program leaves alone. Keep stored positions independent of processing order. Append new keys in the settings tables and add sparse defaults for old saves.
- Reuse `OutputDevice.bypassSwitch` for a power switch that edits the saved setting and routes the same dial. Each face supplies its own label and help text. Use the live setting for readouts.
- Give `<stereo-image-meter>` a `.read` function returning a [stereo reading](../../packages/waterfall-core/src/audio/stereo-stats.ts) or undefined. Read both channels from the same tap. The host owns audio. The view shares a clock with other visible meters and stops sampling when hidden or detached.

The L and R bars show sample peaks. Mid and Side show RMS in dBFS. Correlation of +1 means matching polarity, −1 means opposite polarity, and a dash means one or both ears lack a signal. Negative correlation alone does not establish a wiring fault. At 200%, uncorrelated equal-power channels give an expected correlation of −0.6.

## Checks

```sh
node --test --test-concurrency=1 tests/audio-boundary.test.mjs tests/audio-nodes.test.mjs tests/spectra.test.mjs tests/return-chains.test.mjs
npm run test:browser -- --audio
npm run test:browser -- --interface
```

The [offline check](../../tests/return-render.mjs) feeds impulses and a held left channel through native nodes. For a left-only 0.125 sample at 200% expect 0.1875 on the left and −0.0625 on the right. It checks cancellation before output protection at 44.1, 48 and 96 kHz, as well as reversing a bypass fade at 48 kHz. Use the [rack checks](../../tests/rack-ui.mjs) for the independent readout and the fixed row order. Hardware timing and listening require separate tests.
