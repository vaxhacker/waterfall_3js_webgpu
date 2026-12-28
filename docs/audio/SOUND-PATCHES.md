# Sound presets and the waterfall

[Studio mixes](MIXES.md) · [Mixer guide](../GUIDE.md#mix-the-channels)

**Falls** is still the starting sound. The other 35 arrangements and 15 instrument presets have new balances or timbres. They use the existing water recording, synthesized parts and space responses. The sound picker preserves each channel’s routing.

## What to listen for

- **High tides** recedes far enough to hear individual drops. **Rain glass** has a separate attack for each bell. In **Cloister at dusk** the stream carries through the chant’s rests.
- **IDM**, **Tape dub** and **Night relay** use different drum patterns, decay times and hat levels. The kick in **Sunken orchard** settles near A1, a fifth above D1. **Amber circuit** puts the kick near E1 below the A bass.
- In **Quay at dusk**, listen for the descending chord between the bass notes. **Offshore current** has a brighter, shorter chord, and the metal in **Oxide dust** leaves more room for the keys. The five dub sessions share 108 BPM and a 55 Hz bass note.
- **Divine Moment of Truth** moves from a rising carrier and chant through the brighter, rhythmically active middle movements to water and birds in **Clear return**. In **Environments**, compare the gaps between chirps in **Dawn canopy** with the short reversed splashes in **Ice memory**.

The picker keeps the listener’s strips, Master processing and return levels. A complete mix can set the level of reverb B. At the default console balance each source feeds B at −6 dB, the B fader starts at −6.1 dB and the sends to Echo A are off. For repeats, raise a source’s A send or add Dotted echo to that strip.

## Render checks before the direct mix changed

Chrome rendered all 36 arrangements twice per rate, once as complete settings and once through the picker on a fresh console at 55% Master. Both paths use the app’s mixer, decoded water, selected impulse and 40 ms scheduling steps. The test fixes discharge at 13.6 and distance at 10. Each row covers 36 stereo files. The 48 kHz set combines a complete pass with fresh renders of the four arrangements revised afterward. The step is the largest change in integrated loudness between adjacent files in the picker’s order, measured without crossfades.

| Rate and duration | Settings | LUFS range | Largest step, LU | Highest true peak, dBTP |
| --- | --- | --- | ---: | ---: |
| 32 kHz, 14 s | Complete | −23.9 to −21.0 | 1.8 | −10.2 |
| 32 kHz, 14 s | Picker | −24.4 to −21.1 | 2.0 | −10.6 |
| 44.1 kHz, 36 s | Complete | −24.0 to −20.8 | 1.9 | −10.3 |
| 44.1 kHz, 36 s | Picker | −24.7 to −20.7 | 4.0 | −10.9 |
| 48 kHz, 36 s | Complete | −23.9 to −20.7 | 2.1 | −10.2 |
| 48 kHz, 36 s | Picker | −24.7 to −20.5 | 4.2 | −10.8 |

The comparison used the same single-reverb mixer with the previous patches. At 32 kHz the largest step fell from 3.4 to 1.8 LU for complete mixes and from 7.8 to 2.0 LU for the picker. In the picker, **Abrasive noise** fell from −13.7 to −21.3 LUFS. Shaping the metal at its source reduced the strongest 128 ms window above 2 kHz by 9.5 dB. The quietest 100 ms in **Cloister at dusk** rose from −48.5 to −39.6 dBFS.

- At 32 kHz every arrangement had **water** on Falls, Field or Grains with a median strip peak of at least −32.3 dBFS. The lowest median peak on **reverb B** was −33.7 dBFS. The test reads both ears every 40 ms after the first second. A stayed silent.
- At 32 kHz, the **55 Hz bass note** in the mono sum of each dub mix accounted for 10–29% of the stereo energy. The test projects each second independently so note attacks can reset phase. Paired renders with upper keys on and off helped separate the chords from the water and percussion.
- The instrument check covers **84 presets** across eleven banks. The hand-played steel pan and rainmaker receive test gestures. **Quiet banks** intentionally mutes the wildlife. With the synth at 64%, the gap between the 90th and 10th percentiles of 100 ms levels increased from 5.8 to 15.4 dB in **Tape chords** and from 2.7 to 7.9 dB in **Hollow keys**. In **Monsoon** the spectral centroid fell from 4.90 to 3.80 kHz. Spectral comparisons used stereo power in 4,096-sample Hann windows at 32 kHz with 50% overlap.
- In this 455-scene snapshot, **240 scenes** inherited a change. Paired 12-second renders used each scene’s own flow, camera distance and modulation. The largest absolute channel difference fell from 2.74 to 1.65 dB. The highest true peak was −10.6 dBTP. The quietest 100 ms was −43.9 dBFS in the deliberately quiet **Signal Check**.

An AI reviewer sampled short mono excerpts from all 36 arrangements and all 84 individual presets. Stereo, mono compatibility and loudness checks used both recorded channels. These checks do not cover live inputs, custom console balances, speakers or headphones.

## Repeat the checks

Run from the project root with Chrome and the project dependencies installed. The first command uses the browser alone. Adding `--listen` saves WAV files and uses FFmpeg’s EBU R128 meter. Reports go to `.cache/sound-patches/<rate>/` with individual presets under `voices/`. Integrated loudness and true peak include the opening fade. The 32 kHz mix checks use seed 77, and the 36-second checks use seed 911.

```sh
npm run play -- --test --background --balance --sound-patches
npm run play -- --test --background --balance --sound-patches --listen
npm run play -- --test --background --balance --sound-patches --listen --voices
npm run play -- --test --background --balance --sound-patches --listen --rate=44100
npm run play -- --test --background --balance --sound-patches --listen --long-listen
```
