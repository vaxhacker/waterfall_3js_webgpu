# PAN•FORD

PAN•FORD plays a few soft bass notes, then leaves room. It writes its own phrases. Its long tail belongs to the mixer, so the last note of one scene can fade across the next.

With playback and audio running, open **PAN•FORD** in Apps and choose a preset. The first choice raises **Level** if it was at zero. Later choices leave Level alone. Presets also leave the mixer strip, Audio tempo and Root pitch as they are.

| Preset | What it plays |
| --- | --- |
| Slow ford | Round notes in ones, twos and threes, about ten seconds apart, over a very faint hum. A new scene starts here |
| Small and rare | Two short struck notes every eight bars over a steady hum |
| Standing water | A restrained drone. The hum leads under two long notes in sixteen bars |
| Low water dub | Three short soft notes in eight bars, answered by the spring |
| One boom | One soft low hit every sixteen bars with a 16 second tail |

## Shape the phrase

- **Interval** picks one of eleven figures. Every repeat plays the same notes. **Ones and twos** also sets how hard each note is played and how long it rings.
- **Phrase** sets one to 32 bars at Audio tempo. **Pace** sets how many notes share it. At zero the generator rests and **Boom** still plays.
- **Entry** delays the first note. **Silence** keeps the end of the phrase free of new ones. **Hold** and **Decay** decide how far a note reaches.
- **Hum** holds a quiet drone under everything. Leave it at zero to keep the silences empty.

## Shape the sound

**Round** chooses the voice. At 100% each note is two soft tones a few cents apart, so it swells and dips as they drift, and the hum is an octave, a root and a fifth that rise and fall separately. At zero a note is struck: it falls into its pitch and has a reedy edge. Between them you hear both.

**Depth** is the pure fundamental. **Harmonics** adds partials that a small speaker can play, and **Filter** decides how many pass. **Glide** slides between notes. **Drift** lets pitch and tone wander over about half a minute. **Pulse** is a tremolo on the notes and **Rate** is its speed in cycles a second. A round note takes a new Depth, Harmonics or Decay the next time one starts.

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

This two-scene tour plays the first preset once over a quiet river. The last note stands alone, three seconds before **Slack Tide** cuts to **The Far Bank**, which has no PAN•FORD of its own and hears the rest of the tail.

## What was measured

Chrome rendered these through the full mixer at 24 kHz, 96 BPM and Level 60% with every other source at zero. Nobody has judged the sound by ear for this table.

- Dry dock plays at −17 dB and rests at −76 dB between phrases.
- After a hard cut, a four second morph and a 1.5 second fade to a scene without PAN•FORD, the tail matches the same boom left alone to within −100 dB.
- Cutting between a boom and an empty scene every three seconds keeps the same loudness within 0.2 dB for a minute.
- With Level, Space, Hum and Master at full, no preset passes 0.70 of full scale.
- A phrase that repeats creates no audio nodes. One tail takes about 2% of one CPU core, timed in Node at 48 kHz on a desktop computer.

Run `node --test tests/pan-ford.test.mjs` for phrases, presets and the two networks. Run `node tests/pan-ford-render.mjs` for the renders. [pan-ford-device.mjs](../../tests/pan-ford-device.mjs) checks the window.

The figures, presets and tour are original. The falls in the glass are a frame of Emerald Falls rendered by this app.
