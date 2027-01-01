# WaterfallCore

WaterfallCore is the public engine for WaterfallSuite. A product is one file named `product.json`. An app is a window on a product's desktop, such as Audio Mixer. Both [WaterfallSim](../../products/waterfallsim/product.json) and [WaterfallMusic](../../products/waterfallmusic/product.json) use this contract.

## Build a product

From a checkout with dependencies installed, copy one manifest or save the following as `.cache/preview/product.json`. This example opens the second scene paused, with the mixer visible on a fresh visit.

```json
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
```

```sh
npm run build:product -- .cache/preview/product.json .cache/river
npm run play -- --manifest=.cache/preview/product.json
```

Serve the output directory over HTTPS or localhost. A default simulator build also writes a self-contained `offline.html`. The suite and this command both use `buildSimulationEditions` from `@waterfallsuite/core/editions`. It includes the page, runtime, workers required by that engine, browser assets and notices. Give each product its own output directory. The preview command watches engine code. Restart it after changing the manifest so the page, catalog and launch code all use the same configuration.

## Use the installed SDK

Run `npm run core:pack` in WaterfallSuite. This creates five local development archives in `.cache/sdk/`. The public entry point is `@waterfallsuite/core`. The other archives retain the package names used by existing consumers. In an independent npm project containing your own `product.json`, set `SUITE` to the absolute path of the checkout and run

```sh
npm install "$SUITE"/.cache/sdk/{waterfallsuite-core,waterfallsim-sdk,waterfallsim-studio,waterfallmusic-sdk,phosphor-sdk}-*.tgz esbuild lit@3.3.3 three@0.187.0
./node_modules/.bin/waterfall-core product.json site
```

The equivalent Node API is

```js
import { buildProduct } from '@waterfallsuite/core/build'

const { product, index } = await buildProduct('product.json', { outdir: 'site' })
console.log(product.title, index)
```

The build selects one launch entry. The workstation can start without loading the simulator or a WebGPU scene. To produce a portable workstation instead, call `musicDocument('product.json', { offline: true })` and write the returned HTML to a file. Hosted Music documents resolve assets from their own directory unless the host specifies a relative `base` such as `../../`.

## Configuration

Use the [JSON schema](product.schema.json) for editor completion. Set the optional `$schema` to `./node_modules/@waterfallsuite/core/product.schema.json` in an external project or omit it. WaterfallCore never fetches this reference. Version 1 accepts lowercase letters, digits and single separating hyphens in a slug. The engine controls behavior. The slug gives a product a stable identity.

| Engine | Options |
| --- | --- |
| `simulation` | The cover and renderer share the `cascade-lab` target. `wordmark` defaults to the title. `scene` is a zero-based catalog index. `paused` sets the initial clock. Optional `initialApp` selects a window on a fresh visit. Links and restored sessions keep their state. |
| `music` | `target` and `pictures` are distinct element IDs. `restore` controls song recovery and persistence under the product slug. Use a new slug for a separate song library. Set `initialApp` to `"midi"`, `"mixer"` or `false` to start on the desktop. Optional `shortcuts` lists app IDs in display order. `wallpapers` maps display names to [bundled images](public/wallpapers/) with the extension omitted. The builder checks both the full image and its `-small.webp` preview. |

## Public APIs

- `parseProduct(value)` from `@waterfallsuite/core/manifest` validates a decoded document and returns an immutable snapshot. This module has no runtime or bundler dependencies. The engine checks scene and app IDs against its own catalog at launch.
- `buildProduct`, `watchProduct`, `readProduct`, `musicDocument` and the lower-level esbuild `productPlugin` come from `@waterfallsuite/core/build`. The plugin turns only explicit product entries into launchers. Ordinary JSON imports remain data.
- `launchProduct(value)` from `@waterfallsuite/core` starts an engine in a browser host with both runtimes available. It supplies missing mount elements. The host provides any workers and shared assets. Use the [Music host API](music/waterfallmusic/README.md#use-from-another-application) for an embedded instrument with an independent lifetime.
- `audioAssets()` and `studioAudio()` from `@waterfallsuite/core/audio` enumerate the hosted recordings and assemble the offline audio archive from the same catalogs.

## Engine modules

[Studio](src/package.json) provides the simulator, desktop, graphics, audio, scene and device APIs. [Shared SDK modules](sdk/README.md) keep their existing `@waterfallsim/sdk` imports. [Music](music/package.json) provides the [workstation](music/waterfallmusic/README.md), [processors](music/waterfallmusic/PROCESSORS.md) and [Lit elements](music/waterfallmusic/ELEMENTS.md). It uses the signal and visualization modules of [Phosphor](phosphor/package.json).

[Optional extensions](extensions/) provide the separate Calculator, Map, 4X, Cala and Donut APIs. The demonstrations under [examples](../../examples/README.md) import these packages by their public names. Neither product bundles the extensions. The extensions are packed by their own example builds.

Run `npm run test:suite` for launch and configuration checks, `npm run check:sdk` for import boundaries and `npm run test:products` for the [isolated installation](../../tests/check-products.mjs). The latter copies just the two product manifests into a temporary consumer and checks the resulting sites.
