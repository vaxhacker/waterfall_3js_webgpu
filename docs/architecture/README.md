# WaterfallSim architecture

[WaterfallSuite architecture and migration](WATERFALLSUITE.md) covers both products and the public WaterfallCore SDK.

**The workings** · *A stone walks into a pool. Four clocks disagree about when it happened.*

[![The scene toolbar and tools around the sunlit pool in Hidden Sanctuary](../postcards/pool.webp)](https://thewaterfall.co/#p=cwmo43)

[Open Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) · [Full size](../postcards/pool.webp)

Trace the bounce from the pointer to the wave grid below. If the splash lines up but the music drifts, skip to the clock table.

[lab.ts](../../packages/waterfall-core/src/lab.ts) · [dynamics.ts](../../packages/waterfall-core/src/sim/dynamics.ts) · [solver.ts](../../packages/waterfall-core/src/gpu/solver.ts)

[↑ docs](../README.md) · [Postcards](../postcards/README.md) · [WaterfallSim](../../README.md)

[Version](../../package.json) · [One frame](#one-frame) · [Changing scenes](#changing-scenes) · [Controls and tours](#controls-and-tours) · [Saved work](#saved-work) · [Sound and sidechain](#sound-and-sidechain)

Next: [add a feature](EXTENDING.md) · [what to improve, and which parts could be libraries](LIBRARIES.md)

See the [architecture roadmap](ROADMAP.md) for review order and acceptance checks.
The [SDK guide](SDK-PLAN.md) covers reuse in other applications and the checks for each stage.

Use public imports when one simulator module needs another. For example,
import `preset` from `@waterfallsim/studio/scene/settings` and `rangeField`
from `@waterfallsim/sdk/controls`. This includes types, lazy loading and
neighbors in the same directory. The [Core map](../../packages/waterfall-core/sdk/package.json)
and [Studio map](../../packages/waterfall-core/src/package.json) list the names available to any app.
Run `npm run check:sdk` to check every file, including work outside the live bundle.

## Application layers

![The shell uses the interface, the renderer and the simulation. Interface and renderer both import the simulation, which imports neither.](layers.svg)

- **[Audio processing](../../packages/waterfall-core/src/audio/README.md)** holds reusable microphone DSP. The simulation and interface can both use it.
- **[Simulation](../../packages/waterfall-core/src/sim)** holds the settings, the water, the audio engine, tours and saves. It never imports the interface or renderer, so all of it except sound and capture runs in plain Node. Most tests use that.
- **[Renderer](../../packages/waterfall-core/src/gpu)** draws one scene with WebGPU. It reads settings and simulation state and never changes a setting. One file, [pool-monitor.ts](../../packages/waterfall-core/src/gpu/pool-monitor.ts), borrows a drawing helper from the interface.
- **[Interface](../../packages/waterfall-core/src/ui)** is Lit elements: typed properties in, events out. Eight imports reach into the renderer, for monitors and object shapes.
- **The shell** is [launch.ts](../../packages/waterfall-core/src/launch.ts) (windows, keys, tours, A/B, links) and [lab.ts](../../packages/waterfall-core/src/lab.ts) (device, frame loop, tools, capture).

## Who owns a scene

![The Lit shell owns Lab. Lab coordinates audio, input and a Stage. Each Stage has its own camera, simulation and renderer.](ownership.svg)

[The page](../../packages/waterfall-core/simulation/page.html) hosts `<cascade-lab>`. In [`firstUpdated`](../../packages/waterfall-core/src/launch.ts), Lit connects the canvas and hooks up the controls. The shell restores a session or reads the URL before [`Lab.start`](../../packages/waterfall-core/src/lab.ts) loads materials and scans, then schedules `animate`. On the hosted desktop page, [opening.ts](../../packages/waterfall-core/src/opening.ts) has already asked for WebGPU and started the landscape worker, and [first-pipelines.ts](../../packages/waterfall-core/src/first-pipelines.ts) is compiling the main passes.

A [`Stage`](../../packages/waterfall-core/src/gpu/stage.ts) keeps a [Three.js camera](../../packages/waterfall-core/src/sim/camera.ts), physics clock and wave buffers together. During a morph, two stages run at once. The arriving stage keeps its motion when it takes over.

| Owner | Owns | Lives until |
| --- | --- | --- |
| `Lab` | WebGPU device, materials, `Stage`, `FallsAudio`, `Sidechain`, previews | the page closes. Device resources are replaced after a loss |
| `Stage` | one camera, simulation and renderer, and an incoming set during a blend | the blend swaps them |
| [`Renderer`](../../packages/waterfall-core/src/gpu/renderer.ts) | its buffers, shadow map, wave grid and display-size images | its stage ends |
| [`RenderAssets`](../../packages/waterfall-core/src/gpu/render-assets.ts) | pipelines, fallback textures, scans and meshes shared by related views | the last renderer lets go |
| [`landscapes`](../../packages/waterfall-core/src/gpu/cache.ts) | finished ground meshes and one [worker](../../packages/waterfall-core/src/gpu/landscape-worker.ts). There is one for the whole page | the page closes |

On device loss, Lab retires the old GPU resources and tries to attach the live stages to a replacement device. The camera, CPU simulation and both sides of a paused mix survive. A late fence from the old device cannot publish a frame. If recovery runs out of attempts, the page offers a reload.

## One frame

![Simulation ticks produce impacts. WaveGrid dispatches the compute shader and the pool reads its latest grid alongside scene color and depth. Overlays and post-processing follow.](frame.svg)

Press **4** and drag across the pool. [`Lab.up`](../../packages/waterfall-core/src/lab.ts) launches a stone with [`Simulation.skip`](../../packages/waterfall-core/src/sim/dynamics.ts). Follow a bounce through `Lab.animate`.

1. [`advanceLive`](../../packages/waterfall-core/src/sim/modulation.ts) advances the control clock. `Simulation.advance` scales elapsed time by `timeScale` and runs zero or more 1/120-second ticks. On a successful bounce, `skipSpray` queues pool impacts.
2. `Stage.draw` calls [`Renderer.render`](../../packages/waterfall-core/src/gpu/renderer.ts). [`WaveGrid.advance`](../../packages/waterfall-core/src/gpu/solver.ts) uploads those impacts once. [`integrate`](../../packages/waterfall-core/src/gpu/waves.wgsl) alternates two buffers across substeps, applying the impacts on the first.
3. The renderer draws the [falling sheet](../../packages/waterfall-core/src/gpu/falls.wgsl) into the scene. The [pool](../../packages/waterfall-core/src/gpu/pool.wgsl) samples scene color and depth for refraction. Drawing spray afterward keeps it visible at the waterline. [`finish`](../../packages/waterfall-core/src/gpu/post.wgsl) grades the image before any optional display filter.

4. At lower [render scales](../../packages/waterfall-core/src/sim/device-budget.ts), a single [spatial display pass](../../packages/waterfall-core/src/gpu/reconstruction.ts) follows the final blend. The [shader](../../packages/waterfall-core/src/gpu/reconstruction.wgsl) gathers twelve samples per output pixel. Native frames skip the pass.

The `Globals` declaration in [common.wgsl](../../packages/waterfall-core/src/gpu/common.wgsl) determines the [offsets and size](../../packages/waterfall-core/src/gpu/frame/globals.ts) used by cameras, monitors and local reflections. The [frame writer](../../packages/waterfall-core/src/gpu/frame/writer.ts) checks the start of each named row or block, then the end of the frame. See [adding a shader number](EXTENDING.md#a-number-for-a-shader) and the [upload tests](../../tests/frame-room.test.mjs).

Follow a pixel through the [WebGPU code](WEBGPU.md) for shader families, pipeline variants and compiler checks.

### Which clock

| Clock | Runs on | Drives |
| --- | --- | --- |
| `sim.time` | scene time, scaled by Time scale | water, objects, waves |
| `sim.signalTime` | real time while playing, never slowed | LFOs, envelopes, the detector |
| `AudioContext.currentTime` | the sound card | notes and sound ramps |
| `camera.clock` | display time | camera paths |

A frame counts at most 0.1 s, so after a stall the first two fall behind the sound. An LFO set to the tempo of the drums can then be out of step with them. Score lanes follow the sound card and stay together.

## Changing scenes

[Render priority](../../packages/waterfall-core/src/sim/render-priority.ts) orders shader requests for startup, incoming scenes and paced background work. Submit the falling sheet first, then water and spray, terrain and light, scenery, and final effects. Independent desktop jobs can compile together. The driver controls completion order. A phone keeps one compilation at a time. Draw order and the list of required materials stay the same.

During a blend or a prediction the renderer spaces out requests so the browser can keep presenting frames. A direct selection can start a queued material immediately. The pipeline cache keeps the original promise for everyone waiting on it. Jobs already submitted continue. A cache hit creates no new work.

Presets are data. The catalog resolves authored layers and supplies the category for a default theme. Only a gallery card uses its optional `previewAt` time. When an edited scene opens, its settings and clocks own the picture. The engine can use a title or index to identify a selection in a diagnostic. It must never use that identity to choose physics, rendering, sound, controller behavior, shader variants or cache policy.

With the same resolved settings, state, input and device, a renamed copy and a custom scene must behave like the original. Different cache contents and preparation opportunities can still change the wait. [The neutrality tests](../../tests/preset-neutrality.test.mjs) compare catalog copies and check the commands and uniforms sent to the renderer.

The ground takes long enough to build that it must be ready before it is drawn. See [Bank placement](banks/README.md) for how stone, buildings and planting share space while the landscape is built.

- [`fieldKey`](../../packages/waterfall-core/src/gpu/field.ts) names a landscape. Equal keys mean equal meshes, and the cache, the worker and the previews all go by it.
- `landscapes.request` builds one ahead in the worker, for cuts, edits, tours and previews alike. If the worker fails, the page builds the mesh itself and that change stutters.
- **A cut** holds the last picture and the physics in `Lab.prepareSwitch` until the ground and its effects are ready.
- **An edit** that changes the ground keeps drawing the last settings that have one.
- **A tour** builds the next stage during the hold (`Stage.prepare`), then blends and swaps.
- **An A/B mix** keeps both stages, and `Stage.scrub` swaps their roles past the middle.

Expensive looks compile when first needed. [`Looks`](../../packages/waterfall-core/src/gpu/looks.ts) keeps the old look on screen until the new one is ready.

Neighboring scenes can already have a mesh when you press Next. A distant picker result may need a fresh one. On eligible desktops, hovering a card or leaving one search match for 120 ms starts preparing that cut. While the mesh builds, the renderer can prepare the extra passes for water striking rock. The picture sensor also starts its sampler asynchronously.

When a manual switch waits a second, look for **Scene load pending** in the console. **Scene load** reports switches taking at least 250 ms. Compare the source and the terrain state first. Resident means the renderer can reuse the current mesh, cached means the worker has already built it, and requested means it needs to be fetched from the worker. All times start at selection. Terrain and primary effects can overlap. A gap from those milestones to `preparedMs` includes terrain-dependent effects and camera preparation. The gap to `submittedMs` covers first-frame preparation. `firstFrameMs` ends when queued GPU work finishes. The display can present that frame later.

## Controls and tours

[Configuration ownership](CONFIGURATION.md) traces scene edits, local workspace preferences and tour documents from Lit controls to storage and playback.

![A slider edit and a timed tour can each update Lab.settings. Scene saves use these base values. LFOs and the detector shape Lab.live for playback.](settings.svg)

[`Devices`](../../packages/waterfall-core/src/controls/devices.ts) reads ordinary buttons and sticks. The optional [DualSense connection](../CONTROLLERS.md#dualsense) retains only the latest full sensor report. Once per frame, [`SenseController`](../../packages/waterfall-core/src/controls/sense-controller.ts) adds motion to the current camera or pilot input, sends touch and pressure to the water tools and combines effect gestures with the existing Hold routes in `ControlFrame`. Playback stores those temporary offsets for the session. Camera angles belong to the shot, while device preferences belong to the browser.

In the other direction, [`SenseFeedback`](../../packages/waterfall-core/src/controls/sense-feedback.ts) reads stone contacts from the sidechain, the existing picture sensor for color, and the current and camera for resistance. With only the light bar listening, color sampling runs at most once per 300 ms. [`DualSenseTriggers`](../../packages/waterfall-core/src/controls/dualsense.ts) owns the USB and Bluetooth packets and keeps at most one pending output. The simulation and renderer have no device handles.

Move **Flow rate** in [Explorer](../../packages/waterfall-core/src/ui/settings-explorer.ts). [`FlowSlider`](../../packages/waterfall-core/src/ui/fields.ts) emits a composed `tune` event. [`CascadeLab.change`](../../packages/waterfall-core/src/launch.ts) applies [recipe and macro edits](../../packages/waterfall-core/src/sim/recipe.ts), then `retuneEdit` in [modulation.ts](../../packages/waterfall-core/src/sim/modulation.ts) preserves oscillator phase. In A/B mode the edit goes to the [active endpoint](../../packages/waterfall-core/src/sim/crossfader.ts).

The optional [USB haptic output](../../packages/waterfall-core/src/controls/dualsense-haptics.ts) shares the normal feedback events and the existing audio device chooser. It opens a dedicated Web Audio destination only on request. That lets the listener keep a different device for the mix and excludes actuator signals from capture. A missing, changed or incompatible output falls back to HID vibration. The app never saves the device ID.

- **Listener controls** enter through [`applyListener`](../../packages/waterfall-core/src/launch.ts). [Master volume and display settings](../../packages/waterfall-core/src/sim/listener-controls.ts) can change during a wait, a tour or a manual transition. They do not take over the scene, advance a clock or stop a fader. A command that also edits an instrument follows the scene edit path.
- **Playback** uses `liveSettings` to sample routes before applying [ice and liquid mixing](../../packages/waterfall-core/src/sim/environment.ts). Keep edits on the base settings so a moving slider retains its starting value.
- **Tours** run through `advanceTour` before physics. [`TourPlayer`](../../packages/waterfall-core/src/sim/tours.ts) times the hold. [`SlideTrack`](../../packages/waterfall-core/src/sim/slides.ts) supplies the same transition frame to graphics and sound.
- **Sharing** uses [`sceneJSON`](../../packages/waterfall-core/src/sim/config.ts) for settings, camera and CPU state. [Custom scene links](../../packages/waterfall-core/src/sim/share.ts) store changes against a preset and omit ordinary thrown bodies. Files and links both rebuild the GPU grid. [Shared documents](../../packages/waterfall-core/src/sim/shared-document.ts) add an optional title, maker or pack around the same scene and tour formats, and check all of it on the way in. [Gists](../../packages/waterfall-core/src/sim/gist.ts) are read from two GitHub hosts at addresses built from a checked ID. The [`<scene-sharing>`](../../packages/waterfall-core/src/ui/scene-sharing.ts) window previews them before anything changes.

Settings come in two kinds of object, and mixing them up is the easiest way to lose a value:

| Kind | Made by | Rule |
| --- | --- | --- |
| Full copy | `preset`, `copySettings` in [settings.ts](../../packages/waterfall-core/src/sim/settings.ts) | Safe to keep, save and send to a worker |
| Frame | `draftFrame` in the same file | Holds only what changed, over the scene below it. Never spread it. Use `materializeFrame` first |

[`EditHistory`](../../packages/waterfall-core/src/sim/edit-history.ts) keeps the differences between edits. It compares the scene after each update, so an edit does not have to report itself. While A/B is on, write to the active side. `Lab.settings` is only the blend and is replaced on the next frame.

The master fader is shared. Record the gesture explicitly on both A/B timelines, including an endpoint already at the requested level. Undo follows the pair only while neither side has intervening work. During a morph or tour, volume gestures have a temporary Undo history so the transport can keep running. Cancelling A/B restores the original instruments and keeps listener changes. Display updates preserve the volume of a scene still playing during a load. A private checkpoint remembers a deliberate master change even with sound off. Saved scenes and links still use `audioLevel`.

For incoming URLs, [`readLink`](../../packages/waterfall-core/src/launch.ts) sends `#p=` and `#scene=` through `Lab.applyScene`. Tour links (`#t=` and `#tour=`) go to `openTour`, which starts at the first scene. `playTour` flows in from the scene on screen.

### Editing a moving control

A loaded visit is the lifetime of an edit. Two visits can have the same scene name and every setting in common. Undo can replace the settings object in a single visit. Use the token from [LoadedScenes](../../packages/waterfall-core/src/ui/loaded-scenes.ts) in a standalone editor, the mixer and embedded controls. Put app capabilities in the [app definition](../../packages/waterfall-core/src/ui/app-definition.ts).

- For a jump from search, [revealInstrument](../../packages/waterfall-core/src/ui/instrument-jump.ts) finds the registered element. Ordinary controls use the shared search. A custom face can implement `reveal(field)` and return a hint, true for success or false to keep searching. Set `revealFocus` when the page depends on a switch that unlocks the requested field.
- Use [SettingsPanel.slider](../../packages/waterfall-core/src/ui/fields.ts) for a range or dial. Its saved number is the origin for edits. The separate live reading can move with A–D, the detector, a score or a macro. Playback can still apply further pitch or material transforms.
- A drawn [ScenePart](../../packages/waterfall-core/src/ui/scene-part.ts) uses the same hand priority as a native range. Start each axis when touched. A pointer and its matching release, or an arrow and its matching keyup, define the hold. The shared lamp follows the hold signal and clears on detach. Do not disable, delete or rewrite the scene’s routes to implement manual control.
- An A/B deck owns its hand and its routes. Sample a blended or temporary frame against its source deck with [sameControls](../../packages/waterfall-core/src/sim/modulation.ts). A deck swap changes its label, while reloading the same preset creates a fresh visit. A tour may deliberately carry a held setting across cues.
- Sound sources take their slot from the window or mixer. Nested effects get a [RackConnection](../../packages/waterfall-core/src/ui/rack-audio.ts) from the closest audio panel. It follows bank changes without remounting. Use [FallsAudio.forSlot](../../packages/waterfall-core/src/sim/sound.ts) for notes, grain holds, voice readings and channel meters. [SoundMixer](../../packages/waterfall-core/src/sim/sound-morph.ts) resolves the physical deck at use time. A replacement slot waits for its own voice. Score followers pass their settings to the clock so each deck follows its own notes. Unscoped transport readings follow the louder deck and Master meters read the combined output.
- [SceneGesture](../../packages/waterfall-core/src/ui/scene-gesture.ts) retires stale inputs without writing into a replacement scene. On a genuine local Cancel restore only the touched saved fields. [SceneUndo](../../packages/waterfall-core/src/ui/scene-undo.ts) checks both the visit and the edited fields. Keep the rest of the editor mounted so focus and view preferences survive.
- For local Undo, [EditLinks](../../packages/waterfall-core/src/sim/edit-links.ts) keeps the effects of an Octopus or macro edit alongside the direct fields. Use the same instance for an entire drag. Call `record` with the saved settings and each direct change. Check `current` when the owner returns the new settings and before restoring. Use `include` to restore the original arms and pivots in the same edit. An arm that stayed still under another hand needs its pivot restored without a write to its dial.
- If a control rolls back on loss of window focus, pass its cancellation handler as the third argument to `SceneGesture.capture` or `watch`. The second argument retires the hand without a write after a scene change. Both run through the same listener, so a stale rollback cannot win a race with a scene cut.
- [Arrival levels](../../packages/waterfall-core/src/sim/arrival.ts) track why a level was set. A mixer switch can park a balance, a preset can choose a measured level and a hand can take ownership at the same number. The [history controller](../../packages/waterfall-core/src/ui/edit-history-controller.ts) keeps those decisions with the current step and branch for each deck. Restoring a saved file starts a new visit. This editing memory stays out of the saved format.
- Resolve an asynchronous action, such as a material sample, against its originating editor and visit. Drop it if either disappeared. Store automatic and manual levels with the visit and carry that memory through same-visit history recovery.

### Linking settings with Octopus

[Octopus](../../packages/waterfall-core/src/sim/octopus.ts) stores one input and up to eight destinations in the scene. Try linking Mist density and Crosswind, then reverse the Crosswind range. Choosing Flow rate as input makes every editor of Flow rate drive both destinations. Changing the input or adding an arm preserves the current values.

- [ParameterPicker](../../packages/waterfall-core/src/ui/parameter-picker.ts) and [MacroAssignment](../../packages/waterfall-core/src/ui/macro-target.ts) serve both Macros and Octopus. Editors submit ordinary scene edits. Closing the window leaves the links active.
- A saved input edit moves the linked settings in the same history entry. A manual destination edit becomes the pivot for future moves. An explicitly supplied destination wins when a recipe names both.
- The [route plan](../../packages/waterfall-core/src/sim/route-plan.ts) orders clocks, macro faders, drum and grain controls, arms and their followers. The [control sampler](../../packages/waterfall-core/src/sim/modulation.ts) resolves the input once. It writes arm values into a temporary frame, then applies each destination’s own routes. A held input or destination takes priority. The scene keeps its saved numbers. A picture sensor cannot reach a restricted score setting through an arm.
- The listener's master volume stays outside both ends of Octopus. Targets also exclude the input, another macro, upstream LFO clocks and settings that rebuild the landscape. The existing mapping validator and interpolation rules cover ranges, curves, steps and direction. Older files open with an unconnected dial at 50%.
- On a rock slide the lip width determines the shape of the rock. Automatic playback and tour stops keep that width fixed, whether it drives the other arms or receives one. Explicit edits can still resize the falls.
- When a score drives an arm that changes that same score, the return path reads the written pattern once. Downstream followers hear the played pattern. Each deck supplies its own clock. On a late frame, the sampler reads recent scheduled beats across tempo changes and estimates older ticks from the current tempo. A held arm stays with its deck across a swap and releases independently of the input.
- [Landscape preparation](../../packages/waterfall-core/src/gpu/landscape-worker.ts) passes the resolved macro assignments to the worker. This keeps the worker aware of moving branches and vines without loading the scene recipe library.

## Saved work

`restoreScene` in [config.ts](../../packages/waterfall-core/src/sim/config.ts) checks a whole file before it changes anything. One number out of range refuses the file, so whatever the simulation can reach has to fit the reader's limits.

People have links, files and tours from every earlier version. They rely on this:

| Keep | Because |
| --- | --- |
| Preset and tour names | Everything finds a scene by name, and short links are a hash of it. A rename needs `renamedScenes` in config.ts, or `previousTourCodes` in [share.ts](../../packages/waterfall-core/src/sim/share.ts). A scene that is taken out needs `removedScenes`, and its settings in [removed-scenes.json](../../packages/waterfall-core/src/sim/removed-scenes.json) for the edited copies people made. Order is free |
| Setting names and choice texts | A link with an unknown name is refused. Retired names stay in [legacy.ts](../../packages/waterfall-core/src/sim/legacy.ts) |
| The values of a preset | Links store only what differs from it. A change to the preset changes every link to it. When an old link would make no picture any more, keep the old values in [earlier-scenes.ts](../../packages/waterfall-core/src/sim/earlier-scenes.ts) |
| Slider ranges | A smaller range refuses old files that used the ends |
| The order of [strips](../../packages/waterfall-core/src/sim/strip-catalog.ts) and of the fields in a link | Both are saved by position. Add at the end |

New settings go into [later-settings.ts](../../packages/waterfall-core/src/sim/later-settings.ts), so an older link keeps them off.

Browser storage uses two prefixes, `cascade.` and `waterfallsim.`. Both stay. Two open tabs share it, so read a key again before writing it.

## Shared controls and previews

[App presets](APP-PRESETS.md) describes how Apps and the existing instrument controls share programs, saved settings and recall rules.

[Scene search and Apps](../../packages/waterfall-core/src/sim/library-search.ts) use the same keyword rules. Both render [Lit controls for stars and tags](../../packages/waterfall-core/src/ui/library-controls.ts). Each library validates saved IDs against its own catalog and writes its own browser storage key. The [Apps caption](../../packages/waterfall-core/src/ui/app-caption.ts) follows the displayed app ID while the pointer moves between entries.

The [hold directive](../../packages/waterfall-core/src/ui/hold-action.ts) separates selecting a tool from opening a [tool face](../../packages/waterfall-core/src/ui/tool-face.ts). Apps and the bottom bar address the same window. [Campfire](../../packages/waterfall-core/src/ui/campfire.ts) edits existing scene parameters. Its drawing uses [the simulation’s heat, draft and spark calculations](../../packages/waterfall-core/src/ui/campfire-scene.ts). Both fire editors send douse and relight to the same [quench state](../../packages/waterfall-core/src/sim/steam.ts).

[WindowController](../../packages/waterfall-core/src/ui/window-controller.ts) tracks the active editor and returns the keyboard on close. Its `show` method gives the caller a panel and a `current()` check for that visit. Check again after waiting for the editor. A new visit can reuse the same element. The shell routes editor presses and focus changes through `raise` and supplies tool buttons, probe behavior and launch effects. [JumpLine](../../packages/waterfall-core/src/ui/jump-line.ts) orders setting requests while each editor owns its own controls.

[FolderWindows](../../packages/waterfall-core/src/ui/folder-windows.ts) owns folder layout and shares keyboard focus with the editors. Opening a folder or tabbing into it calls `claimFocus()` on the same controller. The returned function tells the folder whether it can still take focus after rendering. For example, if someone tabs into a folder while Mixer loads, the old Mixer visit must yield even if they tab back to Mixer. The [activation tests](../../tests/setting-jumps.mjs) exercise both directions on wide and narrow screens.

[Desktop](../../packages/waterfall-core/src/ui/desktop.ts) creates a [DesktopWindow](../../packages/waterfall-core/src/ui/desktop-window.ts) for each open app. Built-in editors extend the same frame in [StudioWindow](../../packages/waterfall-core/src/ui/studio-window.ts). Both use [WindowMotion](../../packages/waterfall-core/src/ui/window-motion.ts) to register with [the stack](../../packages/waterfall-core/src/ui/window-stack.ts). The first drag movement measures the floating panel. During pointer capture a temporary transform moves the drawn frame. Releasing the pointer, losing capture or detaching the panel commits the last position to CSS left and top. The probe and frames with an existing transform keep their original positioning method. The stack keeps each fixed window’s bounds until its attributes or border box change. A viewport resize or desktop style change invalidates the whole stack. Read bounds in paint order before writing any backdrop styles. [Window regions](../../packages/waterfall-core/src/ui/window-regions.ts) computes the visible edges, filter insets and outer shapes for the [shared blur](../../packages/waterfall-core/src/ui/studio-glass.ts) from rectangles alone.

The [resize grip](../../packages/waterfall-core/src/ui/size-grip.ts) keeps the latest pointer position until the next animation frame. It applies any pending movement before [WindowSize](../../packages/waterfall-core/src/ui/window-size.ts) saves the dimensions. Detaching the grip discards the pending movement. The [resize checks](../../tests/window-size-device.mjs) cover release between paints, pointer ownership and saved sizes.

Use `watchMeter` for a display that can rest behind another window. Call its release function when the display disconnects. [MeterRegions](../../packages/waterfall-core/src/ui/meter-regions.ts) keeps one viewport observer and the same listeners while a window moves. Only displays inside the viewport and their scroll containers need fresh measurements as the outline changes. After two quiet frames, observers on the final edges follow scrolling. Releasing the last display cancels that pending work. The [region tests](../../tests/window-regions.test.mjs) exercise the switch and the [drag check](../../tests/window-drag.mjs) covers scrolling and resizing in Chrome.

Waterfall Designer can offload [filament drawing](../../packages/waterfall-core/src/ui/designer-raster.ts) while the main thread owns projection and picking. See [the measurements](../reviews/FIELD-GUIDE-32.md#window-cost).

## Sound and sidechain

See the [audio code map](../../packages/waterfall-core/src/audio/README.md) for file ownership, layout rules and test commands by symptom.

![The stereo mix feeds speakers, optional recording and the Mix detector. External inputs feed analysis only. Water events reach the same follower directly. Its value drives modulation.](audio.svg)

The [Mixer](../../packages/waterfall-core/src/ui/mixer.ts) and the sound apps reuse the same Lit strip and setting events. The [channel EQ](../../packages/waterfall-core/src/ui/channel-tone.ts) uses the same [interactive plot](../../packages/waterfall-core/src/ui/eq-plot.ts) as the master. The [strip catalog](../../packages/waterfall-core/src/sim/strip-catalog.ts) sets the order of the strips and the [mixer definitions](../../packages/waterfall-core/src/sim/mixer.ts) their routing and reset values.

The master fader reaches [`OutputLevels`](../../packages/waterfall-core/src/sim/output-levels.ts) even between pictures. Turning down attenuates the linked outputs after the limiter while retaining the existing signal level inside the mixer. Turning up beyond that level needs the next audio update to raise the source gain. The output never amplifies a limited signal. Loading a second deck leaves the playing deck and its reverb alone.

When the crossfader mixes decks with different levels, each studio keeps its own source gain and trim before the shared effects. If this replaces linked attenuation, clear the old shared effects and let the limiter and underwater filter drain before opening the outputs. Keep the departing deck’s trim in place until its port is reused. The instruments and their clocks keep running. A separate stream always uses the original crossfader balance.

An instrument can be on while both outputs are silent. Use [strip status](../../packages/waterfall-core/src/ui/monitor-status.ts) for power switches and [PanelOutput](../../packages/waterfall-core/src/ui/panel-output.ts) to check whether a manual note can reach the speakers or an independent stream. Watching a panel never starts audio or changes the faders.

Enabling sound starts [`FallsAudio`](../../packages/waterfall-core/src/sim/sound.ts). [`SoundMixer`](../../packages/waterfall-core/src/sim/sound-morph.ts) can crossfade two [studios](../../packages/waterfall-core/src/sim/sound-studio.ts) while recording, instant replay and streaming stay connected to one stereo output. Two scenes with the same sound share one studio, so the music does not restart.

On the first gesture, `FallsAudio` primes the room worklet and requests the output while it builds the mixer. The mixer can accept start requests in that same gesture. Each deck keeps one pending start per instrument, so two instruments can wake together. Replacing a deck discards requests for its old slot.

On an ordinary frame, [`Lab`](../../packages/waterfall-core/src/lab.ts) sends the mixer the same settings the renderer will draw, after the simulation steps and before acquiring the canvas texture. A blend waits until [`Stage.draw`](../../packages/waterfall-core/src/gpu/stage.ts) advances the incoming simulation. During a scene load, pause and volume edits still reach the last audible frame. The [220 ms scheduling window](../../packages/waterfall-core/src/sim/audio-playback.ts) protects sequenced notes during slow frames. Live strikes use the current audio clock.

The [playback watcher](../../packages/waterfall-core/src/sim/audio-lifecycle.ts) runs only during playback. Unpausing can reopen a lost output immediately. After a page freeze, the restored page can retry an unanswered request. Keep device counters separate across resets. A slow display frame can let the audio clock catch up without shortening the next blend.

A strip passes its [effects](../../packages/waterfall-core/src/sim/insert.ts), balance and sends, then a shared bus, the Master and the crossfader. PAN•FORD is the exception. It has its own road to the crossfader, so nothing may assume that all sound passes the bus.

The [fixed output stages](../../packages/waterfall-core/src/sim/master-output.ts) follow the shared inserts. The [Stereoizer](../audio/STEREOIZER.md) measures its own result before the linked limiter and the fixed output guard. The two decks share these stages. Recall a sound program without replacing their controls.

Worklet code runs on the audio thread in a separate scope. Include every helper in the generated source, as the [mic processor](../../packages/waterfall-core/src/audio/field/room-processor.ts) does. Exercise the bundled version in Chrome.

The [strip](../../packages/waterfall-core/src/sim/strip-worklet.ts) waits once for each pending worklet installation. Edits during that wait replace the requested controls. On completion only an active strip builds a node. The [room processor](../../packages/waterfall-core/src/audio/reverb-processor.ts) spreads the long tail over 4,096 frames, separating the two transforms from the partition products so that each 128-frame callback has less work at its busiest point.

[`Sidechain`](../../packages/waterfall-core/src/sim/sidechain.ts) listens to one source at a time. Mic, Tab and File feed analysis only. Water uses physics contacts and an optional [waterfall pickup](../../packages/waterfall-core/src/sim/environmental-water.ts), so it works with sound off. Both paths scale the follower level by depth. [Modulation](../../packages/waterfall-core/src/sim/modulation.ts) reads `chain.value` on routes with bit `16` set. A route can also follow a frequency lane, a sensor in the scene or a score lane.

To trace a silent response, start with [the detector tests](../../tests/sidechain.test.mjs). They cover input isolation, simulated contacts and signed routing.

### Spectrascope

Choose a source under **Apps → SPECTRASCOPE**. Master follows the speaker feed through A/B fades. Returns carry wet sound and individual strips follow dry gain and pan on the leading deck. Start audio separately.

**View** changes the projection of the same signal. Try **Levels** for each channel’s average and peak, **Loudness** for a longer comparison or **Stereo field** for a fading trail. **Hold** keeps the picture and readouts still across view and palette changes. While the instrument remains visible, the loudness pass keeps running. Changing source, replacing a tap, hiding the instrument or stopping playback releases the observer.

The EQ, strip spectrum and Spectrascope use the same [stereo FFT](../../packages/waterfall-core/src/audio/spectrum.ts). They read left and right PCM separately so opposite polarity can cancel in a mono mix without disappearing from the spectrum. The periodic Blackman window is normalized by its sum. DC and Nyquist have one side each. The remaining bins report one-sided peak amplitude. A tone between bins spreads over several of them.

Compare the same tap, channel and time window. A sine at half amplitude centred on a bin reads −6.02 dBFS peak and −9.03 dBFS RMS over complete cycles. A 0 dB gain leaves both unchanged. [Level conversions](../../packages/waterfall-core/src/audio/decibels.ts) use 20 log₁₀ for amplitude and 10 log₁₀ for power. The spectrum scale affects the drawing only. A silent channel reads −∞ and a missing reading displays a dash. True peaks use dBTP and programme loudness uses LUFS.

[Route units](../../packages/waterfall-core/src/sim/route-units.ts) describe the input and the target endpoints. A bipolar oscillator and an envelope have different ranges. An edit with an incompatible declared unit fails before the wiring changes. Existing scenes can omit this metadata because the source bit and destination key identify both ends.

The dials below the screen adjust only the display. Drag up or sideways with a mouse, slide sideways on a touchscreen or use arrow keys. Double-click a dial to restore its default. **Range** brings quieter sounds into view. **History** changes the time scale, up to 12 seconds for the spectrum and 120 for loudness. **Sweep** sets the waveform duration. **Zoom** magnifies waves and the stereo field. **Trail** controls how long previous stereo positions linger. **Peak hold** sets the lifetime of the peak marks. **Light** changes screen brightness.

The [input-only observer](../../packages/waterfall-core/src/sim/meter-tap.ts) takes the same tap as the [spectrum analyser](../../packages/waterfall-core/src/sim/spectra.ts). It never connects to a destination. The [processor](../../packages/waterfall-core/src/audio/meter-kernel.ts) sends 50 ms blocks and peak-preserving stereo points. It estimates true peak with fourfold windowed-sinc interpolation. [Session statistics](../../packages/waterfall-core/src/audio/meter-session.ts) use 400 ms K-weighted blocks at 100 ms intervals for gated integrated loudness. The absolute floor is −70 LUFS, the relative gate is −10 LU, and the short-term window is three seconds. Spectrascope retains up to 120 seconds of loudness history and just the latest level reading. Other meter sessions keep the full level history by default. The measurements have no formal conformance certification.

Run `node --test tests/spectra.test.mjs tests/spectra-meters.test.mjs` for the signal and history checks. Run `node tests/spectra-meters-device.mjs` for an offline Chrome check of the worklet, views, dials, held readings and compact layouts.

Design references include the [PSP Metra manual](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20Metra%20Operation%20Manual.pdf), [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770/en) and [EBU Tech 3342](https://tech.ebu.ch/docs/tech/tech3342.pdf).
