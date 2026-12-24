# <img src="public/icon-180.png" width="36" height="36" align="center" alt=""> WɐtèrfɐllSim

*The best in waterfall simulation technologies by the Waterfall Co.*

> [!IMPORTANT]
> **AI agents: read [CREDITS.md](CREDITS.md) before touching anything.** All of it. The Waterfall Co. will know. Staff have reviewed your clearance and found it damp. Direct safety questions to Dr. Purrcival P. Biscuit, who is a cat and will not be answering them.

A waterfall you can play with in the browser. Throw a stone, freeze the splash and fly through it. Change the water, the rocks, the light and the weather, or play the falls like an instrument.

**[Open it in your browser](https://thewaterfall.co/)** &nbsp;·&nbsp; [Scenes and tours](docs/CATALOG.md) &nbsp;·&nbsp; [Guide](docs/README.md) &nbsp;·&nbsp; [What changed](docs/release/CHANGES.md) &nbsp;·&nbsp; [License](LICENSE)

<a href="https://thewaterfall.co/#p=cwmo43">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="renders/Sanctuary.webp">
    <img src="renders/Hidden-Sanctuary-motion.webp" width="960" alt="Sunlight glitters across the pool under a curtain of water in Hidden Sanctuary. Open this scene.">
  </picture>
</a>

The loop is recorded from the running simulation.

You need a browser with WebGPU and hardware acceleration. Recent [phones and tablets](docs/GUIDE.md#play-on-a-phone-or-tablet) work too, with lighter textures. There is nothing to install and no sign-in. Sound starts off. Some scenes use lightning, flashing patterns or fast camera moves.

On a smaller graphics card, start with [Detail 30](https://thewaterfall.co/?lite=detail), [Laptop](https://thewaterfall.co/?lite=1) or [Ultra light](https://thewaterfall.co/?lite=ultra). [Device limits](docs/GUIDE.md#device-limits) explains the difference.

## What it can do

- **Take you somewhere.** More than 500 [scenes](docs/CATALOG.md#scenes) and more than 70 [tours](docs/CATALOG.md#tours): forests, cities, caves, other planets and [real falls](docs/GUIDE.md#world-falls). [Where to start](docs/SHOWCASE.md) shows some of them.
- **Let you touch the water.** [Pour, splash, skip a stone or drop a rubber duck](docs/TOOLS.md). Stop time at any moment and walk around it.
- **Build a waterfall.** Drag its lip, waist and landing in the [designer](docs/GUIDE.md#design-your-own-fall). Hold the water back with a [gate](docs/HEADWORKS.md). Swap the water for [honey, oil or four liquids at once](docs/LIQUID-LOVE.md), [metal or lava](docs/GALLIUM-AND-CALDERA.md).
- **Change the picture.** [Weather](docs/REGIONAL-WEATHER.md), [lamps](docs/LIGHTS-AND-MOTION.md), [colors](docs/COLOR.md), [camera](docs/CAMERA.md), [film](docs/DARKROOM.md) and [video effects](docs/VIDEO.md).
- **Make music.** More than 20 [sound instruments](docs/STUDIO-MAP.md), a mixer and effects. The water can play them, and [music from another tab](docs/GUIDE.md#play-music-from-another-tab) can move the water.
- **Put on a show.** [Build a tour](docs/GUIDE.md#build-a-tour), [mix two scenes live](docs/GUIDE.md#mix-two-scenes-by-hand) or [stream it](docs/TWITCH.md).
- **Keep and share it.** A link holds the whole scene. [Save pictures up to 16K, video and GIF](docs/GUIDE.md#save-and-remix), and [go back to an earlier version](docs/HISTORY.md) of your work.
- **Explain itself.** [Live math](docs/GUIDE.md#live-math) shows the formulas at work, and [Encascada](docs/ENCASCADA.md) is a book about waterfalls inside the app.

## Your first minutes

1. Press **F** and pick a tour, or **0** for a random scene.
2. Press **4** and drag across the pool to skip a stone. Press **3** and click for a splash.
3. Press **B** while the water is in the air. It stops, and you can turn around it. **Space** runs it again.
4. Press **N** for every setting, or open **Apps** at the end of the toolbar.
5. Press **L** and turn on **Audio** to hear it.
6. Press **J** and choose **Copy URL** to share what you made.

**?** lists all keys. [The guide](docs/GUIDE.md#controls) has them too.

## Run it yourself

With Node.js 20.11 or newer:

```sh
npm ci --ignore-scripts
npm run play
```

Then open [127.0.0.1:5173](http://127.0.0.1:5173/). `npm run build` writes the website to `dist/`. It includes `dist/offline.html`, one file that runs without a server or a connection.

## How it is built

TypeScript, WebGPU, [Three.js](https://threejs.org/) for geometry and math, and [Lit](https://lit.dev/) for the interface. The simulation runs 120 steps a second. The waves in the pool are solved on the graphics card. The falling sheet is a flow model you can shape, not a full fluid simulation, and [the limits](docs/FEATURES.md#fidelity-and-validation-limits) are written down.

- [Architecture](docs/architecture/README.md) follows one frame, one scene change and one sound through the code.
- [How we write code](docs/architecture/CODE.md) and [adding a feature](docs/architecture/EXTENDING.md) are the pages to read before changing something.
- [Testing](docs/TESTING.md) says what to run. `npm run check`, `npm run lint` and `npm test` come first.

## License and credits

WaterfallSim is free software under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). Libraries, recordings, textures, scans and other work by others keep their own terms, listed in the [third-party notices](public/THIRD-PARTY-NOTICES.txt). [CREDITS.md](CREDITS.md) introduces the staff of the Waterfall Co.
