# KEYBINDINGZZZZZ

Open **Apps → System → KEYBINDINGZZZZZ** or press **?** and choose **Edit keyboard and gamepad bindings**. With the waterfall in focus, press and release a button to wake a connected gamepad. Release the sticks too. WaterfallSim waits for neutral before accepting a control held during connection or refocus.

## Try the controls

Choose **Test** before checking a new controller. Push the left stick right until the meter reads 50%. The **Left stick →** row lights up beside **Strafe right** while the camera stays still. Use **Edit** to change the last input, including an unbound one. **End test** resumes the bindings. Folding or closing the window also ends testing.

If a stick drifts, increase **Dead zone** until the camera stays still at rest. A standard stick keeps the direction of a diagonal push and reaches full speed at its outer edge. Clear the **Enable** checkbox to switch off gamepad control and keep using the keyboard.

![A half-strength push on the left stick routes to Strafe right](studio/bindings-gamepad.png)

## Standard layout

| Input | Effect |
| --- | --- |
| Left stick | Fly forward or back and strafe |
| Right stick | Orbit the falls |
| LT / RT | Zoom out / in |
| LB / RB | Descend / rise |
| Press left stick | Hold to boost flight speed |
| A / Cross | Pause or resume |
| B / Circle | Reset the camera |
| X / Square | Freeze and orbit |
| Y / Triangle | Hide or show the controls |
| D-pad left / right | Previous / next scene |
| Start | Open KEYBINDINGZZZZZ |

The labels follow the browser's standard layout. Pads without a standard layout start with unassigned, numbered buttons and axes. Use **Learn** for those. Connected standard pads share the standard layout. Other pads share a separate numbered layout. Unplugging one releases its inputs while another controller or the keyboard can keep moving.

## Make a binding

1. Choose **+ Learn** and press a key or gamepad button, or push a stick in one direction. The old assignment appears before anything changes. Escape cancels learning.
2. Pick **Pause / resume** for a command that fires once per press, or **Fly forward** for continuous movement. For a slider, search for **spray** and choose **Increase Spray**. Review the saved and live readings. The location link opens the slider in its own panel.
3. Choose **Bind** or **Replace**. Hold the control to raise the spray. Bind the other direction to **Decrease Spray** to bring it back down. A light push makes a slower adjustment. Each edit goes to the active scene or A/B side, like moving the slider there.
4. Filter by input or destination. Select a row to edit its destination. **Change input** moves the assignment to a new key or button and shows what that would replace. **Unbind** removes one assignment. **Reset** asks before restoring both layouts, gamepad enablement and the dead zone.

![The editor shows the current A button assignment and a proposed increase to Spray, with a link to its panel](studio/bindings-slider.png)

## Keyboard

The keyboard layout accepts printable keys, Space, Shift, the arrow keys and the existing Shift+C, Shift+P and Shift+R shortcuts. Bindings use the character produced by the current keyboard layout. Browser commands, typing, Tab, Escape and **?** keep their usual roles. Tour navigation, the Probe and focused controls keep their own keys. Arrow bindings work over the scene. Click the waterfall to return keyboard focus there.

![Changing the strafe key on a narrow screen](studio/bindings-keyboard.png)

## Local preferences

Bindings work with the app closed. They are saved locally for this browser and site, separately from scenes, links and recordings. When storage is unavailable the editor reports session-only changes. No gamepad name is saved. If access is unavailable, try the simulator directly in a browser with gamepad support, over HTTPS or localhost. Keyboard controls keep working.

## Adding a device

[The router](../src/controls/bindings.ts) takes a source ID and a level from zero to one. Send zero on release. Split a signed axis into two channels and release the previous direction when it crosses the center. Commands use a press threshold and a lower release threshold. Motion and slider adjustments use the level on each display frame, independent of simulation speed.

[The adapters](../src/controls/devices.ts) own device reads, channel names, learning and validation of saved sources. A future MIDI adapter can normalize note velocity or controller values into its own channels and release just those channels on disconnect. This version does not request MIDI access.
