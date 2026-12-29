# WaterfallSim audio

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

## Adding an insert or changing an EQ

1. Bind each control in `sim/insert-design.ts`. Use `deviceKeys(track)` for the address and `bindingDefault(address)` for its initial value. The saved settings registry owns the range and step at that address. For example, the primary Body Q on a source or return accepts 0.20–12 while the second curve accepts 0.15–16. Preserve exact in-range values on copy. Apply drag steps only to the axis being moved.
2. Register the effect in `sim/effect-chains.ts` and its bypass and mix in `sim/processor-routing.ts`. A return tape head is always wet. Its power switch is separate from the legacy EQ bypass. Use `hostEnabled` for the host switches and `processorRoute` for the predicted signal path. A held solo can make a flat EQ audible. A board can process a unity host. Playback owns processor readiness, fades and tails.
3. Use `sim/strip-reset.ts` for both reset commands. Reset includes parked tunings, the local rack order and boards. Removing an order restores the original wiring. An explicit empty array means the user removed every insert. Keep unrelated strips, Master, generators and linked destinations intact.
4. Decide what persists across bypass and scene changes. Clear disabled detector filters, preserve deliberate delay tails and retry failed boards at the next scene boundary. Check the audible result of reopening a path after a loud signal and after silence.

Run `node --test --test-concurrency=1 tests/eq-controls.mjs tests/return-chains.test.mjs tests/audio-nodes.test.mjs tests/macros.test.mjs tests/glue.test.mjs tests/vintage-eq.test.mjs` for the offline regressions. The return suite includes the generated ownership checks, Gate and MISTBANK. Use `node tests/pan-ford-render.mjs` to measure the bass route in an offline browser render.

## Shared behavior, individual faces

The source strips use one catalog. Some use `InstrumentVoice`. Other sources include environmental sounds, loops and sequencers. Keep strip order and persisted setting keys stable. Read level names from `strip-catalog.ts` because a displayed name can differ from its ID. For example, Strata owns Drone with level `audioPad`.

The standard standalone window presents the instrument, channel and effects. Below 600 px the shortcut focuses the existing channel. WF-33, WF-2080 and PAN•FORD own their consoles and jump to the matching Mixer strip. The embedded view supplies only the face. Mixer owns the channel and rack there. PUREMOODS changes the scene and SPECTRASCOPE observes it. Neither owns a strip.

Preserve the distinction between an authored value and a live automated reading. A mute keeps source levels. The Source switch remembers those levels. A performance control may deliberately wake a voice. Navigation must do none of those things. Use a stable scene token through both hosts for held gestures. A settings object changes on ordinary edits, and even a preset name plus take can repeat across loads.

## Next extractions

1. Split dial data from node construction in `sim/mixer.ts`. Today the settings registry reaches insert construction through `sim/audio-design.ts`. Bundle the settings entry in isolation to check the dependency change.
2. Pass flow, landing fraction and room data into the deck. Today `sound-morph.ts` still computes flow and area, and `sound-studio.ts` reads `landedShare`. Test live and offline callers together.
3. Move a complete voice or effect at a time when its inputs are explicit. Keep its worklet, calculation and tests easy to locate. Preserve the existing registry, lazy editor loading and on-disk IDs.

See the [signal diagram](../../docs/architecture/README.md#sound-and-sidechain), [microphone guide](../../docs/field-recorder/README.md) and [test scope and known stress failures](../../docs/reviews/ROUTING-UX.md). Offline signal checks cannot verify real-time device delivery.
