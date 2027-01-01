# Master limiter

In **Mixer → Master**, open **Limiter** at the end of the strip. Start with **Studio master** for slow leveling, independent peak control and 8× protection. **Clear master** uses a single linked envelope with adaptive release. Raise Input gain until the needle moves on the loudest accents. Lower it if the quieter parts never recover. The power switch preserves the settings. Selecting a preset recalls the whole limiter, including power.

The movable **Peak limiter** in Add effect controls an individual insert point. Both decks feed one fixed Master limiter after their shared effects. Export audio takes its signal here. The permanent output guard follows this tap and protects playback and video capture, including during bypass or a worklet failure.

## Choosing a response

| Algorithm | When to try it | What Release controls |
| --- | --- | --- |
| Classic | An even, predictable return | A fixed exponential recovery |
| Adaptive | A mix with occasional sharp hits and long loud sections | A faster return after short hits and a slower return through sustained overload |
| Punch | Percussion with deep cuts | A fast initial return that slows as gain approaches unity |
| Studio | A mix with uneven levels and sharp stereo accents | The main envelope. Recovery separately sets the speed of the peak catch |

**Hold** in the linked modes and Studio predictors keeps the deepest cut for up to 50 ms before recovery. At 40 Hz a half cycle lasts 12.5 ms. The original 13 ms hold spans the gap between opposite peaks. Shorten it for rhythm or lengthen it if the low end starts to buzz.

**Knee** rounds the corner on the curve. With a 6 dB knee the limiter starts easing in 3 dB below its working limit. In the three linked modes the diagonal shows unity, and the horizontal center marks the selected ceiling. The curve shows the steady transfer. The needle shows actual reduction, including hold and recovery.

The selectors edit saved positions. The readout beside the graph follows the current algorithm and detector during modulation. Use the normal pins, macros, LFOs and sidechain routes on the scene controls. Store A and Store B remember the authored limiter settings while the panel stays open. Recall includes power and leaves the modulation routes alone. Old scenes and the four original presets use Classic, Sample peak, 13 ms Hold and a hard knee.

## Shaping the sound in Studio

1. **Leveler** turns down sustained energy in both channels. Start at −5 dB relative to the ceiling. At 0 the stage releases to unity. The slow detector averages the louder side over 140 ms, with 220 ms attack and 1.1 s release.
2. **Attack** lets an onset through the main gain envelope. The First and Second options use one or two smoothing stages. A dense signal recovers more slowly. **Link** at 100% applies the deeper main cut to both channels. Lower Link to keep more room on the quiet side. The image can move.
3. **Enhance** lifts the leading edge according to recent peak, power and stereo width. **Safe** leaves less lift near the ceiling. Above 100% the lift grows more quickly. Try **Wide transients** on spaced hits. Compare at a similar listening level.
4. **Masking** restrains the proposed lift. Up to seven overlapping sidechain bands compare the proposed change with the sound in that band and its neighbors. A recent loud sound continues to mask some change during an 18 ms decay. **Error** above 0 dB flags a proposal above this model’s allowance before restraint. **Lift** shows the resulting boost. These are relative engineering estimates. They do not predict what an individual listener will hear. The audio itself stays full band.
5. **Transient** controls each side separately. React clips tips and can add harmonics. Predict short and Predict smooth spread the cut across part or all of the first quarter of the lookahead. **Recovery** controls how quickly that cut releases. Short settings can roughen a sustained bass note. Try **Dense attack** to hear React.
6. **Peak detection** applies the selected protection after shaping. The rest of the lookahead belongs to this stage. At 48 kHz the split is 18 frames plus 54 frames, 72 total. **TP cut** shows the extra reduction. The permanent guard stays downstream.

The envelopes, perceptual weights and shaping profiles are original designs. The named modes describe behavior and make no claim of matching a commercial processor.

## Reading the ceiling

The amber marks show the selected ceiling. IN reads the driven signal and PRE reads before gain. L and R measure the limiter result including output trim. Classic, Adaptive and Punch apply the same gain to both channels. The compact L/R meter in the rack reads the same samples as audio export, before the playback guard and monitor volume. With bypass on, a peak above 0 dBFS can reach a floating-point export even when the speaker meter reads below 0 dBFS.

| Peak detection | Meter | Reserve below the selected ceiling at 44.1 or 48 kHz |
| --- | --- | --- |
| Sample peak | dBFS | 0 dB |
| True peak 2× | dBTP | 2 dB |
| True peak 4× | dBTP | 0.6 dB |
| True peak 8× | dBTP | 0.18 dB |

Higher factors check more instants between each pair of stored samples. A coarser grid uses more reserve to allow for peaks between its measurements. A short lookahead at low sample rates can require extra reserve, shown beside the graph. The fixed guard also softens loud samples above −4.76 dBFS.

The detector and readouts oversample. The audible stereo path stays at the device rate with the same 1.5 ms delay at every setting. A quiet signal at zero input gain passes unchanged apart from that delay. Bypass fades back to undelayed audio. Allow a live change of power or ceiling to settle before measuring.

True peak is an estimate. Reconstruction, sample-rate conversion and lossy encoding can change the result. Check the final file if a delivery ceiling matters. These modes have no formal conformance certification.

## Output and meters

Open **Output & meters** to lower Trim or use Match drive. Match drive offsets input gain for a quick comparison. A negative input gain reserves room before its inverse is applied. Perceived loudness can still differ. The Peak meter dial follows detection by default. Choose sample, 2×, 4× or 8× for an independent reading. Pre-gain input switches IN to PRE. Neither meter control changes the sound. The needle spans 24 dB and the number includes larger cuts. Hover over the needle during Studio playback for a breakdown by stage.

## Export audio

Choose **Export audio** beside the video controls. Start playback, choose a time limit and press **Record**. Press **Stop** at any time or let the timer finish. The maximum is 120 seconds up to 96 kHz, or 30 seconds at higher rates. The file uses the stereo mix after Master effects and limiter, before speaker protection and monitor volume. If you bypass the limiter, peaks can exceed full scale.

Save the file before closing. Choose another format and press **Prepare** to convert the same take again from the original samples. Closing the window or discarding the take releases it. No scene can start a recording.

- **Raw WAV** keeps the original 32-bit float samples at the session rate, including peaks above 0 dBFS. Use this for further processing.
- **PCM WAV** offers 24 or 16 bit for delivery at the current audio rate. The 20 and 12 bit comparison modes raise the noise floor by roughly 24 dB. Those files declare valid bits inside a wider container. The summary reports clipped samples and an estimated 4× true peak.
- **MP3** encodes stereo at 128, 192, 256 or 320 kbps in a local worker. It keeps 32, 44.1 or 48 kHz and resamples other rates to 44.1 or 48 kHz. Its clipping count covers conversion to encoder input. Decoded peaks can differ.

For PCM, Round only disables dither. Flat TPDF adds independent triangular noise. A–C increasingly protect the midrange. D–F emphasize different frequency regions and account for increasing band width. Depth scales error feedback. Auto black suppresses dither after 20 ms of exact silence. Leave noise shaping until the last integer conversion.

## Building another device with Lit

Import only the elements you need from `packages/waterfall-core/src/ui`. Each module registers its own custom element. The host owns the settings, undo history, live readings and audio connections. The example uses a delay to show how an unrelated effect can store just two settings from a larger patch.

```ts
import { html } from 'lit'
import './device-snapshots'
import './peak-bank'

type Delay = { time: number, mix: number }
const keys = ['time', 'mix'] as const
function delayPanel(id: string, settings: Delay, peak: number, apply: (patch: Delay) => void) {
  return html`
    <device-snapshots label="Delay" .scope=${id} .keys=${keys} .values=${settings}
      @recall=${(event: CustomEvent<Delay>) => apply(event.detail)}></device-snapshots>
    <peak-bank unit="dBFS" .channels=${[{ name: 'S', label: 'Send', level: peak }]}></peak-bank>
  `
}
```

| Element | Contract |
| --- | --- |
| `device-snapshots` | Each instance stores two sets of numeric values. A different scope or key list clears them. Each `recall` event carries a fresh copy of the stored patch. |
| `response-plot` | Supply SVG paths for `curve`, optional `reference` and `grid`. The regular view spans 90 × 90 units. Give a standalone graph a `label`. Use `responseChoices()` for decorative 72 × 38 previews. |
| `peak-bank` | Supply one or more named channels with linear amplitudes, a unit and an optional dB marker. The host schedules updates. For other scales use `level-gauge` or `needle-gauge` with `needleScale()`. |
| `device-badge` | Set `maker` and `label` on the decorative plate. Give the enclosing device an accessible name. |
| `audio-format-picker` | Supply an `AudioFormat` as `.value` and handle `format-change`. The control retains per-format choices and loads no encoder. |
| `audio-export` | Supply a `PcmSource` as `.source`, plus `label`, `description` and `.fileStem`. The element owns the take and cancels work on disconnect. The app's `audio-export-dialog` hosts it for the Master bus. |

For a rack device extend `OutputDevice`. Call `this.dial(key, label, { labels })` for a stepped knob or `this.indexed(key, label, hint, diagrams)` for a picture menu. Keep the labels or diagrams in saved option order. The standard controls retain their pin and routing behavior. The optional `styles/rack-hardware.css` stylesheet supplies the faceplate, power lamp, knob ticks and selector finish. Place it after `super.styles` and before the device layout.

[Standalone element checks](../../tests/device-elements.mjs) mount delay and filter snapshots, a plot, send meters, a badge and the format picker. The test checks the bundle for accidental imports of the simulation, limiter panel, video editor or MP3 encoder.

## Reusing the processor

[Peak limiter](../../packages/waterfall-core/src/audio/peak-limiter.ts) accepts direct audio parameters. Keep one instance per independent stream and reuse output arrays. The instance owns delay, gain history, smoothing and the meter. Pass silence to drain the last block. Its return value includes the latency in frames. The host owns control smoothing targets, routing and worklet lifetime.

```ts
import { createPeakLimiter, type PeakSettings } from './src/audio/peak-limiter'

const limiter = createPeakLimiter(48000)
const settings: PeakSettings = {
  gainDb: 3, ceilingDb: -6, holdMs: 13, releaseMs: 160, kneeDb: 2,
  algorithm: 'Adaptive', factor: 8, bypass: false,
}
limiter.process(settings, left, right, outLeft, outRight)
```

[Peak interpolation](../../packages/waterfall-core/src/audio/true-peak.ts) supplies the shared 24-tap meter filter. Each call to `channel()` creates an independent history. For protection, the limiter also checks a second filter with up to 64 taps, using the larger of both estimates. It shortens the attack window to accommodate reconstruction inside the fixed delay. Switching detection crossfades the gain envelopes without changing the read position. The processor returns the complete stereo signal, with double-precision delay storage so extreme EQ boosts cannot erase a limited note by cancellation.

[Gain windows](../../packages/waterfall-core/src/audio/gain-window.ts) provide a bounded sliding minimum and triangular attack. [Program dynamics](../../packages/waterfall-core/src/audio/limiter-program.ts) accepts a stereo stream with a linear ceiling. Its link, enhancement and masking inputs are ratios. [Peak catch](../../packages/waterfall-core/src/audio/studio-catch.ts) owns one channel. [PCM master](../../packages/waterfall-core/src/audio/pcm-master.ts) takes float blocks at the final rate. Prepend its finish() header to the returned blocks. [PCM source](../../packages/waterfall-core/src/sim/pcm-source.ts) exposes a bounded capture operation without giving a view access to the live output node.

[The scene adapter](../../packages/waterfall-core/src/sim/limiter-processor.ts) translates saved codes into audio units and supplies each dependency to the isolated worklet. Keep new codes at the end of their menus. The extension follows Gorge so previously shared links keep their indices and future groups can append. The movable insert banks have one address per strip.

Run the focused checks from the project root.

```sh
node --test --test-concurrency=1 tests/peak-limiter.test.mjs tests/limiter-program.test.mjs tests/pcm-master.test.mjs tests/audio-export.test.mjs tests/return-chains.test.mjs tests/audio-boundary.test.mjs
node tests/limiter-device.mjs
node tests/limiter-stress.mjs --impulses=.cache/limiter-impulses.json
```

The silent stress run checks a left impulse against a right sine bed, then sweeps rates, peak factors, transient modes and synthetic signals against two independent 16× reconstructions. The optional JSON records the gain mask on a separate bipolar pilot signal, aligned to the input impulse. It includes the original settings, delay, sample values and gain on both sides. The test reverses the channels to check symmetry. Append local stereo PCM16 WAV paths to exercise normalized recordings through Studio master, the guard model and shaped 16-bit export. Only measurement summaries are printed.
