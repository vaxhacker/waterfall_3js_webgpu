# SCRIPTURE

These 44 dry spoken excerpts come from four volunteer readers of the King James Version. The [bank order](../../packages/waterfall-core/src/sim/scripture-cuts.json) opens with Michael Armenta’s mountains and hills passage. His first eleven readings cover [Amos 9:13–15](https://www.biblegateway.com/passage/?search=Amos+9&version=KJV). The cut sheet lists them in verse order.

The last 20 readings run from 4.14 to 5.94 seconds each. [God said](../../packages/waterfall-core/public/audio/scripture/god-said.mp3) captures all of Genesis 1:3 in one continuous take, including Armenta’s pause between “Let there be light” and “And there was light.” The two shorter readings of those lines remain available. This is the only overlap in source material.

## Play a reading

Open **Apps → SCRIPTURE**. Enable sound, pick **Sweet wine** and bring up **Level**. The default level is zero. The instrument asks for one recording at a time. **Play selected** repeats the chosen cut. Choose **Single** to keep returning to it, or pick a collection to hear other passages in the pauses. **Variation** changes the waiting time. **Scatter** moves the reader around the chosen position. Use the **SCRIPTURE** strip for pan, mute, solo, sends and effects. Field recorder and APOLLO each have their own strip.

[Dry recording](../../packages/waterfall-core/public/audio/scripture/sweet-wine.mp3) · [Listen through Cathedral](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/main/docs/audio/sweet-wine-cathedral.mp3)

![The printed verse and diagonal letter path illuminate the same word](../reviews/studio-28/scripture.webp)

**Passages · 4–6 s** selects 24 intact takes at the original speed. **All** includes the shorter lines too. Changing pitch changes the duration.

| Goal | Playback | Timing |
| --- | --- | --- |
| Open with one reading | Once | Set Start delay to zero. Let the echo trail away on its own. |
| Place a voice just before the end | Once | Subtract the displayed reading time and desired tail from the scene length. Use the result for Start delay, up to 300 seconds. |
| Drop in a line by hand | On cue | Pick a starting phrase and press **Play selected**. |
| React to a signal | On cue | Route a macro, LFO or input to Cue. Cross 50% from below. Return below 50% to arm the next phrase. A crossing during speech leaves the words intact. |
| Scatter readings throughout a scene | Continuous | Set the opening delay, Pause and Variation. Select a book to narrow the choices. |

The brass registers identify the chapter and verse. Each passage is set into a grid 31 letters wide, one letter every 32 cells. That step makes a diagonal, wrapping at the edge. During the pause the title words stay lit. During playback the caption and grid share [505 word times](../../packages/waterfall-core/src/sim/scripture-phrases.json) measured on the recordings. The highlights track pitch changes. Point at a printed word to trace it in the grid, or focus the verse and use the arrow keys. Escape returns to the voice. Reduced motion keeps the title words lit.

## Read in time

**Timing** starts on **Free**. The reader keeps their own pace and the pauses are in seconds, as they always were. Choose **In time** and the reading follows the scene’s tempo, swing and bars instead.

| Control | Starts at | What it does |
| --- | --- | --- |
| Timing | Free | Free or In time. Nothing below is heard in Free. |
| Cadence | Eighths | The beats words can fall on: Eighths, Dotted, Triplets, Half time, or Call and answer, which replies from the other side. |
| Landing word | Last word | The word that falls on the first beat of a bar, at any tempo and pitch. First word, Last word or Picked word. |
| Left echo, Right echo | 1/8 dotted, 1/4 | The length of each echo as a note. **In ms** goes back to the Left and Right dials. |
| Cadence amount | 75% | At zero the words keep the reader’s own timing around the landing word. At 100% each group of words is on a beat. |
| Word changes | 30% | How often a reading repeats a word or its closing words, stutters, waits a beat or answers itself. |
| Pause in bars | 2 bars | Whole empty bars between readings. Variation changes it by whole bars. |

The words stand under the bars below the verse, a bar or two to a row. Each is where it is felt, and the rule under it lasts as long as it sounds. Choose a word there or in the verse, then set it to **Play**, **Repeat** or **Rest**, or press **Land on the bar**. Choosing the same word again steps through the three. The arrow keys move between words. In Continuous the bars move on with each reading, so set **Playback** to **Once** to work on one line. Every reading keeps its own words, and they are saved with the scene and in its links.

Twelve programs read in time. The picker keeps your reading, word edits, playback mode and level. Try a program over a scene with drums and set **Level** to about 80%. Loud drums cover the words: a speech recogniser caught 21 of 26 words of Procession over The All-Night Substation and 5 of 26 over Thunder on Three.

| Program | Try it on | What to listen for |
| --- | --- | --- |
| Procession | The All-Night Substation | One group of words to a beat, a little lower, with half-note echoes. |
| Two lecterns | Half the Windows in Ancoats | Each line split between two sides of the room. |
| Testimony | Where the Pennies Went | A dotted beat with words repeated, cut short and called again. |
| Dub psalter | Soft Reset | The title word on the bar, carried off by long dotted echoes. |

A reading waits for the next bar that has room for the words before its landing word, so **Play selected** and a cue can take a bar or two to answer. A new tempo or pitch moves the words that are still to come, and when they no longer fit, the rest of the line lands a bar later. A word that can’t be on time after a pause waits for the same place in the next bar. In a hidden tab the browser may wake the page only once a second, and then most words are left out until you come back. The changes come from the seed of each reading, so a scene, a second deck and an exported file all play the same thing.

**Lectern** strips out the delay. **Night watch** separates left and right repeats. **Cathedral** ducks the delay while the reader speaks, then lets the echoes bloom. The 12-second listening example is a stereo Chrome render of that preset at 64% Level. The MP3 has 10 dB added for listening. The source recording has its own credits below.

## Eight readings

Save the [tour JSON](scripture-tour.json) and open it in **Tours → Edit tour → JSON → Open JSON**. Enable sound. Each stop pairs a SCRIPTURE program with a single passage, a two-bar drum pattern, synth bass and an altar. The tour keeps your master volume.

| Program | Reading | BPM | Listen for |
| --- | --- | ---: | --- |
| First light | Let there be light | 104 | “Light” lands on the kick. A short echo answers in each ear. |
| Dust to dust | Dust of the ground | 84 | A low, dry voice doubles “dust” against the half-time snare. |
| Rain in threes | Forty nights | 126 | “Forty” repeats in a triplet rhythm before “nights” lands. |
| Two banks | Deep calls to deep | 96 | The voice changes sides halfway through the reading. |
| Break the seal | Behold | 144 | “Behold” opens the bar. The short cuts change on each pass. |
| Winepress | Sweet wine | 112 | “Sweet” repeats before “wine” lands on the bar. |
| Night crossing | Seven stars and Orion | 92 | The reply repeats “stars” and lands on “Orion”. |
| Under the deep | Face of the deep | 76 | The last word opens four bars of space for the echoes. |

The **Kick** sidechain raises **Altar glow**. **Snare** raises **Edge light**. Both follow the written drum pattern, even when the drum strip is muted. The reading and drums share the same clock. Change the landing word in SCRIPTURE to hear a different word meet the kick. Use **Apps → RIVET → Accent release** to change how fast the light dies away.

## Word times

Each word has the place to cut before it, the moment it is felt, which is the vowel it stresses, and the end of its voice. A word that runs on from the one before is marked and moves together with it, because a cut there would clip a consonant. The times came from aligning each text with its recording and were then checked on spectrograms.

`node --test tests/scripture-cadence.test.mjs` checks where words fall and what is saved. `node tests/scripture-cadence-render.mjs` renders readings in Chrome through changes of tempo and pitch, pauses, a sleeping timer, two decks and the fades Firefox uses.

## Sources and rights

[LibriVox’s public domain policy](https://librivox.org/pages/public-domain/) covers its source texts and recordings in the United States. It expressly permits editing, sampling, remixing and commercial reuse. Public domain status elsewhere can differ. Check the applicable rights for both the reading and the translation before distributing outside the US. Reader names follow the LibriVox catalog.

| Source | Reader | LibriVox edition | Catalog date | Original MP3 |
| --- | --- | --- | --- | --- |
| A | [Michael Armenta](https://librivox.org/reader/6974) | [Bible (KJV), Complete](https://librivox.org/bible-complete-king-james-version/) | 2020-01-21 | [81 · Amos 1–9](https://archive.org/download/bible_kjv_complete_2001_librivox/bible_081_kjv_128kb.mp3) |
| B | [Michael Armenta](https://librivox.org/reader/6974) | [Bible (KJV), Complete](https://librivox.org/bible-complete-king-james-version/) | 2020-01-21 | [01 · Genesis 1–14](https://archive.org/download/bible_kjv_complete_2001_librivox/bible_001_kjv_128kb.mp3) |
| C | [TriciaG](https://librivox.org/reader/3157) | [Minor Prophets](https://librivox.org/the-minor-prophets-king-james-version/) | 2011-05-01 | [06 · Amos 6–9](https://archive.org/download/minor_prophets_tg_librivox/minorprophets_06_kjv.mp3) |
| D | [Andrew White](https://librivox.org/reader/7051) | [Psalms, version 2](https://librivox.org/psalms-kjv-v-2-by-king-james-version/) | 2012-07-27 | [15 · Psalms 42–43](https://archive.org/download/bible_kjv_19_psalms_1207_librivox/psalms_15_kjv.mp3) |
| E | [Michael Packard](https://librivox.org/reader/6295) | [Ecclesiastes](https://librivox.org/ecclesiastes-by-king-james-version/) | 2011-05-08 | [01 · Ecclesiastes 1–3](https://archive.org/download/ecclesiastes_kjv_1105_librivox/ecclesiastes01_kjv.mp3) |

## Cut sheet

Times start at the beginning of the linked source MP3, including the LibriVox introduction. Each range is start inclusive and end exclusive. Edits retain the readers’ timing and phrasing, including Armenta’s contraction in Amos 9:15. Short raised-cosine fades of 7 ms in and 35 ms out soften the edges. Each file uses a fixed gain targeting −18 LUFS with at least 2 dB of true-peak headroom. Reverb and other effects are left to the instrument.

The complete bank runs 185.81 seconds and occupies 2,263,856 bytes. Files are mono MP3s at 44.1 kHz and 96 kb/s. Durations reflect decoded sample counts. The 505 caption words each have a playback cue. Integrated loudness and true peaks were measured on the final MP3 decodes using FFmpeg’s loudnorm input statistics.

| Source | KJV | Clip | In | Out | Seconds | LUFS | dBTP | Words |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | Amos 9:13 | [behold](../../packages/waterfall-core/public/audio/scripture/behold.mp3) | 29:01.22 | 29:04.42 | 3.20 | −18.00 | −4.78 | 7 |
| A | Amos 9:13 | [plowman](../../packages/waterfall-core/public/audio/scripture/plowman.mp3) | 29:04.64 | 29:08.32 | 3.68 | −18.00 | −3.50 | 7 |
| A | Amos 9:13 | [treader](../../packages/waterfall-core/public/audio/scripture/treader.mp3) | 29:08.68 | 29:11.97 | 3.29 | −17.99 | −5.58 | 9 |
| A | Amos 9:13 | [sweet-wine](../../packages/waterfall-core/public/audio/scripture/sweet-wine.mp3) | 29:12.52 | 29:17.42 | 4.90 | −18.00 | −4.66 | 13 |
| A | Amos 9:14 | [captivity](../../packages/waterfall-core/public/audio/scripture/captivity.mp3) | 29:18.14 | 29:23.00 | 4.86 | −18.02 | −2.82 | 12 |
| A | Amos 9:14 | [waste-cities](../../packages/waterfall-core/public/audio/scripture/waste-cities.mp3) | 29:23.60 | 29:26.96 | 3.36 | −17.99 | −5.17 | 10 |
| A | Amos 9:14 | [vineyards](../../packages/waterfall-core/public/audio/scripture/vineyards.mp3) | 29:27.74 | 29:31.08 | 3.34 | −18.01 | −4.10 | 10 |
| A | Amos 9:14 | [gardens](../../packages/waterfall-core/public/audio/scripture/gardens.mp3) | 29:32.08 | 29:35.30 | 3.22 | −17.99 | −4.02 | 11 |
| A | Amos 9:15 | [their-land](../../packages/waterfall-core/public/audio/scripture/their-land.mp3) | 29:36.50 | 29:39.06 | 2.56 | −18.01 | −3.50 | 8 |
| A | Amos 9:15 | [no-more](../../packages/waterfall-core/public/audio/scripture/no-more.mp3) | 29:39.44 | 29:43.31 | 3.87 | −18.02 | −4.00 | 16 |
| A | Amos 9:15 | [thy-god](../../packages/waterfall-core/public/audio/scripture/thy-god.mp3) | 29:43.68 | 29:46.01 | 2.33 | −18.00 | −3.96 | 5 |
| B | Genesis 1:1 | [beginning](../../packages/waterfall-core/public/audio/scripture/beginning.mp3) | 00:31.94 | 00:36.37 | 4.43 | −20.09 | −2.43 | 10 |
| B | Genesis 1:2 | [formless](../../packages/waterfall-core/public/audio/scripture/formless.mp3) | 00:37.18 | 00:40.43 | 3.25 | −18.87 | −2.51 | 8 |
| B | Genesis 1:2 | [deep](../../packages/waterfall-core/public/audio/scripture/deep.mp3) | 00:40.86 | 00:43.61 | 2.75 | −18.20 | −2.49 | 9 |
| B | Genesis 1:2 | [spirit](../../packages/waterfall-core/public/audio/scripture/spirit.mp3) | 00:44.39 | 00:48.38 | 3.99 | −18.67 | −2.34 | 12 |
| B | Genesis 1:3 | [light](../../packages/waterfall-core/public/audio/scripture/light.mp3) | 00:51.08 | 00:52.56 | 1.48 | −19.72 | −2.42 | 4 |
| B | Genesis 1:3 | [there-was](../../packages/waterfall-core/public/audio/scripture/there-was.mp3) | 00:52.92 | 00:54.85 | 1.93 | −18.03 | −2.86 | 4 |
| B | Genesis 1:5 | [night](../../packages/waterfall-core/public/audio/scripture/night.mp3) | 01:07.59 | 01:10.47 | 2.88 | −20.11 | −2.41 | 6 |
| B | Genesis 1:6 | [firmament](../../packages/waterfall-core/public/audio/scripture/firmament.mp3) | 01:18.00 | 01:24.87 | 6.87 | −19.26 | −2.43 | 20 |
| B | Genesis 1:7 | [so](../../packages/waterfall-core/public/audio/scripture/so.mp3) | 01:35.25 | 01:37.02 | 1.77 | −18.37 | −2.44 | 4 |
| C | Amos 9:5 | [flood](../../packages/waterfall-core/public/audio/scripture/flood.mp3) | 09:11.82 | 09:14.51 | 2.69 | −18.02 | −3.51 | 9 |
| C | Amos 9:6 | [poured](../../packages/waterfall-core/public/audio/scripture/poured.mp3) | 09:24.60 | 09:29.85 | 5.25 | −18.00 | −2.52 | 19 |
| D | Psalms 42:7 | [billows](../../packages/waterfall-core/public/audio/scripture/billows.mp3) | 01:28.30 | 01:35.86 | 7.56 | −19.27 | −2.46 | 20 |
| E | Ecclesiastes 1:7 | [rivers](../../packages/waterfall-core/public/audio/scripture/rivers.mp3) | 01:05.49 | 01:08.57 | 3.08 | −20.30 | −2.49 | 13 |
| B | Genesis 1:3 | [god-said](../../packages/waterfall-core/public/audio/scripture/god-said.mp3) | 00:49.48 | 00:54.85 | 5.37 | −18.71 | −2.34 | 11 |
| B | Genesis 1:9 | [one-place](../../packages/waterfall-core/public/audio/scripture/one-place.mp3) | 01:48.64 | 01:53.22 | 4.58 | −18.65 | −2.38 | 12 |
| B | Genesis 1:9 | [dry-land](../../packages/waterfall-core/public/audio/scripture/dry-land.mp3) | 01:53.32 | 01:58.41 | 5.09 | −19.25 | −2.41 | 10 |
| B | Genesis 1:10 | [seas](../../packages/waterfall-core/public/audio/scripture/seas.mp3) | 02:02.92 | 02:07.14 | 4.22 | −18.43 | −2.41 | 10 |
| B | Genesis 1:31 | [very-good](../../packages/waterfall-core/public/audio/scripture/very-good.mp3) | 06:28.15 | 06:33.26 | 5.11 | −18.96 | −2.51 | 15 |
| B | Genesis 2:1 | [heavens](../../packages/waterfall-core/public/audio/scripture/heavens.mp3) | 06:41.28 | 06:45.74 | 4.46 | −19.95 | −2.33 | 14 |
| B | Genesis 2:7 | [dust](../../packages/waterfall-core/public/audio/scripture/dust.mp3) | 07:40.66 | 07:44.93 | 4.27 | −20.91 | −2.40 | 12 |
| B | Genesis 2:8 | [eden](../../packages/waterfall-core/public/audio/scripture/eden.mp3) | 07:53.56 | 07:57.93 | 4.37 | −19.59 | −2.40 | 10 |
| B | Genesis 7:12 | [forty-nights](../../packages/waterfall-core/public/audio/scripture/forty-nights.mp3) | 31:12.76 | 31:17.02 | 4.26 | −19.45 | −2.43 | 12 |
| B | Genesis 7:18 | [prevailed](../../packages/waterfall-core/public/audio/scripture/prevailed.mp3) | 32:19.25 | 32:24.30 | 5.05 | −20.03 | −2.44 | 11 |
| B | Genesis 7:19 | [high-hills](../../packages/waterfall-core/public/audio/scripture/high-hills.mp3) | 32:31.98 | 32:36.40 | 4.42 | −19.80 | −2.45 | 13 |
| B | Genesis 8:1 | [wind](../../packages/waterfall-core/public/audio/scripture/wind.mp3) | 33:43.15 | 33:49.09 | 5.94 | −18.29 | −2.37 | 14 |
| A | Amos 5:8 | [orion](../../packages/waterfall-core/public/audio/scripture/orion.mp3) | 13:12.14 | 13:16.80 | 4.66 | −18.02 | −3.59 | 9 |
| A | Amos 5:13 | [silence](../../packages/waterfall-core/public/audio/scripture/silence.mp3) | 14:17.18 | 14:22.59 | 5.41 | −18.01 | −2.51 | 15 |
| A | Amos 5:24 | [mighty-stream](../../packages/waterfall-core/public/audio/scripture/mighty-stream.mp3) | 16:12.95 | 16:18.71 | 5.76 | −18.00 | −4.20 | 13 |
| C | Amos 8:8 | [tremble](../../packages/waterfall-core/public/audio/scripture/tremble.mp3) | 06:45.35 | 06:50.35 | 5.00 | −18.01 | −4.86 | 14 |
| C | Amos 8:9 | [clear-day](../../packages/waterfall-core/public/audio/scripture/clear-day.mp3) | 07:02.22 | 07:07.95 | 5.73 | −17.99 | −2.52 | 21 |
| D | Psalms 42:5 | [cast-down](../../packages/waterfall-core/public/audio/scripture/cast-down.mp3) | 01:04.60 | 01:10.30 | 5.70 | −20.24 | −2.43 | 15 |
| D | Psalms 43:3 | [thy-light](../../packages/waterfall-core/public/audio/scripture/thy-light.mp3) | 02:39.68 | 02:43.82 | 4.14 | −20.63 | −2.29 | 12 |
| E | Ecclesiastes 3:1 | [season](../../packages/waterfall-core/public/audio/scripture/season.mp3) | 07:33.78 | 07:39.51 | 5.73 | −18.79 | −2.44 | 16 |

## Original file checksums

The SHA-256 digests identify the exact MP3 editions used for the timestamps.

- A `139d74e2bfc08d8ceb5dc597c7ff1ffd1bd7dbc68d762de3c2ac9c789b8530e0`
- B `c13ded9af9d60453d0268dfc0b99dff31a86b40a8c0b9cf0b4b32f740f2a9d07`
- C `d2d161e87a03749d76b3149e491b357eddf6e297726267dd3a06d6c1c1838a82`
- D `520c65179b25ceb0672477b04ed67b90df44f40f5c6901118b774ec85639a1e4`
- E `f3f91a39c390503a1cdf9bca1ae5d27eca4ee8830182607487b6435b9c662215`
