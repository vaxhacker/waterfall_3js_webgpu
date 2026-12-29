# WaterfallMusic

A local consumer of the public Core and Studio packages. Run `npm run test:sdk:studio -- --browser --keep` from the repository root. Open `local/waterfallmusic.html` in the reported consumer directory. The page contains its own CSS, UI, controller library and synth. It starts silent. The Studio archive must resolve every import through its export map.

## First pass

1. Open Steps. Choose a track and a send channel. Match the WF-33 input to that channel. Select a step and press Add note or draw velocities across the bars. A velocity of zero is a rest.
2. Open MIDI Mixer. Select one of the 16 part keys, then choose Volume, Pan, Expression or Program. Drag the LCD faders or move the wheel vertically. Shift gives finer travel. Arrow keys, Page Up, Page Down, Home and End work on the wheel. Double-click it to restore the selected parameter's default.
3. Open WF-33 to edit the original instrument. Choose a sound and open Modulation to assign A, B, C, D or SC. SC reads combined dry samples from Track 2, before its fader and EQ.
4. Choose Print WF-33 to Track 1. Play and stop from the desktop. Open Mixer to edit the printed audio and export a stereo WAV. Print again after changing the pattern or instrument. An imported file must be cleared before printing over it.

The example holds a single pattern in memory and renders one WF-33 input at a time. The step editor has 16 tracks, a shared length of 1–24 sixteenths, tempo, velocity, gate and two track effects. The 16 MIDI strips belong to one internal destination. Audio stays on the two-track desk. This preview has no external MIDI output, live MIDI recording, project storage or full simulator effects rack.

## KEYBINDINGZ

Choose MIDI in the device list and click Connect MIDI. The keyboard, gamepads and already saved assignments work without granting MIDI access. Use a supported browser on a secure origin or localhost if the browser restricts local file access. A device appears in the left column with an inferred icon. Change the icon or disable that input in its panel. Icons and the mapping between browser port IDs and logical slots are saved locally. Reconnecting to the same port restores the same slot. A browser assigning a new ID requires a new binding.

Use Learn for a physical control or select a message from the numbered bank. Test previews the same response without invoking a command or moving the project. Choose Absolute for position, Hold for a temporary offset or Adjust for continuous travel. The same choices are available for gamepad controls. A signed destination chooses forward or reverse. Trigger threshold applies to buttons and velocity-sensitive notes. A command fires once until the input drops below the reset threshold.

```text
Web MIDI input → MidiInputs → normalized source and level ┐
Gamepad sample → slot calibration → source and level      ├→ Devices → Router → ControllerHost
Keyboard → source and level                               ┘       ↳ Learn / Test / saved routes

StepSequence → track FX → channel messages → WF-33 → PCM → Track 1 → EQ → audio mix → WAV
                                              ↑
                                  Track 2 dry audio → SC
```

The Web MIDI adapter requests input only, with SysEx disabled. It handles note velocities, note-offs, CC, program changes, polyphonic and channel pressure, both halves of the pitch wheel and Start, Continue and Stop. Transport commands use the first channel address for the slot. The input adapter ignores timing clock, active sensing and SysEx. No permission request runs at startup. Releasing an input on unplug drops its hold immediately and keeps the last absolute setting. Saving a gamepad program leaves MIDI bindings intact.

## Use from another application

The main entry imports the example's modules and installs them in Studio Desktop. The reusable model and render paths have no dependency on that desktop. Import `StepSequence` from `./sequence.js`, `Wf33Receiver` from `./receiver.js`, or the Lit elements in `./midi-mixer.js` and `./editors.js`. A standalone host passes its sequence as the element's `.sequence` property. The instrument and step editor also accept `.receiver` and `.print`. Closing a view removes its listeners and leaves the project intact.

| Module                                           | Public interface                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `@waterfallsim/sdk/input`                        | `midiSource`, `midiKinds`, `validSource`, `sourceLabel`, gamepad sampling and keyboard helpers                             |
| `@waterfallsim/studio/controls/midi-input`       | `midiSamples(port, bytes)`, `MidiInputs`, `midiIcon(name)`, `midiIcons`                                                    |
| `@waterfallsim/studio/controls/devices`          | `new Devices(host)`, `describe()`, `editBindings(batch,revision)`, `program(port)`, `setProgram`, `test`, `midi`           |
| `@waterfallsim/studio/controls/input-dispatcher` | `connectControllers(devices)` returns the disconnect function. It owns focus, polling and release.                         |
| `@waterfallsim/studio/ui/controller-studio`      | `controllerApp(devices)` installs KEYBINDINGZ. The simulator subclasses the same component to supply scene-specific paths. |
| `@waterfallsim/studio/ui/controllers/midi-panel` | Reusable `midiPicture(kind)` and `midiPanel` templates                                                                     |
| `./index.js`                                     | `createMusicControllers(mixer,open,sequence)`, catalog, read, set, invoke and connect                                      |
| `./sequence.js`                                  | `clock`, `setTrack`, `setStep`, `setChannel`, `messages`, `describe`, `change` events                                      |
| `./receiver.js`                                  | `receive`, `tuneA`, `tune`, `connect`, `route`, `describe`, `render(sidechain?)`                                           |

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
