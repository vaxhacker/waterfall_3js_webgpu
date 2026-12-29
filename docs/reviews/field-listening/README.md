# Listening to Hidden Sanctuary

**A walk with two ears** · *The microphone walked from the pool to the bank. The cable took the scenic route.*

[![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../../postcards/pool.webp)](https://thewaterfall.co/#p=cwmo43)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Full size](../../postcards/pool.webp)

Listen to the same stretch of water from Close, Pool and Bank. Hold one position and toggle the reflections to hear how much of the change belongs to the room.

[field-study.mjs](../../../build/field-study.mjs) · [Field recorder](../../field-recorder/README.md)

## From the recorder to the stand

| **Field Recorder** | **Microphones** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../postcards/field.webp)](../../postcards/field.webp) | [![The microphone desk in Field Recorder over Multnomah Falls](../../postcards/mics.webp)](../../postcards/mics.webp) |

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
The original recording has no recoverable 3D coordinates. In the [production recorder](../../FIELD-RECORDER.md), Scene IR calculates the
six early arrivals directly at the center of the sounding mics. It uses the
room’s feedback network for the decay. The study uses its own rendered tail.

## Compare three water mixes

The study pairs each of the following takes with its source. Switch while
playing to compare the same position. The three finished mixes also follow
Garden at dawn in Field Recorder. Existing recordings keep their indexes.
The water comes from the credited field recordists. The electronic layers
come from [Legowelt’s instrument packs](https://www.legowelt.org/samples/).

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

## Instrument layers

In **Tours → Night Glass FM**, open **Field Recorder → Loop & fades · Night glass**.
Turn the Night glass dial to zero to compare the original voices. The next
notes follow the dial. Existing scenes start at zero. One shared 18-second
stereo tape holds nine blends of instruments, surf and rain. The web player
loads it on first use. The offline edition includes it.

| Instrument | Additional sounds | Where to listen |
| --- | --- | --- |
| Hammer | K4 DigiAnvil | The Drowned Forge. The mechanical impact adds an attack above the original ring. |
| Belfry | K4 DigiMetalBell and SY35 Bellotopy2hi | Saturn. The two sounds track each bell strike together. |
| Firefly keys | Alpha Juno Harpsoft1 | The Bell in the Leaf. Branch growth triggers the pluck. |
| Rivet Beat | Drumnibus AnalogShaker3 | Midnight Spillway. The shaker follows the hats. |
| Agate | Drumnibus Losimple rim and PSS-795 BongoHigh | The Drowned Forge. Listen to the rim and talking drum lanes. |
| Grains | Matrix 1000 Icepalace | Nothing on Channel Three. Try reversing the recorded grains. |
| Strata | Juno 106 English Coast Fog and Jupiter-8 Moodwaves3 | The Dreaming Reef. A new swell comes in on the downbeat. |
| Choir | K4 12BitsChoirHigher2 and JV-2080 PoseidonVoice 3 | The Dreaming Reef. The voices share the choir’s envelope. The JV pack is by Legowelt and Elektrovolt. |

## Regenerate the mixes

The regular build uses the finished MP3s. To replace them and their waveform
previews from a local instrument library, use Node 22 or newer and FFmpeg
with libmp3lame. The exact WAV stems, trims and cuts are in
`build/local-water.mjs`. Keep the original sample files outside the project.

```sh
node build/local-water.mjs "/path/to/instruments"
```

## Check the whole tour

Run `npm run build` and then `node tests/night-glass.mjs` with Node 24 and
Chrome installed. The first check moves a solo mic 240 times at 48 kHz
while switching through all three takes and back. An audio worklet checks
the recording strip in real time so that music cannot hide a dropout.

The second check renders both decks offline through all seven stops and
back to the opening take. It checks the active recordings, shared instrument
download, Scene IR, peak and both channels in 100 ms windows after startup.
Neither check measures physical speaker output.

---

[↑ reviews](../README.md) · [Postcards](../../postcards/README.md) · [WaterfallSim](../../../README.md)
