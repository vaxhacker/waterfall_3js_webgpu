# WaterfallSim 1.2 · Studio mixes

[Check the sound](../GUIDE.md#check-the-sound) · [Tour levels](TOURS.md) · [Catalog](../CATALOG.md) · [Guide](../GUIDE.md#build-the-soundtrack)

Press **L** for the mixer and choose one of these arrangements as its **Sound preset**. Applying a mix preserves the master and channel strips. A muted or soloed strip can change what you hear. The measurements below use default strips and a 55% master.

## Dub at Low Water

The [Dub at Low Water](https://thewaterfall.co/#t=1vpbx2w) tour plays five original sessions at 108 BPM. Each cue runs for 16 bars including a two-bar dissolve. Try the two-bar parts separately in **Synth**, then use **Rhythm** to change the percussion. The tour adds movement to the playhead, stereo trails and synth tone.

| Session | Bass and keys | Drums | Space | Listen for |
| --- | --- | --- | --- | --- |
| Quay at dusk | Negative space | Lunar dub | Lake echo | A falling chord above staggered bass notes and a distant reply. |
| Offshore current | Quay steps | Four floor | Neon hall | Short chords between kicks, with tape drift on the upper notes. |
| Magnetic splice | Glass splice | Broken orbit | Reverse hit | Uneven keyboard pairs cut through tiny reversals of the waterfall. |
| Oxide dust | Negative space | Signal box | Velvet plate | Filtered metallic crackle over a bass figure and a muted plate. |
| Last ferry home | Opal resolution | Lunar dub | Zero gravity | Longer notes and a suspended chord resolving above the water. |

## New sounds find their level

Switch on a silent instrument, or give it a ready-made sound, and it comes in 5 LU under everything that already plays. In a loud scene it stops at −25 LUFS and in near silence at −29. Its fader moves there, never above 80%. The deep sines of PAN•FORD come in 6 LU higher because a meter hears them louder than an ear does.

When a measured sound needs more room, its own mixer channel can add up to 6 dB of Dry gain. See that change in the mixer or undo it together with the pick. A busier mix leaves less room for this lift. Shared channels, PAN•FORD’s separate bass path, automation, sends and your own channel settings stay put. If the falls boil away before they land, the new instrument takes the quieter water into account.

If the next sound you pick belongs to the same instrument, it gets its own level until you move the fader. From then on the fader stays where you put it. Saved scenes, tours, links and full sound presets bring their own levels and play as before.

The levels come from [a table](../../src/sim/arrival-levels.json) with the loudness of 198 sounds at full level. After adding a sound or changing its settings, run `npm run sound-levels`. It renders what is new by itself in Chrome without playing it and writes the table again. After changing the sound engine, add `-- --fresh` to measure everything again.

## Reading the tables

Every full mix was rendered for nine seconds in stereo at 32 kHz with its room return. RMS, peak and high band are in dBFS and exclude the opening second. Peak is the largest sample. The high band measures what remains after subtracting the output of a one-pole low-pass filter at 4.6 kHz. A dash means a measurement or musical part does not apply.

The terms **revised** and **retained** describe the public mix controls. A repeat render can vary slightly. The [tour table](TOURS.md) also exercises transitions between rooms.

Abrasive noise keeps its metallic pulse. Its level fell from −13.17 to −22.30 dBFS RMS, with 13.49 dB less energy in the high band. Drones leaves more headroom for the root and the low room response. Signal garden uses less resonant water to leave space for its keyboard line.

## Sessions

| Mix | Status | BPM | Keys or chant | Room | Earlier RMS | RMS | Peak | Earlier high | High |
| --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Sunken orchard | Retained | 74 | Orchard dub | Far shore | −22.94 | −22.94 | −11.92 | −46.36 | −46.36 |
| Amber circuit | Retained | 92 | Rubber step | Damped plate | −22.62 | −22.62 | −11.69 | −47.62 | −47.62 |
| Split horizon | Retained | 137 | Contrary motion | Gated snare | −26.43 | −26.43 | −14.40 | −46.48 | −46.48 |
| Clockwork spores | Retained | 151 | Stutter acid | Reverse gate | −26.50 | −26.50 | −13.87 | −47.08 | −47.08 |
| Poolside VHS | Retained | 58 | Tape chords | Digital concert hall | −24.02 | −24.02 | −12.81 | −47.48 | −47.48 |
| Signal garden | Revised | 66 | Firefly keys | Cloud chamber | −23.71 | −23.62 | −11.81 | −46.12 | −47.54 |
| Cloister at dusk | Retained | 62 | Chant | First Baptist, Nashville | −28.38 | −28.38 | −14.41 | −47.62 | −47.62 |
| The long aisle | Revised | 54 | Chant | R1 Reactor Hall | −19.93 | −24.53 | −10.84 | −38.73 | −43.17 |
| River lanterns | Revised | 76 | Chant | Wheldrake Wood | −27.64 | −28.19 | −13.96 | −42.03 | −42.25 |
| Returning light | Revised | 56 | Chant | Far shore | −26.08 | −26.67 | −13.91 | −44.17 | −44.43 |
| Quay at dusk | New | 108 | Negative space | Far shore | — | −23.79 | −10.50 | — | −43.94 |
| Offshore current | New | 108 | Quay steps | Digital concert hall | — | −23.04 | −10.91 | — | −49.81 |
| Magnetic splice | New | 108 | Glass splice | Reverse gate | — | −26.08 | −11.41 | — | −45.42 |
| Oxide dust | New | 108 | Negative space | Damped plate | — | −25.21 | −11.78 | — | −44.67 |
| Last ferry home | New | 108 | Opal resolution | Cloud chamber | — | −23.79 | −12.43 | — | −47.84 |

## Studio

| Mix | Status | BPM | Keys or chant | Room | Earlier RMS | RMS | Peak | Earlier high | High |
| --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Falls | Retained | — | — | WaterfallSim gorge (synth) | −24.21 | −24.21 | −14.61 | −43.27 | −43.27 |
| High tides | Retained | — | — | Central Hall, York | −24.49 | −24.49 | −13.53 | −40.63 | −40.63 |
| Ambient drift | Retained | 52 | — | First Baptist, Nashville | −23.97 | −23.97 | −12.77 | −44.63 | −44.63 |
| IDM | Revised | 154 | — | Wheldrake Wood | −20.89 | −22.60 | −10.96 | −36.92 | −40.02 |
| Abrasive noise | Revised | — | — | R1 Reactor Hall | −13.17 | −22.30 | −10.99 | −26.57 | −40.06 |
| Drones | Revised | — | — | R1 Reactor Hall | −15.17 | −22.68 | −13.48 | −47.57 | −54.74 |
| Rain glass | Revised | 84 | — | Central Hall, York | −31.96 | −27.39 | −13.18 | −47.77 | −42.89 |
| Deep current | Revised | — | — | R1 Reactor Hall | −17.76 | −21.99 | −12.00 | −47.29 | −50.14 |
| Tape dub | Revised | 79 | — | Central Hall, York | −17.16 | −22.51 | −11.54 | −42.70 | −46.57 |

## Environments

| Mix | Status | BPM | Keys or chant | Room | Earlier RMS | RMS | Peak | Earlier high | High |
| --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Dawn canopy | Retained | — | — | Wheldrake Wood | −26.31 | −26.31 | −13.20 | −39.74 | −39.74 |
| Spore print | Retained | 64 | — | Wheldrake Wood | −27.06 | −27.06 | −13.80 | −44.43 | −44.43 |
| Stone radio | Retained | 64 | — | Central Hall, York | −25.31 | −25.31 | −12.68 | −47.29 | −47.29 |
| Night relay | Revised | 64 | — | R1 Reactor Hall | −21.53 | −23.79 | −12.47 | −45.90 | −47.51 |
| Sounding | Revised | — | — | R1 Reactor Hall | −18.32 | −22.25 | −11.64 | −44.47 | −47.32 |
| Airless sea | Retained | 64 | — | First Baptist, Nashville | −26.45 | −26.45 | −13.76 | −48.11 | −48.11 |
| Ice memory | Revised | 64 | — | First Baptist, Nashville | −28.90 | −27.71 | −14.24 | −45.55 | −44.38 |
| Green return | Retained | — | — | Central Hall, York | −26.40 | −26.40 | −13.37 | −42.65 | −42.65 |

## Divine Moment of Truth

| Mix | Status | BPM | Keys or chant | Room | Earlier RMS | RMS | Peak | Earlier high | High |
| --- | --- | ---: | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Divine Moment of Truth | Retained | 60 | Chant | Cloud chamber | −26.80 | −26.80 | −13.64 | −45.97 | −45.97 |
| Prism tide | Retained | 78 | Firefly keys | Orbiting mirrors | −27.54 | −27.54 | −14.62 | −47.05 | −47.05 |
| Folded halo | Retained | 106 | Rubber step | Endless stair | −26.27 | −26.27 | −13.25 | −49.89 | −49.89 |
| Clear return | Revised | 53 | Chant | Pine clearing | −27.53 | −28.23 | −14.25 | −44.48 | −44.66 |
