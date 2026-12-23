# PAN•FORD

PAN•FORD plays soft, low notes that are close to pure sines, with uneven gaps between them, over a very faint hum and a dark room. The room belongs to the mixer, so the last note of one scene can fade across the next.

Open **PAN•FORD** in Apps and press **Turn on**. The first note sounds at once. If sound is off or the scene is paused, the switch starts both. If the bass was at zero, the switch also turns every other sound off, so the water does not cover it. Press **Water** to bring them back, and **On** to stop the bass.

| Preset | What it plays |
| --- | --- |
| Slow ford | Eight notes in 12 bars, which is 30 seconds at the default 96 BPM. The longest gap is 5.5 seconds. A new scene starts here |
| Long wait | A note and its answer, much later the small note by itself, then half a minute without a new note. 32 bars |
| Step down | Two full notes, the second three semitones lower, a small one, and half a minute without a new note. 24 bars |
| Standing water | A quiet drone with one note against it in 24 bars |
| Far bank | One note in 24 bars with a 16 second hall |

Choosing a preset starts its phrase from the first note. It leaves Level alone unless that was at zero. Presets also leave the mixer strip, Audio tempo and Root pitch as they are.

## The sound

Every note is two tones five cents apart. Each is a sine with a little of its second and third harmonic, at 20% and 6%. It comes in within about 50 milliseconds, opens a gentle low-pass, sways 3.6 times a second and fades. Notes ring into each other. Under them lies a chord of sines on the shared Root pitch. Nothing is recorded or sampled.

## Shape the phrase

- **Figure** picks which notes answer each other. 
- **Phrase** sets one to 32 bars at Audio tempo. **Pace** sets how many notes share it. At zero the player rests, and the switch and the hand key play single notes.
- **First note** delays the first note in a scene. The switch plays it at once whatever this says. **Silence** keeps the end of the phrase free of new ones. **Late** sets how far a note sits behind the beat.
- **Drift** lets each repeat wander a little in time and strength. The first pass is played as written.
- **Root** moves the notes up to an octave either way from the shared Root pitch. A sounding note moves with it, and in a gap you hear a new one. The hum stays where it is.

## Shape the sound

**Depth** turns the fundamental down or up. **Harmonics** sets the tones above it: zero leaves pure sines, and higher values help on small speakers. **Touch** makes the start of a note softer or harder. **Length** lets notes fade sooner or later. **Pulse** moves their level and **Rate** is its speed. **Hum** sets the chord beneath.

## The console

The glass shows the running waterfall. Over it lies one phrase, bar by bar: the notes in white, their harmonics in green and the tail in blue. They are drawn from the settings. The bright point is the live position and grows with the level of the bass. Bar, **Next note**, **Tail** and the pitch come from the sound that is playing.

- Drag the amber handle sideways to move the first note and up or down for its **Depth**. Drag the mint one to stretch the tail.
- **Generator**, **Synthesis**, **Movement** and **Tail** each open in the strip below. Press the heading again, press open water or press Escape to go back.
- Drag a knob or a graph, step it with the arrow keys, or click its reading to type.
- Press a control to see what moves it: LFO A to D, the sidechain, **Mod** for amount and range, and the pin. Under **First note**, **Strike** lets a kick, a splash or an LFO play a note.
- The orange key plays one note on the root and is named after it.
- The round key holds or resumes the scene. Resuming starts the phrase from its first note.
- The wave button shows one line at a time. The button beside it has the level, mute, solo and sends.

With reduced motion the display moves twice a second.

## The tail

**Echoes** chooses how many notes go into the tail. At 100% all of them do, and the hum as well. A quarter sends every fourth note and leaves the others dry. **Space** is a wide hall. **Spring** sends each hit round and round, a little darker each time. **Returns** sets the time between repeats, in **Beats** or **Free** in seconds. A synced return never exceeds eight seconds.

The tail listens after the strip's devices and pan. It follows the strip fader, mute and solo. It passes through the shared Master devices and limiter. The strip's send to Return B starts closed, since PAN•FORD brings its own reverb. Raising that send gives you a second reverb that ends with its scene, like any other.

The notes skip the shared Overdrive, Tone cutoff and Dotted echo, and the soft peak guard behind them, which bends a sine and pulls it down when the water is loud. The window shows none of these controls. The strip's own effects in the Mixer do apply, and so does Swing.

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

- A single dry note follows the approved clip within 0.5 dB in level and harmonics once one gain is taken out. The first 20 milliseconds of a voice that has just been built come in up to 4 dB softer. The tail of a note follows it within a few decibels for five seconds. The clip's room is random, so no two of its renders agree closer than that.
- One minute of the first preset at Level 80% has no step or click, and an offset of 0.000003.
- Switched on in the middle of a phrase, the first note is there within 40 milliseconds.
- After a hard cut, a four second morph and a 1.5 second fade to a scene without PAN•FORD, the tail is identical to the same note left alone.
- With every PAN•FORD level and Master at full, the Master limiter holds all presets at 0.70 of full scale.

Run `node --test tests/pan-ford.test.mjs` for phrases, presets and the two networks. Run `node tests/pan-ford-render.mjs` for the renders. [pan-ford-device.mjs](../../tests/pan-ford-device.mjs) checks the window.

The sound, figures, presets and tour are original.
