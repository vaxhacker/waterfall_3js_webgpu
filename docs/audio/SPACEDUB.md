# SPACEDUB and Comb filter

Choose **Mixer → Add effect** on a source, either return or Master. The two effects have independent power, Mix, routing and scene settings. Neither is in a factory strip by default. Reordering or reloading can clear the sound in memory.

Open **Emulation**, **Vintage emulation**, **Playback heads** or **Voicing** to see a diagram for each option. Hover or use arrow keys to compare them without changing the audio. Enter or a tap applies the choice to this strip. Escape closes the list.

[See the inserts in both orders and compare the desktop, narrow and touch controls.](../reviews/spacedub/README.md)

## SPACEDUB

[![The four paths of Deep Space 1968 on the SPACEDUB pad](../reviews/spacedub/dub-deep.webp)](../reviews/spacedub/dub-deep.webp)

Start on a percussion or voice strip with Mix around 30%. Select a program or pick an **Emulation** and edit it. The emulation menu preserves the settings of the other section. The two spatial modes share the same chamber controls. Presets preserve Mix, bypass and Input cut.

| Emulation | First program | Play it |
| --- | --- | --- |
| Deep Space 1968 | Deep space · 1968 | Drag the little ship horizontally to tune the returning band and vertically to raise regeneration. Drift moves the filter around its centre. A level follower reduces feedback as the room fills. |
| Space Machine 2 | Machine · Night flight | Feed it short sounds. Their amplitude excites a drifting five-part drone. Band centre moves the pitch, Orbit rotates the tail and Size bends the space. The voice falls away when the strip goes silent. |
| ME-201 · Space Echo | 201 · Sound system | Choose a deck in Vintage emulation. Drag across the pad to filter the repeats and up to increase feedback. With Head clock set to Free, move **Free time** to bend the tape. |

The pad shows four orbits for the room paths in Deep Space and five for the voices in Space Machine. The level bar on the right reads the live effect output.

**Input cut** stops new sounds entering the effect. Leave it engaged, open briefly on a single word or strike, then close it. The repeats keep playing. For a parallel return use Mix at 100%. If the loop builds too far, reduce Feedback or Regenerate. Bypass passes the dry signal and retires the processor. The performance pad also accepts arrow keys and Shift for fine moves.

### Six-stage phaser

Choose **Phaser · Slow crossing** or set **Delay circuit** to **Six-stage phaser** in ME-201. Start at full Mix to hear the deepest notches. **Centre** places the sweep. **Depth** moves it up to two octaves and **Drift** adds a second, slower motion. **Spread** offsets the right channel. Try zero Spread for a centered image.

One sweep takes eight steps. A free step of 250 ms gives a two-second cycle. **Phaser · Lockstep** follows the song clock and **Phaser · Low tide** sweeps lower with a wider offset. For short stereo chorus, try **Ribbon pair**. Relative assignments made on the original delay and chorus bank keep their six-step travel. Use an explicit range ending at 7 to include the phaser.

### Tape decks

The **Vintage emulation** menu compares the three tape paths at full Age. The graph uses a common scale so you can see how far the heads drift. The table gives the upper limit of High cut before Age darkens the repeats.

| Deck | Tape input | High cut limit | Wow depth at full Age |
| --- | --- | --- | --- |
| Space Echo · 201 | Stereo | 7 kHz | 1.3 ms |
| Dub desk · Stereo | Stereo | 16 kHz | 0.6 ms |
| Worn tape · Mono | Summed | 3.4 kHz | 2.8 ms |

These values describe the three tunings in this effect. They are creative interpretations of vintage tape behavior.

### Tape routing

Head clock sets the first tap in milliseconds or a division of scene tempo. The second and third heads read at twice and three times that interval. At 120 BPM, a sixteenth puts the heads at 125, 250 and 375 ms. The display shows the selected times before tape drift.

| Mode | Heads | Parallel spring |
| --- | --- | --- |
| 1, 2, 3 | 1, 2 or 3 respectively | Off |
| 4 | 2 + 3 | Off |
| 5, 6, 7 | 1, 2 or 3 respectively | On |
| 8, 9, 10 | 1 + 2, 2 + 3 or 1 + 3 | On |
| 11 | 1 + 2 + 3 | On |
| 12 | None | Spring alone |

The **Playback heads** menu compares the twelve routings at 50% feedback. The pad follows the current Feedback and Spring settings. H1 to H3 mark the three head positions. Amber bars include a direct tap. Green bars show later feedback. Each column is one clock interval. The blue trace represents the spring. This timing diagram leaves out saturation, tape motion and filtering.

The settings follow the [Roland mode table and head spacing](https://cdn.roland.com/assets/media/pdf/RE-20_OM.pdf#page=18). In **Spring only**, drag right to increase **Duck** and up to raise **Spring**. Try a few short drum hits. More Duck clears room for each attack and lets the tank rise between hits. The tank takes its signal before the record amplifier, so Drive waits for a tape head. The Space Echo deck rolls off the top, Dub desk leaves more treble and Worn tape sums the tape input to mono, with stronger wow and saturation. Crossfeed only recirculates the tape. The parallel spring has its own decay and stereo path.

## Set each head in inches

Choose ME-201 and set **Head spacing** to **Inches**. Speed sets the tape velocity even if the record loop has no valve or stock selected. Set heads 1, 2 and 3 to 1.50, 2.25 and 3.00 inches and enable mode 11. At 15 IPS the first passes arrive at 100, 150 and 200 ms. At 7½ IPS all three times double. Positions may coincide or arrive out of order. The display marks first arrivals and highlights the selected heads.

For independent delays that ignore speed, set **Head spacing** to **Milliseconds**. Use **Free time** for the first head and **Time 2** and **Time 3** for the others.

Changing the distances or speed during playback in Inches mode bends the pitch. Times are limited to 25 ms through 4.4 s for safe writing and playback at low sample rates. Switch back to **Clock** to use the previous Free or tempo setting. Feedback, spring, age and the optional tape recording stage remain available in both modes. Use [Tape service](TAPE-SERVICE.md) on the strip for a separate through-zero flange.

## Recording the feedback through Tape

Choose **Reel · Crossing** for stereo triplet repeats. The two lit sockets show the calculated idle voltage and current. Leave one note hanging and close the input. Raise Tube pre for a harder first edge, then compare Ferric and High output at the same Saturation. Open the input again to hear how the next note lands. For softer, slower returns try **Reel · Distant bank**. **Reel · Amber slap** folds the input to mono before the first head.

Selecting a stock or either valve inserts the [Tape machine](VALVES.md) in the record loop. Reset all three selectors to Original to restore the old record curve. Grid drive follows Tube pre and Tube post. Zero bypasses the corresponding valve. Saturation, speed, head bump and bias affect the tape, including its recording and playback filters. Drive still pushes the input and each returning echo. Changes to the recording circuit affect the next write. Material already recorded keeps the sound it had when written.

SPACEDUB owns the head times and the modulation of those times. Speed in IPS changes head response. Age sets wow, flutter and high-frequency loss. Tape’s separate motor modulation, dropouts and hiss are off inside this loop. The record/playback pass runs at twice the sample rate. It places each result eight frames back in the ring to compensate for the filters and head delay. Even the earliest head at 8 kHz has enough distance for a full 128-frame worklet block and this alignment.

Select **Three springs** in modes 5 through 12 to use the [same dispersive paths as Reverb](VINTAGE-ROOMS.md). Spring controls the return level, Spring decay controls the feedback losses and Age increases the damping and motion. The spring receives the gated input in parallel. It stays out of the tape feedback. In mode 12 only the spring is heard.

## Comb filter

[![Minor rain on the six-voice Comb filter](../reviews/spacedub/comb-minor.webp)](../reviews/spacedub/comb-minor.webp)

Pick **Comb filter** separately. Try **Tin roof** on Steel pan or **Minor rain** on Falls. Drag left and right to tune the incoming sound to a MIDI pitch, up and down to change signed feedback. With an empty delay and no input the pad stays silent. A negative value shifts the peaks to odd multiples of half the tuned frequency. Damping absorbs treble and Spread detunes the two sides in cents. Single uses one note. Open fifths, Minor ninth and Steel cluster filter the input at six pitches in parallel. At 100% Mix the first sound is the delayed tap.

The **Voicing** menu compares all four patterns at A3. On the pad, each row of teeth marks one voice’s nominal resonances on a linear frequency scale up to C7. Negative feedback shifts the teeth down by half the fundamental spacing and turns them amber. The diagram omits stereo detune and damping. The pad readout gives the nearest note and its MIDI number.

Put Comb filter before SPACEDUB to send a pitched strike into the room. Swap the two to retune the whole tail.

### Where the metallic sound comes from

Try **Tin roof** on short, dry hits. Tune the pad to A4. At 48 kHz the first return arrives after about 109 samples. Raising Resonance feeds that return back through the same short delay, so a single strike leaves a ringing note. For a bell-like clang, try **Scrapyard** and darken the repeats with Damping.

That sound has early VST precedents. [Ohm Force’s Ohmygod](https://ohmforce.com/products/ohmygod) put a playable comb on an effects slot and appeared in [Ohm Force bundles in August 2004](https://www.kvraudio.com/news/ohm_force_bundles_2072). [Oli Larkin announced Dronebox2 and Polycomb in September 2005](https://www.kvraudio.com/news/oli_larkin_announces_dronebox2_and_polycomb_4012). Dronebox2 had six tunable combs. Polycomb let a keyboard change the chord. Here you play the root on the pad and choose the intervals in Voicing.

A [ring modulator](https://musicweb.ucsd.edu/~trsmyth/modulation/Ring_Modulation_cont.html) can also sound metallic. It multiplies the input by a carrier, producing sum and difference frequencies. Once the source stops, that multiplication alone leaves no tail. In this effect, the short feedback loop keeps ringing.

## Check the signal path

On Master, set the Mix of the insert under test to 100% and use a single sharp hit. In **201 · Short slap**, select just head 1, set Head clock to Free, Free time to 100 ms and Age to 0. At 48 kHz the first return lands at sample 4,800. With only **Tin roof** active, the first return lands at sample 109. The Master fader scales the echoes already in memory. To change how hard the tape saturates, use Drive.

The [Chrome tests](../../tests/spacedub-browser.mjs) check both first returns at two listening levels, bypass and the dry route when AudioWorklet is unavailable. The [processor tests](../../tests/spacedub.test.mjs) cover all programs, feedback stability and level changes during a tail. The [rack tests](../../tests/rack-ui.mjs) check that browsing a diagram leaves the sound alone and choosing a preset affects just one strip.

## The Reaktor search

The packages/waterfall-core/public [Native Instruments User Library](https://userlibrary.native-instruments.com/reaktor) returned no exact match for SpaceDub or Space Dub. I checked 1,396 distinct catalog listings across the Delay based, Multi-Effect and Other effect categories and searches including dub, space, spaceverb, reverb, spaceship, starship and orbit. Of those, 604 were dated before 2010. I also reviewed 135 catalog covers, including the 44 additional panels from 2006–09 filed under Other effects. Searching the other way round for DubSpace and Dub Space returned no listings. The [Reaktor 5 reference](https://docs.native-instruments.com/pdf-guides/Reaktor_5_Instrument_Reference_English.pdf) and [factory manual](https://docs.native-instruments.com/pdf-guides/REAKTOR_Factory_Library_Manual_English_2015_11.pdf) also leave the identity unresolved. A snapshot name could differ from its ensemble title. SPACEDUB is the name of this new effect. These are original interpretations based on published descriptions and panel images. No ensembles, recordings, graphics or vendor DSP are bundled.

| Lead | What matched |
| --- | --- |
| [Michats Space Echo ME-201, Michael Wöstefeld, 2005](https://userlibrary.native-instruments.com/reaktor/item/3771) | Closest wording, subtitled “Space (Dub) Echo”. The panel resembles a tape deck. [Jesse Voccia’s 2008 RE201](https://userlibrary.native-instruments.com/reaktor/item/5107) explicitly credits it. |
| [Deep Space 1968, David Pape, 2008](https://userlibrary.native-instruments.com/reaktor/item/5183) | Closest year and reverb description. A drifting band-pass recirculates reverb with level-dependent gain. The catalog supplies no cover image to check the spaceship clue. |
| [Space Machine 2, Don Dailey, 2007](https://userlibrary.native-instruments.com/reaktor/item/4539) | Closest visual lead. The panel shows a floating astronaut, planets and a starfield. The ensemble follows [Space Machine](https://userlibrary.native-instruments.com/reaktor/item/4177), a Space Drone modification. Our insert derives excitation from the incoming signal. |

### Other ideas worth revisiting

- [Cirklz, Igor Shilov, 2007](https://userlibrary.native-instruments.com/reaktor/item/4991) gives each granular delay control a colored circle. Its horizontal position sets the value and the vertical position sets sequencer depth. A similar pad could let you perform a parameter and its modulation together.
- [Ulticomb, Jason Jochems, 2002](https://userlibrary.native-instruments.com/reaktor/item/1981) pairs a delay type switch with modulation for flanging. [Feedback Machine, Shai Levy, 2008](https://userlibrary.native-instruments.com/reaktor/item/5595) uses a stereo comb that can self-oscillate. Both are leads for the metallic insert. Our feedback limit keeps that insert quiet on an empty strip.
- [Spacey Station, Kevin Goldsmith](https://userlibrary.native-instruments.com/reaktor/item/3165) splits each channel into four filtered delay paths. Its separate live and editing views could suit the mixer’s folded rack.
- [duBByk](https://userlibrary.native-instruments.com/reaktor/item/4943) and [dubbleDUBBLE](https://userlibrary.native-instruments.com/reaktor/item/4951) by Rick Scott are a 2008 pair for irregular four-tap repeats.
- [Michats DroneEcho](https://userlibrary.native-instruments.com/reaktor/item/3765) puts diffusion ahead of the main delay. A good starting point for echoes that lose their attacks as they spread.
- The factory manual covers **Echomania** on p. 29, **Resochord** on p. 59 and **Space Master 2** on p. 65. Independent rhythmic filter sweeps and separate early and late diffusion would be useful future controls. Resochord’s six feedback voices also informed the separate pitched Comb filter.
