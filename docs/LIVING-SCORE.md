# Living Score

[Play all nine scenes](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=h2cw0q). Press **L** to open **Mixer** and switch on **Audio** in Master. In the first scene, new patches on the wet rock trigger Synth notes. In the next, listen as the leaves open. Cut the water at the source of a colored pulse and listen again. The grains and percussion keep time while the pigment notes fall silent.

The first shot uses the splash of the waterfall to wake up a colony of cells on the rock. You can play any one shot for as long as you like. The scene files contain the same sources, sliders and pink-dot connections you can edit in the app.

![The nine scenes, from green leaves to a gold lichen curtain](media/score.webp)

## Follow an instrument

| Open a shot | Look and listen | Try this |
| --- | --- | --- |
| [Green Counterpoint](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=81vjdq) | The impact at the foot of the waterfall lights up the wet wall. New growth plays the next note. | Solo **Synth**, then turn up the **Grains** send to hear the tail of the water. |
| [The Bell in the Leaf](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1de9d59) | Each new branch can pluck a note. A short cut of waterfall noise makes the leaves more translucent. | Raise **Retrigger delay** to thin the notes. |
| [The Blue Tributary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=10jiv4e) | A grain opens the dye nozzle. As the ink reaches the pool, the grain reader moves. | Change **Source upstream**. Count the seconds from the bend to the next sound. |
| [Carmine Returns](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cblhfl) | The front of a magenta pulse strikes a low key. A reversed phrase answers it. | Choose **Manual** under **Dye feed**. Wait for the last pulse to arrive, then play with **Dose now**. |
| [Porcelain Eddy](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=b48aos) | Three pigments swirl over pale paper. Their concentration bends the pitch. | Use **Hold dye** to keep a print. Release it to let the pitch move again. |
| [The Violet Bank](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=l5mx3z) | A field of violet cells scans a recording backwards. Each patch of new growth lengthens the echo. | Turn down **Curve mix** in **Color → Tone** to compare the highlights. |
| [The Third Shift](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=6yws5) | A climbing vine plays keys against a lit pier. Raindrops open the filter. | Change **Growth head start**. New shoots can play. Already open forks stay silent. |
| [A Scale of Ice](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vhk6yk) | Pool impacts move the grain window. The player sends small ripples back through the ice. | Press **3** and splash close to the plunge. |
| [Gold at the Outcrop](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=rkziy5) | Drizzle feeds the wet film. Its spread stretches the percussion, and new colonies play the bass. | Reduce **Scene depth**, then bring it back slowly. |

## Make a new exchange

1. Start in **Fluid → Dye & flow prints**. Pick **Madder**. Open **Source & timing** and keep **Pulse duration** shorter than **Pulse interval**. Leave room between colors for the follower to fall.
2. Under **Mixer → Water → Granular synth**, turn up the grains. Click the waveform beside a slider and choose the pink connection. Pick **Pigment level** for a continuous signal. Change its amount to a negative number to make the effect fall as more color arrives.
3. Pick **Pigment trigger** on a second slider to get a short accent instead. An arrival at the pool starts the accent. A higher **Dye lead-in** can open a scene with a stream already in the air. The lead-in never replays old trigger events.
4. To hear a plucked note, give **Synth level** a positive trigger amount. Under **Sound → Audio input & sidechain → Scene followers & triggers** adjust **Scene threshold**, **Retrigger delay** and **Trigger decay**.
5. Open **Macros**. Every scene in this tour has at least four faders that cross between picture and sound. Open a fader’s editor to change the name, route limits or direction. Save a **Copy URL** link for the recipe or a **PNG** for the current print.

A scene follower runs from the simulation even when sound is off. Only playback needs **Enable audio**. No microphone or shared tab is required. Pausing stops the physical sources. Slow motion stretches their timing while the audio engine keeps playing.

[Branches](BRANCHES.md) · [Dye and prints](DYE.md) · [Wet patterns](WET-PATTERNS.md) · [Live grains](audio/GRAINS.md) · [All scenes](CATALOG.md)

## Build the tour by hand

The local 1.4 editor exposes the full recipe. Under **Tours → Edit tour → New**, name the tour, leave **Loop** on and choose the first scene. Add the other eight with **+ Scene**. Set **Master volume** to keep the listener’s level on every cue. The named scenes supply their own instruments and mappings. A cue chooses timing and a transition. There is no audio track attached to the tour.

| Scene | Hold (s) | Out (s) | In (s) | Transition | Warp | Feather | Swirl | Lens delay |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| Green Counterpoint | 16 | 1.60 | 1.60 | Soft morph | 6 | 100 | 0 | — |
| The Bell in the Leaf | 15 | 1.70 | 1.70 | Soft morph | 6 | 100 | 0 | — |
| The Blue Tributary | 13 | 1.26 | 1.54 | Cascade morph | 13 | 87 | 0 | 48 |
| Carmine Returns | 14.4 | 1.44 | 1.76 | Cascade morph | 14 | 87 | 8 | 48 |
| Porcelain Eddy | 14 | 1.80 | 1.80 | Soft morph | 6 | 100 | 0 | — |
| The Violet Bank | 17 | 1.85 | 1.85 | Soft morph | 6 | 100 | 0 | — |
| The Third Shift | 16.4 | 1.62 | 1.98 | Cascade morph | 9 | 87 | 0 | 48 |
| A Scale of Ice | 15.6 | 1.70 | 1.70 | Soft morph | 6 | 100 | 0 | — |
| Gold at the Outcrop | 18 | 2.00 | 2.00 | Soft morph | 6 | 100 | 0 | — |

The [browser test](../tests/tour-rebuild.mjs) creates a new tour with the editor and compares the resulting playback instructions with all nine originals. The public 1.3 editor can play the tour, but it lacks some of the precise timing and level controls.

## How to check it

The [score tests](../tests/living-score.test.mjs) rebuild the nine patches after export, sweep their connected controls, count new branch notes and check that each pigment follower rises and falls. An optional native Dawn run advances the water and wet pattern compute shaders too.

For a stereo measurement, run the following with a local Dawn binding at `.cache/dawn.node` or set `CASCADE_DAWN` to its path. Run a second time without `--sensors` to hear the underlying arrangement.

```sh
npm run play -- --test --background --balance --sound-tours --full --sensors --tour="Living Score"
```

The [sensor pass](../tests/studio-sensors.mjs) advances individual cue settings on the normal control and water clocks, recording channel levels, trigger age and event counts at 25 Hz. The measured render uses a 128-cell water grid, a 96-cell wet film and the running sound processors in Chrome. Both decks listen to the outgoing scene until the ownership switch. With sensors running, the 172-second tour measured −27.71 dBFS RMS and −11.69 dBFS peak. Its largest level change between steady sections was 1.72 dB. A separate pass with the saved base controls measured −28.06 dBFS RMS and −11.87 dBFS peak. A live performance can vary with GPU detail, asynchronous sampling, changes to parameters and the listener’s position.
