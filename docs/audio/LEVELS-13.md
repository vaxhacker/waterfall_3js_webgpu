# WaterfallSim 1.3 · Sound check

[Scene-by-scene music review](SCORE-13.md) · [Mixer guide](../GUIDE.md#mix-the-channels) · [1.2 archive](QA.md)

All 430 scenes and 60 tours in this selection produced stereo sound at 55% master. No measured 100 ms block fell silent after the opening fade. Only **Signal Check** had level changes over 6 dB when comparing adjacent 12-second scenes by RMS or steady passages in tours. Keep your volume steady through that quiet calibration cue.

| Recording and CSV | Count | Median LUFS | Highest dBTP | Quietest 100 ms in dBFS |
| --- | ---: | ---: | ---: | ---: |
| [Scenes, 12 s at 32 kHz](levels-13.csv) | 430 | −23.60 | −10.5 | −44.92 |
| [Scenes, 36 s at 48 kHz](levels-long-13.csv) | 430 | −23.50 | −10.1 | −44.40 |
| [Selected scenes, 36 s at 44.1 kHz](rate-check-13.csv) | 12 | −24.85 | −11.1 | −35.01 |
| [Tours at written pace](tour-levels-13.csv) | 60 | −23.25 | −9.1 | −45.29 |

These measurements come from an earlier 1.3 build. The CSVs retain titles in the current catalog and use their current indices. Changes since the recordings include the intro sequence, Green Counterpoint, camera framing and macro assignments. An AI reviewer sampled recorded excerpts from every scene and tour. The mixer used each scene’s starting camera distance. Live sensors, microphones and tab inputs were off. Moving listeners, speakers and headphones need separate checks.

## Listen for

Enable **Sound → Make sound** at a low level. Press **L** for the mixer. Choose **S** to solo a channel and **Clear solos** to restore the mix. Some scenes flash or move quickly.

* [The Rain Camera](../rain-camera.md) alternates birds and keys. Follow the chords into the hollow sound of **The Listening Tube** at 150 seconds.
* [Reverse Label](../REVERSE-LABEL.md) brings in a fast break at 65 seconds. Solo **Drums** and compare with **Tape B** muted.
* **Living Score** trades reversed slices for longer grains at 68 seconds. During tuning, its largest step fell from 9.38 to 2.16 dB in the base mix.

## Changes and checks

Fifteen waterfall scenes have softer treble. At Plitvice Lakes, peak 100 ms treble fell 4.91 dB while RMS rose 0.73 dB. In **Near and Far**, birds come forward as focus moves to the leaves. Snow, hail and thaw now have different swells.

Six scenes that shared a beat now have separate two-bar patterns. Compare **Please Move the Mouse** with **The Night Crew**. Trimming **The White Cut** reduced the largest step in **The Black Index** from 5.94 to 4.91 dB. Mid/Side EQ moves the low drone closer to center in **The Lake Keeps Minutes** and both ends of **The Orchard Above the Storm**.

A final 1.3 check cycled 558 audio controls through minimum, maximum and restore. Peak output reached −11.45 dBFS. The quietest restoration measured −26.89 dBFS. The stereo capture stayed connected. This checks rapid edits without proving each was audible. Separate tests covered 36 factory mixes, 15 channels and 870 EQ checks.

## Read the data

Tours cover 8,005 seconds and 419 changes including tails and loop returns. Each step compares average power over up to 3.4 seconds of steady playback on each side. Positive means louder. There were 413 measurable steps. Six continuous transitions in **Fractal Fever** lack steady holds. Their peaks and gaps are included.

Two other changes stand out in catalog order. **Clear Return** to **Into K-Space** rose 6.04 dB in the 48 kHz RMS comparison. **Off Air at Dawn** to **Green Counterpoint** fell 6.1 LU in the 12-second loudness comparison.

CSV IDs start at zero. R−L compares channel levels in dB. The largest channel gap was 1.67 dB in the short takes. At 48 kHz, 5 scenes leaned right by more than 2 dB. The original balance remains in all five, including **Nobody at the Terminal** at 2.31 dB. Treble is the signal minus a one-pole 1.3 kHz low-pass copy. Scene levels skip the first second. Tour blocks skip half a second while tour RMS and sample peaks include the fade. FFmpeg measures loudness and true peak across each complete 16-bit WAV.

Chrome updates the mixer 25 times per second with seed 77 at 32 kHz and seed 911 for both longer takes. The 48 kHz takes cross the loop in scenes using the water recording. The test now follows anvil strikes and waits for the recording, room and audio processors. The Worklets column lists the detected processors. The old test could skip tape, glue or live grains.

## Repeat

With project dependencies, Chrome and FFmpeg installed, run one command at a time.

```sh
npm run play -- --test --background --balance --library --listen
npm run play -- --test --background --balance --sound-tours --full --listen
node tests/studio-levels.mjs
npm run play -- --test --background --balance --library --listen --long-listen
node tests/studio-levels.mjs --long-listen
npm run play -- --test --background --balance --library --listen --rate=44100 --scenes=349,413,418,421,422,423,424,425,426,427,428,429
node tests/studio-levels.mjs --rate=44100
npm run play -- --test --background --balance --studio-controls
npm run play -- --test --background --balance
npm run play -- --test --background --audio
```

To repeat **First Snow**, append `--scenes=3` to the 32 and 48 kHz scene commands. Use commas for multiple IDs. Repeat affected tours by appending one `--tour="Title"` per tour to the tour command.

Rerun the meters. Use `node tests/studio-levels.mjs --library` for 32 kHz scenes alone or replace `--library` with `--sound-tours` for tours alone. The meters read every WAV and JSON pair from the selected folder under `.cache/listening*` and write `.cache/levels*.csv` or `.cache/tour-levels.csv`.

Use `--resume` only after an interruption. Matching names can reuse old settings. If IDs, shared recordings or the mixer change, start with fresh recording directories and repeat the full pass.
