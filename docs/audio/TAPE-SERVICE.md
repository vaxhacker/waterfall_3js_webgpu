# Tape service

In **Mixer → Tape**, select **911 · 15** and open **Service**. Start with a quiet signal, then push **Record level** by 6 dB with **Link trim** on. The meters show whether peaks are getting through. The two curves show how much treble disappears as the level rises. Set **Lift tape** to hear the electronics and noise reduction by themselves.

For a standalone processor, a single reusable stage or an offline sweep, see [Reuse the tape deck](../../packages/waterfall-core/src/audio/README.md#reuse-the-tape-deck).

## Which sound to choose

| Goal | Setup |
| --- | --- |
| Keep an existing scene | Leave Quality at Economy, the head at Original and the noise source at Legacy. Stored valves, stock, pitch motion and wear keep their old behavior. |
| Hear magnetic memory | Choose Valve reel. Raise Saturation with Ferric or High output selected. Open Service and watch the forward and return paths in the field plot. |
| Check against published levels | Choose 911 · 15. Set Hiss to zero for distortion measurements. The preset turns off valves and pitch motion. |
| Change brightness before compression | Select a record curve and leave Playback at Match record. Hotter treble compresses sooner. Switch playback to Flat to hear just the record emphasis. |
| Explore misalignment | Choose Physical head. Increase spacing or azimuth on a bright stereo source. Listen in mono, then reverse the sign of the tilt. |
| Color several strips together | Set Link edits to the same letter on each deck. The next linked edit travels to the other members. Assigning a letter alone leaves all current levels intact. |

Groups A–H share edits to the deck including presets, quality and tape speed. Power, Mix, Trim, channel volume, sends and modulation stay with their own strips. Explicit assignments in a scene win. Group members have their own heads, envelope state and audio paths. Choose **Per strip** to decorrelate hiss between simultaneous inserts.

## Inside the recorder

**Alignment.** Record level controls gain upstream of the record valve. Link trim applies the opposite gain on the wet path, so it compensates the knob movement but cannot undo compression. Circuit room sets a smooth limit relative to the selected RMS meter reference at the record and playback amplifiers. Zero disables this extra limiting. Soft clip rounds wet peaks above 0.75 full scale. Leave headroom for crosstalk and downstream processing.

The record and playback filters can match or differ. Flat adds no emphasis. The IEC 7½, IEC 15, NAB and AES 30 curves use 70, 35, 50 and 17.5 µs respectively. NAB also has a 3180 µs bass rise. Practical limits at 10 Hz and 19 kHz keep these digital approximations bounded. Pre-emphasis adds a reversible treble shelf to any pairing. Original retains the historical linked color. For a separate standard at playback, choose an explicit record curve such as Flat.

**Heads.** Speed in inches per second divided by signal frequency gives wavelength in inches. The write filter approximates the region at the trailing edge of the record gap. The pickup averages the field across the replay gap and the skewed track. Increasing coating depth or head lift weakens short wavelengths. Azimuth is in arc minutes. The delay between tracks assumes a 0.5 mm guard band. Track width affects the tilt calculation. In 911 mode the nominal 3 µm gap, 11 µm layer and 0.2 µm spacing are normalized out of the loss curve so their effect is counted once. Model dimensions and reference normalization are approximations.

**Noise.** Hiss is independent in each ear. Legacy repeats the original insert seeds. Per strip uses a stable channel-specific seed and gates idle noise. Continuous also allows hiss in silent sections while the deck runs. Asperity multiplies the recorded signal by filtered grain and falls to silence with the note. Crosstalk passes a low-pass filtered copy of one wet track into its neighbor. Full scale on this knob is 10% coupling at low frequencies.

The encoder is before the record electronics and the decoder follows playback. Four bands treats bass, body and two overlapping high bands separately. High bands leaves the body alone. Sliding treble changes the split with level. Wide I and Wide II compress the whole signal with different detector bandwidths. Match encoder follows the selected model. A decoder alone is useful for effects. These five original voicings have tracking error and are unsuitable for archival restoration.

**Flange.** The fixed reel is delayed by Reel offset so the second read can lead it or lag behind. Pressure moves from a full lead to a full lag. At zero, reversing the moving reel cancels the two readings. In Triggered mode press Throw reel to sweep and press again to reverse. In this mode the moving copy fades out between passes. Both paths share one recorded signal. For separate feedback heads, use [SPACEDUB](SPACEDUB.md).

## What the meters measure

The needles track the live signal at the input and output. Changing **0 VU** changes the meter reference, compander calibration and the 911 drive reference. Flux at 0 VU sets the magnetic level at that reference. For example, 640 nWb/m gives twice the nominal field strength of 320 nWb/m.

The service plots run the saved deck settings on a separate worker at 48 kHz. A sweep uses 12 fixed tones, 80 ms settling and a 20 ms measurement at each level. It shows wet gain at −20 and 0 VU. Motion, grain, dropouts, hiss and flange are disabled during measurement. The field plot uses one 1 kHz cycle at 0 VU from the record stage itself. The axes share a scale. Circuit filtering can also open the loop. THD sums harmonics 2–20 and H3 is relative to the fundamental. The display does not sample the user's audio. Edits cancel stale jobs. Collapsing the panel terminates the worker.

## Measurement basis

[Recording The Masters, SM911 technical data, p. 3](https://www.recordingthemasters.com/s/fiche_sm911_rtm_2022.pdf#page=3) supplies the targets. The named alignment uses 15 IPS, NAB, 7 µm record gap, 3 µm replay gap, 2.575 mm width and 320 nWb/m at −18 dBFS RMS. Saturation at 50% defines nominal sensitivity. The third harmonic and overload knee are fitted together using an odd transfer. The overbias control approximates the [10 kHz drop procedure](https://www.recordingthemasters.com/faqs-1). At low level, find the maximum near Bias −50 and increase to zero. Only 15 IPS has the stated level fit. The 7½ and 30 IPS responses extrapolate from it.

Ferric and High output retain the dynamic coating model. The separate 911 fit replaces the stock and cannot predict all hysteresis or recovery behavior. No ultrasonic carrier is synthesized. The fitted points below are calibration checks. They cannot establish the sound of a specific recorder or accuracy against an independent capture. The fit uses the published magnetic tape data above. No hardware recordings were used to tune it.


| Check at 48 kHz, 911 · 15 | Target | Rendered |
| --- | ---: | ---: |
| H3 at 0 VU, 1 kHz | −60 dBc | −59.89 dBc |
| H3 at +4 VU, 1 kHz | −52 dBc | −51.46 dBc |
| 1 kHz maximum output near 1% H3 | +9 dB | about +8.9 dB |
| 1 kHz maximum output near 3% H3 | +12.5 dB | +12.57 dB |
| 10 kHz saturated output | +10.5 dB | +10.49 dB |
| Low-level drop at 10 kHz | 3 dB | 3.00 dB |
| Bias noise, A-weighted relative to reference | −60.5 dB | −60.44 dB |

These measurements use Hiss off except for the last row. That row uses Continuous at the preset's 18.5%, silence for half a second, a 100 ms warm-up and A-weighted power summed across 1,024-sample blocks. The ordinary preset gates idle noise. The saturation test deliberately overdrives the isolated processor by +40 dB relative to reference. Never play the test input into speakers.

### Cross-checks outside the fit

At −20 VU with the fixed 49-frame latency removed, gain and phase are −0.27 dB and +19.85° at 80 Hz, −0.006 dB and +1.52° at 1 kHz, and −0.028 dB and −0.66° at 10 kHz. The preset has no added bass bump. The existing speed sweep in `tests/tape.test.mjs` measures that circuit separately. A two-tone test at 9 and 10 kHz, each −6 VU, produced 8 and 11 kHz components at −41.47 and −42.82 dBc. A +14 VU, 50 ms burst between quiet 1 kHz probes left successive 20 ms windows +0.16, +0.02 and +0.01 dB above baseline. These are predictions to check against held-out recordings.

## Speed and foldback

Run `node tests/tape-bench.mjs` from the project root with Node 24. The bench uses the minified kernel, 128-frame stereo blocks, no audio device, a warm-up and the median of three passes. `--quick` runs only the transfer, bias and single-tone checks. CPU figures are indicative milliseconds of thread CPU per second of 48 kHz audio in one local Node run. Each pair is one deck / three decks. A single audio thread has 1,000 ms per second for the whole graph. Leave room for other effects, voices and scheduling jitter.

| Deck | Economy 2× | Studio 4× | Mastering 8× |
| --- | ---: | ---: | ---: |
| Linear controls | 21 / 56 | 53 / 156 | 138 / 418 |
| Ferric at 46% | 29 / 100 | 80 / 243 | 197 / 627 |
| 911 alignment, noise off | 35 / 116 | 89 / 272 | 205 / 619 |
| Valve reel | 180 / 527 | 350 / 1,097 | 708 / 2,105 |

For a repeatable check on a known machine, run `node tests/tape-bench.mjs --budget reference 4 3 400`. That example allows three 4× reference decks a total of 400 ms per second and returns a failing exit status above it. Replace `reference` with `flat`, `ferric` or `valves` to time another setup. Pick a limit based on the time the rest of the mix needs. Older Node versions without per-thread timing report wall time and include scheduling delays.

Economy stays the default for live use. Start at 4× for one exposed tape part. Reserve 8× for isolated or offline use. At 48 kHz the internal rates are 96, 192 and 384 kHz. Base delays are 8, 33 and 65 host samples respectively. Physical and 911 heads add 16, plus any intentional pitch motion, skew and flange. The insert delays its dry side for the blend. It cannot compensate separate parallel buses. Quality or head changes briefly fade through the direct path to avoid running two expensive circuits at once.

With Ferric at 46%, 15 IPS and a 15.5 kHz sine at −18 dBFS RMS, the 1.5 kHz folded third harmonic at 48 kHz went from −36.26 dBc to −82.66 and −82.55 dBc. The 44.1 kHz result at 2.4 kHz was −32.11, −96.88 and −125.68 dBc. A wider check matters. The strongest unwanted output across eight tones from 12.6 to 19.6 kHz measured −26.62, −42.42 and −57.00 dBc at 48 kHz and −26.72, −42.66 and −51.65 at 44.1 kHz. Higher rates reduce many aliases. Some near-Nyquist artifacts remain.

## Blind listening against a recorder

Use an authorized recording of a real recorder as the reference. Render the same input with two WaterfallSim settings, for example the 911 alignment and Valve reel. Log the recorder, heads, alignment, tape batch, speed, levels, build and settings with the material. Reserve part of the material for listening after the fit. Include a quiet waterfall after a splash, a short percussion hit, a sustained bell, bass and a full mix.

Run `node tests/tape-listen.mjs hardware.wav waterfall.wav alternate.wav .cache/listen-01` with FFmpeg installed. Choose a fresh output directory per excerpt. The tool reads the first 20 seconds of each local WAV, converts to stereo at 48 kHz, searches ±250 ms for a common start, trims to the overlap, measures EBU R128 integrated loudness and reduces the target if needed for 2 dB true-peak headroom. Use at least two seconds with a distinct attack and inspect the offset and correlation in `key.json`. Reject ambiguous alignments on periodic tones. This corrects a fixed offset only. Check drift separately.

To render the WaterfallSim side directly from an unprocessed file, use `node tests/tape-listen.mjs --dry hardware.wav dry.wav alternate.wav .cache/listen-02`. This runs the 911 · 15 preset on the actual stereo input. It preserves channel separation and uses the Master seed and 128-frame worklet block size.

Keep `key.json` private. Give the listener only `listen.html`, which includes audio and needs no network. Switch between the reference and both anonymous candidates. Score resemblance and preference separately. Copy the results after six trials, then use the key to decode each A/B choice. Repeating one excerpt six times measures consistency for that excerpt. Use several independent listeners and examples before making any quality claim.

See the [verification checklist](TAPE-CHECKLIST.md) for remaining work.
