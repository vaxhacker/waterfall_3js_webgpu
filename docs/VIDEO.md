# The video devices

[Play](https://thewaterfall.co/) · [Studio map](STUDIO-MAP.md) · [Picture controls](GUIDE.md#controls)

**To remove the tunnel or mirrored folds**, switch off **FX** in [SCENE.EXE](reviews/LIGHT-21.md#sceneexe). For a complex field of colored lines or glassy refraction, switch off **Orbit** in [JUL1A FRACTER](reviews/LIGHT-21.md#jul1a-fracter). The surface ridges have their own strength control.

**To remove the flying toasters**, open **Apps → Screensavers** and move the power switch to **Off**. The flying objects disappear. Turn it back on and your edits return.

**To clear video damage**, open **Apps → Glitch & Bash** and switch **Distortion** off. For analog distortion or raised lines, switch **Rack** off in **Apps → VideoRack**. For scan lines, blocks or a restricted palette, switch **Filter** off in [PHiLTER](PHILTER.md). Each device remembers its settings.

Opening, folding or closing a window leaves the picture alone. Each device shares its controls with the current scene. A program changes its own part of the scene immediately. Save a [scene file or link](GUIDE.md#save-and-remix) to keep the combination.

## Darkroom

![Darkroom with Plum grove, camera gain meter, stock strength and wet/dry](studio/film-darkroom-19.webp)

Open **Apps → Darkroom** for stills and film. The center monitor follows the scene. With playback paused you can compare the same frame under different settings.

- Pick one of fifteen **Darkroom presets** to recall the print, camera gain and grain together. Try **Fern slide** for foliage, **Silver falls** for black and white, or **Clear base** to start clean.
- Choose **Stock emulation** to change the color response while keeping camera gain and grain. Each of the twelve cartridges shows the same scene colors. [Compare the new rolls](reviews/DARKROOM-19.md).
- Move **Film wet/dry** to blend the whole print. **Stock strength** affects only the stock. Selecting a non-neutral roll at zero strength or a dry mix restores the zeroed control to full.
- **Film** bypasses the stock, contrast, halation and grain. The settings stay available. **Film ISO** and **Exposure** still set camera gain with film off. Use **Lens & bokeh** for shutter, aperture and depth of field.
- **Halation** adds a warm glow around bright highlights. Raise it to see the individual material levels. Raising **Film grain** makes size and color noise visible. Resume playback to see the cadence change.
- These edits are local to the scene. A film preset keeps your material amounts and modulation routes.

## Glitch & Bash

![The live console with the joystick up and right, mixing a split picture over Hidden Sanctuary](media/video-mixer.webp)

1. Choose **Prism edges**. Check that **Distortion** is on. The T-bar moves to 64%.
2. Move the joystick up to separate red and blue, then push right to tear horizontal lines. Use the arrow keys for small changes, Shift with an arrow for a larger one and Home to reset the two axes.
3. Pull the T-bar down to compare with the clean feed. At zero, moving the joystick prepares the next gesture. There is no visible distortion until you bring the bar back up.
4. Try **Loose tracking**, then **Bash image**. This picks a new seed and raises corruption to at least 70%. The seed also drives VHS jitter. Set glitch speed to zero to hold a pattern.
5. In **Apps → PHiLTER** choose **CRT**. Switch **Distortion** off in Glitch & Bash. The display format stays active until you bypass Filter or choose **None** in PHiLTER.

The T-bar and the joystick map directly to three continuous controls. The letters under each axis assign modulation. **Data corruption by material** limits the distortion to selected materials. If you set all the levels to zero, the monitor tells you why the stage is clean.

Choose **Data bus** under the monitor for six more digital effects. **Signal** brings the first eight knobs back. Changing banks leaves the picture alone. Programs recall both banks and show the one to play first.

- **Sorted silk** sorts eight samples at a time by brightness. Turn Block scale to stretch each run.
- **Bad address** flips an address bit to pull pixels from another part of the picture. Bash image moves the faults.
- **Barrel shift** rotates bits inside each colour channel. **Newsprint RAM** combines ordered dithering with short sorted streaks.
- During playback, **Lost keyframe** holds selected tiles across frames. **Motion leak** drags the previous image along an estimate of local motion. **Terminal velocity** combines the digital faults. These are live picture effects. The original data and your saved files stay intact.

## VideoRack

![Rift Valley turns the bright spray of Hidden Sanctuary into ridges of light](media/rift-valley.webp)

Open **Apps → VideoRack** and choose **13 · Rift Valley**. Follow a bright patch of foam as it moves down the falls. RIFT raises the scan lines where the picture is brightest. Turn **Beam lift** to change the height of the peaks and **Scan density** to space the lines closer together or farther apart. Switch RIFT on with any other preset to send that picture through the same scanner.

**Play the feedback.** During playback, press **Hold** on Reprise. It keeps one frame in the loop and raises Loop gain to at least 65%. Turn **Return twist** to rotate that frame over the live water. Press **Hold** again to let new frames in.

**Patch the signal.** Each preset sets the dials and the wiring together. Five coloured leads carry the signal between the six main modules. The gold lead changes one connection. Choose **Liquid Television** and watch just the water bend. Tap **H₂O** to unplug the lead and let the effect reach the rocks. Tap another jack or drag from **Link** to connect it. With a keyboard, focus a jack and press Enter or Space. The footer names the connection.

- **X-col** leaks detail into colour. **Bias** uses brightness to drive the wavefolder. **Loop** sends feedback through the fold and edge circuits.
- **Key** puts the oscillator in bright areas. **Lock** pulls the scan sideways with interference. **H₂O** selects the water. **Ring** multiplies the colour channels by the lattice.
- **Link** or the connected jack restores **Through**. Moving the lead keeps your dial positions.

**Recall** restores the preset’s dials and wiring, keeping your seed, modulation and any nonzero wet/dry level. **Vary** advances the seed. Use **IN** and **OUT** to switch individual modules out and back in. Rack power bypasses everything while keeping your settings. The monitor always shows the stage, including the other apps.

![The first twelve VideoRack presets and four Glitch & Bash programs on Hidden Sanctuary](media/video-performances.webp)

| Performance | Try this |
| --- | --- |
| Broken Broadcast | Turn Receiver’s Sync pull up until the scan lines buckle. Pass Vertical hold through zero to reverse the roll. |
| Circuit Cemetery | Turn Wavefold down and up with Self bias selected. Bright areas change first. |
| Chromatic Aberration | Push Spectra’s Chroma delay, then rotate Burst phase. Watch the boundaries between foam and rock. |
| Infinite Return | During playback, turn Return twist slowly through zero. Lower Loop gain to shorten the tunnel. |
| Liquid Television | Move between Water key and Through, then raise Multipath for a second image. |
| Test Pattern | At full wet/dry, raise Line pairs to tighten the coloured rings. Lower Raster injection to bring back the waterfall. |
| Pirate Station | Move Aerial’s Multipath through zero. Compare the light and dark reflections. |
| Video Alchemy | Change Line pairs to follow the brightness contours with colour bands. |
| Dead Channel | Back off RF snow until you can just recognise the picture. |
| Cathedral of Light | Let highlights linger in Reprise. Turn the module out to clear the memory. |
| Oscilloscope | Lower Line pairs for a wider green trace. The trace comes from the video oscillator. |
| Video Organ | Tap SC under Raster injection and choose an active drum lane in Sens0R. |
| Rift Valley | Lower Scan density, then move Beam lift through its full range to see the foam rise above the rocks. |

Use **A–D** under any of the 16 dials to assign the studio’s shared LFOs. **SC** opens Sens0R for that dial. The rack never starts audio or changes shared oscillator settings.

**Stack the devices.** Glitch & Bash feeds VideoRack. VIDEODUB mixes in the delayed picture before PHiLTER formats it. Try Sorted silk into Infinite Return with CRT last. Packet hold and Vector smear share a digital frame memory. Reprise has its own return. A saved scene remembers the controls and routes. A fresh load starts with clear memories, even with Hold on. Photo exposures render the spatial effects without recording into the live returns.

## Video Router

Open **Video Router** in the Video section of Apps. **Picture** shows the main screen. **Original** shows the camera before film and video effects. **With effects** brings the current look back. Switching between them keeps your settings.

![Video Router with Delay on and the recording following the screen](architecture/video-router/after-700.png)

The five switches control Glitch & Bash, VideoRack, VIDEODUB, PHiLTER and Video Effects. Each slider adjusts the effect beside it. Turning on an effect while watching **Original** also switches the screen to **With effects**. On a fresh scene the two pictures can look alike until you add an effect.

**Recording source** starts at **Same as screen**. Choose **Original** to keep a clean recording while you play with effects on screen. The choice also applies to Instant replay. Recording still starts in the recorder.

### Mix

![Mix with separate screen and preview sources](architecture/video-router/matrix.png)

**Screen** shows the live result. **Preview** shows the picture you can bring in. At 0% preview, changing the preview source leaves the main screen alone. **Cut** swaps the pictures instantly. **Fade** makes the change over two beats at the studio tempo. You can pause and resume a fade.

**Render photo** follows the screen and the Mix fader. A print has no previous frames, so a loop into **With effects** starts from **After filter**. The live returns stay in place while the photo renders.

You can browse scenes and tours while recording. Instant replay keeps its original frame shape when you rotate the screen. The new view fits inside that frame with dark bars where needed.

Leave the fader partway across for a double exposure. Both sources are live in the blend. At the far end they trade roles, so moving the fader back brings the first picture back.

The source menus also let you take the picture after Glitch, Analog, Delay or Filter. A stage with its effects off passes the earlier picture through.

- **Delay input** starts at **After analog**. Changes affect new recordings on the delay tape. Delay, Filter and With effects feed back an earlier frame.
- **Hold** freezes the tape, **Reverse** plays it backward and **Sync** follows the studio tempo.
- **Effects input** starts at **After filter**. Choose **With effects** to feed back the previous processed frame. Choose **After filter** again to end the loop.
- **Bypass** skips all five effects together. Their settings stay in place. Switching effects off, rewinding or resizing can clear frame memories.

### Setups and Remote

**Setups** holds eight snapshots per scene. Select **Store** and a slot to save the current picture, effect settings, routing and tape controls. Occupied slots say **Replace** while storing. **Cancel** or switching tabs leaves the slots alone. Saving keeps any fade or remote recall running. Select a saved slot to recall it. Modulation assignments and recorded images stay out of the snapshots.

In **Remote**, map **Video memory** to an LFO or Sens0R. In **PX24**, choose the same control, set the lane range to 1–2 and glide to zero, then alternate low and high steps. The two setups take turns on the beat. Zero and empty slots play the underlying settings. Turn off the lane to go back to manual switching.

## VIDEODUB

Open **Apps → Video → VIDEODUB** and select **Skip a beat**. Tap 1 repeats the image at the chosen spacing. Tap 2 waits twice as long and Tap 3 waits three times as long. **Sync** follows the music tempo in Орбита. Switch **Sync** off for milliseconds. Raise **Regeneration** to record some of the delayed picture again. **Mirror pool** folds the returns into wedges. To isolate the color timing, choose **Three negatives**. All three tap levels are down and green and blue see older pictures than red.

**Hold** stops recording. **Rev** runs backward in short sections while recording, or loops the recorded tape backward during Hold. Keep the picture moving while the tape fills. Each scene stores up to four seconds at 24 samples per second, with a pixel budget of 320 × 180 per sample. The live picture stays at the render resolution. Only the settings and modulation travel in a link. The tape starts empty.

## LIGHTWRITER and DRYFT

In **Apps → Scene → LIGHTWRITER**, choose **Infinity pool** and drag a numbered point in the front view. Move its Z slider to bring the stroke forward or push it behind the rocks. Turn **Pen speed** to zero and move **Pen position** to scrub the trace. Map the kick drum to **Wave height** with **SC** for a ribbon that jumps on the beat. Try **Molten comet** for sparks along the curve.

In **DRYFT**, open **Particle emitter** under the vat. **Star fountain** launches five-pointed stars. Move the nozzle with the three source controls. Try **Orbit** and reduce Attraction to see the stream escape. Gravity, launch speed, curl and lifetime affect the flight. These lights leave the pool undisturbed.

## Camera movement and slow motion

In **GR1PH4ND → Shake**, choose Handheld or Vibration and set the response of each axis. Raise Impact and replay the entrance for a short jolt. Reduced motion holds the mount steady. **LENS → Motion & streaks** combines blur from local motion between live frames with directional, zoom and spin blur.

Open **Instant replay** with **U**. Enable replay and record a moving scene. Press **U** again and select **Optical flow** at quarter or half speed. The preview estimates movement between frames at up to 384 pixels on its long edge. Fast movement can distort edges. Pause or seek to inspect the original frame. Saved media stays at the original speed.

## TOASTER

A/B mix and Tour Editor share the TOASTER wipe and move controls. Expand **Adjust** for controls such as softness and border color.

- In **Tour Editor**, select the outgoing cue and choose **TOASTER** from the menu above the transition controls. Pick a wipe or move to update the cue. Drag the tour playhead across the exit to see it in the editor monitor. **Undo** restores the previous edit. [Build a tour](GUIDE.md#build-a-tour) covers timing and fades.
- In **A/B mix**, press **TOASTER** above the loop controls. The red **Live** light means your changes go straight to the picture. Choose a wipe, move or layer and drag the A/B fader. Closing the panel leaves the mix running.
- **A/B mix → Settings → Blend → TOASTER** lets you try a wipe or move on an illustration first. Choose **Use in A/B** to go live at the current fader position. The two scenes stay put.

<details>
<summary>See the live fader and A/B preview</summary>

In **Live**, the monitor follows the A/B fader.

![Live TOASTER above the A/B fader](studio/toaster-live.webp)

In **Preview**, drag the slider under the monitor to try the effect. Here the preview shows 63% B while the live picture stays at 37% B.

![Zigzag preview and the unchanged A/B mix](studio/toaster-preview.webp)

</details>

Move the **A/B fader** right toward B or left toward A. Arrow keys move 1% and Shift with an arrow moves 10%. **Home** and **End** go to A and B. **Take to B** or **Take to A** cuts to that scene. **Auto** runs a single move. Set **Length** in seconds or beats. A beat move waits for the next beat. **Stop** or moving the fader cancels it. The A/B loop pattern and tour follow action stay in their respective editors.

**Fade to Black** takes one second and affects the finished picture, including the live stream and recording. Sound continues. Press **Fade back up** to return, even halfway through the fade. The return button also appears outside the desk if you close it while the picture is black.

| Bank | What it does |
| --- | --- |
| Wipes | An edge crosses the picture: 14 kinds from **Dissolve** and **Across** to **Star**, **Heart** and **Clock**. |
| Moves | The pictures themselves move: **Push**, **Slide**, **Squeeze**, **Spin**, **Page peel**, **Tiles**, **Drips** and **Toast**. |
| Layers | B lies over A and stays there. **Luma key** shows only its bright parts, **Chroma key** cuts one color out of it, **Inset** makes it a small picture. A keeps the camera. |

**Layers** have separate **Show layer** and **Hide layer** controls. **Hold base audio** keeps the sound of the base scene even at full overlay. Clear it to crossfade the sound too. New layers start with it on. Older saved layers keep their original sound.

The switch travels with the mix in files and links. An A/B mix without it blends as before. The live blackout belongs to the show and stays out of saved scenes.

## Video effects

Open **Apps → Video effects**, or press **Effects** on the live switcher. These controls belong to the scene and work without a second one. **Strobe** holds each picture for a moment. **Mosaic** and **Paint** flatten it into tiles or steps of light. **Feedback** points a camera at its own monitor, and its zoom, turn and color shape the copies. **Setup**, **Video level**, **Chroma** and **Video hue** are the four knobs of a time base corrector. They take LFOs and the sidechain like any setting. In a mix each scene keeps its own. A large photo has no strobe and no feedback, because it has no picture before it.

## PHiLTER

Use **Apps → PHiLTER → Display format** to see all ten examples with the same framing. Hovering inspects a picture. Selecting changes the stage. The [device guide](PHILTER.md) describes which controls also affect the texture or distortion pass.

**Format** chooses one look. **Filter strength** blends it into the picture. Try high strength first and zoom in on the fine ripples. **Pixel block** sets the size of cells, scan patterns or artifacts. The video filter and camera treatment can run together.

| Format | What to watch for |
| --- | --- |
| JPEG | Hard edges break into blocks. Two low-frequency cosine terms preserve the direction of the edge. Color is shared across a block. |
| GIF | Ordered dither breaks a smooth sky into eight red, eight green and four blue levels. |
| Interlaced | Alternate lines trade places in the field cadence. Look along the lip of the falls. |
| BBS ANSI | Ten 5 × 7 glyphs describe brightness. A 16-color terminal palette supplies ink and paper. |
| CRT | Staggered phosphors and dark rows are easiest to see on bright spray. Adjust raster height separately. |
| Game Boy | Four green tones keep their outlines on a coarse grid. |
| VHS | Fine color detail trails the edge, lines wobble and the bottom of the frame bends. |
| DOS | A 16-color EGA treatment keeps saturated edges and hard transitions. |
| VGA | A 216-color cube and 40 neutral levels fill a low-resolution raster. |
| Halftone | Dark areas grow into an angled pattern of ink dots. |

These are [GPU simulations of display artifacts](../src/gpu/video-filters.wgsl). Choosing JPEG here changes what the camera sees. Use the capture menu to choose the actual file type. The [GPU tests](../tests/video-filters.test.mjs) compare each format across a color chart, different strengths and moving frames.

## Screensavers

![Screen Saver Control showing the program list and the flight controls for the winged toasters](media/screensavers.png)

- **Power** hides all screensaver layers while keeping edits. Switching on from an empty starting point begins **Breakfast flight**.
- **Program collection** filters the list. Choose one of the 18 names to replace the screensaver layers and turn them on. The waterfall, sound, camera and window theme stay as they were.
- **Edit layer** chooses which controls to display. It preserves the other layers. Start with **Star tunnel**, switch the editor to **Glass bubbles** and raise the number of bubbles to combine them.
- **Reset classic** clears the hypercube, screens, bubbles and interference family. **Reset desktop** clears the desktop props and night effects. Use **Off** to hide the whole combination.
- A full scene selected from the scene library can also include a checkered ball, a sky terminal, fish, custom lighting or music. Those are separate scene settings. Search Explorer to find them.

The small screens use the same final camera frame as the stage. Folding the window disconnects the preview. Turning a device off bypasses its effect while leaving the preview available.

## Liminal Spaces

For a swimming pool beneath the fall, try [Riveria with the gallery](reviews/RIVERIA-18.md). The gallery replaces the landscape by default. Set **Gallery landscape** to **1** to keep the surrounding banks or **0** to let cliffs into the room.

![Inside the Flooded lobby, with controls on the pool, lights and fog](media/liminal.png)

Choose **Apps → Liminal Spaces → Gallery preset → Flooded lobby**. Drag **Width** on the image to move the banks of the pool. Pull **Tubes** up and watch reflections stretch down the water. **Haze** changes the visibility of distant pillars.

**Walkthrough** uses the room geometry and light circuits with illustrative water and daylight. Drag it horizontally to look around. With the view focused, use W and S to walk, A and D to turn and 0 to face forward. This inspection leaves your scene camera where you put it. When WebGL 2 is unavailable the window shows the floor plan.

Switch to **Scene camera** to check the real waterfall, terrain, light and reflections. Power hides the gallery and keeps the design. A room preset rebuilds the gallery. A **Tube preset** changes the gallery lights and keeps the structure. Both leave the timing shared with other lights alone.

## Design references

The joystick, monitor and T-bar take cues from live switchers in [Roland’s event video handbook](https://static.roland.com/assets/media/pdf/EventHandbook2009.pdf#page=4) and [the V-440HD manual](https://www.av-projektering.se/av_projektering/pdf/V-440HD_v2_e07.pdf#page=11). The program list, gray panel and original pixel artwork recall [After Dark on early Windows](https://winworldpc.com/product/after-dark/3x).
