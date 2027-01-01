# Play the waterfall

Press **L** to open the Mixer. Turn on **Audio** in Master. Select the **Grains** strip and choose **Flood bells** from **Live waterfall studies**. Then solo the strip. The same editor opens under **Apps → Grains**. The short chimes come from the waterfall. They keep playing when you lower the Falls fader.

## Catch one phrase

1. Let the history fill. Watch the pale range narrow as you turn **Grain scatter** down to zero. The outlined band marks one slice at the current **Transpose** setting.
2. Turn **Freeze capture** to 1. Lower **Low roar**, **Fine spray** and **Bubble density**. The chimes keep drawing from the water you caught.
3. Drag across the history or focus **Sample position** and use the arrow keys. Try the same spot with **Reverse grains** at 0% and 100%. Both directions read the same slice.
4. Hold the **0**, **+7**, then **+12** pads. You can also focus a pad and hold Space or Enter. Release it to let the figure take over again. Opening another panel or moving focus releases the held pad.
5. Return **Freeze capture** to 0. As the silent water rolls in, the chimes die away. Raise **Fine spray** for bright notes, then add **Low roar** to hear the lower notes grow.
6. Clear the solo. Bring the **Falls** fader up until the continuous sound sits just below the chimes. Add a little room on the **Grains** strip.

A pad plays a tuned roll immediately, then repeats on the burst grid. The numbers are semitones above **Transpose**. Pressing or releasing a pad takes effect even for beats already queued. The independent cloud can continue under your hands. Pads need running audio and **Grain level** above zero. Choosing a study with sound off changes the settings and leaves sound off.

## Four starting points

Each study changes only Grains. Live capture needs sound at the source. If Falls is silent, raise Low roar or Fine spray in Falls. The matching button under **Grain links** adds three routes where the pink sidechain controls are free. You can mix studies and link sets.

| Study | Try this by ear | Picture and sound link |
| --- | --- | --- |
| **Silt choir** | Hear the soft lower octave under the five-sixteenth calls. Raise **Burst mix** to separate the call from the overlapping grains. | **Breathe mist** opens mist on the call and lifts light shafts with pitch. Crest flow scans the slice. |
| **Switchback** | Reversed triplets cross a fifteen-step figure at the current tempo. Count four beats against it. The first burst arrives one sixteenth earlier in each bar. | **Skip spray** throws spray on attacks and brightens it on high notes. Impacts pull the playhead back. |
| **Flood bells** | A two-bar melody rings through narrow bands of water. Lower **Grain Q** to hear more of the original wash. | **Light the lip** puts attacks on the crest and pitches in the pool. Spray widens grain scatter. |
| **Frost tape** | A reversed swell rises through a held cloud. Slide **Sample position** slowly, then shorten **Capture history** to repeat only the end. | **Rings on ice** sends ripples on bursts and lifts bloom with pitch. Impact energy scans the held water. |

## Shape the sound

**Live waterfall** crossfades the grain source from the bundled recording at 0% to the synthesized **Falls** at 100%. A split setting blends both. Direct playback of the recording has its own control. Old scenes open with the recorded grain source, the original Hann window and a free cloud.

The live tap takes stereo sound after roar, spray, bubbles and tidal movement, before the Falls strip. Solo and mute work on what you hear at the strips. The Grains strip, room, tape, mix and external inputs never feed the tap. There is no microphone or file request to start live capture.

**Capture history** selects the most recent 100 to 4,000 ms. The left edge is the oldest available water. The display samples peaks for orientation. The solid band shows a single slice before burst intervals and random scatter. **Sample position** moves it through every valid starting point. **Grain scatter** widens that range and spreads the pan positions.

**Grain length** sets the time you hear. At +12 semitones a 200 ms note reads 400 ms of water. The live window shortens to fit the history, including while it fills. If the slice fills the entire display, lengthen the history or shorten the grain to scrub again. Transpose and the played interval together are limited to two octaves either way.

Open **Window & bursts**. **Grain plateau** holds the middle at full strength. **Grain attack** divides the remaining time between the rise and fall. A 300 ms grain with 20% plateau and 25% attack rises for 60 ms, holds for 60 ms and falls for 180 ms. Set attack to 50% and plateau to 0% for the original rounded window.

**Tuned grains** sets the percentage of slices that pass through a narrow band. The cloud picks harmonics of **Voices → Root pitch**. Bursts and pads follow a melody around four times that root frequency. At 110 Hz, zero transpose and no added interval, the resonator sits at 440 Hz. Try longer grains with a high **Grain Q** to let the ringing develop.

**Burst mix** moves between a free cloud controlled by **Grains per second** and pitched figures on the existing straight sixteenth clock. **Rhythm → Audio tempo** changes the shared pace. **Steps per burst** counts sixteenths between figure steps. At 120 BPM, four steps give half a second. **Grains per burst** divides the opening sixteenth into one, two or three attacks, each 70% as strong as the last. Dashes in the pitch row mark rests.

## Play the picture

Use the pink control on any assignable slider and choose a source under **Granular synth**. **Grain burst** follows the strongest overlapping envelope of the programmed figure, including the smaller attacks in each roll. **Grain pitch** maps its intervals from −12 to +12 semitones onto the slider range. Rests return pitch to zero. A previous window may still be fading.

Both sources follow the programmed figure as it changes under automation. This includes links through a macro. A link that feeds back into the figure uses the original score to avoid a loop. Cloud jitter, pad improvisations, volume and burst mix leave both signals unchanged. They use the sounding clock when available and simulation time in silence. In **Live math → Modulation**, inspect playback speed, live window, burst interval and both signals. Try routing **Grain burst** to mist, then change **Grain attack** and watch each puff change shape. Each grain dial also accepts the usual LFO, macro and sidechain assignments.

## What survives a scene change

- A running cue captures while **Live waterfall** is above zero, even with **Grain level** at zero. That lets you prepare a slice silently. Return **Live waterfall** to zero to fade back to the recording and release the buffer.
- **Freeze capture** holds the write position. It leaves the rest of the scene moving. With a fresh buffer, **Filling** becomes **Frozen** once the requested history is ready. During playback, switching to hold keeps the water currently available.
- Each side of an active A/B blend keeps its own history. The meter and pads follow the leading side. A pause preserves the captured water, including a history that is still filling. Retiring a cue or shutting down sound releases it.
- Scenes and share links retain settings and routes. Live samples and pad gestures are temporary. Opening a saved freeze fills a new history from that scene.
- Live capture requires AudioWorklet. If the panel says **Live unavailable**, set **Live waterfall** to zero to play the recording. A fully live setting has no recorded component.

## Implementation and checks

A stereo ring reserves four seconds of history plus a 600 ms guard and 2,048 frames per channel. A reverse voice can finish while the oldest visible water rolls out. Holding or reversing creates no second copy. Each active cue has 64 live voice slots. Only a visible editor requests an 80-column peak preview. Scheduling uses the same audio clock as Phase. The live queue holds up to 2,048 pending notes. Offline callers should schedule in short batches and await `studio.ready` before rendering or resuming.

Run `node --test tests/grains.test.mjs` for the score, routes, settings and sample-level checks. Run `npm run play -- --test --background --audio` for Chrome’s offline renders, Flood bells tuning and rests, live source changes, silent inputs, A/B reversals, held pads and Mixer controls.

[Score](../../packages/waterfall-core/src/sim/grain-score.ts) · [Studies](../../packages/waterfall-core/src/sim/grain-studies.ts) · [Player](../../packages/waterfall-core/src/sim/grain-player.ts) · [Live kernel](../../packages/waterfall-core/src/sim/grain-kernel.ts) · [Render checks](../../tests/grain-render.mjs)
