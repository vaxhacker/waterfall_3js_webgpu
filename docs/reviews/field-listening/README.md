# Listening to Hidden Sanctuary

From the repository root with the project dependencies installed, run
`node build/field-study.mjs`. Open `.cache/field-listening.html` in a browser.
Playback starts only when you press Play. No microphone permission is needed.

Try **Close**, **Pool**, then **Bank**. Drag the microphone or use the arrow
keys for finer adjustments. The illustration represents a stereo recording.
Movement changes its level, brightness and pan. **Scene reverb** reveals the
shipped Hidden Sanctuary still and adds a model of its reflections. Switch it
off at the same position to compare.

The study samples the terrain at 187 listener positions. Each position uses
the six path delays, gains and directions from `areaResponse`. A filtered,
decaying noise tail fills in the later reflections. Moving between positions
crossfades impulse responses. The rays are schematic. This is a synthetic
response for one landscape, with a stationary upstream-facing listener.
The original recording has no recoverable 3D coordinates. The production
recorder keeps its existing eight-stand desk and algorithmic room.

## Try three extra takes with local sounds

The optional build uses 11 individual instrument sounds from
[Legowelt's sample packs](https://www.legowelt.org/samples/). Supply a folder
containing the WAVs listed below, including subfolders. Node 22 or newer and
FFmpeg with libmp3lame are required.

```sh
node build/field-study.mjs --local "/path/to/instruments"
```

- In `.cache/field-listening.html` the selector pairs each source recording
  with its mix. Switch while playing to hear the same position in the loop.
- In `.cache/local-water.html` open **Field Recorder → Microphones → Nature
  recording**. The new stereo takes follow Garden at dawn. Use the original
  seven takes for saves shared with a stock build. The three extra indexes
  are local to this edition.

Both outputs stay under the ignored cache. Keep them private. No third-party
sample files are distributed with this study. The normal build, gallery,
existing take numbers and Grains source stay unchanged.

### Midnight spillway

Compare **River falls** by Tom Kaszuba with the mix. Listen for a low roar
under the impact and a wider spray above it.

- Roland JD-800 — `FX-NoizeDistantWaterfallLike.wav`
- Kawai K4 — `FX-BreenMovieAtmosphere.wav`
- E-mu Vintage Pro — `PAD-EMUdigiwaterfall.wav`

### Glass cistern

Compare **Canopy rain** by Cinetony. The Jupiter noise holds the bed steady.
Two closely spaced ER-1 drops at 4.8 and 5.1 seconds make a short stereo
room especially easy to hear.

- Jupiter-8 — `FX Noise Light Rain Traffic.wav` and `FX StormDrop1.wav`
- Electribe ER-1 — `FX-ER1-WoodzbloxDropletz.wav`
- Quasimidi Sirius — `Synth-DigiDroplet2.wav`

### Below the pier

Compare **Shore wash** by Tom Kaszuba. The wharf and surf overlap under
the waves. Listen for the brush and bright splash as the water recedes.

- Roland JD-800 — `FX-UnderwaterWharf.wav`
- Oberheim Matrix 1000 — `OBM1000Surf.wav`
- Yamaha PSS-795 — `PSS795-Brushwhrilpool.wav` (original spelling)
- Korg Mono/Poly — `DRUMS-NoiseSplash.wav`

## Selection notes

The source library contained 5,026 distinct WAVs across 19 packs. A second
pass compared the 5,005 clips of at least 200 ms with Flowing water, River
falls, Mühlgraben, Shore wash and Canopy rain. Each comparison used eight
frequency bands, the strongest bin's share of power, spectral movement and
level variation. Among the longer, less tonal candidates, the K4 atmosphere
scored closest to River falls. The JD-800 waterfall has a much lower spectral
centre (248 Hz versus 2,303 Hz), making the two useful together. These are
synthesizer textures layered with credited field recordings.

The eleven layers, cue times and trims are in `build/local-water.mjs`. The
recordings are 24 seconds long. The recorder uses 350 ms for the loop seam.
For a listening check, solo the Recording strip, compare the three pairs,
listen across a wrap and switch mic layouts while a take runs.

## Other promising uses

These twelve additional sounds are listening recommendations. They are
separate from the three water mixes.

| Instrument | Candidate | First experiment |
| --- | --- | --- |
| Hammer | K4 DigiAnvil | Use the first 180 ms for the strike in The Drowned Forge. Keep the synthesized ring responsive to hammer size and pan. |
| Belfry | K4 DigiMetalBell and SY35 Bellotopy2hi | Use the C4 and C5 zones on the existing strike, retaining the upper partial in The First Peal. |
| Firefly keys | Alpha Juno Harpsoft1 | Trigger one short pluck per branch opening in The Bell in the Leaf. |
| Rivet Beat | Drumnibus AnalogShaker3 | Compare it on the hat lane against the spray in Nine Tons on the One. |
| Agate | Drumnibus Losimple rim and PSS795 BongoHigh | Change one lane at a time in The Ferryman’s Toll and A Quorum of Frogs. |
| Grains | Matrix 1000 Icepalace | Sweep the recorded playhead through the 693 ms rise in Turn the Glass Over. Keep the live input independent. |
| Pad | Juno 106 English Coast Fog and Jupiter-8 Moodwaves3 | Listen for masking by low water in The Frost Seal. Compare a higher sustain. |
| Choir | K4 12BitsChoirHigher2 and JV-2080 PoseidonVoice 3 | Compare slow and fast vowel layers in No Clocks Downstairs. The JV pack is by Legowelt and Elektrovolt. |

In the 582-preset 1.12.0 survey, 344 had Grains enabled. Of those, 308
used the recorded side alone, nine blended it with live water and 27 were
fully live. A recorded option would therefore be audible in up to 317
presets. This count describes potential reach, not an edit to those presets.
