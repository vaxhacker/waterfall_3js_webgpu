# WaterfallSuite

WaterfallSim and WaterfallMusic are two products built on **WaterfallCore**, the public engine and SDK. Each product is a single JSON document. The engine provides the desktop, controls, persistence, scripting, signal processing and rendering.

| Product | What you can do | Configuration | Run |
| --- | --- | --- | --- |
| [WaterfallSim](WATERFALLSIM.md) | Sculpt a waterfall, explore scenes and play instruments in a WebGPU landscape | [product.json](products/waterfallsim/product.json) | `npm run play:sim` |
| [WaterfallMusic](packages/waterfall-core/music/waterfallmusic/README.md) | Sequence patterns, route instruments through effects and export a mix | [product.json](products/waterfallmusic/product.json) | `npm run play:music` |

[Repository map, desktop layouts and screenshots](docs/architecture/waterfallsuite/PICTURES.md)

## Run both products

A product is a complete experience. An app is a tool inside its desktop, such as MIDI Mixer or Waterfall Designer.

Use Node.js 20 or newer and npm. From this directory run

```sh
npm ci --ignore-scripts
npm run play
```

The server prints both addresses. WaterfallSim opens at the site root so existing scene links work. WaterfallMusic opens at `/products/waterfallmusic/`. Each product has its own startup and saved work. The workstation can run without a WebGPU waterfall.

## Configure a product

Edit its manifest and restart the development server. Change `scene` and `paused` to start the simulator on a different view. Existing links and recovered scenes take precedence. Set `restore` to false to open a fresh music project without changing the saved song.

To try a separate configuration, copy either manifest to `.cache/preview/product.json` and run `npm run play -- --manifest=.cache/preview/product.json`. The server selects the engine from the file.

The [WaterfallCore guide](packages/waterfall-core/README.md) covers the public API, schema, package boundaries and the steps to build another host. Use the [schema](packages/waterfall-core/product.schema.json) for editor completion. The [illustrated walkthrough](docs/architecture/waterfallsuite/README.md) shows two custom products, the build workflow and the audio inventory.

```text
products/
  waterfallsim/product.json
  waterfallmusic/product.json
packages/
  waterfall-core/       Public SDK, simulator and workstation engines
    simulation/         WebGPU page
    music/              Workstation, instruments and processors
    phosphor/           Visualization engine
    extensions/         Optional SDKs for Cala, Calculator, Donut, Map and 4X
    sdk/                Controls, audio, history, input and scripting
    studio/             Studio API guide
    src/                Studio engine, simulation, WebGPU, shared desktop and audio
    public/             Shared recordings, images and other browser assets
examples/               Smaller SDK consumers
```

## Build and verify

| Command | Result |
| --- | --- |
| `npm run build:product -- .cache/preview/product.json site` | A ready-to-serve site for one JSON configuration |
| `npm run build:products` | Both hosted products in `dist/` and the standalone simulator in `dist/offline.html` |
| `npm run build:music` | Portable workstation in `.cache/products/waterfallmusic-offline.html` |
| `npm run build` | Type checks, both products and the optional [examples](examples/README.md) |
| `npm run core:pack` | Local SDK archives for an independent project |
| `npm run test:products` | Build both products in an isolated installation of the five SDK packages |
| `npm run test:suite` | Configuration, real app bundles, startup and hosted paths |
| `npm run check:sdk` | Public import and dependency checks |
| `npm run test:sdk:studio -- --check` | Build and check both products from installed packages in a separate project |

The [architecture and migration guide](docs/architecture/WATERFALLSUITE.md) explains the package layout and how to bring changes forward. See [verification](docs/GUIDE.md#verification) for the broader test suites and [the build guide](build/README.md) for site packaging.

[Project principles](CREED.md) · [Credits](CREDITS.md) · [Changes](docs/release/CHANGES.md) · [AGPL v3](LICENSE)
