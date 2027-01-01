# WaterfallSuite walkthrough

See the [repository map and screenshot gallery](PICTURES.md) for the before-and-after paths, desktop layouts and examples.

A product starts with `product.json`. The document chooses a desktop and its starting state. WaterfallCore supplies the code. An app, such as MIDI Mixer, runs inside that desktop.

![Both manifests select a runtime and share the desktop, controls, history, scripting and DSP](architecture.png)

## Read the shipped documents

| [WaterfallSim](../../../products/waterfallsim/product.json) | [WaterfallMusic](../../../products/waterfallmusic/product.json) |
| --- | --- |
| [![WaterfallSim manifest with scene zero and a running clock](sim.png)](sim.png) | [![WaterfallMusic manifest with MIDI, shortcuts, song recovery and wallpapers](music.png)](music.png) |

The [schema](../../../packages/waterfall-core/product.schema.json) drives editor completion. The [runtime parser](../../../packages/waterfall-core/manifest.mjs) checks the document locally, rejects unknown keys and produces an immutable snapshot. The `engine` field selects one of two sets of options. A slug identifies the product independently of its display title.

![The first eighteen lines of the product schema](schema.png)

## Try a different starting state

From the root of the checkout, run `npm ci --ignore-scripts` once. The following commands write two new manifests under the ignored cache. They leave the shipped documents alone.

### Start the second scene paused

```sh
mkdir -p .cache/river-study
cat > .cache/river-study/product.json <<'JSON'
{
  "version": 1,
  "slug": "river-study",
  "title": "River study",
  "description": "Inspect a paused river and adjust the mix.",
  "engine": "simulation",
  "options": {
    "target": "cascade-lab",
    "scene": 1,
    "paused": true,
    "initialApp": "mixer"
  }
}
JSON
npm run play -- --manifest=.cache/river-study/product.json
```

![River study configuration with the mixer as the first window](study.png)

Use a fresh browser profile to see the startup defaults. A saved simulator session or a scene link can take precedence. Stop the development server before trying the second preview.

### Open a workstation with no windows

```sh
mkdir -p .cache/river-studio
node --input-type=module <<'JS'
import { readFile, writeFile } from 'node:fs/promises'
const product = JSON.parse(await readFile('products/waterfallmusic/product.json', 'utf8'))
delete product.$schema
product.slug = 'river-studio'
product.title = 'River Studio'
Object.assign(product.options, { restore: false, initialApp: false, wallpapers: {} })
await writeFile('.cache/river-studio/product.json', JSON.stringify(product, null, 2))
JS
npm run play -- --manifest=.cache/river-studio/product.json
```

![River Studio retains the shortcut list and disables recovery, initial windows and wallpapers](studio.png)

The example keeps the shortcut list. Disabling recovery leaves existing saved songs untouched. Restart the preview after modifying the document.

## Build a standalone site

![Build workflow from validation to a ready-to-serve site](workflow.png)

```sh
npm run build:product -- .cache/river-study/product.json .cache/sites/study
npm run build:product -- .cache/river-studio/product.json .cache/sites/studio
```

Each output has its own `index.html`. Serve each directory over localhost or HTTPS. The optimized simulator also writes `offline.html`. For a portable workstation, use `musicDocument(file, { offline: true })` from `@waterfallsuite/core/build`.

For a project outside this checkout, follow the [installation guide](../../../packages/waterfall-core/README.md#use-the-installed-sdk). The CLI and Node API both resolve resources from the SDK.

```js
import { buildProduct } from '@waterfallsuite/core/build'
import { audioAssets } from '@waterfallsuite/core/audio'

const { product, index } = await buildProduct('product.json', { outdir: 'site' })
console.log(product.title, index)
console.log(await audioAssets())
```

![A Node consumer uses the public build and audio modules](api.png)

## Follow the audio

The [inventory](../../../packages/waterfall-core/audio.mjs) joins six WAV files to four recording catalogs. Hosted editions serve files on demand. Portable editions encode the recordings into HTML so the browser can read them offline.

![The same 97 audio files feed both hosted and portable editions](audio.png)

## Verify another consumer

`npm run test:products` packs the SDK, installs it into an isolated consumer and gives that consumer only the two product manifests as product inputs. The [checks](../../../tests/installed-products.mjs) inspect the generated sites, then build a third configuration with the installed CLI.

![Selected lines from the isolated installation at commit 66ad70294](install.png)

This excerpt comes from the [isolated GitHub Actions build](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/53190028180/job/164713007268) at `66ad70294`. Run the command again for current results. See the [architecture and migration guide](../WATERFALLSUITE.md) for the import rules and checks for incoming changes.
