# Input

Press **O** or choose **Apps → Input** to connect, test and process audio. **Source** chooses the signal. **Input chain** shapes it. Use **Apps → [Sens0R](SENSOR.md)** to turn the signal into movement.

## Test a microphone

1. Mute generated playback in Mixer. Open **Input → Source → Mic or loopback**. Keep **System default** or press **List inputs** and choose your microphone.
2. Press **Test mic**, allow microphone access and speak. The test feeds the meters. Any connected source keeps driving Sens0R and Glue.
3. Open **Input chain** and compare **Incoming** with **After chain**. RMS shows average strength in dBFS. Peak holds the highest reading since the last reset or source change. Press **Peak ↺** to clear both peaks. **Reduction** shows how many dB the compressor takes off. Device edits also affect the connected source.
4. Return to **Source**. **Use this mic** replaces the live input and activates saved mappings. **Stop test**, **Escape**, folding or closing Input releases an unused test mic.

To skip the test, choose **Connect mic**. Connecting a mic mutes generated playback. **Disconnect** releases the mic and keeps the settings and mappings. Resume playback separately in Mixer.

## Share a playing tab

1. Choose **Source → Tab audio**. Open **Spotify Web Player** or **YouTube** from there, or use another tab that’s already playing.
2. Return to Input and press **Share tab audio**. In the browser picker, select the playing tab, enable **Share tab audio** and choose **Share**. Opening a player alone doesn’t share it.
3. Check **Incoming**. Sound continues in the original tab. WaterfallSim immediately closes the video track. Choose **Disconnect** or stop sharing in the browser to finish.

Tab audio depends on browser support and permission to share the content. Protected tracks may be silent. For permitted audio from a desktop app, use **Mic or loopback → List inputs** if your system or audio interface provides a loopback device. Select it and press **Connect mic**.

## Input chain

**01 EQ** comes first. Choose **Kick focus** to emphasize a beat or **Speech** for a voice. Use **Low cut** to remove rumble and **Bass**, **Mid** and **Treble** to shape the sound. Expand **Advanced EQ** for all eight bands, filter shapes and stereo curves. Both views edit the same EQ. Solo isolates a band for analysis. Escape ends it.

**02 Compressor** controls peaks on a mic or shared tab. Try **Even voice**, then adjust Threshold and Ratio while watching Reduction. Match the level with Makeup. Open **Advanced compressor** for Attack, Release and Knee. Switch either device off to compare without losing the settings. Presets apply as soon as you select them.

The scene remembers the EQ, compressor and **Sens0R → Input response** settings. You can edit them directly or recall a preset. LFOs, sidechains, macros and controller assignments cannot move these controls. When opening an older scene, WaterfallSim keeps the saved values and drops connections that tried to move them. Connections from Sens0R to the rest of the scene still work.

**After chain** measures the signal before Sens0R applies its own cuts, trim and timing. Mixer output skips compression. Water bypasses both devices. The Input preset library saves only EQ and compression. Recalling an older Input preset leaves the current sensor settings alone.

## Sources and privacy

- For **Mixer output**, start playback in Mixer and press **Connect Mix** in Input. It follows generated sound before Master Glue.
- Open **Sens0R → Water pickup** or **Contacts** and press **Connect Water** to replace the current source with simulated water. Use **Water pickup** for continuous flow and **Contacts** for impact sensitivity.
- A failed replacement keeps the previous live source. Folding or closing Input cancels a pending request and leaves a live connection running.
- External input audio never enters speakers or recordings through the simulator. Scenes and links remember settings and routes. Device choices and permissions stay local.

## Map a mic to spray

Connect the mic and open **Sens0R → Matrix**. Press **Choose reading** if the choices are folded. Select **Input → Mic level**, press **Map Mic level** and click **Spray** in Explorer. Speak and adjust the signed amount on the row to change how far the spray moves. Choose **×** to remove that connection.

The first reading follows the whole source. With other inputs it becomes **Tab level**, **Mixer level** or **Water mix**. Disconnect the source and **Input** disappears from the choices. A saved **Full input** row waits for the next connection.

## Shape the response

In **Sens0R → Input response**, **Level** shows how loud the signal is after the input chain, filtering and trim. Use **Sensitivity** to raise **Input trim** for quiet sounds or raise **Noise floor** to ignore background noise. Set how quickly movement starts and settles in **Envelope**. Use **Frequency and dynamics** to focus on a range of pitches or adapt to loudness changes.

Choose a **Response preset** to change how Sens0R follows the sound. The picture and existing mappings stay as they are. To move the suggested controls, press **Map controls**. Presets with a matching look also offer **Map and change picture**. You can undo each step separately.

**Undo** and **Redo** follow the editable scene or A/B side in each window. Recalling a scene or link never reconnects a source.
