# Input

Press **O** or choose **Apps → Input** to connect, test and process audio. **Source** chooses the signal. **Input chain** shapes it. Use **Apps → [Sens0R](SENSOR.md)** to turn the signal into movement.

## Check a file

1. In **Source**, choose **Audio file** and press **Test input**. Pick a local song. The test stays silent and leaves existing mappings alone.
2. Compare **Incoming** with **After chain**. RMS shows the average strength in dBFS. Peak holds the highest reading since the last reset or source change. Press **Peak ↺** to clear both peaks. The test keeps running in **Input chain**. Device edits also affect any connected source. **Reduction** shows how many dB the compressor is taking off.
3. Return to **Source** and press **Use this source** to keep the file looping silently. Existing connections and Glue keys can respond immediately. **Stop test** or **Escape** releases an unused candidate. Testing the connected file leaves its playhead running.
4. **Disconnect** releases the source and keeps its settings and mappings.

## Input chain

**01 EQ** comes first. Choose **Kick focus** to emphasize a beat or **Speech** for a voice. Drag a numbered point on the graph to change its frequency and gain. Expand **Edit EQ** for filter shapes, precise values and stereo curves. Solo isolates a band for analysis. Escape ends it.

**02 Compressor** controls peaks on a mic, tab or file. Try **Even voice**, then adjust Threshold and Ratio while watching Reduction. Match the level with Makeup. Switch either device off to compare without losing the settings. Presets apply as soon as you select them.

**After chain** measures the signal before Sens0R applies its own cuts, trim and timing. Mixer output skips compression. Water bypasses both devices. The Input preset library saves only EQ and compression. Recalling an older Input preset leaves the current sensor settings alone.

## Sources and privacy

- **Try example signal** runs a local synthetic rhythm. Tests use a separate detector and never apply a preset. Folding or closing Input ends a temporary test or pending request. A live connection continues until disconnected or stopped by its source.
- **Tab audio** requires a playing browser tab with audio sharing enabled. Video tracks close immediately. Sound continues in the original tab.
- **Mic or loopback** can list available names before connection. Connecting mutes generated playback. To resume playback, release the mic and enable audio in Mixer. A failed replacement keeps the previous live source.
- **Mixer output** follows generated sound before Master Glue. Open **Apps → [Sens0R](SENSOR.md)** to use simulation signals with or without audio. In **Water pickup** or **Contacts**, **Connect Water** replaces the current shared source. Use **Water pickup** for continuous flow and **Contacts** for impact sensitivity.
- A file, device identity and permission stay local. External input audio never enters speakers or recordings through the simulator. Scenes and shared links store settings and routes.

## Map a file to spray

In Sens0R, the first input reading follows the whole source. Its name changes to **File level**, **Mic level**, **Tab level**, **Mixer level** or **Water mix**.

Once a file is connected, open **Sens0R → Matrix**. Press **Choose reading** if the choices are folded. Select **Input**, then **File level**. In the screenshot, check marks identify both selections. Press **Map File level** and click **Spray** in Explorer. Use the signed amount on the row to change how far the spray moves. Choose **×** to remove just that connection.

![Input and File level selected in Sens0R, with Bass, Midrange and Treble available](../studio/sc-input-selected.png)

Disconnect the file and **Input** disappears from the choices in Sens0R. A saved **Full input** row waits for the next connection. See the [screenshots of both states](SENSOR-UX-REVIEW.md#see-when-input-is-selected).

## Shape the response

Open **Sens0R → Input response**. If the input is too quiet, raise **Input trim** there. To ignore background sound, raise **Noise floor**. Select a response preset, review its scope and changes, then press **Apply response**. **Detector only** keeps existing mappings. **Include picture** applies the listed visual changes as well.

**Undo** and **Redo** follow the editable scene or A/B side in each window. Recalling a scene or link never reconnects a source.
