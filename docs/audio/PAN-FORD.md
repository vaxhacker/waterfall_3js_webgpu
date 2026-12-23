# PAN•FORD

PAN•FORD plays a few very low bass notes, then leaves room. Every note is a recording of a finger on the low string of a hollowbody bass. Now and then one escapes into a long dark tail. The tail belongs to the mixer, so the last note of one scene can fade across the next.

With playback and audio running, open **PAN•FORD** in Apps and choose a preset. The choice plays one note at once, since the phrase may start with half a minute of silence. The first choice raises **Level** if it was at zero. Later choices leave Level alone. Presets also leave the mixer strip, Audio tempo and Root pitch as they are.

| Preset | What it plays |
| --- | --- |
| Slow ford | Six bars of silence, one full note just behind the beat, a small stopped answer in bar 8, silence. 12 bars, which is 30 seconds at the default 96 BPM. A new scene starts here |
| Long wait | Sixteen bars of silence, a note and its answer, and much later the small note by itself. 32 bars |
| Step down | Two full notes in 24 bars, the second three semitones lower, and a stopped one |
| Standing water | A quiet drone with one note against it in 24 bars |
| Far bank | One note in 24 bars, always with a 16 second hall |

## The recordings

The notes come from Karoryfer's [Black And Blue Basses](https://shop.karoryfer.com/pages/free-black-and-blue-basses), released under CC0 1.0. They are finger-played takes of B, D, E, G and A on the lowest strings, between 31 and 55 Hz. Other notes retune the nearest take by one semitone. D has four full and four stopped takes, the others three and two, so a repeat is a different pluck.

[pan-ford-takes.mjs](../../build/pan-ford-takes.mjs) prepares them once with [pan-ford-note.mjs](../../build/pan-ford-note.mjs): some weight below 56 Hz, a little warmth, less treble above 390 Hz after the first 40 milliseconds of the pluck, and a fade at the end. The app plays the result as it is. All 28 files take 718 kB. A phrase fetches only the pitches it needs, and only while PAN•FORD is above zero. The first preset needs 192 kB.

There is no synthesized bass under the notes.

## Shape the phrase

- **Figure** picks which notes answer each other. A **stopped** note is a small one, cut short by the hand.
- **Phrase** sets one to 32 bars at Audio tempo. **Pace** sets how many notes share it. At zero the player rests and the hand key still plays.
- **Entry** delays the first note. **Silence** keeps the end of the phrase free of new ones. **Late** sets how far a note sits behind the beat.
- **Drift** lets each repeat wander a little in time and strength. The first pass is played as written.
- **Root** counts up from the shared Root pitch. Notes always fold into the octave above the low B.
- A new note ends the one before it, as on one string.

## Shape the sound

**Depth**, **Harmonics** and **Touch** leave the recording alone at 50%. Depth takes away or adds weight below 60 Hz. Harmonics turns the string itself down or up. Touch makes the finger softer or harder. **Length** stops the string sooner. **Pulse** moves the level and **Rate** is its speed. **Hum** holds a synthesized drone of a root, a fifth and an octave under everything. It is off unless you raise it or choose Standing water.

## The console

The glass shows the running waterfall. Over it lies one phrase, bar by bar: the notes in white, their harmonics in green and the tail in blue. They are drawn from the settings. The bright point is the live position and grows with the level of the bass. Bar, **Next note**, **Tail** and the pitch come from the sound that is playing.

- Drag the amber handle sideways to move the first note and up or down for its **Depth**. Drag the mint one to stretch the tail.
- **Generator**, **Synthesis**, **Movement** and **Tail** each open in the strip below. Press the heading again, press open water or press Escape to go back.
- Drag a knob or a graph, step it with the arrow keys, or click its reading to type.
- Press a control to see what moves it: LFO A to D, the sidechain, **Mod** for amount and range, and the pin. Under **First note**, **Strike** lets a kick, a splash or an LFO play a note.
- The orange key plays one low note on the root and is named after it.
- The wave button shows one line at a time. The button beside it has the level, mute, solo and sends.

With reduced motion the display moves twice a second.

## The tail

**Echoes** chooses how many notes go into the tail. A quarter sends every fourth note and leaves the others dry. **Space** is a wide hall. **Spring** sends each hit round and round, a little darker each time. **Returns** sets the time between repeats, in **Beats** or **Free** in seconds. A synced return never exceeds eight seconds.

The tail listens after the strip's devices and pan. It follows the strip fader, mute and solo. It passes through the shared Master devices and limiter. The strip's send to Return B starts closed, since PAN•FORD brings its own reverb. Raising that send gives you a second reverb that ends with its scene, like any other.

The notes skip the shared Overdrive, Tone cutoff and Dotted echo, and the soft peak guard behind them, which would flatten a deep note. They also ignore Swing, since **Late** sets their place behind the beat.

| When | The dry sound | The tail |
| --- | --- | --- |
| A tour cuts, fades or morphs, or you press Next | Stops or fades with its scene | Rings on, in any scene |
| You load another scene by hand | Changes to the new settings | Rings on |
| Level goes to zero | Fades in a moment | Rings on |
| You jump to another cue in a tour | Stops with the cut | Ends with the cut |
| You press **Clear** | Keeps playing | Ends. New notes start a fresh one |
| You mute the PAN•FORD strip | Silent | Silent |
| The next scene mutes the strip or solos another | Stops with its scene | Rings on |
| You pause, stop or turn audio off | Silent | Ends. It does not come back when you resume |

A tail keeps the settings of the scene that made it. The new scene's Master level can lower it, never raise it. It lasts one and a half times **Decay**, at most 42 seconds. Up to three tails ring after their scenes. A fourth fades the oldest over about half a second. Neither network can gain level: each pass loses some, and a soft ceiling limits what enters a delay line.

A browser without audio worklets plays the instrument without its tail.

## Sounding Line

This two-scene tour runs at 64 BPM over a river turned well down. **Slack Tide** plays a low note and its small answer, waits, and plays the note again. Only that last one goes into the hall. Two and a half seconds later the scene cuts to **The Far Bank**, which has no PAN•FORD of its own and hears the rest of it.

## What was measured

Chrome rendered these through the full mixer with every other source at zero.

- The first preset at 96 BPM and Level 100% matches the approved 30 second clip with one gain of −2.3 dB for the Master fader. What differs is 49 dB below the notes. A single low D differs by 51 dB below.
- A repeated phrase plays at −23 dB and its rests are digital silence.
- An echo of the first preset is 22 dB below its note, and 14 dB below in Far bank.
- After a hard cut, a four second morph and a 1.5 second fade to a scene without PAN•FORD, the tail is identical to the same note left alone.
- Cutting between a note and an empty scene every three seconds keeps the same loudness for a minute.
- With every PAN•FORD level and Master at full, no preset passes 0.70 of full scale.

Run `node --test tests/pan-ford.test.mjs` for phrases, presets and the two networks. Run `node tests/pan-ford-render.mjs` for the renders. [pan-ford-device.mjs](../../tests/pan-ford-device.mjs) checks the window.

The figures, presets and tour are original. The bass recordings are Karoryfer's.
