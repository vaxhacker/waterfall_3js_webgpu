# Tape speed, head wobble and the sound of motion

**Try this first.** Open [the silent tape head bench](../reviews/scrubz/tape-bench.html) locally in a browser. Select 3¾ IPS, 10 kHz, 0.6 mm width and 12 arcminutes of head angle. Move the head towards zero. The deep hole in the mono response travels up the spectrum. Reverse the angle. The leading channel changes sides. Then raise the lift by a micrometre. Both channels lose top end together.

The bench shows ideal replay geometry. The [measured results](#a-five-speed-experiment-in-waterfall) below come from Waterfall's actual tape processor. The audible [SCRUBZ comparison](TAPE-TRANSPORT.md#reproduce-the-speaker-tests) tests a third system, the monitor. Keep the three results separate.

## Inches per second

Tape carries a spatial pattern. With record speed `v` and frequency `f`, wavelength `λ = v/f`. At 15 IPS and 10 kHz, a cycle occupies 38.1 micrometres. Run the same pattern at 7½ IPS and it plays at 5 kHz. Record and reproduce at 7½ IPS and the original pitch returns. It is the wavelength on the tape that changed.

| IPS | cm/s | Wavelength at 10 kHz | 1.5 inch head delay | Time over 1,200 ft | Lift loss at 10 kHz for +1 µm |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1⅞ | 4.7625 | 4.76 µm | 800 ms | 128 min | 11.46 dB |
| 3¾ | 9.525 | 9.53 µm | 400 ms | 64 min | 5.73 dB |
| 7½ | 19.05 | 19.05 µm | 200 ms | 32 min | 2.86 dB |
| 15 | 38.1 | 38.10 µm | 100 ms | 16 min | 1.43 dB |
| 30 | 76.2 | 76.20 µm | 50 ms | 8 min | 0.72 dB |

Derived examples use exactly 25.4 mm per inch, steady speed, one direction, no leader and a hypothetical 1.5 inch path. A cassette at low speed and a studio reel at high speed have very different actual dimensions. The [424 MkIII manual](https://cf.tascam.com/wp-content/uploads/downloads/products/old/318/porta_424mkiii_manual.pdf#page=39) illustrates the two cassette speeds. The [SM911 data sheet](https://audiomarketing.net/RECTHEMASTERS/fiche_sm911_rtm_2022.pdf#page=3) covers the three faster test speeds.

**Three scales on this project.** The Tape insert changes the nominal common record/reproduce speed. The pitch should remain centered. A varispeed reader plays an existing pattern at a different speed. The pitch ratio is `v_play / v_record`. SCRUBZ addresses a time buffer. At 1× sensitivity, a full rim gesture requests six seconds in Reel or 1.8 seconds in Vinyl. A six-second rotation is 10 RPM. It is a user-interface scale. A real reel at that RPM could describe many IPS values depending on pack radius.

## From motor torque to the read head

1. **Transport.** A conventional capstan establishes linear speed with a pinch roller. Guide geometry, wrap and reel torque establish contact and tension. A servo transport can work differently. Contrast [a conventional path](https://www.soundonsound.com/techniques/analogue-tape-machines) with the [Ampex ATR-100 manual](https://ampex.sufficiently.com/files/Ampex_ATR-100/ATR-100-1-MASTER.pdf#page=19).
2. **Reels.** With radius `R` in metres, `ω = v/R` and tangential force from torque is `τ/R`. At 15 IPS a 50 mm radius turns at about 72.8 RPM. A 100 mm radius turns at 36.4. A defect once per revolution follows that changing rate. A fixed-diameter capstan has a different signature.
3. **Dynamics.** Integrate tape length from signed velocity. Compute both radii by [pack area](TAPE-MEDIA.md#a-controlled-comparison-of-two-stock-sheets) with opposite signs on wound length. For a slowly changing annular pack, a useful local inertia estimate is `J = J_hub + m(R² + r²)/2`. A constant-inertia turn model uses `J dω/dt = τ_motor − τ_load − τ_drag`. On a changing pack this is an approximation. For detailed winding use an angular-momentum balance including the mass crossing the boundary.
4. **Brake and tension.** Give the two reels opposing take-up duties. Limit motor torque and the tension correction. Stop and reverse through zero. Keep slack and guide contact separate from commanded speed. A supply reel must not instantly adopt take-up RPM merely because the user reversed direction.
5. **Read position.** At each sample advance one common material coordinate. Heads at fixed distances evaluate the spatial pattern at offsets from that coordinate. For fixed velocity, delay is distance over speed. For a moving echo head solve `x(t) − x(t − D) = distance`. At rest this has no new crossing. Dividing distance by a near-zero speed creates an artificial jump.
6. **Animation.** Integrate each reel's own angular speed. Keep the capstan and reel angles independent. Derive visuals from time-stamped transport state. Decimating a visual meter or hiding its app should have zero effect on playback.

A speed perturbation of ±0.1% implies about ±1.73 cents at playback and a ±3.15 Hz shift on a 3,150 Hz pilot. For a sinusoidal fractional speed error of amplitude `a` at rate `m` Hz, displacement on a time axis has amplitude `a/(2πm)` seconds. Keeping the delay depth constant while doubling the modulation frequency doubles the speed error. This is why a single undifferentiated wobble knob can get shrill.

## Which part is wobbling?

| Suspect | Observable signature | Controlled experiment |
| --- | --- | --- |
| Slow speed error, eccentric reel or wow | Both channels move in pitch together. A reel-related rate tracks the growing pack. | Record or replay a pilot. Compare the start and end of the pack. Log motor and reel angles against estimated pitch. |
| Flutter, motor ripple or eccentric roller | Faster common time error. A repeatable component produces a family of sidebands. | Change IPS while holding geometry fixed. A roller order scales with speed. Repeat using an independent reference tape. |
| Scrape flutter | A tensioned tape span vibrates under friction at guides and heads. A metallic skirt can follow the program. | Compare a high pilot, a low pilot and quiet tape. Change the modeled free span or tension. See [MRL's scrape flutter notes](https://www.interstage.dk/_arkiv/Sider/Produkter/Brochure_manual/MRL/MRL_NotesOnScrapeFlutter_notes.pdf#page=1). |
| Head azimuth or dynamic tape skew | Opposite signs of the angle reverse channel lead. Each lane loses treble internally, with additional cancellation in mono. | Measure phase versus frequency on two coherent tracks. Inspect the unwrapped slope and the mono sum. See [MRL on azimuth](https://www.interstage.dk/_arkiv/Sider/Produkter/Brochure_manual/MRL/MRL_NotesOnAzimuth_notes.pdf#page=3). |
| Zenith, wrap, head penetration or contact | Top and bottom lanes can lose unequal treble. A small increase in lift is strongest at short wavelengths. | Compare edge and center tracks, sweep lift with alignment fixed and inspect the wear pattern. See [Otari head geometry](https://otarimx5050.com/library/manuals/bii-mkiii-2-alignment/head-alignment/) and [IASA](https://www.iasa-web.org/tc05/22114-deterioration-replay). |
| Lateral weave or height error | Lane overlap varies. A quiet adjacent lane may pick up a time-varying copy. | Send a different tone to each neighbor. Check which tone leaks as the tape moves sideways. |
| Damaged surface or weak binder | Brief loss of contact, debris, sticking or mechanical squeal. A physical defect recurs at the same material coordinate. | On the simulation, rewind and find the same spot. For originals, follow [archive condition assessment](https://www.archives.gov/files/preservation/formats/pdf/audio-magnetic-media-condition-assessment-table.pdf#page=1). Never use a valuable recording as a wear test. |
| Clock or interpolation fault | A spurious tone reverses its slope at a digital band edge, or a click appears at a block boundary. | Repeat at a different sample rate and block size with motion noise disabled. Compare [the monitor bench](TAPE-TRANSPORT.md). |

A wobbling head mount, a wandering tape and an out-of-round wheel can sound similar. Give them independent physical variables. A rigid head tilting relative to the tape changes interchannel timing and the effective aperture. A common capstan fault changes time on all lanes together. Independent random vibrato per channel destroys this diagnostic distinction.

### A defensible measurement

Use a calibrated [3,150 Hz speed tape](https://mrltapes.com/products/flutter-and-speed-test-tape) or a clearly labeled synthetic pilot. Band-limit around the carrier, unwrap phase, fit and remove mean frequency, then differentiate the residual phase. Divide the frequency residual by the nominal pilot frequency. Report mean speed, broadband unweighted deviation and a spectrum of the time error separately. Flag dropouts before unwrapping across them. A weak signal can create spurious phase jumps.

For comparative wow and flutter values specify the pilot, analysis band, weighting, detector and observation interval. [AES6](https://aes.org/publications/standards-store/?id=15) and [MRL's measurement discussion](https://www.canford.co.uk/ProductResources/resources/M/MRL/02-209%20MRL%20Choosing%20and%20using%20tapes.pdf#page=4) give the context. A peak percentage, a weighted peak and an unweighted RMS number are different quantities. The example above is arithmetic, not a standards-compliant instrument. A record/replay loop measures contributions from both passes. A reference replay tape helps isolate the reproducer.

## Head response in spatial units

The following is the idealized rectangular-aperture approximation in the [interactive bench](../reviews/scrubz/tape-bench.html). Compare [SBE on magnetic recording](https://sbe.org/handbook/fundamentals/Audio/Audio-Magnetic_Recording.pdf#page=14), [Chowdhury's replay model](https://www.dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf#page=5) and [the project's implementation](../../packages/waterfall-core/src/audio/tape-head.ts). Use one length unit throughout. Set `k = 2π/λ` and `sinc(u) = sin(u)/u`, with limit 1 at the origin.

| Factor | Approximation | Implication |
| --- | --- | --- |
| Gap `g` | `sinc(kg/2)` | First ideal null at `f = v/g`. Physical effective gap may differ from the drawing. |
| Lift `s` | `exp(−ks)` | Amplitude loss in dB is approximately `54.58 s/λ`. Double speed to halve this loss at a fixed frequency. |
| Active depth `d` | `(1 − exp(−kd))/(kd)` | A normalized integral over equal contributions from depth with exponentially decaying coupling. Use `expm1` near zero. |
| Lane width `w` at angular mismatch `θ` | `sinc(k w tan θ / 2)` | Cancellation within a single lane. Narrower lanes alter angular sensitivity, hiss and leakage in different ways. |
| Lane-center spacing `p` | `Δt = p tan θ / v` | For equal coherent channels, the mono amplitude relative to one lane is the absolute value of `cos(π f Δt)`. |

Multiply the first four factors for one ideal lane. Keep the signs for phase. In the bench, the centers are separated by one width plus a 0.5 mm illustrative guard, matching the code. At 3¾ IPS with 0.6 mm width and 12 arcminutes of tilt, the delay is about 40.3 µs. The first ideal mono zero is near 12.4 kHz. At half the speed the first zero moves to 6.2 kHz. At a fixed 10 kHz the mono loss can therefore **decrease** after slowing the tape further. Other losses continue to increase.

### Equalization and the recording electronics

Reproduce voltage depends on the rate of change of linked flux. A raw pickup therefore has a frequency dependence even before head losses. Keep reference flux versus frequency, head response, playback electronics and the complementary record curve distinct. Applying the same treble roll-off on both sides double-counts a loss. [MRL on recording EQ](https://mrltapes.com/pages/equalization-fundamentals.html) and [IASA's replay tables](https://www.iasa-web.org/book/export/html/3388) document the conventions.

| Example convention | Long and short time constants | Approximate short turnover |
| --- | --- | ---: |
| Type I compact cassette | 3180 and 120 µs | 1,326 Hz |
| Type II or IV compact cassette | 3180 and 70 µs | 2,274 Hz |
| NAB at 7½ or 15 IPS | 3180 and 50 µs | 3,183 Hz |
| IEC 1 at 7½ IPS | ∞ and 70 µs | 2,274 Hz |
| IEC 1 at 15 IPS | ∞ and 35 µs | 4,547 Hz |
| AES at 30 IPS | ∞ and 17.5 µs | 9,095 Hz |

`f = 1/(2πτ)` gives each finite turnover. Match a specific recorded convention. Speed alone does not identify it. The [existing selector](../../packages/waterfall-core/src/sim/tape-service-design.ts) offers a subset of these curves. Matching at small signal can still produce different attacks once record-side pre-emphasis drives the medium into saturation.

## A five-speed experiment in Waterfall

Run the same sine through [the minified production deck](../../tests/tape-bench.mjs). Change speed, then only head lift, then only angle. Drive both channels with one identical signal. Use the physical head profile with 4× processing, 3 µm write gap, 1.5 µm replay gap, 4 µm active depth, 0.2 µm lift and 0.6 mm track width. This is a deliberately fixed small geometry across five speeds. It isolates a mechanism rather than matching five manufactured decks.

Input is −38 dBFS RMS at 48 kHz. Each run starts fresh, processes 200 ms in blocks of up to 128 samples and measures the fundamental over the last 50 ms. The first two columns after IPS are gains relative to input. The next two are **changes** at 10 kHz relative to the unmodified left channel. The last is the extra change from averaging the two tilted channels, relative to the tilted left channel.

| IPS | 1 kHz | 10 kHz | +1 µm lift | +12′ angle | Tilted stereo to mono |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1.875 | −2.59 | −32.20 | −11.16 | −2.88 | −1.67 |
| 3.75 | −1.38 | −17.22 | −5.65 | −0.69 | −10.75 |
| 7.5 | −0.71 | −8.16 | −2.84 | −0.17 | −1.91 |
| 15 | −0.37 | −3.89 | −1.43 | −0.04 | −0.70 |
| 30 | −0.19 | −1.92 | −0.71 | −0.01 | −0.22 |

All entries after IPS are dB. At 3¾ IPS a 12′ alignment error costs less than one dB on the first lane, and an additional 10.75 dB in mono. For that additional loss the bench predicts 10.47 dB. The 0.28 dB difference is between the ideal geometry and the measured digital path. At 15 IPS the lift prediction and the measured change agree to two decimals. At 1⅞ the discrepancy is about 0.30 dB. The ideal equations omit the finite 33-tap implementation, fractional-delay interpolation, writing and electronic stages. The numbers are software measurements. They do not validate a physical deck or guarantee subjective quality.

From the repository root with dependencies installed and Node 24, run

```sh
node --input-type=module <<'JS'
import { m, flat, run, db, amplitude } from './tests/tape-bench.mjs'
const rate = 48000
for (const Speed of m.tapeSpeeds) {
  const settings = { ...flat, Speed, Profile: 1, Width: 0.6, Spacing: 0.2,
    ReadGap: 1.5, WriteGap: 3, Thickness: 4, Azimuth: 0, Hiss: 0,
    Quality: 1, Wow: 0, Flutter: 0, Warble: 0, Saturation: 0, Bump: 0 }
  const gain = (hz, change = {}) => run({ ...settings, ...change }, hz, -38, rate).gain
  const ten = gain(10000)
  const tilted = run({ ...settings, Azimuth: 12 }, 10000, -38, rate)
  const tail = tilted.l.subarray(-rate / 20)
  const mid = tail.map((x,i) => (x + tilted.r[tilted.r.length - tail.length + i]) / 2)
  const fold = db(amplitude(mid, 10000, rate) / amplitude(tail, 10000, rate))
  console.log(Speed, [gain(1000), ten, gain(10000, { Spacing: 1.2 }) - ten,
    tilted.gain - ten, fold].map(n => n.toFixed(2)).join(' '))
}
JS
```

## An engineering plan for convincing motion

### Give each process the memory it actually needs

| Process | Where the state lives | Test that exposes a shortcut |
| --- | --- | --- |
| Hysteresis, compression and headroom | Field and magnetization history per lane, plus the record amplifier's own state | Return to the same input from higher and lower fields. Compare minor loops, third harmonic, two-tone intermodulation and overload recovery. |
| Tape motion | One material coordinate and velocity history for the transport | Two identical tracks remain identical with only common wow enabled. Record a pilot and compare pitch after equal and unequal speed changes. |
| Dropout, splice, crinkle or scrape damage | Sparse intervals in material coordinates, with lane extent and one stable seed | Return to the defect from both directions. Move the speed control. The defect stays in the same place and occupies a different duration. |
| Head skew and failed contact | Geometry at the instant of replay, plus any material-bound damage | Reproduce the same interval with a corrected angle. Lane timing recovers. A crease on the tape remains. |
| Hum, hiss and chassis | Split recorded noise, powered electronics and physical mechanism | Stop the tape, mute the monitor, move the transport, export a print and compare. Only intended paths can enter the exported signal. |
| Print-through | Coupling between adjacent turns in a wound pack | Compare a pulse near the hub and at the rim. Its faint neighbor should move with circumference. A fixed digital echo will fail. |
| Echo regeneration | Replay gap, feedback filter, level and write history | Speed up mid-repeat. Check interval and pitch against the integrated path, then stop with feedback present and check bounded output. |

For print-through, one turn near radius `R` has length about `2πR`. Around a 50 mm pack at 15 IPS the interval is about 0.825 s. Double the radius and the interval doubles. Which side of the loud event gets the more audible ghost depends on winding and storage. [3M's print-through bulletin](https://www.aes.org/aeshc/docs/3mtape/printthrough.pdf) describes the phenomenon. Do not confuse it with tape echo or neighboring-track leakage.

### Choose the model with a falsifiable target

**Physical.** [Chowdhury, DAFx 2019](https://www.dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf#page=3) models magnetization, bias, replay response and other components. A stateful magnetic model can reproduce path dependence that one static transfer curve cannot. Bias oscillation and saturating stages create components far above the audible band. Resolve any explicit carrier and its sidebands at a suitable internal rate and low-pass before decimation. Validate stability at reversals and high drive. A nominal oversampling factor alone proves little.

**Fitted.** Measure level versus input, harmonic ratios, frequency response, bias sensitivity and noise on one documented stock and alignment. Fit one simplified transfer at a specified reference. Hold out other frequencies, levels and operating points. Waterfall's [911 reference](TAPE-SERVICE.md#measurement-basis) is a useful example. Matching its own fitted points is a regression check. Validation requires new material.

**Learned.** The [DAFx 2023 tape study](https://dafx.de/paper-archive/details/Wr-4rh7sj7ksIHvBvB6h4g) divides the problem into a recurrent nonlinear block, time-varying delay trajectories and a separate noise process. This separation also benefits a hand-designed model. For a future study, align the take and estimate time errors *before* training a distortion block. Hold out machines and sessions. Measure whether the learned system reproduces departures from alignment as well as nominal operation. No model was trained for this study.

**Current implementation.** [Oxide](../../packages/waterfall-core/src/audio/oxide.ts) implements reduced magnetic memory in normalized units. [Electronics](../../packages/waterfall-core/src/audio/tape-electronics.ts) owns the curves and the calibrated knee. [Tape head](../../packages/waterfall-core/src/audio/tape-head.ts) builds a symmetric kernel from geometric losses. [Deck](../../packages/waterfall-core/src/audio/tape-deck.ts) shares motor motion, separates channel histories, and supports 2×, 4× and 8× processing. [Jog kernel](../../packages/waterfall-core/src/sim/jog-kernel.ts) reads recent stereo PCM at a moving position. Its task is intelligible cueing. It should never apply an extra tape print just because the player switched to Reel.

### What should happen when someone touches the wheel?

- **Step.** An arrow seeks by a known duration. Read two normal-speed heads and fade for 12 ms. Do not sweep through the gap.
- **Drag.** Accumulate signed displacement. Slew the velocity and reduce source bandwidth as the speed magnitude rises. At 8× with 48 kHz output, the input Nyquist limit is 3 kHz. At 48× even clean 200 Hz material becomes 9.6 kHz. The latter survives an ideal anti-alias filter, which explains the separate fast-wind level trim.
- **Hold.** Brake the transport and let the signal approach silence at zero speed. Repeating one frozen sample creates DC. A tiny continuously advancing loop creates a whistle.
- **Release.** Carry the velocity appropriate to the inertia setting. Avoid an impulse on reversal, a stale backward velocity upon reaching Live or a wrap into unwritten memory.
- **Select a scene.** On every scene change, including a tour cue, take the speakers live and discard the old tape and Back position. Reject stale reports and cancel pending seeks. Wait until the incoming deck is the sole source before recording its new history. Inside one scene, Live retains a point for Back while it remains in the buffer. Ordinary edits leave the position alone.
- **Change the face.** Reel and Vinyl select calibration and appearance. Sensitivity changes requested travel. Motor settings change the response. An exact keyboard second stays a second.

### Qualify a new model

1. Capture a dry signal cleared for this use and the actual return in sync. Log machine, heads, track layout, stock, speed, flux, EQ, bias, calibration date, converters, sample rate, buffer and temperature if available. Save untreated observations.
2. Measure silence, an impulse, low-level sweeps, stepped 1 kHz drive, a high-frequency overload test, a two-tone pair, a pilot and a sustained decay. Use a separate azimuth reference. Track stereo phase and mono cancellation. Measure boot, mute, stop and a second pass through silence.
3. Reproduce at 44.1, 48, 88.2, 96 and 192 kHz where supported. Include 8 kHz as an adverse-rate monitor check, with test tones safely inside its own Nyquist band. Split blocks at awkward boundaries. Track maximum discontinuity, spectral foldback, latency, allocations and missed deadlines. Keep work bounded on the audio thread.
4. Exercise fast wind, slow reverse, a stop through zero, a 125-second wrap, delay recall, suspend/resume and immediate scene navigation. Repeat with Volume open, SCRUBZ open, both hidden and a stream on a separate output. Compare the independent print with a control pass.
5. Level-match for timbre and randomize letters. Repeat at actual monitor gains for comfort. Ask listeners to find a known moment, identify the transient and report fatigue after repeated quick searches. A musician, an audio engineer and a new user may catch different defects. Archive failures as well as preferences.
6. Run [the existing service checks](TAPE-SERVICE.md#speed-and-foldback) and [the jog regression](TAPE-TRANSPORT.md#reproduce-the-speaker-tests). Report measured hardware separately from software-only tests. A fixed gain change can improve a metric without improving the sound.

The next experiment worth doing is to measure a genuine mechanical wobble with a coherent stereo pilot. Separate common pitch, differential delay and level variation. Drive each part of the model from only one of the three measured traces and ask which one reproduces the fault. Then test the combination.
