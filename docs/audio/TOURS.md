# Cascɐdè 1.2 · Tour transitions

[Sound review](QA.md) · [407 scenes](REVIEW.md) · [36 mixes](MIXES.md) · [Catalog](../../CATALOG.md) · [Guide](../../GUIDE.md#build-the-soundtrack)

Aggregate numbers describe the full 1.2 run. The tables and downloads retain the scenes and cue sequences still in the library.

Select a tour to start playback. Audio starts muted. Some tours include flashing lights or fast motion. The original 55 full-length renders include 379 transitions and loop returns. The original 52 tours account for 357 of those transitions.

A **step** is the absolute change in RMS between stable holds on either side of a transition. We compare up to 3.4 seconds on each side, excluding the first half-second of playback. At a loop return we supplement the tail with the initial hold. **Peak** is the highest sample in dBFS across the entire render, including transitions. The other level columns are in dB.

Across the 52 matched tours, the 95th percentile step fell from 11.38 to 5.16 dB. The two remaining steps above 6 dB lead into and out of Signal Check, the quiet calibration scene in Sound into Light. Fractal Fever has six continuous morphs with no stable holds. Its whole signal was measured for peaks and gaps.

The [handoff data](handoffs.csv) includes cue names, start and end times, levels before and after each transition and a comparison with the earlier build. A blank step indicates a missing earlier tour or no stationary hold. The two earlier Showcase transitions involving Ice Cathedral are marked **Dropout**. Both counted as changes over 6 dB.

Crest and dip in the data use 500 ms of signal at a time, sliding in 100 ms increments through each transition. Crest measures the rise above the louder hold. Dip measures the fall below the quieter one. A negative value means the transition stayed inside that boundary. Natural drum hits, rests and swells also affect these measures.

## Tours with retained cues

| Tour | Exits | Peak | Median step | Largest step | Largest change |
| --- | ---: | ---: | ---: | ---: | --- |
| [Opening night](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=qniljl) | 6 | −12.77 | 3.00 | 5.09 | The Dreaming Reef → The Emerald Window |
| [Signal orbit](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=62f0px) | 6 | −13.33 | 1.44 | 2.28 | Memory Card Sea → Tunnel Vision |
| [Chasing daylight](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=17w63j8) | 9 | −14.22 | 1.59 | 2.73 | The Sunken Sun → Solar Disc |
| [Showcase](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1j1a3hs) | 7 | −12.14 | 2.46 | 5.49 | The Field Without Us → Grand Canyon · The Lost Spillway |
| [100% Electronica](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=77307a) | 9 | −10.95 | 1.53 | 3.48 | Dial-Up Paradise → Turbine House |
| [The Bell of Briarfall](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=xtcg17) | 11 | −11.27 | 1.84 | 5.48 | Mooncap Grotto → The Frost Seal |
| [Fractal Fever](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=bfygow) | 6 | −12.79 | — | — | — |
| [Water study](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1ozg159) | 6 | −12.77 | 1.64 | 4.82 | Inside the Plume → At Grass Height |
| [Orbital drift](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=gmpbz1) | 5 | −12.86 | 1.40 | 3.75 | Valles Marineris → The Great Red Spot |
| [Night shift](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1a8jpzl) | 6 | −13.88 | 1.75 | 3.34 | Shift Change → Trouble in Paradise |
| [After dark](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=13q8gm3) | 6 | −14.74 | 1.09 | 4.07 | Altar of Ice → Blood Moon |
| [Signal damage](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=tc85gq) | 7 | −13.36 | 1.11 | 3.58 | Missing Macaws → Hotline 2400 |
| [Infinite mirrors](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=m6hl9x) | 5 | −13.09 | 2.17 | 3.38 | Glass Harmonica → Mycelium Engine |
| [Life below the falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=muc29j) | 6 | −14.21 | 1.17 | 2.97 | A Choir of Bells → The Manta Garden |
| [The Orrery](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=wzf3a1) | 8 | −12.88 | 2.41 | 5.67 | A Choir of Bells → Velvet Meridian |
| [From ice to ocean](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1841yd9) | 7 | −12.82 | 2.09 | 5.62 | Victoria Falls → Multnomah Falls |
| [Midnight desktop](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=23sb0h) | 6 | −11.39 | 2.85 | 4.45 | Fish in the Monitor → Rose Plotter |
| [Twenty falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=ltve3a) | 20 | −12.39 | 2.52 | 5.75 | Latourell Falls → Iguazú Falls |
| [Impossible atlas](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=q5wv1b) | 8 | −11.49 | 2.02 | 4.18 | Yellowstone · Sky Vent → Antarctica · The Black Lead |
| [Committees of Manitoba](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1q35x5v) | 8 | −12.15 | 2.37 | 3.50 | The Vacant Chair → Seven Names Under Water |
| [The Orchard Above the Storm](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=16im3c8) | 8 | −12.17 | 3.44 | 5.17 | The Carp That Swallowed Summer → The Hailstone Stair |
| [Hotline Broward County](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1lbp9gp) | 8 | −8.87 | 0.96 | 2.71 | Westbound on the Canal → Sawgrass Wiretap |
| [The Meridian Isles](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=i1wiuv) | 8 | −11.87 | 2.24 | 4.13 | Vesper Quay → The Saltfern Mill |
| [Minimalist](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1gi8xes) | 8 | −11.56 | 2.53 | 3.33 | The Sand Clock → Nothing but Rings |
| [In the Light](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1bvleg5) | 8 | −11.81 | 1.81 | 4.72 | Ultraviolet Orchard → Parallax at Dam Seven |
| [Other Frequencies](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=5bwk7j) | 10 | −11.17 | 1.81 | 5.18 | The Birds Answer First → Under the Mango Trees |
| [Divine Moment of Truth](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1dmqxf6) | 4 | −12.68 | 1.74 | 2.92 | Folded Halo → Clear Return |
| [Into K-Space](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=geeo1t) | 4 | −11.26 | 1.31 | 5.09 | The Floor Drops Out → Pale Blue Exit Sign |
| [Moonfall](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1tiai4p) | 8 | −11.45 | 1.65 | 4.87 | The Mourning Mantle → A Crown for the Deep |
| [Cloud Terraces](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=129cgih) | 6 | −11.61 | 0.76 | 2.32 | The White Causeway → The Twin Stairways |
| [The Grand Tour](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=prot2o) | 8 | −11.30 | 2.69 | 5.04 | Uranus · Sideways Light → Neptune · Eye of the Wind |
| [Machine Garden](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1t2j7f3) | 6 | −11.96 | 2.27 | 5.13 | The Last Dry Dock → The Singing Spine |
| [Binary Light](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=41qnlk) | 4 | −10.84 | 0.91 | 5.15 | Double Exposure → Evensong on Salt |
| [The Black Index](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=c5xkff) | 5 | −11.90 | 3.24 | 5.84 | The Lacquer Garden → The White Cut |
| [The Quiet Brush](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=3121ck) | 4 | −12.21 | 2.63 | 4.02 | A Place for the Mist → Snow Above Stillwater |
| [Disk Two](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=140cx1i) | 6 | −11.15 | 2.48 | 4.15 | After the Test Card → The Mill Without a Key |
| [Headwaters](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1aa6fur) | 6 | −11.10 | 1.10 | 3.65 | The Downstream Side → Rain at the Narrows |
| [Sugar House](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=miaotl) | 4 | −13.54 | 0.94 | 1.32 | First Draw → Maple After Rain |
| [The Last Starwood](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=8upzrt) | 6 | −11.44 | 1.95 | 4.22 | The Oath Stones → The Red Mountain |
| [Worlds on a Wire](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=weotl3) | 5 | −11.41 | 1.97 | 3.89 | Space Two → Annex D |
| [Idle Time](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=zngjj4) | 8 | −10.99 | 1.39 | 5.38 | Somebody Left the Lights On → Three Windows Past Midnight |
| [Julia After Rain](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=pmtuxe) | 5 | −11.32 | 3.27 | 4.35 | Keel of the Burning Ship → Three Mouths of the River |
| [Second Shift](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=knkw0d) | 5 | −10.81 | 2.27 | 4.28 | Flood Control Room → Weathering Yard |
| [Sound into Light](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=4rvi) | 6 | −13.59 | 4.50 | 11.04 | Hot Master → Signal Check |
| [Inside the Drop](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=16c248b) | 9 | −11.86 | 2.07 | 5.45 | A Bow by Moonlight → One Step from the Edge |
| [Weightless Records](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1nc6c3q) | 8 | −10.49 | 1.01 | 3.71 | Static in the Fruit Bowl → The Orchard Is Weightless |
| [Dub at Low Water](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=1vpbx2w) | 5 | −9.27 | 1.72 | 2.76 | Blackwater Exchange → Nothing on Channel Three |

## Additional 1.2.1 loops

Both new tours ran through their full holds and transitions, including the return to the first scene, using the browser audio engine. In this run After Rain had a stereo peak of −10.24 dBFS and a largest level step of 4.22 dB. Macro Sessions reached −11.17 dBFS and 4.29 dB. Gain changes below 6 dB can still be audible. Input sources and room settings can change these numbers.

| Tour | Exit | Arrival | Absolute RMS step |
| --- | --- | --- | ---: |
| After Rain | Double Rainbow All the Way | The Third Red Edge | 0.17 dB |
| After Rain | The Third Red Edge | Rain Returning to the Sea | 0.04 dB |
| After Rain | Rain Returning to the Sea | The White Bow | -0.33 dB |
| After Rain | The White Bow | Prism Motor | 4.22 dB |
| After Rain | Prism Motor | Moon Crossing the Spray | -0.29 dB |
| After Rain | Moon Crossing the Spray | Double Rainbow All the Way | -1.96 dB |
| Macro Sessions | Hidden Sanctuary | The Ferryman’s Toll | 2.15 dB |
| Macro Sessions | The Ferryman’s Toll | Motor Oil Mirage | -2.76 dB |
| Macro Sessions | Motor Oil Mirage | Copper Mine | 0.73 dB |
| Macro Sessions | Copper Mine | First Draw | 0.37 dB |
| Macro Sessions | First Draw | A Pocket of Air | 2.76 dB |
| Macro Sessions | A Pocket of Air | Two Bodies, One Shadow | 4.03 dB |
| Macro Sessions | Two Bodies, One Shadow | Twelve Places at Midnight | 0.38 dB |
| Macro Sessions | Twelve Places at Midnight | Jupiter · The Turning Sea | 2.43 dB |
| Macro Sessions | Jupiter · The Turning Sea | The Drowned Choir | 1.42 dB |
| Macro Sessions | The Drowned Choir | A Quiet Appetite | 0.20 dB |
| Macro Sessions | A Quiet Appetite | A Vein of Glass | 4.22 dB |
| Macro Sessions | A Vein of Glass | The Sun at Your Back | -0.06 dB |
| Macro Sessions | The Sun at Your Back | Hidden Sanctuary | 4.29 dB |

Run `npm run play -- --test --background --balance --sound-tours --full "--tour=After Rain" "--tour=Macro Sessions"` for another take. The audio engine includes stochastic voices.
