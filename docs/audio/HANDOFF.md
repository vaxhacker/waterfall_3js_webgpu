# Audio contributor handoff

Start in [the audio map](../../src/audio/README.md). For the recorder, see the [pickup diagram and examples](../field-recorder/README.md). Run commands from the repository root with dependencies installed. On the shared SSD use the current waterfall-check queue and coordinate browser work with the release owner.

## Review order

1. Source layout and instrument ownership builds on [#354](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/354). Check the base before landing dependent changes. Preserve the original order of all 29 strips and the names of saved settings.
2. Playback and diagnostics use the same meter taps as the Mixer. Check them independently of the source move.
3. [The development playground](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/371) exercises the shipping graph with a fixed scene input. Real terrain, transitions and device delivery still need the full simulator.

## How the two hosts meet

```mermaid
flowchart TD
  full["Simulator · lab.ts"] -->|scene, motion, water, room| host["sim/sound.ts · FallsAudio"]
  play["Playground · build/playground/client.mjs"] -->|fixed flow and listener| host
  ui["ui/mixer.ts · shared editor"] -->|tune events| owner["Host settings and automation"]
  owner -->|current frame| host
  host --> mix["sim/sound-morph.ts · SoundMixer"]
  mix --> deck["sim/sound-studio.ts · one studio per deck"]
  deck --> inputs["Sources and recording pickup"]
  inputs --> tone["Channel tone → rack effects → pan"]
  tone --> dry["Dry"]
  tone --> a["Send A"]
  tone --> b["Send B"]
  a --> returns["Shared returns within the deck"]
  b --> returns
  dry --> sum["Deck mix"]
  returns --> sum
  sum --> bus["Master processing and deck crossfade"]
  bus --> guard["Limiter and safety shaper"]
  guard --> output["OutputLevels"]
  output --> speakers["Speakers · Master out meter"]
  output --> stream["Stream · capture meter"]
  mix -.->|read-only taps| trace["ui/signal-check.ts"]
```

The hosts are alternatives. The diagram follows an ordinary source. PAN•FORD has a dedicated bass path. Master effects can move across the crossfader with their order. Read masterRoute before changing either side. Tone and insert processing stay dormant on eligible untouched channels. Source and Channel then share the same tap until an edit requires processing. A meter read must leave that optimization in place.

## Choose a home

| If it needs | Put it in | Examples |
| --- | --- | --- |
| Samples, coefficients, timing or a Web Audio context | src/audio | channel weights, pulse clock, analyser taps, module loading |
| Saved scene keys, water, terrain, automation or deck lifetime | src/sim | mixer-design, field-room, sound-studio |
| A window, focus, pointer events, edit history or DOM | src/ui | instrument-view, open-strip, voice-spec |

Reuse the existing feature folder. A new one needs an independent responsibility. Keep the worklet source next to its calculations. Worklets run in a separate realm, so test their serialized form too. Keep imports direct. In particular, importing a dial table should never load the voice builders or construct an insert.

## Adding a voice

1. Choose a permanent ID in src/audio/instruments/registry.ts. This determines its level key. Append voiceStrip(id) in src/audio/mixer/strip-catalog.ts. Check existing scene migrations before changing any key.
2. Implement InstrumentVoice in a deck-owned builder and register it in src/sim/voice-rack.ts. Handle silence separately from final close. Opening or hiding an editor must leave the deck running.
3. Use voiceSpec(id) in the editor definition. Follow [the WF-33 example](../architecture/EXTENDING.md#an-instrument) for controls, registration and loading. Use the shared instrument frame unless the face owns its own console. Only an explicit performance action should call openStrip. Navigation must preserve mute, solo, sends and source levels.
4. Add a listening fixture. Verify the host and embedded editor, preset changes, automation, paused and muted states, then the isolated signal in the browser.

## Verification

- Run npm run check for types. Run node --test tests/audio-boundary.test.mjs tests/voice-rack.test.mjs tests/strip-migration.test.mjs tests/app-definitions.test.mjs for imports, IDs, strip ownership and lifecycle.
- Run npm run test:audio-layout -- --report for the current app directory and narrow layouts. Run npm run test:routing for offline routing. These exercise different failure modes.
- Use npm run test:delivery -- --compare --strict for real-time stress. See [known stress findings](../reviews/ROUTING-UX.md). A clean offline signal cannot establish uninterrupted playback on a particular device.

## Diagnosing lost audio

The layout change is [#368](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/368). In the dependent diagnostics change, open Mixer, select a strip and press Signal check. Close it to stop polling. The diagnostic owns no audio nodes. The existing meter bank retires idle taps on the audio clock.

1. Check playback state and output. Dropouts and rejected worklet loads accumulate over the context lifetime, including earlier presets. A retry that succeeds leaves history intact. A browser can withhold playback statistics. A late UI update alone says nothing about missed audio.
2. Compare Source, Channel and Dry. Source is upstream of tone. Channel is its output before rack effects. Dry includes the strip fader. Solo, mute and return-only routing can silence it while another signal reaches Master. A disconnected or silent tap reads −∞. Polling every 250 ms can miss transients.
3. Check Return A and B separately. These are shared totals. Limiter out includes the safety shaper. Master out reads the speaker branch after its local gain. The stream has a separate capture meter. Peaks at or above 0 dBFS flag headroom risk at that tap. They cannot prove audible clipping.
4. On Recording, compare Original and the mic mix on the same take. Watch the loop, fallback and room states. If only the mic meters freeze, check the watch messages in field-room and room-processor. The live processor stops reporting after 400 ms without a reader and resumes on demand. Offline renders retain the original reporting cadence.

Run node --test tests/field-room.test.mjs tests/field-monitor.test.mjs tests/audio-module.test.mjs tests/audio-nodes.test.mjs for the worklet, timing of subscriptions, context failures and path selection. Then reproduce on a device using the same scene, take, buffer conditions and load. Log counts before and after the gesture.

## Local audio playground

Built on [the diagnostics change](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/370). Run npm run audio:playground from the root. Open the printed loopback address and press Play. Stop the server with Ctrl+C. No production build, microphone permission, WebGPU adapter or saved user scene is required.

- Start with Recording. Choose Glass rain for four discrete inputs, or Midnight spillway, Glass cistern and Below the pier for the three layered recordings. Open Microphones in the embedded editor. Compare Original with the mic mix while watching Signal check. The mic array samples the recording. It does not listen to the combined master.
- Switch to a voice, edit a preset, move Dry to −60 dB and bring up a return. Select the return to inspect its combined output. Disable both sends or mute the source and let the tail decay. Select Master to inspect the safety stage. Test routing in the full simulator before making a delivery claim.
- Changing the top source or sound starts a new edit from the standard settings with one layer at 55 and preserves master volume, including zero. Interior edits use normal Mixer behavior. Reset sound restores that starting point. Some sources wait for an event or a performance gesture. This host supplies fixed flow and distance with a settings-derived room. World impacts, live inputs, video, tours and separate desktop windows need the full app.

The Node host is build/audio-playground.mjs. It serves an in-memory bundle and local audio assets on a random loopback port. build/playground/client.mjs owns the edit session, clock and UI events. sources.mjs reads the production strip catalog and listening bank. Changes here do not belong in the shipping app entry.

### Repeatable checks

| Command | Coverage |
| --- | --- |
| node --test tests/audio-boundary.test.mjs tests/voice-rack.test.mjs | Playground imports, source isolation, preserved volume and reset |
| node --test tests/field-room.test.mjs | Registered processor, sample parity and impulse response |
| npm run test:audio-playground | Muted Chrome, real playback, diagnostic taps, mute and recovery, mic movement, recording and instrument changes, narrow view and stop |

The impulse test uses the serialized room worklet, 48 kHz, 4096 samples and a 0.5 impulse into the left stereo input. It checks four capsule profiles, zero when muted, no nonfinite or clipped samples, peak, RMS, stereo difference and magnitude at 125 Hz, 1 kHz and 8 kHz. The 1% tolerance is a change detector for this specific dry fixture. If a sound changes by design, listen to both versions, explain the change and review each new reference. Avoid resetting all references to clear one failure.
