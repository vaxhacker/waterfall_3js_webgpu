# Tiny Acid on the Synth strip

With sound and the simulation running, choose **Acid · Frog hop** from **Synth preset**. Turn **Filter peak** as the notes jump between octaves. A silent synth comes in at a level that [fits what already plays](MIXES.md#new-sounds-find-their-level).

Each preset picks a sound and a two-bar pattern. Try **Jellyfish** in the small **Pattern** menu inside the display. The notes change while the filter, pitch, wave and level stay put. Choose the original preset again to reset its pattern.

Tiny Acid plays one line. Each amber mark is a note, each triangle is an accent and each sloping line is a slide. The 32 lights show sixteenth notes. A brighter light follows playback. When a scene trigger drives Synth level, each impact steps through the line one pitch at a time.

## Shape the sound

- Shorten **Note length** for more space. Turn **Glide** up to stretch the bend between linked notes.
- Turn **Pitch** up 12 semitones for one octave. It leaves the shared root and tempo alone.
- Try **Resonance** and **Sweep** together for a sharper, moving filter. **FM attack** adds a short burst at the start of each note.

## Change the wave

Turn **Wave** or tap a name around the dial. Try **X9** with the filter open, then click **SAW** to compare. The next attack uses your selection. A slide already in progress finishes on its original wave.

The first stop restores the original oscillator, **SAW** for acid bass or **TRI** on patterns that start with a triangle. **SQR** selects a square wave. The highlighted name shows which wave is playing. Hover over a name to see its source. Save the scene to keep your choice in a file or link.

| Stop | Legowelt instrument | Source tone |
| --- | --- | --- |
| X9 | Kawai K4 | `Bass-Digi3032.wav` |
| BORG | Korg Mono/Poly | `BASS-1VCOacidic2.wav` |
| YOLO | Roland Alpha Juno | `Synth Aciddump10noRezzz.wav` |
| M-mm | E-mu Vintage Pro | `BASS-303-esque.wav` |

The four sample-card stops use [48 harmonic levels per wave](../../packages/waterfall-core/src/sim/bass-waves.ts), measured from [Legowelt’s instrument packs](https://www.legowelt.org/samples/). Each profile averages five windows of eight cycles each. Tiny Acid supplies the phase, pitch, envelope and filter. No WAV files are needed.

For a darker bass, tap **TWIN** and try a filter peak near 1.2 kHz, a little resonance and a short sweep. Two saw oscillators follow the same slide. The second runs slightly sharp and drifts. A moving threshold turns it into a pulse whose width changes over time. The pulse and first saw share a saturating buffer, a coupling high-pass and a swept low-pass before the instrument filter. Attack FM reaches the first oscillator. Upper keyboard parts keep their original sound.

## Existing scenes

The Synth strip can also play older arrangements that include keyboard parts. Opening the panel leaves the scene alone. Choosing a Tiny Acid preset or pattern or turning one of its sound controls switches the strip to a single voice. The panel always shows just that line. The separate tape effect stays available in the mixer.

## Local checks

Run `node --test tests/synth.test.mjs` for score identities, scene recall and slide pairs. The [Chrome fixture](../../tests/synth-device.mjs) checks the 29 solo sounds, timing, controls, mapping, reduced motion and widths down to 245 pixels.
