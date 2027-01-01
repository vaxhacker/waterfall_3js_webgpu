# Repository Guidelines

Read [CREED.md](CREED.md) before changing an app, instrument or mapping.

For WaterfallMusic, follow [one transport at the bottom of the desktop](CREED.md#waterfallmusic-has-one-transport-at-the-bottom-of-the-desktop). Check the shared desktop and device views with MIDI Mixer closed.

## Project structure

WaterfallSuite has two product manifests, `products/waterfallsim/product.json` and `products/waterfallmusic/product.json`. Keep product directories data-only. Put shared behavior in the public WaterfallCore packages under `packages/waterfall-core/`, `packages/waterfall-core/sdk/` and the Studio runtime in `packages/waterfall-core/src/`. Examples consume the public SDK. Run `npm run test:suite` for product configuration and routing tests.

WaterfallSuite uses TypeScript, Lit, Three.js and WebGPU. Read [CREED.md](CREED.md), [CREDITS.md](CREDITS.md) and the [architecture guide](docs/architecture/README.md) before changing the simulator.

- `packages/waterfall-core/src/launch.ts` connects the app shell to `packages/waterfall-core/src/lab.ts`. Look in `packages/waterfall-core/src/ui/` for Lit components and their styles.
- `packages/waterfall-core/src/sim/` owns simulation state, settings, scene collections and tours. `packages/waterfall-core/src/gpu/` contains the renderer and WGSL shaders.
- `build.mjs` builds the site and the standalone page. Helpers live in `build/`, browser assets in `packages/waterfall-core/public/` and tests in `tests/`. Keep generated output in `dist/` and local evidence in `.cache/`.

## Local development

Use Node.js 20 or newer. Run `npm ci --ignore-scripts` from the root, then `npm run play` for the development server on port 5173. Run `npm run build` to type-check and create both editions. Open `dist/offline.html` directly to check standalone behavior.

Match the surrounding code. Use two spaces, single quotes and strict TypeScript. Keep the simulation independent of the UI and renderer. Preserve setting names and saved scene keys. When changing a preset, check old edited links as well as the current factory scene.

## Preset neutrality

Presets are data. Resolve authored options and catalog metadata at the catalog boundary. Keep titles and indices for selection, display, diagnostics and compatibility with saved work. Never branch on a preset name, index or equivalent fingerprint to change rendering, simulation, sound, controller response, terrain caching or shader preparation. Express a new behavior through reusable settings. Keep card-only details such as preview timing in catalog metadata, separate from the live scene.

Equal resolved settings, state, inputs and device conditions must behave alike for a preset, a renamed copy and a custom scene. Test this with `tests/preset-neutrality.test.mjs` and the preview test in `tests/scene-effects.test.mjs`. A named scene can reproduce a bug in a test.

## Verification

On a shared workstation, coordinate with the release lead. Run CPU, browser and GPU checks directly from the project root. Give concurrent builds separate checkouts. Run focused tests for each change and share the full results for the combined release. Check the revision and inputs before reusing a result. Keep CPU-heavy tests, browser runs and gallery renders in sequence. See [Verification](docs/GUIDE.md#verification) for worker limits.

Start with the affected test, for example `node tests/documentation.test.mjs`. Register new unit tests in the appropriate suite so `npm test` runs them.

- Run `npm run check`, `npm run lint` and `npm test`. Use `npm run test:browser` with locally installed Chrome for browser coverage.
- For rendering changes, use `npm run test:gpu` with `CASCADE_DAWN` pointing to a local Dawn binding. Run `node tests/shader-modules.mjs` and open `.cache/shaders.html` in Firefox. See [Verification](docs/GUIDE.md#verification) for setup and focused commands.
- After scene or tour changes, run `npm run catalog`. Refresh affected renders with `npm run pictures` and review the diff. Edit release notes in `packages/waterfall-core/src/releases.json` and regenerate them with `npm run catalog`. Verify generated text with `npm run catalog -- --check`.

## Commits and pull requests

Use focused branches and short imperative commit subjects. Use `gh` for GitHub work. Explain the user-visible change, tests, reruns and remaining limits. Include before and after screenshots at matching sizes for visual changes. Check both desktop and narrow layouts. Coordinate with the owner before changing a draft.
