# PATHFINDER

Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) and choose **Apps → Video → PATHFINDER**. Drag the title bar to put the instruments beside the waterfall. Choose **Fly** to take the camera. **Off** releases it to the simulator.

![The pilot instruments beside the live waterfall](studio/pathfinder-1440.jpg)

The green lines show the scene’s terrain from above. North is up. The orange arrow follows your camera and the gold line traces your flight.

## Record a path

1. Line up your starting view. Press **REC**, **R** or **Back** on the controller.
2. Fly the shot. Fold the window with the minus button, **H** or **Y** on the controller. The title bar shows **REC** and the camera stays under your control.
3. Press **Stop**, **R** or **Back** again. The recording also finishes when you close the window or reach five minutes.
4. Press **Play** to fly the recorded path once. **Stop** ends playback early. To change the shot, fly it again.

Each scene has **one path** in this browser. Finishing a new recording replaces that scene’s previous path. Playback follows your timing, including pauses, turns, bank and field of view. The water, weather and sound continue live. To make a movie, start the simulator’s [video recorder](GUIDE.md#catch-the-splash) and play the path.

## Playtest a flight

In **Achievements → Playtesting**, search for **PATHFINDER**. You can earn three medals in one take. Fly for at least one second and steer while the window is folded. Stop and wait for **Path saved** to earn **Flight Recorder** and **Clear View**. Press **Play** and let the flight run to the end for **Second Pass**.

## Pilot controls

While you fly, the pilot layout takes over the controller. **Test** and **Learn** in [KEYBINDINGZ](CONTROLLERS.md) can still read your inputs without steering or starting a recording. When you leave Test or close the Apps menu, center the sticks and release held buttons before flying again.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move | W A S D | Left stick |
| Look left and right, pitch up and down | Arrows | Right stick |
| Descend / climb | Q / E | LT / RT |
| Bank | Z / X | LB / RB |
| Zoom in / out | = / − | D-pad up / down |
| Precision | Hold Shift | Hold left stick click |
| Start / finish recording | R | Back |
| Play / stop playback | Space | A |
| Stop / brake | B | B |
| Fold / expand | H | Y |
| Pilot controls | C | Start |

With a [connected DualSense](CONTROLLERS.md#dualsense), enable **Gyro aim** for fine pitch, yaw and roll. **Tilt to bank in PATHFINDER** uses your angle from level for banking. You can use this with the right stick while Gyro aim is off. The Camera touchpad pans and pinches to zoom. Pilot bindings keep control of the triggers throughout the flight.

The sticks show your movement, aim and lift inputs as you fly. Playback repeats those inputs on the panel while the camera follows the recorded frames. Paths saved before stick recording still play with centered sticks.

Touch **Fly** on a phone to show the move and look sticks. Use **+** and **−** to climb and descend.

Choose **Pad** to test sticks without moving the camera. Select an action, press **Learn** and move the new stick or press a button. Assigning an occupied input swaps the two actions. The response curve, dead zone, inertia and inverted look settings save automatically for PATHFINDER. Choose **Fly** to resume.

![Gamepad input and response curve in the same window](studio/pathfinder-controls.jpg)

## Scene playback and tours

For **Connecting Flight**, record a path in each of two scenes. Put them next to each other in Tour Editor, choose **Soft morph** and let the transition finish with both recordings in control.

Open a scene with a saved path and the camera follows it, even with PATHFINDER closed. Standalone playback loops from the last frame straight to the first. For a seamless loop, finish where you started. Drag, zoom or move with the normal camera controls to take over for this visit. The **Play** button inside PATHFINDER still previews a recording once.

The **Tour Editor** marks recorded scenes on the Camera row. Select one to see the recorded length and how it fits the hold. A saved path takes priority over that stop’s camera move. A scene without a local recording uses its original move. Sharing the tour keeps the original camera settings in the file. Recordings stay in the browser that made them.

![The Camera row and inspector mark scenes using PATHFINDER](studio/pathfinder-tour-editor.jpg)

The tour’s playhead sets the camera time. A six-second recording on a ten-second hold plays for six seconds, then holds the last frame for four. A shorter hold ends the shot early. Pause, resume and scrub use that same clock.

When a morph begins, the outgoing camera stays at the frame you reached, even if you pressed **Next** early. The incoming scene starts at its first recorded frame. The transition blends the two views while water and weather continue in their own scenes. Each new visit starts the path again, including the first stop of a follow-up tour.
