# SorcererSimulator public packages

Download both archives in this folder. Verify them with `sha256sum -c SHA256SUMS`. These are installable GitHub artifacts. No registry access is needed for the browser package.

- Install `npm install ./sorcerersimulator-elements-0.1.0.tgz` for a self-contained ES module. Import from `@sorcerersimulator/elements`. You can also unpack the archive and serve its Sorcerer.js file. It includes the game model, renderer, elements, desktop and WebGPU runtime.
- Install `npm install ./sorcerersimulator-sdk-0.1.0.tgz` for 18 fine-grained TypeScript exports. Use this edition in a host already using WaterfallSim to share the Lit and Studio registrations. The engine, generation and world schema work without Studio. Rebuild from this branch with `npm ci --ignore-scripts` and `npm run sorcerer` for the matching Core, Studio and MapSimulator packages and two offline pages.

See the [usage guide](../../examples/sorcerer/README.md), [component example](../../examples/sorcerer/parts.html), [launcher](../../examples/sorcerer/main.ts), [SDK source](../../examples/sorcerer/) and [license](../../LICENSE).
