# Night shift

Audition [Duplowelt](DUPLOWELT.md), [WF-2080](WF-2080.md) and [WATERFALL-33](WATERFALL-33.md) in one offline HTML file. It uses the studio’s panels, samples, worklets and stereo mixer. It leaves out the waterfall renderer and works without WebGPU or a server.

From a checkout with the usual build dependencies installed, give the builder a fresh filename in an existing directory outside the checkout. For example, on Linux run

```sh
node build/night-shift.mjs ../Play.html
xdg-open ../Play.html
```

Open the file in Chrome. Press **Play**. Switch instruments with the three buttons. The selected instrument starts from the beginning with the same tempo, swing, root and master volume. It keeps its own edits until you reload. Only one instrument plays at a time. Use the full studio to play them together, record, use a sidechain or save a scene.

## Compare sounds

Expand **Sample card** below the instrument and choose a WAV or **Load set**. Toggle **Factory** and **Local** while it plays. The controls stay put. The player gives the two sample layers of the WF-2080 more volume and starts the WF-33 towards the left of the field. In Duplowelt, B starts 9% into the hit and closes after 140 ms. Try it on a long laser sound.

## Start with a kit already in place

**The optional file contains copies of the WAVs and their filenames. Keep it private.** Only use recordings you have permission to use. The default build reads no local kit. Sounds chosen later in the browser stay in memory and disappear when you reload.

Make any of these folders under one local directory outside the checkout. Keep just the files you want in each. A leading number puts them in slot order.

| Folder | WAVs | Slot order |
| --- | --- | --- |
| `Duplowelt` | Up to four | A, B, C, D |
| `WF-2080` | Up to two | Layer 3, layer 4 |
| `WF-33` | Up to two | Upper left, lower left |

For a directory named `Kit` beside the checkout, run

```sh
node build/night-shift.mjs ../Private.html --kit ../Kit
xdg-open ../Private.html
```

Each WAV must fit the [sample card limits](DUPLOWELT.md#play-your-own-sounds). The builder reads regular WAV files directly inside these three folders and skips links and nested folders. It refuses extra files beyond the slot counts and leaves an existing HTML file untouched. The browser decodes a card as a set. If one note fails, the remaining instruments still load. **Reload kit** restores the embedded files for the selected instrument.

## Load the eight suggested sounds

If you already have [Legowelt’s packs](https://www.legowelt.org/samples/), put one unpacked copy each of Drumnibus, Kawai K4, JV-2080 and Yamaha SY35 under a single directory. Use the directory containing those packs. For example, run

```sh
node build/night-shift.mjs ../Picks.html --legowelt ../Packs
xdg-open ../Picks.html
```

This looks for the eight filenames listed in the three instrument guides, even inside subfolders. It skips hidden files, aliases made with symlinks and `__MACOSX` directories. A missing or duplicate sound stops the build. There is no network request. The builder leaves originals in place and labels the slots in the private copy.

- **Duplowelt** pairs the Ritmo kick and Quarkulator with Paperfoil Bell and Haunted Sea Cucumber. Try printing this bar and reversing D.
- **WF-2080** puts Misty Bell over Kraakvis Pad. Toggle **Factory** to hear the difference on the next chord.
- **WF-33** puts Art Voice above Mystery Bell. Move right to leave the two samples and hear the FM pair.

Legowelt and Elektrovolt share credit for the JV-2080 pack. See [the artist’s terms](https://legowelt.org/legowelt-quasimidi-sirius-sample-pack/). Keep the recordings and the HTML that embeds them out of source control.

Run `node --test tests/night-shift.test.mjs` to check file selection and offline playback.
