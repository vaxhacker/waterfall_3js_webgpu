# Playing Octopus with a sidechain

A sidechain (SC) is a signal that controls something else. In Octopus you can use one signal for an entire gesture, then give an individual arm a second response. For example, a kick can clear the mist and lift the spray together. A snare can add an extra burst of spray.

## Try it with sound off

For a one-click start, choose **Try Kick → Mist + Crosswind** on an empty Octopus. This adds both arms and connects Kick as one edit. It leaves existing routes on the arms intact. The shortcut disappears once the input has a mapping or a saved sidechain response.

![The Kick starter at a strong beat moves the Octopus input from 50% to 90% and drives both named arms](panels/octopus-sc/starter-880.jpg)

To build your own gesture, start on a fresh scene.

1. Open **Apps → Octopus**. Leave **Octopus input** at 50%.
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
| Input (4) | Full signal, Bass, Midrange, Treble. In Water mode these same slots read Water mix, Crest, Impact, Spray. | Use **Open Input** to connect a File, Tab, Mic, Mix or Water pickup. The four slots follow the single active input. |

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

For signal timing, mapping history and the complete matrix see [Sens0R](SENSOR.md). The routing rules live in [Octopus](../../src/sim/octopus.ts), [scene signals](../../src/sim/scene-signals.ts), [route values](../../src/sim/route-value.ts) and [modulation](../../src/sim/modulation.ts).
