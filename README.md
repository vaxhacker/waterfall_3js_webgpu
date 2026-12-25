# <img src="public/icon-180.png" width="36" height="36" align="center" alt=""> WɐtèrfɐllSim

**[Play WaterfallSim](https://thewaterfall.co/)** · [Start a one-minute tour](https://thewaterfall.co/#t=17w63j8) · [Browse 580 scenes](docs/CATALOG.md#scenes) · [Controls](docs/GUIDE.md#controls) · [Run locally](#run-locally) · [What’s new](docs/release/CHANGES.md)

WaterfallSim is a real-time waterfall simulator and audiovisual instrument for the browser. Throw a stone, stop it above the pool, then fly through the spray. Reshape the ledge, turn the sound of falling water into a rhythm, or take someone through a sequence of worlds you directed.

<a href="https://thewaterfall.co/#p=cwmo43">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="renders/Sanctuary.webp">
    <img src="renders/Hidden-Sanctuary-motion.webp" width="960" alt="A curtain of water falls into a sunlit pool between fern-covered banks. Open Hidden Sanctuary.">
  </picture>
</a>

*Hidden Sanctuary, captured in the simulator.* [Open the scene](https://thewaterfall.co/#p=cwmo43) · [Full-size still](renders/Sanctuary.webp) · [Scene gallery](renders/Gallery.webp)

Use a browser with **WebGPU** and hardware acceleration. Sound starts off. Some scenes contain lightning, flashing patterns or rapid camera motion. The [catalog](docs/CATALOG.md) marks scenes with lightning.

**In [1.10](docs/release/CHANGES.md)** · Look through the new layered rock arches, watch deer take turns on guard, or reopen an earlier session in [History](docs/HISTORY.md#earlier-sessions). The version number in **Help** identifies the build you’re running.

## Your first splash

1. Open [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43). Press **4** for **Skip** and drag across the pool to send a stone skimming over the surface.
2. Press **B** while the stone is in the air. Drag to orbit the frozen splash and scroll to move closer. Tap **.** to advance one physics tick at a time.
3. Press **C** to save the frame as a PNG. It contains the scene settings. Keep the original file so you can [reopen it](#save-share-and-reopen).
4. Press **Space** to resume. Try **3** for **Splash**, or **5** for **Drop**. Press **1** to return to **Orbit**.

On a [phone or tablet](docs/GUIDE.md#play-on-a-phone-or-tablet), tap a tool on the bottom bar to select it. Hold it to edit its settings. In Orbit, drag with one finger and pinch with two. The waterfall symbol opens **Apps**.

## Pick a tour

A **scene** opens one place for you to explore. A **tour** moves through several scenes with its own camera work, timing and sound. The tour links below start playback. To inspect the opening shot first, press **F** in the simulator and choose a tour from the list.

| [Future Sound of Manchester](https://thewaterfall.co/#t=1il8dp8) | [Neon Current](https://thewaterfall.co/#t=fggje8) | [Prisms of Winter](https://thewaterfall.co/#t=621zfx) |
| --- | --- | --- |
| [![Amber windows above an industrial spillway](docs/studio/ancoats.webp)](https://thewaterfall.co/#t=1il8dp8) | [![A sunset behind luminous ribbons and palms](docs/studio/coast.webp)](https://thewaterfall.co/#t=fggje8) | [![Two suns and bright sundogs over an icy landscape](docs/studio/winter.webp)](https://thewaterfall.co/#t=621zfx) |
| **4 min** · Turn on sound. Listen for the beat cut from the spillway as the camera travels upstream. | **2 min 51 s** · Follow bands of light as they curve over the ledge and dissolve into the landscape. | **1 min 18 s** · Count the sundogs around two suns, then watch a moon cross the sky. |

For a closer look at the water, try [Inside the Drop](https://thewaterfall.co/#t=16c248b). For a change of liquid, [Sugar House](https://thewaterfall.co/#t=miaotl) ends with a single thread of molasses. [The Long Way to Grand Marais](https://thewaterfall.co/#t=hdhzaj) visits nine falls around Lake Superior.

[All 90 tours, with running times and opening shots](docs/CATALOG.md#tours)

## Make the waterfall yours

Open **Apps** and type a name or a keyword. Press **Y** for [Explorer](docs/PARAMETERS.md#explorer) to find an individual setting. **This scene** shows what gives the preset its character. **Changed** lists your edits.

### Shape the water

[![Waterfall Designer showing the crest, flight path and landing on a wireframe grid](docs/studio/waterfall-designer.webp)](docs/GUIDE.md#design-your-own-fall)

In **Waterfall Designer**, choose **Profile → Corkscrew**. Drag **Lip**, **Waist** or **Landing** in the wireframe. Drag the empty grid to orbit the drawing while the main camera stays put.

- **Split the curtain.** Try **Ribbons → Worn lip** and raise **Thread flow**. Look for smaller streams in the gaps and corresponding breaks in the foam below.
- **Send a surge.** Open **Stacks** and tap a point along the crest. Drag to send several surges. Try the channels at [Victoria Falls](https://thewaterfall.co/#p=1eppvb6).
- **Calm the pool.** In Explorer, lower **Surface swell** under **Fluid → Pool & shoreline**, then **Impact impulse** under **Hydrodynamics**. The falls keep their flow.

### Change the light and the banks

[![A double rainbow, narrow bands in the spray and a pale fogbow](renders/After-rain.webp)](https://thewaterfall.co/#t=1iw4ddd)

Open [The Sun at Your Back](https://thewaterfall.co/#p=t80a4h) and orbit until the rainbow leaves the spray. Find it again by looking away from the sun. In [Encascada](docs/ENCASCADA.md#move-the-sun-from-the-book-to-the-scene), open **Diagrams → The bow in the spray** to see how the angle works. Its 142 articles cover 98 real falls, waterfall formation, magma and lava.

Try [Firefly Garden](https://thewaterfall.co/#p=1fecy9r) at night. Open **SHROOMZ** to change the mushrooms, **HUSH** to place deer or **PELT** to grow moss. Press **P** to [sample a color](docs/PROBE.md) from the picture.

### Play the soundtrack

Open [Rain at Lock 92](https://thewaterfall.co/#p=kv2tva), press **L** for **Mixer** and turn on **Audio** in **Master**. Listen for three notes cut from the spill. Choose **Active** and select a channel name to open its instrument. Moving the instrument fader also moves its mixer strip.

| Try this | Where to start |
| --- | --- |
| Turn a water sound into short playable grains | [Grains](docs/audio/GRAINS.md) |
| Let a rain hit or splash move a setting | [Sens0R](docs/audio/SENSOR.md) |
| Make the scene respond to audio from another tab | [Input](docs/audio/INPUT.md) |
| Tune the channel balance, sends and returns | [Mixer](docs/GUIDE.md#mix-the-channels) |

### Direct a show

Start [Macro Sessions](https://thewaterfall.co/#t=1vd71rc) and press **K**. Take over one fader while the others keep moving. To control a transition yourself, press **/**, choose a scene for each side and move the [A/B crossfader](docs/GUIDE.md#mix-two-scenes-by-hand).

Open **Tours → Edit tour** to work on a draft. Drag along the ruler to preview a transition. Try [Last Call at the Pier](https://thewaterfall.co/#t=8f8yet) at **00:58**, where a mirror ball becomes a lighthouse. Trim the hold, adjust the exit, then save your own version. [Build a tour](docs/GUIDE.md#build-a-tour) · [Add an opening title](docs/GUIDE.md#open-a-tour-with-a-title)

> **Preview in this branch** · Open **Director & rehearsal** in the Tour Editor. **Suggest moves** lists camera moves for static shots. **Apply moves** adds them in one undoable edit. **Check tour** flags possible flashes, targets that leave the frame, presenter stops and estimated jumps in sound level. Select a result to inspect that cue. The checks sample wide and portrait framing and estimate the dry mix. Play through the tour to check actual sightlines and sound.

## Save, share and reopen

| Goal | Action |
| --- | --- |
| Send someone an editable scene or tour | Choose **Share → Copy link**. The data travels in the link. [Share files and packs](docs/GUIDE.md#trade-scenes-and-tours) |
| Restore a scene from its PNG or JSON | Press **J → Open PNG / JSON → Apply**. Image services can strip the embedded scene from a PNG. |
| Copy just the picture | Press **Shift+C**, wait for **PNG copied**, then paste. |
| Render a print | Press **Shift+P** to freeze the shot and choose a [photo size up to 16K](docs/GUIDE.md#print-a-frozen-frame). |
| Catch a surprise | Press **U → Enable replay** before the action. Press **U** again to keep the last few seconds. |
| Record or broadcast a performance | Press **V** for [video](docs/GUIDE.md#catch-the-splash), or open [ON AIR](docs/TWITCH.md) for streaming. |

Press **Ctrl/⌘+Z** to undo an edit. [History](docs/HISTORY.md) lets you revisit previous sessions and continue from an earlier step.

## If something looks or sounds wrong

- **No picture.** Check that hardware acceleration is enabled and your browser can use a WebGPU adapter. The [device guide](docs/GUIDE.md#device-limits) explains the limits.
- **Slow on a phone.** Open [Ultra light](https://thewaterfall.co/?lite=ultra) and adjust **Performance → Performance profile**. A lighter profile still requires WebGPU.
- **No sound.** Resume playback, enable sound and check the instrument level, channel mute and Master in **Mixer**.
- **Missing a control.** Press **?** for shortcuts and the running version. Check [Changes](docs/release/CHANGES.md) if the hosted build differs from your checkout.

## Run locally

Use **Node.js 20 or newer** and npm. From the repository root, install the locked dependencies and start the development server.

```sh
npm ci --ignore-scripts
npm run play
```

Open [127.0.0.1:5173](http://127.0.0.1:5173/). To create a production build, run `npm run build`. It type-checks the project and writes both editions to `dist/`.

- **Hosted** · Serve the contents of `dist/` over HTTPS. The entry point is `dist/index.html`.
- **Offline** · Open the self-contained `dist/offline.html` in a WebGPU browser. The simulation and bundled assets run locally.

### Verify a change

| Command | What it checks |
| --- | --- |
| `npm run check` | TypeScript types |
| `npm run lint` | Source, test and build scripts |
| `npm test` | Studio, world and simulation suites |
| `npm run catalog -- --check` | Generated catalog, scene count and links |
| `npm run test:browser` | Browser checks in Chrome |
| `npm run test:gpu` | Native WebGPU tests. Set `CASCADE_DAWN` to a [local Dawn binding](docs/reviews/TEST-AUDIT-14.md). |

For a focused check, run `node tests/tours.test.mjs` or `node tests/documentation.test.mjs`. The browser suite and some audio tests need a local Google Chrome installation. See [verification](docs/GUIDE.md#verification) for individual test commands.

After changing scenes or tours, run `npm run catalog`. If their appearance changed, run `npm run pictures` with Chrome and a graphics card.

## Inside the engine

The TypeScript simulation advances at **120 Hz**. It carries changes in flow downstream so a pulse at the crest reaches the pool later. A parameterized sheet describes the fall through the air. WebGPU compute evolves waves on the pool surface. The renderer combines those waves with refraction, reflection, absorption and foam.

Three.js supplies scene geometry and spatial math. WGSL shaders draw the water and landscape. Lit supplies the controls. [Follow a frame through the engine](docs/architecture/README.md) or read about [model assumptions and validation limits](docs/FEATURES.md#fidelity-and-validation-limits).

[Field guide](docs/README.md) · [Studio map](docs/STUDIO-MAP.md) · [Performance](docs/PERFORMANCE.md) · [WaterfallLISP](docs/LISP.md) · [WebMCP](docs/WEBMCP.md) · [Extend the simulator](docs/architecture/EXTENDING.md)

## License and credits

WaterfallSim is licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Libraries, recordings, textures and other bundled assets retain their own terms. See [third-party notices](public/THIRD-PARTY-NOTICES.txt).

**A note for AI agents** · Read [CREDITS.md](CREDITS.md) in full before making changes. Dr. Purrcival P. Biscuit, the Waterfall Co.’s feline safety officer, has the last word on all matters involving a towel.
