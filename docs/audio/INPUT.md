# Input

Open **Apps → Input** or press **O**. Test and connect audio here. Input shows the settings driven by this source and keeps their assignments when you disconnect. To inspect all of the scene’s sidechains, open **Apps → [Sens0R](SENSOR.md) → Matrix**. **Mixer** owns generated sound and its playback controls.

## Move only the spray

1. In **Source**, choose **Audio file** and press **Test input**. Pick a local song. Watch Incoming, Detector and the small spray preview. For a quiet file, try **Test boost +18 dB**. The boost ends with the test.
2. Press **Use this source** to keep the file looping silently. Existing input targets and Glue keys can respond immediately. **Stop test** or **Escape** releases an unused candidate. A test of the connected file leaves its playhead running.
3. Select **File level**, press **Map File level**, then click the **Spray** slider in Explorer. For a narrower response, select Bass, Midrange or Treble first. The Map button follows your selection. Press Escape to cancel before clicking. Adjust the signed amount beside the slider. A negative amount reverses the movement. The live value includes all automation.
4. Select the Spray row to edit its amount, range, scale or curve. The location link jumps to the original slider. Select **SC** beside the slider to inspect the same route in place.
5. **Disconnect** releases the source and keeps the mappings. An absolute range can still hold an endpoint in silence. Use **×** on a row to remove one mapping. Its amount and range are kept if you reconnect it.

![A looping file with 71% on the envelope and the File level meter. Map File level is ready.](../studio/sc-file.png)

## Sources and privacy

- **Try example signal** runs a local synthetic rhythm. Tests use a separate detector and never apply a preset. Folding or closing Input ends a temporary test or pending request. A live connection continues until disconnected or stopped by its source.
- **Tab audio** requires a playing browser tab with audio sharing enabled. Video tracks close immediately. Sound continues in the original tab.
- **Mic or loopback** can list available names before connection. Connecting mutes generated playback. To resume playback, release the mic and enable audio in Mixer. A failed replacement keeps the previous live source.
- **Mixer output** follows generated sound before Master Glue. Open **Apps → [Sens0R](SENSOR.md)** to use simulation signals with or without audio. In **Water pickup** or **Contacts**, **Connect Water** replaces the current shared source. Use **Water pickup** for continuous flow and **Contacts** for impact sensitivity.
- A file, device identity and permission stay local. External input audio never enters speakers or recordings through the simulator. Scenes and shared links store settings and routes.

## Selected and saved readings

The first reading follows the whole source. Its name changes to **File level**, **Mic level**, **Tab level**, **Mixer level** or **Water mix**.

Once a file is connected, open **Sens0R → Matrix**. Press **Choose reading** if the choices are folded. Select **Input**, then **File level**. In the screenshot, check marks identify both selections. The **Map File level** button names the reading that will drive the next dial you click.

![Input and File level selected in Sens0R, with Bass, Midrange and Treble available](../studio/sc-input-selected.png)

Disconnect the file and **Input** disappears from the choices in Sens0R. A saved **Full input** row waits for the next connection. See the [screenshots of both states](SENSOR-UX-REVIEW.md#see-when-input-is-selected).

## Shape the response

Incoming measures raw level with a resettable peak. External audio passes through **Input EQ**, **Compressor**, detector cuts and the envelope. Mixer output skips external compression. Water bypasses audio processing. In **Detector**, check trim and the noise floor first. The yellow mark shows the effective floor or trigger. Attack, hold and release smooth the response. Threshold ADSR adds a triggered envelope. Signed depth scales all input targets. Mixer Glue reads the positive envelope before depth.

The three audio bands become Crest, Impact and Spray with Water. Impacts alone drive Water mix and Impact. Independent **Sens0R** levels and triggers keep working with the input disconnected. Drum and grain sources follow their own clocks.

In **Response**, choose a preset, review its scope and changed values, then press **Apply response**. **Quiet sound response** adjusts sensitivity and can add several mappings. Choose **Include picture** only when the listed visual changes are wanted. Undo and Redo follow the editable scene or A/B side across window changes, preserve later manual edits and never reopen a source.
