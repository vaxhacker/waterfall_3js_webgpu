# WaterfallSim architecture

[Version](../../package.json) · [The shell](#the-shell) · [One frame](#one-frame) · [Changing scenes](#changing-scenes) · [Controls and tours](#controls-and-tours) · [Saved work](#saved-work) · [Sound and sidechain](#sound-and-sidechain)

Next: [how we write code](CODE.md) · [where files go](FOLDERS.md) · [add a feature](EXTENDING.md) · [what to improve, and which parts could be libraries](LIBRARIES.md)

## Three layers

![The shell uses the interface, the renderer and the simulation. Interface and renderer both import the simulation, which imports neither.](layers.svg)

- **[Simulation](../../src/sim)** holds the settings, the water, the sound, tours and saves. It never imports the other two, so all of it except sound and capture runs in plain Node. Most tests use that. The simulation defines the [vine data](../../src/sim/vines.ts) shared by terrain preparation and drawing.
- **[Renderer](../../src/gpu)** draws one scene with WebGPU. It reads settings and simulation state and never changes a setting. The [pool monitor](../../src/gpu/pool-monitor.ts) uses the interface’s puddle geometry. The [preparation worker](../../src/gpu/prepare-worker.ts) uses its redwood drawing code.
- **[Interface](../../src/ui)** is Lit elements: typed properties in, events out. Monitors, previews and tools use the renderer’s scene data and drawing routines.
- **[The shell](#the-shell)** is [main.ts](../../src/main.ts) with its controllers (windows, keys, tours, A/B, links) and [lab.ts](../../src/lab.ts) (device, frame loop, tools, capture).

## Who owns a scene

![The Lit shell owns Lab. Lab coordinates audio, input and a Stage. Each Stage has its own camera, simulation and renderer.](ownership.svg)

[The page](../../public/index.html) hosts `<cascade-lab>`. In [`firstUpdated`](../../src/main.ts), Lit connects the canvas and hooks up the controls. The shell restores a session or reads the URL before [`Lab.start`](../../src/lab.ts) loads materials and scans, then schedules `animate`. On the hosted desktop page, [opening.ts](../../src/opening.ts) has already asked for WebGPU and started the landscape worker, and [first-pipelines.ts](../../src/first-pipelines.ts) is compiling the main passes.

A [`Stage`](../../src/gpu/stage.ts) keeps a [Three.js camera](../../src/sim/camera.ts), physics clock and wave buffers together. During a morph, two stages run at once. The arriving stage keeps its motion when it takes over.

| Owner | Owns | Lives until |
| --- | --- | --- |
| `Lab` | WebGPU device, materials, `Stage`, `FallsAudio`, `Sidechain`, previews | the page closes, or the device is lost |
| `Stage` | one camera, simulation and renderer, and an incoming set during a blend | the blend swaps them |
| [`Renderer`](../../src/gpu/renderer.ts) | its buffers, shadow map, wave grid and display-size images | its stage ends |
| `RenderAssets`, in the same file | what all renderers of a device share: pipelines, scans, meshes | the last renderer lets go |
| [`landscapes`](../../src/gpu/cache.ts) | finished ground meshes and one [worker](../../src/gpu/landscape-worker.ts). There is one for the whole page | the page closes |

A lost device is final. The picture stops, a message appears, and a reload brings it back.

## The shell

`<cascade-lab>` in [main.ts](../../src/main.ts) draws the page. It has the menus, keys, tools, edits, links and the session. Each larger topic has a file of its own, with its state and what people do with it:

| File | Owns |
| --- | --- |
| [window-controller.ts](../../src/ui/window-controller.ts) | which windows are open, which one is in front, where the keyboard goes when one closes |
| [jump-controller.ts](../../src/ui/jump-controller.ts) | the way from the name of a setting to its control, in whichever window has it |
| [probe-controller.ts](../../src/ui/probe-controller.ts) | the point under the pointer or the pin, and who waits for a sample |
| [mix-controller.ts](../../src/ui/mix-controller.ts) | opening, blending and ending an A/B mix, and choosing the scene of a side |
| [tour-controller.ts](../../src/ui/tour-controller.ts) | the tour that plays, the morph that runs, and the step before every picture |
| [edit-history-controller.ts](../../src/ui/edit-history-controller.ts) | the steps of Undo and Redo, and what is kept over a reload |
| [agent-controller.ts](../../src/webmcp/agent-controller.ts) | nothing. It is [what an AI agent may do](../WEBMCP.md), and asks the others |
| [scene-owners.ts](../../src/ui/scene-owners.ts) | who made the scenes on screen, how they were when they loaded, and the volume limit that follows |

Each says what it needs from the app in an interface at its top, such as `WindowShell`, and `CascadeLab` implements all of them. So a test gives it a plain object, as [window-controller.test.mjs](../../tests/window-controller.test.mjs) does. They reach each other through the shell: a tour that starts ends the mix with `shell.mix.end()`.

`TourController.reset` is the one way to end whatever is running. Another scene, a new mix and nearly every edit call it first. Two kinds of edit let things run on: those to a side of a mix, and those to the macros that a tour opens.

## One frame

![Simulation ticks produce impacts. WaveGrid dispatches the compute shader and the pool reads its latest grid alongside scene color and depth. Overlays and post-processing follow.](frame.svg)

Press **4** and drag across the pool. [`Lab.up`](../../src/lab.ts) launches a stone with [`Simulation.skip`](../../src/sim/dynamics.ts). Follow a bounce through `Lab.animate`.

1. [`advanceLive`](../../src/sim/modulation.ts) advances the control clock. `Simulation.advance` scales elapsed time by `timeScale` and runs zero or more 1/120-second ticks. On a successful bounce, `skipSpray` queues pool impacts.
2. `Stage.draw` calls [`Renderer.render`](../../src/gpu/renderer.ts). [`WaveGrid.advance`](../../src/gpu/solver.ts) uploads those impacts once. [`integrate`](../../src/gpu/waves.wgsl) alternates two buffers across substeps, applying the impacts on the first.
3. The renderer draws the [falling sheet](../../src/gpu/falls.wgsl) into the scene. The [pool](../../src/gpu/pool.wgsl) samples scene color and depth for refraction. Drawing spray afterward keeps it visible at the waterline. [`finish`](../../src/gpu/post.wgsl) grades the image before any optional display filter.

4. At lower [render scales](../../src/sim/device-budget.ts), a single [spatial display pass](../../src/gpu/reconstruction.ts) follows the final blend. The [shader](../../src/gpu/reconstruction.wgsl) gathers twelve samples per output pixel. Native frames skip the pass.

[globals.ts](../../src/gpu/globals.ts) lists the numbers that nearly every shader reads as `g`: more than 500 fields, in named blocks. The struct in WGSL follows from that table, and [globals-writers.ts](../../src/gpu/globals-writers.ts) has one function that fills each block. See [adding a shader number](EXTENDING.md#a-number-for-a-shader). [Render tests](../../tests/rendering.test.mjs) show how to inspect uploads and draw calls.

### Which clock

| Clock | Runs on | Drives |
| --- | --- | --- |
| `sim.time` | scene time, scaled by Time scale | water, objects, waves |
| `sim.signalTime` | real time while playing, never slowed | LFOs, envelopes, the detector |
| `AudioContext.currentTime` | the sound card | notes and sound ramps |
| `camera.clock` | display time | camera paths |

A frame counts at most 0.1 s, so after a stall the first two fall behind the sound. An LFO set to the tempo of the drums can then be out of step with them. Score lanes follow the sound card and stay together.

## Changing scenes

The ground takes long enough to build that it must be ready before it is drawn.

- [`fieldKey`](../../src/gpu/field.ts) names a landscape. Equal keys mean equal meshes, and the cache, the worker and the previews all go by it.
- `landscapes.request` builds one ahead in the worker, for cuts, edits, tours and previews alike. If the worker fails, the page builds the mesh itself and that change stutters.
- **A cut** holds the last picture and the physics in `Lab.prepareSwitch` until the ground and its effects are ready.
- **An edit** that changes the ground keeps drawing the last settings that have one.
- **A tour** builds the next stage during the hold (`Stage.prepare`), then blends and swaps.
- **An A/B mix** keeps both stages, and `Stage.scrub` swaps their roles past the middle.

Expensive looks compile when first needed. [`Looks`](../../src/gpu/looks.ts) keeps the old look on screen until the new one is ready.

## Controls and tours

![A slider edit and a timed tour can each update Lab.settings. Scene saves use these base values. LFOs and the detector shape Lab.live for playback.](settings.svg)

Move **Flow rate** in [Explorer](../../src/ui/settings-explorer.ts). [`FlowSlider`](../../src/ui/fields.ts) emits a composed `tune` event. [`CascadeLab.tune`](../../src/main.ts) applies [recipe and macro edits](../../src/sim/recipe.ts), then `retuneEdit` in [modulation.ts](../../src/sim/modulation.ts) preserves oscillator phase. In A/B mode the edit goes to the [active endpoint](../../src/sim/crossfader.ts).

- **Playback** uses `liveSettings` to sample routes before applying [ice and liquid mixing](../../src/sim/environment.ts). Keep edits on the base settings so a moving slider retains its starting value.
- **Tours** run through [`TourController.advance`](../../src/ui/tour-controller.ts) before physics. [`TourPlayer`](../../src/sim/tours.ts) times the hold. [`SlideTrack`](../../src/sim/slides.ts) supplies the same transition frame to graphics and sound.
- **Sharing** uses [`sceneJSON`](../../src/sim/config.ts) for settings, camera and CPU state. [Custom scene links](../../src/sim/share.ts) store changes against a preset and omit ordinary thrown bodies. Files and links both rebuild the GPU grid. [Shared documents](../../src/sim/shared-document.ts) add an optional title, maker or pack around the same scene and tour formats, and check all of it on the way in. [Gists](../../src/sim/gist.ts) are read from two GitHub hosts at addresses built from a checked ID. The [`<scene-sharing>`](../../src/ui/scene-sharing.ts) window previews them before anything changes.

Settings come in two kinds of object, and mixing them up is the easiest way to lose a value:

| Kind | Made by | Rule |
| --- | --- | --- |
| Full copy | `preset`, `copySettings` in [settings.ts](../../src/sim/settings.ts) | Safe to keep, save and send to a worker |
| Frame | `draftFrame` in the same file | Holds only what changed, over the scene below it. Never spread it. Use `materializeFrame` first |

[`EditHistory`](../../src/sim/edit-history.ts) keeps the differences between edits. It compares the scene after each update, so an edit does not have to report itself. While A/B is on, write to the active side. `Lab.settings` is only the blend and is replaced on the next frame.

For incoming URLs, [`readLink`](../../src/main.ts) sends `#p=` and `#scene=` through `Lab.applyScene`. Tour links (`#t=` and `#tour=`) go to `TourController.open`, which starts at the first scene. `play` flows in from the scene on screen.

## Saved work

`restoreScene` in [config.ts](../../src/sim/config.ts) checks a whole file before it changes anything. One number out of range refuses the file, so whatever the simulation can reach has to fit the reader's limits. Each [part of the simulation](EXTENDING.md#simulation-state) checks its own entry.

People have links, files and tours from every earlier version. They rely on this:

| Keep | Because |
| --- | --- |
| Preset and tour names | Everything finds a scene by name, and short links are a hash of it. A rename needs `renamedScenes` in config.ts, or `previousTourCodes` in [share.ts](../../src/sim/share.ts). A scene that is taken out needs `removedScenes`, and its settings in [removed-scenes.json](../../src/sim/removed-scenes.json) for the edited copies people made. Order is free |
| Setting names and choice texts | A link with an unknown name is refused. Retired names stay in [legacy.ts](../../src/sim/legacy.ts) |
| The values of a preset | Links store only what differs from it. A change to the preset changes every link to it. When an old link would make no picture any more, keep the old values in [earlier-scenes.ts](../../src/sim/earlier-scenes.ts) |
| Slider ranges | A smaller range refuses old files that used the ends |
| The order of [strips](../../src/sim/strip-catalog.ts) and of the fields in a link | Both are saved by position. Add at the end |

New settings go into [later-settings.ts](../../src/sim/later-settings.ts), so an older link keeps them off.

Browser storage uses two prefixes, `cascade.` and `waterfallsim.`. Both stay. Two open tabs share it, so read a key again before writing it.

## Shared controls and previews

[Scene search and Apps](../../src/sim/library-search.ts) use the same keyword rules. Both render [Lit controls for stars and tags](../../src/ui/library-controls.ts). Each library validates saved IDs against its own catalog and writes its own browser storage key. The [Apps caption](../../src/ui/app-caption.ts) follows the displayed app ID while the pointer moves between entries.

The [hold directive](../../src/ui/hold-action.ts) separates selecting a tool from opening a [tool face](../../src/ui/tool-face.ts). Apps and the bottom bar address the same window. [Campfire](../../src/ui/campfire.ts) edits existing scene parameters. Its drawing uses [the simulation’s heat, draft and spark calculations](../../src/ui/campfire-scene.ts). Both fire editors send douse and relight to the same [quench state](../../src/sim/steam.ts).

[Window motion](../../src/ui/window-motion.ts) registers desktop panels with [the stack](../../src/ui/window-stack.ts). A [single blurred presentation](../../src/ui/studio-glass.ts) can cover the open windows. Sampling a color clears that layer. Waterfall Designer can offload [filament drawing](../../src/ui/designer-raster.ts) while the main thread owns projection and picking. See [the measurements](../PERFORMANCE.md#open-windows).

## Sound and sidechain

![The stereo mix feeds speakers, optional recording and the Mix detector. External inputs feed analysis only. Water events reach the same follower directly. Its value drives modulation.](audio.svg)

The [Mixer](../../src/ui/mixer.ts) and the sound apps reuse the same Lit strip and setting events. The [channel EQ](../../src/ui/channel-tone.ts) uses the same [interactive plot](../../src/ui/eq-plot.ts) as the master. The [strip catalog](../../src/sim/strip-catalog.ts) sets the order of the strips and the [mixer definitions](../../src/sim/mixer.ts) their routing and reset values.

Enabling sound starts [`FallsAudio`](../../src/sim/sound.ts). [`SoundMixer`](../../src/sim/sound-morph.ts) can crossfade two [studios](../../src/sim/sound-studio.ts) while recording, instant replay and streaming stay connected to one stereo output. Two scenes with the same sound share one studio, so the music does not restart. What plays in a studio, and whose turn comes when, is in [ensemble.ts](../../src/sim/ensemble.ts). Most instruments are voices in its [rack](../../src/sim/voice-rack.ts).

A strip passes its [effects](../../src/sim/insert.ts), balance and sends, then a shared bus, the Master and the crossfader. PAN•FORD is the exception. It has its own road to the crossfader, so nothing may assume that all sound passes the bus.

The effects run on the audio thread. Each processor is one function sent as text, so it can use nothing from outside itself. Node tests cannot see that mistake. The browser can.

[`Sidechain`](../../src/sim/sidechain.ts) listens to one source at a time. Mic, Tab and File feed analysis only. Water uses physics contacts and an optional [waterfall pickup](../../src/sim/environmental-water.ts), so it works with sound off. Both paths scale the follower level by depth. [Modulation](../../src/sim/modulation.ts) reads `chain.value` on routes with bit `16` set. A route can also follow a frequency lane, a sensor in the scene or a score lane.

To trace a silent response, start with [the detector tests](../../tests/sidechain.test.mjs). They cover input isolation, simulated contacts and signed routing.
