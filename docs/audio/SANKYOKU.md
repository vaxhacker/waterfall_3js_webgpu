# Sankyoku · 三曲

With playback and audio running, choose a preset or raise **Level**. **Moon on water** puts seven koto plucks, five shamisen strokes and three shakuhachi breaths across eight beats. The thirteen presets preserve a Level you set, strip settings, Master, tempo, swing and root pitch. While the instrument is silent, a preset also [sets its level](MIXES.md#new-sounds-find-their-level).

## Play the koto

Tap a string or sweep across several strings. Hold Shift to soften the attack. Use the arrow keys, Home or End to move, then Space or Enter to pluck. **By hand** rests every automatic part. Keep **Koto Mix** above zero to hear your own notes.

All thirteen strings can ring together. Repeating a string damps its previous note. The first and fifth strings share a pitch and ring independently. At a root of 98 Hz, **Hira-jōshi** starts on D4, drops to G3 on the second string and rises to A5. The four settings use equal-tempered steps relative to the second string. The first two draw on the [koto tuning described at San José State](https://www.sjsu.edu/ihouse/news/S19Newsletter.pdf#page=12) and [Berklee’s pentatonic examples](https://blogs.berklee.edu/2021/04/string-theory-by-robin-stone/).

| Tuning | Semitones |
| --- | --- |
| Hira-jōshi | 0, 2, 3, 7, 8 |
| Kumoi | 0, 2, 3, 7, 9 |
| Open fifths | 0, 2, 5, 7, 9 |
| Minor pentatonic | 0, 3, 5, 7, 10 |

## Shape the rhythm

- **Crossing tides** adds the optional shime-daiko. Listen for three, five, seven and eleven evenly divided pulses against one another. Set **Swing** to zero in the shared transport for straight time.
- **Pulses** divides one **Cycle** of 2–16 quarter notes into up to 23 slots per part. **Rests** leaves evenly spaced holes. **Accents** emphasizes notes among the remaining attacks. The stars show accents, the beads show notes and the hollow circles show rests.
- Drag a path to change **Offset**. Moving by one gap shifts its accents and rests by one pulse. A value of 0.5 lands halfway between pulses. **Drift** rotates the shamisen and drum against the flute each cycle while the koto keeps its place.
- **Ma** reserves the end of each cycle for decay. **Humanize** varies touch and lets individual attacks arrive slightly late. Set **Evolve** and Humanize to zero for a repeating contour. **Seed** picks the shape and **Range** sets its height.

Sankyoku schedules fractional positions between consecutive swung sixteenths. It computes each cycle directly from the shared transport position and settings. The display reads sounding attacks from the audio clock. Reduced motion keeps the paths and controls visible without moving the cursor.

## Sound and visual references

The traditional trio appears in [Highlighting Japan’s interview about Japanese musical culture](https://www.gov-online.go.jp/hlj/en/september_2025/september_2025-00.html). The polyrhythms, melodic generator and added percussion are contemporary choices. The instrument synthesizes its sounds from damped modes and noise. It uses no recorded performances or stored melodies.

| Part | Listen for |
| --- | --- |
| [Koto](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/644) | A short nail impact leads the ringing board. Try a soft stroke, then a firm one with Pressure up for a larger bend. |
| [Shamisen](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/646) | Bachi brings out the tap against the skin. Sawari adds a buzz that lingers on the lowest string. Accented stopped notes slide into pitch. |
| [Shakuhachi](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/2368) | Air arrives before the pitched tone and trails it. Vibrato moves pitch, level and upper harmonics together. |
| [Shime-daiko](https://omeka-s.grinnell.edu/s/MusicalInstruments/item/1258) | Tension raises the paired head resonances. The short wooden crack stays in place as you tune the heads. |

The [Met’s survey of Japanese writing boxes](https://www.metmuseum.org/essays/japanese-writing-boxes) informed the lacquer, gold powder and mother-of-pearl treatment. The cranes, plum branch, landscape and wood grain are original procedural drawings.

## Comparing the sound

Pro Musica Nipponia’s guides to [koto](https://www.promusica.or.jp/english/koto.html), [shamisen](https://www.promusica.or.jp/english/shamisen.html) and [shakuhachi](https://www.promusica.or.jp/english/shakuhachi.html) informed the gestures. Their examples for Minoru Miki’s *Composing for Japanese Instruments* provided the recording references below. The instrument generates every sound locally.

The table compares brightness using the power-weighted center of a Hann-windowed spectrum 30–145 ms after each strike. Chrome rendered one isolated accent per part at 48 kHz with default tone controls and Humanize off. Both signals were analyzed in mono at 24 kHz. Times locate the attacks in the University of Rochester Press examples.

| Part and recording | Root or tension | Earlier model | Revised model | Recording |
| --- | --- | ---: | ---: | ---: |
| [Koto 3.6](https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=29597) at 13.232 s | 110 Hz | 301 Hz | 1,158 Hz | 1,263 Hz |
| [Shamisen 2.23](https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=29592) at 7.990 s | 124 Hz | 457 Hz | 1,160 Hz | 1,147 Hz |
| [Shime-daiko 4.21](https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=29599) at 7.950 s | 45% | 327 Hz | 478 Hz | 501 Hz |

[Shakuhachi example 1.29](https://urresearch.rochester.edu/institutionalPublicationPublicView.action?institutionalItemId=29587) shows pitch oscillations near 5.9 Hz at 76–78 s and 5.2 Hz at 84–87 s. For a held 294 Hz tone, the model’s vibrato rate changed from 4.4 to 5.7 Hz. The second harmonic now swells as the pitch rises. These comparisons describe particular notes. They cannot establish how convincing the instrument sounds in a room or through phone speakers.

All thirteen presets stayed within 0.6 LU of their previous integrated loudness in stereo. The highest true peak was −3.1 dBTP. FFmpeg measured one cycle per preset at 48 kHz, Level 100%, root 110 Hz, 96 BPM and 12% swing, with a thirteen-string sweep for **By hand**. Across seven local Chrome trials, the median time to render 15.2 seconds of **Moon on water** offline rose from 175 to 286 ms.
