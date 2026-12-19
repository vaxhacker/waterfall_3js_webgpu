# Cascade feature checklist

Checked features are implemented. The notes identify the model used and the remaining limits. [Play Cascade](https://vaxhacker.github.io/waterfall_3js_webgpu/) or see the [run guide](README.md) for controls and the quality budget.

## Gallery and controls

- [x] **Load and Morph to** on scene cards, search by effect or skybox, and a full set of stills rendered with the engine. Animated previews have their own camera, simulation, wave field and render targets.
- [x] **Programmable tours** with seven [built-in sequences](src/sim/tours.ts). Choose preset or captured settings per cue, reorder, edit hold and transition times, loop or end on the last shot. Save by name on the device and exchange validated JSON. The [tour guide](README.md#build-a-tour) includes a working script.
- [x] **Random slideshow** uses a shuffled list of the other scenes. Automatic playback and random ordering both start off.
- [x] **Live two-scene morphs** keep both views in motion. Soft morph crossfades them. Cascade morph warps the two images and staggers the controls. The arriving wave grid, camera and simulation keep running at the handoff.
- [x] **Parameter help** covers every setting, with hover and focus tips and accessible descriptions for the controls.
- [x] **Time scale modulation** uses a separate LFO clock to avoid slowing the oscillator with its own output. Pause and step act on both clocks.

- [x] **128 scenes across 19 categories** in a wide, searchable gallery with a watch note for each title and an independent, animated WebGPU preview on desktop hover or keyboard focus. Hidden Sanctuary opens by default. 111 scenes start in the highest material mode.
- [x] **Slideshow** beside the selector, off by default. The dropdown controls scene hold time, fade-out and fade-in independently. Cut, Fade, Iris, Wipe, Soft morph and Cascade morph share the live transition preview. Reduced motion defaults to Cut.
- [x] **Parameter morphs** animate sliders and lighting with simultaneous or staggered easing. Viscosity, density and ISO use logarithmic interpolation. Landscape dimensions and categorical settings switch at the handoff.
- [x] **Two LFOs** with scopes, multiple mappings per oscillator, two oscillators per target, moving sliders, five waveforms, depth, phase, Hz and tempo sync. A and B controls appear on the live sliders. Terrain dimensions and LFO configuration stay manual.
- [x] **Live equations** share a [typed catalog](src/sim/equations.ts) with 105 readings in 13 topics, a compact overview, keyboard-accessible tabs, fixed-width readings sampled at 8 Hz, a plot of the four analytical swells, experimental π and editable wave parameters. Diagnostic samples are labeled by angle, distance or location.
- [x] **Translucent UI** with Lagoon, Aero glass, Amber, Orchid, Polar and Graphite. Tint and accent hue, opacity, saturation, blur, highlight, rim and corners travel with the scene.
- [x] **Motion direction** with entry and continuous sway, replay, settle time, pan, tilt, roll, zoom lift, crane and dolly controls. Device reduced-motion preference disables automatic sway.
- [x] **Math presets** with helix, breathing, Lissajous, kaleidoscope, ripple and origami deformation. Experimental π changes the phase of swells, wind, sway and distortion while the underlying geometry constants stay fixed.

## New rendering and physics

- [x] **Nightfall** adds eight scenes with independent controls for a stone altar, illuminated pentagram, bat count, wingspan and flight speed. Black Mass combines them with a blood waterfall and fire. The altar participates in collisions. The Belfry, Blood Moon and Altar of Ice separate the effects.
- [x] **Skyboxes** include six photographic panoramas, Aurora, Deep space and the landscape sky. Adjust yaw, height, brightness and drift. Local Earth, Mars and Jupiter maps have [source and license notes](public/THIRD-PARTY-NOTICES.txt).
- [x] **Pyramids and Power station** add adjustable monument spacing, tiers and height, a generating hall with lit windows and four chimneys. Rock height, width, tilt, strata and cave height are separate controls.
- [x] **Lighting** includes independently positioned key, fill and rim sources. Each has power, hue, saturation, radius, three coordinates, azimuth, elevation, cone and softness. Moon and planet contributions depend on apparent angle, phase and power. Adjust starlight, ambient fill, sun radius and shadow floor.
- [x] **Plants and wildlife** add leaning palms, emissive mushrooms, tendrils and drifting spores. The macaw flock has Lo-fi, Hi-fi and Ultra hi-fi mesh detail.
- [x] **Optional upstream river** with an elevated view, length, meander, rapids and a width × depth × velocity term normalized to the reference flow. Turning it off restores independent discharge.
- [x] **Hydrodynamics** add turbulence, plunge, chop and foam lifetime. The droplet sampler uses a power law between adjustable fine and coarse radii. Oil uses thickness-dependent iridescence. Oil and glue have necking and bubble controls.
- [x] **Freezing and thawing** use signed exposure, air temperature and a one-phase Stefan approximation. A rigid shell and separately animated tip drips keep frozen channels still. Ridge width, veins and dripping have their own controls.
- [x] **Fire** offers an open bank, rock shelter or deep cave. The flame and smoke use gravity-scaled convection with adjustable curl, lift, speed, density and width. Spark launch and drag, glowing coals, steam and firelight have individual controls. Live math exposes the calculations.
- [x] **Lens and bokeh** include sensor width, f-number, focus sweep and rate, blade count, iris rotation and roundness, anamorphic stretch and focal-plane tilt.
- [x] **Demoscene and Glitch lab** include original tunnel, kaleidoscope, copper bar, liquid glass and image corruption scenes. The DOS and VGA filters add palette and raster constraints.
- [x] **Frame budget** uses indexed water meshes, a lower detail preview with reusable vertex storage, a suspended main view behind the library and a bounded Auto resolution controller. Explicit output sizes and captures skip the adaptive reduction.

- [x] **Natural materials** with local rock scans, normal and color maps, canopy panorama, ferns and groundcover. Plant bases use sampled terrain heights and darker contact shading. The wider view includes surrounding slopes.
- [x] **Leaf motion** with bearing, gust width, speed, flutter, flexible fern, grass and hemp controls. Motion → Leaf shower adds size, curl, lift, canopy spread, clumping, spin, depth, drift and color. Hemp Garden frames the plants closely.
- [x] **Macaws** with instanced 3D bodies, eyes, beaks, tails, layered feathers and animated wings. Adjust count, size, spacing, spread, altitude, flight speed, wingbeat, saturation and feather highlights.
- [x] **Pool expansion** with span, widening onset, bank opening, depth, current, shore foam, clarity, gloss, caustics and swell. Wake rings, splash crowns, fine skip fans and fractional-step display motion augment the wave grid. Thrown solids use shaded meshes.
- [x] **Campfire independence** with an overhung rock alcove. Selecting Stick leaves the fire switch untouched. The fire action appears when the campfire is lit.
- [x] **Liquid varieties** with cooling magma crust, heat and glowing fractures, thin red Kool-Aid with sugar-dependent attenuation, mud and liquid methane.
- [x] **Boiling** with bath temperature, boiling point, vent count, spread and center, bubble radius and frequency, ejection speed, steam, clay and minerals. Bubble bursts generate wave impulses and ballistic drops using the shared gravity, viscosity, tension and thaw parameters.
- [x] **Lightning** with Forked, Chain, Sheet, Florida and Crawler modes. Adjust intensity, interval, afterglow, fork count, channel width, reach, position, wander, color, sky flash and chain links. Reflection and lighting passes use the same strike clock.
- [x] **Additional locations** with ancient ruins, outer space, a lunar surface, a frozen methane moon and geothermal mud flats. A planet and moon have separate angular positions, size, orbit rate, phase and surface styles. Rings, tilt, spin, stars, craters and atmosphere shape the view.
- [x] **Optics** with adaptive depth blur, foreground foliage, bokeh highlight weighting and subtle configurable fractal detail.
- [x] **Display effects** with None by default, JPEG, GIF, Interlaced, BBS ANSI, CRT, Game Boy, VHS and Halftone. Grain, ISO, cadence, stock-inspired color curves, contrast and halation stack with block corruption, channel split, tearing and a reseed button.
- [x] **HDR output** with capability checks, extended WebGPU canvas, adjustable highlight headroom, SDR fallback and SDR PNG capture.

## Simulation and interaction

- [x] **Waterfall and flow rate** — five overlapping streams, each made of three tessellated sheets with gravity-driven flight, wind and animated turbulence. Set flow to zero to stop the source.
- [x] **Different liquids** — water, honey, liquid metal, oil, plasma, magma, Elmer’s Glue, Kool-Aid, mud, methane and blood. Try White Ribbon for a milky, slow-moving cascade with elongated drops. Switching liquids changes tint, density, viscosity, tension, optical index and absorption. Fictional liquids have artistic values.
- [x] **Lip, fluidity and flow envelope** — width, projection, breakup, attack, sustain, decay and pulse depth. The smooth pulse travels down each sheet with the flow. Fluidity alters flight time, swell phase, damping and underwater drag.
- [x] **Drop variation** — size, stretch and shape variance affect waterfall spray and interactive drops. Speed and tension alter the aspect ratio of thrown droplets.
- [x] **Surfaces and wetness** — mossy basalt, ice, sandstone, obsidian, chrome and sand. A raster of the rock mesh supplies shoreline barriers, collision heights and slopes. Spray impacts leave wet marks that fade.
- [x] **GPU waves** — WGSL compute updates height, velocity, foam and moisture. A damped finite-difference wave equation, directional swell and a surface-tension term respond to gravity, viscosity, ripples and travel speed.
- [x] **Pour and toss** — click or hold to pour, click or flick to launch spray. Drops follow ballistic trajectories with drag, gravity and wind. Impacts disturb the pool.
- [x] **Stone skipping** — drag to aim. A spin- and speed-dependent lift threshold, viscous losses and diminishing rebound determine successive skips. Live math reports the count.
- [x] **Buoyancy and ball choices** — drop or flick cork, rubber, steel, beach and wood balls. Adjust radius, release height, throw speed, restitution and uplift. The immersed fraction is estimated relative to the mean free surface.
- [x] **Body contacts and shared gravity** — stones and balls exchange impulses weighted by mass, with sphere bounds and overlap correction. Gravity changes the falls, stones, balls, thrown water, stick flight, precipitation and gravity waves. Wind, buoyancy and drag still act separately.
- [x] **Freeze and inspect** — independently move, zoom or orbit the camera while paused. B targets the highest interactive drop when present. Six speed presets and a continuous slider cover 0.05× to 2×. Period advances one 120 Hz tick.
- [x] **Alternative spaces** — low-gravity floating rocks in Orbit, twisted geometry and circulating forces in Vortex, and mirrored periodic boundaries in Klein bottle mode. The latter changes the topology of the pool and trajectories, with a visual bend for the scene. It skips ordinary rock collision boundaries to allow wraparound.
- [x] **Möbius and Saddle** — Möbius mirrors the pool at one pair of edges and reverses transverse body velocity at that seam. Its other edges are open to bodies and clamped for the wave stencil. Saddle bends the visible pool and applies an opposing force along the two horizontal axes.
- [x] **Campfire and stick** — toss a stick into the fire, lift, drag, toss again or quench. A heat state controls char glow, flame, carried light and the steam released on entry. Quenching adds a ripple. The throw uses a timed ballistic arc to a chosen target.

## Environments and cinematography

- [x] **Original six landscapes** — cedar ravine, open highlands, sea arch, cavern, basalt needles and bamboo grove. Each has seeded geometry, its own framing and a terrain field that updates on landscape changes.
- [x] **Vegetation and hemp** — procedural cedars, maple branches, shrubs, bamboo, silver grass, drifting leaves and seven-leaflet hemp. Controls for density, hemp height and leaf spread, wind sway and autumn color. The camera and plants use original designs.
- [x] **Weather** — clear, drizzle, rain, sideways rain, hail, snow and blizzard. Precipitation has intensity, side drift, fall speed, size and fluffiness. Lightning, daylight intensity, wetness and haze are independent. Rain and hail generate statistical wave impulses.
- [x] **Ice waterfall** — blend moving sheets into fluted ice. Adjust frozen fraction, icicle length, frost and ice transparency. Freezing suppresses the waterfall source and spray while the plunge pool stays liquid.
- [x] **Firelit crevice** — Ember Grotto frames a fire against a blue cave. Flame slices, smoke, sparks, wet highlights, falloff, flicker and a mirrored fire pass share the scene clock. Separate controls for flame height, temperature, light power, flicker, sparks, smoke and steam.
- [x] **Cinematic controls** — eased orbit, pan and zoom, fly keys, Drift, Crane, Dolly and Orbit paths, speed, field of view, roll and widescreen bars. Depth blur uses the opaque depth buffer in Film and both photographic looks.
- [x] **Turn upside down** — the flip button and I key rotate the camera 180° while keeping pointer picking aligned. Gravity stays in world coordinates.

## Rendering

- [x] **Game worlds** has eight original scenes and two selectable heading styles. Text can follow the texture or be set independently. Scene JSON and PNG metadata retain the settings.
- [x] **Nine texture modes** — Retro preserves the procedural look. Medieval adds ink edges, hatching and parchment tones. Film uses grain and a color grade. Photorealistic uses triplanar color, roughness, occlusion and normal maps. Ultra photorealistic adds a finer layer of material detail. PlayStation uses a virtual raster, pixelated materials, snapped vertices and 15-bit dithering. Elden Ring uses a world-space patina, ground haze and split toning. Voxel uses block terrain. Comic ink adds contour lines, color bands and crosshatching. See [material credits](public/THIRD-PARTY-NOTICES.txt).
- [x] **PBR lighting** — GGX highlights, geometric masking, Schlick Fresnel, roughness, metal response, wet rock shading and directional shadows.
- [x] **Reflections** — a planar mirrored camera pass, perturbed by surface normals, plus procedural sky reflections.
- [x] **Ray tracing and refraction** — Snell refraction, depth-buffer ray marching with four refinement steps, and entry and exit refraction for interactive droplets. Offscreen information is limited. The entire scene is not path traced.
- [x] **Depth absorption** — per-channel Beer–Lambert transmission from reconstructed scene depth with a tinted scattering approximation.
- [x] **Multiscale normals** — wave-field gradients supply the large slopes. Finer moving texture bands add small ripples, especially at shorelines and under the falls.
- [x] **Foam, mist, spray and caustics** — impact foam, depth-based edge foam, procedural spray, atmospheric haze and animated light patterns on the riverbed. The caustics are procedural.
- [x] **Lighting and finishing** — daylight, sunset, moonlight and nebula skies, sun direction, depth-based ambient occlusion, light shafts, HDR bloom, exposure, vibrance, tone mapping, dithering and FXAA.
- [x] **Tessellation and diagnostic views** — adjustable grid density, sheet subdivision and spray count. Switch between physical shading, normals, wave height and water depth.
- [x] **4K, 8K and 16K controls** — render resolution is bounded by the GPU texture dimension. The live readout shows actual dimensions. Extreme modes depend on GPU memory and browser canvas limits.

## Controls and code

- [x] **Preset browser** — Hidden Sanctuary is the default. Golden Hour has clear water and a copper sunset. Other highlights include Red Maple Pass, Jade Monsoon, Ice Cathedral, Hailstone, Infinite Fold and Saddle of Stars. Emerald Falls retains Retro mode. See [all profiles](src/sim/settings.ts).
- [x] **Randomize** — coherent variations around a preset or independent changes to all settings. Strength, tilt and shape adjust the distribution. All random offers a separate checkbox for extreme resolutions, mesh detail and debug views.
- [x] **Scene JSON and EXIF** — view, copy, edit, save and restore JSON, or open a Cascade PNG. The PNG encoder inserts a TIFF ImageDescription into an eXIf chunk with a CRC. Validation runs before replacing the scene. Original files and settings stay on the device.
- [x] **Live parameters** — 341 sliders, 25 selectors and 13 toggles, plus LFO routing. Presets reset scene settings while preserving resolution and quality. Geometry seeds, numerical caps and shader coefficients remain source-level settings.
- [x] **Visible math** — editable wave number, phase offset, harmonic amplitude, spatial modulation, damping and travel. Live swell plot, envelope discharge, wave speed, Courant number, grid size, corrected fall time, reflectance, red-channel transmission and object counts.
- [x] **Browser features** — pointer and touch controls, pinch zoom, keyboard shortcuts, fullscreen, optional synthesized stereo waterfall audio, clean PNG capture and interface hiding.
- [x] **TypeScript, Three.js, WebGPU and Lit** — strict compiler settings, reusable custom elements, Three.js math and geometry, custom render and compute passes. Lit and Three.js are the only runtime packages.
- [x] **Test suite** — Node tests for integration, parameter ranges, stability, optics, camera picking, resource limits, impacts, collision, buoyancy, skipping and topology. The Chrome test exercises the built application and desktop and mobile layouts.

## Verified in this workspace

- [x] Strict TypeScript check and production build
- [x] All 51 automated tests, including gravity by material, contact momentum, steam release, scene validation, randomization, camera inversion and PNG metadata integrity
- [x] Lit component checks for 341 labeled sliders, 319 mapping pairs, conditional controls and filter and theme changes
- [x] Chrome using SwiftShader, including the automatic slideshow, tour saving and playback, animated hover previews, Lit controls, pausing, stepping, desktop and mobile layouts, preset changes, randomization, stick actions and a PNG download and reimport. ExifTool independently validated the PNG metadata
- [x] [All 128 presets](renders/Gallery.webp) rendered with Dawn on software Vulkan
- [x] Earlier Ultra stills at 3840 × 2160, 7680 × 4320 and 15360 × 8640 using an offscreen output texture. See the [4K](renders/Hidden-Sanctuary-4K.webp) and [16K](renders/Hidden-Sanctuary-16K.webp) frames.

## Fidelity and validation limits

- [ ] **Tour playback** stores settings and transitions. Manual camera poses, thrown objects and the current wave field are outside the cue format. The arriving image during a morph is capped at 1920 pixels on the longer side until the handoff.
- [ ] **Shadow and light transport** use a directional shadow map, local light and sky approximations. The additional lamps do not each trace their own shadows.

- [ ] **Display calibration** — HDR playback on physical HDR hardware remains unverified. Film stock curves and format filters simulate visual qualities. The export format is PNG.
- [ ] **Thermodynamics and astronomy** — vent rates use an empirical superheat model. The liquid parameters, planetary skies, lighting discharges and extraterrestrial scenes are artistic simulations. No full volumetric thermal transport, chemical reactions or orbital dynamics are solved.

- [ ] **Photographic equivalence** — Ultra photorealistic names the highest material setting. Foliage, terrain, spray and lighting remain real-time approximations. Flame color, heat and steam are visual models. Ice thickness uses a single exposure history for the whole waterfall. The stick has scripted targeting and a floating pose.
- [ ] **Exact simulation replay** — scene files store settings, camera, clock, active bodies, playback and stick state. Restoring starts a fresh GPU wave field, moisture field, random sequence and pending input.
- [ ] **Full volumetric fluid dynamics** — the pool is a height field and the falling water is a sheet and particle model. There is no volume-conserving 3D pressure solve. A single bed height cannot resolve caves or overhangs.
- [ ] **Full-scene hardware ray tracing** — the renderer uses screen-space rays, analytic droplet interfaces and planar reflections. It has no hardware BVH or RTX-specific path.
- [ ] **General curved-space physics** — the topology and force fields are specific to the supplied spaces. Camera and local lighting calculations use Euclidean geometry.
- [ ] **RTX 4090 benchmarking** — desktop GPU frame rates, browser presentation and PNG capture at 16K remain untested. The 16K still used an offscreen texture.
