# WF-33

A small vector synthesizer. Open **Apps → Voices & drones → WF-33** and press **Vapor**, **Chimes**, **Engine** or **Brine**. Press the lit button again to turn it off.

Every note plays four elements at once, one for each corner of the field. **Drag the grip** to pivot the stick toward a voice. Double-click the grip to center both axes. Any path or modulation keeps running around that center. Click the pad to set the blend directly. Hold Shift while dragging for fine adjustments. In a corner that element is alone.

| Sound | Plays | Upper corners | Lower corners |
| --- | --- | --- | --- |
| Vapor | Slow chords, two bars each | Voices, Glass | Strings, Hollow |
| Chimes | Struck eighths over a low note | Breath, Bell | Pluck, Tine |
| Engine | A bass line with short chords | Digital, Metal | Square, Wood |
| Brine | Slow chords, two bars each | Bird, Gong | Pond, Pulse |

## Brine

Press **Stay** and start at the lower left. Drag up to hear the fifth harmonic stand out in Bird. Move right for the quick attack of Gong, then down for a low, slow pulse. For a slow drift under **Field recorder → River falls**, try **Eight**, **Length** 8 bars and **Volume** 18%.

Brine uses four single tones from [Legowelt’s instrument packs](https://www.legowelt.org/samples/). Bird and Pond come from the SY35’s `Synth-Gardenbird1.wav` and `Synth-DuckPond3.wav`. Gong and Pulse come from Legowelt and Elektrovolt’s JV-2080 `atmos-NoordzeeGong 3.wav` and `ethno-DiepzeePuls 2.wav`.

The [tables](../../packages/waterfall-core/src/sim/wf33-tables.ts) store relative strengths of up to 24 harmonics. Each profile combines five half-second Hann windows across the attack and body of the tone. The oscillators supply their own pitch, phase and envelopes. No sample files are needed.

![WF-33 joystick with Chimes selected and a circular path](../studio/wf33-stick.webp)

## Let the stick travel

Choose **Circle**, **Eight**, **Corners** or **Wander**. The path goes round the place where you put the stick. **Size** sets how far, and **Length** how many bars it takes. It always starts on a bar line. **Stay** holds the stick still.

The display shows the current X and Y position. The four bars show the blend in reading order, from the upper left to the lower right. Use **X** for left–right and **Y** for down–up. **Center** resets both axes and keeps the path running.

## Shape the sound

Drag a fader, tap its scale or use the arrow keys. Click the number to type a value. Double-click the fader to reset it. At their middle marks, **Bright**, **Attack** and **Release** leave the sound as written. **Chorus** and **Width** set how wide it is.

Press **Routing** above the instrument to connect an LFO or the sidechain, or pin a control to Favorites.

Notes follow the root pitch and tempo in Орбита. The strip sends to Return B (Reverb) from the start, and the reverb itself belongs to the scene.

## How it works

All four corners of Brine and the left corners of the other sounds read [waves](../../packages/waterfall-core/src/sim/wf33-tables.ts) computed from a list of harmonics. In the remaining corners a sine wave bends another. There are no recordings. An [audio worklet](../../packages/waterfall-core/src/sim/wf33-kernel.ts) plays up to 28 notes. Nothing loads or runs while Volume is at zero.

It is a limited take on the vector synthesizers of about 1990: four sounds in place of banks, and drawn paths in place of recorded ones.

Run `node --test tests/wf33.test.mjs`.
