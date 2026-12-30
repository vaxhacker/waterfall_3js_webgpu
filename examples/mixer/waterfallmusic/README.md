# WaterfallMusic

A local consumer of the public Core and Studio packages. Run `npm run test:sdk:studio -- --browser --keep` from the repository root. Open `local/waterfallmusic.html` in the reported consumer directory. The page contains its own CSS, UI, controller library and synth. It starts silent. The Studio archive must resolve every import through its export map.

## Set up the desktop

Open **UI Settings** on the top bar or in **Apps**. Choose a WaterfallSim theme and lettering, then adjust the glass, window edges and tooltips. Classic themes add desktop effects. **Restore palette** returns the eight window controls to the selected theme while keeping your lettering, effects and hints.

Open **Desktop pictures** to choose one of 15 WaterfallSim scenes rendered at 3840 × 2160 or the live **SPECTRASCOPE**. Use **Show desktop** to see the picture without the windows and **Restore windows** to bring them back. The standalone file includes every picture. The hosted example fetches full-resolution pictures as you select them.

The page remembers these preferences in browser storage when available. They stay out of song files. Each embedded desk has its own session preferences. Its host can pass `pictures` as a map from labels to URLs or to `{ src, preview }` pairs. Read `desk.wallpaper.choices` and `desk.wallpaper.current`, or select a picture with `desk.wallpaper.show(name)`.

## First session

1. WaterfallMusic opens on the 16 channel strips of MIDI Mixer. WF-33 listens on channel 1 and Sampler listens on channel 10 in a new song. Open PX-24M. Choose one of 16 tracks. Each track plays the strip with its own number until MIDI From on another strip picks it. Select a step and press Add note or draw velocities across the bars. A velocity of zero is a rest. The two original PX-24 automation lanes are independent per track.
2. Press Play on the bottom toolbar. Pause, Stop, tempo, swing, loop, position, root tuning and mix export belong to the shared transport. Open MIDI Monitor for a read-only view of the outgoing notes. Edit notes in the step sequencer.
3. In MIDI Mixer each of the 16 strips has Program, Pan and Expression knobs, a Volume fader, Mute, Solo, MIDI From, MIDI To and Audio To. All MIDI routing lives here. Instrument, generator and sampler windows have no channel menus. Drag a knob or use its arrow keys. Shift gives finer travel. Double-click a knob to reset it. Select a strip to see its MIDI device chain. MIDI From picks the tracks that play this strip. Pick a track again to send it back to its own strip. MIDI To moves a receiver here or adds an independent gate for a clocked instrument. Select that gate again to remove it. The instrument’s Power control stays independent. Audio To sets the destination for all listeners on this channel. A gate on a recording controls that recording without silencing another instrument on the same audio strip.
4. Open WF-33 to edit the native instrument. Its note receiver plays pitch, velocity, gate, supported programs, volume, pan and expression. The other Studio instruments keep their own tunings and clocks. Selecting a MIDI channel on those strips applies a velocity gate, volume, pan and expression. Off leaves the strip under its native controls.
5. Mixer processes the live signal with WaterfallSim's audio strips, effects and master. Use LFO Studio, Octopus, Agate or the other sound windows from Apps. Use SPECTRASCOPE's Show on desktop to keep the visualizer on the wallpaper after closing its window.
6. **Print WF-33 to Track 1** creates a take for Clips. Preview it and export a stereo WAV from Clips. The global mix plays the live instrument once.
7. Open Sampler. Choose pad 1 and press **Sample WF-33** to capture the pattern. PX-24M track 10 sends to channel 10 by default. Use note 36 to trigger the first pad, or choose one pad to play chromatically around its root. The waveform editor trims a recording in frames. Undo and redo preserve the source. By default the sampler feeds strip 10, Drums. Change Audio To to share another strip and its inserts.
8. Song Files saves JSON with tracks, automation, instrument settings, channel routing, tuning and loop state. Choose a file to inspect it before loading. Revert swaps the current and previous song. Clips, sampler buffers and pad settings, device choices and controller bindings stay on the local desk. Bring the media along separately when moving between computers.
9. Use the toolbar export for the whole mix. Playback follows the device clock. With looping enabled, a longer recording extends the cycle to a whole number of patterns. Short clips wait for the next cycle. Export renders one pass through the same mixer.

With a recording longer than the PX-24M pattern, Sync repeats the two automation lanes on the same downbeat as the MIDI notes. Switch Sync off to let a lane run across that boundary or restart it with Reset. The MIDI row still follows its scheduled notes. Read `sequence.patternTime(seconds)` for the score position. `transport.position` follows the entire recording.

The public Studio method `FallsAudio.playbackWindow(start, end)` schedules both speaker and stream output in device seconds after resume. Leave out the end to keep playing. Global Stop also ends a pad audition, including one started outside the panel with `project.sampler.audition(pad)`. Use `preview(pad)` to get the buffer without opening an audio device.

The shared Swing control ranges from 0 to 50 percent. Sixteenths alternate long and short. At eight steps per beat each half follows that same pulse. Triplets stay straight. Older songs can still load their PX-24 patterns. Legacy per-track swing never changes the transport.

The sequencer stores one pattern of 1–24 sixteenths, shared length and tempo, per-step note, velocity and gate, track transpose and velocity scaling. Songs are saved explicitly. MIDI input supplies controller bindings. Live note recording and multi-pattern arrangements are outside this build.

## Send PX-24M to hardware

Open **Apps → MIDI Mixer → MIDI OUT**. Choose **Connect MIDI output**, pick a dedicated port, then arm just the numbered channels you want. Press Play on the transport. The audio mixer and its WAV export continue to use the local instruments. A hardware return needs its own audio recording.

Each armed channel receives Program Change, CC 7 (volume), CC 10 (pan), CC 11 (expression) and the same post-effects notes as MIDI Monitor. Mute and solo work before the send. A fader edit keeps held notes playing. Seeking into a chord restores the held notes. Pause and Stop release them. Disconnecting forgets channel grants. The MIDI mixer can be closed without silencing playback.

The browser never requests SysEx. Output selection and channel grants stay on this desk. A song file cannot select or arm a port. Loading a song into an already armed desk keeps its current routing. Use Disconnect output to revoke it. WebMCP and WaterfallScript can read `get_status().midiOutput` and edit the musical data, but cannot grant a port. A client with transport access can play an already armed desk.

A Web MIDI port with queue cancellation uses timestamped sends. A port without cancellation uses local timers so Stop can discard pending notes. A busy or background tab can delay those messages. Use a dedicated output since clearing its queue can affect other senders sharing the same port.

```ts
// Call from a user gesture. Present the list and let the musician choose.
const out = desk.transport.midi;
await out.connect();
const choices = out.ports();

// After the user selects a port and enables a channel
await out.select(chosenId);
if (out.describe().connected) out.arm(10, true);
// To release the device
out.disconnect();
```

For a custom transport, create `MidiQueue(destination, sequence, clock, channels)` with a dedicated sender and a set of 1-based channels. The clock contains the absolute audio time of score zero (`origin`), the audible `start` and the exclusive `end` (Infinity while looping). Call `schedule(context.currentTime)` at least once per 120 ms, ideally every 16 ms. Call `stop()` before replacing the schedule or closing the port.

## DRUMWELT

The private listening edition opens on MIDI Mixer strip 4.
DRUMWELT plays three fixed Legowelt kits. Select **Ruby Dub**,
**Miami Laser** or **FM Arcade** from **Preset**. Each kit has sixteen fixed
sounds. By default, notes 36–51 play in order from the lower left, four per row. Play the
strip's existing MIDI input or strike a pad higher for more velocity. Incoming
notes flash without taking the editor away from the selected pad.

Select a pad to hear and edit it. Set **Note** (0–127) to choose its incoming
note. Set pad 02 to 36 to play kick and snare together from the strip. The
note assignment stays with the pad across presets. The song remembers sound
edits separately for each pad, preset and strip.

Keep **Choke** off for layering. In groups 1–8, a new hit cuts the previous
voice in that group. When one note triggers several pads in the same group,
the highest pad number wins. Play 06 then 05 to hear group 1 close the hat.
Use **Pitch** to tune the sound up or down 24 semitones without changing its
incoming note.

| Page     | Try this                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sample   | Drag the waveform edges. Choose One shot for a complete hit or Gate for a keyed one. Try Reverse, tuning and the Amp, Pitch and FM envelopes.                                                                                              |
| Loop     | Choose Loop and hold the pad. Set the two boundaries, add crossfade or try ping-pong. Release tail continues past the loop during release.                                                                                                 |
| Warp     | Off links speed to pitch. Preserve keeps the duration as you tune. Fit beats follows the project tempo. Re-pitch changes pitch with playback speed.                                                                                        |
| Chop     | Choose 2–16 slices. Try Find attacks or Even cuts. Drag a shared marker and choose a numbered slice. Cycle, Velocity and Random change which region subsequent hits play. Seed, start and pitch scatter vary a sound without adding notes. |
| Filter   | Enable the filter and choose mode, slope, resonance, drive and envelope. Lo-fi mix blends the separate bit and sample hold stage.                                                                                                          |
| Mod      | Set a source, target and signed amount in any of six rows. Try LFO 1 to cutoff with the filter on, wheel to pitch or random to pan.                                                                                                        |
| Velocity | Shape the response and threshold, then send velocity to gain, cutoff, pitch or bit depth. Enable the relevant processing in Filter. Set polyphony here.                                                                                    |

The original WAV assignments are fixed. Sample boundaries take effect on the
next strike. **Loop** and **Gate** respond to note-off. There is no local
transport or note generator.

### Private build inputs

The normal build omits the insert when no recordings are present. Before
the main module runs, the local packager embeds a JSON script with ID
`legowelt-pads`. Its array contains the 48 sounds in preset then pad order.
Each entry is one or two base64 channels of little-endian signed 16-bit PCM
at 48 kHz, up to four seconds. Bundle `devices/pad-worklet.ts` as a standalone
IIFE and embed its text in a `text/plain` script with ID `legowelt-engine`,
or serve the bundle as `pad-worklet.js` beside the desk. Live edited hits
require AudioWorklet. Keep the listening edition and source recordings local.
Tests use generated signals.

## Sample the current pattern

Choose a channel with notes for WF-33, then select a Sampler pad and press **Sample WF-33**. This captures a stereo take without starting playback. Use **Preview** to listen, trim the waveform by dragging either end, or set precise start and end frames. **Undo** restores the previous take and its settings. Pads last for the current session.

WaterfallMusic uses its own instruments, internal captures and built-in programs. It rejects file drops and offers no external audio, sample folders, CSV tables, score codes, EQ setups or preset bank imports. **Song Files** reads a complete WaterfallMusic song. A song cannot supply a file path, an audio buffer or a MIDI permission. WAV and MIDI export remain available.

The separate Duet example and standalone SDK consumers can still implement their own file workflows.

## Shape a track with MIDI Effects

Choose the source track in MIDI Effects. After transpose and velocity scaling, its rack can filter a note range, bend the velocity response, adjust note length or shift timing in milliseconds. Bypass leaves the settings in place. The rack runs before tracks join a MIDI channel, so a shared destination can receive different articulations. MIDI Monitor, armed MIDI outputs, both note receivers, gate inputs and WAV export read that same event stream.

## Route a channel

**MIDI To** shows the instruments listening to a channel. Choose WF-33 or Sampler to move its input from the indicated channel. Choose a velocity gate to drive another instrument from the same notes. Choose Remove beside a connected gate to disconnect it. A count beside the first destination indicates additional listeners. Select the strip number to see all listeners. Each receiver has one input channel. Several tracks may send to the same channel.

The generator window shows its track, the track’s send channel and both destinations together. Changing Send affects that track only. Changing MIDI To or Audio To affects every track on the displayed channel. Enable selects the generator for that track. Layer steps keeps its original sequence playing alongside it. Export .mid saves the generator preview on the chosen channel before track and channel processing.

Songs store the sampler’s MIDI input alongside the instrument routing. Opening an older file without that field leaves the local sampler input in place. External MIDI requires a separate connection and explicit channel selection.

## MIDI channel chains

Select a strip in MIDI Mixer and choose Add effect. Transpose, Note range, Velocity, Note length and Timing run from top to bottom after the source tracks meet. Transposing a note before a range check can change whether it passes. Drag a device by its handle or use the move buttons. Bypass keeps its place. Removing it keeps its settings on that channel for the next insertion.

Mint shows incoming note velocity and amber shows velocity sent by the score after channel processing. Both use 0–127 and hold short peaks for about 155 ms. The input indicator also responds to enabled controller activity. Controller messages still follow their bindings. Opening the mixer never connects a port or enables MIDI through.

Audio To sends instrument audio through the chosen audio strip's inserts, fader, sends and mute. Each MIDI channel starts on the same numbered source strip. The Instrument choice keeps the original strip per receiver, as when importing older songs. Multiple channels can share one strip. Output selection leaves note channel numbers, external MIDI sends and clip inputs alone. Song files save channel devices and audio destinations.

```ts
sequence.editChain(1, { add: "pitch" });
sequence.editChain(1, { set: { semitones: 7 } });
project.routeAudio(1, "Bells");
```

### Device programs and routing

Select a channel and add an installed device from the rack. Choose a program to replace its settings, or Reset to restore its starting values. Programs belong to that channel. Some panels let you draw a sequence or store a memory directly. Open **Advanced values** to inspect their encoded numbers.

The channel score collects notes after track effects. MIDI processors see that score in rack order. Instruments receive the final score. Their audio joins any local receiver on the same channel. An audio processor acts on the sound accumulated above it. Put a sound source above an audio processor. While the pattern repeats, a ringing instrument carries the end of each pass into the next. The first pass after Play starts clean. A free-running sampler can follow the transport with no MIDI notes. Use Bypass or channel mute to silence it.

Timed controller changes repeat with the pattern. For an armed MIDI 1.0 output, slide uses CC 74, pressure uses channel pressure and pitch curves use a two-semitone bend range. Overlapping gestures share the channel. The last attack has priority until it ends. An external receiver must support those messages.

## Map a PX-24M lane

Open Steps and choose a track. Press Map A, then touch a compatible instrument dial.
Click the destination name to search instead. Mapping keeps the dial value and its existing
routes. Escape or a track change cancels an unfinished assignment.

Use A–D or SC beside the destination to edit its shared modulation. Check Layer to
apply those connections to the step values on this lane. Leave it clear to play
the original steps. Other tracks keep their own assignments and Layer switches.
If two tracks write the same dial, the higher enabled track wins.

Switching PAN•FORD, WF-33, WF-2080 or Leaky Pipe on leaves the mix intact.
If a part is silent, check its Mixer mute, fader, solo and returns.

## KEYBINDINGZ

Choose MIDI in the device list and click Connect MIDI. The keyboard, gamepads and already saved assignments work without granting MIDI access. Use a supported browser on a secure origin or localhost if the browser restricts local file access. A device appears in the left column with an inferred icon. Change the icon or disable that input in its panel. Icons and the mapping between browser port IDs and logical slots are saved locally. Reconnecting to the same port restores the same slot. A browser assigning a new ID requires a new binding.

Use Learn for a physical control or select a message from the numbered bank. Test previews the same response without invoking a command or moving the project. Choose Absolute for position, Hold for a temporary offset or Adjust for continuous travel. The same choices are available for gamepad controls. A signed destination chooses forward or reverse. Trigger threshold applies to buttons and velocity-sensitive notes. A command fires once until the input drops below the reset threshold.

```text
Web MIDI input → MidiInputs → normalized source and level ┐
Gamepad sample → slot calibration → source and level      ├→ Devices → Router → ControllerHost
Keyboard → source and level                               ┘       ↳ Learn / Test / saved routes

PX-24M → track FX → channel chain ┬→ MIDI Monitor and armed MIDI outputs
                                 └→ WF-33, Sampler or gated source → Audio To ┐
Clips → EQ → Field and Grains inputs ──────────────────────────────────────────┴→ Studio mixer → WAV
   └→ Track 2 dry signal → WF-33 sidechain
```

The KEYBINDINGZ adapter requests input only, with SysEx disabled. It handles note velocities, note-offs, CC, program changes, polyphonic and channel pressure, both halves of the pitch wheel and Start, Continue and Stop. Transport commands use the first channel address for the slot. The input adapter ignores timing clock, active sensing and SysEx. No permission request runs at startup. Releasing an input on unplug drops its hold immediately and keeps the last absolute setting. Saving a gamepad program leaves MIDI bindings intact.

## Use from another application

Use a normal container with a defined size. The factory creates the desktop, clip slots and scoped styles. Importing the package registers components without mounting them.

```ts
import { mountWaterfallMusic } from "@waterfallmusic/sdk/host";

const desk = mountWaterfallMusic(container, { initialApp: "steps" });
desk.controls.invoke("@open.midi");
desk.project.sequence.clock(128, 16);
const song = desk.documents.save();
// When the view is removed
desk.close();
```

Each desk owns its own project, devices, clip buffers and transport. The page launcher opts into `page: true` to take the shared controller dispatcher. Embedded desks leave keyboard focus alone. Pass `save(blob)` to receive WAVs, `pictures` for wallpapers or a fresh `project` for a prepared session. Closing releases that project's resources. The small launcher in `examples/mixer/waterfallmusic/main.ts` also exposes `window.waterfallMusic` and its `mount` function for inspection and scripts.

Use the Studio loader for Lit styles. `npm run sdk:hosted` produces `.cache/sdk/hosted/waterfallmusic.html` for `/examples/waterfallmusic/`. Its base URL resolves existing Studio recordings at the site root. The standalone file embeds its own audio archive. The release owner controls URL assignments and publication. For just the clip editor, use `mountClips(host, project.clips)` with the mixer, EQ and history slots from Duet.

| Module                                                             | Public interface                                                                                                           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `@waterfallsim/sdk/input`                                          | `midiSource`, `midiKinds`, `validSource`, `sourceLabel`, gamepad sampling and keyboard helpers                             |
| `@waterfallsim/studio/controls/midi-input`                         | `midiSamples(port, bytes)`, `MidiInputs`, `midiIcon(name)`, `midiIcons`                                                    |
| `@waterfallsim/studio/controls/devices`                            | `new Devices(host)`, `describe()`, `editBindings(batch,revision)`, `program(port)`, `setProgram`, `test`, `midi`           |
| `@waterfallsim/studio/controls/input-dispatcher`                   | `connectControllers(devices)` returns the disconnect function. It owns focus, polling and release.                         |
| `@waterfallsim/studio/ui/controller-studio`                        | `controllerApp(devices)` installs KEYBINDINGZ. The simulator subclasses the same component to supply scene-specific paths. |
| `@waterfallsim/studio/ui/controllers/midi-panel`                   | Reusable `midiPicture(kind)` and `midiPanel` templates                                                                     |
| `@waterfallmusic/sdk/host`                                         | `mountWaterfallMusic(container, options)`, scoped desktop and teardown                                                     |
| `@waterfallmusic/sdk/gates`                                        | `gateEnvelope(channel,messages)`, `MidiGates` and Web Audio lookahead                                                      |
| `@waterfallmusic/sdk/controllers`                                  | `createMusicControllers(mixer,open,sequence,project)`, catalog, read, set, invoke and connect                              |
| `@waterfallmusic/sdk/sequence`                                     | `clock`, `setTrack`, `setStep`, `setChannel`, `messages`, `describe`, `change` events                                      |
| `@waterfallmusic/sdk/midi-output`                                  | `MidiOutput`, `MidiQueue`, `MidiDestination` and `MidiClock`                                                               |
| `@waterfallmusic/sdk/receiver`                                     | `receive`, `tuneA`, `tune`, `connect`, `route`, `describe`, `render(sidechain?)`                                           |
| `@waterfallmusic/sdk/studio`                                       | `createWorkstation`, component exports, MIDI and project APIs                                                              |
| `@waterfallmusic/sdk/project`                                      | `MusicProject`, `Px24M`, `tune`, `receive`, `frame`, `describe`                                                            |
| `@waterfallmusic/sdk/transport`                                    | `MusicTransport`, `renderSong`, `exportSong`                                                                               |
| `@waterfallmusic/sdk/clips`                                        | `mountClips`, `download`                                                                                                   |
| `@waterfallmusic/sdk/clip-transport`                               | `createClipDeck`, `wave`                                                                                                   |
| `@waterfallmusic/sdk/appearance`                                   | `DesktopPictures` and `installAppearance` for the desktop host                                                             |
| `@waterfallmusic/sdk/desktop`                                      | `DuetDesktop`, the window host shared by the two examples                                                                  |
| `@waterfallmusic/sdk/ui`                                           | Workstation windows, orb and channel controls                                                                              |
| `@waterfallmusic/sdk/editors`, `/monitor`, `/midi-mixer`, `/panel` | Reusable Lit panels                                                                                                        |
| `@waterfallmusic/sdk/midi-effects`, `/midi-effects-panel`          | Per-track note transforms and their editor                                                                                 |
| `@waterfallmusic/sdk/library`, `/legowelt`                         | SampleLibrary, SampleBank, SamplePreset and legoweltBanks                                                                  |
| `@waterfallmusic/sdk/sample-shelf`                                 | SampleShelf, the embeddable bank and slot picker                                                                           |
| `@waterfallmusic/sdk/sampler`                                      | MidiSampler, buffer decoding and pad editor                                                                                |
| `@waterfallmusic/sdk/documents`                                    | MusicDocuments, MusicSong schema and Song Files                                                                            |
| `@waterfallmusic/sdk/script`                                       | MusicScript, musicFunctions and WaterfallScript console                                                                    |
| `@waterfallmusic/sdk/automation`                                   | `musicCommands` and `musicAutomation` for an existing host                                                                 |
| `@waterfallmusic/sdk/clip-automation`                              | `clipCommands` and `clipAutomation` for the two-track editor                                                               |

### Use WaterfallScript

Open WaterfallScript in Apps. Enter runs the prompt, Shift + Enter adds a line, and the arrow keys recall single-line commands. Each desk owns its interpreter and history. A submission stages score, channel, patch and routing edits, plus one transport command. A validation or evaluation failure discards the edits and the command.

```js
help();
find("wf33");
clock(120, 16, 25);
track(1, { channel: 2 });
receive("Wf33", 2);
channel(2, { volume: 96 });
step(1, 1);
```

External callers can use `desk.script.run(source)` or construct `new MusicScript(project, transport)`. The interpreter sees named operations and ordinary data. It has no DOM, file, network or device handles. Discover mixer settings with `find` and check each operation with `help("channel")`.

### Use WebMCP or the same API in an embedded host

The standalone launcher offers `music_*` tools. Every mounted desk exposes
`automation.list()`, `call(name, args, signal)`, `run(source)` and `reset()`.
Page mode owns the registration and tears it down at close. An embedded desk
does not take over the page. The host can register it with `automation.offer(signal)`.
Each remote WaterfallScript submission starts with fresh variables. The local
WaterfallScript window and `desk.automation.run` share a session.

```js
const api = window.waterfallMusic.automation;
const options = await api.call("music_find_dials", { search: "audioWf33X" });
const status = await api.call("music_get_status");
const track = await api.call("music_get_track", { track: 16 });
const edit = await api.call("music_run_script", {
	source: "track(16,{channel:14}); channel(14,{pan:64}); track(16)",
});
if (edit.error) throw Error(edit.error);
```

| Area           | Tools following `music_`                                                            |
| -------------- | ----------------------------------------------------------------------------------- |
| Clock          | `get_status`, `set_clock`, `transport`, `cue`, `repeat`, `set_tuning`               |
| Score          | `get_track`, `set_track`, `set_step`, `set_pattern`, `set_lane`, `set_effects`      |
| MIDI and audio | `get_channels`, `set_channel`, `get_inputs`, `set_input`, `modulate`                |
| KEYBINDINGZ    | `find_dials`, `set_dial`, `find_commands`, `bindings`, `edit_bindings`              |
| Pads           | `sampler_bank`, `route_sampler`, `edit_pad`, `sampler_history`, `pad_source`        |
| Clips          | `clips`, `mix_clip`, `clip_eq`, `eq_presets`, `apply_eq`, `tune_eq`, `clip_history` |
| Desk           | `list_apps`, `set_app`, `script_reference`, `run_script`                            |

The two searches and `bindings` page through 24 results at a time. Read the
binding revision before sending a batch. Use unsigned command IDs and signed
dial IDs in routes. The same action works for `key:j`, `pad:b7` and
`midi:1:4:cc74`. The last example means logical device 1, channel 4, CC74.
Devices stay disconnected until the player connects them.

WaterfallScript also accepts the synchronous desk commands, e.g.
`route_sampler({channel:10,baseNote:36})`. Run one such edit on its own.
Use `track`, `step`, `effects`, `channel` and related score operations for
multi-edit transactions. Clip, binding and sampler changes have separate
histories and cannot join a score transaction. Window and asynchronous
transport commands are WebMCP-only. Scripts can schedule playback with
`play()`, `pause()`, `seek(seconds)` or `stop()`.

### Discover a running desk

```js
const { controls, sequence, receiver } = window.waterfallMusic;
const catalog = controls.describe();
console.log(catalog.commands, catalog.dials, catalog.bindingSchema);
console.log(sequence.describe(), receiver.describe());
controls.invoke("@open.midi");
controls.set("@midi3.volume", 84);
sequence.setTrack(2, { channel: 3, transpose: 0, velocityScale: 100 });
receiver.receive(3);
console.log(sequence.messages());
```

Every installed app has an `@open.<id>` command. `@track1` and `@track2` address Clips. `@studio` covers audio mixer, instruments and modulation. MIDI channels use `@midi1` through `@midi16`. Clip history is separate from sampler undo and Song Files revert.

Channels, ports, steps and tracks start at 1. Wire status bytes use zero-based channel bits. Program values are 0–127. WF-33 understands programs 0–3. Other programs retain the local patch. Rendering rounds attacks to the nearest 32-sample kernel block at 48 kHz and includes a 1.5 second release tail.

### Bind two kinds of hardware to the same dial

```js
const { devices } = window.waterfallMusic.controls;
const { revision } = devices.describe();
devices.editBindings(
	["midi:1:4:cc74", "pad:b7"].map((source) => ({
		action: "set",
		source,
		target: "+@midi3.volume",
		amount: 100,
		mode: "Absolute",
	})),
	revision,
);
```

An invalid member or stale revision rejects the whole batch. Read back the revision before another edit. Source IDs use `midi:<port>:<channel>:<message>`. Examples include `midi:1:4:note60`, `midi:3:2:poly36`, `midi:1:2:program0`, `midi:1:1:bend-` and `midi:2:1:pressure`. Hosts that already own a MIDI bridge can call `devices.midi.enqueue(port, bytes)`. The shared dispatcher drains that queue in the focused frame. A host that drives its own frames must call `devices.pollMidi()` before `devices.advanceHost(deltaSeconds)`, clear on blur and disconnect on teardown.

## Design references

The [Yamaha QY700 manual, Mixer, p. 170](https://data.yamaha.com/files/download/other_assets/0/327080/QY700E1.pdf#page=171) and [front panel photographs](https://caskmusic.ca/products/yamaha-qy700-sequencer-used) informed the single-screen channel overview, value readout and keys below the display. The [Yamaha AW4416 review](https://www.soundonsound.com/reviews/yamaha-aw4416) and [MPC60 photo archive](https://en.audiofanzine.com/sampling-sequencer/akai/mpc60/) informed the physical controls and part keys. The faceplate, device icons and launcher art are drawn inside this project.

The input adapter follows the [MIDI Association channel voice messages](https://midi.org/summary-of-midi-1-0-messages) and the [Web MIDI input and access model](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API).
