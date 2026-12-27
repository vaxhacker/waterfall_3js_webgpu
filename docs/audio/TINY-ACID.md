# Tiny Acid on the Synth strip

With audio and the simulation running, choose **Acid · Frog hop** in **Synth preset**. A silent synth comes in at a level that [fits what already plays](MIXES.md#new-sounds-find-their-level). The amber bass notes hop between octaves. Turn **Upper keys** down to hear the bass alone. Restore the keys for the mint-green replies.

**Synth preset** recalls the sound and its matching phrase immediately. **Synth pattern** changes the two-bar part while keeping the dials where you left them. Both keep your bass wave, level, mute, solo, sends, modulation and shared timing. A muted strip stays silent until you clear the condition shown beside the frog.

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

**TWIN** adds a second, slightly sharp saw oscillator with independent drift. A moving comparator turns it into a pulse with varying width. The pulse and first saw share a saturating buffer, a coupling high-pass and a swept low-pass before the normal instrument filter. Both oscillators follow slides and wow. Attack FM reaches the first oscillator. The upper keys keep their original sound. For a darker bass try TWIN with the filter peak near 1.2 kHz, a little resonance and a short sweep.

## Make a variation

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

The other Synth patterns, including **Stutter acid** and **Slate dub**, keep their original bass and keyboard parts. The four generator sliders prepare variations for the next Acid pattern while a classic phrase plays.

The silver panel turns yellow when one of the four Acid patterns is active. The 32 lenses below the display show one sixteenth note each. Red marks a bass note. During playback, a brighter light follows the cursor. A positive scene trigger on Synth level lets each fresh impact play one bass pitch. The upper keys and linked slides wait for the regular clock to return. Focus a dial or slider for arrow adjustments, click its value to type, or hold Shift for a fine knob drag.

## Local checks

Run `node --test tests/synth.test.mjs` for score identities, scene recall, independent edits and legal slide pairs. The [Chrome fixture](../../tests/synth-device.mjs) checks Web Audio renders, timing, controls, mapping, reduced motion and widths down to 245 px.

In headless Chrome 154, the fixture rendered about 101 seconds of audio in 1.24 seconds offline. The highest absolute sample at the Synth output was 0.797 or less. The stress cases include high resonance over a sustained chord, maximum swing at 200 BPM and sample rates of 24, 48 and 96 kHz. These measurements cover the tested settings before the channel strip. They do not measure live latency.
