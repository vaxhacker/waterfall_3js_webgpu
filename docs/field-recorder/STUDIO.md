# Studio microphones in 1.31

**Start with one stand.** In Field Recorder, open **Microphones**, choose **Mics** and turn on **Studio response**. Set **Room** to 0% and **Blend** to 100%. Keep the source and listening level fixed. Turn a **Studio condenser** away from the source and listen for the consonants to soften. Switch to **Quiet omni** at the same position for a control.

In WaterfallMusic, select **Field Recorder** in the Cabinet mic setup. Cabinet has its own Studio switch. Its speaker and reflections can change what you hear. Both switches default to off in older scenes and songs.

[Blind listening sheet](LISTENING.md) · [Compare with a physical mic](CALIBRATION.md) · [All 949 readings](studio-polar.csv)

## Three things to try

| Question | Setup | Listen for |
|---|---|---|
| How much of a turn is tone? | Feed the front-left input alone. Use Pool, Across 50%, Reach −36%, Height 185 cm and Tilt 0°. Turn Aim from −45° to +45°. | The condenser loses more treble than bass. Match playback levels after recording if you want to judge tone alone. |
| Where is the quietest angle? | Use **Broad ribbon**. Keep the front-left input, Across 50% and Tilt 0°. Change Height to 125 cm and Reach to 0%. | Try Aim +53° at Bank, +43° at Pool and +32° at Crest. The direction of the source changes as the stand moves. |
| Can a loud stereo signal vanish in mono? | Put the same signal on both inputs. Keep the centered ribbon at Crest with Width 100%. Turn from 0° to 90°. | Fold the stereo output to mono. At 90° the two faces can cancel. Neither a peak meter nor a pickup magnitude bar shows the sign of the signal. |

At the last setting the test impulse produced **4.62 dB more stereo power** than at 0°, with ear correlation −1. Check mono before adding Room. Reflections, a dry blend or unequal inputs can fill the null.

## How much gets through from the side?

Each entry is the change in dB from the same model facing the same source. More negative values mean less pickup. A value of 0 means the combined ear energy stayed constant. The image can still move between ears.

| Studio model at 90° | 375 Hz | 3 kHz | 12 kHz |
|---|---:|---:|---:|
| Broad ribbon | Null | Null | Null |
| Studio valve | −3.66 | −5.43 | −8.27 |
| Radio desk | −5.63 | −7.71 | −11.54 |
| Silver pencil | −4.58 | −5.95 | −7.84 |
| Studio condenser | −3.99 | −5.87 | −9.04 |
| Long shotgun | −23.82 | −26.36 | −32.48 |
| Quiet omni | 0 | 0 | 0 |
| Wide pair | −2.59 | −3.74 | −5.21 |
| 360° array | 0 | 0 | 0 |
| Hydrophone | 0 | 0 | 0 |
| Rock contact | 0 | 0 | 0 |
| Headphone pair | −2.31 | −2.33 | −3.43 |
| Parabolic dish | −36.40 | −39.08 | −46.39 |

### Reading the data

The [CSV](studio-polar.csv) contains 73 angles for each of 13 models, including the repeated −180° and +180° seam. The stand was at the exact horizontal midpoint, 1.85 m high, level, centered in the mix and at 0 dB trim with Width 100%. The exact midpoint requires a fractional Reach setting. The nearest whole step on Pool is −36%.

The measurement used one 0.02 impulse on the left input, silence on the right, Room off, 48 kHz and 1,024 samples per ear. At this position the left input is at −45°. The column `relative_degrees` measures the turn from that source. The column `aim` gives the actual stand angle. At 90° relative, Aim reads +45°.

- `broadband_db` compares total energy in both ears with the on-axis take. The three `level_db` columns make the same comparison at individual frequencies.
- Each `phase_shift_degrees` column gives the phase change of the ear sum relative to the on-axis sum. The result wraps at 180°. Ignore phase at a null. The −320 dB floor represents numerical silence. Treat the balance and correlation of silent channels as undefined.
- `balance_right` is right power minus left power divided by total power. `correlation` is the normalized dot product of the ears. Roundoff can place the raw value just outside ±1.
- `mid_fraction_db` measures the energy of (L + R) / √2 relative to total ear energy. Equal in-phase ears give 0 dB. Opposite ears cancel.

These are software measurements at revision 4e1188388. The live edit change in 5c93b19a4 preserved all 22,518,000 stationary stereo frames in a separate comparison of 28 renders. No physical capsule or human preference score was used to generate this table.

## Why moving the stand sounds smoother

The old mixer held each intermediate gain for 16 samples. At 48 kHz that introduced extra tones around 3 kHz during fast changes. Studio now updates only the coefficients in motion on every sample. The JavaScript and WebAssembly paths share the current values, targets and filter history. Both use a 12 ms time constant.

In the [pan regression](../../tests/field-studio.test.mjs), a 250 Hz tone changes ears every 64 ms. The largest of the four measured images at 3,000 ± 250 ± 7.8125 Hz fell from −57.4 to −110.1 dBc relative to the carrier. This measures a specific switching artifact. It does not predict listener preference.

### Cost of eight stands

Median render-thread CPU time in microseconds per 128 frames, before and after the live edit change.

| Workload | 48 kHz stereo before | After | 96 kHz quad before | After |
|---|---:|---:|---:|---:|
| Stands still | 50.62 | 52.84 | 51.35 | 50.28 |
| Turn one stand | 121.03 | 59.33 | 104.90 | 54.82 |
| Change Room mix | 174.00 | 89.46 | 157.62 | 87.97 |
| Turn, pan and trim all eight | 174.40 | 109.34 | 164.85 | 101.83 |

The Node 24 comparison used 33 paired batches per row and layout, each with 240 callbacks. Edits arrived 25 times per second. The worklet included input copies, message handling, meters, room processing and limiting. It used less CPU in all 198 moving pairs. Stationary stereo took 2.22 µs more at the median. This test on one shared workstation excludes browser scheduling and hardware latency.

Field Recorder uses JavaScript for headphone shadow, stand removal fades, other block sizes and hosts without a usable module. The standalone Cabinet processes one sample at a time.

[Field Recorder](README.md) · [Signal path](../../packages/waterfall-core/src/audio/field/README.md) · [WebAssembly kernel](../../tools/mic-wasm/kernel.wat)
