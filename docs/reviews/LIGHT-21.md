# Place a light, cut a seal, bend the image

[Play](https://thewaterfall.co/) · [Control guide](../GUIDE.md) · [All app windows](../STUDIO-MAP.md) · [Build checks](../release/STUDIO-CHECKLIST.md)

| What to change | Open in Apps | First move |
| --- | --- | --- |
| A wash of light behind the fall | [Beamz](#beamz) | Select Glacier. Move the powered lamp across the fall. |
| The stonework beside the pool | [ALT4R](#alt4r) | Turn on Stone altar and pick Moon arch. |
| The shape of the entire picture | [SCENE.EXE](#sceneexe) | Pick Glass rosette and drag across the preview. |
| Just the fractal field | [JUL1A FRACTER](#jul1a-fracter) | Pick Peacock tail. Drag the preview to center a detail. |

Opening a window leaves the shot alone. **Selecting a program changes that device immediately.** The two video devices can run together. Each has its own power control.

## Beamz

![Blue strip behind the fall, the beam footprint and the selected lamp’s position controls](../studio/beamz-21.webp)

**Key**, **Fill** and **Rim** select a lamp for editing. Move **Power** above zero to light it. In the plan view, drag its position and use the height control for elevation. Drag across the waterfall itself to aim the fixture. Press Home to aim at the center. The scene and the instrument share the coordinates. Switch lamps and the first one stays where you put it.

For a backlit curtain, start with **Glacier**, then change the strip length and the amount of light coming through the water. For a broken fixture, see the [circuit controls](../LIGHTS-AND-MOTION.md). Leave the strip in place and change the fault. The moving Sun and Moon follow **Orrery**. Their scattered shafts have separate amounts here. At new moon the lunar shaft has no light to scatter.

![Lighting comparison on the same fall. A warm point, cyan and magenta rim, blue backlight and cool tubes change the spray, bank and reflection.](../studio/beam-study-21.webp)

In reading order the pairs are unlit and Window light, Blue hour and Night swim, Glacier and Cool white, Amber wash and Service light. First compare the rim of the spray, then the reflection below it. The dark sky makes the individual lamps easier to see.

## ALT4R

![A malachite Moon arch and gold leaf with a glowing lotus cut into the tablet](../studio/altar-21.webp)

Open **Design** and browse the seven examples. Pick **Sun forge** for a bronze gate with a solar wheel, or **Moonwell** for a crescent and star above a dark obsidian tablet. Choosing a design changes the stonework and lighting together in one edit. The **Stone altar** switch and modulation routes stay as you set them. Keep the switch off to work in preview, then turn it on to place the altar in the shallows.

Drag the model or use the arrow keys to see the carving from either side. Hold Shift for larger turns. **Centre** or Enter faces the altar toward you. **Inspect** brings the seal closer. Press it again to see the whole structure. These controls leave the scene camera alone.

For the finish above, choose **Moon arch**, **Malachite** and **Lotus**, raise **Gold leaf** to 100% and turn **Glow hue** to 179°. The design reads **Custom** as you make your own combination. Only the form changes the mesh.

Lower **Altar glow** to zero to see the grooves in the stone. You can still change the sigil, its size and its line width. **Light sigil** restores the glow to 1×. Try the six colour swatches, then fine-tune the hue, edge light and pulse. A pulse depth of zero keeps the light steady.

## SCENE.EXE

![Glass rosette over a waterfall in the live SCENE.EXE monitor](../studio/scene-exe-21.webp)

Try any of eight programs, or select Tunnel, Kaleidoscope, Copper bars or Liquid glass and adjust the mix yourself. Drag horizontally for scale, vertically for phase speed. To keep the foreground legible, open **Demoscene mix by material** and reduce its contribution there. **FX** bypasses the device while retaining the edits and routes.

## JUL1A FRACTER

![Peacock tail with equation, framing, contour, light, refraction and surface controls](../studio/fracter-21.webp)

Try one of ten programs. Move **Real** and **Imaginary** to change the Julia constant. Drag the image to move around the complex plane. The pan takes zoom and rotation into account. Adjust **Orbit light** and **Refraction** separately to choose where color and bending appear. **Orbit** bypasses the field. The **Surface** texture has independent controls so a scene can keep its subtle ridges.

![Same camera and time showing neither device, SCENE.EXE, JUL1A FRACTER, then both](../studio/fractal-layers-21.webp)

The two upper frames show the original and SCENE.EXE. The lower frames show the orbit alone and both devices together. An active window uses the existing video monitor at up to 640 × 360 and 24 updates per second. When the monitor has no live feed, the labeled study uses a fixed Hidden Sanctuary picture. It shows the selected mapping without changing the scene or running a second simulation.

## How the controls were checked

| Check | Result |
| --- | --- |
| Lighting | Search reached each of the 78 controls. The 384 × 216 comparison with the new Moon effect at zero matched 168 reference readbacks. At 512 × 288, Night swim and Glacier changed 31,983 and 69,902 pixels from the unlit reference. |
| ALT4R | 184 readbacks matched the earlier build across six altar scenes and one with the altar off. Changing individual controls at 512 × 288 affected 5,542 to 62,771 pixels. |
| Video devices | 37 runs with one view and one simulation time. Bypassing either matched the other device alone. Bypassing both and setting both mixes to zero each matched the original bytes. |
| Material isolation | At 320 × 180, removing the sheet contribution changed 10,670 pixels. Removing the lens changed 35,882. Changing folds moved 48,070. Surface detail alone moved 892. The threshold was more than one RGB code value. |
| Layout | Video controls fit widths from 245 to 900 CSS pixels in Chrome. At 900 pixels the panels were 457 and 623 pixels tall. At 390 they scrolled vertically at 707 and 1,219 pixels. |
| Input response | At 320 × 180 the original synchronous Peacock tail study took 34.83 ms at the median. The first interactive 96 × 54 draft took 1.31 ms, followed by cancelable slices of about 3 ms. Editing gold leaf on ALT4R went from 15.25 ms to below 0.1 ms at the median over 18 edits. |

These are separate Chromium component measurements and software WebGPU reference renders. The drawing figures cover JavaScript callback time. Frame presentation and physical phone or desktop GPU performance still need hardware measurements.
