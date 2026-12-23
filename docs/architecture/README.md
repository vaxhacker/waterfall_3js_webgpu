# WaterfallSim architecture

[Version](../../package.json) · [One frame](#one-frame) · [Controls and tours](#controls-and-tours) · [Sound and sidechain](#sound-and-sidechain)

## Who owns a scene

![The Lit shell owns Lab. Lab coordinates audio, input and a Stage. Each Stage has its own camera, simulation and renderer.](ownership.svg)

[The page](../../public/index.html) hosts `<cascade-lab>`. In [`firstUpdated`](../../src/main.ts), Lit connects the canvas and hooks up the controls. The shell restores a session or reads the URL before [`Lab.start`](../../src/lab.ts) requests WebGPU, loads materials and scans, then schedules `animate`.

A [`Stage`](../../src/gpu/stage.ts) keeps a [Three.js camera](../../src/sim/camera.ts), physics clock and wave buffers together. During a tour hold, a [worker](../../src/gpu/prepare-worker.ts) can prepare the next landscape for the [geometry cache](../../src/gpu/cache.ts). During a morph, two stages run at once. The arriving stage keeps its motion when it takes over.

## One frame

![Simulation ticks produce impacts. WaveGrid dispatches the compute shader and the pool reads its latest grid alongside scene color and depth. Overlays and post-processing follow.](frame.svg)

Press **4** and drag across the pool. [`Lab.up`](../../src/lab.ts) launches a stone with [`Simulation.skip`](../../src/sim/dynamics.ts). Follow a bounce through `Lab.animate`.

1. [`advanceLive`](../../src/sim/modulation.ts) advances the control clock. `Simulation.advance` scales elapsed time by `timeScale` and runs zero or more 1/120-second ticks. On a successful bounce, `skipSpray` queues pool impacts.
2. `Stage.draw` calls [`Renderer.render`](../../src/gpu/renderer.ts). [`WaveGrid.advance`](../../src/gpu/solver.ts) uploads those impacts once. [`integrate`](../../src/gpu/waves.wgsl) alternates two buffers across substeps, applying the impacts on the first.
3. The renderer draws the [falling sheet](../../src/gpu/falls.wgsl) into the scene. The [pool](../../src/gpu/pool.wgsl) samples scene color and depth for refraction. Drawing spray afterward keeps it visible at the waterline. [`finish`](../../src/gpu/post.wgsl) grades the image before any optional display filter.

4. At lower [render scales](../../src/sim/device-budget.ts), a single [spatial display pass](../../src/gpu/reconstruction.ts) follows the final blend. The [shader](../../src/gpu/reconstruction.wgsl) gathers twelve samples per output pixel. Native frames skip the pass.

When adding a shader parameter, keep the renderer’s packed values in the same order as [`Globals`](../../src/gpu/common.wgsl). [Render tests](../../tests/rendering.test.mjs) show how to inspect uploads and draw calls.

## Controls and tours

![A slider edit and a timed tour can each update Lab.settings. Scene saves use these base values. LFOs and the detector shape Lab.live for playback.](settings.svg)

Move **Flow rate** in [Quick](../../src/ui/inspector.ts). [`FlowSlider`](../../src/ui/fields.ts) emits a composed `tune` event. [`CascadeLab.change`](../../src/main.ts) applies [recipe and macro edits](../../src/sim/recipe.ts), then [`retune`](../../src/sim/modulation.ts) preserves oscillator phase. In A/B mode the edit goes to the [active endpoint](../../src/sim/crossfader.ts).

- **Playback** uses `liveSettings` to sample routes before applying [ice and liquid mixing](../../src/sim/environment.ts). Keep edits on the base settings so a moving slider retains its starting value.
- **Tours** run through `advanceSlides` before physics. [`TourPlayer`](../../src/sim/tours.ts) times the hold. [`SlideTrack`](../../src/sim/slides.ts) supplies the same transition frame to graphics and sound.
- **Sharing** uses [`sceneJSON`](../../src/sim/config.ts) for settings, camera and CPU state. [Custom scene links](../../src/sim/share.ts) store changes against a preset and omit ordinary thrown bodies. Files and links both rebuild the GPU grid. [Shared documents](../../src/sim/shared-document.ts) add an optional title, maker or pack around the same scene and tour formats, and check all of it on the way in. [Gists](../../src/sim/gist.ts) are read from two GitHub hosts at addresses built from a checked ID. The [`<scene-sharing>`](../../src/ui/scene-sharing.ts) window previews them before anything changes.

For incoming URLs, [`readLink`](../../src/main.ts) sends `#p=` and `#scene=` through `Lab.applyScene`. Tour links (`#t=` and `#tour=`) go to `openTour`, which starts at the first scene. `playTour` flows in from the scene on screen.

### Shared controls and previews

[Scene search and Apps](../../src/sim/library-search.ts) use the same keyword rules. Both render [Lit controls for stars and tags](../../src/ui/library-controls.ts). Each library validates saved IDs against its own catalog and writes its own browser storage key. The [Apps caption](../../src/ui/app-caption.ts) follows the displayed app ID while the pointer moves between entries.

The [hold directive](../../src/ui/hold-action.ts) separates selecting a tool from opening a [tool face](../../src/ui/tool-face.ts). Apps and the bottom bar address the same window. [Campfire](../../src/ui/campfire.ts) edits existing scene parameters. Its drawing uses [the simulation’s heat, draft and spark calculations](../../src/ui/campfire-scene.ts). Both fire editors send douse and relight to the same [quench state](../../src/sim/steam.ts).

[Window motion](../../src/ui/window-motion.ts) registers desktop panels with [the stack](../../src/ui/window-stack.ts). A [single blurred presentation](../../src/ui/studio-glass.ts) can cover the open windows and Simulation. Sampling a color clears that layer. Waterfall Designer can offload [filament drawing](../../src/ui/designer-raster.ts) while the main thread owns projection and picking. See [the measurements](../reviews/FIELD-GUIDE-32.md#window-cost).

## Sound and sidechain

![The stereo mix feeds speakers, optional recording and the Mix detector. External inputs feed analysis only. Water events reach the same follower directly. Its value drives modulation.](audio.svg)

The [Mixer](../../src/ui/mixer.ts) and the inspector reuse the same Lit strip and setting events. The [channel EQ](../../src/ui/channel-tone.ts) uses the same [interactive plot](../../src/ui/eq-plot.ts) as the six-band master. The [mixer definitions](../../src/sim/mixer.ts) determine strip order, routing and reset values.

Enabling sound starts [`FallsAudio`](../../src/sim/sound.ts). [`SoundMixer`](../../src/sim/sound-morph.ts) can crossfade two [studios](../../src/sim/sound-studio.ts) while recording stays connected to one stereo output.

[`Sidechain`](../../src/sim/sidechain.ts) listens to one source at a time. Mic, Tab and File feed analysis only. Water uses physics contacts and an optional [waterfall pickup](../../src/sim/environmental-water.ts), so it works with sound off. Both paths scale the follower level by depth. [Modulation](../../src/sim/modulation.ts) reads `chain.value` on routes with bit `16` set.

To trace a silent response, start with [the detector tests](../../tests/sidechain.test.mjs). They cover input isolation, simulated contacts and signed routing.
