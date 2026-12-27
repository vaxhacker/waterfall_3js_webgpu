# Synesthesia

[Play one patch two ways](../reviews/SECOND-LISTEN.md#play-one-patch-two-ways) · Hear the color of a passing fish, play the light in a flooded room and find an edge that keeps changing.

Use the picture as a sidechain. A bright waterfall can duck the low roar, a patch of orange can open the echo, or a flash can raise the mist. The signal comes from the rendered scene. It needs no microphone, screen sharing or audio input. It never plays notes, strikes instruments or advances a score.

## Play the five scenes

Choose [Synesthesia](https://thewaterfall.co/#t=nzujdf) in **Tours** and enable waterfall audio. One pass takes about 1 minute 45 seconds. To stay in one scene, open it from **Scenes** or the table below. Open **Apps → Sens0R → Synesthesia** to see its sample area and live levels.

![A lighthouse at night with the Light and Low roar traces, followed by an ice fall, furnace, paddle wheel and poppy banks.](../studio/synesthesia-scenes.webp)

| Scene | Source | What to listen for |
| --- | --- | --- |
| [The Beacon Holds Its Breath](https://thewaterfall.co/#p=xyihu2) | Light | The lantern brightens and the low roar ducks. Move the box to the hillside to hear the bass return. |
| [A Sliver of Cyan](https://thewaterfall.co/#p=o0w6a7) | Hue | Cyan ice opens the stereo reverb. Pick violet to move the effect to a different point in the sweep. |
| [Bellows Below the Falls](https://thewaterfall.co/#p=rtd5tz) | Warmth | Orange light at the furnace mouth takes the hiss out of the spray. Move the box to the blue fall to bring it back. |
| [Through the Spokes](https://thewaterfall.co/#p=18k2e0e) | Change | Motion ducks the field recording. Choose **Trigger** to see the separate pulse that lifts spray and mist after a lull. |
| [The Red Comes Back](https://thewaterfall.co/#p=1iiawrx) | Chroma | Color returning to the silver print drives up to 7 dB of master compression. Watch **Glue** release as the poppies fade. |

LFO A animates the picture in each scene. The sound follows the pixels inside the box. Try orbiting away from the subject while the animation runs.

## Play Afterimages with one hand

Start [Afterimages](https://thewaterfall.co/#t=1qokanb) or search **Scenes** for `#afterimages`. Each of the twelve scenes sends one picture level to two sound controls. One rises as the other falls. Leave the world running, turn on sound and move the box in **Sens0R → Synesthesia**. You can play the whole scene by moving that box.

| Try this scene | Move the box | Listen for |
| --- | --- | --- |
| [The Medusa Parasol](https://thewaterfall.co/#p=yo8zbt) | From the dark center to a colored jellyfish | Chroma widens the reverb and lowers the roar. |
| [Saturn Has a Loose Thread](https://thewaterfall.co/#p=1s8mqtp) | Across the moving edge of the mirror | Change brings up the spray and draws the reverb inward. |
| [The Last Disc in the Pool](https://thewaterfall.co/#p=xt9pen) | From a cyan reflection into the dark center | As Hue falls, the dotted echo recedes and the low water returns. |

To make a second version, keep the box still and use the eyedropper to pick a different color in the last scene. Compare the two versions in **A/B**.

## Duck the roar with light

1. Try **Hidden Sanctuary** with the simulation running. Open **Apps → Sens0R → Synesthesia**, or search Apps for **Synesthesia** and open **Sens0R**.
2. Choose **Light** and **Level**. Watch the graph respond to the whole picture. Tap the white water in the small preview to follow just that area.
3. Choose **Duck low roar**. Check the proposed **−40%** amount and the quiet and peak values. Choose **Add** to apply it. **Back to targets** or **Escape** cancels a new preview.
4. Watch the linked row show the saved and live values. Drag the box from bright water to dark rock. The roar should recover in the shadows. Enable waterfall audio to hear it. You can also watch the values with sound off.

Closing Sens0R leaves the sidechain running. Edit the linked row to change its amount or range. **Remove** disconnects that target and preserves any A–D modulation. Undo restores the edit on the same scene and A/B side.

![Sens0R sampling a bright patch of water. Light at 72% ducks Low roar from 78% to 49%.](../studio/synesthesia-sidechain.webp)

## Pick a color or area

The outline shows the cells used by all five picture sources. When the whole picture is selected, tap the preview to start a box one quarter of the frame’s width and height. Drag to move it, use **Sample size** to resize it, or press **Full frame** to reset the area. Use **Sample X** and **Sample Y** for precise positioning.

**Pick hue** holds the small preview while the scene and existing connections continue. Choose a colored point to set **Target hue** and select **Hue**. Gray has no hue, so you can try again. **Hue tolerance** widens or narrows the band around the chosen color. The eyedropper changes the color independently of the box.

With the preview focused, use the arrow keys to move the box or the eyedropper. Hold Shift for larger steps. Enter picks a color and Escape cancels the eyedropper.

| Source | What makes it rise |
| --- | --- |
| Light | More brightness in the box |
| Chroma | Stronger colors, with no response to black, white or gray |
| Warmth | More red than blue |
| Change | Larger differences between consecutive samples |
| Hue | More of the selected color, weighted by its intensity and closeness to the target hue |

## Follow a level or catch a flash

**Level** follows the signal continuously. For a slower response, open **Level and trigger settings** and increase **Follower attack** or **Follower release**.

**Trigger** emits one pulse on a rise through **Scene threshold**. Drag the dashed line just above the resting signal. For a burst of echo, choose **Hue → Trigger → Raise dotted echo**, then **Add**. Let the color fade before bringing it back. The signal must fall well below the line and the retrigger delay must expire before the next pulse. **Trigger decay** controls the tail.

A steady color cannot repeatedly fire. Starting, resuming and changing the sample area establish a baseline. Picking a different hue leaves the other sources running. Trim, timing and depth are shared with the other scene sensors.

## Use a color to compress a channel

1. Open **Apps → Mixer**. Select **Falls** to duck just the waterfall, or **Master** for the whole mix.
2. In the signal chain, choose **Add effect → Glue compressor** if the strip has no Glue yet. Switch Glue on and keep **Mix** above zero.
3. Set **Key** to **Synesthesia · follow → Chroma level**. Strong colors now turn the channel down. Watch the gain reduction meter as you adjust **Threshold** and **Limit**.
4. Choose **Open Sens0R** to move the sample box or change the detector settings. Glue reads the signal before scene depth. Switch the key back to **Self** to follow the strip again.

![Master Glue using Chroma level as the key, with 2.2 dB of gain reduction.](../studio/synesthesia-glue.webp)

## Other ways to connect

- Use **Map** for a different target. The quick suggestions only appear for free controls with room to move. A negative amount turns the destination down as the signal rises.
- Open **SC** on a visual control, water sound or supported effect. In the Sens0R matrix choose a **Synesthesia** level or trigger, check the range and add the connection. Editing a connected route takes effect immediately.

A visual target can change the next picture. Reduce the amount or move the box if the feedback gets too strong. The detector stops reading the picture when there are no active picture routes, Glue keys or visible Synesthesia preview.

[Sens0R](SENSOR.md) · [Input](INPUT.md) · [Effect chains](EFFECT-CHAINS.md) · [Guide](../GUIDE.md)
