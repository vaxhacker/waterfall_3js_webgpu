# Gate

Lets a sound through while it is loud, and closes when it gets quiet. Open **Mixer**, select an instrument, a return or Master, then choose **Add effect → Gate**. It works alone or together with any other effect, in any order.

The picture shows the sound of the last seconds. Drag the yellow line: whatever rises above it opens the gate. Water that got through is bright, water that was held back is dull.

| Sound | Made for |
| --- | --- |
| Clean pauses | Anything with noise between the notes. The place to start. |
| Tight drums | Hits only, with the ring after them cut short. |
| Cut the room | Behind **Reverb** on a drum: a big room that stops at once. |
| Step back | Water and voices. The quiet parts get softer and stay audible. |

## Controls

- **Floor** is what is left while the gate is closed. All the way down is silence.
- **Attack** is how fast it opens, **Release** how fast it closes, and **Hold** how long it waits before that.
- **Ignore below** makes it deaf to deep sounds. About 40 Hz is enough against rumble, and about 200 Hz against a kick next door. The sound itself keeps its lows.

## Engineering notes

The [kernel](../../packages/waterfall-core/src/audio/gate-kernel.ts) runs in an AudioWorklet and adds no delay. Both ears share one level, so the stereo picture stands still. The gate begins to close 4 dB below the line, which keeps a sound near the line from making it flutter.

Master's effects come after the volume. There the line moves with the volume, the listener's own limit and the pull of the falls, so turning the sound down never closes the gate. **Ignore below** is a filter of 24 dB per octave.
