# Cascɐdè release checklist

[Play the public build](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Full feature inventory](FEATURES.md) · [Controls and walkthrough](README.md)

This tracks changes since the first public 228-scene edition. A checked item means the stated work or check has happened. The publication and hardware sections track where it has actually been tried. [FEATURES.md](FEATURES.md) keeps the original simulator requirements and the limits of each model.

## Illustrated worlds

- [ ] Review the [artist-by-artist checklist](ART-DIRECTION.md) with 14 references, named shots, technique notes, visual checks and the three illustrated tours.
- [ ] Check monochrome, single-ink, split tone, scratchboard, the cel and DOS adventure looks, plus the checkerball and floor in isolation and with other themes.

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
- [x] Add flowing sand and a liquid mixer. Keep both fluids editable. Exercise all 169 pairings, endpoints, physical properties and serialization.
- [x] Add shaped, colored skipping stones, spin and English, drop-down controls, scheduled skips, scatter, glowing trails, detailed spray and impact rings.
- [x] Deepen the fire, steam and quench controls, with separate behavior for the stick and fire. Keep the shared acceleration and collision model for drops, stones, balls and buoyant objects.
- [ ] Finish the water shading pass. Check vertical streaks, crest joins, white clipping, pool edges, ice, vortices, caustics, glare, contact shadows and reversals against reference frames.

## Living worlds, lights and lenses

- [x] Add editable growth timing, progress, spread, direction, looping, hanging and climbing vines, leaf size, wind, flowers and pigment. Attach creepers to actual supporting triangles. Keep window glass and light fixtures clear.
- [x] Apply moss, damp mold, lichen, fungal threads and foxfire to natural and built surfaces. Add airborne glitter to the particle controls.
- [ ] Verify growth at zero, peak, retreat, through a preset change and in the probe. Check shadows, mirrored views, frame budget and the vegetation toggle.
- [x] Revise Power station with warm rooms, window depth, mullions, worn masonry, gates, beacons, stack lighting and controls for light cast onto the water.
- [x] Add terrain variation, distance layers, surface texture detail, foliage transmission and mineral deposits. Revisit cave intersections, altar support, pyramid geometry, walls, sky and river framing.
- [x] Add focal-length choices, sensor, aperture, shutter exposure and interactive focus. Add controllable light cones in mist, lamp flare and veiling glare.
- [x] Replace the default medieval frame with an editable pigment and paper treatment. Keep earlier retro, console, voxel, ink, film, fantasy, photo and Ultra modes selectable.
- [x] Complete Matrix rain, ASCII sky, polished pipes, vector tunnels, ribbon trails and the desktop aquarium. Give every effect a visible way to rebuild it and switch it off.

- [ ] Add a positionable, directional wind machine and pulse-driven fog with shared control routing. Check at rest, in wind, in a reflection and during pause.
- [ ] Add urban cyberpunk falls, sewage and toxic runoff, rusted burning barrels, industrial lighting and controls for each. Verify extinguishing and reuse in unrelated scenes.
- [ ] Build Skycity with adjustable elevated islands, towers, spillways and a moving cloud layer.
- [ ] Tour all eight planets. Make atmospheric haze, cloud decks, planetary surface, bands, lighting and rings editable across scenes. Verify Earth, Mars, Venus, Jupiter, the outer planets and older lunar presets.
- [ ] Create an original tour of Mesoamerican settings, including stepped Maya-inspired terraces and a highland twin shrine, with editable architecture and scaled landscape details. Include Splayed upon the Chac Mool.
- [ ] Build Moonfall with an original lunar disc, a high overhead canopy and blue crystal magic. Give the moon, veil and shards their own controls, lighting, camera compositions and tour.
- [ ] Add a DOS/EGA adventure look with adjustable pixel grid, palette and dither. Check both a fantasy landscape and an original science-fiction comedy setting.

## Sound and modulation

- [x] Separate making sound from listening. Offer microphone input, local audio, internal output and water impacts. Keep the visualizer usable with speakers silent. Route droplet hits through the same threshold, filter and envelope path.
- [x] Provide microphone permission instructions, fake input coverage, detector recipes with suggested routes, incoming and outgoing EQ, and controls for gain and envelope timing.
- [x] Give all four oscillators editable ranges, curves, polarity and scale, including speed and sound controls, self-modulation and cross-modulation. Hold a mapping for details.
- [x] Add the channel mixer with meters, mute, solo, gain, pan and sends. Add Euclidean percussion, beat choices, drones, granular textures, optional macaw calls, wordless voices and carrier tones.
- [x] Add measured and synthetic reverb choices, outdoor and unusual rooms, plate and gated sounds, predelay and very long tails. Check decay, stability, mute and routing in browser audio tests.
- [ ] Give microphones and local files an optional compressor before detection. Verify bypass, input metering, saved controls, recipes and separation from Water, Mix, speakers and recordings.
- [ ] Confirm that tempo search, distinct clocks, sound settings, sidechain sensitivity and route limits are understandable from a fresh screen.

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
- [ ] Combine Showcase, Slideshow and programmable tours under one Tours menu, sharing the player and keeping the F shortcut.
- [ ] Add independent fade-in and fade-out curves, a configurable fade color and light transitions. Cover legacy presets and the hover preview.
- [ ] Feature Julia fractals in standalone scenes and surface reference terms in both scene and tour search. Test the search for Myst, Julia, Portland, FSOL, Digital Blasphemy and musical influences.
- [ ] Review every gallery image, update the initial tile atlas and inspect representative scenes in motion. Check hover, keyboard, touch, reduced motion, narrow screens, tooltips and long labels.
- [ ] Recreate every preset and tour cue from available controls. Verify every slider has a tooltip, a path and an eligible mapping or a documented reason for static geometry.

## Sharing, testing and publication

- [ ] Offer compact links for scenes and tours, preserve older links, include edited settings and camera state, and test restoration, versioning and invalid inputs.
- [ ] Keep JSON, embedded PNG metadata, optional audio recording and instant replay. Add clipboard snapshots, animated GIF and PNG output, and browser-safe fallbacks for unsupported clipboard formats.
- [ ] Improve frame diagnostics. Measure loading, preview response, the first transition and later transitions. Separate CPU submission, GPU pass timing and actual frame pacing.
- [ ] Run the linter, strict TypeScript, production build and complete Node suite on the final sources. Exercise the browser flows including startup, update recovery, playback, projection, crossfading, export, live tiles, input, audio and scoring.
- [ ] Update screenshots, controls, model limitations, performance measurements, public links and the release number in the docs. Check all generated file references.
- [ ] Publish the complete version to the existing public GitHub repository and Pages. Confirm the deployment run, normal URL, release marker, downloaded files and automatic update behavior.

## External checks and later work

- [ ] Hardware validation remains open for real HDR presentation, a sustained RTX 4090 run, full-size 16K browser capture, physical microphone and listening tests. Software captures and simulated clocks have different scopes.
- [ ] **Deferred by request**. After deployment, outline a small Ghost River or time-stop experiment with existing replay and exposure tools. Leave slit scan and timeline changes out of 1.1.
