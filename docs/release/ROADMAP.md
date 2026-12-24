# WaterfallSim release plan

[Play](https://thewaterfall.co/) · [Start light](https://thewaterfall.co/?lite=1) · [Scene review](STUDIO-CHECKLIST.md) · [Picture comparisons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SCENES.md) · [Shipped features](../FEATURES.md) · [Release evidence](RELEASE-CHECKLIST.md)

Check **Help → Version** to identify the running build. A checked feature has passed its named check. See the [review of 400 scenes](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/JURY.md) for the original measurements. Publication has a separate check in every release. The order below is the release schedule. A build advances after its tests pass. Hardware claims require a run on that hardware.

| Release | Focus | Ship gate |
| --- | --- | --- |
| 1.1.3 | Device caps, macros, smoother A/B and scene changes | [Published](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/7af589a) |
| 1.1.4 | Music sensitivity, main toolbar and interaction fixes | [Published](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/ec30700) |
| 1.2 | Water, optics, studio mixer, art and performance | [Published](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4ab55c6) |
| 1.2.1 | Motion quality, macro banks, mixer and Photo | [Published](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/3097cf1) |
| 1.3 | Surface zones, music visuals, two-world rendering and tours | [Published](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/7e4e416) |
| 1.4 | [Modular studio, water and sound instruments, mixer and world simulation](STUDIO-CHECKLIST.md#feature-overview) | [Release checks](RELEASE-CHECKLIST.md#14--studio-instruments-water-and-world-simulation), mixed catalog review and automatic publication after verification |
| 1.5 | [Branching history, timeline extensions and living weather](#15) | Preserve earlier edits and reopen the same tour with the same timing and weather |
| 1.6 | [Twitch and social sharing](#16) | Preview and share clean output, with explicit control over the destination and sound |

## 1.1.4 • Immediate fixes

- [x] Make **Macros** a dedicated toolbar button beside Tours. Keep the K shortcut and a separately movable, foldable Lit window. Remove the duplicate eight-slider bank from Simulation. Preserve search, pins, macro assignments and storage.
- [x] Put **Open audio visualizer** on Quick for every scene. Add Whole track, Bass hits, Cymbals and Long swells to the shared tab, file and Mix inputs. Preserve existing manual routes, support undo and display live destination values.
- [x] Add automatic sensitivity, loudness memory and music integration time. Test 10, 24, 60 and 120 Hz, three input levels, a dense sustained bed, stereo cancellation, low-level noise and recovery after silence.
- [x] Keep sidechain capture local. Test cancellation, disconnection, switching inputs, no audio, saves and microphone exclusivity.
- [x] Move Stick into **Drop**. Keep keyboard 6, picking, lifting, heating, tossing and quenching. Selecting the stick leaves the fire alone.
- [x] Navigate Tours and Presentations with ← and →. Preserve focused controls and Escape.
- [x] Check the toolbar in Chrome at 15 widths from 320 to 1440 pixels, including every breakpoint. Pass all 309 automated tests, TypeScript and lint at error level.
- [x] [Pages deployment](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50571328358) passed. Verified the root URL, lightweight URL and 44 hosted files against build `2a241c7fd21b1c8b`.

## 1.2 • Water and studio

[Technical audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TEST-AUDIT.md) · [Audio measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/QA.md) · [Tour playback](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/TOURS.md) · [Architecture](../architecture/README.md)

### Verified in 1.2.0

- [x] Compare the new conductor reflectance in the shader to the CPU across 20,480 cases. Maximum power difference was 0.00000028 with software WebGPU. Verify the public mercury controls and both bow angles in Live Equations.
- [x] Cast three refracted solar bands into the pool. Verify the single-ray fallback on Low, the disabled path and the color peaks on the GPU.
- [x] Check the GPU layout at the boundaries between the planet, jet, Skycity and water optics. Revisit the five classic 3D scenes on widescreen and 4∶3 screens after a partial rebuild briefly clipped the pool.
- [x] Check mesh limits, mixed liquids and pure syrup and metal. One skin replaces three for the pure pours, saving two thirds of the sheet geometry.
- [x] Test nine scenes in **Inside the Drop** at two points in time. Check the active lens, manual focus, motion and zoomed Copy URL framing.
- [x] Check the public controls and saved links for all 43 suspended-sphere settings. Compare 16,384 GPU measurements of ray chords, refraction and touching surfaces to analytical references.

### Fall, pool and lens

- [x] Anchor the upper river, sheet and frozen roots to the same lip. Test flat, offset, curved, reversed and icy falls.
- [x] Resolve the bank foam tab, separate contact pressure for split streams, roll the pool at impact and vary it with liquid properties. Inspect the remaining thin film edge on extreme pleats.
- [x] Launch droplets from the actual tongues of water. Check wind, drag, sunlight and gravity over 262,144 GPU trajectories.
- [x] Give the sheet volume through the middle, increase backlit edge transmission, preserve darkness in deep water and protect the existing pool.
- [x] Check solar caustics and moonbows with camera, light angle, spray density, rain and quality controls. Compare close passes and silhouette edges under motion.
- [x] Check universal object contact, stick, checkerball, rain and upstream impacts. Verify picking, fire, buoyancy, wakes, replay and save.
- [x] Add close-focus optics with working distance, magnification, lens extension and controllable focus travel. Photograph water, honey, maple syrup and molasses at macro scale.
- [x] Refine mercury as reflective liquid metal. Check that highlights, beads, density and flow remain distinct from stone, chrome and water.
- [x] Add a family of suspended liquid lenses. Expose number, size distribution, movement, tension, coalescence, appearance, light and refraction. Build an original electronic sleeve-art tour.

### Sound and controls

- [x] Give songbirds and crickets separate controls and mixer paths. Check the synthesized voices in browser audio renders.
- [x] Test a floating 15-channel console with meters, gain, pan, mute, solo, sends and direct source activation.
- [x] Add **Mixer** beside the other primary tools. Give the floating console a playable graphic EQ, theme-specific styling, keyboard access and narrow layouts.
- [x] Check uninterrupted audio across jumps, tours and A/B. Tame tonal peaks, excess roar and abrupt stereo and level changes. Verify area reverb, local water pickup, external compression, simulated mic and tab permission outcomes. Physical devices still need checks.
- [x] Give 300% Electronica its matching tempos, distinguish forests, birds, fires and alien scenes, and produce original dub techno, fractured electronic and noise studies.
- [x] Verify animated GIF and APNG handoff. Test whether an actual file survives a drag to another origin. Keep a reliable download fallback and describe Discord limitations.

### Scene and engineering review

- [x] Collect 400 browser frames and 400 stereo renders. Have three independent reviewers score each. Sound scores use PCM measurements and patch settings. Human listening remains separate.
- [x] Publish scores and disagreements. Revisit the lowest-scoring scenes in motion and using a second angle. Track all named scenes in the [studio checklist](STUDIO-CHECKLIST.md).
- [x] Complete the Skycity, industrial, ink, low-poly and planetary passes. Protect the island, painting and close-up favorites.
- [x] Profile Rain on the Desktop, transitions, opening windows and the preset library. Limit live preview work and verify it cancels when closed.
- [x] Add automatic device tuning, conservative startup, timing samples after warmup, stable resolution changes, saved manual overrides, and **Recheck**. Honor Battery, Laptop, Balanced and Unrestricted.
- [x] Confirm native bypass and one spatial pass across A/B reversals with preserved simulation buffers. Test 50% reconstruction on an HDR ramp, fine impulse, diagonal edge and constant fields.
- [x] Compare native and lower-resolution WebGPU rendering with edge reconstruction and sharpening. Check leaves, spray, contrast, motion, UI clarity and output size. Keep the native path.
- [x] Publish architecture diagrams, the test audit, frame studies, controls, gallery, license and release evidence. [Pages](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50581470949) passed. All 43 hosted files, the root and the light start matched build `93e2d4a1fd45b23a`.

## 1.2.1 • Macro performance, mixer and Photo

- [x] Add eight named variations to every macro bank and individual fader choices. Preserve manual assignments, automation, device storage, links and a neutral reset. Hold to audition, release to restore or tap to keep a setting.
- [x] Move channel levels, master and output EQ into the floating Mixer. Jump straight to the correct strip and band from search. Keep input EQ with Audio input & sidechain. Check pins, saved mixes and all automation paths. Let Probe temporarily solo a source without changing its recipe.
- [x] Remove redundant camera, plant, material, lighting, ice and motion controls. Keep Quick shortcuts and contextual actions. Test the resulting paths and rendered controls.
- [x] Add browsable tag groups with live result counts, combinations, Find similar, keyboard support and clear actions to the library.

- [x] Add an editable, 13-cue [Macro Sessions](../GUIDE.md#scene-macros) tour with a direct button, automatic fader display and manual takeover.
- [x] Reconcile the catalog, public links, acoustic and art reviews and surviving macro banks after removing ten scenes.
- [x] Review all 407 scenes and their eight macro controls, including extremes and simultaneous moves. Rework repeated banks and weak compositions.
- [x] Reduce spray flicker, glitter at grazing angles on wet stone, leaf shimmer and shadow artifacts at the waterline. Compare the same camera paths at multiple resolutions.
- [x] Add a separate Photo action. Freeze the shot, accumulate 8–32 subpixel exposures, show progress and allow cancellation.
- [x] Use overlapping full-view samples for large images so reflections and filters can see the whole scene. Compare with a single full view, include scene settings in the PNG and restore playback and device limits.

- [x] Expand the physical bow controls, interference arcs, shadow-band contrast and mist coverage. Add editable rainbow studies including Double Rainbow All the Way.

## 1.3 • Zoned images, live music and tours

- [x] Improve aerated waterfall foam, moving seams, splash rafts and drainage. Add scale, age, density, shape, lighting and persistence controls. Compare moving close views and reflections.
- [x] Add an ambient tour drawing on Black Moth Super Rainbow, The Seven Fields of Aphelion and Biosphere. Contrast weathered keyboards, long decays and cold open space with a warm foreground.
- [x] Add ambient and lo-fi sound and picture studies with atmospheric audio modulation. Support continuous environmental followers plus one-shot triggers with thresholds, cooldown and envelopes.
- [x] Rebuild The Windmill Demo with directional sails and a working head assembly. Simplify Three Windows Past Midnight around a single visual idea and check the scene in motion.
- [x] Rebuild The Drowned Forge as a working water-powered forge. Research wheel, paddles, bearings and hammer, then verify water and moving machinery meet.
- [x] Rework bone architecture and skulls in close, wide and moving views. Validate lighting, contact, recognizable anatomy and useful adjustments.
- [x] Add fluorescent fixtures with Kelvin and tint, spatial falloff, independently phased flicker, failing starts and outages to liminal spaces. Support steady light and reduced motion.
- [x] Expand the eyedropper with a loupe, point and area sampling, a color ramp from a drag and transfer to a selected zone. Verify it against pixels from the live image.
- [x] Add bus glue with an external key, Mid/Side EQ with solo and live spectrum and waveform, tape simulation with selectable IPS, saturation, warble, wow, flutter and hiss and independent returns. See [audio checks](RELEASE-CHECKLIST.md#studio-sound-expansion-in-13).

- [x] Bring old graphics tools to moving water. Build indexed gradients, palette range cycling, dithering and stencils with editable colors, limits and speed.
- [x] Create original scenes and an editable tour drawing on 1990s drum and bass sleeves, the early computer landscapes on Software records and the desert observatory on Air’s *10 000 Hz Legend*. Pair them with breaks, ambient voices, palette motion and macros.

- [x] [Trace dye](../DYE.md) from a picked river point through the lip and airborne stream into the pool. Add pulse and continuous feed, dose, width, mixing, decay, color, reset and a fluid travel test.
- [x] Classify sky, stone, plants, pool, waterfall, spray and props. Check mixed coverage at the lip, through mist and along moving leaves. Keep the base pass inexpensive with zones off.
- [x] Add a ring beside each compatible slider. Use proportional amounts for strengths, angle offsets for hue and direct blends for A/B. Include reset, copy, solo, keyboard operation and selection by Probe.
- [x] Retire the nested motion masks and group editor from [K0LORS](../COLOR.md). Keep existing files readable and expose material color directly.
- [x] Split the existing environmental pickup into independently routable crest flow, impact energy and airborne spray. Use the sidechain controls and keep the combined pickup. Check muted operation, pausing, replay, impacts and gallery handoffs.
- [x] Bind zones to grading, glow, distortion and transparent fractals. Share controls through LFOs, macro routes, sidechain, saved links, scene loads and morphs. Keep gravity and physical contact common.
- [x] Add **Through water** to A/B. Show the second rendered world through the sheet, pool and big droplets. Preserve A outside selected areas. Verify endpoints, reversals, frozen orbit and low-cost B resolution.
- [x] Add independent bass, midrange and treble responses to the existing sidechain, live meters and editable mappings. Author external music presets with transparent Julia lenses, moving feedback trails and beat-responsive spray.
- [x] Make the visuals follow a song across a tour. Assign intensity to an editable slot in the ordinary eight-macro window.
- [x] Use the existing tour editor for reusable camera moves, including close pool, spray and pullback shots. Keep editing folded until requested.
- [x] Add **Match** to tours and A/B. Align lip, impact or chosen points. Check framing, occlusion, camera limits, reversibility and fallback to ordinary transitions.
- [x] **Hold the drop** stays optional. Look for a fresh accent in the final interval before the cue deadline. Never extend a cue for missing, silent, late or disconnected audio.
- [x] Leave the editable introductory tour available by choice in Tours. New visits stay on the selected scene. Respect explicit links, saved sessions, reduced motion, input and mute. Leave the current shot on exit. Check replay and update behavior.
- [ ] Validate controls, sharing, GPU cost and tour loops in a production build. Verify Pages.

## 1.4 • Studio and living environments

[Water rendering study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Rendering%20realistic%20waterfalls%20and%20rivers.md) · [Implementation measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/RIVER-FLIGHT.md) · [Instrument design study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/VST%20instrument%20design%20through%20time.md)

1. Integrate the shared studio windows and the first three instruments. Test the visible controls and actual output together.
2. Finish the console, audio input, effects, material editing and remaining sound instruments. Confirm that saved scenes retain their signal paths and all controls remain accessible.
3. Verify waterfall lighting, flow and contacts, then the extended environments below. Run the full tour, scene and performance checks on the resulting build.

See the [studio checklist](STUDIO-CHECKLIST.md) for current evidence. The steps describe work in the local build. Publication follows review.

- [x] Add [Flood Memory](../reviews/FLOOD-22.md). Raise the pool, let it recede, retain a damp line and wet moss, drain sheltered pockets and accelerate drying.
- [x] [Cross the waterline](../reviews/WATERLINE-23.md) with a continuous camera, refracted view of the sky, underwater bubbles, lens wetness and an audio filter. Expose controls to macros.
- [x] Finish [A Wizard’s Palace and The Sunken Meridian](../reviews/FLOOD-22.md#the-sunken-meridian). Use original architecture and controllable props.
- [ ] Check new scenes with the device cap, updated catalog, screenshots, tours, timing and share links. Verify Pages.

## 1.5

- [ ] Review envelope followers for sound effects and visual parameters. Use existing input selection and mappings. Keep external sidechain capture opt-in.

**Branching undo and redo, extensions to the tour timeline and living weather.** These are the next release priorities. The details below describe proposed acceptance checks.

- [ ] **Branching history.** Undo a scene edit, make a different edit and recover either version. A continuous drag is one edit. The global history identifies the scene, device or tour cue affected. Restoring sound settings must never open a microphone, unmute audio or resume a broadcast.
- [ ] **Tour timeline extensions.** The 1.4 editor already has a ruler, cue arrangement, transitions, camera moves and loop playback. Evaluate optional automation against the [timeline study](../TOUR-TIMELINE.md). Preserve existing tours, quick playback and JSON round trips.
- [ ] **Living weather.** Seed weather fronts with controllable buildup, peak, crossing, clearing, runoff, wind, light and sound. Test long loops, replay and transitions. Carry the weather presets with fictional place names into regional storm patterns.

## 1.6

**Twitch and social sharing.** Build on the [broadcast study](../TWITCH.md). The target is a workflow entirely inside the app.

- [ ] **Twitch.** Preview a clean output with optional simulator sound. Require an explicit action to go live. Check cancel, disconnect, reconnect, revocation and recovery of local work. Never serialize account credentials in a shared scene, tour or export.
- [ ] **Social sharing.** Preview the intended file or link, pick the destination and confirm exactly what leaves the app. Keep a local file option. Confirm supported formats and destinations on real clients before promising animated paste or direct publishing.

## Separate research and hardware checks

- [x] Document the Twitch plan. The goal is an in-app Go Live button with a clean canvas and optional stereo simulator sound. No live stream, token or account setup during research.
- [x] Complete the [tour timeline design study](../TOUR-TIMELINE.md) for the 1.5 editor. Slit scan and time stop remain deferred.
- [ ] Verify physical MacBook performance, RTX 4090 timing, Firefox pacing, HDR display response, a full 16K render and Discord attachment playback. Software rendering alone cannot settle those questions.
