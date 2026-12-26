# WF-33

A small vector synthesizer. Open **Apps → Voices & drones → WF-33** and press **Vapor**, **Chimes** or **Engine**. Press the lit button again to turn it off.

Every note plays four elements at once, one for each corner of the field. **Drag the grip** to pivot the stick toward a voice. Double-click the grip to center both axes. Any path or modulation keeps running around that center. Click the pad to set the blend directly. Hold Shift while dragging for fine adjustments. In a corner that element is alone.

| Sound | Plays | Upper corners | Lower corners |
| --- | --- | --- | --- |
| Vapor | Slow chords, two bars each | Voices, Glass | Strings, Hollow |
| Chimes | Struck eighths over a low note | Breath, Bell | Pluck, Tine |
| Engine | A bass line with short chords | Digital, Metal | Square, Wood |

![WF-33 joystick with Chimes selected and a circular path](../studio/wf33-stick.webp)

## Let the stick travel

Choose **Circle**, **Eight**, **Corners** or **Wander** under the field. The path goes round the place where you put the stick. **Size** sets how far, and **Length** how many bars it takes. It always starts on a bar line. **Stay** holds the stick still.

**Left–right** and **Down–up** also take an LFO or the sidechain, like any other setting.

## Shape the sound

At their middle, **Dark–bright**, **Attack** and **Release** leave a sound as written. **Chorus** and **Width** set how wide it is.

Notes follow the root pitch and tempo in Орбита. The strip sends to Return B (Reverb) from the start, and the reverb itself belongs to the scene.

## How it works

The left corners read [waves](../../src/sim/wf33-tables.ts) computed from a list of harmonics. In the right ones a sine wave bends another. There are no recordings. An [audio worklet](../../src/sim/wf33-kernel.ts) plays up to 28 notes. Nothing loads or runs while Volume is at zero.

It is a limited take on the vector synthesizers of about 1990: three sounds in place of banks, and drawn paths in place of recorded ones.

Run `node --test tests/wf33.test.mjs`.
