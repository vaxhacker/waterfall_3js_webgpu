# Guitar rig for WaterfallMusic

Pedal, Amp and Cabinet are three stereo audio effects. Start with a source that has sound. Pedal selects which frequencies break up, Amp drives the preamp and output tubes, and Cabinet puts that output through a loudspeaker and microphone response. Every stage has its own bypass, Mix and Trim. You can also use Cabinet on its own.

## Audition the draft

Run `node tests/guitar-preview.mjs` from the repository root. Open the printed local HTML file. This builds a self-contained Music component preview. It plays only when you press Dry or Play rack. No external audio, MIDI, microphone or downloads are required.

The menus use WaterfallSim’s illustrated pickers. Click a picture or its name, then browse with the arrow keys or type a name. Enter applies a choice. Escape keeps the previous setting. The drawings stay on the controls when you close the menu. Cabinet shows the measured impulse responses beside their names. The capsule menu shows the pickup pattern beside each mic. These plots show relative sensitivity, so both lobes on a ribbon are positive in the drawing even though they have opposite polarity in the audio.

1. Start on **A** with Narrow panel and Field session. Play the test note, then choose **B** to hear Brass edge and the synthetic Studio twelve. Both use the same input. Match level uses energy over the test and caps the peak, so a very sharp transient can make one pass quieter.
2. For a closer comparison, **Copy → B** from A. Switch to B and change just Power tubes or Iron. Play again. A and B retain their settings until you reload. Edits apply on the next playback. Each render starts with cold coils, idle tubes and fresh magnetic state.
3. To hear the preamp, raise Gain and Cascade while keeping Master low. To hear the power pair, bring Gain down and Master up. Use Trim to reduce the final level without changing the drive. Try 55 Hz for transformer saturation and 440 Hz for changes in attack.
4. On Cabinet, open **Mic setup** and compare Greenback · SM57 with Greenback · e606 at zero Room, Motion and Second mic. Try 50% Second mic and move Offset a fraction of a millisecond. These are two real captures of the same driver. The microphones may also differ in placement.
5. For movable mics, choose **Cabinet → Field session**, or switch **Mic setup** to **Field Recorder**. Open **Layout** and choose **Eight stands**. Select a numbered stand and open the menu beside **Mic 1** (or the selected number) to pick its capsule. Drag the mic on the stage, click a spot or use the arrow keys. Try the Close ribbon layout and turn Aim while replaying the same signal. Select **Listen** to solo an installed mic. Return to **All stands** to hear the mix.
6. To try the shared tube solver, choose **Amp → Preamp → Studio pair**. Change V2 from Match V1 to 12AU7. On Pedal, try **Input tube** before raising the drive.

The preview uses the SDK effects below. The shared 1.28 Music rack has its own release integration. This branch leaves the simulator device list, settings and saves intact.

## Reuse the controls

Import `illustratedChoice` and `illustratedMenu` from `@waterfallmusic/sdk/illustrated` in a Lit face. Each option takes a stable ID, name, illustration and sample. It can also supply a group and a compact thumbnail. Pass the options and current value to the menu on each render. The callback receives the selected ID as a string only on commit. Keep the option list stable when only the current value changes. Studio’s `face-picker` handles keyboard navigation, the popover, positioning and focus. Bundle Studio styles as in `tests/guitar-preview.mjs`. Audio-only consumers can import `@waterfallmusic/sdk/guitar` without loading Lit or the menu artwork.

## Signal paths

### Pedal

Input tube optionally runs the shared Studio 12AX7 or 12AU7 circuit before the pedal at 12 dB grid drive with stock bias and 60% sag. Off preserves the original path. Focus and Width select the input band. Dynamics controls level-dependent compression. Overdrive retains a direct path around a feedback diode pair. Distortion clips the entire amplified signal through a shunt pair. The diode model solves an implicit resistor, capacitor and diode circuit with a shared lookup table and separate capacitor history for each channel. Fuzz uses a varying bias and a level-dependent gate. The three-band EQ and Sub shelf follow clipping.

### Amp

Original retains the single common-cathode [valve circuit](VALVES.md), passive ladder, simplified balanced output stage and Clean, Edge and Bass voices. The other settings use two coupled triodes, four different passive tone circuits, push-pull power tubes, a transformer with magnetic memory and the reactive speaker load.

| Circuit | Stock pair | Design reference | What changes |
| --- | --- | --- | --- |
| US narrow | 6V6 | [5E3 bright channel](https://robrobinette.com/How_The_5E3_Deluxe_Works.htm) | Treble sweeps the tone control. Bass varies coupling and Middle varies the load from the unused channel. |
| US black | 6L6 | [AB763 family](https://robrobinette.com/How_The_AB763_Deluxe_Reverb_Works.htm) | A 100 kΩ slope resistor feeds the bass and mid branches. The three paths interact. |
| Top boost | EL84 | [AC30 top boost](https://www.voxac30.org.uk/vox_ac30_top_boost_circuit.html) | A small treble capacitor and grounded bass control change the mid scoop. Middle varies a normally fixed resistor. |
| British lead | EL34 | [Late 1960s lead circuit](https://bench.swellamps.com/preamp-2ch-1968/) | A lower slope resistance and a different midrange connection retain more upper midrange. |

**Preamp menu.** On all four vintage circuits, Stock uses the two interacting stages described below. Studio single and Studio pair use the existing Studio [triode solver](../../src/audio/triode.ts) directly. Original starts with Studio single. The Studio pair has two independent sockets with their own supplies and fixed loads. V2 can follow V1 or select a different valve. Cascade sets the second socket's grid drive from 0 to 24 dB. The tone stack and power section still follow the selected amp circuit.

**Coupled preamp.** Both stages use the selected 12AX7 or 12AU7 plate law. Gain sets input voltage. Cascade changes the tap between stages. The second grid can conduct and load the first plate through a coupling capacitor and the divider. A common reservoir supplies both stages. Follow changes grid drive with the envelope. Sag and Cathode change supply resistance and cathode bias. The new solver estimates Miller capacitance from idle gain and advances the slow supply and cathode states one oversampled step behind the plates. The earlier SPICE comparison applies only to the original single stage.

**Tone and output.** Each passive network is solved once per patch into a state matrix. These circuits use representative source and load resistances. Master changes the phase-opposed drive to the power valves. Selecting a different pair changes its bias, supply and primary load as well as its current curve. The starting points use published [6V6](https://www.r-type.org/pdfs/6v6g.pdf#page=2), [6L6](https://tube-data.com/sheets/049/6/6L6GC.pdf), [EL84](https://www.drtube.com/datasheets/el84-philips1969.pdf#page=4) and [EL34](https://www.drtube.com/datasheets/el34-philips1969.pdf#page=3) operating data. The current law, screen current and power supply recovery are reduced models. Speaker current from the preceding sample adjusts reservoir demand.

**Iron and load.** The transformer integrates flux with a history-dependent magnetizing current. Saturation, winding resistance and leakage affect the result. At zero Iron the signal skips that model. Source Ω drives a voice coil coupled to a mass, spring and damping resistance. The output stage, transformer and speaker exchange signals in sequence. A single simultaneous solve of the full circuit, actual transformer measurements and measured tube mismatch remain outside this model.

### Cabinet

**Field Recorder.** This choice routes the two modeled speaker signals to the stereo input of an eight-stand mic desk. Use the Speaker dropdown for the enclosure. The placement screen uses the recorder’s [13 capsules, seven layouts, stand geometry and solo rules](../../src/sim/field-mic-design.ts), its [pickup matrix](../../src/audio/field/pickup.ts) and its [mic illustrations](../../src/ui/field-mic-drawings.ts). The three rails are labeled Room, Middle and Close for a cabinet. The diagram shows normalized position. It cannot infer a physical distance to the cone.

- Select 1–8 and choose **Capsule**. Off removes the mic. Swapping a fitted capsule keeps its position. Loading a layout replaces all eight stands and clears solo, leaving the speaker and Cabinet room settings alone.
- Use Rail, Across and Depth to position the stand. Height, Aim and Tilt change the pickup geometry. The L and R readings show sensitivity at nominal trim. The pickup pattern determines which directions matter. For instance, aiming an omni has no effect.
- Set Width, Pan and Level per mic. Send feeds Cabinet’s short wall reflections, scaled by Room. Mute silences a stand in the mix. Solo can audition a muted stand. Level at −60 dB silences the stand even in solo. Every stand, including its mute, is stored in this Cabinet patch. There is no dependency on a running Field Recorder, recording or live microphone.

The offline processor uses the shared pickup matrix and implements the recorder’s static tone and head-shadow filters. The test compares every capsule on each stand with the live worklet code at 48 kHz on a quiet stereo input with room disabled, before limiting. Cabinet uses its own reflections and output trim. It omits recorder scene reverb, real-time parameter smoothing, live meters and limiting.

**Studio pair.** Five shaped speaker responses are available with dynamic and condenser filters, and on-axis, off-axis and far placement. Far includes reflections at zero Room.

**Measured cabinets.** Selecting a named speaker and mic in Mic setup replaces those speaker and mic filters with a measured impulse response. See the [recording chains, CC0 notices and exact conversion](../../examples/mixer/waterfallmusic/guitar/CAPTURES.md). The convolver handles the first 128 samples directly and the remainder in FFT partitions. It resamples the impulse at other rates.

Second mic sets the balance with the recording chosen in Mic B. The default Companion selection pairs microphones from the same cabinet. The two Greenback recordings pair with one another. V30 and DV-77 pair with G12F-60, and G12F-60 pairs with V30 from the same mixed-speaker cabinet. Offset delays only the second signal by 0–5 ms. The principal peaks have been aligned. Timing between the original microphone positions cannot be recovered. Room adds short reflections after the blend.

Motion adds a level-dependent correction before either response. The motor loses strength and the suspension stiffens as cone travel increases. A bending resonance changes with drive. A separate linear reference removes its quiet response so the filter or recorded impulse supplies the baseline only once. Current heats the voice coil, increasing its resistance. Speaker selects representative driver parameters even with a measured response. The driver, thermal and magnetic coefficients are estimates. The measured cabinet data describes only the linear response at the recorded positions.

## Music SDK and checks

Import `guitarDevices` and `addGuitarRig` from `@waterfallmusic/sdk/guitar`. Append the three device records to the Music effect bank. Load `@waterfallmusic/sdk/guitar/face` once in the UI. The bank and audio path work without a DOM. Use the host's normal order, channel patch, bypass and save mechanisms.

```ts
const next = addGuitarRig(sequence.chain(channel), editMidiChain)
if (next) sequence.setChain(channel, next)
```

The shortcut returns one edit when the channel contains none of the three IDs. The host retains only `pedal`, `amp` and `cabinet`. Each render writes back to the stereo buffers and starts a fresh pass. Streaming callers can retain `createProcessor(effect, patch, rate)` and call `process(left, right)` across blocks. The patch is fixed for that processor. Pedal and Amp run at 4× below 80 kHz and 2× above that threshold. The two paths share the oversampling filters. Mono averages only the wet inputs. Bypass or zero Mix returns the original samples exactly.

- `node --test tests/guitar.test.mjs` checks all 146 controls, the 104 capsule and stand combinations, component physics, filtering, stereo, bypass, presets, block boundaries and recovery.
- `node tests/guitar-preview.mjs --check --pictures` runs muted Chrome and writes desktop and phone captures to `.cache/guitar-photos`.
- `node tests/guitar-bench.mjs --sweep --json` reports harmonic levels, recovery, cabinet response and thermal behavior, then exercises all 352 preset combinations at each of 44.1, 48 and 96 kHz.

The sweep uses a 0.25 peak test signal. This gives a reproducible headroom check for the factory settings. Other sources or edits can exceed full scale. The models aim for the behavior of four circuit families. Hardware matching, listening preferences and real-time performance require separate measurements.
