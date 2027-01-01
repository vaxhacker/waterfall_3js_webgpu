# FUMAR0LE

Two filters that move by themselves. Open **Mixer**, select a source, a return or Master, then choose **Add effect → FUMAR0LE**. It starts as a warm low pass that opens and closes over two bars.

The ridge on the picture is what the filters do to the sound, from 20 Hz on the left to 20 kHz on the right. The glow inside it is the sound that comes out. Steam rises where the two vents stand at this moment. Sound near either open vent lights up the falling water. Turn on reduced motion to keep the valley still. You can still drag the handles or use arrow keys. Hold Shift for finer steps.

## Try it

1. Put it on **Falls** and pick **Warm breath**. Drag vent **1** left and right, then up until the water starts to sing.
2. Put it on the drums and pick **Hits open it**. **Follow hits** says how far each hit opens the filter, **Fall back** how fast it closes. It finds the level by itself, so a quiet strip moves as far as a loud one.
3. Put it on a drone and pick **Slow window**. The two vents go against each other over eight bars.

| Sound | Made for |
| --- | --- |
| Warm breath | Water and rain. A low pass that breathes over two bars. |
| Two voices | Water, wind and noise. Two notes that pass each other, set apart in the two ears. |
| Hits open it | Drums. Dark between the hits, open on them. |
| Slow window | Drones and pads. A window of sound that opens and closes. |
| Pressure steps | Drums and bass. The same eight steps in every bar. |

## Controls

- **Vent 1 and 2.** Low, band or high pass, notch or bell. **Steep** makes the first three fall twice as fast. **Peak** lifts the sound at the frequency. Above 90% the filter holds its own note while sound comes in.
- **Sweep** moves both vents in time with the scene, **One turn** sets its length. Pick a picture of whole bars or pulses within a bar. The time above the menu follows the scene tempo. **Follow hits** moves them with the loudness. Both can go below zero, which turns the direction around.
- **Vent 2 goes along** sets how much of that movement the second vent takes. Below zero it goes the other way.
- **In a row / Side by side**, **Left and right**, **Drive** and **Mix**.

On **Master** the volume of the whole scene comes first. Turning it down turns everything down, also a vent that holds its own note.

Every dial can also be moved by an LFO, a macro or the sidechain. A preset leaves Mix and power as they are.

## Engineering notes

The [kernel](../../packages/waterfall-core/src/sim/fumarole-kernel.ts) runs in an AudioWorklet at twice a common sample rate. Each filter is a state-variable filter without a delay in its loop. The louder a peak rings, the more it is damped, and high notes sooner than low ones. The curve on the face and the [test](../../tests/fumarole.test.mjs) against the sound use the same [function](../../packages/waterfall-core/src/sim/fumarole-design.ts).

The worklet loads when the effect is first heard. Where worklets are missing the dry sound passes.
