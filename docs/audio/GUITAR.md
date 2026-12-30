# Guitar rig for WaterfallMusic

Pedal, Amp and Cabinet are three stereo audio effects. Start with a source that has sound. Pedal selects which frequencies break up, Amp drives the preamp and output tubes, and Cabinet puts that output through a loudspeaker and microphone response. Every stage has its own bypass, Mix and Trim. You can also use Cabinet on its own.

## Audition the draft

Run `node tests/guitar-preview.mjs` from the repository root. Open the printed local HTML file. This builds a self-contained Music component preview. It plays only when you press Dry or Play rack. No external audio, MIDI, microphone or downloads are required.

1. Start on **A** with Narrow panel and Green pair. Play the test note, then choose **B** to hear Brass edge and the synthetic Studio twelve. Both use the same input. Match level uses energy over the test and caps the peak, so a very sharp transient can make one pass quieter.
2. For a closer comparison, **Copy → B** from A. Switch to B and change just Power tubes or Iron. Play again. A and B retain their settings until you reload. Edits apply on the next playback. Each render starts with cold coils, idle tubes and fresh magnetic state.
3. To hear the preamp, raise Gain and Cascade while keeping Master low. To hear the power pair, bring Gain down and Master up. Use Trim to reduce the final level without changing the drive. Try 55 Hz for transformer saturation and 440 Hz for changes in attack.
4. On Cabinet, compare Greenback · SM57 with Greenback · e606 at zero Room, Motion and Second mic. Try 50% Second mic and move Offset a fraction of a millisecond. These are two real captures of the same driver. The microphones may also differ in placement.

The preview uses the SDK effects below. The shared 1.28 Music rack has its own release integration. This branch leaves the simulator device list, settings and saves intact.

## Signal paths

### Pedal

Focus and Width select the input band. Dynamics controls level-dependent compression. Overdrive retains a direct path around a feedback diode pair. Distortion clips the entire amplified signal through a shunt pair. The diode model solves an implicit resistor, capacitor and diode circuit with a shared lookup table and separate capacitor history for each channel. Fuzz uses a varying bias and a level-dependent gate. The three-band EQ and Sub shelf follow clipping.

### Amp

Original retains the single common-cathode [valve circuit](VALVES.md), passive ladder, simplified balanced output stage and Clean, Edge and Bass voices. The other settings use two coupled triodes, four different passive tone circuits, push-pull power tubes, a transformer with magnetic memory and the reactive speaker load.

| Circuit | Stock pair | Design reference | What changes |
| --- | --- | --- | --- |
| US narrow | 6V6 | [5E3 bright channel](https://robrobinette.com/How_The_5E3_Deluxe_Works.htm) | Treble sweeps the tone control. Bass varies coupling and Middle varies the load from the unused channel. |
| US black | 6L6 | [AB763 family](https://robrobinette.com/How_The_AB763_Deluxe_Reverb_Works.htm) | A 100 kΩ slope resistor feeds the bass and mid branches. The three paths interact. |
| Top boost | EL84 | [AC30 top boost](https://www.voxac30.org.uk/vox_ac30_top_boost_circuit.html) | A small treble capacitor and grounded bass control change the mid scoop. Middle varies a normally fixed resistor. |
| British lead | EL34 | [Late 1960s lead circuit](https://bench.swellamps.com/preamp-2ch-1968/) | A lower slope resistance and a different midrange connection retain more upper midrange. |

**Preamp.** Both stages use the selected 12AX7 or 12AU7 plate law. Gain sets input voltage. Cascade changes the tap between stages. The second grid can conduct and load the first plate through a coupling capacitor and the divider. A common reservoir supplies both stages. Follow changes grid drive with the envelope. Sag and Cathode change supply resistance and cathode bias. The new solver estimates Miller capacitance from idle gain and advances the slow supply and cathode states one oversampled step behind the plates. The earlier SPICE comparison applies only to the original single stage.

**Tone and output.** Each passive network is solved once per patch into a state matrix. These circuits use representative source and load resistances. Master changes the phase-opposed drive to the power valves. Selecting a different pair changes its bias, supply and primary load as well as its current curve. The starting points use published [6V6](https://www.r-type.org/pdfs/6v6g.pdf#page=2), [6L6](https://tube-data.com/sheets/049/6/6L6GC.pdf), [EL84](https://www.drtube.com/datasheets/el84-philips1969.pdf#page=4) and [EL34](https://www.drtube.com/datasheets/el34-philips1969.pdf#page=3) operating data. The current law, screen current and power supply recovery are reduced models. Speaker current from the preceding sample adjusts reservoir demand.

**Iron and load.** The transformer integrates flux with a history-dependent magnetizing current. Saturation, winding resistance and leakage affect the result. At zero Iron the signal skips that model. Source Ω drives a voice coil coupled to a mass, spring and damping resistance. The output stage, transformer and speaker exchange signals in sequence. A single simultaneous solve of the full circuit, actual transformer measurements and measured tube mismatch remain outside this model.

### Cabinet

Synthetic offers five shaped speaker responses, dynamic and condenser filters, and on-axis, off-axis and far placement. Far includes reflections at zero Room. Capture replaces those speaker and mic filters with a measured impulse response. See the [recording chains, CC0 notices and exact conversion](../../examples/mixer/waterfallmusic/guitar/CAPTURES.md). The convolver handles the first 128 samples directly and the remainder in FFT partitions. It resamples the impulse at other rates.

Second mic blends the companion capture shown on the panel. The two Greenback recordings pair with one another. V30 and DV-77 pair with G12F-60, and G12F-60 pairs with V30 from the same mixed-speaker cabinet. Offset delays only the second signal by 0–5 ms. The principal peaks have been aligned. Timing between the original microphone positions cannot be recovered. Room adds short reflections after the blend.

Motion adds a level-dependent correction before either response. The motor loses strength and the suspension stiffens as cone travel increases. A bending resonance changes with drive. A separate linear reference removes its quiet response so the filter or recorded impulse supplies the baseline only once. Current heats the voice coil, increasing its resistance. Speaker selects representative driver parameters even with a measured response. The driver, thermal and magnetic coefficients are estimates. The measured cabinet data describes only the linear response at the recorded positions.

## Music SDK and checks

Import `guitarDevices` and `addGuitarRig` from `@waterfallmusic/sdk/guitar`. Append the three device records to the Music effect bank. Load `@waterfallmusic/sdk/guitar/face` once in the UI. The bank and audio path work without a DOM. Use the host's normal order, channel patch, bypass and save mechanisms.

```ts
const next = addGuitarRig(sequence.chain(channel), editMidiChain)
if (next) sequence.setChain(channel, next)
```

The shortcut returns one edit when the channel contains none of the three IDs. The host retains only `pedal`, `amp` and `cabinet`. Each render writes back to the stereo buffers and starts a fresh pass. Streaming callers can retain `createProcessor(effect, patch, rate)` and call `process(left, right)` across blocks. The patch is fixed for that processor. Pedal and Amp run at 4× below 80 kHz and 2× above that threshold. The two paths share the oversampling filters. Mono averages only the wet inputs. Bypass or zero Mix returns the original samples exactly.

- `node --test tests/guitar.test.mjs` checks all 45 controls, component physics, filtering, stereo, bypass, presets, block boundaries and recovery.
- `node tests/guitar-preview.mjs --check --pictures` runs muted Chrome and writes desktop and phone captures to `.cache/guitar-photos`.
- `node tests/guitar-bench.mjs --sweep --json` reports harmonic levels, recovery, cabinet response and thermal behavior, then exercises all 320 preset combinations at each of 44.1, 48 and 96 kHz.

The sweep uses a 0.25 peak test signal. This gives a reproducible headroom check for the factory settings. Other sources or edits can exceed full scale. The models aim for the behavior of four circuit families. Hardware matching, listening preferences and real-time performance require separate measurements.
