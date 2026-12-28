# Building applications with WaterfallSim libraries

## Local SDK preview

Run these commands from the checkout after installing the project dependencies.
The SDK builds independently of the site release process.

| Command | Result |
| --- | --- |
| `npm run check:sdk` | Fail on new private dependencies and write the full inventory to `.cache/sdk/architecture.json` |
| `npm run check:sdk -- --strict` | Treat every remaining private dependency in the inventory as a failure |
| `npm run sdk:pack` | Local `@waterfallsim/sdk` archive and import report in `.cache/sdk/` |
| `npm run test:sdk` | Unit tests, clean archive installs, strict TypeScript consumer builds and standalone examples in `.cache/sdk/` |
| `npm run test:sdk:browser` | Fresh installs, desktop and touch checks in Chrome, and stereo comparisons using offline audio |
| `npm run sdk:studio` | Optional Studio archive and host imports in `.cache/sdk/` |
| `npm run test:sdk:studio` | Rebuild the actual development host and two small graphics apps from installed archives |
| `npm run test:sdk:studio -- --keep --check --browser` | Keep the external project, run its strict type check and exercise offline startup in Chrome with WebGPU disabled |

The [package guide](../../packages/sdk/README.md) shows how to use the
controls, DOM helpers, parameters, document history, input and standard EQ.
The build copies the small host apps into separate projects and installs
the SDK archive. Only UI templates need the additional Lit peer.

- [Gradient Press](../../examples/controls/main.ts) edits CSS gradients with
  six original controls and a host-defined dial bank. Open `controls.html`.
- [Daybook](../../examples/notes/main.ts) keeps three independent documents
  with local autosave, a revision slider and JSON backups. Open `notes.html`.
- [Pad Check](../../examples/input/main.ts) shows the physical reading
  beside the values the host receives. Open `input.html` and step through
  a connection, neutral position, diagonal and disconnect. Try the arrow
  keys or choose Use gamepad.
- [Duet](../../examples/mixer/main.ts) combines five imports. Open
  `mixer.html`, put one local clip on each track, select an EQ preset and
  change the trim. Each track has its own undo history, response graph,
  mute and saved EQ. Export WAV uses the same connections as playback.

Open the generated HTML files directly, including offline.
These development archives are for local installation. No registry
release or stable compatibility guarantee is implied.

## WaterfallSim as an SDK consumer

Run `npm run test:sdk:studio -- --keep` and change to the printed directory.
Run `npm run check` for strict typing and `npm run build` to rebuild it.
Serve `local/` on localhost, for example with
`python3 -m http.server 5174 --bind 127.0.0.1 --directory local`.

- `index.html` runs the real development shell. The consumer owns the
  [shell](../../src/main.ts), two startup scripts, terrain and designer
  worker entry points, page, branding and static media. The same
  [host build settings](../../build/host.mjs) drive local development.
- `waterfall.html` uses [a single canvas](../../examples/waterfall/main.ts)
  and the Studio runtime. The runtime still uses shared caches and browser
  storage. Use one per page.
- `video.html` uses [Signal desk](../../examples/video/main.ts). Start a
  test pattern, change Mosaic and Feedback, then optionally enable a
  camera. Stop releases the stream. No microphone is requested. Its bundle
  excludes the scene settings, runtime and editor modules.

The host imports only declared SDK entries, Lit and Three.js. The optional
[Studio package](../../packages/studio/README.md) exposes typed modules
for bundlers, including `@waterfallsim/studio/runtime`, rendering passes,
scene logic, controller routing and editors. The [export map](../../src/package.json)
lists the source entry points. The archive adds the style plugin and asset
types. UI imports can register elements. The Studio archive is large because
it includes the assets for all exported features. Bundlers can select a
smaller graph. Editors can still depend on shared scene and window services.

Studio owns its internal relative imports. Calls into the small core package
use the same seven public paths as outside projects. The checkout resolves
those names to source during development. The external build has no aliases,
symlinks to project sources or root TypeScript configuration. It uses npm ci
against the two archives and the project's locked third-party dependencies.

[Boundary tests](../../tests/sdk-studio.test.mjs) check host imports,
including type references and lazy imports, detect core bypasses and
prevent a Studio module from importing the host. The packaging step walks
the dependencies behind the export map and excludes every host entry point.
The [consumer build](../../examples/waterfallsim/build.mjs) checks actual
bundle inputs and outputs. Browser checks exercise startup without hardware.
Hardware rendering, live camera behavior, production compression and the
offline distribution require separate verification.

## Keep new code on public interfaces

`npm run check` runs the [import audit](../../build/sdk-check.mjs) before
TypeScript. The audit scans source files in `src/`, `packages/sdk/` and
`examples/`, including untracked files and files outside the current bundle.
It reads TypeScript syntax so re-exports, type references, side effects and
lazy imports are visible before bundling.

- **Always fail** if a product entry point reaches private source, a consumer
  reaches into Core, a Core module crosses its declared dependency list, or
  an example reaches outside its own app through a relative import. The
  simulation cannot load UI or renderer code directly. Computed imports,
  path references and CommonJS calls also fail.
- **Fail on new uses** of private paths to public Studio modules or private
  imports across source layers. A layer is a top-level directory under
  `src/`, such as `sim`, `ui` or `gpu`. A private helper within one layer
  may stay private. The comparison matches caller, resolved module and
  type-only or runtime use against the base commit. Moving a dependency
  to a different file or turning a type into a runtime import needs review.
  Replacing a runtime dependency with a type is allowed.
- **Fix a failure** by using the suggested package import. For example,
  replace `../sim/settings` with `@waterfallsim/studio/scene/settings`.
  If no public export exists, keep the helper in its layer or design a
  narrow interface for the caller. The JSON report contains paths, lines,
  import kinds and available replacements. A strict run intentionally
  fails while any of these private imports remain.

Local comparisons use the merge base of HEAD and `origin/main`, falling
back to HEAD if the tracking branch is absent. Use
`npm run check:sdk -- --base <commit>` for a specific Git revision.
Without a Git checkout only the permanent rules run. An explicit missing
revision fails. No command updates a baseline file.

The [PR workflow](../../.github/workflows/sdk.yml) compares the proposed
merge with the exact GitHub base commit. It also tests the boundary rules,
installs the Core archive in clean projects and builds and type-checks the
simulator and graphics examples from installed packages. This check has
read-only repository permissions. Branch protection is a separate setting.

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

## Implementation plan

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
   import at a time. A public package release is a separate milestone.

## Why start here

At 1.21.0 (31fa781fb), 110 of 112 registered editor entries reached
[scene settings](../../src/sim/settings.ts) and 107 reached the
[app registry](../../src/ui/apps.ts). Five more windows belong directly to
the shell. The standard EQ reached four project TypeScript files, its plot
14, and its editor 612. These are static import paths before tree shaking,
excluding lazy imports and third-party code. They measure coupling, not
download size.

Recompute those counts as the source changes. The enduring tests are what
each public import can reach, what it starts, and whether a second project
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

Start with one locally installable package under `packages/sdk/`, with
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
  by exporting [range](../../src/ui/range-field.ts) and
  [select](../../src/ui/select-field.ts) helpers through `./controls`.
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
| `packages/sdk/package.json` | Explicit exports, declarations, peer dependencies and included files |
| `packages/sdk/controls.ts` | Named exports of the two existing helpers, no duplicate source |
| `build/sdk.mjs` | Emit JS, declarations and an import report into a clean staging directory |
| `examples/controls/` | A small host with its own data and no repository-relative imports |
| `tests/sdk-consumer.mjs` | Pack, install, compile, inspect imports and check the host in isolation |

**Pass when** two independent controls edit ordinary host data, the consumer
starts no simulator services, and its dependency graph excludes settings,
the dispatcher, Three.js, WebGPU and audio. A deliberately forbidden fixture
must fail the import check.

### 2. Share parameter definitions and document edits

- Build on [setting groups](../../src/sim/setting-group.ts). Extract typed
  parameter descriptions and validation. Separate a written value, a temporary
  preview and a live automated reading. Keep the legacy setting names in a
  Waterfall adapter. Demonstrate one existing field through this path.
- Extract the generic undo cursor, grouping and redo rules from
  [edit history](../../src/sim/edit-history.ts). Scene visits, preset recall,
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

- Expose [standard EQ](../../src/sim/equalizer.ts) under `./audio/eq`.
  Keep the host's Web Audio context, input and output routing explicit.
  Keep the processor usable with no Lit dependency. Export the optional
  graph and editor separately.
- Use [EQ address translation](../../src/ui/eq-address.ts) inside WaterfallSim.
  Export a device setup with kind, schema version, implementation version
  and resolved authored values. Preserve both curves, disabled bands and
  bypass. Keep track IDs, monitoring, solo and live automation out of it.
- Add local export and import for a single EQ. Check the entire setup
  before replacing values. Keep rack position, routing and other devices
  intact. Loading a partial edit must be a separate operation.

**Pass when** an edited EQ from a strip can be reopened on Master and in
the clean consumer. Check the 16 output presets and 89 fields from the
baseline, validate actual offline stereo renders at 32, 44.1 and 48 kHz,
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

Separate [app definitions](../../src/ui/app-definition.ts) from global
registration. Give each definition a loader for its own editor. Let the
host provide icons, bindings, service implementations and local storage.
Remove the chain from [studio window](../../src/ui/studio-window.ts) through
the instrument catalog to every app. Keep the existing Waterfall launcher
order, search results, field ownership, keyboard navigation and old links.

Split gamepad sampling in [devices](../../src/controls/devices.ts) from
the Waterfall command list in [bindings](../../src/controls/bindings.ts).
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
device ownership. Use the existing [video pass](../../src/gpu/video-effects.ts)
for mosaic and feedback. Glitch & Bash also uses
[post processing](../../src/gpu/post.wgsl) and
[frame uniforms](../../src/gpu/frame/environment.ts). Extract the relevant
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

Extract the scene loop shared by [Lab](../../src/lab.ts) and the
[offscreen gallery test](../../tests/gallery-native.mjs). Keep simulation
steps separate from [drawing](../../src/gpu/stage.ts) and
[photo capture](../../src/gpu/photo.ts). Supply materials, workers,
clock and target explicitly. Scope the [landscape cache](../../src/gpu/cache.ts)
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
behavior without freezing internal buffers or global state as public API.

Graduate a module from experimental to supported when WaterfallSim and a
second application both use it, its package installs independently,
and a previous saved example still opens after an upgrade. Publish typed
examples, compatibility notes and the asset manifest with each supported
entry. Keep existing AGPL-3.0-only metadata. Check third-party notices and
redistribution terms for each asset pack before any public release.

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
