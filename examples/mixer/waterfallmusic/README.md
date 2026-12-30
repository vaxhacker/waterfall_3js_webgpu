# WaterfallMusic

A local consumer of the public Core and Studio packages. Run `npm run test:sdk:studio -- --browser --keep` from the repository root. Open `local/waterfallmusic.html` in the reported consumer directory. The page contains its own CSS, UI, controller library and synth. It starts silent. The Studio archive must resolve every import through its export map.

## First session

1. A new song opens on 16 empty channels in MIDI Mixer. On channel 1 choose **Instrument → WF-33** and **Audio To → Audio 06**. Open PX-24M, send track 1 to channel 1 and add a note. A velocity of zero is a rest.
2. Press Play on the bottom toolbar. Playback, tempo, swing, loop, position, tuning and mix export stay available when you switch apps or close MIDI Mixer. Open MIDI Monitor for a read-only view of the outgoing notes. Edit notes in the step sequencer.
3. Select the channel number in MIDI Mixer. **Audio 06 · Audio FX** opens the receiving strip in Audio Mixer. Add an EQ there. Move the MIDI channel's Audio To setting to Audio 03. The instrument moves and the EQ stays on Audio 06.
4. **Instrument** adds instruments to the MIDI channel. For WF-33 and Sampler, choose the connected instrument again to remove it or select it elsewhere to move it. Each listens on one channel at a time. Clocked Studio instruments keep their own tuning and use notes as gates. A source without a MIDI assignment stays silent in a new song.
5. **Audio Mixer** has 31 numbered strips, two returns and a master. Each strip starts empty. An incoming signal goes through that strip’s tone controls, inserts, fader and sends. The input label shows the feeding channel. Select the strip to see its instruments. If two instruments share the strip, both pass through its effects.
6. Clips can import two local recordings. Assign their outputs independently under Audio Mixer → Print audio. Only loaded recordings feed the chosen strips. While stopped, use Preview clips in Clips to hear just those tracks. Export WAV in Clips renders those tracks. Print WF-33 to Track 1 creates an optional take for audition. Printing preserves imported files and the global mix never doubles the live instrument with that take. Track 2 also supplies the dry WF-33 sidechain.
7. Choose **Instrument → Sampler** on channel 10. Open Sampler and load a short recording onto pad 1. Send note 36 from PX-24M track 10 to play it. Use Audio To to give the sampler its own audio effects or share a strip with another part.
8. Song Files saves JSON with tracks, automation, instrument settings, channel routing, tuning and loop state. Choose a file to inspect it before loading. Revert swaps the current and previous song. Clips, sampler buffers and pad settings, device choices and controller bindings stay on the local desk. Bring the media along separately when moving between computers.
9. Use Export WAV on the bottom toolbar for the whole mix. Playback follows the device clock. With looping enabled, a longer recording extends the cycle to a whole number of patterns. Short clips wait for the next cycle. Export renders one pass through the same mixer.

With a recording longer than the PX-24M pattern, Sync repeats the two automation lanes on the same downbeat as the MIDI notes. Switch Sync off to let a lane run across that boundary or restart it with Reset. The MIDI row still follows its scheduled notes. Read `sequence.patternTime(seconds)` for the score position. `transport.position` follows the entire recording.

The public Studio method `FallsAudio.playbackWindow(start, end)` schedules both speaker and stream output in device seconds after resume. Leave out the end to keep playing. Global Stop also ends a pad audition, including one started outside the panel with `project.sampler.audition(pad)`. Use `preview(pad)` to get the buffer without opening an audio device.

The shared Swing control ranges from 0 to 50 percent. Sixteenths alternate long and short. At eight steps per beat each half follows that same pulse. Triplets stay straight. Older songs can still load their PX-24 patterns. Legacy per-track swing never changes the transport.

The sequencer stores one pattern of 1–24 sixteenths, shared length and tempo, per-step note, velocity and gate, track transpose and velocity scaling. Songs are saved explicitly. MIDI input supplies controller bindings. Live note recording and multi-pattern arrangements are outside this build.

## Send PX-24M to hardware

Open **Apps → MIDI Mixer → MIDI OUT**. Choose **Connect MIDI output**, pick a dedicated port, then arm just the numbered channels you want. Press Play on the bottom toolbar. The audio mixer and its WAV export continue to use the local instruments. A hardware return needs its own audio recording.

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
Sequence a note in PX-24M to hear the selected audio strip, effects and master.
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

## Shape a track with MIDI Effects

Choose the source track in MIDI Effects. After transpose and velocity scaling, its rack can filter a note range, bend the velocity response, adjust note length or shift timing in milliseconds. Bypass leaves the settings in place. The rack runs before tracks join a MIDI channel, so a shared destination can receive different articulations. MIDI Monitor, armed MIDI outputs, both note receivers, gate inputs and WAV export read that same event stream.

## Route a channel

Every numbered strip has its own I/O controls. In MIDI Mixer, a new channel has **No Input**, **Monitor Auto**, **Instrument None** and **MIDI To** set to **No Output**. A PX track can still feed the strip using its Send control. Choose a channel in **MIDI To** to send the processed notes through a second channel. Several channels can play the same instrument this way.

Solo the receiving channel to hear all its inputs. Solo a sender to hear only its notes through the receiving channels. Mute still silences a send. When **MIDI To** and the receiving strip’s **Post FX** input select the same connection, the monitored input plays once through the receiver’s track effects. Other senders and separate Pre FX taps remain independent.

Use **Instrument** to load a receiver on the channel. **Audio To** now chooses the audio strip for the instrument. Removing the last instrument restores the previous MIDI destination. Select **No Output** to clear that destination. To layer a PX track on another channel, use **MIDI From → Layer PX after track FX** on the second strip. Choose Remove in that menu to undo the layer. Its original send stays in place.

**Instrument** shows the devices listening to a channel. Choose WF-33 or Sampler to move its input from the indicated channel. Choose a velocity gate to drive another instrument from the same notes. Choose Remove beside a connected receiver or gate to disconnect it. Rack instruments can be bypassed or removed in the chain. A count beside the first destination indicates additional listeners. Select the strip number to see all listeners. Each receiver has one input channel. Several tracks may send to the same channel.

The generator window shows its track, the send channel, instrument and current output. Changing Send affects that track only. Changing MIDI To or Audio To affects every track on the displayed channel. Enable selects the generator for that track. Layer steps keeps its original sequence playing alongside it. Export .mid saves the generator preview on the chosen channel before track and channel processing.

Songs store the sampler’s MIDI input alongside the instrument routing. Opening an older file without that field keeps an existing sampler assignment or falls back to the old default of channel 10. External MIDI requires a separate connection and explicit channel selection.

## Listen to a track or a channel

In MIDI Mixer, use **MIDI From** on the receiving strip. Choose a PX track or MIDI channel, then select **Pre FX** or **Post FX**. A PX tap reads one track before or after its track effects. Both include transpose and velocity scaling. A channel tap reads all contributions to the channel before or after its MIDI devices. Source channel mute closes the channel’s Post FX tap. The source keeps its own output. New MIDI inputs default to Auto. Choose In to hear the incoming notes immediately.

For example, send PX 1 and PX 2 to CH 1, then add Pitch at +7 to CH 1. On MIDI 03 choose PX 02 and Post FX and set **Monitor In**. MIDI 03 now receives only PX 2, before the +7 shift. Choose CH 1 as the input to hear both tracks with the shift. Choose an instrument on MIDI 03. Its track effects and CH 3 effects process the copy. The first two tracks keep playing. A route that would send notes back to their source is refused even with monitoring off. The warning identifies the loop.

| Monitor  | When the selected input plays                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------- |
| In       | Replaces local playback, including a printed take, even when unarmed.                                                                         |
| Auto     | Replaces the local pattern only while armed and the whole pattern is idle. Rests inside an active pattern stay silent. |
| Off      | Plays the local pattern. An armed input remains available to print.                                                    |
| No Input | Clears the input and its arm. The local pattern stays available.                                                       |

**Arm** here enables internal capture. It does not grant MIDI OUT access. **Undo** restores one MIDI routing or take edit, including a primary move or layer change, while retaining later mute or level edits.

### Print and inspect notes

Select the channel and expand **MIDI take** below its rack. Choose **Pre FX**, **After Track FX** or **Armed input**, then **Print MIDI**. This captures one pattern as editable, possibly overlapping notes. Pick a note to edit pitch, velocity, onset or duration. **Use take** selects the printed pattern and bypasses the track rack. **Monitor In** lets you hear the input through the track rack while keeping that take. Switch to Auto or Off to hear the selected take again. Channel processing still runs. Turn it off to return to the original. Printing from a channel captures the effects already applied there. Give the destination a neutral chain to avoid applying those effects twice.

When two or more inputs are armed, **Print all armed inputs** captures the same pass for all of them. If a track has a take, has no input notes or exceeds 512 notes, the whole operation stops before it changes the song. Use a single-track print to explicitly replace an existing take. Incoming monitoring accepts up to 512 notes per track and reports excess notes. MIDI takes hold notes and timing. To export a phrase, open **MIDI Monitor**, select a single track or channel and tap, then choose **Export MIDI**. The format 0 file contains notes and tempo at 480 PPQ. It leaves out setup messages, controller curves and per-note expression.

## Route and print audio

**Audio To** on a MIDI channel selects the strip that receives its instrument audio. Choose **No Output** to disconnect the whole channel while keeping its notes and instruments. For a label, edit the name on either mixer. Enter or leaving the field saves the name. Escape discards the edit. Channel numbers and paths stay fixed.

In **Audio Mixer**, each numbered strip has **Audio From**, **Monitor** and **Audio To**. The status above the input shows what feeds the strip. Direct outputs from instruments, recordings and other strips are mixed independently of the monitor controls. Double-check the source’s **Audio To** to move one. Use × in the receiving strip’s signal chain to disconnect an input or return a grouped strip to Main.

For a parallel copy, choose a source strip in **Audio From**. Choose **Pre FX**, **Post FX** or **Post Mixer**. Set **Monitor** to **In** to hear it. This silences the receiving strip’s local clip. **Auto** monitors an armed input when no local clip is assigned. **Off** is the default for new audio inputs. Choosing **No Input** clears that tap. The source keeps its original destination. Two dry paths to Main will sum, so consider a fully wet insert on the receiving strip.

Use **Undo input** for the last instrument or recording move. **Undo strip routing** covers the last group, listen or return mode edit. Feedback paths are disabled. Reset strip restores the mix and keeps the route. New numbered strips start with both sends off.

Set **Audio To** on the source audio strip to Main, another strip or Sends Only. Routing two strips into a third sums their post-mixer signals before that strip's inserts. The original direct paths to Main close. Mute or lower the group to hear the effect. Solo the group to include its upstream strips. Solo one feeder to keep its path through the group. Each receiving strip also retains its other inputs. Use an empty strip for a dedicated submix.

Choose a send mode independently for returns A and B. The choice applies to every strip feeding that return. Existing songs use **Legacy**, after pan but before Dry, with mute closing the send. **Pre** uses the insert output before pan, mute and Dry. **Post** follows pan, mute and Dry. A return with no active effect stays silent to avoid adding a dry copy. Enable Echo, Reverb or an insert that changes the signal before auditioning a send. **Sends Only** removes the direct path but leaves the send levels and tap points intact.

Under **Audio Mixer → Print audio**, choose Main for the mastered mix with returns or a strip for its stereo sum. **Pre FX** reads the input, **Post FX** reads the inserts before pan and **Post Mixer** includes pan, Dry and mute. A strip print excludes separate return outputs. Choose WAV file for a stereo 48 kHz, 16-bit file. To audition a print in Clips, stop playback and choose an empty slot. A preview copy stays outside the running mix and the song JSON. An occupied clip is protected. A print covers one pattern and trims longer tails. Choose Export WAV on the bottom toolbar for the whole song.

New saves use version 3. They preserve empty instrument inputs, names, both recording outputs, MIDI and audio routes, listening taps, takes and send modes. Older builds cannot read version 3. Loading a version 1 or 2 song retains its original source connections, including the legacy instrument output where used. Save a separate copy if an older build still needs the original. MIDI hardware permissions, audio buffers and clip prints stay local.

## MIDI channel chains

Select a strip in MIDI Mixer and choose Add effect. Transpose, Note range, Velocity, Note length and Timing run from top to bottom after the source tracks meet. Transposing a note before a range check can change whether it passes. Drag a device by its handle or use the move buttons. Bypass keeps its place. Removing it keeps its settings on that channel for the next insertion.

Mint shows incoming note velocity and amber shows velocity sent by the score after channel processing. Both use 0–127 and hold short peaks for about 155 ms. The input indicator also responds to enabled controller activity. Controller messages still follow their bindings. Opening the mixer never connects a port or enables MIDI through.

Audio To preselects the matching numbered audio strip. Until you attach an instrument, that selection sends no sound and creates no source on the receiving strip. Several MIDI channels can share an audio strip. Changing the destination leaves MIDI channels, hardware output grants and clip sends alone.

```ts
sequence.editChain(1, { add: "pitch" });
sequence.editChain(1, { set: { semitones: 7 } });
project.routeAudio(1, "Bells");
```

### Device programs and routing

Select a channel and add an installed device from the rack. Choose a program to replace its settings, or Reset to restore its starting values. Programs belong to that channel. Some panels let you draw a sequence or store a memory directly. Open **Advanced values** to inspect their encoded numbers.

The channel score collects notes after track effects. MIDI processors see that score in rack order. Instruments receive the final score. Their audio joins any local receiver on the same channel. An audio processor acts on the sound accumulated above it. Put a sound source above an audio processor. A free-running sampler can follow the transport with no MIDI notes. Use Bypass or channel mute to silence it.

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
If a part is silent, check MIDI From, Monitor, Instrument, the channel output, and the receiving strip’s mute, fader, solo and output.

## KEYBINDINGZ

Choose MIDI in the device list and click Connect MIDI. The keyboard, gamepads and already saved assignments work without granting MIDI access. Use a supported browser on a secure origin or localhost if the browser restricts local file access. A device appears in the left column with an inferred icon. Change the icon or disable that input in its panel. Icons and the mapping between browser port IDs and logical slots are saved locally. Reconnecting to the same port restores the same slot. A browser assigning a new ID requires a new binding.

Use Learn for a physical control or select a message from the numbered bank. Test previews the same response without invoking a command or moving the project. Choose Absolute for position, Hold for a temporary offset or Adjust for continuous travel. The same choices are available for gamepad controls. A signed destination chooses forward or reverse. Trigger threshold applies to buttons and velocity-sensitive notes. A command fires once until the input drops below the reset threshold.

```text
Web MIDI input → MidiInputs → normalized source and level ┐
Gamepad sample → slot calibration → source and level      ├→ Devices → Router → ControllerHost
Keyboard → source and level                               ┘       ↳ Learn / Test / saved routes

PX-24M → track FX → channel chain ┬→ MIDI Monitor and armed MIDI outputs
                                 └→ WF-33, Sampler or gated source → Audio To ┐
Clips → EQ → Clip outputs ────────────────────────────────────────────────────┴→ Audio Mixer → WAV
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
| `@waterfallmusic/sdk/transport`                                    | `MusicTransport`, `renderSong`, `renderTap`, `exportSong`                                                                  |
| `@waterfallmusic/sdk/clips`                                        | `mountClips`, `download`                                                                                                   |
| `@waterfallmusic/sdk/clip-transport`                               | `createClipDeck`, `wave`                                                                                                   |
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
| Library        | `sample_banks`, `bank_sounds`, `load_bank`, `load_sound`, `pad_source`              |
| Pads           | `sampler_bank`, `route_sampler`, `edit_pad`, `sampler_history`                      |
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
