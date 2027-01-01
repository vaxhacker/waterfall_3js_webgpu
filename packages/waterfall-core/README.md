# WaterfallCore

WaterfallCore is the application SDK for WaterfallSuite. Its public npm entry is `@waterfallsuite/core`. Both suite products use the same JSON loader, build plugin and package exports available to other hosts.

## Configure a new host

Copy one of the two manifests into your own project as `product.json`. This example starts a fresh simulator visit paused at the second catalog entry.

```json
{
  "version": 1,
  "slug": "river-study",
  "title": "River study",
  "description": "A paused view of the river.",
  "engine": "simulation",
  "options": { "target": "cascade-lab", "scene": 1, "paused": true }
}
```

The schema lives at `@waterfallsuite/core/product.schema.json`. The optional `$schema` in the repository points at the local copy. Omit that field in an external project. The engine accepts a slug made of lowercase letters and numbers with single hyphens. The slug and display name never determine behavior.

| Engine | Options and behavior |
| --- | --- |
| `simulation` | The cover and renderer share the `cascade-lab` tag. `scene` is a zero-based catalog index. `paused` sets the initial clock. A scene link or restored session overrides these defaults. |
| `music` | `target` and `pictures` identify separate elements by ID. `restore` controls song recovery and persistence. Set `initialApp` to `"midi"` for MIDI Mixer, `"mixer"` for Audio Mixer, or `false` for the desktop with the transport visible. `wallpapers` maps names to WebP filenames without extensions. Supply a matching `-small.webp` preview for each image under `packages/waterfall-core/public/wallpapers/`. |

## Build from JSON

Run `npm run core:pack` in WaterfallSuite. Install the five archives in `.cache/sdk/` for Core, SDK, Studio, Music and Phosphor into a separate project with esbuild, Lit and Three.js. The repository uses Lit 3.3.3 and Three.js 0.187.0. These are local development packages. The [isolated build](../../build/sdk-waterfallsim.mjs) installs exact versions and verifies package exports.

To bundle a workstation, use the [Music manifest](../../products/waterfallmusic/product.json) with this Node script. Serve its HTML and JavaScript next to the shared assets from `packages/waterfall-core/public/`.

```js
import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { parseProduct } from '@waterfallsuite/core'
import { productPlugin, musicOptions, musicPage } from '@waterfallsuite/core/build'
import { litStyles } from '@waterfallsim/studio/styles'

const app = parseProduct(JSON.parse(await readFile('product.json', 'utf8')))
await build({
  ...musicOptions(),
  entryPoints: ['product.json'],
  plugins: [productPlugin(), litStyles],
  bundle: true,
  target: 'es2022',
  outfile: 'main.js',
})
await writeFile('index.html', await musicPage(app))
```

The plugin validates the document, selects one public launch module and passes it the options. The other engine stays out of the bundle. `simulationPage` builds the simulator page from the same contract and trusted cover artwork. The simulator also uses a terrain worker, a designer worker and a shader bootstrap. [The host builder](../../build/host.mjs) shows the development setup and [the site build](../../build.mjs) creates its offline edition.

For a host that already owns the page and has both runtime packages installed, call `await launchProduct(documentData)` from `@waterfallsuite/core` once after setting up the page elements. This API loads the selected runtime on demand. For an embedded instrument, use the [Music host API](music/waterfallmusic/README.md#use-from-another-application) to control its lifetime.

## Package boundaries

- [WaterfallCore](package.json) exports validation, runtime launch, the build plugin and the schema. Manifests cannot specify executable code or import paths.
- [Studio](packages/waterfall-core/src/package.json) provides the simulator shell through `@waterfallsim/studio/app/launch`, along with the desktop, graphics, audio, scene and device APIs. [Shared SDK modules](sdk/README.md) keep their existing `@waterfallsim/sdk` imports.
- [Music](music/package.json) provides `@waterfallmusic/sdk/launch`, the [workstation](music/waterfallmusic/README.md), [processors](music/waterfallmusic/PROCESSORS.md) and [Lit elements](music/waterfallmusic/ELEMENTS.md). It uses the signal and visualization modules of [Phosphor](phosphor/package.json).
- Run `npm run test:suite` to verify that both manifests build without example sources. `npm run check:sdk` also checks type-only, lazy and unused module imports.
