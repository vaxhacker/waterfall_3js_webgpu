# Ten tours in 104 shots

[Open WaterfallSim](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Build a tour](../GUIDE.md#build-a-tour) · [All tours and scenes](../CATALOG.md)

## Last Call at the Pier

[Open the two-minute tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=8f8yet). Start with the windows across the canal. At 30 seconds the camera is inside the club. Around 58 seconds, watch the light in the mirror ball become the lamp on the pier. The horn and kick take turns marking the same 128 BPM pulse.

| [Sodium Over the Cut](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=15feknb) | [No Clocks Downstairs](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1qvypt9) | [The Pier Keeps Time](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=194wlaf) |
| --- | --- | --- |
| ![Amber spillway between wet brick walls at night](studio-33/canal.webp) | ![Mirror ball against the red fall above a black and white dance floor](studio-33/club.webp) | ![A lighthouse sweeps a dark harbor above the falls](studio-33/pier.webp) |

### Try the match cut

1. Open **Tours → Edit tour**. Pause the tour and select clip **04**. Drag the time ruler from **00:55** to **01:01**. Watch the mirror ball line up with the lighthouse in the main view and the editor. The settings stay on the selected clip during the drag.
2. Release to hold the shot. Press **Escape** during a drag to return to the original frame. A drag during playback resumes at the new time. A click starts playback at that spot.
3. Select clip **04** again. The camera, match points and exit timing are editable. Try an earlier handoff, then drag across the cut again.
4. Give your edit a new name and **Save**. Use **JSON → Download JSON** to take the custom settings to another browser.

![At 00:58 the Tour Editor monitor shows the lighthouse shining through the mirror ball. The orange playhead sits inside the striped transition after clip 04.](studio-33/scrub.webp)

While you drag, the picture follows the shot clocks and sound goes quiet. Tossed stones, wakes, live microphone input and already playing notes have their own histories. A seek starts a fresh simulation at the selected point. Sound stays off until you enable it.

## Nine more to try

The pictures below are first frames of scenes from the tours rendered by the simulator at 640 × 360. Tour cameras, light and sound can change on each visit. Some tours include lightning and flashing effects.

| | | |
| --- | --- | --- |
| [![Threads of liquid silver gather over a black ledge](studio-33/silver.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1oy1g1n) | [![Two-color rock and a cyan falls printed in halftone dots](studio-33/halftone.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=zfnuhg) | [![Scarlet macaws pass the stone rings at the falls](studio-33/macaws.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=59vohy) |
| **[One Heat](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1oy1g1n)** · Follow silver into the forge. Watch the hammer for the first beat of the bar. | **[Please Stand By](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=zfnuhg)** · The rock and water trade inks as the key changes. | **[Under New Management](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=59vohy)** · Give the empty pool half a minute. Look for the first vine. |
| [![A single red droplet in a white valley](studio-33/ice.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=iin7nc) | [![Two rainbows over a sandstone arch](studio-33/arches.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1afco73) | [![A lamp on a small boat among blue mantas](studio-33/mantas.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=4eiz8h) |
| **[Between Two Seconds](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=iin7nc)** · Follow one drop from ice to red glass. | **[The Weather Takes a Bow](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1afco73)** · Count two beats from the flash to the thunder. | **[Everything Under the Boat](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=4eiz8h)** · Keep your eye on the boat as three mantas pass beneath it. |
| [![A striped planet over the pillars of a temple](studio-33/ceiling.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=udcpr) | [![Factory floodgates light up a deep blue whirlpool](studio-33/overtime.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1y78px1) | [![Palms against a red sun in bright comic print](studio-33/holiday.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=bin093) |
| **[A House Without a Roof](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=udcpr)** · Find the moon and its shadow on the striped planet. | **[The Water Clocks In](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1y78px1)** · The gate starts closed. The first flood and the band arrive together. | **[Colourfast](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=bin093)** · Start on one red stitch. End on a sun that jumps with the beat. |

## Listening check

We rendered all ten tours in Chrome through both audio decks at the written pace, including the loop back to the start. All 104 transitions carried signal. The highest peak was −8.25 dBFS. Last Call at the Pier peaked at −8.47 dBFS, with no change larger than 6 dB between the steady passages on either side of its eight cuts.

One of the 104 transitions exceeded that 6 dB threshold. In [Between Two Seconds](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=iin7nc), the drum stops when the drop freezes. The level falls by 6.47 dB into the breath and glass note. That change is part of the [written cut](../../src/sim/zero-tour.ts#L804-L809). These are offline measurements. They do not test real-time playback under GPU load.

## What changed under the editor

- **Opening the library.** The catalog now loads the settings that differ from each base scene and expands them when needed. Two runs of an isolated Node import of the same 513 scenes and 76 tours took 860–888 ms before and 552–560 ms after. Retained heap after garbage collection fell from about 100 MiB to 69 MiB. This measures the catalog alone. Browser startup also includes assets, pipelines and the first frame.
- **Saving edits.** The 104 new shots took 15,534,710 characters as expanded JSON. The same ten browser saves used 51,263 characters, with matching settings after reopening. The compact form follows the installed version of each base scene. Keep a JSON download when you want a full snapshot of a custom shot.
- **Existing work.** All 465 earlier scenes and 447 stops from the previous 66 tours produced the same settings in both catalogs. The editor still reads older browser saves. Unknown entries stay in storage when you save a different tour.
