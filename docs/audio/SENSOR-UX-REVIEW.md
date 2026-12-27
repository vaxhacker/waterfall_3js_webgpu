# Sens0R usability review

The hardest part of the first matrix was telling **what I have selected** from **what is already connected**. Those states shared the same labels, and the screen offered to map an input that was off. The revised matrix keeps the next choice above the rows. Each row below it describes one existing connection.

The screenshots show [PR #391](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/391). The review covers the Sens0R tabs, Input, the matrix, Synesthesia and SC beside a dial. It draws on the reported confusion, a walkthrough of the controls, screenshots and browser checks. It does not include a moderated study or an accessibility conformance audit.

The [follow-up design in #467](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/467) uses backlit keys and a meter beside Map. In that version, open Input and Sens0R separately from **Apps**.

## Read the original screen

[Open the original desktop screenshot](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/5af444674ddba4591973903d80a6fff6575b8d07/docs/studio/sc-matrix.png) · [Original phone screenshot](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/5af444674ddba4591973903d80a6fff6575b8d07/docs/studio/sc-matrix-phone.png)

| What was on screen | What it meant |
| --- | --- |
| **Input ↗** next to the logo | A link to a different app, where you test and connect a source. |
| **Input** with a thin gold outline | Yes, this was a button and it was selected. It told the next row which choices to show. The shared input itself was off. |
| The filled **Combined** button | This was also selected. It meant the level of the entire connected source, such as all frequencies of one audio file. It had nothing to measure in that screenshot. |
| **Bass / Crest**, **Midrange / Impact**, **Treble / Spray** | Each button had two possible names. One applied to audio, the other to Water. Each follows only one measurement at a time. |
| **Combined · Waiting for input** above Map | A summary of the next choice. It repeated the button name without saying why anyone would use it. |
| **1 waiting** and the last **Combined** row | A saved mapping to Tiny Acid’s Synth level was waiting for input. The other rows could still work independently. |
| **Connect Water** | This changed the source for every shared input mapping and applicable compressor key. It was easy to read it as the next step for the selected row. |

The two Wind rows were already working. The same gust lowered Spray and raised Mist density. The selected Input buttons above them described what a future Map click would do.

## See when Input is selected

Here a file is connected. **✓ Input** selects the group and **✓ File level** selects the whole file. **Map File level** starts the click gesture. Select **Bass** instead and the button becomes **Map Bass**. With no connected input, the first row omits Input and the matrix still shows any saved connections.

![Sens0R with Input and File level selected while a file is connected](../studio/sc-input-selected.png)

After disconnection, **Full input** identifies a saved connection. The row keeps its amount and range while it waits for a source. Input has disappeared from the list of available readings.

![Input after disconnection, showing the saved mapping and its waiting state](../studio/sc-dormant.png)

## Make one connection

In **Matrix**, select **Scene → Wind → Level**. The check marks identify the current choice. Press **Map Wind level**, then click the control that should move. Choosing a different reading before completing that click cancels the old selection.

![The revised matrix with check marks on Scene, Wind and Level and a named Map action](../studio/sc-choices.png)

In this example, Wind moves Spray. **Base 75%** is the value you set. With **Amount +40%**, this gust takes Spray to **Live 82%**. The slider and SC panel show the same result.

![Explorer with the Spray slider, its SC button and the open Wind connection](../studio/sc-at-dial.png)

Click **SC** beside a dial to see what moves it. The source and signed amount belong to that connection. Expand **Envelope** to see which other readings share the timing. On an empty socket, only clicking a reading in the **Connect** group or using **Reconnect** attaches a source.

![Local sidechain with its own amount and shared timing controls](../studio/sc-local.png)

## What happens after Map

![Mapping Wind level with a Cancel button while waiting for a control](../studio/sc-mapping.png)

Map stays active when you open another app. Escape and **Cancel** leave the dial alone. If a different reading already drives the dial, Sens0R names it and waits for your decision.

![Confirmation before replacing Rain trigger with Light level on Spray](../studio/sc-replace.png)

An empty **SC** opens at the dial. You can close the panel without making a connection.

![Empty SC at Spray with source and response choices](../studio/sc-empty.png)

## Review the changes by task

| Priority | What could go wrong | What changed | How to check it |
| --- | --- | --- | --- |
| High | Clicking SC lost the dial and opened a different app. | SC opens details at the control. Existing and empty sockets have different contents. | Open both kinds of SC. Close each without editing. The original app and value stay put. |
| High | An unavailable source looked ready to map. | The Input choice appears with a live source. Its first measurement names the source, such as **File level** or **Water mix**. Disconnected rows keep their settings. | Connect a file, map it, disconnect it and inspect the row. Reconnect to use it again. |
| High | The click used to assign a dial could move its base value or overwrite another sidechain. | One completed click or tap assigns the control. Existing assignments ask for **Replace**. Escape and **Cancel** leave the route alone. | Tap Texture scale with LFO A on. Remove SC and compare its base and LFO mask. Try an occupied dial and cancel. |
| High | Mixer bank B can show controls while Sens0R is reading scene A. | SC and Map check which scene owns the control. Map stays ready after a click on the other bank. | While A is on screen, try the Falls fader in B. Neither bank should change. Switch the mixer to A and try the same fader. |
| High | A shared input switch looked local to one mapping. | Only **Water pickup** and **Contacts** show the Water switch. A replacement names the current input and warns about affected connections. | Open Signals and Matrix with a microphone connected. Visit Water pickup and read the warning before switching. |
| Medium | Seven timing dials exposed 35 modulation buttons alongside the first mapping task. | Expand **Level and trigger settings** to reach the shared controls. Explorer opens the section when jumping to a setting. | Select a reading, find Map and then jump to Scene trim from Explorer. |
| Medium | Selecting a reading and editing a row looked like successive steps of a wizard. | Pressing Map folds the choices away and names the reading in a banner. Saved rows remain editable. A new choice changes the named Map button. | Select another reading and check that saved sources and amounts stay the same. |
| Medium | Color sampling and picking a destination both sounded like choosing a target. | The sample area, **Pick hue** and **Position and hue** determine what to measure. The same Map action assigns a dial. | Pick a green pixel, switch to Light and inspect an existing mapping. Use the same row controls as Signals. |
| Medium | The water setup pages repeated all ten scene buttons. Clicking one could take you to Signals. | Setup pages keep the pickup settings and the saved rows. The scene buttons live on Signals. | Change a pickup weight, then a contact sensitivity. Each edit should stay on its own page. |
| Medium | Long app names pushed values out of alignment. The phone lost the headings. | Dial names share a left edge. The app sits below its dial. Base and Live have their own positions. Narrow rows label the values and amount in place. | Compare a short dial and a long app name on desktop and phone. Try typing a percentage. |
| Medium | Two sources called Pattern and Patterns represented unrelated activity. | **Pattern** measures wet growth on rock. **Drums & grains** selects pulses from sequencers. | Choose one of each and compare the Map labels and timing controls. |

## Compare the layouts

[![Desktop view of the same matrix, including the opposing Wind amounts](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/2759f309f719931ae2e4ba67e188fe13af09d727/docs/studio/sc-matrix.png)](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/2759f309f719931ae2e4ba67e188fe13af09d727/docs/studio/sc-matrix.png)

[![Narrow matrix with the amount underneath each connection](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/2759f309f719931ae2e4ba67e188fe13af09d727/docs/studio/sc-matrix-phone.png)](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/2759f309f719931ae2e4ba67e188fe13af09d727/docs/studio/sc-matrix-phone.png)

The screenshots use the same desktop and narrow window widths as the original pair. The final row uses an available reading so that the example can work without device access. The browser fixtures exercise synthetic audio and picture inputs. The local SC example feeds a gray frame through the picture detector.

## Limits worth checking with people

- **Small sockets.** Some instruments draw SC at 19 × 19 CSS pixels. Keyboard users can focus the socket and press Enter or the down arrow. Test a physical phone for missed taps and check spacing against [W3C guidance on minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- **Shared timing.** A mapping owns its amount, range and curve. Timing changes can affect other dials. Ask someone to slow just one of two mappings and watch where they look. Separate timing per destination would require an engine change.
- **One sidechain per dial.** A–D remain independent oscillators. Choose **Replace** only to switch the sidechain source. **Live** includes all active modulation, so the difference from Base can exceed one sidechain’s contribution.
- **Reachability.** The scene can run silently. An instrument needs playback to produce sound. A picture reading can drive visual settings, water sounds and compatible effects. It cannot play notes. Try an incompatible dial and confirm that another target can still be chosen.

## Why these controls

The [Ableton Live Envelope Follower](https://www.ableton.com/en/live-manual/12/max-for-live-devices/) informed the single Map gesture. [Zebra 3’s modulation controls](https://u-he.com/downloads/manuals/plugins/zebra3/Zebra3%20user%20guide.pdf#page=77) informed the local view of depth at the dial. [Bitwig’s modulation system](https://www.bitwig.com/userguide/latest/the_unified_modulation_system/) offers a useful precedent for editing the same relationship from either end.

Check marks make the chosen reading visible without relying on hue alone. Source labels explain what the adjacent choices control. The visible Map action names the same reading as its accessible name. These checks follow W3C guidance on [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [labels and instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html) and [label in name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html).

[Sens0R guide](SENSOR.md) · [Input](INPUT.md) · [Synesthesia](SYNESTHESIA.md) · [Design references and further ideas](MAPPING-DESIGN.md)
