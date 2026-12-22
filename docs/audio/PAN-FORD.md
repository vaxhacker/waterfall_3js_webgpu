# PAN•FORD

PAN•FORD writes slow bass phrases and plays them by itself. Its long tail belongs to the mixer, so the last note of one scene can fade across the next.

With playback and audio running, open **PAN•FORD** in Apps and choose a preset. The first choice raises **Level** if it was at zero. Later choices leave Level alone. Presets also leave the mixer strip, Audio tempo and Root pitch as they are.

| Preset | What it plays |
| --- | --- |
| Slow ford | Three notes in four bars, then room for them to fade |
| Standing water | A restrained drone. The root hums under two long notes in sixteen bars |
| Low water dub | Five clipped notes in two bars, answered by the spring |
| Dry dock | A four-note descent with no tail |
| One boom | One hit every sixteen bars with a 17 second tail |
| Caught in the coil | One hit every eight bars that circles the spring once a bar |

## Shape the phrase

- **Interval** picks one of ten figures. Every repeat plays the same notes.
- **Phrase** sets one to sixteen bars at Audio tempo. **Pace** sets how many notes share it. At zero the generator rests and **Boom** still plays.
- **Entry** delays the first note. **Silence** keeps the end of the phrase free of new ones. **Hold** and **Decay** decide how far a note reaches.
- **Hum** holds the root under everything. Leave it at zero to keep the silences empty.

## Shape the sound

**Depth** is the pure fundamental. **Harmonics** adds partials that a small speaker can play, and **Filter** decides how many pass. **Glide** slides between notes. **Drift** lets pitch and tone wander over about half a minute. **Pulse** moves level and brightness together, once every **Rate** beats.

The rim of the glass is one phrase. The arcs are its notes. The three waves are recent samples of the harmonics, the fundamental and the tail, and their height follows the level in decibels. The falls behind them bend with the fundamental. With reduced motion the waves and the water hold still.

## The tail

**Space** is a wide hall. **Spring** sends each hit round and round, a little darker each time. With **Bar sync** on, **Return beats** sets the time between repeats. With it off, **Return time** sets it in seconds. A synced return never exceeds eight seconds.

The tail listens after the strip's devices and pan. It follows the strip fader, mute and solo. It passes through the shared Master devices and limiter. The strip's send to Return B starts closed, since PAN•FORD brings its own reverb. Raising that send gives you a second reverb that ends with its scene, like any other.

| When | The dry sound | The tail |
| --- | --- | --- |
| A tour cuts, fades or morphs, or you press Next | Stops or fades with its scene | Rings on, in any scene |
| You load another scene by hand | Changes to the new settings | Rings on |
| Level goes to zero | Fades in a moment | Rings on |
| You jump to another cue in a tour | Stops with the cut | Ends with the cut |
| You press **Clear tail** | Keeps playing | Ends. New notes start a fresh one |
| You mute the PAN•FORD strip | Silent | Silent |
| The next scene mutes the strip or solos another | Stops with its scene | Rings on |
| You pause, stop or turn audio off | Silent | Ends. It does not come back when you resume |

A tail keeps the settings of the scene that made it. The new scene's Master level can lower it, never raise it. It lasts one and a half times **Decay**, at most 42 seconds. Up to three tails ring after their scenes. A fourth fades the oldest over about half a second. Neither network can gain level: each pass loses some, and a soft ceiling limits what enters a delay line.

A browser without audio worklets plays the instrument without its tail.

## Sounding Line

This two-scene tour holds one note back until just before the cut at the end of **Slack Tide**. **The Far Bank** has no PAN•FORD of its own and hears the rest of the tail. On its own, Slack Tide sounds earlier in the phrase.

## What was measured

Chrome rendered these through the full mixer at 24 kHz, 96 BPM and Level 60% with every other source at zero. Nobody has judged the sound by ear for this table.

- Dry dock plays at −17 dB and rests at −76 dB between phrases.
- After a hard cut, a four second morph and a 1.5 second fade to a scene without PAN•FORD, the tail matches the same boom left alone to within −100 dB.
- Cutting between a boom and an empty scene every three seconds keeps the same loudness within 0.2 dB for a minute.
- With Level, Space, Hum and Master at full, no preset passes 0.70 of full scale.
- A phrase that repeats creates no audio nodes. One tail takes about 2% of one CPU core, timed in Node at 48 kHz on a desktop computer.

Run `node --test tests/pan-ford.test.mjs` for phrases, presets and the two networks. Run `node tests/pan-ford-render.mjs` for the renders. [pan-ford-device.mjs](../../tests/pan-ford-device.mjs) checks the window.

The figures, presets and tour are original. The falls in the glass are a frame of Emerald Falls rendered by this app.
