# WaterfallMusic

A local consumer of the public Core and Studio packages. Run `npm run test:sdk:studio -- --browser --keep` from the repository root. Open `local/waterfallmusic.html` in the reported consumer directory. The page contains its own CSS, UI, controller library and synth. It starts silent. The Studio archive must resolve every import through its export map.

## First session

1. In MIDI Mixer select a channel number. PX-24XXL, MIDI Effects and the generators follow that selection. For example, select channel 2, choose WF-33 under MIDI To and open PX-24XXL. Its title shows MIDI CH 02. Draw velocities or select a step and press Add note. A velocity of zero is a rest.
2. Press Play in MIDI Mixer. This is where you pause, stop, rewind, seek, loop, change tempo or swing, tune the song and export the mix. Closing MIDI Mixer leaves playback running. Reopen it to stop. Space and S control playback only while MIDI Mixer has focus. MIDI Monitor shows the outgoing notes.
3. In MIDI Mixer each of the 16 strips has Program, Pan and Expression knobs, a Volume fader, Mute, Solo, MIDI To and Audio To. Drag a knob or use its arrow keys. Shift gives finer travel. Double-click a knob to reset it. Select a strip to see its MIDI device chain. MIDI To moves a receiver here or adds an independent gate for a clocked instrument. Select that gate again to remove it. The instrument’s Power control stays independent. Audio To sets the destination for all listeners on this channel. A gate on a recording controls that recording without silencing another instrument on the same audio strip.
4. Open WF-33 to edit the native instrument. Its note receiver plays pitch, velocity, gate, supported programs, volume, pan and expression. The other Studio instruments keep their own tunings and clocks. Selecting a MIDI channel on those strips applies a velocity gate, volume, pan and expression. Off leaves the strip under its native controls.
5. Mixer processes the live signal with WaterfallSim's audio strips, effects and master. Use LFO Studio, Octopus, Agate or the other sound windows from Apps. Use SPECTRASCOPE's Show on desktop to keep the visualizer on the wallpaper after closing its window.
6. Clips can import two local recordings. The global mix feeds them to the Field and Grains inputs. While stopped, Preview clips in MIDI Mixer auditions those strips. Export WAV in Clips renders those strips. Track 2 also supplies the dry WF-33 sidechain.
7. Open Sampler. Load a short recording onto pad 1. Sampler listens to channel 10 by default. Select channel 10 in MIDI Mixer and open PX-24XXL. Use note 36 to trigger the first pad, or choose one pad to play chromatically around its root. The waveform editor trims a recording in frames. Undo and redo preserve the source. By default the sampler feeds strip 10, Drums. Change Audio To to share another strip and its inserts.
8. Song Files saves JSON with patterns, automation, instrument settings, channel routing, tuning and loop state. Choose a file to inspect it before loading. Revert swaps the current and previous song. Clips, sampler buffers and pad settings, device choices and controller bindings stay on the local desk. Bring the media along separately when moving between computers.
9. Use Export WAV in MIDI Mixer for the whole mix. Playback follows the device clock. With looping enabled, a longer recording extends the cycle to a whole number of patterns. Short clips wait for the next cycle. Export renders one pass through the same mixer.

With a recording longer than the PX-24XXL pattern, Sync repeats the two automation lanes on the same downbeat as the MIDI notes. Switch Sync off to let a lane run across that boundary or restart it with Reset. The MIDI row still follows its scheduled notes. Read `sequence.patternTime(seconds)` for the score position. `transport.position` follows the entire recording.

The public Studio method `FallsAudio.playbackWindow(start, end)` schedules both speaker and stream output in device seconds after resume. Leave out the end to keep playing. Global Stop also ends a pad audition, including one started outside the panel with `project.sampler.audition(pad)`. Use `preview(pad)` to get the buffer without opening an audio device.

The shared Swing control ranges from 0 to 50 percent. Sixteenths alternate long and short. At eight steps per beat each half follows that same pulse. Triplets stay straight. Older songs can still load their PX-24 patterns. Legacy pattern swing never changes the transport.

## PX-24XXL

Each MIDI channel has 17 note patterns, numbered 00–16. Songs start on 01. Leave 00 blank for a quick rest or write notes into it. The song length sets the number of steps per bar, from 1 to 24. Shortening the bar preserves the hidden steps.

- **Follow** keeps the editor on the active pattern. Select a slot to switch patterns. The mint key marks the active slot. Underlines mark stored edits. Changing slots leaves the transport alone.
- **Prepare a variation**. Select a destination and press Copy. The editor moves to the copy and turns Follow off. You can now edit the amber pattern while the mint pattern keeps playing. Press Launch to switch this channel at the current transport position. Turn Follow back on to see the running pattern again. Overwrite replaces the destination.
- **Shape the steps**. Draw velocities or type exact MIDI values into Vel. Bar 3 with Shift 1 plays on bars 2, 5, 8 and so on. Shift 0 starts on the first bar. The combined cycle of all sounding step periods can span 16 bars. Periods of 2 and 3 make a six-bar loop. Incompatible edits are rejected before launch.
- **Tune and time**. Pitch adds semitones to the pattern’s Base note. Transpose applies afterwards. Time multiplies the base duration in milliseconds. A base duration of zero uses Gate % of the swung step instead. N.Dly adds up to 499 ms per note to the channel’s 0–127 ms Delay. The cycle boundary cuts off lingering notes. Click a row heading to reset its visible cells. The triangle buttons rotate all note rows together.
- **Save**. Song Files keeps the running slot, the other edited patterns and channel delay. A song from PX-24M opens on 01. The two parameter lanes, routing, generator, transpose and velocity scale stay with the channel across slot changes. Lanes toggles automation. Reset and Sync affect those lanes only. An unlayered generator replaces the MIDI notes. External MIDI still requires a separately armed output.

In the SDK, `sequence.selectChannel(n)` changes editor focus without editing the song. `sequence.selectedChannel` reads that selection. Existing v1 songs and scripts keep their stored source assignments and the `track` field. If a legacy source was routed elsewhere, the editor uses a source assigned to the selected channel or shows that none is assigned. The Music SDK exposes `sequence.notePattern(track, slot)`, `setNotePattern`, `copyPattern`, `rotatePattern` and `launch`. Pass an optional fourth slot argument to `setStep` to edit another pattern. Inactive edits emit `pattern-edit` without changing the scheduled performance. Use `barTime(seconds)` for one bar and `patternTime(seconds)` for the entire cycle. `Px24M` remains an alias of `Px24XXL`.

### Reference

This is an independent implementation based on the multitrack [Monolake PX18 v7 Max archive at Cycling ’74](https://cycling74.com/tools/henke-px18). [Robert Henke credits Gerhard Behles as co-author](https://www.roberthenke.com/interviews/px-18.html). The 29 October 2001 patch `PX18_1029_1231`, its `THE_ENGINE` subpatch and `PX18v.7_manual` document 12 tracks, 16 steps, independent running and visible patterns, bar offsets and note timing. The archive and its externals are separate from the Music build. PX-24XXL uses the WaterfallMusic transport and shared swing. The original Timeline, Groove, Scramble, MIDI clock output and recording features are outside this implementation.

## Send PX-24XXL to hardware

Open **Apps → MIDI Mixer → MIDI OUT**. Choose **Connect MIDI output**, pick a dedicated port, then arm just the numbered channels you want. Press Play in MIDI Mixer. The audio mixer and its WAV export continue to use the local instruments. A hardware return needs its own audio recording.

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

## Play the Legowelt banks

Choose **Apps → Sampler → Link folder** and select a folder of unpacked
WAVs from [Legowelt's sample packs](https://www.legowelt.org/samples/).
The JV-2080 sounds credit Legowelt and Elektrovolt. The public SDK ships
mappings for 80 sounds across 19 packs. You supply the audio. The browser
checks candidate sizes and SHA-256 locally. Renaming a WAV is fine.
Editing or re-encoding its contents changes the match. Use HTTPS, localhost
or the standalone file. Link more folders to add sounds during this session.

| Bank            | ID              | Slots | Examples                                           |
| --------------- | --------------- | ----: | -------------------------------------------------- |
| Dust Circuit    | `dust-circuit`  |    16 | Rounded kick, papery snare, shaker, bell and sweep |
| Neon Punch      | `neon-punch`    |    16 | Electro drums, tambourine, clave and laser         |
| Bass            | `bass`          |    12 | Sub, PWM, acid and plucked bass                    |
| Leads & Keys    | `leads-keys`    |    12 | Harp, electric piano, organ, brass and sync lead   |
| Bells & plucks  | `bells-plucks`  |    12 | FM chime, gong, koto and metal tine                |
| Pads & textures | `pads-textures` |    12 | Strings, choir, drone, glass and rain              |

Each count shows how many sounds are ready. **Load bank** needs a complete
bank. It replaces the 16 pads, clears unused slots, keeps the MIDI channel
and starts at note 36. Undo recalls the previous pads and mapping together.
If you linked only part of a bank, select any linked sound and press **To pad**.
For a chromatic instrument, choose **Keys** for that pad. Root and cents are
editable pitch estimates. In pads mode, notes 40 and 41 are the closed and
open hats in both kits. Each cuts the previous hat short.

**Preview** plays just the edited pad at its root outside the transport.
Sequence a note in PX-24XXL to hear the selected audio strip, effects and master.
Muting that strip silences the sampler in the mix and WAV export. Song files and
remote commands never receive local filenames, file handles or PCM.

An embedded desk can pass a user-selected `FileList` to
`await desk.project.sampler.library.link(files)`. Another host can supply its
own mappings with `new MidiSampler(new SampleLibrary(banks))`. Read the
catalog without mounting the UI through `@waterfallmusic/sdk/legowelt`.
The library decodes matched sounds serially with a 64 MiB limit. Clearing
the library releases its cache. Loaded pads and their bounded undo history
keep their own copies.

Import `@waterfallmusic/sdk/sample-shelf` to register `<sample-shelf>` in a
Lit host. Bind `.library` and a one-based `.pad` number. The `.onBank(id)`
and `.onSound(pad, id, slot)` callbacks let the host own mapping and undo.

Run these WaterfallScript submissions separately after linking the packs.

```js
sample_banks();
bank_sounds({ bank: "dust-circuit" });
load_bank({ bank: "dust-circuit" });
load_sound({ bank: "bass", slot: 1, pad: 16 });
pad_source({ pad: 16 });
step(10, 1, { note: 36, velocity: 104, gate: 80 });
```

To test the real banks locally, set `WATERFALLMUSIC_LEGOWELT` to the absolute
path of the unpacked packs when running `npm run test:sdk:studio -- --browser`.
This optional test needs all 80 WAVs. It opens the folder picker, renders
each slot, checks the hats and prints a WAV before and after routing to a muted strip.
The normal test suite uses generated impulses.

## Shape notes with MIDI Effects

Select a channel in MIDI Mixer and open MIDI Effects. After transpose and velocity scaling, its rack can filter a note range, bend the velocity response, adjust note length or shift timing in milliseconds. Bypass leaves the settings in place. The rack runs before the channel device chain. MIDI Monitor, armed MIDI outputs, both note receivers, gate inputs and WAV export read that same event stream.

## Route a channel

**MIDI To** shows the instruments listening to a channel. Choose WF-33 or Sampler to move its input from the indicated channel. Choose a velocity gate to drive another instrument from the same notes. Choose Remove beside a connected gate to disconnect it. A count beside the first destination indicates additional listeners. Select the strip number to see all listeners. Each receiver has one input channel. The Routing view in MIDI Mixer shows sources, processing and listeners together.

Select the channel in MIDI Mixer and open a generator. In the standard panel, Enable uses that generator on the selected channel. Layer steps includes its PX-24XXL notes. Export .mid saves the generator preview on that channel before processing.

Songs store the sampler’s MIDI input alongside the instrument routing. Opening an older file without that field leaves the local sampler input in place. External MIDI requires a separate connection and explicit channel selection.

## Write a part in Millrace

Select a channel in MIDI Mixer, then open Millrace from Apps. The mixer window stays out of view while Millrace is in front. Choose MIDI Mixer again to change channels, adjust routing or control playback. Millrace follows the song position.

Choose Chords for triads, or Bass, Melody or Arpeggio for a single line. The chord guide stays silent for single lines. Choose Phrase only to use the part, or Phrase + steps to keep the pattern underneath it. Steps only restores the original pattern. Opening the editor and trying patches leaves the current source in place. Export .mid saves just the phrase.

Choose a key, mode and octave. Close folds triads into a common register, Root uses root position and Open lifts the third an octave. Each chord covers a share of the host loop. Short loops use up to one chord per step. Alt switches to a second editable chord in that position. Main returns to the original.

- Tap a numbered step to force an attack or a rest. Auto steps clears these edits. Density adds attacks. Offbeat shifts them between eighth notes on the loop grid. Accent follows that grid and emphasizes the start of each chord. Gate ends each note by the next attack or chord boundary. The last dial controls strum, chord-tone preference or arpeggio direction.
- Hold the spans to protect through variations and dial edits. Vary regenerates the unlocked parts under the same chords. New end also changes the last chord and leaves the rest untouched. Release all restores the current dial settings across the loop. Resizing the host loop redistributes the spans.
- Store B copies take A. Edit A and press Go to B to compare. Go to A brings back your changes. Store replaces the other take. Undo reverses one edit on the current side, including a patch change or Reset. Consecutive adjustments to the same dial count as one edit. Exchanging takes clears Undo. Songs save both takes and the selected side.

## MIDI channel chains

Select a strip in MIDI Mixer and choose Add effect. Transpose, Note range, Velocity, Note length and Timing run from top to bottom on the channel’s incoming notes. Transposing a note before a range check can change whether it passes. Drag a device by its handle or use the move buttons. Bypass keeps its place. Removing it keeps its settings on that channel for the next insertion.

Mint shows incoming note velocity and amber shows velocity sent by the score after channel processing. Both use 0–127 and hold short peaks for about 155 ms. The input indicator also responds to enabled controller activity. Controller messages still follow their bindings. Opening the mixer never connects a port or enables MIDI through.

Audio To sends instrument audio through the chosen audio strip's inserts, fader, sends and mute. Each MIDI channel starts on the same numbered source strip. The Instrument choice keeps the original strip per receiver, as when importing older songs. Multiple channels can share one strip. Output selection leaves note channel numbers, external MIDI sends and clip inputs alone. Song files save channel devices and audio destinations.

```ts
sequence.editChain(1, { add: "pitch" });
sequence.editChain(1, { set: { semitones: 7 } });
project.routeAudio(1, "Bells");
```

### Device programs and routing

Select a channel and add an installed device from the rack. Choose a program to replace its settings, or Reset to restore its starting values. Programs belong to that channel. Some panels let you draw a sequence or store a memory directly. Open **Advanced values** to inspect their encoded numbers.

The channel score collects notes after MIDI Effects. MIDI processors see that score in rack order. Instruments receive the final score. Their audio joins any local receiver on the same channel. An audio processor acts on the sound accumulated above it. Put a sound source above an audio processor. A free-running sampler can follow the transport with no MIDI notes. Use Bypass or channel mute to silence it.

Timed controller changes repeat with the pattern. For an armed MIDI 1.0 output, slide uses CC 74, pressure uses channel pressure and pitch curves use a two-semitone bend range. Overlapping gestures share the channel. The last attack has priority until it ends. An external receiver must support those messages.

## Map a PX-24XXL lane

Select a channel in MIDI Mixer and open PX-24XXL. Press Map A, then touch a compatible instrument dial.
Click the destination name to search instead. Mapping keeps the dial value and its existing
routes. Escape or a channel change cancels an unfinished assignment.

Use A–D or SC beside the destination to edit its shared modulation. Check Layer to
apply those connections to the step values on this lane. Leave it clear to play
the original steps. Other channels keep their own assignments and Layer switches.
If two channels write the same dial, the higher enabled channel wins.

Switching PAN•FORD, WF-33, WF-2080 or Leaky Pipe on leaves the mix intact.
If a part is silent, check its Mixer mute, fader, solo and returns.

## KEYBINDINGZ

Choose MIDI in the device list and click Connect MIDI. The keyboard, gamepads and already saved assignments work without granting MIDI access. Use a supported browser on a secure origin or localhost if the browser restricts local file access. A device appears in the left column with an inferred icon. Change the icon or disable that input in its panel. Icons and the mapping between browser port IDs and logical slots are saved locally. Reconnecting to the same port restores the same slot. A browser assigning a new ID requires a new binding.

Use Learn for a physical control or select a message from the numbered bank. Test previews the same response without invoking a command or moving the project. Choose Absolute for position, Hold for a temporary offset or Adjust for continuous travel. The same choices are available for gamepad controls. A signed destination chooses forward or reverse. Trigger threshold applies to buttons and velocity-sensitive notes. A command fires once until the input drops below the reset threshold.

```text
Web MIDI input → MidiInputs → normalized source and level ┐
Gamepad sample → slot calibration → source and level      ├→ Devices → Router → ControllerHost
Keyboard → source and level                               ┘       ↳ Learn / Test / saved routes

PX-24XXL → MIDI FX → channel chain ┬→ MIDI Monitor and armed MIDI outputs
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
| `@waterfallmusic/sdk/project`                                      | `MusicProject`, `Px24XXL`, `tune`, `receive`, `frame`, `describe`                                                          |
| `@waterfallmusic/sdk/transport`                                    | `MusicTransport`, `renderSong`, `exportSong`                                                                               |
| `@waterfallmusic/sdk/clips`                                        | `mountClips`, `download`                                                                                                   |
| `@waterfallmusic/sdk/clip-transport`                               | `createClipDeck`, `wave`                                                                                                   |
| `@waterfallmusic/sdk/desktop`                                      | `DuetDesktop`, the window host shared by the two examples                                                                  |
| `@waterfallmusic/sdk/ui`                                           | Workstation windows, orb and channel controls                                                                              |
| `@waterfallmusic/sdk/editors`, `/monitor`, `/midi-mixer`, `/panel` | Reusable Lit panels                                                                                                        |
| `@waterfallmusic/sdk/midi-effects`, `/midi-effects-panel`          | MIDI note transforms and their editor                                                                                      |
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
receive("Wf33", 2);
channel(2, { volume: 96 });
step(2, 1);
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

| Area           | Tools following `music_`                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Clock          | `get_status`, `set_clock`, `transport`, `cue`, `repeat`, `set_tuning`                            |
| Score          | `get_track`, `set_track`, `set_step`, `launch_pattern`, `set_pattern`, `set_lane`, `set_effects` |
| MIDI and audio | `get_channels`, `set_channel`, `get_inputs`, `set_input`, `modulate`                             |
| KEYBINDINGZ    | `find_dials`, `set_dial`, `find_commands`, `bindings`, `edit_bindings`                           |
| Library        | `sample_banks`, `bank_sounds`, `load_bank`, `load_sound`, `pad_source`                           |
| Pads           | `sampler_bank`, `route_sampler`, `edit_pad`, `sampler_history`                                   |
| Clips          | `clips`, `mix_clip`, `clip_eq`, `eq_presets`, `apply_eq`, `tune_eq`, `clip_history`              |
| Desk           | `list_apps`, `set_app`, `script_reference`, `run_script`                                         |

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
sequence.selectChannel(3);
sequence.setStep(3, 1, { velocity: 100 });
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
