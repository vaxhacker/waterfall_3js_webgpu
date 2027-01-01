# KEYBINDINGZ

Open **Apps → System → KEYBINDINGZ** or press **?** and choose **Edit keyboard and gamepad bindings**. With a gamepad, press and release a button to connect, center the sticks and press **Start**.

## Connect in Chrome

Connect the controller to **the computer running Chrome** by USB or Bluetooth. Open the simulator in a foreground tab, click the scene, then press and release a button. Leave the sticks centered before pressing **Start**. Chrome exposes compatible devices through the [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API). The controller needs no extension. A browser running on a different computer needs that system to see the device too.

If a gamepad is missing, check **Enable gamepads** and try the simulator directly in a secure tab. A frame can have gamepad access disabled. When the display says **Release to arm**, let go of the indicated control. A button already down at connection or refocus cannot trigger a command until released and pressed again.

After connecting or returning to the tab, center each held stick before steering. Rolling it into a different direction keeps the whole stick disarmed until it returns to the dead zone. Other controls stay available.

## Controllers and presets

Select a controller picture on the left to edit its bindings, stick response and feedback. **Gamepad** is the shared layout until you make a change on an individual controller. **+** prepares an offline slot. **−** removes its overrides and returns a connected pad to the shared layout. A slot follows the browser’s controller number. Check the numbers if you reconnect two pads in a different order.

Choose **Dam break** and hold RT (R2 on a DualSense) to surge the flow, spray and mist. Release to return to the scene. Try **Cinematic flight** for slow camera moves, or **Dub scientist** to cut highs with LT and lift Return A with RT. Send a strip to Return A to hear the echo. Turn on Master Tape to add saturation with RT. Every preset is a starting layout. Use **Save as…** to keep an edited copy and load it on another pad. Several players can use different settings at the same time. App shortcuts and PATHFINDER’s pilot bindings stay shared.

**Haptics & sound** shows what the browser exposes on that connection. Vibration scales the motors. Spray, Impacts and Beat adjust individual effects. Beat also needs its switch enabled. Controllers without a browser actuator still work as inputs. Extended DualSense controls use one WebHID connection at a time.

To keep the main mix on your headphones and play short cues elsewhere, choose a connected pad, open **Haptics & sound** and choose **Enable sound cues**. Pick the controller speaker in the browser’s output chooser. The controller must appear as an audio output. **Sound** controls the cues independently of vibration. Choose **Stop cues** to release the output. Device permissions and audio connections are never part of a preset.

## Controller feedback in Explorer

Open **Explorer → Motion → Controller feedback**. With the scene running, raise **Rumble** for the strong motor or **Fine vibration** for the lighter one. A pad with one motor plays the stronger signal. Return both sliders to zero to stop their contribution. Sound can stay off.

Try **SC** on Rumble. Choose **Impact trigger** in Sens0R, give it a positive amount and drop a stone. Use **A**, **B**, **C** or **D** on the same slider for a repeating pulse. A sensor and several oscillators can move the same value. The connections keep working when the windows close.

**Left trigger resistance** and **Right trigger resistance** scale the adaptive trigger response. Set a base of zero and use a positive SC amount to feel resistance only when the signal rises. **Light bar hue** at zero follows the picture. Set it to 120° for green or 240° for blue, then adjust **Light bar brightness**. Recording and loading retain their status colors. These controls need an extended controller connection.

**Speaker cue** plays a short knock when the level rises from zero. Map a trigger to it for separate hits. Enable sound cues on the selected pad first. The speaker and the motors have independent limits.

Save the scene to keep all seven settings and their mappings. Each connected pad uses its own KEYBINDINGZ limits. Loading a scene cannot grant access to hardware, change a speaker or turn on a disabled output. The Haptics mixer send and Rumble share the strong motor. The stronger signal wins.

## Haptics in the mixer

Turn on audio, start a source and raise its **H** dial beside **A** and **B**. Each send starts off. It follows the source inserts, pan, mute, solo and deck crossfade. Turn Dry down to feel the source without hearing its direct signal. The Haptics strip shows the vibration intensity. Its level and mute affect the mixer sends. Spray, impacts and beat cues have separate controls in KEYBINDINGZ.

Select the sticker-covered **Haptics** strip to edit the chain. It starts with the same Equalizer and Limiter as the audio rack. Bands 1 and 2 cut below 45 Hz and above 180 Hz at 48 dB per octave. Change the bands, bypass, reorder or remove either device. Removing both routes sends straight to the fader. **Reset chain** restores the initial devices and settings while keeping the sends and fader. The browser remembers this setup separately from scenes.

The filtered signal drives vibration intensity on each capable controller. The USB haptics option translates it to actuator pulses. The Haptics channel never feeds playback, speaker cues or recordings.

## Pitch and orbit

Hold **D-pad up** or **D-pad down** to tilt the main camera in place. Release to keep the angle. **B / Circle** resets the shot. The right stick still orbits the falls. To put pitch on a stick, assign **Pitch up** and **Pitch down** to its two vertical directions in **Gamepad**. A custom D-pad layout keeps its assignments.

In [PATHFINDER](PATHFINDER.md#pilot-controls), the right stick looks up and down and the D-pad controls zoom. If a DualSense appears with numbered axes, release the triggers and center both sticks so the app can recognize their layout. For an unrecognized layout, use **Learn** for each direction.

## DualSense

Choose **DualSense → Connect DualSense** in KEYBINDINGZ. Pick your DualSense or DualSense Edge in the [WebHID](https://developer.chrome.com/docs/capabilities/hid) prompt. Start with a USB data cable on desktop Chrome. Bluetooth also works with full input and output reports. Release both triggers and lift your fingers from the touchpad. Hold the controller still and level, then choose **Center gyro**.

Your choices stay in this browser. Reconnect after reloading. Stick, button and D-pad controls work independently of WebHID. **Test**, **Learn** and leaving the tab suspend motion and feedback. **Disconnect DualSense**, disabling gamepads or resetting the layout releases the triggers, vibration and light bar.

### Aim and touch

Turn on **Gyro aim** to look up and down, turn and roll. **Sensitivity** scales motion, banking and tilt effects. In PATHFINDER, **Tilt to bank** lets you hold the controller at an angle to keep banking. Leave Gyro aim off to use tilt for effects alone.

| Touchpad | Gesture |
| --- | --- |
| Camera | Drag to pan or spread two fingers to zoom. In flight, drag to strafe and climb. |
| Water | Tap the visible pool for a ripple or trace a trail. Drag to steer the stream while pouring. |
| Effects | Slide right to boost the Master high shelf and up to raise the Return A echo level. Lift to release both controls. |
| Off | Ignore touch input. |

### Triggers and feedback

| Triggers | Action |
| --- | --- |
| Default | Follow the Gamepad layout. With the factory bindings, L2 zooms out and R2 zooms in. Resistance increases near the zoom limits. |
| Photo | Half-press R2 to hold a shot. Release to cancel or pull through the stop to save one Quick PNG. Release before the next shot. |
| Pour | Pull R2 to start a stream. Half travel uses the scene’s flow and speed. Pull farther to add pressure and resistance. |
| Tools | Press L2 or R2 through the stop to select the previous or next tool. |
| Speed | Hold L2 to slow movement or R2 to boost. |

PATHFINDER keeps its pilot trigger bindings during flight. Choose **Light**, **Medium**, **Firm** or **Off** for resistance. The triggers respond to opposing currents near water and stiffen near the pool bed or the surface during a dive. **Vibration** sets the strength of stone impacts and spray near the falling water. Turn on **Pulse on the beat** for a rhythmic pulse from the mixer or the simulation clock.

The **Scene light bar** follows the most common color in a small sample of the picture. It changes to amber while loading, green briefly when ready, and red when recording. Lightning can flash it white when reduced motion is off. Turn the light bar off independently of vibration.

### USB haptics

Standard vibration works through the controller connection. For finer feedback, connect by USB, choose **Enable USB haptics** and select the controller’s audio output if asked. This experimental mode needs a browser that can direct Web Audio to a specific device and a controller output with exactly four channels. Some systems expose only a stereo device or hide its name. In that case, or over Bluetooth, keep using standard vibration.

The controller receives separate short pulses for stone strikes, spray and beats on [channels 3 and 4](https://github.com/libsdl-org/SDL/issues/9197). The other two channels stay silent on this output. Your mix and recordings stay on their existing paths. **Vibration** controls the strength. **Stop USB haptics** returns to standard vibration. Reconnect and opt in again after a reload or disconnect.

### Effects and recording

Set **Gyro effect** to Filter, Distortion or Reverb. Tilt right to raise the value and left to lower it. Center the controller to release the effect. Filter adjusts the high shelf on Master. Distortion controls saturation when Tape is active on Master. Reverb adjusts the Return B level. To hear either return, send a strip to it first. A gesture leaves your sends, bypass buttons and rack order alone.

Choose **Record**, perform an effect or move a Hold control, then choose **Stop**. **Play** repeats it once. A live gesture takes priority on the same dial. A take lasts up to 60 seconds and stays in memory until replaced, cleared, reset or reloaded. It excludes master volume. Use [PATHFINDER](PATHFINDER.md#pilot-controls) to record the camera.

With sound on, **Choose speaker** in the DualSense panel routes the entire existing mix to an available [audio output](https://developer.chrome.com/blog/audiocontext-setsinkid). The controller must appear as an audio device. If the browser cannot switch outputs, try your operating system’s sound settings. **System default** restores normal playback. Speaker routing is separate from WebHID and never requests microphone access.

## Try the mirror

The green LCD strip shows the selected input’s name, percentage and travel. The rows beside it belong to that input. Selecting **A** shows the pause threshold. Selecting **R3** brings back three independent slider routes. Selecting a different input leaves the routes you just viewed intact.

Choose **Test**. Push a stick, squeeze a trigger or click a control on the drawing. The bright caps follow your hands. A gold ring marks the input being edited. **Follow** selects the last control used on the current layout. Selecting one yourself keeps its outputs in view while you play the others.

Try **R3**, the right stick click. Hold it until the three meters settle, then release. Spray rises fastest and Mist lingers longest. With no controller connected, hold the R3 cap on the drawing or move **Test level** and choose **Release**. Test shows the signal at every output while blocking camera movement, commands and slider changes. **End test** resumes control of the scene. Folding or closing the window where you began Test does the same.

During a [PATHFINDER flight](PATHFINDER.md#pilot-controls), the mirror follows your hands. Select RT to see **PATHFINDER · Climb** with the default pilot layout. The rows show the scene outputs for RT. They stay idle while you fly. Choose **Test** to try those settings safely. Release the buttons and center the sticks before returning to flight.

In WaterfallScript, enter `embed("KEYBINDINGZ")` to see the same signals and edit the same layout in a panel. Both views share Test mode.

![The standard controller with three independent outputs on R3](studio/bindings-gamepad.png)

## Playtest the controller

Open **Achievements → Playtesting** and search for **controller**. You can earn the first two on the drawing.

| Achievement | What to try |
| --- | --- |
| Bench Press | In Test, hold R3 until Spray, Mist and Bloom all respond. The scene stays put. |
| Custom Fit | On the drawing select a button, add or change an output and save it. |
| Coordinated Turn | End Test, then move the left and right sticks together to fly and turn. |
| Spring Return | Hold R3 on a real gamepad, let go and watch the three sliders ease back. |
| Trim Tab | Set a slider output to Adjust. Use the gamepad to change the setting and check that it stays changed. |

R3 uses the default layout in these examples. One control driving three different Hold sliders with release will also work.

## Make a trigger do three things

1. Select **RT** on the drawing. Its default output is **Zoom in**. You can also use **+ Learn** and squeeze a trigger, move a stick or press a key. Escape cancels listening.
2. Choose **+ Add output**. Select **Increase Spray**. Set **Hold**, **55%**, **Early**, **140 ms** attack and **720 ms** release. Choose **Add output**.
3. Add **Decrease Mist density** at **40%** with **S-curve**, **230 ms** attack and **1270 ms** release. Each output has its own meter. In Test, move the level to 68% and wait for the meters to settle. Zoom receives 68%, Spray receives about 49% and Mist receives about 30% in the opposite direction. In Hidden Sanctuary this takes Mist to its lower limit.
4. End Test and squeeze RT. The sliders follow the trigger, then return to their current scene values. The **Saved** reading shows the editable value and **Live** shows what the simulation sees. Choose an output and use the location link to open the slider in its own panel.

![A single trigger controlling zoom, spray and mist](studio/bindings-trigger.png)

**Amount** sets the maximum change. For a slider in **Hold**, 25% means one quarter of its travel from the current position, clamped at either end. Logarithmic dials follow the scale on the dial. Opposite Hold signals cancel. Direct routes to the children of a macro add to that macro’s moving position.

**Adjust** keeps the change. At 100% speed and full input, a slider travels its numeric range in three seconds. Adjust uses the same scene or A/B side as a manual edit. The simulator combines simultaneous edits into one update per frame. Motion uses the strongest input for each direction.

**Attack** and **Release** set the time to travel from zero to full input and back. Try a short attack and a long release to soften a digital button. The response curve is applied to that moving signal.

| Curve | Half input | Feel |
| --- | --- | --- |
| Linear | 50% | Even travel |
| Early | 75% | More response near the start |
| Late | 25% | Precise control near the start |
| S-curve | 50% | Gentle ends and a fast middle |
| Gate | 100% | Off below halfway, fully on at halfway |

![Editing the curve and timing of a slider route](studio/bindings-slider.png)

## Check a command threshold

**Fire at** sets the shaped level that triggers a command. A command fires once, then rearms below 55% of its threshold. For example, a command set to 80% rearms below 44%. Keyboard repeat works for Single step.

Select **A / Cross**, edit **Pause / resume**, choose **Late**, set **Fire at** to **72%** and save. In **Test**, raise **Test level** to 84%, then 88%. The Late curve squares the input, so those two levels become about 71% and 77%. Only the second crosses the threshold. The graph shows the command switching on while the simulation keeps its current play state. Choose **Release** to rearm it.

![An 88% test input crosses the 72% threshold after the Late curve](studio/bindings-graph.png)

## Manage routes

Choose **All routes** to filter the current layout by input or destination. Select a row or a control on the drawing to see its outputs. Choose any output to edit it, **Save** to keep a change or **Unbind** to remove only that output. **Change input** moves the whole group. Review the listed conflicts before replacing any existing group. **Reset** asks before restoring both layouts, gamepad enablement and the dead zone.

## Standard layout

| Input | Effect |
| --- | --- |
| Left stick | Fly forward or back and strafe |
| Right stick | Orbit the falls |
| LT / RT | Zoom out / in |
| LB / RB | Descend / rise |
| L3 | Hold to boost flight speed |
| R3 | Hold for Spray, Mist and Bloom |
| A / Cross | Pause or resume |
| B / Circle | Reset the camera |
| X / Square | Freeze and orbit |
| Y / Triangle | Hide or show the controls |
| D-pad up / down | Pitch up / down in place |
| D-pad left / right | Previous / next scene |
| Start | Open KEYBINDINGZ |

With one output, the graph plots the response from zero to full input. The dot follows the actual output through attack and release.

A standard stick keeps its angle through the radial **Dead zone**. Increase the dead zone if a stick drifts. A control held while connecting or regaining focus must return to neutral before it takes effect. Clear **Enable gamepads** to use the keyboard alone.

The picture follows the browser’s standard gamepad layout. Pads without a standard mapping have a separate bank of numbered buttons and axes. Use **+ Learn** for these. Connected standard pads initially share the Gamepad layout. Select an individual pad to override it. Unplugging cuts the held inputs from that pad immediately, even when their release times are long. Other controllers and the keyboard can keep moving.

## Keyboard

Choose **Keyboard** to edit a key just like a gamepad button. Use **+ Learn** for keys missing from the drawing. You can bind printable keys, Space, Shift, the arrows, Shift+C, Shift+M, Shift+P and Shift+R. Bindings use the character produced by the current keyboard layout. Browser commands, typing, Tab, Escape and **?** keep their usual roles. Tour navigation, the Probe and focused controls keep their own keys. Click the waterfall to return keyboard focus there.

![Keyboard mirror showing two keys held together](studio/bindings-keyboard.png)

### App shortcuts

Select a key or gamepad control, choose **App shortcuts**, then choose an action. **+ Learn** also works here. For example, assign **H** to **Next cue** and **A / Cross** to **Previous cue**. In Tour Editor, focus a button or the timeline and try them. The name field still accepts text. On the waterfall, H still shows or hides controls and A still pauses playback with the default scene layout.

One input can run one action per app. The editor shows the existing assignment and any scene outputs. Choose **Remove** before reassigning it. Space, Shift alone and arrow keys stay available for native controls and navigation. Gamepad shortcuts fire once at 55% and rearm below 30%. After a focus change release the control first. **Test** lights the assigned row at the trigger point without running it.

App shortcuts start empty. They live in this browser alongside the scene layout. Reset clears them. Editing a scene route or installing a scene profile leaves them alone.

### Which control receives a press?

- **Learn** listens first. Escape cancels it. Tab or moving into a field leaves Learn. A Shift press is learned on release so you can still play a chord.
- **Temporary controls** get the next chance in this order — drag, connection mapping, volume panel, then title preview. Among two active drags, the newest gets the first chance to handle Escape.
- **Focus** goes from the innermost control out through its app. An app can take a key for its own controls or history. Text entry, selected text, native picker keys and slider navigation stay with the browser. Space activates a button reached by Tab. An open dialog or library keeps shortcuts away from the scene.
- **Test** reads assignable inputs, including unbound keys, without firing their outputs. During flight, Test and Learn in KEYBINDINGZZZZZ suspend steering. The PATHFINDER Pad page also lets you try pilot keys safely. Press Escape to cancel pilot learning, then again to leave Pad.
- **Flight, Probe and tours** take their own keys before a scene binding. For example, R records in flight and T holds a tour. An unclaimed arrow on the waterfall checks your binding before browsing scenes.
- **Release** reaches the controls even if an app takes the keyup. Moving focus releases the previous control’s keyboard holds. Leaving the page releases both the keyboard and gamepad. Center sticks and release buttons before using them again.

## Local preferences

Bindings work with the app closed. The layout and dead zone stay in this browser, separately from scenes and recordings. Earlier single-output layouts load automatically. Existing slider bindings retain full-speed Adjust. No controller name is saved. If storage is unavailable, the editor reports session-only changes. If gamepad access is unavailable, try opening the simulator directly over HTTPS or localhost. Keyboard controls keep working.

If the editor reports **Unreadable layout**, your saved controls stay untouched. Edits work for this session. To replace that layout and save again, select **Reset** and confirm **Restore defaults**. This resets both the keyboard and gamepad.

## Scripting a controller

Try `help("controllers")` in [WaterfallScript](WATERFALLSCRIPT.md#keyboard-and-gamepads) or `get_bindings` in [WebMCP](WEBMCP.md#keyboard-and-gamepads). Both use the same local profile as this window. For a hands-free preview of R3, run `showBinding("pad:b11", 68)` and then `showBinding("pad:b11", null)` to end Test.

## Reusing the controls

The window [owns selection and Test](../packages/waterfall-core/src/ui/bindings-studio.ts). The drawing, rows and editor are independent Lit elements. None polls a device or writes to storage.

| Element | Pass in | Listen for |
| --- | --- | --- |
| [`input-mirror`](../packages/waterfall-core/src/ui/input-mirror.ts) | `layout` (gamepad or keyboard), `selected`, a fresh `levels` map of source ID to 0–1 | `mirror-input` with a source and phase of press, release or select |
| [`binding-outputs`](../packages/waterfall-core/src/ui/binding-outputs.ts) | A group of `rows` with a link, envelope and output signal, the input level, optional saved and live settings | `edit-output` with the row index |
| [`binding-editor`](../packages/waterfall-core/src/ui/binding-editor.ts) | Routes, index (−1 for a new output), input level, saved and live settings | `save-binding`, `remove-binding` or `cancel-binding` |
| [`signal-plot`](../packages/waterfall-core/src/ui/signal-plot.ts) | A response function from 0–1 to 0–1, label and optional live input and output | Read-only |

The [meter](../packages/waterfall-core/src/ui/signal-meter.ts) and [slider search and value readout](../packages/waterfall-core/src/ui/route-fields.ts) show the selected input and each of its outputs.

Controller descriptors live in `packages/waterfall-core/src/controls/controllers/*.json`. Register new descriptors before the generic fallback in `catalog.ts`. Match strings choose legends and artwork. Motor support comes from the live actuator. Presets in `presets.ts` use ordinary routes, response settings and feedback values. The Lit elements in `packages/waterfall-core/src/ui/controllers/` emit edits without holding hardware handles.

## Adding an adapter

The [router](../packages/waterfall-core/src/controls/bindings.ts) takes a source ID and a level from zero to one. Send zero on release. Split a signed axis into two channels and release the previous direction when it crosses the center. Each connection has its own threshold or envelope. Motion, Hold and Adjust advance on display time, including while paused. The [temporary frame](../packages/waterfall-core/src/controls/control-frame.ts) applies Hold before scene modulation and keeps it out of saved settings.

The [adapters](../packages/waterfall-core/src/controls/devices.ts) own device reads and learning. [Channel names](../packages/waterfall-core/src/controls/input-names.ts) provide labels and validate saved IDs. A future MIDI adapter can use its own namespace, normalize note velocity and continuous controller values, and release only its own channels on disconnect. This version requests no MIDI access.
