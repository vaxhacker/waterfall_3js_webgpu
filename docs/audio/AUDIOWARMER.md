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

## Vintage model

Open the selector above **Low**, **High** and **Speed**. Each strip remembers its own model. Browsing only draws the selected circuit. Click a name or press Enter to hear it. Escape keeps the current choice.

| Model | What changes | Try it on |
| --- | --- | --- |
| Original | The original soft bend and bright shelf. This is the default for new inserts and earlier saves. | An existing mix |
| Studio 15 | A 15 ips tape response with a 63 Hz head bump, magnetic memory and softened highs | Bright drums |
| Triode | A single-ended valve adds even harmonics and changes bias as notes sustain | A voice or a lead |
| Line Iron | A transformer core saturates low notes earlier than high ones | A bass line |
| Germanium | An opposed diode pair with a firm knee and rounded highs | A parallel drum return |

The dashed trace is a 240 Hz test tone. The solid trace shows the color stage at the current Heat setting. The display normalizes both peaks so the shape is easy to compare. It runs silently and uses no audio input.

## Controls

- **Low** and **High** come before the heat, so more bass also makes the whole sound move with it.
- **Speed** sets how fast the sound springs back. After a short hit it is always faster than after a long loud part.
- **One band** presses the whole sound at once. **Three bands** keep a kick from pulling the rest down.
- **Ceiling** is the loudest the effect lets out, whatever the other dials do. **Output** comes just before it.
- On **Master** the volume of the whole scene comes first. Turning it down makes the sound quieter and keeps it as warm.
- **Mix** blends in the original. A preset leaves the model, Mix and power as they are.

## Next to Glue and Tape

**Glue** holds a mix together and adds no color of its own. **Tape** adds the color and the wobble of a machine, and has no compressor. AUDIOWARMER presses and colors at once from one dial, without wobble, and keeps the loudness level.

## Engineering notes

The [kernel](../../src/sim/audiowarmer-kernel.ts) oversamples the color stage and ceiling to reduce aliasing. A 12 ms crossfade changes models during playback. A change during that fade queues the latest choice. The envelopes, level matching, mix and ceiling stay common to all five models.

The [color stages](../../src/sim/audiowarmer-color.ts) approximate circuit families. They use a magnetic feedback path, a loaded three-halves valve law with cathode recovery, a frequency-dependent saturating core or a tabulated diode equation. These are original emulations. Their coefficients have not been calibrated to a specific physical unit.
