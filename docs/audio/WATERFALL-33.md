# WATERFALL-33

A small vector synthesizer. Open **Apps → Voices & drones → WATERFALL-33** and press **Vapor**, **Chimes** or **Engine**. Press the lit button again to turn it off.

Every note plays four elements at once, one for each corner of the field. **Drag the stick** to hear more of one and less of the others. In a corner that element is alone.

| Sound | Plays | Upper corners | Lower corners |
| --- | --- | --- | --- |
| Vapor | Slow chords, two bars each | Voices, Glass | Strings, Hollow |
| Chimes | Struck eighths over a low note | Breath, Bell | Pluck, Tine |
| Engine | A bass line with short chords | Digital, Metal | Square, Wood |

## Let the stick travel

Choose **Circle**, **Eight**, **Corners** or **Wander** under the field. The path goes round the place where you put the stick. **Size** sets how far, and **Length** how many bars it takes. It always starts on a bar line. **Stay** holds the stick still.

**Left–right** and **Down–up** also take an LFO or the sidechain, like any other setting.

## Shape the sound

At their middle, **Dark–bright**, **Attack** and **Release** leave a sound as written. **Detune** pulls the two sides of every note apart until they beat. **Chorus** and **Width** set how wide it is.

Notes follow the root pitch and tempo in Орбита. The strip sends to Return B (Reverb) from the start, and the reverb itself belongs to the scene.

## Sample card

Open **Sample card** and choose a single pitched note for each left corner. Try **Vapor**, set Size to zero, move the stick all the way left and drag up and down. **Bypass** compares the two new waves with the original pair. Move the stick right to hear Glass and Hollow on their own.

From the [Legowelt Yamaha SY35 pack](https://www.legowelt.org/samples/), try `Synth-ArtVoice1.wav` in the upper left and `Synth-MysteryBell3hiAndLoud.wav` in the lower left. Set the recorded pitches near 262.7 and 262.1 Hz. Switch to Eight and raise Size to hear the waves pass into the two FM voices. See the [local WAV guide](DUPLOWELT.md#play-your-own-sounds) for import limits and permissions.

The synth finds a strong section about ten periods long and measures its harmonics. It draws one repeating cycle in several pitch bands. The sound keeps the program’s own pitch, envelope and motion. Loading another note during a chord fades between waves over 35 ms. Local sounds are shared across the three programs in this tab. Saved scenes carry the stick position and sound settings alone.

## How it works

The left corners read [waves](../../src/sim/wf33-tables.ts) computed from a list of harmonics. In the right ones a sine wave bends another. The stock sounds use no recordings. An [audio worklet](../../src/sim/wf33-kernel.ts) plays up to 28 notes. Nothing loads or runs while Volume is at zero.

It is a limited take on the vector synthesizers of about 1990: three sounds in place of banks, and drawn paths in place of recorded ones.

Run `node --test tests/wf33.test.mjs`.
