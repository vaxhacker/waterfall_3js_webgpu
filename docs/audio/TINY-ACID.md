# Tiny Acid on the Synth strip

With audio and the simulation running, pick **Acid · Frog hop** from **Synth preset**. The amber bass notes hop between octaves. The mint-green keys answer. Try **Surprise me** a few times. If you liked the last groove better, tap **Back**.

## Play with the groove

- Turn the orange **SPICE** dial toward **Mild** for more space or **Wild** for more bounce. Double-click to return to 50%, where you hear the original groove. The upper keys stay put as you turn.
- On the yellow panel, **Surprise me** gives you a new bass line with the same keys. SPICE fills in the gaps and adds slides and accents. On the silver panel, **Surprise me** swaps in another pattern with a similar feel. SPICE softens the bass or adds little repeats.
- **Back** returns to the groove just before the last surprise, keeping your current SPICE. To start over, choose the original preset again. Save the scene or make a personal preset to keep a discovery.
- **Fine tune** opens the sound controls. Use **Synth pattern** here to try a specific groove with your current sound. Turn down **Upper keys** to hear the bass alone.

A silent synth comes in at a level that [fits what already plays](MIXES.md#new-sounds-find-their-level) when you choose a factory preset or tap **Surprise me**. Both keep your chosen level, bass wave, mute, solo, sends, modulation and shared timing. The light beside the frog tells you if anything is keeping the synth quiet.

## Change the bass wave

Turn **Bass wave** or tap a name around the dial. Try **X9** with the filter open, then click **SAW** to compare. The next bass attack uses your selection. A slide already in progress finishes on its original wave. The upper keys, notes and clock stay put.

The first stop restores the original oscillator, **SAW** for acid bass or **TRI** on patterns that start with a triangle. **SQR** selects a square wave. The green **Sample card** light comes on for the four waves below. Save the scene to keep your choice in a file or link.

| Stop | Legowelt instrument | Source tone |
| --- | --- | --- |
| X9 | Kawai K4 | `Bass-Digi3032.wav` |
| BORG | Korg Mono/Poly | `BASS-1VCOacidic2.wav` |
| YOLO | Roland Alpha Juno | `Synth Aciddump10noRezzz.wav` |
| M-mm | E-mu Vintage Pro | `BASS-303-esque.wav` |

The built-in card uses [48 harmonic levels per wave](../../src/sim/bass-waves.ts), measured from [Legowelt’s instrument packs](https://www.legowelt.org/samples/). Each profile averages five windows of eight cycles each. Tiny Acid supplies the phase, pitch, envelope and filter. No WAV files are needed.

## Fine tune a generated bass line

Choose **Acid · Frog hop**, open **Fine tune** and keep **SPICE** at 50% to hear the exact counts below.

1. Keep **Seed** at 23 and drag **Rests** from 0 to 16. Each step removes one sixteenth note. The opening root and the remaining pitches stay put.
2. Move **Slides** from 0 to 8. The sloping lines connect pairs of adjacent notes. One attack now covers both pitches. **Bass glide** sets how long the bend takes, limited by the length of the second note. At zero the pitch changes immediately and the note still stays connected.
3. Bring in **Accents**. A triangle marks each louder, brighter attack. Move **Filter peak** or **Resonance** during a long slide to hear the held note change.
4. Change the seed for a different bass line. The upper part stays the same. Returning to the same pattern, seed, rests, slides and accents reproduces the line. Save the scene to keep the patch and routing together.

| Acid pattern | Listen for | Try |
| --- | --- | --- |
| Frog hop | Octave jumps | Shorten **Note length** for a skipping bass |
| Jellyfish | Longer bends through a minor scale | Set **Slides** to 8 and ease back **Sweep** |
| Pepper pip | Tight pitch changes and sharp attacks | Turn up **FM attack** and compare with zero |
| Starfruit | Wider intervals and stereo replies | Change **Key spread** while the bass stays centred |

On the silver panel, including **Stutter acid** and **Slate dub**, the four generator sliders prepare the next Acid pattern. SPICE still changes the groove you hear.

The silver panel turns yellow when one of the four Acid patterns is active. The 32 lenses below the display show one sixteenth note each. Red marks a bass note. During playback, a brighter light follows the cursor. A positive scene trigger on Synth level lets each fresh impact play one bass pitch. The upper keys and linked slides wait for the regular clock to return. Focus a dial or slider for arrow adjustments, click its value to type, or hold Shift for a fine knob drag.

## Local checks

Run `node --test tests/synth.test.mjs` for score identities, scene recall, independent edits and legal slide pairs. The [Chrome fixture](../../tests/synth-device.mjs) checks Web Audio renders, timing, controls, mapping, reduced motion and widths down to 245 px.

The fixture compares Mild and Wild on every preset and checks the peak at the Synth output before the channel strip. The stress cases include high resonance over a sustained chord, maximum swing at 200 BPM and sample rates of 24, 48 and 96 kHz.
