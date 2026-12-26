# Steel pan

With audio playing, choose a preset or raise **Level** to join the shared beat. **Hits per bar** gives the rhythm its density. Set it to zero to play by hand. You can also play over the rhythm. Applying a local preset preserves a Level you set, all routes and the rest of the mix. While the instrument is silent, a preset also [sets its level](MIXES.md#new-sounds-find-their-level).

Tap or sweep across the steel. Two fingers can play different notes at once. Press harder with a pressure-sensitive stylus for a stronger strike. On a keyboard, Tab enters the pan once, left and right move around the ring, and up and down change octave where that note exists. Home and End select the lowest and highest notes. Space or Enter strikes. Hold Shift for a softer touch.

[![The pan lighting three strikes in Sea breeze](../studio/steel-17-desktop.webp)](../studio/steel-17-mobile.webp)

## Reading the bowl

The lowest note sits at six o’clock and sounds at twice Root pitch. Clockwise neighbours are fourths and anticlockwise neighbours are fifths, folded into the same octave. Moving inward raises the pitch one octave. The central note is two octaves above the lowest. With a 110 Hz root the 25 playable notes cover A3 through A5. The labels round to the nearest equal-tempered pitch. The readout shows the frequency used by the oscillator.

This is a compact transposing interpretation of a tenor layout. See [Copeland’s University of the West Indies paper on note arrangements](https://sta.uwi.edu/eng/wije/vol1802_jan1996/documents/Electro-acoutsicSteelpan.pdf#page=2) and [Trinidad and Tobago’s National Library guide to the steelband](https://www.nalis.gov.tt/resources/tt-content-guide/steelband/).

The little gold marks show which notes the rhythm can use. Turn **Reach** to add or remove steps of the major pentatonic scale. You can always play all 25 notes by hand. Aqua shows contact, even with audio off. A ringing note glows amber and fades according to its strike strength and age. The pitch display follows your selection while you move around the pan with the keyboard.

The display shows sixteen steps of one bar. Taller marks predict higher strikes. Set **Hits per bar** to zero and the display follows the strongest ringing note instead. Reduced motion keeps the contact and pitch cues and suppresses the fading highlights and strength meter.

The rhythm spaces strikes across the bar, shifts the rounding between bars and follows the shared swing. Pitch and force come from the bar and stroke index, so the same settings and clock position give the same part.

## Shaping a strike

**Mallet** controls contact time, high partials and a short burst of filtered noise. **Ring** sets the lowest note’s nominal decay to −60 dB. High notes have shorter tails. **Bloom** exchanges energy among three damped modes near the fundamental, octave and twelfth. Harder blows transfer more energy. These controls affect new strikes, including notes scheduled a short time ahead. Level fades the whole instrument.

[Rossing, Hansen and Hampton](https://pubmed.ncbi.nlm.nih.gov/10955647/) report how tuners set the lowest modes. [Ali and Khan’s EUSIPCO study](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0001002.pdf) describes energy exchange between modes. This voice uses an original approximation. It rotates three complex amplitudes with damping, couples their resonant products and adds short inharmonic flexure. Each strike generates its waveform from scratch. Hand strikes follow their positions on the bowl in stereo. The pentatonic notes lie on the centreline or to the right. The generated part balances each four-bar phrase around the centre while preserving the spacing between notes. A ten-note limit, short releases and a soft knee bound overlap before the Steel strip.

## Listening suggestions

These are optional starting points for a local audition. The existing scenes and presets retain their own mixes.

| Scene or sound preset | audioSteel | audioSteelMallet | audioSteelRing | audioSteelBloom | audioSteelHits | audioSteelReach |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Maple After Rain | 16 | 22 | 1.62 | 38 | 3 | 4 |
| Three Measures of Chalk | 10 | 12 | 0.82 | 32 | 3 | 2 |
| Tape dub | 14 | 45 | 0.72 | 53 | 5 | 3 |

On Maple After Rain, listen for soft notes between the glass bells. Three Measures of Chalk keeps the three-strike pulse with a small pitch range. Tape dub leaves space for the delayed repeats.

## Local verification

Run `node tests/steel-pan.test.mjs` for tuning, modal energy, rhythm, routing and patch checks. The interface suite’s `checkSteelPan(page)` exercises the Lit controls and offline Web Audio. The focused Chrome 154 run covered 245–900 px widths, three themes, keyboard strikes, sweeps, two-finger cancellation, simulated pen pressure, preset isolation, pinning, modulation and reduced motion. All 25 targets responded once per tap at both 245 and 390 px under touch emulation. Hiding the panel stopped meter polling.

At 48 kHz, 112 BPM, 110 Hz Root and 74% Level, the first four bars of each rhythm preset gave the following right-minus-left energy differences. Each render lasted nine seconds with the first strike at 35 ms. Positive values favour the right channel. Combined stereo RMS changed by less than 0.02 dB for each preset.

| Preset | Original | With phrase centring |
| --- | ---: | ---: |
| Sea breeze | +3.15 dB | +0.10 dB |
| Soft rain | +3.88 dB | +0.12 dB |
| Double time | +4.19 dB | −0.01 dB |
| Low tide | +4.54 dB | +0.03 dB |

At 48 kHz and 120 BPM, halving Level from 74% to 37% halved the default peak from 0.190 to 0.095. A burst of 32 generated and 10 manual strike requests at maximum settings peaked at 0.478, 0.479, 0.479 and 0.481 at 32, 44.1, 48 and 96 kHz respectively. At 48 kHz, one batch took about 43 ms to synthesize and schedule. Output was silent from 68 ms after pause, disposal or level zero.

A separate offline test sent a tap and a soft keyboard strike through the linked Steel strip and the mixer. Mute settled to digital silence and unmuting restored output. These checks used a desktop browser and emulated input. They exclude physical speakers, mobile hardware and stylus pressure hardware.
