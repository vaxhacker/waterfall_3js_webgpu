# Sens0R

A gust, a splash or a flash happens in the world. **Sens0R** measures it. You decide which dial that reading moves. An instrument can turn the movement into sound. A visual control can use the same reading with sound off.

To mix up to three readings and drive eight controls together, see [Playing Octopus with a sidechain](OCTOPUS-SC.md).

## Listen to the opening scene

Turn on sound in **Hidden Sanctuary** and drop a cork in the pool. Listen for a plunk when it hits. Try a stronger crosswind, then ease down Flow rate. Open **Apps → Sens0R → Matrix** to see the three connections.

| Reading | Falls control | What you hear |
| --- | --- | --- |
| Crest level | Low roar | A deeper wash as more water crosses the lip. |
| Wind level | Fine spray | A brighter hiss that swells with gusts from either side. |
| Impact trigger | Bubble density | A plunk on contact with a lighter bubble just after it. Stronger hits sound lower and louder. |

Edit the amount on any row or click **×** to remove it. The plunk uses a positive amount with **Map range** off. For manual **Spray balance** in the automatic Macros panel, remove the **Low roar** and **Fine spray** connections.

To add the connections to another scene, choose **Signals → Route presets → Natural falls → Map controls**. This fills free destinations and keeps existing sidechains and mixer levels. The three readings work with Input disconnected.

[![Hidden Sanctuary’s three sound connections in the Sens0R Matrix](../studio/sensor-falls-after.png)](../studio/sensor-falls-after-phone.png)

## Map a dial

1. Open **Apps → Sens0R → Signals**. Select **Wind** and **Level**. A check mark shows each selection.
2. Press **Map Wind level**. Open Explorer and click the **Spray** slider. That click connects it without changing its base setting. Use **Cancel** or Escape to stop before you pick a dial.
3. In the panel beside Spray, drag the signed amount. A positive amount raises Spray as the wind picks up. A negative amount lowers it. Click the percentage to type an exact amount. Enter saves it and Escape cancels the edit.

Mapping the dial earns **Point to Point** in **Achievements → Playtesting**.

![Wind level raises Spray from 75% to 83% at a positive amount of 40%](../studio/sc-wind.png)

**SC** beside a control opens its connection in place. You can see the reading, envelope and amount there. **Change source** lets you replace the reading. In an empty SC, choose the source and response, then click a name under **Connect**. Closing an empty SC leaves the dial untouched.

![Sidechain details with amount and live values beside the destination](../studio/sc-local.png)

With two scenes in the Mixer, Sens0R follows the scene on screen. If you try to map a dial on the other bank, Map stays ready. Pick a control in the active scene or bring the other scene forward and start again.

## What the buttons do

| Button | What happens when you click it |
| --- | --- |
| **Signals** | Watch the scene readings and choose one to map. |
| **Matrix** | See all the sidechains in this scene. Choose another reading or edit a saved row. |
| **Input response** | Follow a connected source, tune sensitivity and timing, and review music presets. |
| **[Synesthesia](SYNESTHESIA.md)** | Pick an area of the picture and measure its light, color or movement. The same Map button and rows appear here. |
| **Water pickup** | Adjust the blend of flowing water, impacts and reflections. |
| **Contacts** | Set which impacts matter and where the pickup listens. |

**Level** follows the strength of a reading over time. **Trigger** sends a pulse when the sensor detects an event. Selecting either one changes what the next Map button will use. Already connected dials keep their sources.

## Read the matrix

The choices appear above an empty matrix. With saved rows, press **Choose reading** to open them. **Source** picks a group. **Scene** measures the world, **Synesthesia** measures the picture and **Drums & grains** follows the two sequencers. The **Pattern** reading under Scene measures wet growth on rock. **Input** appears when a source is connected. In the example, the check marks show **Scene → Wind → Level**. The button says exactly what you will map.

![The source choices with Scene, Wind and Level selected](../studio/sc-choices.png)

Press **Map Wind level** again and click **Mist density**. Give Spray and Mist density opposite amounts. Reading across either row shows how the same gust moves two controls in different directions.

[![Sens0R matrix with Wind driving Spray and Mist density in opposite directions](../studio/sc-matrix.png)](../studio/sc-matrix-phone.png)

| Part of a row | How to read it |
| --- | --- |
| **Source → Envelope** | The first value is the reading. The second shows what gets through after smoothing or triggering. A quiet reading can leave a tail. |
| **Amount** | Sets how far and in which direction this one dial moves. The center is zero. |
| **Dial** | Click the name to edit the source, range and curve. The location link in the open row takes you to the control. |
| **Base → Live** | The value you set and the current result after all modulation and limits. An LFO can still move the dial when the sidechain is quiet. |
| **×** | Remove just that connection. **Undo** restores it. |

Each mappable dial has room for one sidechain and four LFOs. If you map over another sidechain, **Replace** keeps the amount and range. **Cancel** leaves it alone.

Open **Envelope** on a connection to change how fast the response rises and falls. For the full set of scene controls, expand **Level and trigger settings** below the matrix on Signals or Synesthesia. Scene and picture levels share attack and release. Their triggers share threshold, retrigger delay and decay. Input has its own timing. Patterns follow their sequencers. To change how much one dial moves, use the amount on its row.

The small **A**, **B**, **C** and **D** buttons on an instrument assign its four oscillators. The pin saves a shortcut to the dial. You can leave those buttons alone when mapping a sensor.

For a ready-made set of mappings, expand **Route presets** on **Signals**. Choose a preset to see which controls it moves, then press **Map controls**.

On a phone, press **Choose reading** to see the keys above the live meter.

[![The reading keys and meter on a compact screen](../studio/sc-keys-phone.png)](../studio/sc-keys.png)

## Make music move the scene

Connect a source in [Input](INPUT.md). If you’re testing a microphone, press **Use this mic** to send it to Sens0R. During the test only the Input meters follow that mic.

Each scene stores its own **Input response** settings. Set these by hand or choose a preset. The controls stay fixed while the sound moves your mapped destinations. For example, a kick drum can increase Spray without changing the noise floor.

In **Sens0R → Input response**, **Level** shows the strength of the connected signal in dB after the input chain, filtering and trim. **Envelope** shows how much of that signal gets through over time. **Motion** shows the result after depth scales it. A kick drum can raise Spray quickly and let it settle between beats.

- Watch **Bass**, **Midrange** and **Treble** to find the part you want to follow. Water uses **Crest**, **Impact** and **Spray** instead.
- In **Sensitivity**, set **Input trim** and **Noise floor**. The marker shows the floor or trigger threshold. If you see **Below floor** while speaking, lower the floor or raise the trim.
- In **Envelope**, adjust attack, hold and release. Turn on **Threshold ADSR** for triggered motion.
- In **Frequency and dynamics**, narrow the frequency range or use **Auto sensitivity** to adapt to changes in loudness.
- **Sidechain depth** scales all the input mappings. Glue reads the positive envelope before depth. Scene and picture readings keep their own sensitivity and timing.
- Choose **Bass hits** under **Response preset** to follow the beat. Press **Map controls** to connect it to the suggested controls. For a single connection, use **Matrix → Input → Bass** and press **Map Bass**.

## When to connect Water

To make the sound of the falls follow the river, map **Flow level** to **Water signal** in **Sens0R → Water pickup**. **Water volume** changes the level of Falls and Field. **Water tone** changes the brightness of Falls. The other instruments keep their levels. Disconnect the mapping and leave **Water signal** at zero for steady water sound.

For underwater filtering, map **Dive level** to **Immersion signal**. With that input at zero and no mapping, moving the camera underwater leaves the filter dry. Both measurements work without connecting the shared Input.

Use **Signals** to map Crest, Impact or Spray individually, even with a microphone connected. To send the whole pickup through the shared input instead, open **Water pickup** or **Contacts** and press **Connect Water**. If another source is active, the button names the source it will replace. Switching releases that source and redirects its input mappings. Reconnecting a device or tab can require permission again.

**Water mix** follows the whole pickup. **Water · Crest**, **Water · Impact** and **Water · Spray** isolate parts of it. With a mic connected, those four choices become **Mic level**, **Bass**, **Midrange** and **Treble**. Disconnecting Input leaves its mapped rows visible. **Full input** on a disconnected row means it will follow the next source you connect.

## Trace a strike from the scene

Open **The Drowned Forge** and look for **Forge trigger → Belfry hammer strike** on **Signals**. The wheel drives the hammer. Each new contact sends one trigger, even when its envelope overlaps the previous hit. Disconnect that row. The wheel keeps turning and any ringing fades away. Save and reopen to keep the row disconnected.

In **Macaw Crossing**, follow **Flock trigger → Macaw strike**. A crossing gives Aviary one chance to call. The chance control and the rest between calls can leave some crossings quiet. Raising a source can still leave it silent if its Mixer strip is muted.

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

[Mapping design and research](MAPPING-DESIGN.md) · [Usability review](SENSOR-UX-REVIEW.md)
