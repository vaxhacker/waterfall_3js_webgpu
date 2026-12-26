# AUDIOWARMER

One big dial that makes a sound warm and thick. Open **Mixer**, select an instrument, a return or Master, then choose **Add effect → AUDIOWARMER**. It works alone or together with any other effect, in any order.

Turn up **Heat**. Loud parts are pressed together and grow rich in harmonics, while the loudness stays about the same. That way you hear the warmth and not just more level.

The left needle shows how hot the sound goes in, the right one by how much it is pressed. The warm colors of the pool spread as the sound takes more heat.

| Sound | Made for |
| --- | --- |
| Bath temperature | Anything. The place to start. |
| Drums in hot water | Drums. Fast, with lows, middles and highs apart. |
| Slow and thick | Drones, strings and voices. |
| Boiling over | Sounds that may burn. |

## Controls

- **Low** and **High** come before the heat, so more bass also makes the whole sound move with it.
- **Speed** sets how fast the sound springs back. After a short hit it is always faster than after a long loud part.
- **One band** presses the whole sound at once. **Three bands** keep a kick from pulling the rest down.
- **Ceiling** is the loudest the effect lets out, whatever the other dials do. **Output** comes just before it.
- On **Master** the volume of the whole scene comes first. Turning it down makes the sound quieter and keeps it as warm.
- **Mix** blends in the original. A preset leaves Mix and power as they are.

## Next to Glue and Tape

**Glue** holds a mix together and adds no color of its own. **Tape** adds the color and the wobble of a machine, and has no compressor. AUDIOWARMER presses and colors at once from one dial, without wobble, and keeps the loudness level.

## Engineering notes

The [kernel](../../src/sim/audiowarmer-kernel.ts) runs in an AudioWorklet. The bend that adds harmonics and the ceiling run at four times a common sample rate, so that new harmonics do not fold back into the sound. Highs are lifted into the bend and lowered behind it, which makes them turn soft first. The gain that keeps the loudness compares the sound before and after over about a second and a half.
