# Sens0R

**Apps → Sens0R** turns motion in the scene into control signals. You can make a splash raise the spray or have the light change with each lightning strike. This works with sound off. A microphone or song connected to [Input](INPUT.md) can keep driving its own settings.

![Wind level at 9% raises Spray from 75% to 83% with a positive amount of 40%.](../studio/sc-wind.png)

## Route a signal to several controls

Open **Matrix** to see every sidechain, including shared audio, scene signals, picture signals and patterns. If the keys are folded, press **Choose reading**. Select **Scene → Wind → Level**. Press **Map Wind level**, open Explorer and click the **Spray** slider. This earns **Point to Point**. Press **Map Wind level** again and click **Mist density**. Drag one amount below zero so the spray falls as the mist rises. Click a percentage for exact entry. Enter saves it and Escape cancels the draft.

[![The source, reading and response keys above the live Wind level meter and Map button](../studio/sc-keys.png)](../studio/sc-keys-phone.png)

Each row shows the incoming reading, the envelope or trigger, the signed amount, and the dial’s saved and live values. The live value includes all modulation. Click the destination to change its source or edit its range. The amount, range and curve belong to this route. Envelope timing is shared across scene and color readings, with separate settings for audio input. Patterns follow their own clocks.

[![The Matrix shows source readings, amounts and the current value of each connected dial](../studio/sc-matrix.png)](../studio/sc-matrix-phone.png)

![Spray and the live connection in its SC panel](../studio/sc-dial.png)

Sens0R follows the scene on screen. If the mixer shows the other scene, bring that scene forward before mapping one of its dials. You can also leave Map armed and pick a dial on the current scene.

Press Escape or **Cancel** to leave mapping mode. If another sidechain already drives the dial, **Replace** switches the source and keeps the amount and range. Use **×** to remove just that sidechain. Undo restores it.

For a ready-made set of mappings, expand **Route presets** on the Signals tab. Click a preset name to review the changes, then choose **Apply response**. You can skip presets entirely when mapping a dial.

**SC** beside a control shows its connection right there. An empty socket stays empty until you click a source. To connect a microphone or file, open **Apps → [Input](INPUT.md)**.

## Make rain throw spray

1. Choose a rainy preset in [Local Forecast](../REGIONAL-WEATHER.md). Resume the simulation. Open **Apps → Sens0R** and select **Rain**.
2. Watch the two traces. **Level** follows the strength of the rain over time. **Trigger** jumps on individual hits and falls away. Try **Trigger**.
3. Press **Map Rain trigger**. Open Explorer and click **Spray**. The connection opens beside the slider.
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

Water uses the same four lanes as the main input. It changes their meaning to Water mix, Crest, Impact and Spray. Replacing a tab or mic releases its capture. Reconnecting it can require browser permission again. The ten physical signals and five picture signals are independent of that switch.

## When the trace is flat

Check the selected signal name above the graph. **Clear sky** means there are no rain strikes. **Dye off** means there is no pigment to follow. Pausing the scene holds the graph. If Level moves but Trigger never rises, lower **Scene threshold**. The dashed line shows the current threshold. Mapping a source starts a fresh detector so a past hit won't fire again when you connect it.

## Verification

The [device tests](../../tests/sensor-device.mjs) cover a Rain trigger routed to Spray alongside an existing oscillator, an Impact trigger controlling Flow rate by touch, editing, keyboard use and undo. The [environment tests](../../tests/environmental-browser.mjs) check contact settings with an external input. Opening the app alone neither creates audio nor asks for permissions.

The picture checks exercise touch and keyboard selection, hue sampling, signed amounts and undo. The narrow route test uses a 375 × 680 viewport at double density. Folding, covering or closing the panel releases the temporary meters. Any signals still in use remain active.

[Input](INPUT.md) · [Mixer](MIXES.md) · [Studio map](../STUDIO-MAP.md)

[Mapping design and research](MAPPING-DESIGN.md)
