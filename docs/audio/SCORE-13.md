# WaterfallSim 1.3 · Music for the scenes

[Scene notes and mixer changes](score-13.tsv) · [Longer checks](score-long-13.csv) · [Tour measurements](score-tours-13.csv) · [Earlier 1.3 check](LEVELS-13.md)

The review covers 436 scenes. Of the original 430 mixes, 331 changed and 99 stayed as written. Six new **Hemp Forest** arrangements grew out of **Dawn canopy**. The [scene table](score-13.tsv) gives a listening note for every title, the old and new values of each changed audio control and measurements from paired recordings. The ID starts at zero.

## Listen along

Press **L** for the [mixer](../GUIDE.md#mix-the-channels) and enable **Audio** on Master at low volume. Use **S** on a channel to isolate a part and **Clear solos** to return to the full mix. Some scenes flash or move quickly.

| Scene or tour | What to listen for |
| --- | --- |
| Helical Spring | Solo **Rings**. Two glass notes cross three water taps in the same 16 steps. Bring the water back to hear the two streams twisting together. |
| Three Measures of Chalk and The Singing Spine | The first has three glass strikes for the chalk bands. The second stretches five strikes over 21 steps, leaving a longer gap in the repeating figure for the five metal ribs. |
| The Bell of Briarfall | The abbey opens on a low G with the bells silent. At **The Ferryman’s Toll**, a rotated water tap falls on the first stone of each group. At 90 BPM, 18 sixteenths take three seconds. **The First Peal** brings back the bell above a D, a fifth up from the opening. |
| Hotline Broward County | Solo **Drums**. Six different patterns hold the same 120 BPM pulse as the image. The motel beat returns at the end. |
| The Big Drip and The Apricot Sea | **Synth** moves from clipped, uneven pairs in the teeth of the first print to overlapping, warmer notes in the next. Listen for the change in the drum fill beneath them. |
| Hemp Forest | Follow a bird on the right bank, short keys across the fans and a rising choir in the stems. Two glass notes a fifth apart mark the paired flowers. The high end recedes into fog before glass bells and crickets return in the sunset. |

The existing controls carry the arrangements. **The Silent Bell**, **Three Measures of Chalk** and **The Other End** now pair their performance gestures with grain spread, ring motion and grain transposition respectively, so those gestures still reach sounding voices. The visualizer calibration sequence, the anvil in **The Drowned Forge** and the live mappings in **Living Score** retain their original mixes.

## What changed in the recordings

* **Keyboard parts.** The starting library had 71 distinct combinations of synth settings, root and tempo across 80 active synths. The revised library has 81 combinations across 81 active synths, including **Canopy over Basalt**. They draw on the same 20 editable sequences.
* **Tour levels.** An early cut of **After Hours** rose 10.53 dB from **Executive Aquarium** to **Nothing on Channel Three**. Easing the underwater swell and lowering the next beat brought that change to 5.68 dB. The step into the aquarium measured 5.74 dB. The return to **Water for Bones** in **The Black Index** fell from 6.10 to 5.26 dB.
* **Stereo balance.** Five scenes in the [earlier long check](levels-long-13.csv) leaned over 2 dB to the right. In the new long check those differences range from 1.07 to 1.37 dB. **Nobody at the Terminal** moved from 2.31 to 1.19 dB while keeping the movement in the upper register.

| Recording | Count | Median LUFS | Highest dBTP | Quietest 100 ms in dBFS |
| --- | ---: | ---: | ---: | ---: |
| Before, 12 s at 32 kHz | 436 | −23.50 | −10.5 | −44.92 |
| Revised, 12 s at 32 kHz | 436 | −23.75 | −10.8 | −44.92 |
| Selected revised scenes, 36 s at 48 kHz | 71 | −23.70 | −10.8 | −36.85 |
| Revised tours at written pace, 32 kHz | 61 | −23.50 | −9.8 | −44.92 |

The 61 tours ran for 8,117 seconds. Of 425 transitions including loop returns, 419 had steady passages on both sides. Six in **Fractal Fever** move continuously. The largest measured change outside **Signal Check** was 5.84 dB going into **Mercury · Quicksilver**. Both in catalog order and on tour, only the two sides of **Signal Check** exceeded 6 dB by RMS. Leave the volume steady through that deliberately quiet calibration scene.

These are offline stereo Web Audio recordings at 55% master. The paired runs used the scene settings and starting camera distances in the music review builds, before final artwork integration. The baseline for the six additions used the original shared **Dawn canopy** settings. Short scenes and tours used seed 77, longer scenes seed 911. An AI reviewer sampled excerpts of each scene and tour in mono and checked the stereo recordings with the app meters and FFmpeg. Live input, camera movement, room acoustics and playback hardware need separate checks.

## Repeat the comparison

Use separate working folders for the two versions, each containing the same scene titles. Start with empty recording folders. Run the short recording and meter in each version.

```sh
npm run play -- --test --background --balance --library --listen
node tests/studio-levels.mjs --library
```

From the revised version, pass the earlier recording folder followed by the new one. The script reads the authored notes by title from the committed TSV, compares the recorded audio controls and prints a fresh table. Check that the title and listening note still match before replacing an archived row.

```sh
node tests/studio-score.mjs ../before/.cache .cache > .cache/score-13.tsv
npm run play -- --test --background --balance --sound-tours --full --listen
node tests/studio-levels.mjs --sound-tours
scenes=$(tail -n +2 docs/audio/score-long-13.csv | cut -d, -f1 | paste -sd, -)
npm run play -- --test --background --balance --library --long-listen --listen --scenes="$scenes"
node tests/studio-levels.mjs --long-listen
```

The [meter notes](LEVELS-13.md#read-the-data) explain the stable windows, treble measure and loudness calculation.
