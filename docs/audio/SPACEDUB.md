# SPACEDUB and Comb filter

Choose **Mixer → Add effect** on a source, either return or Master. The two effects have independent power, Mix, routing and scene settings. Neither is in a factory strip by default. Reordering or reloading can clear the sound in memory.

## SPACEDUB

Start on a percussion or voice strip with Mix around 30%. Select a program or pick an **Emulation** and edit it. The emulation menu preserves the settings of the other section. The two spatial modes share the same chamber controls. Presets preserve Mix, bypass and Input cut.

| Emulation | First program | Play it |
| --- | --- | --- |
| Deep Space 1968 | Deep space · 1968 | Drag the little ship horizontally to tune the returning band and vertically to raise regeneration. Drift moves the filter around its centre. A level follower reduces feedback as the room fills. |
| Space Machine 2 | Machine · Night flight | Feed it short sounds. Their amplitude excites a drifting five-part drone. Band centre moves the pitch, Orbit rotates the tail and Size bends the space. The voice falls away when the strip goes silent. |
| ME-201 · Space Echo | 201 · Sound system | Choose a deck in Vintage emulation. Drag across the pad to filter the repeats and up to increase feedback. With Head clock set to Free, move **Free time** to bend the tape. |

The pad shows four orbits for the room paths in Deep Space and five for the voices in Space Machine. The level bar on the right reads the live effect output.

**Input cut** stops new sounds entering the effect. Leave it engaged, open briefly on a single word or strike, then close it. The repeats keep playing. For a parallel return use Mix at 100%. If the loop builds too far, reduce Feedback or Regenerate. Bypass passes the dry signal and retires the processor. The performance pad also accepts arrow keys and Shift for fine moves.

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

On the pad, H1 to H3 mark the three head positions. Amber bars include a direct tap. Green bars show later feedback. Each column is one clock interval. The blue trace represents the spring. This timing diagram leaves out saturation, tape motion and filtering.

The settings follow the [Roland mode table and head spacing](https://cdn.roland.com/assets/media/pdf/RE-20_OM.pdf#page=18). In Spring only the vertical pad axis controls Spring. The Space Echo deck rolls off the top, Dub desk leaves more treble and Worn tape sums the tape input to mono, with stronger wow and saturation. Crossfeed only recirculates the tape. The parallel spring has its own decay and stereo path.

## Comb filter

Pick **Comb filter** separately. Try **Tin roof** on Steel pan or **Minor rain** on Falls. Drag left and right to play MIDI pitches, up and down to change signed feedback. A negative value shifts the peaks to odd multiples of half the tuned frequency. Damping absorbs treble and Spread detunes the two sides in cents. Single uses one note. Open fifths, Minor ninth and Steel cluster excite six pitches in parallel. At 100% Mix the first sound is the delayed tap.

Each row of teeth marks one voice’s nominal resonances on a linear frequency scale up to C7. Negative feedback shifts the teeth down by half the fundamental spacing and turns them amber. The diagram omits stereo detune and damping. The pad readout gives the nearest note and its MIDI number.

Put Comb filter before SPACEDUB to send a pitched strike into the room. Swap the two to retune the whole tail.

## The Reaktor search

The public [Native Instruments User Library](https://userlibrary.native-instruments.com/reaktor) returned no exact match for SpaceDub or Space Dub. The search included dub, space, spaceship, spaceverb, reverb and the delay effects category. The [Reaktor 5 reference](https://docs.native-instruments.com/pdf-guides/Reaktor_5_Instrument_Reference_English.pdf) and [factory manual](https://docs.native-instruments.com/pdf-guides/REAKTOR_Factory_Library_Manual_English_2015_11.pdf) also leave the identity unresolved. A snapshot name could differ from its ensemble title. SPACEDUB is the name of this new effect. These are original interpretations based on published descriptions and panel images. No ensembles, recordings, graphics or vendor DSP are bundled.

| Lead | What matched |
| --- | --- |
| [Michats Space Echo ME-201, Michael Wöstefeld, 2005](https://userlibrary.native-instruments.com/reaktor/item/3771) | Closest wording, subtitled “Space (Dub) Echo”. The panel resembles a tape deck. [Jesse Voccia’s 2008 RE201](https://userlibrary.native-instruments.com/reaktor/item/5107) explicitly credits it. |
| [Deep Space 1968, David Pape, 2008](https://userlibrary.native-instruments.com/reaktor/item/5183) | Closest year and reverb description. A drifting band-pass recirculates reverb with level-dependent gain. The catalog supplies no cover image to check the spaceship clue. |
| [Space Machine 2, Don Dailey, 2007](https://userlibrary.native-instruments.com/reaktor/item/4539) | Closest visual lead. The starfield panel follows [Space Machine](https://userlibrary.native-instruments.com/reaktor/item/4177), a Space Drone modification. Our insert derives excitation from the incoming signal. |

### Other ideas worth revisiting

- [Spacey Station, Kevin Goldsmith](https://userlibrary.native-instruments.com/reaktor/item/3165) splits each channel into four filtered delay paths. Its separate live and editing views could suit the mixer’s folded rack.
- [duBByk](https://userlibrary.native-instruments.com/reaktor/item/4943) and [dubbleDUBBLE](https://userlibrary.native-instruments.com/reaktor/item/4951) by Rick Scott are a 2008 pair for irregular four-tap repeats.
- [Michats DroneEcho](https://userlibrary.native-instruments.com/reaktor/item/3765) puts diffusion ahead of the main delay. A good starting point for echoes that lose their attacks as they spread.
- The factory manual covers **Echomania** on p. 29, **Resochord** on p. 59 and **Space Master 2** on p. 65. Independent rhythmic filter sweeps and separate early and late diffusion would be useful future controls. Resochord’s six feedback voices and [Ohm Force’s Ohmygod](https://ohmforce.com/products/ohmygod) inform the separate pitched Comb filter.
