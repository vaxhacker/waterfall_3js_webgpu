# Playing the picture and the sound

[Open WaterfallSim](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Scene controls](MACROS.md) · [Final review queue](SCENE-FINAL.md) · [Studio map](../STUDIO-MAP.md)

## Try a short performance

1. Open [Hidden Sanctuary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43). Press **L** and turn on **Audio** on Master. Press **K** for Macros.
2. Ease **Discharge** up to 68% and pull **Shred** back to 38%. Listen as you move **Canopy distance** under Music. The effect of that last fader is audible with the camera still.
3. Open **Macro preset**. The little bars are the positions you will get, left to right, with a gap before Music. Hover to compare them. Selecting a name moves the faders immediately. **+** saves the current positions under your own name for that scene. Your assignments, names and ranges stay in place.

[![Scene and Music controls open over Hidden Sanctuary](../../renders/Scene-macros.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43)

![Macro presets with the fader position for each control](../studio/macro-picker-25.png)

The 465 scenes have eight starting combinations each. The extra 1,407 Music faders across 458 scenes depend on which sounds a scene actually uses. These combinations come from the existing scene mappings. The [final listening and picture review](SCENE-FINAL.md) has a separate entry for every scene. Automated coverage alone cannot close one.

## Follow the sound

Select **Falls** in the top row. Scroll down past the instrument to the horizontal strip. **Source** controls the generator. **Mute** silences the direct sound and both sends. **Solo** lets you listen to a playing channel in isolation. Set pan and send A to Echo or B to Reverb here. Opening the instrument under **Apps** brings up the same channel, with the same effects in the same order.

![Mixer with Falls selected and the two return channels beside Master](../studio/mixer-25.png)

To find where a sound goes quiet, follow the two small peak indicators from the instrument through the channel and the inserts. The fader meter shows the resulting output. Double-click a device header to fold the controls while you listen. Folded headers keep their own meters. A fully hidden meter stops reading until it comes back into view. **Add effect → Equalizer** opens the spectrum editor.

| Pick a source | Shape its space |
| --- | --- |
| ![APOLLO radio console](../studio/apollo-25.png) | ![BLKH0LE singularity](../studio/inverse-25.png) |
| **APOLLO** feeds Recording. Leave room between calls to hear the tail. | Drag the **BLKH0LE** core, then try Gravity or Freeze. [Radio check](../audio/BLKH0LE.md#radio-check) |
| ![Field Recorder deck](../studio/field-25.png) | ![Digital reverb](../studio/verb-25.png) |
| **Field Recorder** shows the playback head, tape motion and level. | **Reverb** is available on Return B and as a channel insert. Use a shared send when several voices should sit in the same space. |

## Move from shot to shot

Choose a show in **Tours**, then **Edit tour**, or open **Apps → Tour Editor**. Select a shot and drag its right edge. The straight section holds the picture and the stripes show the transition into the next one. Grab the grip to reorder. The gold marker inspects draft timing. The red marker follows the live sequence when it matches the draft. Edits stay in the working copy until you save.

![Tour Editor with the selected cue and timing strip](../studio/timeline-25.png)

To explore just one change, use **A/B Mix**. Pull the two markers above the existing fader close together. Choose Ping-pong and raise **Time per pass** to slow the crossing. The separate delay holds each end. [Mix two scenes by hand](../GUIDE.md#mix-two-scenes-by-hand)

| Move the object | See the result |
| --- | --- |
| ![Orrery dial](../studio/orbits-25.png) | **Orrery** places the celestial bodies. **SKYYB0X1000** orients the background. **Beamz** places lamps around the waterfall. |
| ![Liquid Love blend graphic](../studio/blend-25.png) | In **Liquid Love**, drag the blend and compare the film on the pool. |
| ![JUL1A FRACTER display](../studio/julia-25.png) | In **JUL1A**, drag the fractal itself. Watch the controls follow the drawing. |

## What changed with SCENE.EXE over Mixer

![SCENE.EXE over Mixer in Hidden Sanctuary with a Tunnel preview](../studio/stack-25.png)

Both windows used to blur the moving canvas separately. At 1440 × 900 and 21 pixels of blur, the shared WebGPU layer now samples a 137 × 86 image for the glass. A rounded mask confines it to the windows. The scene, capture, probe and live effect previews keep their own resolution. Very clear glass and small blurs keep the browser path. A completely covered preview disconnects until exposed again.

### Browser measurements

Chrome 154 on Linux, six logical CPUs for the background test. The picture above is a real WebGPU scene paused for the screenshot. The timing tests below isolate different parts of the cost.

| Test | Earlier | Updated |
| --- | ---: | ---: |
| SCENE.EXE scale, median milliseconds per edit | 3.8 | 1.9 |
| Mixer strips updated by that edit | 25 | 0 |
| Falls dry fader, median milliseconds | 3.5 | 1.9 |
| Falls EQ trim, median milliseconds | 4.5 | 2.6 |
| Mixer icon, layout passes per second during playback in both stacking orders | 50–54 | 0 |
| SCENE.EXE over Mixer, frames per second in two runs per path | 14.71 and 15.15 | 20.27 and 21.28 |

- The edit study used 31 warm edits per case with the real Lit controls and the terrain renderer omitted. Changes to a modulated audio control still have to reach the relevant strip. Some audio-only samples cost a few tenths of a millisecond more. The SCENE.EXE preview matched all 334 reference frames pixel for pixel.
- The icon trace compared the same seven evolving bars. Animating the height and position of each rectangle forced layout. The bars now use fixed geometry and a moving clip.
- In a second study with the shared background already in place, the same lab ran 30 Hz updates with audio and a wind route. With SCENE.EXE in front, the main thread used 287 → 175 milliseconds per second. With Mixer in front it used 303 → 207. This isolated the interface by marking the shared layer ready without drawing the scene. During 30 window moves the number of observers created fell from 6,720 to 180. An exposed meter kept its cadence. The quiet, visible route case was noisy. A longer reverse-order run measured 104 → 101 milliseconds per second.
- The blur comparison alternated native, shared, shared, native on one page with Chrome software rendering, a moving canvas, active Web Audio and a reference texture for the live displays. Each pass sampled 50 frames after warmup. The test also checks the brightness profile at a hard edge, the outside pixels, resize and subscription counts in both orders. Run `npm run play -- --test --background --window-performance`.
- The header meters produced identical audio samples with monitoring enabled and disabled at 44.1, 48 and 96 kHz. The hidden-tab check simulated page visibility. Run `npm run play -- --test --background --audio`.

**Hardware check still open.** The complete waterfall ran on software WebGPU at several seconds per frame. That was useful for pixel and interaction checks. A reliable frame-rate comparison on a discrete GPU, integrated laptop and phone still needs measurements on those devices at the same camera, resolution, sound level and settings.
