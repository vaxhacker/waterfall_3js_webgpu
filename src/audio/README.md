# WaterfallSim audio

Start with the symptom. Paths below are relative to `src/`. For a live directory of apps, strip IDs, voice IDs and layout modes, run `npm run test:audio-layout -- --report` from the project root.

| Task | Read first | Verify |
| --- | --- | --- |
| A preset cut silences a track or leaves the wrong meter | `sim/sound-morph.ts` (deck selection), `sim/mixer.ts` (tap), `ui/audio-panel.ts` (redraw), `ui/visible-meter.ts` (polling) | `npm run test:routing` |
| Sound drops under load | `sim/audio-playback.ts`, `sim/audio-lifecycle.ts`, scheduling in `sim/sound-studio.ts` | `npm run test:delivery -- --compare --strict` |
| A mic aims incorrectly | `sim/field-mic-design.ts` → [pickup.ts](field/pickup.ts) → [room-processor.ts](field/room-processor.ts) | `node --test tests/field-room.test.mjs` |
| A mic freezes or a drag leaks into a preset | `ui/instrument-owner.ts`, `ui/field-stand-map.ts`, `ui/field-mic-desk.ts`, `sim/field-room.ts` | `npm run test:audio-layout` and after a build, `node tests/field-desk-live.mjs` |
| Add a playable voice | `sim/voice.ts`, `sim/voice-rack.ts`, `sim/strip-catalog.ts`, `ui/wf33-app.ts`. Follow the [instrument checklist](../../docs/architecture/EXTENDING.md#an-instrument) | `node --test tests/voice-rack.test.mjs tests/strip-migration.test.mjs tests/app-definitions.test.mjs` |
| Inspect the stereo image or a mono sum | [Master Stereoizer](../../docs/audio/STEREOIZER.md), [stereo-image.ts](stereo-image.ts), [stereo-stats.ts](stereo-stats.ts) | `node --test tests/spectra.test.mjs tests/return-chains.test.mjs` |
| Change send, return or insert order | `sim/insert-path.ts`, `sim/effect-chains.ts`, `sim/audio-timing.ts`, `crossesFader` in `sim/sound-morph.ts` | `npm run test:routing` and `npm run test:browser -- --audio` |
| Change the instrument or Mixer layout | `ui/instrument-view.ts`, `ui/audio.ts`, `ui/effect-rack.ts`, `ui/mix-strip.ts` | `npm run test:audio-layout` |
| Trace external input or Sens0R | `sim/input-source.ts`, `sim/input-detector.ts`, `sim/sidechain.ts`, `sim/scene-sensors.ts` | `node --test tests/voice-rack.test.mjs` for trigger handling |

## Where code belongs

- **audio/** owns reusable processing. Pass data in the units the processor needs. Keep the dependency direction inward. The mic preview and worklet both use `channelWeights`. The host adapts a saved stand into `PickupMic`. Run `node --test tests/audio-boundary.test.mjs` to catch runtime dependencies on other source directories.
- **sim/** owns the scene, persisted controls, terrain, water events, tours and adapters. Most existing Web Audio code still lives here. Keep simulation lookups outside new processors. Preserve fallback calculations for offline renders without a live stage.
- **ui/** owns Lit views, pointer capture, accessibility and meter presentation. A view reads an existing audio graph. Opening, hiding or closing it must leave playback and scheduling alone.
- **lab.ts** connects scene time, listener, flow, impacts and acoustic data to playback. **main.ts** connects windows to their session and edited scene.

The [Gate kernel](gate-kernel.ts) takes channel buffers and a frame of dB, milliseconds, Hz and linear input gain. Each strip owns its detector and hold history. Keep its helpers inside the function so the same code runs in isolation and in the minified worklet.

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

The source strips share the catalog in `sim/strip-catalog.ts`. Thirteen currently use `InstrumentVoice`. The remaining sources include environmental sounds, loops and sequencers. Keep strip order and persisted setting keys stable. Read level names from `strip-catalog.ts` because a displayed name can differ from its ID. For example, Strata owns Drone with level `audioPad`.

The standard standalone window presents the instrument, channel and effects. Below 600 px the shortcut focuses the existing channel. WF-33, WF-2080 and PAN•FORD own their consoles and jump to the matching Mixer strip. The embedded view supplies only the face. Mixer owns the channel and rack there. PUREMOODS changes the scene and SPECTRASCOPE observes it. Neither owns a strip.

Preserve the distinction between an authored value and a live automated reading. A mute keeps source levels. The Source switch remembers those levels. A performance control may deliberately wake a voice. Navigation must do none of those things. Use a stable scene token through both hosts for held gestures. A settings object changes on ordinary edits, and even a preset name plus take can repeat across loads.

## Measuring startup in Chrome

The optional onset probe runs in the playback test only. In a complete checkout, run the same case in separate browser sessions with each hint. Keep the device, output route, workload and reported CPU count fixed. Rotate the order across repeats.

```sh
WATERFALL_AUDIO_PROBE=current npm run test:browser -- --audio-soak --steady="Into K-Space" --seconds=60
WATERFALL_AUDIO_PROBE=interactive npm run test:browser -- --audio-soak --steady="Into K-Space" --seconds=60
WATERFALL_AUDIO_PROBE=12ms npm run test:browser -- --audio-soak --steady="Into K-Space" --seconds=60
```

Read `startup` in the playback summary. The gesture here is the fixture calling toggle. Activation includes opening the output. Setup measures installing the probe. The first scheduled pulse has an audio time in seconds. A silent worklet observes the first sample over 0.000001 in each ear at the Master output. Frame −1 means that ear did not arrive within the observation window. A timeout means the worklet failed to report.

`graphMs` starts when the probe is armed just before the first play call. `estimatedMs` uses the browser's paired output timestamp from the same clock origin. A missing or stale reading stays null. The base and output latency estimates are informational. Adding them to the projected timestamp would double count delay.

Use the steady interval to check skipped pulses and delivery counters separately. Repeat with the usual 600-second duration before deciding on a change. Test warm manual notes, two decks and a loaded renderer separately. Use wired loopback for physical latency. An output timestamp cannot measure the speaker or a Bluetooth codec.

## Next extractions

1. Split dial data from node construction in `sim/mixer.ts`. Today the settings registry reaches insert construction through `sim/audio-design.ts`. Bundle the settings entry in isolation to check the dependency change.
2. Pass flow, landing fraction and room data into the deck. Today `sound-morph.ts` still computes flow and area, and `sound-studio.ts` reads `landedShare`. Test live and offline callers together.
3. Move a complete voice or effect at a time when its inputs are explicit. Keep its worklet, calculation and tests easy to locate. Preserve the existing registry, lazy editor loading and on-disk IDs.

See the [signal diagram](../../docs/architecture/README.md#sound-and-sidechain), [microphone guide](../../docs/field-recorder/README.md) and [test scope and known stress failures](../../docs/reviews/ROUTING-UX.md). Offline signal checks cannot verify real-time device delivery.
