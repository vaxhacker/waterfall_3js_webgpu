# WaterfallSuite

A product is one versioned JSON document. WaterfallCore turns it into a working site. An app is a window within a running product. The same Music desktop can open a different window and use different shortcuts without another launcher.

Follow the [illustrated walkthrough](waterfallsuite/README.md) to build two custom configurations and trace their audio assets.

| Owner | Responsibilities |
| --- | --- |
| [WaterfallSim](../../products/waterfallsim/product.json) | Title and wordmark, simulation selection, initial scene, clock and window |
| [WaterfallMusic](../../products/waterfallmusic/product.json) | Workstation selection, opening window, shortcuts, song recovery and wallpaper catalog |
| [WaterfallCore](../../packages/waterfall-core/README.md) | Schema, launch, pages, workers, UI, simulation, graphics, instruments, recording, DSP, persistence, artwork and audio assets |
| [Suite build](../../build/README.md) | Site URLs, compatibility redirects, shared hosting, publication checks and optional example gallery |
| [Examples](../../examples/README.md) | Independent demonstrations and integration tests using public imports |

## Build and runtime boundaries

The [parser](../../packages/waterfall-core/manifest.mjs) validates a document and takes an immutable snapshot. The [builder](../../packages/waterfall-core/build.mjs) uses that snapshot for both the HTML and the selected launch entry. A document cannot select a script, package path or executable hook. The public CLI and the development server resolve engine files relative to the SDK. A new product can live outside this checkout.

The [simulator](../../packages/waterfall-core/src/launch.ts) uses the configured scene and clock on a fresh visit. Existing links, recovery and saved window state take precedence. [Music](../../packages/waterfall-core/music/waterfallmusic/launch.ts) owns one desktop and one transport per page. Its [song storage](../../packages/waterfall-core/music/waterfallmusic/song-keeper.ts) uses the stable slug, including the original `waterfallmusic.songs` key. Keep that slug when changing the display name.

The [optimized simulator builder](../../packages/waterfall-core/editions.mjs) assembles the hashed web bundles, workers and portable HTML for both the SDK and the suite site. The suite adds hosting metadata and verifies the fingerprint before Core writes the entry pages.

The [audio manifest](../../packages/waterfall-core/audio.mjs) supplies both hosted and offline editions. Add recordings to their reviewed catalog and the Core asset directory. The inventory check compares each path, archive ID and byte payload. Avoid introducing product-specific processors, worklets or sample directories.

The public entry point is `@waterfallsuite/core`. The existing `@waterfallsim/sdk`, `@waterfallsim/studio`, `@waterfallmusic/sdk` and `@phosphor/sdk` imports remain supported. The checkout and the installed archives have different physical paths. Keep the published export maps and use them across modules.

## Bring forward work from the old tree

Rehearse each incoming revision before integrating it. Use a local commit ID in `incoming`. The commands below leave the index, branch and working tree unchanged and put temporary merge objects in a scratch directory.

```sh
git diff --stat HEAD..."$incoming"
objects=$(mktemp -d "$TMPDIR/waterfall-merge.XXXXXX")
GIT_ALTERNATE_OBJECT_DIRECTORIES="$(git rev-parse --path-format=absolute --git-common-dir)/objects" \
GIT_OBJECT_DIRECTORY="$objects" \
git -c merge.directoryRenames=true merge-tree --write-tree HEAD "$incoming"
```

A conflict returns status 1. Review automatic file moves as well as conflict messages. Recheck changes against the common ancestor each time the incoming revision moves.

| Old location | Destination or decision |
| --- | --- |
| `src/`, `public/` | Same suffix under `packages/waterfall-core/`. Keep browser URLs relative to the served site. |
| `src/main.ts` | Port shell changes to `packages/waterfall-core/src/launch.ts`. The old entry now only starts the default shell for compatibility. |
| `packages/sdk/`, `packages/studio/` | Move to `packages/waterfall-core/sdk/` and `packages/waterfall-core/studio/`. Preserve imported package names. |
| `examples/mixer/waterfallmusic/` | Move to `packages/waterfall-core/music/waterfallmusic/`. Keep the small mixer and Duet hosts in examples. |
| SDK code under `examples/{calculator,cala,map,4x}/` | Move each library and its package resources under `packages/waterfall-core/extensions/`. Leave the sample pages, launchers and guides in `examples/`. |
| `packages/donut/` | Move the optional SDK to `packages/waterfall-core/extensions/donut/` and leave the demonstration in `examples/donut/`. Its public import name stays `@waterfallsim/donut`. |
| Music page, styles, icons or worklet setup | Change Core page assembly once. Include new resources in the packed SDK and verify both inline and hosted editions. |
| New tests, tooling or CI | Check source imports and paths embedded in strings. An automatic Git merge can leave a test pointing at a removed location. |

For an incoming deletion, compare the moved file's blob ID to the base before accepting removal. Preserve any independent edits for review. Reconcile package scripts, workspace registration, the lockfile and exports together. Avoid changing saved data formats or package names during the directory migration.

## Acceptance checks

1. Run `npm run check:sdk` and `npm run test:suite`. Both product directories must contain only `product.json`. Check the actual bundles for example code and unintended imports of the other engine.
2. Run `npm run test:products`. It packs five archives, installs them in a fresh consumer and builds both products. It also runs a third manifest through the installed CLI without a suite route.
3. Run `npm run build:products` and `npm run build:music`. Check the simulator at the site root, Music at `/products/waterfallmusic/`, and existing bookmarks with query strings and fragments. Test the portable editions with networking disabled.
4. Before release, run the type, browser, renderer and installed example checks on the integrated commit. Verify an existing scene link and a recovered song. On desktop and touch layouts, close MIDI Mixer and open a device chain. Confirm there is still exactly one transport.
5. Keep the last working site available until the integrated build passes. A rollback can restore that site while preserving the same origin, storage keys and existing bookmarks.
