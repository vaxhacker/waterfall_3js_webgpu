# WaterfallSim architecture

[Version](../../package.json) · [The shell](#the-shell) · [One frame](#one-frame) · [Changing scenes](#changing-scenes) · [Controls and tours](#controls-and-tours) · [Saved work](#saved-work) · [Sound and sidechain](#sound-and-sidechain)

Next: [how we write code](CODE.md) · [where files go](FOLDERS.md) · [add a feature](EXTENDING.md) · [what to improve, and which parts could be libraries](LIBRARIES.md)

## Three layers

![The shell uses the interface, the renderer and the simulation. Interface and renderer both import the simulation, which imports neither.](layers.svg)

- **[Simulation](../../src/simulation)** holds the settings, the water, the sound, tours and saves. It never imports the other two, so all of it except sound and capture runs in plain Node. Most tests use that. The simulation defines the [vine data](../../src/simulation/plants/vines/vines.ts) shared by terrain preparation and drawing.
- **[Renderer](../../src/renderer)** draws one scene with WebGPU. It reads settings and simulation state and never changes a setting. The [pool monitor](../../src/renderer/water/ripples/pool-monitor.ts) uses the interface’s puddle geometry. The [preparation worker](../../src/renderer/land/terrain/prepare-worker.ts) uses its redwood drawing code.
- **[Interface](../../src/interface)** is Lit elements: typed properties in, events out. Monitors, previews and tools use the renderer’s scene data and drawing routines.
- **[The shell](#the-shell)** is [main.ts](../../src/main.ts) with its controllers (windows, keys, tours, A/B, links) and [lab.ts](../../src/lab.ts) (device, frame loop, tools, capture).

## Who owns a scene

![The Lit shell owns Lab. Lab coordinates audio, input and a Stage. Each Stage has its own camera, simulation and renderer.](ownership.svg)

[The page](../../public/index.html) hosts `<cascade-lab>`. In [`firstUpdated`](../../src/main.ts), Lit connects the canvas and hooks up the controls. The shell restores a session or reads the URL before [`Lab.start`](../../src/lab.ts) loads materials and scans, then schedules `animate`. On the hosted desktop page, [opening.ts](../../src/opening.ts) has already asked for WebGPU and started the landscape worker, and [first-pipelines.ts](../../src/first-pipelines.ts) is compiling the main passes.

A [`Stage`](../../src/renderer/core/stage.ts) keeps a [Three.js camera](../../src/simulation/camera/camera.ts), physics clock and wave buffers together. During a morph, two stages run at once. The arriving stage keeps its motion when it takes over.

| Owner | Owns | Lives until |
| --- | --- | --- |
| `Lab` | WebGPU device, materials, `Stage`, `FallsAudio`, `Sidechain`, previews | the page closes, or the device is lost |
| `Stage` | one camera, simulation and renderer, and an incoming set during a blend | the blend swaps them |
| [`Renderer`](../../src/renderer/core/renderer.ts) | its buffers, shadow map, wave grid and display-size images | its stage ends |
| `RenderAssets`, in the same file | what all renderers of a device share: pipelines, scans, meshes | the last renderer lets go |
| [`landscapes`](../../src/renderer/land/terrain/cache.ts) | finished ground meshes and one [worker](../../src/renderer/land/terrain/landscape-worker.ts). There is one for the whole page | the page closes |

A lost device is final. The picture stops, a message appears, and a reload brings it back.

## The shell

`<cascade-lab>` in [main.ts](../../src/main.ts) draws the page. It has the menus, keys, tools, edits, links and the session. Each larger topic has a file of its own, with its state and what people do with it:

| File | Owns |
| --- | --- |
| [window-controller.ts](../../src/interface/windows/window-controller.ts) | which windows are open, which one is in front, where the keyboard goes when one closes |
| [jump-controller.ts](../../src/interface/settings/jumps/jump-controller.ts) | the way from the name of a setting to its control, in whichever window has it |
| [probe-controller.ts](../../src/interface/camera/probe/probe-controller.ts) | the point under the pointer or the pin, and who waits for a sample |
| [mix-controller.ts](../../src/interface/scenes/crossfader/mix-controller.ts) | opening, blending and ending an A/B mix, and choosing the scene of a side |
| [tour-controller.ts](../../src/interface/tours/tour-controller.ts) | the tour that plays, the morph that runs, and the step before every picture |
| [edit-history-controller.ts](../../src/interface/history/edit-history-controller.ts) | the steps of Undo and Redo, and what is kept over a reload |
| [agent-controller.ts](../../src/interface/agents/agent-controller.ts) | nothing. It is [what an AI agent may do](../WEBMCP.md), and asks the others |
| [scene-owners.ts](../../src/interface/scenes/scene-owners.ts) | who made the scenes on screen, how they were when they loaded, and the volume limit that follows |

Each says what it needs from the app in an interface at its top, such as `WindowShell`, and `CascadeLab` implements all of them. So a test gives it a plain object, as [window-controller.test.mjs](../../tests/window-controller.test.mjs) does. They reach each other through the shell: a tour that starts ends the mix with `shell.mix.end()`.

`TourController.reset` is the one way to end whatever is running. Another scene, a new mix and nearly every edit call it first. Two kinds of edit let things run on: those to a side of a mix, and those to the macros that a tour opens.

## One frame

![Simulation ticks produce impacts. WaveGrid dispatches the compute shader and the pool reads its latest grid alongside scene color and depth. Overlays and post-processing follow.](frame.svg)

Press **4** and drag across the pool. [`Lab.up`](../../src/lab.ts) launches a stone with [`Simulation.skip`](../../src/simulation/core/dynamics.ts). Follow a bounce through `Lab.animate`.

1. [`advanceLive`](../../src/simulation/modulation/modulation.ts) advances the control clock. `Simulation.advance` scales elapsed time by `timeScale` and runs zero or more 1/120-second ticks. On a successful bounce, `skipSpray` queues pool impacts.
2. `Stage.draw` calls [`Renderer.render`](../../src/renderer/core/renderer.ts). [`WaveGrid.advance`](../../src/renderer/water/pool/solver.ts) uploads those impacts once. [`integrate`](../../src/renderer/water/pool/waves.wgsl) alternates two buffers across substeps, applying the impacts on the first.
3. The renderer draws the [falling sheet](../../src/renderer/water/falls/falls.wgsl) into the scene. The [pool](../../src/renderer/water/pool/pool.wgsl) samples scene color and depth for refraction. Drawing spray afterward keeps it visible at the waterline. [`finish`](../../src/renderer/core/post.wgsl) grades the image before any optional display filter.

4. At lower [render scales](../../src/simulation/performance/device-budget.ts), a single [spatial display pass](../../src/renderer/core/reconstruction.ts) follows the final blend. The [shader](../../src/renderer/core/reconstruction.wgsl) gathers twelve samples per output pixel. Native frames skip the pass.

[globals.ts](../../src/renderer/core/globals.ts) lists the numbers that nearly every shader reads as `g`: more than 500 fields, in named blocks. The struct in WGSL follows from that table, and [globals-writers.ts](../../src/renderer/core/globals-writers.ts) has one function that fills each block. See [adding a shader number](EXTENDING.md#a-number-for-a-shader). [Render tests](../../tests/rendering.test.mjs) show how to inspect uploads and draw calls.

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

- [`fieldKey`](../../src/renderer/land/terrain/field.ts) names a landscape. Equal keys mean equal meshes, and the cache, the worker and the previews all go by it.
- `landscapes.request` builds one ahead in the worker, for cuts, edits, tours and previews alike. If the worker fails, the page builds the mesh itself and that change stutters.
- **A cut** holds the last picture and the physics in `Lab.prepareSwitch` until the ground and its effects are ready.
- **An edit** that changes the ground keeps drawing the last settings that have one.
- **A tour** builds the next stage during the hold (`Stage.prepare`), then blends and swaps.
- **An A/B mix** keeps both stages, and `Stage.scrub` swaps their roles past the middle.

Expensive looks compile when first needed. [`Looks`](../../src/renderer/core/looks.ts) keeps the old look on screen until the new one is ready.

## Controls and tours

![A slider edit and a timed tour can each update Lab.settings. Scene saves use these base values. LFOs and the detector shape Lab.live for playback.](settings.svg)

Move **Flow rate** in [Explorer](../../src/interface/settings/explorer/settings-explorer.ts). [`FlowSlider`](../../src/interface/settings/fields.ts) emits a composed `tune` event. [`CascadeLab.tune`](../../src/main.ts) applies [recipe and macro edits](../../src/simulation/settings/recipe.ts), then `retuneEdit` in [modulation.ts](../../src/simulation/modulation/modulation.ts) preserves oscillator phase. In A/B mode the edit goes to the [active endpoint](../../src/simulation/scenes/crossfader/crossfader.ts).

- **Playback** uses `liveSettings` to sample routes before applying [ice and liquid mixing](../../src/simulation/core/environment.ts). Keep edits on the base settings so a moving slider retains its starting value.
- **Tours** run through [`TourController.advance`](../../src/interface/tours/tour-controller.ts) before physics. [`TourPlayer`](../../src/simulation/tours/tours.ts) times the hold. [`SlideTrack`](../../src/simulation/tours/transitions/slides.ts) supplies the same transition frame to graphics and sound.
- **Sharing** uses [`sceneJSON`](../../src/simulation/scenes/sharing/config.ts) for settings, camera and CPU state. [Custom scene links](../../src/simulation/scenes/sharing/share.ts) store changes against a preset and omit ordinary thrown bodies. Files and links both rebuild the GPU grid. [Shared documents](../../src/simulation/scenes/sharing/shared-document.ts) add an optional title, maker or pack around the same scene and tour formats, and check all of it on the way in. [Gists](../../src/simulation/scenes/sharing/gist.ts) are read from two GitHub hosts at addresses built from a checked ID. The [`<scene-sharing>`](../../src/interface/scenes/sharing/scene-sharing.ts) window previews them before anything changes.

Settings come in two kinds of object, and mixing them up is the easiest way to lose a value:

| Kind | Made by | Rule |
| --- | --- | --- |
| Full copy | `preset`, `copySettings` in [settings.ts](../../src/simulation/settings/settings.ts) | Safe to keep, save and send to a worker |
| Frame | `draftFrame` in the same file | Holds only what changed, over the scene below it. Never spread it. Use `materializeFrame` first |

[`EditHistory`](../../src/simulation/history/edit-history.ts) keeps the differences between edits. It compares the scene after each update, so an edit does not have to report itself. While A/B is on, write to the active side. `Lab.settings` is only the blend and is replaced on the next frame.

For incoming URLs, [`readLink`](../../src/main.ts) sends `#p=` and `#scene=` through `Lab.applyScene`. Tour links (`#t=` and `#tour=`) go to `TourController.open`, which starts at the first scene. `play` flows in from the scene on screen.

## Saved work

`restoreScene` in [config.ts](../../src/simulation/scenes/sharing/config.ts) checks a whole file before it changes anything. One number out of range refuses the file, so whatever the simulation can reach has to fit the reader's limits. Each [part of the simulation](EXTENDING.md#simulation-state) checks its own entry.

People have links, files and tours from every earlier version. They rely on this:

| Keep | Because |
| --- | --- |
| Preset and tour names | Everything finds a scene by name, and short links are a hash of it. A rename needs `renamedScenes` in config.ts, or `previousTourCodes` in [share.ts](../../src/simulation/scenes/sharing/share.ts). A scene that is taken out needs `removedScenes`, and its settings in [removed-scenes.json](../../src/simulation/scenes/removed-scenes.json) for the edited copies people made. Order is free |
| Setting names and choice texts | A link with an unknown name is refused. Retired names stay in [legacy.ts](../../src/simulation/settings/legacy.ts) |
| The values of a preset | Links store only what differs from it. A change to the preset changes every link to it. When an old link would make no picture any more, keep the old values in [earlier-scenes.ts](../../src/simulation/scenes/sharing/earlier-scenes.ts) |
| Slider ranges | A smaller range refuses old files that used the ends |
| The order of [strips](../../src/simulation/sound/mixer/strip-catalog.ts) and of the fields in a link | Both are saved by position. Add at the end |

New settings go into [later-settings.ts](../../src/simulation/settings/later-settings.ts), so an older link keeps them off.

Browser storage uses two prefixes, `cascade.` and `waterfallsim.`. Both stay. Two open tabs share it, so read a key again before writing it.

## Shared controls and previews

[Scene search and Apps](../../src/simulation/scenes/library-search.ts) use the same keyword rules. Both render [Lit controls for stars and tags](../../src/interface/scenes/library-controls.ts). Each library validates saved IDs against its own catalog and writes its own browser storage key. The [Apps caption](../../src/interface/apps/app-caption.ts) follows the displayed app ID while the pointer moves between entries.

The [hold directive](../../src/interface/controls/hold-action.ts) separates selecting a tool from opening a [tool face](../../src/interface/apps/tools/tool-face.ts). Apps and the bottom bar address the same window. [Campfire](../../src/interface/fire/campfire/campfire.ts) edits existing scene parameters. Its drawing uses [the simulation’s heat, draft and spark calculations](../../src/interface/fire/campfire/campfire-scene.ts). Both fire editors send douse and relight to the same [quench state](../../src/simulation/fire/steam.ts).

[Window motion](../../src/interface/windows/window-motion.ts) registers desktop panels with [the stack](../../src/interface/windows/window-stack.ts). A [single blurred presentation](../../src/interface/windows/studio-glass.ts) can cover the open windows. Sampling a color clears that layer. Waterfall Designer can offload [filament drawing](../../src/interface/water/designer/designer-raster.ts) while the main thread owns projection and picking. See [the measurements](../PERFORMANCE.md#open-windows).

## Sound and sidechain

![The stereo mix feeds speakers, optional recording and the Mix detector. External inputs feed analysis only. Water events reach the same follower directly. Its value drives modulation.](audio.svg)

The [Mixer](../../src/interface/sound/mixer/mixer.ts) and the sound apps reuse the same Lit strip and setting events. The [channel EQ](../../src/interface/effects/equalizer/channel-tone.ts) uses the same [interactive plot](../../src/interface/effects/equalizer/eq-plot.ts) as the master. The [strip catalog](../../src/simulation/sound/mixer/strip-catalog.ts) sets the order of the strips and the [mixer definitions](../../src/simulation/sound/mixer/mixer.ts) their routing and reset values.

Enabling sound starts [`FallsAudio`](../../src/simulation/sound/sound.ts). [`SoundMixer`](../../src/simulation/sound/sound-morph.ts) can crossfade two [studios](../../src/simulation/sound/sound-studio.ts) while recording, instant replay and streaming stay connected to one stereo output. Two scenes with the same sound share one studio, so the music does not restart. What plays in a studio, and whose turn comes when, is in [ensemble.ts](../../src/simulation/sound/ensemble.ts). Most instruments are voices in its [rack](../../src/simulation/sound/voice-rack.ts).

A strip passes its [effects](../../src/simulation/sound/mixer/insert.ts), balance and sends, then a shared bus, the Master and the crossfader. PAN•FORD is the exception. It has its own road to the crossfader, so nothing may assume that all sound passes the bus.

The effects run on the audio thread. Each processor is one function sent as text, so it can use nothing from outside itself. Node tests cannot see that mistake. The browser can.

[`Sidechain`](../../src/simulation/modulation/sidechain/sidechain.ts) listens to one source at a time. Mic, Tab and File feed analysis only. Water uses physics contacts and an optional [waterfall pickup](../../src/simulation/modulation/sensors/environmental-water.ts), so it works with sound off. Both paths scale the follower level by depth. [Modulation](../../src/simulation/modulation/modulation.ts) reads `chain.value` on routes with bit `16` set. A route can also follow a frequency lane, a sensor in the scene or a score lane.

To trace a silent response, start with [the detector tests](../../tests/sidechain.test.mjs). They cover input isolation, simulated contacts and signed routing.

## Testing the menu and sound

Use Node 24 and an installed Chrome. Run `npm ci` in each checkout first. The examples use a second checkout of 1.14.3 at `../release`.

- `node --test tests/app-definitions.test.mjs tests/app-orders.test.mjs tests/app-pace.test.mjs` checks the menu data, registration and search directly. The tests include a trial app defined only in the test bundle.
- `node build/compare-apps.mjs ../release` compares the catalog and the position of every app. It builds queries from the reference titles, IDs, tags and keywords and compares the ordered results.
- `npm run test:audio` checks the graph, device recovery, pauses, instrument scheduling and stereo output. Chrome renders the mixer without sending sound to the speakers. The command fails if a required check skips.
- `npm run test:audio -- --full` adds instrument and effects tests, the mixer controls, timer throttling, device interruptions and online and offline playback. The browser checks take several minutes and save mixer captures under `.cache/`.
- Append `--against ../release` after the argument separator to compare two versions. For example, run `npm run test:audio -- --full --against ../release`.

### Reading a difference

The comparison renders two pairs of scenes with a fixed random seed. Each pair plays for five seconds twice, once with an edit on the playing deck and once with a cut. Both versions use their own code and recordings in the same Chrome installation at 48 kHz.

A failure names the scene pair, left or right channel, offset in milliseconds, and the expected and measured RMS or peak. Each 5 ms window allows an absolute difference of 0.00001 plus 1% of the reference value. This catches brief dropouts and level changes. A polarity reversal can leave both measures unchanged. Listen to intentional changes before accepting new reference levels.

To investigate routing, run `node build/compare-sound.mjs ../release 'source audio'`. This records each source's Web Audio calls, including edits, mutes and restarts. It allows independent calls to move within the same instant. Narrow the run to one source with a filter such as `'source audioWf33'`.

![The desktop mixer during the Chrome control test, showing the Falls strip, both returns and the pinned Master](mixer-check.jpg)
