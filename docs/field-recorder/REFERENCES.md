# How much sound gets through from behind?

A source at 60° tells us little about what happens behind a microphone. At 3 kHz, Silver pencil and an AKG C480 with a CK61 capsule agree to within 0.03 dB in this comparison at 60°. At 180°, Silver pencil lets through about **13 dB more** relative to the front. Try moving a competing voice behind the stand before changing the tone of the lead voice.

![At 3 kHz the C480 rejects more sound from behind than Silver pencil. The C414 cardioid has a dip near 144° missing from Studio condenser.](rear-pickup.svg)

## Measurements from Graz

The table pairs two generic [Studio models](STUDIO.md) with two physical examples of the same broad type. Each number is the change in level in dB relative to the front at the same frequency. A more negative value means stronger rejection.

| Direction | Graz receiver | Studio model | 375 Hz, Graz / Studio | 3 kHz, Graz / Studio | 12 kHz, Graz / Studio |
|---|---|---|---:|---:|---:|
| 60° | C480 / CK61 | Silver pencil | −2.47 / −2.12 | −2.55 / −2.53 | −3.94 / −2.95 |
| 120° | C480 / CK61 | Silver pencil | −12.13 / −7.30 | −12.19 / −8.67 | −10.26 / −10.57 |
| 180° | C480 / CK61 | Silver pencil | −32.30 / −9.67 | −24.21 / −11.04 | −12.63 / −12.93 |
| 60° | C414 N | Studio condenser | −2.48 / −1.88 | −2.01 / −2.50 | −9.79 / −3.18 |
| 120° | C414 N | Studio condenser | −12.12 / −6.20 | −10.67 / −8.09 | −11.12 / −11.25 |
| 180° | C414 N | Studio condenser | −20.14 / −8.01 | −13.69 / −9.89 | −9.05 / −13.06 |

The C414 in its cardioid setting has **less** 3 kHz pickup at 144° (−24.52 dB) than at 180° (−13.69 dB). The four individual readings at ±144° range from −27.81 to −22.57 dB. Studio condenser reads −9.40 dB at the nearest sample, 145°, and −9.89 dB at 180°. A single rear trim would miss the direction of that change.

### Reproduce the comparison

1. Use Manuel Brandner’s [DirPat receiver measurements](https://phaidra.kug.ac.at/detail/o%3A68229?mode=full&tab=63), Institute of Electronic Music and Acoustics, Graz. The collection carries a Public Domain Mark. The [SOFA copy used here](https://github.com/LCAV/pyroomacoustics/blob/eb1461149ac6ec7df3bc55bedad966067eefc3f0/pyroomacoustics/data/sofa/AKG_c480_c414_CUBE.sofa) has Git blob ID `bc111ffff1da2b258c3b0edf5e6cc2f27a43e194`. Its internal license field is unspecified. This guide includes only the analysis. The audio engine uses no measurements from the archive.
2. Read `Data.IR` at 44,100 Hz. Use all 256 samples of receiver 0 (C480 / CK61) and 2 (C414 N), counting from zero. There are 480 directions at 1.5 m. The coordinate labels are misleading. Follow the [DirPat indexing correction](https://github.com/LCAV/pyroomacoustics/blob/eb1461149ac6ec7df3bc55bedad966067eefc3f0/pyroomacoustics/directivities/sofa.py#L311-L344). Read the angular values as radians. Pair IR row `30*y + x` with position row `16*x + y`. Use rows `y = 7, 8`, at colatitudes 84.375° and 95.625°. These bracket the horizontal plane. Azimuth is `12*x` degrees.
3. Compute the magnitude of the Fourier sum at each stated frequency, using the file’s own sample rate. For each row and frequency, divide by that row’s 0° magnitude. Square the ratios and average over the two rows and both signs of the azimuth. Count 0° and 180° just once per row. Take ten times the base-10 logarithm of that mean. Do not normalize each impulse separately.
4. Read the matching `level_db` columns in the [48 kHz software study](studio-polar.csv). The table uses common azimuths. The chart connects each study’s own sample points. Neither grid was interpolated to score the other.

The measurements include the Graz loudspeaker array and room. The simulated values use combined ear energy in a horizontal scene. The decimals make the arithmetic reproducible. They do not imply that precision for a capsule, especially near a null. Neither the frequency response of a particular unit nor its sensitivity, overload behavior or proximity effect can be recovered from this comparison alone.

## A second reference for distance and direction

Juan Carlos Franco Hernández, Tim Brookes and Enzo De Sena published the [University of Surrey impulse responses](https://doi.org/10.5281/zenodo.4633508) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [measurement paper by Franco Hernández, Băcilă, Brookes and De Sena](https://aes.org/publications/elibrary-page/22014.pdf) describes seven-second sweeps, 25 microphones including the NTi M2211 reference, and 8,136 responses. The archive provides derived impulse responses. Its files were unavailable during this analysis, so the numbers above come exclusively from Graz and Waterfall.

- Start with the unnormalized 48 kHz responses at 1.25 m. Compare the MK 4, U87 Ai cardioid and R-121 with their respective front readings every 5°. Figure 9 reports a deeper MK 4 minimum at 160° than at 180° between 1 and 5 kHz. Check the adjacent 85° and 95° points for the ribbon as well as 90°.
- For tone, pair a test microphone with the on-axis reference at the same distance. Normalize the corrected shape at 1 kHz. The researchers reset preamp gain before each rotation. Absolute level across rotations is unsuitable for a sensitivity or distance-loss comparison.
- Repeat at 0.5 and 5 m where available. The NTG8 lacks the closest rotation. The study used windows of 33.2, 29.4 and 16 ms at increasing distances. Check the useful frequency range before drawing bass conclusions. The nearest distance cannot settle what happens at 15 cm.

## What to try in a listening test

Keep the front level and the 60° response stable. Compare the current [pickup calculation](../../packages/waterfall-core/src/audio/field/pickup.ts) with a candidate that varies rear rejection by frequency and permits an off-rear minimum. The current single-ended shading uses the same value across the rear hemisphere. A fixed EQ boost or cut will also change the voice in front.

Move a competing source from the side to the back. Listen for leakage, a sudden change in tone during the turn and loss of the lead voice in mono. Keep the original mode available. Repeat with an independent physical reference before using any one measured curve as a design target.

[Physical measurement procedure](CALIBRATION.md) · [Blind listening sheet](LISTENING.md) · [Field Recorder](README.md)
