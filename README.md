# WaterfallSuite

WaterfallSim and WaterfallMusic are two applications built on **WaterfallCore**, the public engine and SDK. Each application is a single JSON document. The engine provides the desktop, controls, persistence, scripting, signal processing and rendering.

| Application | What you can do | Configuration | Run |
| --- | --- | --- | --- |
| [WaterfallSim](WATERFALLSIM.md) | Sculpt a waterfall, explore scenes and play instruments in a WebGPU landscape | [app.json](apps/waterfallsim/app.json) | `npm run play:sim` |
| [WaterfallMusic](packages/waterfall-core/music/waterfallmusic/README.md) | Sequence patterns, route instruments through effects and export a mix | [app.json](apps/waterfallmusic/app.json) | `npm run play:music` |

## Run both apps

Use Node.js 20 or newer and npm. From this directory run

```sh
npm ci --ignore-scripts
npm run play
```

The server prints both addresses. WaterfallSim opens at the site root so existing scene links work. WaterfallMusic opens at `/apps/waterfallmusic/`. Each app has its own startup and saved work. The workstation can run without a WebGPU waterfall.

## Configure an app

Edit its manifest and restart the development server. Change `scene` and `paused` to start the simulator on a different view. Existing links and recovered scenes take precedence. Set `restore` to false to open a fresh music project without changing the saved song.

To try a separate configuration, copy either manifest to `.cache/preview/app.json` and run `npm run play -- --manifest=.cache/preview/app.json`. The server selects the engine from the file.

The [WaterfallCore guide](packages/waterfall-core/README.md) covers the public API, schema, package boundaries and the steps to build another host. Use the [schema](packages/waterfall-core/app.schema.json) for editor completion.

```text
apps/
  waterfallsim/app.json
  waterfallmusic/app.json
packages/
  waterfall-core/       Application SDK, simulator and workstation hosts
    simulation/         WebGPU page
    music/              Workstation, instruments and processors
    phosphor/           Visualization engine
  sdk/                  Controls, audio, history, input and scripting
  studio/               Studio API guide
src/                    Studio engine, simulation, WebGPU, shared desktop and audio
public/                 Shared recordings, images and other browser assets
examples/               Smaller SDK consumers
```

## Build and verify

| Command | Result |
| --- | --- |
| `npm run build:apps` | Both hosted applications in `dist/` and the standalone simulator in `dist/offline.html` |
| `npm run build:music` | Portable workstation in `.cache/apps/waterfallmusic-offline.html` |
| `npm run build` | Type checks, both applications and the optional [examples](examples/README.md) |
| `npm run core:pack` | Local SDK archives for an independent project |
| `npm run test:suite` | Configuration, real app bundles, startup and hosted paths |
| `npm run check:sdk` | Public import and dependency checks |
| `npm run test:sdk:studio -- --check` | Build and check both apps from installed packages in a separate project |

See [verification](docs/GUIDE.md#verification) for the broader test suites and [the build guide](build/README.md) for site packaging.

[Project principles](CREED.md) · [Credits](CREDITS.md) · [Changes](docs/release/CHANGES.md) · [AGPL v3](LICENSE)
