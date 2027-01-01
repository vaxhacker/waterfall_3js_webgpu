# Building products with WaterfallCore

## Local SDK preview

Start with the [WaterfallCore guide](../../packages/waterfall-core/README.md) to build a product from a single JSON file. Use the [example app guide](../../examples/README.md) to pick a project, build it and try a first edit. For example, [add a window to the simulator](../../examples/waterfallsim/README.md) or [filter stick drift without a controller](../../examples/input/README.md).

Run these commands from the checkout after installing the project dependencies.
The SDK builds independently of the site release process.

| Command | Result |
| --- | --- |
| `npm run core:pack` | Pack WaterfallCore and the four engine libraries into `.cache/sdk/` |
| `npm run test:products` | Build both products and a custom CLI product from an isolated installation |
| `npm run calculator` | Install Core and CalculatorSimulator, check types and build CalculatorSimulator.html, CalculatorSimulator.js and DotMatrix.js in `.cache/sdk/` |
| `npm run test:calculator` | Run the calculator unit tests, isolated build and offline desktop and touch checks |
| `npm run check:sdk` | Reject every private code import and write diagnostics to `.cache/sdk/architecture.json` |
| `npm run sdk:pack` | Local `@waterfallsim/sdk` archive and import report in `.cache/sdk/` |
| `npm run test:sdk` | Unit tests, clean archive installs, strict TypeScript consumer builds and standalone examples in `.cache/sdk/` |
| `npm run test:sdk:browser` | Fresh installs, desktop and touch checks in Chrome, and stereo comparisons using offline audio |
| `npm run sdk:donut -- --browser` | Build the [Donut Simulator](../../examples/donut/README.md) desktop and headless numerical example from installed SDK archives, then check offline Chrome |
| `npm run sdk:studio` | Optional Studio archive and host imports in `.cache/sdk/` |
| `npm run test:sdk:studio` | Rebuild WaterfallSim, WaterfallMusic, Phosphor, MapSimulator, 4XSimulator, Duet, viewer and tools from installed archives |
| `npm run sdk:hosted` | Prepare the example pages for the site build |
| `npm run test:sdk:studio -- --keep --check --browser` | Keep the external project, check types and exercise offline startup, desktop interactions and video capture with software WebGPU |

The [package guide](../../packages/waterfall-core/sdk/README.md) shows how to use the
controls, DOM helpers, parameters, document history, input and standard EQ.
The [WaterfallScript connection](../../packages/waterfall-core/sdk/README.md#waterfallscript)
lets a client discover and call operations on a running simulator. The
[Studio host](../../packages/waterfall-core/studio/README.md#waterfallscript-on-a-live-host)
provides the interpreter and shares its command handlers with the in-app
terminal and WebMCP.
The build copies the small host apps into separate projects and installs
the SDK archive. The examples install the optional parser peers for scripting
and use the Lit peer for UI templates.

- [CalculatorSimulator](../../examples/calculator/README.md) opens on an editable color graph.
  Its display, input controls, history and WaterfallScript interpreter come from Core.
  Install `@calculatorsimulator/sdk` for graph analysis, the calculation tape or the whole Lit app.
  The [headless consumer](../../tests/calculator-consumer.ts) computes a root and renders a frame
  with only the two archives installed. The SDK browser checks also mount the portable ES module.
- [Gradient Press](../../examples/controls/main.ts) edits CSS gradients with
  custom colors, presets, a swap action and a host-defined dial bank. Open `controls.html`.
- [Daybook](../../examples/notes/main.ts) keeps three independent documents
  with local autosave, a revision slider, draft recovery and JSON backups. Open `notes.html`.
- [Pad Check](../../examples/input/main.ts) shows the physical reading
  beside the values the host receives. Open `input.html` and step through
  a connection, neutral position, diagonal and disconnect. Try the arrow
  keys, drag the virtual stick or simulate 12% drift. Choose Use gamepad
  with one standard controller and measure drift to suggest a dead zone.
- [Duet](../../examples/mixer/main.ts) combines the audio, control and history modules. Open
  `mixer.html`, put one local clip on each track, select an EQ preset and
  change the trim. Each track has its own undo history, response graph,
  pan, mute, solo and saved EQ. Seek on the waveform to audition a section.
  Export WAV renders the whole mix with the same connections as playback.

Open the generated HTML files directly, including offline.
These development archives are for local installation. No registry
release or stable compatibility guarantee is implied.

## One automation path for the examples

Open WaterfallScript from Apps on a desktop or press **ƒx** on a small page.
In Phosphor, open **WaterfallScript** at the bottom of **Light sculptor**.
Use `help()` for the script vocabulary and `help("name")` for its arguments.
Inspect a single control with `help("adjust", "vtMosaic")` in Signal desk.
Use `help("tune_eq", "values", "audioEqTrim")` to inspect the nested EQ trim
in Duet or WaterfallMusic.
The standalone page exposes `window.waterfallAutomation` even on browsers
without a tool registry. Use `list()` for the current schema. Try scripts
locally with `run(source)` or in isolation with the namespaced `run_script` tool.

```mermaid
flowchart LR
  Editor["Script editor"] --> Interpreter["Core WaterfallScript"]
  Agent["Browser agent"] --> Registry["Core WebMCP registrar"]
  Registry --> Dispatcher["Validated command catalog"]
  Dispatcher -->|run_script| Interpreter
  Interpreter --> Host["Host commands and staged edits"]
  Dispatcher --> Host
  UI["UI controls"] --> State["Public project or control API"]
  Host --> State
  State --> View["Rendered state and history"]
```

| Example | WebMCP prefix | WaterfallScript to try |
| --- | --- | --- |
| CalculatorSimulator | `calculator_` | `value(1, 0.5)` |
| Gradient Press | `gradient_` | `edit({angle:210, midpoint:60})` |
| Daybook | `daybook_` | `history()` |
| Pad Check | `pad_` | `simulate({x:0.12, y:0})` |
| Duet, either host | `duet_` | `mix_clip({track:1, pan:-15})` |
| Signal desk | `video_` | `apply_look({name:"Prism"})` |
| Waterfall viewer | `waterfall_` | `catalog({offset:0})` |
| WaterfallMusic | `music_` | `track(16, {channel:14}); channel(14)` |
| Phosphor | `phosphor_` | `look({name:"Split geode"})` |
| MapSimulator | `map_` | `get_status()` |
| 4XSimulator | `fourx_` | `get_status()` |

Daybook shares revision positions and accepts undoable appends. It keeps note
contents local. Camera, MIDI, file and export permissions stay with the player.
A page can be embedded without registering a second catalog in the parent.
See the [Core command API](../../packages/waterfall-core/sdk/README.md#waterfallscript-and-webmcp)
for the schema, transaction and teardown contracts. The simulator uses its own
scene vocabulary and the same SDK registrar and interpreter.

### Use one client across the running examples

On any standalone example, `window.waterfallAutomation.waterfallScript`
offers unprefixed commands, `call` and `session`. An embedded desk exposes the
same connection under `desk.automation.waterfallScript`. Use `commands` to
discover the host's operations. In a music desk, for example,

```js
const client = window.waterfallAutomation.waterfallScript
const session = client.session()
await session.run('const original = clock().tempo')
await client.call('set_clock', {tempo: 128})
const result = await session.run('clock().tempo - original')
console.log(result.lines, result.value)
await session.run('clock(original)')
```

The [phone command list](sdk-examples/controls-script.png) and
[map console](sdk-examples/mapsimulator-script.png) use the same interpreter.
A build check requires a single installed copy of each shared module in the
simulator and every standalone app. The browser tests enumerate the registered
tools and run `help` for every script command. They reject unknown fields
and check that scripts update the view, clean up registrations, and leave
camera and file selection under user control. The Core unit suite checks that
remote calls cannot see or overwrite local script variables.

## JSON products and the installed example host

Use the [product build](WATERFALLSUITE.md) for a standalone site. Run `npm run test:products` to check both manifests and an independent CLI build in an isolated installation. The larger example below also exercises additional desktop tools and the original low-level host API.

The [WaterfallCore SDK](../../packages/waterfall-core/README.md) builds both products from JSON. [WaterfallSim](../../products/waterfallsim/product.json) uses the simulation engine and [WaterfallMusic](../../products/waterfallmusic/product.json) uses the music engine.

Run `npm run test:sdk:studio -- --keep` and change to the printed directory.
Run `npm run check` for strict typing and `npm run build` to rebuild it.
Serve `local/` on localhost, for example with
`python3 -m http.server 8000 --bind 127.0.0.1 --directory local`.

- `index.html` runs the real development shell. The installed Studio package owns the
  [shell](../../packages/waterfall-core/src/launch.ts). This low-level example supplies the manifest,
  startup scripts, worker entries and static media to an [esbuild host](../../build/host.mjs).
  For a standalone product, [WaterfallCore](../../packages/waterfall-core/editions.mjs) supplies
  the scripts, workers, branding and assets. The caller provides just the manifest.
  The installed example also loads [tools.ts](../../examples/waterfallsim/tools.ts).
  It registers WaterfallMusic, Phosphor, MapSimulator, 4XSimulator, Duet, Signal desk, Daybook and Pad Check in Apps. Search
  for a title or choose a shortcut. Each tool opens its standalone page
  in a separate window on demand. The normal site omits this registration.
- [Phosphor](../../examples/phosphor/README.md) opens in `phosphor.html`.
  Press **Play** to drive the picture from a local track. **Boost** changes
  Sens0R input independently of playback volume. Try **Split geode** with
  **Ricochet**, then open **Performance** to inspect the render budget.
- `duet.html` is a single offline file. The [desktop](../../packages/waterfall-core/music/desktop.ts)
  is also written to `.cache/sdk/duet.html` in the original checkout. It
  uses the Studio Apps orb, title bars, folding and resize controls. The
  track graphs show the current response. Choose Equalizer in Apps and
  select a track to edit it. History lets you compare changes on
  either track. Show desktop clears the windows and restores them on a
  second press. Closing Mixer pauses playback and keeps the clips in memory.
  The transport schedules slower EQs earlier so both tracks reach the
  listener together. A latency change re-cues playback at the current position.
  Export trims the common processing delay to keep the original clip length.
  The background is the bundled waterfall preview.
- `waterfall.html` uses [a single canvas](../../examples/waterfall/main.ts)
  and the Studio runtime. Choose a scene, pause, step one frame or save a
  PNG. Without WebGPU, browse the shipped gallery. The runtime uses shared caches and browser
  storage. Use one per page.
- `video.html` uses [Signal desk](../../examples/video/main.ts). Start a
  test pattern, try a preset, adjust Mosaic and Feedback, then optionally enable a
  camera. Freeze releases the camera and keeps the frame for further edits.
  Save a processed PNG or use Stop to end the session. Its bundle
  excludes the scene settings, runtime and editor modules.

The host imports only declared SDK entries, Lit and Three.js. The optional
[Studio package](../../packages/waterfall-core/studio/README.md) exposes typed modules
for bundlers, including `@waterfallsim/studio/runtime`, rendering passes,
scene logic, controller routing and editors. The [export map](../../packages/waterfall-core/src/package.json)
lists the source entry points. The archive adds the style plugin and asset
types. UI imports can register elements. The Studio archive is large because
it includes the assets for all exported features. Bundlers can select a
smaller graph. Editors can still depend on shared scene and window services.

Studio modules use packages/waterfall-core/public names to call one another, including modules in
the same directory. Core has individually importable parts.
The [Core map](../../packages/waterfall-core/sdk/package.json) defines
the archive paths. In the checkout each one has one matching TypeScript
source alias. Studio uses package self-references. The external build
has no aliases or symlinks to project sources.

## Installing engine libraries and optional extensions

[Phosphor](../../examples/phosphor/README.md), [4XSimulator](../../examples/4x/README.md), [MapSimulator](../../examples/map/README.md) and
[WaterfallMusic](../../packages/waterfall-core/music/waterfallmusic/README.md) can run
outside the repository or supply parts to another host. Run
`npm run test:sdk:studio -- --keep --check --browser`. Open `local/4x.html`, `local/phosphor.html`, `local/map.html`
or `local/waterfallmusic.html` in the generated folder. The same files
are also written to `.cache/sdk/` beside their installable archives.

```mermaid
flowchart TB
  M[MapSimulator launcher] --> MS["@mapsimulator/sdk"]
  X[4XSimulator launcher] --> XS["@4xsimulator/sdk"]
  XS --> MS
  XS --> H
  XS --> S
  W[WaterfallMusic product.json] --> C["@waterfallsuite/core"]
  C -->|music| WS["@waterfallmusic/sdk"]
  P[Phosphor launcher] --> PS["@phosphor/sdk"]
  WS -->|Desktop picture| PS
  PS --> H
  PS --> S
  PS --> V["Studio · Sens0R, display budgets and video"]
  D[Duet and Core mixer] --> WS
  MS --> H["Core · history and controls"]
  MS --> S["Studio · Apps, desktop, windows and dials"]
  WS --> H
  WS --> S
  WS --> A["Studio · controllers, audio, instruments and effects"]
  F[WaterfallSim product.json] --> C
  C -->|simulation| S
  S --> H
  S --> A
```

The consumer contains just the example launchers, page assets and
installed packages. Its compiler runs without checkout aliases. The
package build checks every library module against an explicit export.
Use `@phosphor/sdk/music`, `@mapsimulator/sdk/model` or `@waterfallmusic/sdk/sequence` to work
without desktop startup. Install the `@phosphor/sdk` and `@waterfallsim/studio`
peers for the full WaterfallMusic desktop. The Core mixer only needs the clip modules,
Core and Lit. Importing its library leaves the host document alone.

### Reuse an app without its launcher

The [music host](../../packages/waterfall-core/music/waterfallmusic/host.ts) takes an ordinary container. The same factory runs the standalone page and embedded desks. Each gets its own score, clip buffers, windows and transport. Only a page owner attaches the global controller dispatcher. Closing a desk releases its devices, playback graph and listeners.

```mermaid
flowchart LR
  K["Keyboard · MIDI · gamepad"] --> C["KEYBINDINGZ"]
  C --> P["MusicProject"]
  E["PX-24M and MIDI Effects"] --> Q["16-track score"]
  S["WaterfallScript"] --> Q
  S --> P
  J["Song Files"] <--> P
  P <--> Q
  Q --> M["MIDI Mixer · 16 parts"]
  M --> N["WF-33"]
  M --> G["Scheduled velocity gates"]
  N --> I["Studio mixer inputs"]
  G --> I
  A["Clips and native instruments"] --> I
  I --> O["Inserts · sends · master"]
  O --> V["SPECTRASCOPE"]
  O --> W["Playback and WAV export"]
```

The [map model](../../packages/waterfall-core/extensions/map/model.ts) owns document edits, validation, routes, placement rules and history. A host can replace the desktop and keep the same map data. The [drawing surface](../../packages/waterfall-core/extensions/map/surface.ts) owns pointer capture. The [session](../../packages/waterfall-core/extensions/map/apps.ts) computes unit positions and the desktop schedules repaints while a piece is moving. Replaying a move never writes a second edit.

```mermaid
flowchart LR
  A["Atlas · Terrain · Connections"] --> D["Map document"]
  B["City Designer · Unit Designer"] --> D
  C["Movement"] --> R["Route planner"]
  R --> D
  D <--> H["Core document history"]
  D --> F["Map Files · JSON"]
  D --> S["Map surface"]
  P["Projection"] --> S
  S --> I["Desktop and PNG"]
```

### Supply a release

Run `npm run sdk:hosted` to build release inputs in `.cache/sdk/hosted/` from installed SDK packages outside the checkout. The production build generates `/examples/` and an `index.html` for each product. WaterfallMusic has its own route at `/products/waterfallmusic/`. For `@calculatorsimulator/sdk`, `@mapsimulator/sdk` and `@phosphor/sdk`, use the scope without `@` as the directory name. For example, Phosphor opens at `/examples/phosphor/`. The other routes are `controls`, `donut`, `duet`, `input`, `mixer`, `notes`, `video` and `waterfall`. The `examples/waterfallsim` directory contains the local example host builder. The root `build.mjs` builds the main site. Run `npm run test:pages` after building to check the published paths at desktop and phone widths. The hosted music page loads the site's audio resources on demand. The portable music page embeds those assets for offline playback. Never publish the temporary consumer directory, local file selections or a development server.

## Example gallery

### Installed desktop applications

| App | Desktop (1280 × 811) | Phone (360 × 780) |
| --- | --- | --- |
| WaterfallMusic | [PX-24M](sdk-examples/waterfallmusic-px24m.png) · [MIDI Mixer](sdk-examples/waterfallmusic-midi.png) · [Audio Mixer](sdk-examples/waterfallmusic-mixer.png) · [MIDI Effects](sdk-examples/waterfallmusic-midi-effects.png) · [KEYBINDINGZ](sdk-examples/waterfallmusic-controls.png) · [WaterfallScript](sdk-examples/waterfallmusic-script.png) | [Bottom transport](sdk-examples/waterfallmusic-phone.png) |
| Phosphor | [Flux spiral](sdk-examples/phosphor/desktop-after.jpg) · [Split geode](sdk-examples/phosphor/desktop-geode.jpg) · [Glass loom](sdk-examples/phosphor/desktop-loom.jpg) · [Double helix](sdk-examples/phosphor/desktop-helix.jpg) · [WaterfallScript](sdk-examples/phosphor/desktop-script.jpg) | [Light sculptor](sdk-examples/phosphor/phone-after.jpg) · [WaterfallScript](sdk-examples/phosphor/phone-script.jpg) · [Split geode](sdk-examples/phosphor/phone-geode.jpg) |
| MapSimulator | [Atlas](sdk-examples/mapsimulator-atlas.png) · [Unit Designer](sdk-examples/mapsimulator-units.png) · [Star chart](sdk-examples/mapsimulator-stars.png) | [Movement](sdk-examples/mapsimulator-phone.png) |

### Donut Simulator

[Build the desktop and headless example](../../examples/donut/README.md) or open the Donut Simulator card in the gallery.
Both versions of the opening scene show the same horn torus and the same waves. The original page keeps controls beside each plot.
The SDK example groups them into nine windows and leaves camera controls beside the surface.

| View | Original math-donuts | SDK example | Try next |
| --- | --- | --- | --- |
| Desktop 1360 × 820 | [Opening](sdk-examples/donut/desktop-before.jpg) | [Wave Lab](sdk-examples/donut/desktop-after.jpg) | [Ring to globe at 50%](sdk-examples/donut/desktop-morph.jpg) |
| Touch 320 × 720 | [Opening](sdk-examples/donut/phone-before.jpg) | [Wave Lab](sdk-examples/donut/phone-after.jpg) | [Three colored pins](sdk-examples/donut/phone-pins.jpg) |

### Core examples and installed host

Compare the first SDK previews with the current examples at the same
viewport size. Each capture includes the full page. The viewer shows its
gallery fallback. Signal desk starts with the camera off.

| App | Desktop (1152 × 768) | Phone (360 × 780) |
| --- | --- | --- |
| Duet desktop | [Mixer and EQ](sdk-examples/duet-desktop-after.png) · [Apps](sdk-examples/launcher-desktop-after.png) | [Mixer](sdk-examples/duet-phone-after.png) · [Apps](sdk-examples/launcher-phone-after.png) |
| Installed simulator | [Default Apps](sdk-examples/duet-default-menu.png) · [With tools](sdk-examples/duet-menu.png) · [Duet](sdk-examples/duet-hosted.png) | [Search](sdk-examples/duet-menu-phone.png) · [Signal desk](sdk-examples/duet-hosted-phone.png) |
| Duet with Core alone | [Preview](sdk-examples/mixer-desktop-before.png) · [Current](sdk-examples/mixer-desktop-after.png) | [Preview](sdk-examples/mixer-phone-before.png) · [Current](sdk-examples/mixer-phone-after.png) |
| Gradient Press | [Preview](sdk-examples/controls-desktop-before.png) · [Current](sdk-examples/controls-desktop-after.png) | [Preview](sdk-examples/controls-phone-before.png) · [Current](sdk-examples/controls-phone-after.png) |
| Daybook | [Preview](sdk-examples/notes-desktop-before.png) · [Current](sdk-examples/notes-desktop-after.png) | [Preview](sdk-examples/notes-phone-before.png) · [Current](sdk-examples/notes-phone-after.png) |
| Pad Check | [Preview](sdk-examples/input-desktop-before.png) · [Current](sdk-examples/input-desktop-after.png) | [Preview](sdk-examples/input-phone-before.png) · [Current](sdk-examples/input-phone-after.png) |
| Waterfall viewer | [Preview](sdk-examples/waterfall-desktop-before.png) · [Current](sdk-examples/waterfall-desktop-after.png) | [Preview](sdk-examples/waterfall-phone-before.png) · [Current](sdk-examples/waterfall-phone-after.png) |
| Signal desk | [Preview](sdk-examples/video-desktop-before.png) · [Current](sdk-examples/video-desktop-after.png) | [Preview](sdk-examples/video-phone-before.png) · [Current](sdk-examples/video-phone-after.png) |

The installed simulator captures use Chrome’s software WebGPU adapter.
The browser test pauses the scene and scales its canvas from a quarter
of the viewport width and height. It keeps the interface at full resolution.

## Enforcing packages/waterfall-core/public imports

1. The [syntax check](../../build/sdk-check.mjs) runs in `npm run check`,
   `npm run check:clean` and PR checks. It scans `packages/waterfall-core/src/`, `packages/waterfall-core/sdk/`
   and `examples/`, including unused and untracked files. Static imports,
   re-exports, lazy imports and types all count. Computed imports, CommonJS
   calls and path references fail. The check reads no Git history. The
   default is strict, even if a shortcut already exists on main.
2. The [host bundler](../../build/host.mjs) rejects relative code imports
   from the simulator, its libraries and every example folder during
   initial builds and watch rebuilds.
   Studio can load CSS, WGSL, JSON, WebP, SVG and binary data by file name.
   Example SDKs use package imports even for their own components. Thin
   launchers consume those same exports. No example may reach into the
   simulator, another example’s private code or node_modules by path.
   Examples may inspect their own Lit view. The syntax check rejects
   direct reads of another element's `shadowRoot` or `renderRoot`.
   Use typed Lit references and packages/waterfall-core/public editor methods instead. The
   `Desktop.open(id, ready)` callback allows a host to reveal a setting
   after mounting. Its `current()` guard prevents an older request from
   taking back focus.
3. The [Core packer](../../build/sdk.mjs) emits one JS file and declaration
   per entry. Sibling dependencies stay public, subject to the
   [dependency rules](../../build/sdk-boundary.mjs). A control cannot
   quietly bring along scene settings or a renderer.
4. The [Studio packer](../../build/sdk-studio.mjs) starts from the five
   product entry points. Every exported code module must be reachable.
   It rejects duplicate paths, wildcard exports and exports of the host or
   a second copy of Core. The [consumer](../../build/sdk-waterfallsim.mjs)
   installs the engine and example packages outside the checkout.
   It checks every installed export and rejects deep imports. TypeScript
   must see only the five product entry points, the example launchers,
   the host's Apps registration and files from installed dependencies.
5. The [PR workflow](../../.github/workflows/sdk.yml) runs the checks and
   the simulator test groups. It type-checks and lints the checkout,
   builds and tests the installed examples,
   type-checks the separate simulator project and boots it without WebGPU.
   The offline edition gets a separate software WebGPU smoke test.
   PR runners use two CPU workers per suite and up to four test files
   per process to release cached bundles sooner. To reproduce a run,
   use `CASCADE_TEST_WORKERS=2 CASCADE_TEST_BATCH_SIZE=4 node tests/parallel.mjs --cpu tests/studio-suites.mjs`.
   For World, use `CASCADE_TEST_BATCH_SIZE=1` and `tests/world-suites.mjs`.
   Set `CASCADE_TEST_SHARD=1/8` through `8/8` for Studio or `1/4` through
   `4/4` for World to reproduce one part. Leave it unset for all tests.
   Shards use the same two-lane plan even if a machine runs fewer or more
   workers. Use the same revision and batch size for every part of a suite.

For a diagnostic such as `../sim/settings`, use the suggested name
`@waterfallsim/studio/scene/settings`. To share a new Studio module, give
it a single explicit name in `packages/waterfall-core/src/package.json`, then import that name
in its caller. Keep local details inside the defining file. The checker
writes `.cache/sdk/architecture.json` with file and line diagnostics.

These checks enforce module boundaries. They do not sandbox running code.
Some Studio modules share services or register custom elements on import.
Real hardware, camera permission and physical controller checks are still
part of release qualification.

### Move a saved EQ between apps

Start from a single scene saved in WaterfallSim. These commands run in the
checkout and create new files. Substitute your scene for the sample.

```sh
node build/sdk-eq.mjs export tests/fixtures/mix-v1.json Falls setup.json
node build/sdk-eq.mjs apply tests/fixtures/mix-v1.json Master setup.json edited.json
```

The first command writes the authored Falls EQ as a portable setup. Another
app can load it with `readEQSetup`, edit it and save it with `writeEQSetup`.
The second command puts that setup on Master. Open `edited.json` in
WaterfallSim. This preserves other settings, routing and rack order. An
absent EQ stays out of the rack. The tool rejects A/B scenes, edits that
change inherited settings on other tracks and existing output paths.

## Original implementation plan

This section records the initial extraction order. For current APIs, install commands and test coverage, use the examples and gates above.

The sections below describe the original sequence and acceptance criteria.
The working previews above cover parts of multiple stages. Rebuilding the
development host proves the package boundary. Individual tools still need
separate checks for state isolation and independent use.

**First milestone.** Install a local package in a clean project outside this
checkout. Use a WaterfallSim control to edit the project's own parameter.
Then use the same package to load an edited EQ with no scene, window manager
or renderer. Change a shared implementation once and verify the change in
WaterfallSim and the independent project by upgrading the package.

## Delivery order

1. **Prove installation.** Start with change 1 only. Ship a local archive
   and a repeatable clean-install test before moving any folders.
2. **Prove reuse.** Complete changes 2 and 3. The notes editor exercises
   generic state. The EQ exercises real processing with a portable setup.
3. **Prove composition.** Finish 4 and 5, then the webcam mixer and mini DAW.
   Use the two-track session as the first substantial external application.
   Build the offscreen waterfall independently when graphics work is available.
4. **Open the toolkit.** Add discovery and assembly after the examples work.
   Verify upgrades from the previous archive and document one supported
   import at a time. A packages/waterfall-core/public package release is a separate milestone.

## Why start here

At 1.21.0 (31fa781fb), 110 of 112 registered editor entries reached
[scene settings](../../packages/waterfall-core/src/sim/settings.ts) and 107 reached the
[app registry](../../packages/waterfall-core/src/ui/apps.ts). Five more windows belong directly to
the shell. The standard EQ reached four project TypeScript files, its plot
14, and its editor 612. These are static import paths before tree shaking,
excluding lazy imports and third-party code. They measure coupling, not
download size.

Recompute those counts as the source changes. The enduring tests are what
each packages/waterfall-core/public import can reach, what it starts, and whether a second project
can use it without access to this repository.

## One implementation, several ways to use it

- **Plain imports.** A calculation, filter, model or field needs no application
  object. Keep DOM, graphics and audio dependencies specific to the entry.
- **Feature instances.** A feature can expose a definition, a runtime and an
  optional editor independently. Definitions describe stable property IDs,
  units, bounds, defaults, validation, required services and asset versions.
  Each runtime owns its state. Editors bind to an instance and release their
  subscriptions when closed. Processing can continue.
- **Application assembly.** The host selects modules, supplies the clock,
  input, storage, asset resolver and devices it uses, and decides which
  windows and commands to expose. An optional studio can assemble those
  modules from a saved project. Loading a project only selects installed
  modules. It cannot install or execute arbitrary packages.

Start with one locally installable package under `packages/waterfall-core/sdk/`, with
explicit ES module exports and declarations. Examples live in `examples/`.
Ship only the needed styles, shaders, worker entry points and assets alongside
their modules. No implicit startup, global shortcuts or media permission
prompts on import. Keep the current source locations until a boundary has a
test. When ownership moves, keep the old import path as a temporary re-export.
WaterfallSim and the SDK must resolve to the same implementation. Split
packages later when dependencies or release schedules require it.

## First batch of changes

Each numbered change should be reviewable and reversible on its own.
Merge the smallest working change, then update its callers before widening
the scope. Proposed paths name new work. Links point to existing code.

### 1. Establish the package boundary

- Add a separate SDK build and a temporary external consumer fixture. Begin
  by exporting [range](../../packages/waterfall-core/src/ui/range-field.ts) and
  [select](../../packages/waterfall-core/src/ui/select-field.ts) helpers through `./controls`.
  Declare Lit as a peer for these helpers. Leave the site build unchanged.
- Extend [standalone import checks](../../tests/standing-alone.test.mjs).
  Record direct and transitive imports, lazy edges, emitted declaration
  dependencies and asset sizes per entry. Fail on forbidden imports even
  if tree shaking happens to remove their output.
- Pack the SDK locally. Install the archive outside the workspace with only
  declared dependencies. Type-check and bundle a strict TypeScript consumer.
  Reject deep source imports, workspace aliases and paths back to the checkout.

Keep the SDK files independent of the product build.

| Path | Responsibility |
| --- | --- |
| `packages/waterfall-core/sdk/package.json` | Explicit exports, declarations, peer dependencies and included files |
| `packages/waterfall-core/sdk/controls.ts` | Named exports of the two existing helpers, no duplicate source |
| `build/sdk.mjs` | Emit JS, declarations and an import report into a clean staging directory |
| `examples/controls/` | A small host with its own data and no repository-relative imports |
| `tests/sdk-consumer.mjs` | Pack, install, compile, inspect imports and check the host in isolation |

**Pass when** two independent controls edit ordinary host data, the consumer
starts no simulator services, and its dependency graph excludes settings,
the dispatcher, Three.js, WebGPU and audio. A deliberately forbidden fixture
must fail the import check.

### 2. Share parameter definitions and document edits

- Build on [setting groups](../../packages/waterfall-core/src/sim/setting-group.ts). Extract typed
  parameter descriptions and validation. Separate a written value, a temporary
  preview and a live automated reading. Keep the legacy setting names in a
  Waterfall adapter. Demonstrate one existing field through this path.
- Extract the generic undo cursor, grouping and redo rules from
  [edit history](../../packages/waterfall-core/src/sim/edit-history.ts). Scene visits, preset recall,
  mix transitions and old session formats stay in their adapter. Inject
  persistence with a per-project namespace.
- Use stable document, instance and property IDs. Validate a whole edit before
  applying it. Define one gesture as one undo step. Cancel stale edits when
  focus moves to a different document or instance.

**Pass when** two text documents have independent histories. Typing groups,
undo, redo, editing after undo, close and reopen, and invalid imports work.
A failed import leaves text and history intact. Replaying older Waterfall
sessions still passes the existing history tests.

### 3. Package the first complete device

- Expose [standard EQ](../../packages/waterfall-core/src/sim/equalizer.ts) under `./audio/eq`.
  Keep the host's Web Audio context, input and output routing explicit.
  Keep the processor usable with no Lit dependency. Export the optional
  graph and editor separately.
- Use [EQ address translation](../../packages/waterfall-core/src/ui/eq-address.ts) inside WaterfallSim.
  Export a device setup with kind, schema version, implementation version
  and resolved authored values. Preserve both curves, disabled bands and
  bypass. Keep track IDs, monitoring, solo and live automation out of it.
- Add local export and import for a single EQ. Check the entire setup
  before replacing values. Keep rack position, routing and other devices
  intact. Loading a partial edit must be a separate operation.

**Pass when** an edited EQ from a strip can be reopened on Master and in
the clean consumer. Check all 21 output presets and 91 fields, including
compatibility with the original 89-field files. Validate actual offline
stereo renders at 32, 44.1 and 48 kHz
and compare against the original graph with the same signals. Closing an
editor or disposing one of two instances must leave the other audible.
A changed preset name must never alter the result.

Steps 2 and 3 can start independently after step 1. Integrate the EQ editor
after the shared edit contract is tested. The first package milestone needs
only the controls and processor. Keep graph and full editor work in
separate follow-ups so it cannot block a working processor.

## Next milestones

Use each example to prove a different dependency boundary. Keep the examples
small enough to run as package tests. Build the mini DAW after the smaller
examples work. Graphics and audio can advance independently.

| Milestone | Starts after | Deliverable | Acceptance check |
| --- | --- | --- | --- |
| 4. Workspace | 2 | Optional window host, local registry, inspector, project files and lazy editors | Two workspaces with unrelated controls coexist. Loading one inspector never loads every editor. |
| 5. Input | 2 | Keyboard and gamepad routing with host-defined targets | Bind a stick and button, unplug, refocus and reconnect. No stuck values or accidental commands while typing. |
| 6. Webcam effects | 1 and 5 | Video processor, optional controller panel and camera adapter | Process test frames and an explicitly enabled webcam without constructing a waterfall. |
| 7. Mini DAW | 3, 4 and 5 | Two-track audio editor with playback, mixing, automation and export | Save, reopen and render the same short arrangement with no scene or graphics engine. |
| 8. Waterfall | 1 | Simulation, live canvas, texture target and still capture | Render the same setup on the host clock. Closing one view leaves the other running. |
| 9. Catalog and assembly | 4 and two independently proven runtimes | Searchable catalog and saved combinations of installed parts | Recreate a tested example from data. Its player build omits unused editors and assets. |

### Workspace and input

Separate [app definitions](../../packages/waterfall-core/src/ui/app-definition.ts) from global
registration. Give each definition a loader for its own editor. Let the
host provide icons, bindings, service implementations and local storage.
Remove the chain from [studio window](../../packages/waterfall-core/src/ui/studio-window.ts) through
the instrument catalog to every app. Keep the existing Waterfall launcher
order, search results, field ownership, keyboard navigation and old links.

Split gamepad sampling in [devices](../../packages/waterfall-core/src/controls/devices.ts) from
the Waterfall command list in [bindings](../../packages/waterfall-core/src/controls/bindings.ts).
Map a physical input to a typed host command or parameter. Store mappings
by application and profile. Retain neutral rearming, dead zones and focus
release. A controller preview must never fire the assigned command.
Check with recorded input events and a physical controller.

**Small example.** Give the text editor a searchable notes list and a
revision timeline. As an optional exercise, reuse the collection and
filtering UI from Achievements for starred notes. Keep award rules, progress
and existing user data out of the notes app. Drop this extra exercise if
the tree and table controls already prove the same behavior.

### Webcam glitch mixer

Signal desk uses the existing pass with only its eleven dials. The next
checks need a local test pattern, a fixed clock and two known frames.
Define input and output textures, format, dimensions, color space and
device ownership. Use the existing [video pass](../../packages/waterfall-core/src/gpu/video-effects.ts)
for mosaic and feedback. Glitch & Bash also uses
[post processing](../../packages/waterfall-core/src/gpu/post.wgsl) and
[frame uniforms](../../packages/waterfall-core/src/gpu/frame/environment.ts). Extract the relevant
operations once for both callers. Feed the pass its own parameters and
frame history. Explicitly mark scene-only effects that require depth or masks.

Keep the opt-in webcam source and the Stop action. Check release of
camera tracks on stop or close.
No upload or recording is needed. Map the right stick to tear and RGB split,
a trigger to feedback and a button to bypass. Exercise camera refusal,
unsupported graphics, resize, pause, stream replacement and device loss.
Use the test pattern for repeatable comparisons against WaterfallSim.
Check that a new source never inherits a previous source's feedback frames.

### Mini DAW

Duet is the first working subset. It starts both clips together, exports
48 kHz stereo 16-bit PCM through the end of the longer clip and clips
peaks at full scale. Use the level controls to leave headroom. It holds
decoded clips in memory and saves individual EQ setups. Use short clips.
The broader milestone below adds a project format and arrangement controls.

Use two local audio clips, one shared transport, a loop range and two track
strips. Reuse the EQ, a second insert, meter, gain, pan, mute and solo.
Give each track a separate EQ instance. Allow one automation lane, a controller
binding and undoable edits. Audio time drives playback independently of UI
refresh. Keep the host's audio graph running when an editor is hidden.

Prove project restore, missing media recovery, bypass, tail handling, track
isolation and offline WAV export. Compare rendered samples to the same
routing in WaterfallSim. Test live playback separately. Defer multitrack
recording, third-party plug-in formats and a full arrangement editor.

### Waterfall display and rendering

Extract the scene loop shared by [Lab](../../packages/waterfall-core/src/lab.ts) and the
[offscreen gallery test](../../tests/gallery-native.mjs). Keep simulation
steps separate from [drawing](../../packages/waterfall-core/src/gpu/stage.ts) and
[photo capture](../../packages/waterfall-core/src/gpu/photo.ts). Supply materials, workers,
clock and target explicitly. Scope the [landscape cache](../../packages/waterfall-core/src/gpu/cache.ts)
to its owner or share it with a reference count.

Compare a fixed seed, settings, camera, resolution, warm-up and step sequence
on the same device. Set image tolerances from repeat runs on the baseline
before refactoring. Check paused capture, cancellation, resize, device loss
and resource cleanup. Provide a setup for a fresh start and a separate
snapshot for supported motion state. A texture can display a waterfall in
another app. Sharing terrain, depth and collisions is a later interface.

### Broader coverage

Track the remaining families in the catalog. Include terrain queries,
placement, simulation, weather, vegetation, camera paths, lighting, post
effects, sensors, modulation, scripting, instruments, recording and presets.
For each family identify its smallest useful import, optional runtime,
editor, assets, required host services and a consumer test. Expose useful
behavior without freezing internal buffers or global state as packages/waterfall-core/public API.

Graduate a module from experimental to supported when WaterfallSim and a
second application both use it, its package installs independently,
and a previous saved example still opens after an upgrade. Publish typed
examples, compatibility notes and the asset manifest with each supported
entry. Keep existing AGPL-3.0-only metadata. Check third-party notices and
redistribution terms for each asset pack before any packages/waterfall-core/public release.

## When to pause an extraction

If the clean consumer pulls in the site, locate the first import crossing
the boundary. Move that dependency behind a host interface or split out the
metadata. If the second app needs a different behavior, expose a setting or
an injected service. Keep the original path until both hosts agree. Avoid
copying a processor, shader or control into an example to get a passing test.

## Keeping the work current with main

Use `architecture/waterfall-sdk` as the integration branch. Keep it in a
dedicated worktree. The branch carries the plan and verified changes.
The release branch and deployment stay independent.

1. At the start of each work session, after a release lands and before
   integrating a change, use `gh` to verify the live main commit. Compare
   it with the local remote-tracking ref. Fetch missing commits through
   the configured GitHub CLI credentials. Record the exact main and SDK
   commits used for the comparison.
2. With a clean tree, check whether that main commit is already an ancestor
   of the SDK branch. If behind, merge main into the integration branch.
   Resolve overlaps in settings, app registration, build paths and tests
   against the new main behavior. Keep the sync separate from feature
   changes. Do not rewrite shared history.
3. Develop one numbered change at a time on a short branch from that
   integration point. Refresh it against the integration branch before
   combining it. Keep mechanical moves separate from behavior changes.
   Record dependencies when two changes need the same contract.
4. Re-run the affected WaterfallSim checks and every external consumer
   that uses the changed API. Record the combined commit, package version,
   tested paths and remaining limitations. If a change fails, leave it
   off the integration branch or revert that change alone. Keep main fixes.
5. Offer self-contained changes back to main in reviewable batches. Verify
   the accepted changes after the next sync. Avoid merging an entire
   accumulated redesign at the end. Pushing, opening reviews, publishing
   packages and releasing the site are separate decisions.

## What must stay working

Keep a passing baseline for each change on the same main revision. Preserve
old scene links, saves, preset IDs, controller profiles and edited presets.
Retain the existing [verification process](../GUIDE.md#verification) for
the combined application, including hosted and standalone builds.

| Change | Focused checks to extend |
| --- | --- |
| Exports and workspace | `standing-alone.test.mjs`, `app-definitions.test.mjs`, `window-controller.test.mjs` and clean external installs |
| Edits and persistence | `edit-history.test.mjs`, `edit-history-controller.test.mjs`, `history-store.test.mjs` and historical restores |
| Controllers | `bindings.test.mjs`, `input-dispatcher.test.mjs` and `bindings-device.mjs` |
| Audio | `audio-boundary.test.mjs`, EQ tests, routing and offline renders, followed by live transport checks |
| Video and render | `bash.test.mjs`, `video-filters.test.mjs`, `video-rack.test.mjs`, native paired frame and disposal checks |

Measure startup, memory, bundle changes, frame times and audio timing against
the current baseline where applicable. Investigate regressions before adding
another feature. Keep a release usable even if the SDK work pauses for weeks.
