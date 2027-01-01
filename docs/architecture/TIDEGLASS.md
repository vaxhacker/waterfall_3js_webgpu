# TIDEGLASS mastering EQ

Open **Mixer** with **L**, select **Master**, then open **Equalizer**. If the rack has no EQ, choose **Add effect → Equalizer**. The same **Engine** selector works on source strips and both returns. Input EQ stays on the detector path.

![Master Equalizer with Mid/Side and live third-octave analysis](tideglass/after-1100.jpg)

[View the narrow layout](tideglass/after-390.jpg)

## Find a resonance

1. Enable sound and switch the EQ on. Choose **Tideglass · Hollow rock** and select band 2. The preset puts a narrow cut at 84 Hz and a second cut at 168 Hz.
2. Press **Hunt** and drag the point sideways. You hear a narrow band around the chosen frequency. Move vertically to adjust a bell or shelf's gain at the same time. For a momentary hunt, Ctrl-drag, Command-drag or right-drag a point.
3. While hunting, hold **Shift** or turn on **Overtones** to snap to multiples of the starting frequency, through the ninth overtone or 20 kHz. With the point focused, use the left and right arrows. **Home** returns to the fundamental.
4. Press **Escape** to hear the mix with your edit. **Lock Hz** or holding Alt keeps graph edits at that frequency. Drag up or down to adjust depth. Shift-drag horizontally or scroll on a handle to adjust Q. **Undo** restores an earlier edit.

The numbered **Filter solo** buttons let you hear the response of one or more enabled filters together. **Solo** beside Mute isolates the source region, even for a notch. Right-click a channel name to listen to that channel. These auditions affect the output, including recordings. Escape ends them.

**Mute** skips one band. **Reset** restores the selected band or one row of controls across the edited curve. **Disable all bands** keeps every shape and value for later. Global cuts, mix and trim remain active.

## Pick an engine

| Engine | Try it for | Added frames at 48 kHz | EQ delay |
| --- | --- | ---: | ---: |
| Classic | Existing scenes and everyday adjustments | 0 | 0 ms |
| Minimum phase | Playing live with **Tideglass · Live keys** | 0 | 0 ms |
| Minimum phase with 2× | High shelves with **Tideglass · Air veil** | 64 | 1.33 ms |
| Linear · STD | General shaping with **Tideglass · River mist** | 2,048 | 42.67 ms |
| Linear · High | Side reflections with **Tideglass · Open shore** | 4,096 | 85.33 ms |
| Linear · Max | Narrow bass corrections with **Tideglass · Hollow rock** | 8,192 | 170.67 ms |

**Minimum phase · Matched** and the three **Linear · Matched** engines follow the analog curve up to the top of the range, with the delays of their plain versions. **Natural phase** has the matched curve and nearly the phase of an analog filter, for 32 frames of delay. The plain engines keep the curves that older mixes were saved with.

The readout shows this EQ's delay at the mix rate. Other effects and the device can add more. Even a flat linear EQ reserves its delay until bypassed or mixed to zero. Parallel channels wait for the slowest path. For responsive keys, choose minimum phase with oversampling off. Longer linear filters resolve finer bass detail, cost more to update and can ring before sharp attacks. During fast edits the graph can lead playback while a new filter fills.

**Oversample** designs the response at twice the mix rate to refine the high end. Linear modes retain the same delay either way. [Playback](../../packages/waterfall-core/src/sim/audio-playback.ts) follows the device up to 48 kHz. The 2× option leaves that clock unchanged. Below about 43.48 kHz the converter uses a longer filter to protect the highest usable frequencies. That adds 256 frames in minimum phase, versus 64 frames at 44.1 and 48 kHz.

### When a narrow boost sounds too soft

With a 48 kHz mix, 2× enabled and the other controls flat, set a bell to 20 Hz, Q 20 and +24 dB. The response at 20 Hz reaches +2.91 dB in STD, +5.07 dB in High and +9.41 dB in Max. A one-hertz-wide correction needs a long response. Even Max cuts off part of that response. A linear filter also spreads a sharp attack on both sides of the delayed signal.

Select the band with the plot visible. When the linear and minimum-phase responses differ by at least 0.25 dB at its center, the editor shows both estimates for the current curve. These include the other bands, mix and trim. **Use minimum phase** changes the whole EQ, preserves the two curves and reaches the full boost in this example. **Undo** restores the previous engine. Reduce your monitoring level before trying a large boost.

## Shape and inspect the mix

Each curve has eight bands. **Stereo** shares a curve. **Mid/Side** and **Left/Right** let you edit each component independently. Try **Open shore**, select **Side** and toggle **Solo Side** to hear the reflections. **Link edits** applies each control you change to both curves. Editing a muted band wakes it locally. A linked frequency change leaves the other curve’s mute and gain alone. Use **Copy** to match the whole curve or **Swap** to exchange the two curves.

- Type `6k8` or `6.8k` into a band's frequency field for 6,800 Hz. Double-click a dial for exact entry. Scroll on the plot background to zoom. **Zoom** ranges from ±3 to ±24 dB, with an automatic setting.
- Band gain runs from −24 to +24 dB. Focus a point and press **Shift+Up** or **Shift+Down** for a 0.10 dB step in Classic or 0.04 dB in TIDEGLASS. The step starts at the stored gain. After switching to Classic, one fine step up from +0.04 dB gives +0.14 dB.
- Choose **Map range** to set the exact gain limits of a route. Relative modulation keeps the original −18 to +18 dB travel when the starting gain is inside that interval, so older mixes keep their sound. A starting gain outside it uses the full ±24 dB range.
- Bells allow Q from 0.05 to 20. Shelves and 24 dB/octave cuts use 0.35 to 1.41. The 12 dB/octave cuts have fixed Q in TIDEGLASS. Allow headroom with **Trim** when boosting.
- Choose **Display → Third octave** and switch between **Pre EQ** and **Post EQ**. Each bar reports the stronger channel. **Hold** freezes the view. **Analyzer settings** offers responsive second-order or selective sixth-order filters, RMS or peak level, speed, peak hold, weighting and appearance. Choose **Analyzer only** to hide the response graph. Right-click the bars to open settings. Click either peak meter to clear held peaks. **Save defaults** stores the graph zoom and analyzer settings except gain in this browser. Weighting and analyzer gain affect only the display.

## Choose a slope

**Shape** and **Slope** are separate. A notch and a band-pass have one slope, so their second menu goes away. Cuts come in 6, 12, 18, 24, 36, 48, 72 and 96 dB per octave. Bells and shelves have steeper versions too, which keep their gain and width and get a flatter top. A steep band needs an engine that can draw it, so Classic plays it in minimum phase.

## Let a band move

1. Turn **Range** away from zero. The band now moves by up to that much when its own part of the sound gets loud. A negative range turns it down and a positive one brings it up.
2. **Threshold** starts at **Auto**, which follows the usual level of the sound. Set a level for a fixed threshold. A soft knee starts just below it.
3. **Attack** and **Release** follow the frequency of the band. The middle of each dial suits most sounds.
4. Turn on **Spectral** to move only the frequencies that stick out inside the band. This adds 2,048 frames of delay at 48 kHz.

A dot beside the handle shows where the band is right now. Gain and Range together stop at 30 dB. The chosen engine plays every band at rest. Only the movement is added in minimum phase, so a band that rests sounds the same with or without Range. It always has its full depth. A narrow bass band at rest can lose some of its own in linear phase: a cut of 12 dB at 60 Hz and Q 4 reaches 6.8 dB in STD and 11.1 dB in Max, while a movement of 12 dB is 12 dB in both. With Range at zero nothing is added to the signal path.

## Compare two channels

Choose a channel under **Compare**. Red shows where both are strong in the same range, after their EQs. It goes out as you cut one of them. After three seconds of sound on both, **Match** gives this channel the tone of the other one. The curve it finds replaces the whole EQ: all bands, both cuts, the mode, **Gain scale**, **Adaptive Q** and **Mix**. It keeps the kind of phase you chose, leaves loudness alone and stays out of ranges that one of them does not have. One **Undo** takes it back. **Hold** keeps the red and what was heard so far, while you look.

## Take a curve to another track

1. Choose **My EQs**, enter a name and choose **Save**. The browser stores the authored settings for both curves, including the engine, mix, trim and bypass.
2. Open another track's Equalizer, choose **My EQs**, select the saved name and press **Recall**. Faders, sends, routing and automation stay on their own tracks. **Undo** reverses a recall.
3. To update a saved preset, select it and choose **Replace** twice. Editing the name first also renames it. **Delete** asks for confirmation too.
4. Use **Export bank** and **Import bank** to transfer a Waterfall EQ bank between browsers. Import validates the entire file before writing. If a local name already exists, it keeps the local version. Import leaves playback alone. Scene links carry the applied settings only.

5. To move just the current settings, choose **Export CSV**. On the destination strip choose **Open CSV**. A successful import is one undoable edit and leaves the saved bank alone. If several reads overlap, the last file selected wins. Changing scenes or closing the library cancels outstanding reads.

The first row identifies version 1. The next 11 rows describe global controls. Below the header, include bands 1–8 once each for Primary and Secondary. Primary holds Stereo, Mid or Left. Secondary holds the stored second lane, Side or Right. Keep shape names as exported and use decimal points for numbers. The reader accepts quoted cells, reordered bands and a UTF-8 byte order mark. Files over 16 KiB, unknown fields, repeats, missing rows and out-of-range values fail before any settings change. Fractional switches from older scenes export the choice heard in playback. Continuous values keep their precision.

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
| Add a shape or mode | [Equalizer](../../packages/waterfall-core/src/sim/equalizer.ts) builds one plan for playback and preview. Append numeric codes, preserve [strip addresses](../../packages/waterfall-core/src/sim/insert-design.ts) and supply [older scene defaults](../../packages/waterfall-core/src/sim/later-settings.ts). |
| Add a portable processor bank | [InsertLibrary](../../packages/waterfall-core/src/ui/insert-library.ts) uses [AppPresetLibrary](../../packages/waterfall-core/src/ui/app-presets.ts) with its own storage key. Supply the device fields to `insertPatch` so old strip aliases and canonical Master names map in either direction. |
| Add a single-file exchange format | Pass a typed reader and writer to [InsertLibrary](../../packages/waterfall-core/src/ui/insert-library.ts). Follow the [curve codec](../../packages/waterfall-core/src/sim/eq-exchange.ts) for a versioned format that validates every field before recall. Keep the exchange vocabulary independent of translated labels. |
| Design a response | [Mastering DSP](../../packages/waterfall-core/src/audio/mastering.ts) takes sections in Hz, Q and dB. It shares [Fourier transforms](../../packages/waterfall-core/src/audio/fourier.ts) with reverb. Each linear lane combines its sections, takes the magnitude and applies a Hamming window. A leading zero before the symmetric coefficients gives an integer delay. The graph packs even and odd samples into a half-size FFT and retains one real spectrum per cached design. |
| Render and align | [Lane construction](../../packages/waterfall-core/src/sim/mastering-path.ts) uses the [recursive worklet](../../packages/waterfall-core/src/audio/mastering-worklet.ts) for subsequent minimum-phase edits after loading. The first edit and fallback use native IIR filters. A symmetric FIR recombines the two phases at 2×. Linear modes use unnormalized convolution. Keep `masterDelay` consistent with the [dry blend](../../packages/waterfall-core/src/sim/eq-graph.ts), [parallel compensation](../../packages/waterfall-core/src/sim/audio-timing.ts) and [shared Master](../../packages/waterfall-core/src/sim/sound-morph.ts) through deck fades. |
| Add a meter | Follow [third-octave analysis](../../packages/waterfall-core/src/audio/third-octave.ts) and its [panel](../../packages/waterfall-core/src/ui/third-octave.ts). Close the `EQScope.tap` subscription when the view stops reading. The meter worklet has no output. |

Use the [acceptance checklist](TIDEGLASS-CHECKLIST.md) to track coverage, measurements and remaining device checks.

## Verify a change

Run these checks from the repository root.

```sh
node --test --test-concurrency=1 tests/mastering*.test.mjs tests/third-octave.test.mjs tests/audio-boundary.test.mjs tests/reverb-tail.test.mjs
node --test --test-concurrency=1 tests/app-orders.test.mjs tests/focus-lines.test.mjs tests/audio-output.test.mjs
node --test --test-concurrency=1 tests/setting-groups.test.mjs tests/leaky-pipe.test.mjs tests/strip-migration.test.mjs
node --test --test-concurrency=1 --test-name-pattern='EQ |strip|legacy|sound engine loads' tests/audio.test.mjs
node tests/mastering-rates.mjs
node tests/mastering-delivery.mjs --software
```

The muted delivery test compares bypass, Minimum 2× and Max 2× while editing both curves. It measures the audio clock, channel frequencies and missing or invalid render blocks. It checks a settled −6 dB trim after the sweep. Reported request counts include edits that may be combined before rendering. Use `--short` for a one-second smoke test.

On an idle machine, run `node tests/mastering-delivery.mjs --device` for device statistics. The probe sends silence to the output. Keep the tab active. The test fails on unavailable or stalled counters and on detected underruns. The reported rate belongs to the playback context. Record the physical device and its configured rate separately.

Waterfall compensates the active signal paths automatically. The playback and recording clocks stay under host control.

The [browser renders](../../tests/mastering-render.mjs) exercise the native audio graph. The rate study compares the actual filter taps from 44.1 to 192 kHz offline. For live checks, compare bypass and partial Mix, then change resolution during an A/B fade with a parallel return. Check for dropouts and verify that closing the editor ends auditions and leaves playback running.
