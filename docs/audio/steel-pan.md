# Steel pan

With audio playing, raise **Level** to join the shared beat. **Hits per bar** gives the rhythm its density. Set it to zero to play by hand. You can also play over the rhythm. Applying a local preset preserves Level, all routes and the rest of the mix.

Tap or drag across the steel. A stylus can vary the force with pressure. On a keyboard, Tab enters the pan once, left and right move around the ring, and up and down change octave where that note exists. Home and End select the lowest and highest notes. Space or Enter strikes. Hold Shift for a softer touch.

## Reading the bowl

The lowest note sits at six o’clock and sounds at twice Root pitch. Clockwise neighbours are fourths and anticlockwise neighbours are fifths, folded into the same octave. Moving inward raises the pitch one octave. The central note is two octaves above the lowest. With a 110 Hz root the 25 playable notes cover A3 through A5. The labels round to the nearest equal-tempered pitch. The readout shows the frequency used by the oscillator.

This is a compact transposing interpretation of a tenor layout. See [Copeland’s University of the West Indies paper on note arrangements](https://sta.uwi.edu/eng/wije/vol1802_jan1996/documents/Electro-acoutsicSteelpan.pdf#page=2) and [Trinidad and Tobago’s National Library guide to the steelband](https://www.nalis.gov.tt/resources/tt-content-guide/steelband/).

The small display shows a bar of sixteen steps. Taller marks predict higher strikes. **Reach** counts steps of a major pentatonic scale and limits the generated part only. The timing distributes strikes across the bar, shifts the rounding between bars and follows the shared swing. Pitch and force come from the bar and stroke index, so the same settings and clock position give the same part. Highlights follow sounding notes, with intensity estimated from strike velocity and elapsed time.

## Shaping a strike

**Mallet** controls contact time, high partials and a short burst of filtered noise. **Ring** sets the lowest note’s nominal decay to −60 dB. High notes have shorter tails. **Bloom** exchanges energy among three damped modes near the fundamental, octave and twelfth. Harder blows transfer more energy. These controls affect new strikes, including notes scheduled a short time ahead. Level fades the whole instrument.

[Rossing, Hansen and Hampton](https://pubmed.ncbi.nlm.nih.gov/10955647/) report how tuners set the lowest modes. [Ali and Khan’s EUSIPCO study](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0001002.pdf) describes energy exchange between modes. This voice uses an original approximation. It rotates three complex amplitudes with damping, couples their resonant products and adds short inharmonic flexure. Each strike generates its waveform from scratch. The stereo position follows the note’s position on the bowl. A ten-note limit, short releases and a soft knee bound overlap before the Steel strip.

## Listening suggestions

These are optional starting points for a local audition. The existing scenes and presets retain their own mixes.

| Scene or sound preset | audioSteel | audioSteelMallet | audioSteelRing | audioSteelBloom | audioSteelHits | audioSteelReach |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maple After Rain | 16 | 22 | 1.62 | 38 | 3 | 4 |
| Three Measures of Chalk | 10 | 12 | 0.82 | 32 | 3 | 2 |
| Tape dub | 14 | 45 | 0.72 | 53 | 5 | 3 |

On Maple After Rain, listen for soft notes between the glass bells. Three Measures of Chalk keeps the three-strike pulse with a small pitch range. Tape dub leaves space for the delayed repeats.

## Local verification

Run `node tests/steel-pan.test.mjs` for tuning, modal energy, generator, routing and patch checks. The interface suite’s `checkSteelPan(page)` tests Lit editing and offline Web Audio. The focused Chrome 154 run used touch emulation. It covered 245–900 px widths, three themes, preset isolation, keyboard strikes, sweeps, the pin button and modulation routes. The focused fixture also checked reduced motion and confirmed that hiding the panel stopped meter polling.

At 48 kHz a 74% level produced a 0.171 peak in the default patch. Halving Level halved the peak. A burst of 32 generated and 10 manual strike requests with the controls at their upper limits peaked below 0.54 at 32, 44.1, 48 and 96 kHz. At 48 kHz the browser spent about 43–55 ms synthesizing and scheduling all 42 requests in a batch. The test measured silence from 68 ms after pause, disposal or level zero. These are isolated offline measurements. They exclude the full mixer, the rest of the scene and physical speaker or mobile hardware tests.
