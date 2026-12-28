# WaterfallSim audio

**The band is a river. The drummer is a rock.**

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Play the studio](../../docs/audio/README.md) · [Find a bug by symptom](#find-the-right-test) · [Follow the signal](#trace-one-signal) · [Recordings and credits](../../public/audio/README.md)

[![Mixer with the Falls instrument open over Hidden Sanctuary](../../docs/postcards/mixer.webp)](../../docs/postcards/mixer.webp)

*Sound check, take one. The falls have been warming up since the last ice age.*

Press **M** to open Mixer. Start with Master low, turn on **Audio** and select **Falls** by name. If a source is missing, switch from **Active** to **All**. Pick one experiment below. You can close the window and keep listening.

## Make a stone play bass

| **Sens0R** | **Hidden Sanctuary** |
| --- | --- |
| [![The Sens0R mapping window over Multnomah Falls](../../docs/postcards/sensor.webp)](../../docs/postcards/sensor.webp) | [![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../../docs/postcards/pool.webp)](../../docs/postcards/pool.webp) |

1. In **Sens0R → Signals**, find **Impact**. The level follows the strength of a hit. The trigger gives you a short pulse.
2. In **Mixer → Synth**, choose **Orchard dub** and turn the saved Synth level down to zero. Map **Impact trigger** to **Synth level** at **+42%**.
3. Press **4** and drag across open water. If you hear a flurry of notes, increase **Retrigger delay**. Try **160 ms** and **320 ms** on the same stretch of pool.
4. Make hard hits brighter by mapping **Impact level** to **Filter peak** from **1,000 to 3,600 Hz**. The [full patch](../../docs/audio/ENVIRONMENT-INSTRUMENT.md#1-skip-a-bass-line) isolates skips from rain and other splashes.

Follow the [water pickup](../sim/environmental-water.ts) into the [detector](../sim/sidechain.ts), then the [control sampler](../sim/modulation.ts). If the detector responds but the note stays silent, check strip power, solo, mute and the output path before changing the physics.

## Turn your head inside a recording

| **Field Recorder** | **Microphones** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../docs/postcards/field.webp)](../../docs/postcards/field.webp) | [![The microphone desk in Field Recorder over Multnomah Falls](../../docs/postcards/mics.webp)](../../docs/postcards/mics.webp) |

*Four channels of rain. Professor Bellowsby has put a bucket under each one.*

In **Field Recorder**, select **Glass rain**. Open **Microphones**, center a **Long shotgun** and move Aim from **+45° to +135°**. The strongest mint bar moves from front right to rear right. The orange peak can fall even as a mint bar rises. One reports signal, the other sensitivity.

[Pickup geometry](field/pickup.ts) supplies the same weights to the display and the [room processor](field/room-processor.ts). Follow the [four inputs into two ears](field/README.md) or open the [annotated desk](../../docs/field-recorder/README.md).

## Get the fog on the beat

| **PX-24** | **Octopus** |
| --- | --- |
| [![PX-24 with two rows of step dials and separate destinations](../../docs/postcards/px24.webp)](../../docs/postcards/px24.webp) | [![Octopus with one input dial beside its list of eight destinations](../../docs/postcards/octopus.webp)](../../docs/postcards/octopus.webp) |

Press **Run** in [PX-24](../../docs/GUIDE.md#move-a-slider-automatically). The first track pulses the low roar. The second moves the mist. Leave audio off for one lap and watch the mist, then switch on the sound. If the fog is on time but the bass is late, you’ve just found a useful test case.

To drive two controls with a single dial, [give Octopus two arms](../../docs/GUIDE.md#move-several-controls-with-octopus). Let one turn the mist up while the other turns the wind down. The other six arms are on lunch.

## Two ways to grow a chord

| **WF-33** | **WF-2080** |
| --- | --- |
| [![The WF-33 synthesizer with its pad, envelope, filter and output controls over Multnomah Falls](../../docs/postcards/wf33.webp)](../../docs/postcards/wf33.webp) | [![The WF-2080 synthesizer and its voice controls over Multnomah Falls](../../docs/postcards/wf2080.webp)](../../docs/postcards/wf2080.webp) |

**WF-33** puts four voices at the corners of a pad. Choose **Brine**, press **Stay** and travel clockwise from the lower left through Pond, Bird, Gong and Pulse. Double-click the grip to center it. [Try a slow figure eight](../../docs/audio/WATERFALL-33.md#brine).

**WF-2080** builds its waves in the browser. Choose **Strings**, raise **Bloom** and **Attack** together, then switch to **Drone**. Listen for the difference between a changing chord and a held one. [Follow the worker and ensemble](../../docs/audio/WF-2080.md#how-it-works).

## A beat with room for the water

| **Tiny Acid** | **Rivet** |
| --- | --- |
| [![Tiny Acid with the note pattern below its filter and oscillator controls](../../docs/postcards/synth.webp)](../../docs/postcards/synth.webp) | [![Rivet with colored drum steps above the individual voice controls](../../docs/postcards/drums.webp)](../../docs/postcards/drums.webp) |

Choose **Acid · Frog hop** on the [Synth strip](../../docs/audio/TINY-ACID.md). Try **Jellyfish** in the Pattern menu. The notes change while the filter stays put. Now try moving **Filter peak** without changing the pattern. If you lose the beat, solo [Rivet](../../docs/audio/RIVET.md) and bring the synth back a little at a time.

| **Grains** | **PAN•FORD** |
| --- | --- |
| [![Grains with its orange sample trace and grain controls](../../docs/postcards/grains.webp)](../../docs/postcards/grains.webp) | [![PAN•FORD with a double waveform, pitch controls and a bass strip](../../docs/postcards/panford.webp)](../../docs/postcards/panford.webp) |

**[Grains](../../docs/audio/GRAINS.md)** shares its starting sample with the recorder. Change the Field Recorder take and listen to what stays put. For a low note with a lot of space around it, open [PAN•FORD](../../docs/audio/PAN-FORD.md) and try **Far bank**. It has its own path to the crossfader, a useful detail when a bus effect seems to miss the bass.

## Take the room apart

| **APOLLO** | **Insert preview** |
| --- | --- |
| [![APOLLO with a lunar globe, tape waveform and radio controls](../../docs/postcards/apollo.webp)](../../docs/postcards/apollo.webp) | [![An insert preview over Mixer and Falls](../../docs/studio/effect-preview.webp)](../../docs/studio/effect-preview.webp) |

*Mission control asked for a short delay. The canyon asked how many times.*

Solo **APOLLO** and listen for the pause between a call and its answer. Audition an effect on that source, then compare it with the same effect on a return. Watch the meters while you listen. The [studio map](../../docs/STUDIO-MAP.md) identifies which controls share a signal.

| What catches your ear | Inside this folder | A useful comparison |
| --- | --- | --- |
| A repeat bends when time changes | [Delay line](delay-line.ts) | Compare a moving fractional tap with a crossfade between two fixed heads. |
| A filter leaves part of the sound alone | [Crossover](crossover.ts) | Listen to the split bands, then put them back together at unity. |
| A very slow sampler ticks | [Variable clock](variable-clock.ts) | Try [Converter](../../docs/audio/CONVERTER.md) in Wide and Native at equal output level. |
| A valve changes the attack | [Triode](triode.ts) and [4× stage](quad-valve.ts) | Follow one ear through the circuit, then check the [reference netlist](../../tests/fixtures/valves.cir). |
| Tape remembers the last peak | [Oxide](oxide.ts) | Compare the same input on the way up and down. Each track carries its own magnetic state. |
| A hot insert feeds another | [Headroom](headroom.ts) | The soft rail rounds peaks above full scale. The final mixer guard still has its own job. |

## Play the landscape

| [Lunar Dub](https://thewaterfall.co/#p=1gf7z94) | [Carmine Returns](https://thewaterfall.co/#p=cblhfl) |
| --- | --- |
| [![Earth over four silver jets and a blue pool in a lunar crater](../../docs/postcards/lunar-dub.webp)](https://thewaterfall.co/#p=1gf7z94) | [![Ribbons of pink and gold spill down the right side of the falls](../../docs/postcards/carmine-returns.webp)](https://thewaterfall.co/#p=cblhfl) |

**An echo on the Moon.** Open Lunar Dub, select a playing strip and raise send **A** a little. Turn the send back down and listen for the last repeat. In Carmine Returns, follow the pink edge to the pool and listen for the low note as it lands.

## Find the right test

Start with the symptom. Paths below are relative to `src/`. For a live directory of apps, strip IDs, voice IDs and layout modes, run `npm run test:audio-layout -- --report` from the project root.

| Task | Read first | Verify |
| --- | --- | --- |
| A preset cut silences a track or leaves the wrong meter | `sim/sound-morph.ts` (deck selection), `sim/mixer.ts` (tap), `ui/audio-panel.ts` (redraw), `ui/visible-meter.ts` (polling) | `npm run test:routing` |
| Sound drops under load | `sim/audio-playback.ts`, `sim/audio-lifecycle.ts`, scheduling in `sim/sound-studio.ts` | `npm run test:delivery -- --compare --strict` |
| A mic aims incorrectly | `sim/field-mic-design.ts` → [pickup.ts](field/pickup.ts) → [room-processor.ts](field/room-processor.ts) | `node --test tests/field-room.test.mjs` |
| A mic freezes or a drag leaks into a preset | `ui/instrument-owner.ts`, `ui/field-stand-map.ts`, `ui/field-mic-desk.ts`, `sim/field-room.ts` | `npm run test:audio-layout` and after a build, `node tests/field-desk-live.mjs` |
| Add a playable voice | `sim/voice.ts`, `sim/voice-rack.ts`, `sim/strip-catalog.ts`, `ui/wf33-app.ts`. Follow the [instrument checklist](../../docs/architecture/EXTENDING.md#an-instrument) | `node --test tests/voice-rack.test.mjs tests/strip-migration.test.mjs tests/app-definitions.test.mjs` |
| Change send, return or insert order | `sim/insert-path.ts`, `sim/effect-chains.ts`, `sim/audio-timing.ts`, `crossesFader` in `sim/sound-morph.ts` | `npm run test:routing` and `npm run test:browser -- --audio` |
| Change the instrument or Mixer layout | `ui/instrument-view.ts`, `ui/audio.ts`, `ui/effect-rack.ts`, `ui/mix-strip.ts` | `npm run test:audio-layout` |
| Trace external input or Sens0R | `sim/input-source.ts`, `sim/input-detector.ts`, `sim/sidechain.ts`, `sim/scene-sensors.ts` | `node --test tests/voice-rack.test.mjs` for trigger handling |

## Where code belongs

- **audio/** owns reusable processing. Pass data in the units the processor needs. Keep the dependency direction inward. The mic preview and worklet both use `channelWeights`. The host adapts a saved stand into `PickupMic`. Run `node --test tests/audio-boundary.test.mjs` to catch runtime dependencies on other source directories.
- **sim/** owns the scene, persisted controls, terrain, water events, tours and adapters. Most existing Web Audio code still lives here. Keep simulation lookups outside new processors. Preserve fallback calculations for offline renders without a live stage.
- **ui/** owns Lit views, pointer capture, accessibility and meter presentation. A view reads an existing audio graph. Opening, hiding or closing it must leave playback and scheduling alone.
- **lab.ts** connects scene time, listener, flow, impacts and acoustic data to playback. **main.ts** connects windows to their session and edited scene.

## Trace one signal

```text
Lab → FallsAudio (sim/sound.ts) → SoundMixer (sim/sound-morph.ts)
                                   ├─ shared samples and output
                                   └─ createStudio per deck (sim/sound-studio.ts)
                                        ├─ voice rack and specialized sources
                                        └─ channel processing → dry + sends → returns
```

A transition may overlap two decks. The master path depends on effect order. PAN•FORD has a dedicated bass path. Check `crossesFader` and `masterRoute` before moving processing across the fader. Use the audio clock for scheduling and the simulation clock for scene events. A paused voice can receive another update after silence. Closing a deck retires it.

The selected take feeds the mic array. Quad has four independent inputs and a stereo result. Scene IR models reflections. A mic peak is measured before Room, the channel heading after tone, and the dry meter at the direct fader. A dry signal can be silent while a return is playing. External Mic, Tab and File feed analysis separately.

## Shared behavior, individual faces

The 29 source strips use one catalog. Thirteen currently use `InstrumentVoice`. The remaining sources include environmental sounds, loops and sequencers. Keep strip order and persisted setting keys stable. Read level names from `strip-catalog.ts` because a displayed name can differ from its ID. For example, Strata owns Drone with level `audioPad`.

The standard standalone window presents the instrument, channel and effects. Below 600 px the shortcut focuses the existing channel. WF-33, WF-2080 and PAN•FORD own their consoles and jump to the matching Mixer strip. The embedded view supplies only the face. Mixer owns the channel and rack there. PUREMOODS changes the scene and SPECTRASCOPE observes it. Neither owns a strip.

Preserve the distinction between an authored value and a live automated reading. A mute keeps source levels. The Source switch remembers those levels. A performance control may deliberately wake a voice. Navigation must do none of those things. Use a stable scene token through both hosts for held gestures. A settings object changes on ordinary edits, and even a preset name plus take can repeat across loads.

## Next extractions

1. Split dial data from node construction in `sim/mixer.ts`. Today the settings registry reaches insert construction through `sim/audio-design.ts`. Bundle the settings entry in isolation to check the dependency change.
2. Pass flow, landing fraction and room data into the deck. Today `sound-morph.ts` still computes flow and area, and `sound-studio.ts` reads `landedShare`. Test live and offline callers together.
3. Move a complete voice or effect at a time when its inputs are explicit. Keep its worklet, calculation and tests easy to locate. Preserve the existing registry, lazy editor loading and on-disk IDs.

See the [signal diagram](../../docs/architecture/README.md#sound-and-sidechain), [microphone guide](../../docs/field-recorder/README.md) and [test scope and known stress failures](../../docs/reviews/ROUTING-UX.md). Offline signal checks cannot verify real-time device delivery.

---

[↑ src](../README.md) · [Postcards](../../docs/postcards/README.md) · [WaterfallSim](../../README.md)
