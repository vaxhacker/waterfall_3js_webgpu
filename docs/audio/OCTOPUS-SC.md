# Playing Octopus with a sidechain

A sidechain (SC) is a signal that controls something else. In Octopus you can use one signal for an entire gesture, then give an individual arm a second response. For example, a kick can clear the mist and lift the spray together. A snare can add an extra burst of spray.

## Mix envelopes

On an empty Octopus, choose **Kick + Rain example**. This is one scene edit. The drums supply a pulse even with the speakers off. Rain level follows precipitation, so a dry scene can leave that trace at zero. Select its name to replace it with **Manual** and open **Shape** to set a steady level.

![Kick and Rain level drive Mist density down and Spray up. The mint trace shows the combined envelope.](panels/octopus-mix/mix-880.jpg)

1. **Sources** takes three signals. Choose a lettered source to replace it or **+ Add source** for another row. Browsing the Sens0R banks leaves the mix alone until you pick a reading. Internal sources include the four LFOs and a manual level. The weight accepts a slider drag or a typed percentage. **M** mutes, **S** isolates a row. Attack and release in **Shape** smooth the source before mixing. Both default to zero.
2. **Result** shows four seconds of actual control samples. The heavy mint line is the combined envelope. Thin lines show the individual sources, even while muted. **Pause scope** freezes the display while your scene keeps running. **Bypass** releases all mixed destinations to their ordinary controls, including their own SC and LFO mappings.
3. **Destinations** takes eight controls. Use **+ Map control**, search, and choose a control. Set its values at 0% and 100% signal, reverse the endpoints with **⇄**, or choose a scale. Press Enter to keep a typed endpoint or Escape to restore it. The number on the right is the final live value including other routes. A full direct SC range can replace the mix on that row.

| Mode | What happens to audible rows |
| --- | --- |
| Mix | Divide the sum of weighted values by the sum of their weights. A single row with positive weight stays at its original level. |
| Add | Sum the weighted values, capped at 100%. |
| Subtract | Subtract the later weighted values from the first, down to 0%. |
| Multiply | Multiply all weighted values. Any zero closes the gate. Muting a row removes it from the product. |

For example, a 100% kick at weight 70 and 50% rain at weight 30 give an 85% mix. The example maps Mist density from 60 to 20 and Spray from 40 to 100. Their values are 26 and 91 before other mappings. For a sound destination try **FM depth** in Tekher or **FM attack** in Synth. The engine reads the envelope at control rate. The instrument generates its audio oscillators.

![A Snare envelope joins Kick and Rain. Tekher FM depth receives the same result as both visual controls.](panels/octopus-mix/fm-880.jpg)

The percentages under the graph are the relative shares in Mix mode. With weights 70, 30 and 100, that works out to 35%, 15% and 50%. See the [mixer gallery](OCTOPUS-MIX.md) for source selection, mapping and phone layouts.

Save a scene to keep sources, weights, solo, mute, bypass, response times, curves and endpoints. Scope history stays local. If you add a picture signal, protected music destinations use a separate calculation that excludes it. When no usable rows remain, the original controls take over. A disconnected input reads zero.

## Manual routing

Existing one-input scenes retain the original dial and pivot behavior. Choose **Manual routing** in an empty mixer to start that way. **Mix sources** previews the new workflow. Adding a source makes the mixer drive the existing endpoints. Remove all sources and choose **Manual routing** to use the previous input again.

### Try it with sound off

For a one-click start, choose **Try Kick → Mist + Crosswind** on an empty Octopus. This adds both arms and connects Kick as one edit. It leaves existing routes on the arms intact. The shortcut disappears once the input has a mapping or a saved sidechain response.

![The Kick starter at a strong beat moves the Octopus input from 50% to 90% and drives both named arms](panels/octopus-sc/starter-880.jpg)

To build your own gesture, start on a fresh scene.

1. Open **Apps → Octopus → Manual routing**. Leave **Octopus input** at 50%.
2. In **Destinations**, choose **Mist density** and **Crosswind**. Move the input by hand. Select a numbered meter to open that arm. Use **Reverse** on the mist if the two movements should oppose each other.
3. Choose **Impact trigger** under **Sidechain**. Drop a stone into a liquid pool. At the default scene depth, a new +40% connection takes the input from 50% to 90% on a full hit. Try **Edit mapping → Change source → Drums & grains → Kick** for a repeating gesture. The pattern clock runs with sound off.
4. Choose **+ SC** on Crosswind to open its own mapping. Try **Wind level** with a small negative amount. Only Crosswind gets that extra movement.
5. Save the **scene** to recall this setup. The Octopus app preset keeps the Octopus dial and the arm assignments. The scene also keeps other dial values, sidechain connections, depth, timing and calibration. Reconnect any external source you need after loading.

**Change input** follows another scene control. Following Flow rate makes the input slider edit Flow rate everywhere. Its current position becomes the new pivot, leaving the arm values in place. The previous input keeps its own SC. **Use the Octopus dial** returns to a dedicated control. Removing an arm also leaves its own SC on that dial.

## Pick a signal

**All sources** opens the shared SC editor. Choose a group and then a reading to connect it. Selecting a group alone leaves the current connection intact. The system has 39 possible readings. Availability depends on the chosen target and the connected input.

| Group | Readings | Use it for |
| --- | --- | --- |
| Scene (20) | Crest, Impact, Spray, Rain, Wind, Lightning, Fire, Pattern, Branching, Pigment. Each has a level and a trigger. | Follow continuous strength with Level. Use Trigger for a pulse on a new event. |
| Synesthesia (10) | Light, Chroma, Warmth, Change, Hue. Each has a level and a trigger. | Sample a region of the rendered picture. Drive visual controls, water textures and eligible effects. |
| Drums & grains (5) | Kick, Snare, Hi-hat, Grain burst, Grain pitch | Follow the written rhythm or grain pattern even when the mixer strip is muted. |
| Input (4) | Full signal, Bass, Midrange, Treble. In Water mode these same slots read Water mix, Crest, Impact, Spray. | Use **Apps → Input** to connect a File, Tab, Mic, Mix or Water pickup. The four slots follow the single active input. |

Scene, picture and pattern routes can coexist with Input. Water pickup defaults to contacts. Raise the waterfall pickup to get Crest and Spray there, or choose Scene readings directly. File, Tab and Mic feed the analyzer. Mix taps the combined decks before Master inserts. Starting Mic mutes playback. Starting playback disconnects Mic.

## Read the movement

- **Quiet** and **Peak** show the two limits of the shared SC alone. The values under each arm apply its pivot, curve, scale and limits. Without a shared SC these are the arm's endpoints at 0% and 100% input.
- **Live** shows the actual result, including other modulation. An arm can move even at quiet. Its own SC and LFOs act after the shared motion. A full-weight **Map range** on that arm can take it over completely. Reduce its amount to mix the movements.
- **Amount** is signed. Without Map range, it moves by a fraction of the dial's span. On a logarithmic dial that change is multiplicative. With Map range, the absolute amount sets how strongly the range pulls the dial toward the mapped value. A negative amount reverses the response before the curve.
- Scene and picture readings share depth and envelope controls. Input has its own signed depth. Pattern readings always use 100% depth. At the default 22% Input depth, +40% on a dial at 50% reaches only 58.8% at full level. Use **Map range → Fit depth** to reach the chosen limits. Adjust the source range to match the material.
- An absolute range can hold an endpoint at silence. **Disconnect** bypasses that mapping while retaining its response and the four independent LFO connections. Reconnecting the same reading restores its calibration. Changing readings drops the old source calibration.
- Picture motion skips restricted arms, including note and score controls. Other drivers can still move those arms. The listener's master volume stays independent. Choose a channel level for a fade.

![Impact trigger moves both arms and Wind level acts on Crosswind alone](panels/octopus-sc/linked-880.jpg)

Here the input sits halfway between quiet and peak at 70%. Its shared motion raises Mist density from 60% to 86%. Crosswind also has a separate Wind level connection. Open **SC · Wind level** to adjust it independently.

## When a route seems silent

First check **Live** and the numbered meters. The pattern meter in the expanded SC editor can show a dash with audio off because it reads the audio clock. A moving Live value still confirms that the simulation is following the pattern. Set source limits by hand if Learn range has no reading.

If Live is stuck, check the selected input and its depth, the signed amount, and whether Quiet and Peak differ. Release any dial being held by hand. Check that the scene actually contains the event being measured. For a still frame, Change needs new picture frames to register movement. If only one arm is stuck, check that arm’s own SC range and whether picture input is allowed on that setting.

## Four patches to build

For full sweeps start with the Octopus input at 0% before attaching arms. Set the destination bases to the first values below. Set **At 100%** to the second values. Use Linear, curve 1 and SC amount +100% as starting points. Adjust by ear and by watching Live.

| Gesture | Shared signal | Arm endpoints and local controls |
| --- | --- | --- |
| Kick clears mist | Kick from Drums & grains | Mist density 75 → 25%, Spray 65 → 130%, Bloom 25 → 60%. Add a relative Snare SC at +10% on Spray for a separate accent. |
| Splash plays steel | Impact trigger with 420 ms decay | Foam 70 → 130%, Mist density 35 → 82%. For individual hits, also route Impact trigger directly to Steel pan strike at +60%, with no range or LFO on it. Turn on audio, unmute Steel pan, raise its level to 30% and set Hits per bar to 0. |
| Bass pushes water | File or Tab, Bass, Map range 0 → 100%, source 5 → 65%, Fit depth | Flow rate 9 → 15 m³/s, Crosswind −0.3 → 0.8 m/s, Mist density 62 → 32%. Tune the source limits to the actual recording. |
| Warm colors open the room | Synesthesia, Warmth level, center sample, size 40%, source 2 → 25% with Map range | Fine spray 8 → 32%, Reverb width 75 → 140%, Mist density 30 → 55%. Use moving colors and listen with Water and Reverb enabled. |

## When to use another control

Use a direct trigger on instrument strike controls for reliable note events. An Octopus arm carries a value. It cannot carry the count of contacts that arrived between frames. For compression, choose a **Glue** key on a channel, return or Master. Glue listens to Self, Input or a scene or picture reading before modulation depth. The five written pattern readings are unavailable as Glue keys. For rhythmic ducking from a pattern, use **Beat Devil**.

For signal timing, mapping history and the complete matrix see [Sens0R](SENSOR.md). The routing rules live in [Octopus](../../packages/waterfall-core/src/sim/octopus.ts), [scene signals](../../packages/waterfall-core/src/sim/scene-signals.ts), [route values](../../packages/waterfall-core/src/sim/route-value.ts) and [modulation](../../packages/waterfall-core/src/sim/modulation.ts).
