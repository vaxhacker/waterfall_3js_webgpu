# WaterfallSuite builds

[WaterfallCore](../packages/waterfall-core/README.md) compiles both product manifests. The [suite loader](suite.mjs) checks the product directories and the [workspace resolver](workspace.mjs) uses each library’s public exports. The isolated consumer repeats the build from local packages.

`npm run play` starts both products. Use `npm run build:product -- path/to/product.json site` to build one configured product in its own directory. Use `npm run build:products` for the hosted products without the example gallery. `npm run build:music` produces a standalone workstation in `.cache/products/waterfallmusic-offline.html`. The previous Music address under `examples/` redirects to `products/waterfallmusic/` and keeps the query string and fragment.

## Simulator editions

*We ship the waterfall two ways. One fits in a browser tab. The other is a single file you can open on a train, where the conductor will have questions.*

[![Benson Bridge over the lower fall in the autumn gorge at Multnomah](../docs/postcards/bridge.webp)](https://thewaterfall.co/#p=1qbu8ls)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) · [Full size](../docs/postcards/bridge.webp)

Run `npm run build` at the repository root. Check the hosted files against `dist/site.json`, then open `dist/offline.html` on its own. A missing picture in just one edition is a good reason to compare the two asset paths.

[build.mjs](../build.mjs) · [assets.mjs](assets.mjs) · [picture-source.mjs](picture-source.mjs) · [catalog.mjs](catalog.mjs)

## Browser landing and the running player

| **Launch** | **Hidden Sanctuary** |
| --- | --- |
| [![Bottling day · Launch](../renders/Launch.webp)](../renders/Launch.webp) | [![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../docs/postcards/pool.webp)](../docs/postcards/pool.webp) |

**Explore** &nbsp; [vrml](vrml/README.md)

---

[Postcards](../docs/postcards/README.md) · [WaterfallSim](../README.md)
