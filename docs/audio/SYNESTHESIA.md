# Synesthesia

Use a change in the picture to move a control. For example, a warm flash can briefly open up the echo of the waterfall.

1. Open **Sens0R** and choose **Synesthesia**. Choose **Hue** and set the target hue to orange. A wider tolerance includes more neighboring colors.
2. Use **Sample size** to narrow the view and **Sample X** and **Sample Y** to put it over the part of the picture to watch.
3. Click **SC** on **Dotted echo**. Choose **Hue** as a trigger and set its amount. Check the quiet and peak values, then select **Connect**. Closing the panel before connecting discards the new route.
4. Under **Level and trigger settings**, set the scene threshold just above the resting signal. Let the signal drop and bring the orange back. Adjust **Trigger decay** for a longer or shorter tail.

## What the signal measures

| Source | What makes it rise |
| --- | --- |
| Light | A brighter picture |
| Chroma | More color intensity |
| Warmth | More red than blue |
| Change | Increasing differences between consecutive samples |
| Hue | More of the chosen hue, weighted by its intensity and distance from the target. Gray has no effect. |

**Level** follows the signal with the scene attack and release. **Trigger** sends one pulse when the signal rises through the threshold. The signal has to fall well below the threshold and the retrigger delay has to expire before another pulse can fire. A steady color can hold a level. It cannot keep triggering from the passage of time. The first sample after a gap or a change of region establishes a baseline.

## Shared controls

The SC panel, **Input** and **Sens0R** use the same fields for source, amount and range. A negative amount reverses the motion. Editing a connected route takes effect immediately. **Disconnect** removes its sidechain connection and leaves A–D alone. Scene timing, trim and depth are shared with the other scene sensors.

Picture sources can move visual controls and selected water sounds and effects. They do not create notes, strike instruments or advance a score. A visual change can affect the sampled picture on the next frame. Use a smaller amount or choose a different sample area if that feedback is too strong.
