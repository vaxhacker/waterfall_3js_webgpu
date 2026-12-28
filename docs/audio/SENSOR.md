# Sens0R

A gust, a splash or a flash happens in the world. **Sens0R** measures it. You decide which dial that reading moves. An instrument can turn the movement into sound. A visual control can use the same reading with sound off.

## Map a dial

1. Open **Apps → Sens0R → Signals**. Select **Wind** and **Level**. A check mark shows each selection.
2. Press **Map Wind level**. Open Explorer and click the **Spray** slider. That click connects it without changing its base setting. Use **Cancel** or Escape to stop before you pick a dial.
3. In the panel beside Spray, drag the signed amount. A positive amount raises Spray as the wind picks up. A negative amount lowers it. Click the percentage to type an exact amount. Enter saves it and Escape cancels the edit.

Mapping the dial earns **Point to Point** in the Playtest checklist.

![Spray and its SC panel with Wind level mapped from 20% to 160%](../reviews/sc-follower/spray-context.png)

**SC** beside a control opens its connection in place. You can see the reading, envelope and amount there. **Change source** lets you replace the reading. In an empty SC, choose the source and response, then click a name under **Connect**. Closing an empty SC leaves the dial untouched.

![Spray with Range options and the shared scene envelope open](../reviews/sc-follower/spray-open.png)

With two scenes in the Mixer, Sens0R follows the scene on screen. If you try to map a dial on the other bank, Map stays ready. Pick a control in the active scene or bring the other scene forward and start again.

## What the buttons do

| Button | What happens when you click it |
| --- | --- |
| **Signals** | Watch ten readings from the world and choose one to map. |
| **Matrix** | See all the sidechains in this scene. Choose another reading or edit a saved row. |
| **[Synesthesia](SYNESTHESIA.md)** | Pick an area of the picture and measure its light, color or movement. The same Map button and rows appear here. |
| **Water pickup** | Adjust the blend of flowing water, impacts and reflections. |
| **Contacts** | Set which impacts matter and where the pickup listens. |
| **Open Input ↗** | Open the [Input app](INPUT.md) to test and connect a file, microphone, tab or mixer. Opening it leaves the connections alone. |

**Level** follows the strength of a reading over time. **Trigger** sends a pulse when the sensor detects an event. Selecting either one changes what the next Map button will use. Already connected dials keep their sources.

## Read the matrix

The choices appear above an empty matrix. With saved rows, press **Choose reading** to open them. **Source** picks a group. **Scene** measures the world, **Synesthesia** measures the picture and **Drums & grains** follows the two sequencers. The **Pattern** reading under Scene measures wet growth on rock. **Input** appears when a source is connected. The highlights show **Scene → Wind → Level**. The button says exactly what you will map.

![Choose reading open with Scene, Wind and Level selected](../reviews/sc-follower/choices.png)

Here Wind level is mapped to **Filter peak** in Tiny Acid. The same connection is shown below in the editor. To move two controls in opposite directions, map one reading to both and give one of them a negative amount.

[![Wind level mapped to Filter peak in the Matrix](../reviews/sc-follower/overview.png)](../reviews/sc-follower/phone-list.png)

| Part of a row | How to read it |
| --- | --- |
| **Source** | The meter shows the signal reaching the mapping. A trigger gives a short pulse. |
| **Amount** | Sets how far and in which direction this one dial moves. The center is zero. |
| **Destination** | Click the name to work on that connection alone. The location link takes you to the control. |
| **Live** | The current value after all mappings and limits. An LFO can still move the dial when the sidechain is quiet. |
| **×** | Remove just that connection. **Undo** restores it. |

Each dial has room for one sidechain and four LFOs. If you map over another sidechain, **Replace** keeps the amount and range. **Cancel** leaves it alone.

## Shape one slider

Open **SC** beside the slider or click its destination in **Matrix**. Turn on **Follower**. The gold line tracks the last three seconds of slider movement. **Live** shows where the line ends, in the same units as the slider. **Base** is the saved setting. Press **‹ Matrix** or Escape to return to the list.

![Wind level moving Filter peak in Hz, with limits from 1100 to 7200 Hz](../reviews/sc-follower/matrix.png)

- **Attack** slows a rise in the signal. **Hold** waits before a fall. **Release** eases the fall. Drag or type the time in milliseconds. Turning the follower off keeps your times.
- **Map range** puts **Min** and **Max** below the meter. Both stay editable when you turn **Follower** off. With the follower on, dashed lines mark the endpoints on the graph. At +100% Amount a stronger signal moves toward Max. At −100% it moves toward Min. A smaller amount blends in the base, and other mappings can move the slider beyond these two lines.
- **Range options** contains the endpoint sliders, scale, curve and **Learn range**. Learning measures the source level when **Follower** is off and the smoothed level when it is on. Switching between the two cancels a measurement in progress. Changing the reading clears the learned source percentages and keeps the times and endpoints. Reconnecting the same reading keeps its percentages too.

Try a short release on Spray and a long one on Mist density. Both can respond to the same gust and settle at different speeds.

Open **Envelope** to change the shared timing. For the full set of scene controls, expand **Level and trigger settings** below the matrix on Signals or Synesthesia. Scene and picture levels share attack and release. Their triggers share threshold, retrigger delay and decay. Input has its own timing. Patterns follow their sequencers. To change how much one dial moves, use the amount on its row.

The small **A**, **B**, **C** and **D** buttons on an instrument assign its four oscillators. The pin saves a shortcut to the dial. You can leave those buttons alone when mapping a sensor.

For a ready-made set of mappings, expand **Route presets** on **Signals**. Click a preset name to review its changes, then choose **Apply response**.

On a phone, press **Choose reading** to see the keys above the live meter.

[![The reading keys and meter on a compact screen](../reviews/sc-follower/choices-touch.png)](../reviews/sc-follower/choices.png)

## When to connect Water

**Water pickup** has two built-in sound controls. **Mix volume** lets weak flow or distance turn down the mix. **Water tone** changes the brightness of the falls and recording. Both work with Input disconnected. The amount on each of these controls sets how strongly it responds.

Use **Signals** to map Crest, Impact or Spray individually, even with a microphone connected. To send the whole pickup through the shared input instead, open **Water pickup** or **Contacts** and press **Connect Water**. If another source is active, the button names the source it will replace. Switching releases that source and redirects its input mappings. Reconnecting a device or tab can require permission again.

**Water mix** follows the whole pickup. **Water · Crest**, **Water · Impact** and **Water · Spray** isolate parts of it. With a file connected, those four choices become **File level**, **Bass**, **Midrange** and **Treble**. Disconnecting Input leaves its mapped rows visible. **Full input** on a disconnected row means it will follow the next source you connect.

## Make rain throw spray

![Rain hits driving Spray at a positive amount of 40%](../studio/sc-rain.png)

1. Choose a rainy preset in [Local Forecast](../REGIONAL-WEATHER.md). Resume the simulation. Open **Apps → Sens0R** and select **Rain**.
2. Watch the two traces. **Level** follows the strength of the rain over time. **Trigger** jumps on individual hits and falls away. Try **Trigger**.
3. Press **Map Rain trigger**. Open Explorer and click **Spray**. The connection opens beside the slider.
4. Watch the Spray row. The first value is the setting you made. The other is what you get with all current modulation. Adjust the amount on this connection if it hardly moves or is pinned at the maximum.
5. Open **Level and trigger settings**. Change **Trigger decay** for a shorter burst or longer tail. Use **Retrigger delay** to space the bursts apart. To hear the weather in an instrument, try the same route to a sound parameter with audio already enabled.

Closing the window leaves the connection working. Remove a route from its target row, or use Sens0R’s undo for an edit in this scene.

## When the trace is flat

Check the selected signal name above the graph. **Clear sky** means there are no rain strikes. **Dye off** means there is no pigment to follow. Pausing the scene holds the graph. If Level moves but Trigger never rises, lower **Scene threshold**. The dashed line shows the current threshold. Mapping a source starts a fresh detector so a past hit won't fire again when you connect it.

## Verification

The [device tests](../../tests/sensor-device.mjs) cover a Rain trigger routed to Spray alongside an existing oscillator, an Impact trigger controlling Flow rate by touch, editing, keyboard use and undo. The [environment tests](../../tests/environmental-browser.mjs) check contact settings with an external input. Opening the app alone neither creates audio nor asks for permissions.

The picture checks exercise touch and keyboard selection, hue sampling, signed amounts and undo. The narrow route test uses a 375 × 680 viewport at double density. Folding, covering or closing the panel releases the temporary meters. Any signals still in use remain active.

[Input](INPUT.md) · [Mixer](MIXES.md) · [Studio map](../STUDIO-MAP.md)

[Mapping design and research](MAPPING-DESIGN.md) · [Earlier usability study with historical screenshots](SENSOR-UX-REVIEW.md)
