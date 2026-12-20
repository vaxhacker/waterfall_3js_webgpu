# Cascɐdè release checklist

[Play the public build](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Full feature inventory](FEATURES.md) · [Controls and walkthrough](GUIDE.md)

This tracks changes since the first public 228-scene edition. A checked item means the stated work or check has happened. The publication and hardware sections track where it has actually been tried. [FEATURES.md](FEATURES.md) keeps the original simulator requirements and the limits of each model.

[Release plan](ROADMAP.md) · [Current studio checklist](STUDIO-CHECKLIST.md)

## 1.2 • Water and studio

- [x] [Independent audit](docs/TEST-AUDIT.md) passed the original 18 checks. Add permanent regression tests for legacy effect settings, stale reads from Probe, release during a fade, fractional timing, controller steps, collision terrain and reverse drainage.
- [x] Check the [417 scenes and 55 tours](CATALOG.md). Inspect 105 [paired views](docs/reviews/SCENES.md) and [29 Chrome renders](JURY.md#check-the-camera-in-chrome), including every new shot. The gallery contains renders taken in different phases of development.
- [x] Confirm 1,985 settings appear in the Lit control audit. All 1,839 mappable sliders expose a route. Test search, macro assignments, banks, animated previews, multiple themes, PNG import, stick, landing point and camera controls.
- [x] [Measure the audio](docs/audio/REVIEW.md) from 417 scenes. Check [55 tours and 379 exits](docs/audio/TOURS.md), stereo peaks, a 15-strip mixer and the channel EQ. Browser checks include simulated capture, permission failures and muted inputs.
- [x] [Compare native rendering](PERFORMANCE.md#spatial-reconstruction-in-12) at three lower scales on ten views. Test a 4K probe against a smaller stage. Exercise Auto fit, temporary startup, a manually saved 640-pixel limit and a 16K scene request. Check open, search, cancellation and repeat preview latency.
- [x] [Document scene state, rendering and audio](docs/architecture/README.md). Validate links to the diagrams, pictures and catalog. Verify the AGPL-3.0-only metadata in the public source.
- [x] 446 automated checks passed in the 1.2 candidate, along with 39 browser audio tests. [Sound and music](docs/audio/QA.md) explains the measurement method.
- [x] Publish [1.2.0 source](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4ab55c6) and [Pages build](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50581470949). Cold start, update deferral and reload recovery passed in Chrome. The release matched all 43 files and both entry URLs, including the lightweight start.

## Maintenance updates

- [x] **1.1.4** Pass 309 tests, lint at error level and TypeScript. Test the dedicated macro button, keyboard, drag, mobile layout and 15 toolbar widths. Verify contrast and zero redraw requests from theme changes across 33 desktop styles and Lagoon on a paused shot. Check 1,707 controls and 1,594 modulation destinations.
- [x] **1.1.4** Verify adaptive music at 10, 24, 60 and 120 Hz with three input levels. Check one-click responses, undo, manual routes, detector silence, the Drop tool, hidden fire and arrow navigation in Chrome. Inspect 1,707 controls with 1,594 modulation destinations.

- [x] **1.1.3** Test a 16K Ultra request under a 640-pixel ceiling, keep the original request intact, reload and check a light start. Test Auto resolution with Retina and portrait dimensions and frame caps at multiple refresh rates.

- [x] **1.1.3** Exercise eight macros on all 400 presets. Check 1,704 exposed controls, including 1,591 modulation destinations. Check versioned links, recall, search and named route displays.
- [x] Verify A/B motion at 10–240 Hz, fast direction changes, endpoints, saved glide and older links.
- [x] Check hosted and local-file scene preparation. Confirm inactive hemp geometry stays out of a Rain on the Desktop draw and switching themes leaves open windows in place.
- [x] Check stereo sidechain detection at five input sample rates. Test missing audio and disconnects with simulated devices.
- [x] Check animated export handoff and decoding. In isolated Linux Chromium 154 a three-frame animation copied as ordinary PNG pasted as one frame. The original file retained all three.

- [x] [Version 1.1.2](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bc2bd18) published on [Pages](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50559335286). The default address and 44 published files matched the local build byte for byte.

- [x] Keep Boiling Mud Flats audible at zero flow using existing bubble, grain and response controls. Require an open output path in every factory scene.
- [x] Connect tab audio to the existing sidechain. Check quiet audio, cancellation, no-audio selections, disconnect, device changes and a stale grant in Chrome using synthetic streams.
- [x] Render all six [audio visualizers](renders/Audio-visualizers.webp) at rest and under modulation. Verify a −72 dBFS test signal moves Signal Check and silence closes the detector.
- [x] Align Saturn’s pole and ring plane across 1,500 consecutive frames. Separate the solar elevations in Double Exposure and refocus Silver Meadow.
- [x] Check 400 scene links and 52 tour links for uniqueness. Keep the six new presets at the end of the library.
- [x] **1.1.1** Reproduce an unstable reverb return before the master limiter. Isolate the delay loop and test wet impulses at 44.1 and 48 kHz over three decay settings. Verify [the published patch](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/6d09463) against all 44 hosted files.
- [x] **1.1.2** Copy an image after copying a URL. Verify a second Chrome tab receives one PNG and no text using the toolbar, Scene JSON, Shift+C and Ctrl+C. Keep the full-size restorable file on **C**. Exercise clipboard refusal, retry and ordinary text selection. Discord desktop and the operating system clipboard remain untested.
- [x] Put Loop in the tour picker and player, keep it on for all built-in tours, and allow a single pass. Keep the dedicated one-minute Showcase separate.
- [x] Retain 80s cartoon and merge the two Anime finishes into a single slider. Preserve the existing scene, A/B and tour links. Check 18 texture modes, 1,696 numeric controls and 1,583 modulation targets.
- [x] Separate the flooded floor surfaces in Platform Zero and check the same moving camera with reflections turned on and off.

## Release 1.1 at a glance

- [x] Rebuild the [catalog](CATALOG.md) with 394 scenes, 51 tours and 351 cues. Generate 445 distinct short links and check each ID against the app.
- [x] Capture a new [waterfall loop](renders/Hidden-Sanctuary-motion.webp), startup clip and [contact sheet](renders/Gallery.webp). Review each scene as a still. Sample 41 illustrated and retro shots at entry and after 7.25 seconds.
- [x] Add the [GNU AGPL v3 text](LICENSE) to the source repository, package metadata and hosted manifest. Preserve [third-party terms](public/THIRD-PARTY-NOTICES.txt). Link source, license and release number from Help.
- [x] Add eight industrial beds, controlled sheets of honey, maple syrup and molasses, an editable fog jet and wind machine, a fire and snowfall interaction, and a Whitewater panel.
- [x] Add the Last Starwood, Headwaters, Sugar House, Worlds on a Wire, Idle Time, Julia After Rain and Second Shift tours. Expose their changes as settings. Check 19 texture modes, 44 themes and the animated loading marker.
- [x] Test feedback modulation past 30 seconds while moving the crossfader. Preserve phase across a save and restore. Recover valid entries in a damaged local tour library.

## Illustrated worlds

- [x] Review the [artist-by-artist checklist](ART-DIRECTION.md) with 15 references, named shots, technique notes, visual checks and the three illustrated tours.
- [x] Check monochrome, single-ink, split tone, scratchboard, the cel and DOS adventure looks, plus the checkerball and floor in isolation and with other themes.

## Live fix 1.0.1

- [x] Break the two-frame stall when WebGPU queue notifications arrive in batches. Keep a hard bound on pending work. Use the same pacing policy for animated scene previews.
- [x] Replay 100 ms notification batches and alternating 120 Hz and delayed notifications in deterministic tests. Cover missing timestamps, software adapters and a stopped device.
- [x] Make the performance monitor and downloaded score show the available adapter identity, output range and timing support. Identify SDR operation when the browser cannot enable extended output.
- [x] Set the HDR shoulder in linear light before sRGB encoding. Check 2,048 GPU ramp samples at 1×, 1.25×, 2× and 5×, including black, highlight monotonicity, midtones and the peak ceiling.
- [x] Pass 122 tests, strict TypeScript, a production build and the three-scene Quick check in Chrome. Publish [817c8ca](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/817c8ca) and verify all 43 public files.
- [ ] Confirm the reported Firefox spikes on the original hardware after reload. The GPU timings in the original 4K run cannot establish the new frame rate.

## Water, contacts and motion

- [x] Give the river its own toggle, joined or independent flow controls and a continuous transition over the lip. Keep river geometry, hit testing, foam, wetting and upstream camera paths consistent.
- [x] Pick the upstream water or exposed bed with tools, drop bodies there and carry wakes toward the fall. Exercise skip, pour, toss, splash and the handoff to the pool.
- [x] Give the fall a signed direction and transport changing discharge down its height. Smooth the bottom-heavy beat in the nine Electronica shots while preserving light modulation.
- [x] Add whirlpool circulation and drawdown to the water, waves and body motion. Expose the vortex center, rotation, core, foam and arms.
- [x] Add flowing sand and a liquid mixer. Keep both fluids editable. Exercise all 289 pairings, endpoints, physical properties and serialization.
- [x] Add shaped, colored skipping stones, spin and English, drop-down controls, scheduled skips, scatter, glowing trails, detailed spray and impact rings.
- [x] Deepen the fire, steam and quench controls, with separate behavior for the stick and fire. Keep the shared acceleration and collision model for drops, stones, balls and buoyant objects.
- [x] Review the [crest, sheet and pool](renders/River-to-pool.webp) in the photo materials. Inspect streaks, highlight roll-off, foam, caustics, wet rocks, ice and reversed flow. Use the [fidelity notes](FEATURES.md#fidelity-and-validation-limits) for physical limits.

## Living worlds, lights and lenses

- [x] Add editable growth timing, progress, spread, direction, looping, hanging and climbing vines, leaf size, wind, flowers and pigment. Attach creepers to actual supporting triangles. Keep window glass and light fixtures clear.
- [x] Apply moss, damp mold, lichen, fungal threads and foxfire to natural and built surfaces. Add airborne glitter to the particle controls.
- [x] Check growth at zero, peak and retreat. Verify the terrain cache changes when enabling vines, the foliage draw boundary, and probe tags for stems, leaves and flowers. Keep full hardware frame-budget checks below.
- [x] Revise Power station with warm rooms, window depth, mullions, worn masonry, gates, beacons, stack lighting and controls for light cast onto the water.
- [x] Add terrain variation, distance layers, surface texture detail, foliage transmission and mineral deposits. Revisit cave intersections, altar support, pyramid geometry, walls, sky and river framing.
- [x] Add focal-length choices, sensor, aperture, shutter exposure and interactive focus. Add controllable light cones in mist, lamp flare and veiling glare.
- [x] Replace the default medieval frame with an editable pigment and paper treatment. Keep earlier retro, console, voxel, ink, film, fantasy, photo and Ultra modes selectable.
- [x] Complete Matrix rain, ASCII sky, polished pipes, vector tunnels, ribbon trails and the desktop aquarium. Give every effect a visible way to rebuild it and switch it off.
- [x] Add a directional fan and pulsed fog jet. Verify position, local falloff and independent particle ranges. Test paused and resumed weather clocks.
- [x] Add urban cyberpunk falls, sewage and toxic runoff, rusted burning barrels, industrial lighting and controls for each. Verify extinguishing and reuse in unrelated scenes.
- [x] Build Skycity with adjustable elevated islands, towers, spillways and a moving cloud layer.
- [x] Tour all eight planets. Make atmospheric haze, cloud decks, planetary surface, bands, lighting and rings editable across scenes. Verify Earth, Mars, Venus, Jupiter, the outer planets and older lunar presets.
- [x] Create an original tour of Mesoamerican settings, including stepped Maya-inspired terraces and a highland twin shrine, with editable architecture and scaled landscape details. Include Splayed upon the Chac Mool.
- [x] Build Moonfall with an original lunar disc, a high overhead canopy and blue crystal magic. Give the moon, veil and shards their own controls, lighting, camera compositions and tour.
- [x] Add a DOS/EGA adventure look with adjustable pixel grid, palette and dither. Check both a fantasy landscape and an original science-fiction comedy setting.

## Sound and modulation

- [x] Separate making sound from listening. Offer microphone input, local audio, internal output and water impacts. Keep the visualizer usable with speakers silent. Route droplet hits through the same threshold, filter and envelope path.
- [x] Provide microphone permission instructions, fake input coverage, detector recipes with suggested routes, incoming and outgoing EQ, and controls for gain and envelope timing.
- [x] Give all four oscillators editable ranges, curves, polarity and scale, including speed and sound controls, self-modulation and cross-modulation. Hold a mapping for details.
- [x] Add the channel mixer with meters, mute, solo, gain, pan and sends. Add Euclidean percussion, beat choices, drones, granular textures, optional macaw calls, wordless voices and carrier tones.
- [x] Add measured and synthetic reverb choices, outdoor and unusual rooms, plate and gated sounds, predelay and very long tails. Check decay, stability, mute and routing in browser audio tests.
- [x] Give microphones and local files an optional compressor before detection. Verify bypass, input metering, saved controls, recipes and separation from Water, Mix, speakers and recordings.
- [x] Check tempo search, both clock paths, range entry, amount, scale, curve, mic mode and compressor bypass from a fresh profile.

## Scenes, shows and interface

- [x] Make Tours accessible from the main screen. Use the same player for Showcase. Keep editing behind a disclosure. Preview early and late shots from each tour in a tiled tooltip.
- [x] Add a reversible A/B scene fader with selection, live scrubbing, swap, timed motion, return and keep. Preserve independent scenes during a blend.
- [x] Support direct Load and Morph to, a long-press morph editor, timed and shuffled playback, cuts, glitch transitions, adjustable envelopes, short chained morphs and live previews.
- [x] Add setting paths, search tags, active-scene positioning, a version label and reusable Lit controls, slider banks, route lists, recipes, tool popovers and progressive loading UI.
- [x] Refresh existing scenes and art direction. Review the named problem shots including Copper Mine, First Snow, Moth Light, Ember Grotto, Before the Plunge, The Melt Line, Altar of Ice, Obsidian Forge, The Dreaming Reef and the industrial scenes.
- [x] Keep classic, Briarfall, world and imaginary falls, fractal and glitch shows. Add Environments.
- [x] Build the **Myst-inspired tour, The Meridian Isles**, with eight original scenes from Vesper Quay to First Boat at Daybreak. Make all eight searchable by “Myst” and expose the lighthouse, skiff, tide mill and star lock in World › Meridian Isles.
- [x] Reproduce the red and cyan ring in Sunset in Misprint. Compute ink separation after tone mapping to keep the sun clear of colored halos. Inspect all twelve Comic ink scenes and check at maximum plate offset.
- [x] Finish the minimalist, light and flare, screensaver, psychedelic, big-beat, ambient and chant sequences. Include the sound and interface style with each scene. Give the new effects searchable tags.
- [x] Combine Showcase, Slideshow and programmable tours under one Tours menu, sharing the player and keeping the F shortcut.
- [x] Add independent fade-in and fade-out curves, a configurable fade color and light transitions. Cover legacy presets and the hover preview.
- [x] Feature Julia fractals in standalone scenes and surface reference terms in both scene and tour search. Test the search for Myst, Julia, Portland, FSOL, Digital Blasphemy and musical influences.
- [x] Review all 394 stills and selected moving views. Rebuild the opening atlas and exercise live tiles, hover previews, keyboard navigation, reduced motion and handset layouts.
- [x] Recreate every preset and tour cue from available controls. Verify every slider has a tooltip, a path and an eligible mapping or a documented reason for static geometry.
- [x] Inspect the new Windows 3.11, Workbench and Aqua captures. Check selected-tab contrast with the computed desktop colors. Verify the title bars in 33 classic desktop themes and restore Lagoon at the end of the sweep.

## Sharing, testing and publication

- [x] Offer compact links for scenes and tours, preserve older links, include edited settings and camera state, and test restoration, versioning and invalid inputs.
- [x] Keep JSON, embedded PNG metadata, optional audio recording and instant replay. Add clipboard snapshots, animated GIF and PNG output, and browser-safe fallbacks for unsupported clipboard formats.
- [x] Improve frame diagnostics. Measure loading, preview response, the first transition and later transitions. Separate CPU submission, GPU pass timing and actual frame pacing.
- [x] Run the linter, strict TypeScript, production build and complete Node suite on the final sources. Exercise the browser flows including startup, update recovery, playback, projection, crossfading, export, live tiles, input, audio and scoring.
- [x] Update screenshots, controls, model limitations, performance measurements, public links and the release number in the docs. Check all generated file references.
- [x] Publish [source 0926931](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0926931) and [Pages 81eaf45](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/81eaf45). The [deployment](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50549198182) succeeded on 19 December 2026. Check the ordinary [play URL](https://vaxhacker.github.io/waterfall_3js_webgpu/) and compare all 44 public files with build `e4fa4619fb3c58da`. All matched. Verify the GitHub README, animated cover, license, guide and catalog independently.

### Release 1.1 measurements

- [x] Pass 266 Node tests with no failures or skips, strict TypeScript and the production build. Biome returned zero errors, 419 warnings and 228 informational diagnostics across 385 files. Non-null assertions account for 379 warnings.
- [x] Run the automatic update test in Chrome. Defer the notice, resume its countdown, load a new marker and recover the prior flow and paused state.
- [x] Measure two laps of Showcase after preparing the opening. The measured CPU portion of the second opening fell from 366.5 to 10.3 ms. The [study](PERFORMANCE.md#returning-to-the-first-scene) includes slower frames on the first lap.
- [x] Compare the second clean build with the release folder. All 44 hosted files, the generated manifest and the single-file edition matched byte for byte.
- [x] Check 11 fixed views in Chrome 154 at High and 768 × 432, including Hidden Sanctuary, A Fire in the Snow, Victoria Falls, The Last Bend, In the White Room, Maple After Rain and Flood Control Room.
- [x] Run the [CPU workloads](PERFORMANCE.md#where-version-11-spends-cpu-time) using the real terrain. Test the selected-tab colors after applying each classic theme.

## After the 1.1 deployment

- [x] [Audit the test suite](docs/TEST-AUDIT.md), rerun 18 edge cases and record remaining gaps and test environments.
- [x] Improve waterfall physics at the lip, in flight and at impact. Test continuity for alternate profiles, ice and reverse flow.
- [ ] Explore surveyed terrain where reliable elevation data and reuse terms are available.
- [x] Compare the [spatial reconstruction pass](PERFORMANCE.md#spatial-reconstruction-in-12) with native rendering in software WebGPU. Check frame differences in motion, hatching, contrast and native bypass.
- [ ] Record hardware timings for reconstruction at 1080p and 4K.
- [x] Add eight customizable macro controls per scene with editable target ranges and shareable mappings.
- [ ] Add A Wizard’s Palace with a floating hat, plus an original flooded-tomb adventure with early polygon and photorealistic treatments.
- [x] Build original algorithmic rhythm and noise studies with Autechre and Merzbow as reference points. Keep signal levels bounded and start muted.
- [x] Expand environmental sidechaining through the existing water input. Tie the reverb response to the surroundings.

## Design research

- [x] Study an optional timing strip in **Tours → Edit tour**. Keep the cue list and player intact. Explore one automation lane at a time, with the existing LFO and sidechain controls. Implementation is deferred.

## External checks and later work

- [ ] Hardware validation remains open for real HDR presentation, a sustained RTX 4090 run, full-size 16K browser capture, physical microphone and listening tests. Software captures and simulated clocks have different scopes.
- [ ] **Deferred by request**. Keep slit scan, Ghost River and time-stop experiments on hold.
