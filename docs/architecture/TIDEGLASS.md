# TIDEGLASS mastering EQ

Open **Mixer** with **L**, select **Master**, then open **Equalizer**. If the rack has no EQ, choose **Add effect → Equalizer**. The same **Engine** selector works on source strips and both returns. Input EQ stays on the detector path.

![Master Equalizer with Mid/Side and live third-octave analysis](tideglass/after-1100.jpg)

[View the narrow layout](tideglass/after-390.jpg)

## Find a resonance

1. Enable sound and switch the EQ on. Choose **Tideglass · Hollow rock** and select band 2. The preset puts a narrow cut at 84 Hz and a second cut at 168 Hz.
2. Press **Hunt** and drag the point sideways. You hear a narrow band around the chosen frequency. The drag moves the band's frequency and keeps its gain and Q. For a momentary hunt, Ctrl-drag, Command-drag or right-drag a point.
3. While hunting, hold **Shift** or turn on **Overtones** to snap to multiples of the starting frequency, through the ninth overtone or 20 kHz. With the point focused, use the left and right arrows. **Home** returns to the fundamental.
4. Press **Escape** to hear the mix with your edit. **Lock Hz** keeps graph edits at that frequency. Adjust the depth vertically or Alt-drag vertically to change Q. **Undo** restores an earlier edit.

Solo and Hunt change what reaches the output, including recordings. **Mute** skips one band. **Reset** restores the selected band or one row of controls across the edited curve.

## Pick an engine

| Engine | Try it for | Added frames at 48 kHz | EQ delay |
| --- | --- | ---: | ---: |
| Classic | Existing scenes and everyday adjustments | 0 | 0 ms |
| Minimum phase | Playing live with **Tideglass · Live keys** | 0 | 0 ms |
| Minimum phase with 2× | High shelves with **Tideglass · Air veil** | 64 | 1.33 ms |
| Linear · STD | General shaping with **Tideglass · River mist** | 2,048 | 42.67 ms |
| Linear · High | Side reflections with **Tideglass · Open shore** | 4,096 | 85.33 ms |
| Linear · Max | Narrow bass corrections with **Tideglass · Hollow rock** | 8,192 | 170.67 ms |

The readout shows this EQ's delay at the mix rate. Other effects and the device can add more. Even a flat linear EQ reserves its delay until bypassed or mixed to zero. Parallel channels wait for the slowest path. For responsive keys, choose minimum phase with oversampling off. Longer linear filters resolve finer bass detail, cost more to update and can ring before sharp attacks. During fast edits the graph can lead playback while a new filter fills.

**Oversample** designs the response at twice the mix rate to refine the high end. Linear modes retain the same delay either way. [Playback](../../src/sim/audio-playback.ts) follows the device up to 48 kHz. The 2× option leaves that clock unchanged.

## Shape and inspect the mix

Each curve has eight bands. **Stereo** shares a curve. **Mid/Side** and **Left/Right** let you edit each component independently. Try **Open shore**, select **Side** and toggle **Solo Side** to hear the reflections. **Link edits** applies each control you change to both curves. The other controls keep their independent values. Use **Copy** to match the whole curve or **Swap** to exchange the two curves.

- Type `6k8` or `6.8k` into a band's frequency field for 6,800 Hz. Shift-drag outside Hunt for finer edits. **Zoom** ranges from ±3 to ±24 dB, with an automatic setting.
- Bells allow Q from 0.05 to 20. Shelves and 24 dB/octave cuts use 0.35 to 1.41. The 12 dB/octave cuts have fixed Q in TIDEGLASS. Allow headroom with **Trim** when boosting.
- Choose **Display → Third octave** and switch between **Pre EQ** and **Post EQ**. Each bar reports the stronger channel. **Hold** freezes the view. **Analyzer settings** offers responsive second-order or selective sixth-order filters, RMS or peak level, speed, peak hold, weighting and appearance. **Save defaults** stores analyzer preferences in this browser. Weighting and analyzer gain affect only the display.

## Take a curve to another track

1. Choose **My EQs**, enter a name and choose **Save**. The browser stores the authored settings for both curves, including the engine, mix, trim and bypass.
2. Open another track's Equalizer, choose **My EQs**, select the saved name and press **Recall**. Faders, sends, routing and automation stay on their own tracks. **Undo** reverses a recall.
3. To update a saved preset, select it and choose **Replace** twice. Editing the name first also renames it. **Delete** asks for confirmation too. The personal bank stays in this browser. For another machine use a Waterfall scene file or share link with the curve applied.

## Sample rate study

The test patch combines a 40 Hz bell at +9 dB and Q 4 with a 15 kHz high shelf at +8 dB and Q 0.707. These are measurements of TIDEGLASS coefficients from `tests/mastering-rates.mjs`. They describe a single curve.

| Resolution | 40 Hz at 48 kHz | 18 kHz at 48 kHz | 18 kHz at 48 kHz with 2× | 18 kHz at 96 kHz |
| --- | ---: | ---: | ---: | ---: |
| STD | +4.819 dB | +6.878 dB | +5.584 dB | +5.584 dB |
| High | +6.569 dB | +6.878 dB | +5.584 dB | +5.584 dB |
| Max | +7.918 dB | +6.878 dB | +5.584 dB | +5.584 dB |

The longer filters get closer to the requested narrow bass boost. Doubling the internal rate brings the shelf closer to the native 96 kHz design. No setting can recover source material above the mix's Nyquist frequency.

A higher playback rate would require a new audio context. At 96 kHz the browser has half as much time for each 128-frame block, and maintaining the same linear EQ delay requires twice the kernel length. Before changing playback policy, measure two decks under load, check the reverb partition schedule, retest converted and decoded field audio, and verify recorded duration and replay sync through the Opus encoder.

## Extend the signal path

| Change | Start here |
| --- | --- |
| Add a shape or mode | [Equalizer](../../src/sim/equalizer.ts) builds one plan for playback and preview. Append numeric codes, preserve [strip addresses](../../src/sim/insert-design.ts) and supply [older scene defaults](../../src/sim/later-settings.ts). |
| Add a portable processor bank | [InsertLibrary](../../src/ui/insert-library.ts) uses [AppPresetLibrary](../../src/ui/app-presets.ts) with its own storage key. Supply the device fields to `insertPatch` so old strip aliases and canonical Master names map in either direction. |
| Design a response | [Mastering DSP](../../src/audio/mastering.ts) takes sections in Hz, Q and dB. It shares [Fourier transforms](../../src/audio/fourier.ts) with reverb. Each linear lane combines its sections, takes the magnitude and applies a Hamming window. A leading zero before the symmetric coefficients gives an integer delay. |
| Render and align | [Lane construction](../../src/sim/mastering-path.ts) uses native recursive filters for minimum phase at 1× and unnormalized convolution otherwise. Keep `masterDelay` consistent with the [dry blend](../../src/sim/eq-graph.ts), [parallel compensation](../../src/sim/audio-timing.ts) and [shared Master](../../src/sim/sound-morph.ts) through deck fades. |
| Add a meter | Follow [third-octave analysis](../../src/audio/third-octave.ts) and its [panel](../../src/ui/third-octave.ts). Close the `EQScope.tap` subscription when the view stops reading. The meter worklet has no output. |

[PSP Neon HR](https://www.pspaudioware.com/products/psp-neon-hr) and its [operation manual](https://www.bhphotovideo.com/lit_files/1074733.pdf#page=5) informed the design. TIDEGLASS uses independent coefficients and rate conversion. At 2× the minimum-phase response uses a tapered, finite approximation that can differ from a recursive filter on long bass tails. No sample-for-sample match to PSP or its proprietary FAT processing has been established.

## Verify a change

Run these checks from the repository root.

```sh
node --test --test-concurrency=1 tests/mastering*.test.mjs tests/third-octave.test.mjs tests/audio-boundary.test.mjs tests/reverb-tail.test.mjs
node --test --test-concurrency=1 tests/app-orders.test.mjs tests/focus-lines.test.mjs tests/audio-output.test.mjs
node --test --test-concurrency=1 tests/setting-groups.test.mjs tests/leaky-pipe.test.mjs tests/strip-migration.test.mjs
node --test --test-concurrency=1 --test-name-pattern='EQ |strip|legacy|sound engine loads' tests/audio.test.mjs
node tests/mastering-rates.mjs
```

Latency compensation follows the active Waterfall graph automatically. There is no external host delay-reporting switch. The preset bank uses Waterfall data and cannot import PSP session files.

The [browser renders](../../tests/mastering-render.mjs) exercise the native audio graph. The rate study compares the actual filter taps from 44.1 to 192 kHz offline. For live checks, compare bypass and partial Mix, then change resolution during an A/B fade with a parallel return. Check for dropouts and verify that closing the editor ends auditions and leaves playback running.
