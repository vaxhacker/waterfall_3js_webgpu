# PAN•FORD

PAN•FORD plays soft, low notes that are close to pure sines, with uneven gaps between them, over a very faint hum and a dark room.

Open **PAN•FORD** in Apps and press **Turn on**. If sound is off or the scene is paused, the switch starts playback. The bass keeps its Mixer fader, mute, sends and solo settings. If the first note is silent, check the strip and any soloed channels or returns. Press **Turn off** to stop the instrument. Its modulation connections stay in place for next time.

| Preset | What it plays |
| --- | --- |
| Slow ford | Eight notes in 12 bars, which is 30 seconds at the default 96 BPM. The longest gap is 5.5 seconds. A new scene starts here |
| Long wait | A note and its answer, much later the small note by itself, then half a minute without a new note. 32 bars |
| Step down | Two full notes, the second three semitones lower, a small one, and half a minute without a new note. 24 bars |
| Standing water | A quiet drone with one note against it in 24 bars |
| Far bank | One note in 24 bars with a 16 second hall |

Choosing a preset starts its phrase from the first note. It leaves a **Volume** you set alone. From zero it [finds a level](MIXES.md#new-sounds-find-their-level) that fits what plays. Presets also leave the mixer strip, Audio tempo and Root pitch as they are.

## The sound

Every note is two tones five cents apart. Each is a sine with a little of its second and third harmonic, at 20% and 6%. It comes in within about 50 milliseconds, opens a gentle low-pass, sways 3.6 times a second and fades. Notes ring into each other. Under them lies a chord of sines on the shared Root pitch. Nothing is recorded or sampled.

## The page

Every control is on one page. The big knobs are the ones to try first. A control that does nothing at the moment is dimmed in its place.

| Group | Control | What you hear |
| --- | --- | --- |
| Notes | **Pitch** | Every note moves, up to an octave either way from the shared Root pitch. A sounding note bends, and in a gap you hear a new one. The hum stays where it is |
| | **Length of loop**, **Notes per loop**, **Tempo** | How often notes come. Loops are one to 32 bars. At zero notes the bass only plays when you ask it to |
| | **Pattern** | Which notes follow each other |
| | **First note**, **Silence at end** | Where the loop is empty. **Turn on** always plays the first note at once |
| | **Behind the beat** | How late each note comes |
| | **Kick, splash or LFO plays a note** | Press it, then connect an LFO or the sidechain in the bottom line |
| Tone | **Depth**, **Overtones** | The deep part of a note and the brighter tones above it. More overtones help small speakers. At zero a note is a pure sine |
| | **Note length**, **Attack** | How long a note rings and how firmly it starts |
| Movement | **Pulse**, **Pulse speed** | A throb in each note |
| | **Drift** | Small changes from loop to loop. The first pass is played as written |
| | **Background hum** | The chord under the notes |
| Echo | **Fade time**, **Amount**, **Darkness** | How long the echo rings, how loud it is and how fast it loses its brightness |
| | **Notes with echo** | At 25% every fourth note has one. At 100% they all do, and so does the hum |
| | **Type** | **Room** is one wide echo. **Spring** repeats each note, a little darker each time |
| | **Repeat timing**, **Repeat in seconds**, **Repeat in beats** | The time between Spring repeats, at most eight seconds |
| | **Stop echo** | The ringing echo ends now |
| Output | **Volume**, **Fader** | The level of the bass itself, and of its channel in the Mixer |
| | **Mute**, **Solo** | Silence the bass, or hear only the bass |
| | **Send A**, **Send B** | How much goes into the Mixer's shared echo and shared reverb |

The five presets are the keys at the top. The orange key plays one note and is named after its pitch.

Drag a knob, step it with the arrow keys, or click its value to type. Double-click to reset it. The line at the bottom belongs to the control you touched last: connect LFO A to D or the sidechain (SC), hold one of them to set its amount and range, or pin it to Favorites.

The glass shows the running waterfall with one loop drawn over it: the bass in white, its overtones in green and the echo in blue. The bright point is the live position and grows with the level of the bass. Drag the amber handle sideways to move the first note and up or down for **Depth**. Drag the mint one for **Fade time**. With reduced motion the display moves twice a second.

## The echo

The echo listens after the strip's devices and pan. It follows the strip fader, mute and solo, and it goes with its scene, however another one takes over. **Volume** at zero lets the last echo ring out. **Amount** at zero, **Stop echo**, **Turn off** and a pause end it. Neither network can gain level: each pass loses some, and a soft ceiling limits what enters a delay line.

The strip's send to Return B starts closed, since PAN•FORD brings its own echo. Raise it to add the shared reverb.

The notes and their echo skip Master Tone and the deck’s soft peak guard. That keeps the sine wave clear when the water gets loud. Master Tape and EQ do apply. While PAN•FORD or its last echo sounds they work after Master volume, on the whole mix, so Tape at a high Saturation changes the level of the water by a few decibels until then. The strip's own effects in the Mixer apply too, and so does Swing.

Through Master 55 the bass plays at its normal gain. Above 55, PAN•FORD can lower its notes and echo when the rest of the scene needs room. A 5 ms delay lets it anticipate loud peaks. The other instruments keep their levels.

A browser without audio worklets plays the instrument without its echo.

## What was measured

Chrome rendered these through the full mixer with every other source at zero.

- A single dry note follows the approved clip within 0.5 dB in level and harmonics once one gain is taken out. The tail of a note follows it within a few decibels for five seconds. The clip's room is random, so no two of its renders agree closer than that.
- One minute of the first preset at Volume 80% has no step or click, and an offset of 0.000003.
- Switched on in the middle of a phrase, the first note is there within 40 milliseconds.
- At Master 100, PAN•FORD keeps at least 25% of its gain, even under loud water. The maximum reduction is about 12 dB. The fixed playback guard begins to soften peaks at 0.578125 of full scale. The loud-water test at 24, 44.1 and 48 kHz checks that fewer than 1% of samples reach that region. This measures playback protection. A floating-point export taps the mix before the guard.

Run `node --test tests/pan-ford.test.mjs` for phrases, presets and the two networks. Run `node tests/pan-ford-render.mjs` for the renders. [pan-ford-device.mjs](../../tests/pan-ford-device.mjs) checks the window.

The sound, figures and presets are original.
