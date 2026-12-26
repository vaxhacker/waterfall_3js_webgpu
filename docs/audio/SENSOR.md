# Sens0R

**Apps → Sens0R** turns motion in the scene into control signals. You can make a splash raise the spray or have the light change with each lightning strike. This works with sound off. A microphone or song connected to [Input](INPUT.md) can keep driving its own settings.

[![Rain hits mapped to Spray with level and trigger displayed side by side](../studio/sensor-linked-19.webp)](../studio/sensor-phone-2x-19.webp)

## Route a signal to several controls

Open **Matrix** to see every sidechain, including shared audio, scene signals, picture signals and patterns. Pick **Wind level**, choose **Add target**, select **Spray** and add the connection. Repeat for **Mist density**. Drag one amount below zero so the spray falls as the mist rises. Click a percentage for exact entry. Enter saves it and Escape cancels the draft.

[![Sens0R matrix with seven destinations, including two driven by Wind](../studio/sensor-matrix.webp)](../studio/sensor-matrix-phone.webp)

The source picker above the rows sets up the next connection. Select an existing row to change its source or map a range. The two values show the saved setting and its live value with all modulation. A linked control is unavailable in the picker until you remove its connection. Use **×** to remove just that sidechain. Undo restores it.

**SC** beside a control takes you straight to its connection or a preview in this matrix. Browsing destinations leaves your scene unchanged. To connect a microphone or file, use **Input ↗**.

## Make rain throw spray

1. Choose a rainy preset in [Local Forecast](../REGIONAL-WEATHER.md). Resume the simulation. Open **Apps → Sens0R** and select **Rain**.
2. Watch the two traces. **Level** follows the strength of the rain over time. **Trigger** jumps on individual hits and falls away. Try **Trigger**.
3. Choose **Map Rain trigger**, select **Spray** as the target and look at the proposed range. **Add Spray connection** makes the link. Browsing the targets leaves your scene alone.
4. Watch the Spray row. The first value is the setting you made. The other is what you get with all current modulation. Adjust the amount on this connection if it hardly moves or is pinned at the maximum.
5. Change **Trigger decay** for a shorter burst or longer tail. Use **Retrigger delay** to space the bursts apart. To hear the weather in an instrument, try the same route to a sound parameter with audio already enabled.

Closing the window leaves the connection working. Remove a route from its target row, or use Sens0R’s undo for an edit in this scene.

## Which source belongs where?

| Goal | Use | What changes |
| --- | --- | --- |
| Follow one part of the simulation | **Sens0R → Signals** | Choose Crest, Impact, Spray, Rain, Lightning, Wind, Fire, Pattern, Branching or Pigment. Each offers a level and a trigger. |
| Duck the roar or raise the echo when a color appears | **Sens0R → [Synesthesia](SYNESTHESIA.md)** | Tap a region in the picture and follow Light, Chroma, Warmth, Change or Hue. The same sources can key Glue in the mixer. |
| Blend the current, fall and pool | **Sens0R → Water pickup** | Change the weights of the continuous water signals and their reflections. See the readings before the blend. |
| React to objects hitting one area | **Sens0R → Contacts** | Adjust impact sensitivities and pickup radius. The Impact preset also sets shared detector timing, ADSR and depth. |
| Feed the combined Water signal to existing Input connections | **Connect Water** in Sens0R | Replace the current shared source. If a device or tab is active the replacement names it and shows how many shared connections change. |
| Follow a song, microphone or mixer | **Input** | Choose a source, test it, then connect. Incoming EQ and compression are available for external sound. |

![Water pickup showing the contribution of each part of the waterfall](../studio/sensor-water-19.webp)

Water uses the same four lanes as the main input. It changes their meaning to Combined, Crest, Impact and Spray. Replacing a tab or mic releases its capture. Reconnecting it can require browser permission again. The ten physical signals and five picture signals are independent of that switch.

## When the trace is flat

Check the selected signal name above the graph. **Clear sky** means there are no rain strikes. **Dye off** means there is no pigment to follow. Pausing the scene holds the graph. If Level moves but Trigger never rises, lower **Scene threshold**. The dashed line shows the current threshold. Mapping a source starts a fresh detector so a past hit won't fire again when you connect it.

## Verification

The [device tests](../../tests/sensor-device.mjs) cover a Rain trigger routed to Spray alongside an existing oscillator, an Impact trigger controlling Flow rate by touch, editing, keyboard use and undo. The [environment tests](../../tests/environmental-browser.mjs) check contact settings with an external input. Opening the app alone neither creates audio nor asks for permissions.

The picture checks exercise touch and keyboard selection, hue sampling, signed previews and undo. The narrow route test uses a 375 × 680 viewport at double density. Folding, covering or closing the panel releases the temporary meters. Any signals still in use remain active.

[Input](INPUT.md) · [Mixer](MIXES.md) · [Studio map](../STUDIO-MAP.md)
