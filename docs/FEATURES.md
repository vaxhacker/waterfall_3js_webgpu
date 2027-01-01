# WaterfallSim feature checklist

Checked features are implemented. The notes identify the model used and the remaining limits. [Play WaterfallSim](https://thewaterfall.co/) or see the [run guide](../README.md) for controls and the quality budget.

[Follow the release checklist](release/RELEASE-CHECKLIST.md) for current implementation, acceptance tests, deployment and deferred items.

## Release 1.4 previews

- [x] [Stream to Twitch](TWITCH.md) from **Apps → ON AIR**, without OBS. Send the scene alone or the whole tab, with the simulator’s sound.

- [x] [Titles for tours](GUIDE.md#open-a-tour-with-a-title). A title shows on your screen and in the stream. Your tours can have one in eight styles.

- [x] [Explorer](PARAMETERS.md#explorer). Press **Y** to search settings, edit a favorite, filter by tags, or compare values with the loaded scene. [Try a reset with a rainbow](ENCASCADA.md#move-the-sun-from-the-book-to-the-scene).

- [x] [Looks for the Macros panel](GUIDE.md#scene-macros). Each scene has a fitting one, from masking tape on a mixing desk to enamel levers on a dam board. Choose from 22 or mix a wallpaper, a control and a label. The choice travels with the scene. All of it is drawn in the page, without picture or font files.

- [x] [Campfire and the field guide](reviews/FIELD-GUIDE-32.md). Search apps by function or keyword, keep favorites per browser and read the Waterfall Co. notes below desktop previews. Hold a tool to edit it. Campfire exposes 52 existing settings, five fire recipes and the scene’s douse and relight actions.

- [x] [Undo with versions](HISTORY.md). Take back any change in any window, load a scene without losing your edits, and return to what you undid in **Apps → History**.

- [x] [Achievements](ACHIEVEMENTS.md). Browse 14 categories, including 32 [Audio Engineer challenges](ACHIEVEMENTS.md#audio-engineer). Search by name or task and read the lore of each one you unlock. Progress stays in this browser.
- [x] [Event Viewer](EVENTS.md). Errors, warnings, stalls, scenes, tours and console messages in one list that survives a reload.

- [x] [Encascada](ENCASCADA.md), an encyclopedia of waterfalls and lava. Browse Contents by topic or region, search by local name or sort by title. Look up 98 real falls by map, size or date, and read 11 articles on rivers and cascades, 29 articles on how waterfalls form and work and 19 on magma and lava. The 10 [Modeling](ENCASCADA.md#modeling) articles connect measurements with predictions. Eleven diagrams respond to grips, sliders and the keyboard, and state their assumptions. Article pictures are live scenes. Every article lists its sources.
  - [x] [Calculator](WATERFALL-CALCULATOR.md) in the Encascada toolbar. Estimate flight, thickness, speed and power from flow, brink depth, launch speed or throw. Compare a sheet and an isolated drop, inspect the assumptions and try a different flow.

- [x] [Waterline in GR1PH4ND](reviews/WATERLINE-23.md). Dive, rise, look back through the moving surface or repeat a crossing. The shot shares the pool stage with the flood and tides. The glass dries as the camera rises. To hear the crossing, map Dive level to Immersion signal in Sens0R.

- [x] Browse [named tours](CATALOG.md#tours) and hold an opening before playing or editing it. Visits without a tour link start on a single scene.
- [x] Adjust an instrument and its linked mixer strip in one window. Add and reorder optional EQ, Glue, Tape, digital reverb, [BLKH0LE](audio/BLKH0LE.md), the moving filter [FUMAR0LE](audio/FUMAR0LE.md), the warmer [AUDIOWARMER](audio/AUDIOWARMER.md) and a [Gate](audio/GATE.md). [Check the signal path](STUDIO-MAP.md).
- [x] Play a street at night in [2815](audio/2815.md), hear [Apollo 11 radio](audio/APOLLO.md), or loop five water recordings. Brïn Éo and Strata can enter on the next bar.
- [x] Press **7** to inspect live and frozen pixels. [PHiLTER](PHILTER.md) previews and applies a display format independently of video distortion.
- [x] Reflect floating forms in the pool, including their surroundings and nearby forms. Add an occasional crossing in **World → Power station → Roof crew**.
- Follow the [studio checklist](release/STUDIO-CHECKLIST.md) for release verification and device-specific gaps.

## Release 1.3

- [x] [Foam and water contact](WHITEWATER.md) carries both bubble coverage and liquid fraction through the current. Drainage, replenishment, film thickness, fine bubbles, impact ripples and raft sorting are independently adjustable. The submerged stream loses its air boundary progressively. A local depth estimate restores the water path behind the thinning jet.
- [x] **Apps → GR1PH4ND** can lift an orbit above the bank, keep the subject distance fixed and anticipate turns. Hidden Sanctuary enables it. The [height field](../packages/waterfall-core/src/sim/terrain.ts) covers solid banks and rocks. It cannot model overhangs or the gap between leaves.
- [x] [Match cuts and camera moves](MATCH-CUTS.md) align two moving landmarks in Tours and manual A/B. Beat cues have a deadline.
- [x] [Color](COLOR.md) adds hue bands, a palette, scope, mask view and zone sends. A/B can send light from the second world through the first world's liquid or show the second scene on selected materials.
- [x] [The Rain Camera](rain-camera.md) introduces eight slow scenes and five synthesized figures.
- [x] [Mixer](audio/TAPE.md) adds two tape returns, independent sends, a master tape machine and tube stages. The [EQ](audio/EQ.md) offers eight editable bands, mid and side processing, solo and a live analyzer. [Bus glue and signal routing](audio/MULTIBAND.md) connect internal, external and environmental sources.
- [x] [Lights and motion](LIGHTS-AND-MOTION.md) covers adjustable fluorescent fixtures, the mill and the three-monitor installation.
- [x] [The Drowned Forge](FORGE.md) drives the hammer with a water wheel. Its editable Sens0R connection plays Belfry on each new blow. [The WebGPU study](WEBGPU-AUDIT.md) covers draw costs and matched-image checks.

- [x] [Living Score](LIVING-SCORE.md) lets a [pigment front](DYE.md), a [new fork](BRANCHES.md) or a [changing wet surface](WET-PATTERNS.md) play the instruments. [Grains](audio/GRAINS.md) can read the current waterfall. Visual parameters can listen to those notes in turn.
- [x] [Reverse Label](REVERSE-LABEL.md) couples canyon falls, three drum parts and indexed paint cycles. [The Big Drip](SPILLWAY.md) sends individual drips from the carved mouth to the pool.
- [x] 2,701 numeric parameters are accessible through the interface. Of these 2,566 accept modulation. Parameter search identifies the panel and section, including the separate Color and Mixer windows.

## Release 1.2

- [x] Reshape the source, crest and plunge using shared coordinates and an arrival profile. Maintain contact on steep banks and under ice. Simulate free droplets with gravity, wind and drag. Measure the launch direction at the moving edge.
- [x] [Light in water](GUIDE.md#photograph-a-drop) adds foam cells, depth, edge transmission, spray rainbows and a dim secondary arc. The solar footprint uses separate red, green and blue rays on High and Ultra. Low uses one ray.
- [x] Mercury uses a complex refractive index that controls reflectivity from normal to grazing incidence. The old Liquid metal name and links continue to work.
- [x] The [Inside the Drop](CATALOG.md#inside-the-drop) collection has five close views. Use a pinned probe to move the lens, then adjust magnification, rail, focus travel and exposure. [Weightless Records](https://thewaterfall.co/#t=1nc6c3q) uses 43 settings for its [liquid lenses](GUIDE.md#suspend-a-liquid-lens).
- [x] [Mixer](GUIDE.md#mix-the-channels) opens with M or L. There are 15 channel strips with separate tone, pan, room and level controls. Fire, crickets and birds have their own strips. The EQ graph, faders and routing controls use reusable Lit elements.
- [x] [Auto fit](GUIDE.md#device-limits) uses frame timing, saved local limits and eight operating levels. Optional 50–85% rendering rebuilds the image in WebGPU after both views of a blend. All global device choices stay out of shared scenes.
- [x] [90 paired views](reviews/SCENES.md) show composition, scale, materials and moving water across the revised collections. The [original scores](reviews/JURY.md) cover 400 scenes. Each new scene adds a public catalog link.
- [x] [Architecture diagrams](architecture/README.md) map the scene, frame, settings and audio paths to source and tests.

## Release 1.1.4

- [x] A live eight-fader **Macros** button beside **Tours** opens the independent bank. It retains shortcut K and restores keyboard focus on close.
- [x] Four [music responses](GUIDE.md#tune-the-music-response) with automatic sensitivity, selectable integration time, live destination values and undo. Tab audio, Mix and local files share the controls. Music analysis uses separate left and right power and 6 ms steps.
- [x] The Drop menu includes the persistent fire stick. Key **6** selects it. The fire switch stays unchanged.
- [x] Use the arrow keys to step through tour stops or presentations. Focused controls retain their normal arrow keys.

## Release 1.1.3

- [x] [Per-browser limits](GUIDE.md#device-limits) on longest edge, quality, frame rate and expensive effects. Startup, Auto resolution, both sides of a blend, captures and the score panel respect the local budget. No device preferences are included in scenes.

- [x] [Share window](GUIDE.md#trade-scenes-and-tours) for links, files, packs and GitHub Gists, with a preview before opening and a way back.
- [x] Eight editable scene macros per preset, sixteen assignments per macro, LFO and sidechain routing, a local store and shareable mappings. [Illustrated example](GUIDE.md#scene-macros)
- [x] Reusable floating Lit panel, keyboard controls, live route labels and a Help button to copy the version.
- [x] Smooth A/B scrubbing. Coalesce hand input per displayed frame, preserve fractional light and lens values, and share the glide setting with the scene.
- [x] Moving previews for animated exports, file handoff and explicit download controls. Direct animated clipboard transfer depends on browser format support.
- [x] Detect both sides of stereo audio, including opposite-polarity signals. Check short transients from 32 to 192 kHz.
- [x] Prepare terrain in the background, skip inactive foliage and keep open panels visible across desktop theme changes.

## Release 1.1

- [x] **[Scenes and tours](CATALOG.md)**. The index lists each scene and the timing and cue count of each tour. Stable short IDs open either. The scene recipe tests rebuild each preset and cue from settings and routes. The [guide](GUIDE.md) covers UI paths and keyboard controls.
- [x] **[Whitewater](../packages/waterfall-core/src/gpu/cataract.wgsl)**. Rolled crests, refracted background, grazing reflections, air pockets, shear, downstream breakup, spray at the toe and rafts of foam share the discharge and surface controls. A separate transparent pass preserves the waterline. [View the three angles](../renders/River-to-pool.webp).
- [x] [Flood memory](reviews/FLOOD-22.md) shares its moving waterline with the solver, contacts and reflections. A live gauge shows how long the exposed stone and crevices stay wet.
- [x] [The Sunken Meridian and Observatory](reviews/FLOOD-22.md#the-sunken-meridian) offer 17 controls for architecture, lighting and materials.
- [x] **[Beamz and ALT4R](reviews/LIGHT-21.md)** bring the light rig and stone carving into Apps. Aim a strip by dragging across the waterfall. Pick an altar form and illuminate any of seven engravings.
- [x] **[SCENE.EXE and JUL1A FRACTER](reviews/LIGHT-21.md#sceneexe)** combine independently switchable effects with material mixing, live previews and 18 programs.
- [x] **[Five studio windows](reviews/WATER-20.md)**. Liquid Love blends materials. Walker House shapes viscous threads. Chroma Flow traces dye. GR1PH4ND moves the camera. Growroom changes the plants along the bank.
- [x] **[17 materials](../packages/waterfall-core/src/sim/liquids.ts)**. Check all 289 mixer combinations. [Sugar House](SYRUP.md) adds transmission, temperature, folding, gloss and coiling. Oil, magma, flowing sand and effluent use distinct shading and response models.
- [x] **[Fire and snow](../renders/Fire-in-snow.webp)**. A separate flame pass, snow melt and integrated motion clocks keep sparks and wind moving smoothly. A stronger gust changes velocity without restarting the weather. Fan, fog machine, barrel fires and steam all have controls in Explorer.
- [x] **[Illustrated scenes](reviews/ART-DIRECTION.md)**. Includes 80s cartoon, a continuous Anime cel-to-digital control, DOS adventure, ink separation, scratchboard, monochrome, oils, studio CGI, [early-web 3D](../renders/Wire.webp), old desktop themes and [classic screensavers](../renders/Idle-time.webp). [Julia After Rain](../renders/Julia.webp) uses the equation controls with the demo selector off.
- [x] **[New landscapes](../renders/New-worlds.webp)**. Cloud Terraces, Machine Garden, Moonfall, Neon Runoff and The Empty Baths expose scenery and props through shared settings. Planetarium tools cover [eight worlds](../renders/Planets.webp). Binary Light uses multiple suns.
- [x] **[Two-scene crossfader](../renders/Crossfader.webp)**. Scrub between two running simulations. Capture an endpoint, reverse or loop, keep the blend, return to the starting scene or copy the mix URL. Endpoint feedback clocks survive a moving fader.
- [x] **[Audio visualizer](GUIDE.md#play-music-from-another-tab)** uses tab audio, a microphone, loopback, a file, generated audio or water impacts. Six responsive scenes and six matching detector patches use the same sidechain controls. Device selection and permissions stay out of links.
- [x] **[Sound and modulation](GUIDE.md#score-a-scene)**. Synthesized audio, measured spaces, long tails, external compressor, input and output EQ, threshold ADSR and four assignable oscillators. The local microphone, file, internal mix and water pickups can drive the same destinations. Range, scale, amount and curvature are per connection.
- [x] **[Capture](GUIDE.md#catch-the-splash)**. Restorable PNG and JSON, a chat-sized clipboard image with a drag-and-save fallback, recorder, replay with optional stereo sound, short GIF and animated PNG. Unsupported clipboard formats retain a file download.
- [x] **[Distribution](../LICENSE)**. AGPL v3 only. The hosted build includes the license and third-party notices. Help shows the version, license and source link.

## First things to try

- [x] Press **F** to open the [named tour browser](../packages/waterfall-core/src/ui/tour-picker.ts). The preview shows the bookend shots and duration. Selection cues a held shot, with explicit playback, presentation and editing.
- [x] **[Three original tours](GUIDE.md#three-original-tours)** add 24 scenes. [Committees of Manitoba](../renders/Manitoba.webp) uses weathered film and detuned drones. [The Orchard Above the Storm](../renders/Orchard.webp) uses painted ink. [Hotline Broward County](../renders/Broward.webp) moves from neon sunset to sunrise. All have original sound patches.
- [x] **[World falls](GUIDE.md#world-falls)** now covers 20 actual locations at simulator scale. [Impossible atlas](../renders/Impossible-atlas.webp) brings eight fictional falls to real places under What if? The Redwall canyon brings the landscape count to 14.
- [x] **[Live tiles](../renders/Live-tiles.webp)** rotate through eligible visible cards on one renderer. An active hover preview takes priority. All eight transition styles share a 32-parameter editor. Hold Morph to for quick settings.
- [x] **[Explorer](../renders/Explorer.webp)** opens on the settings that make the scene. Search, pins, tags, on-demand folders, theme-aware tooltips and a single per-slider mapping button keep advanced controls available. Lit components use [shared, scoped styles](../packages/waterfall-core/src/ui/styles/README.md).
- [x] **[Instant replay](../packages/waterfall-core/src/ui/replay.ts)** offers an opt-in six-second VP8 buffer, scrub, restart, slow playback and [WebM with supported simulator audio](reviews/REPLAY-19.md). **[Video export](../packages/waterfall-core/src/ui/recorder.ts)** offers duration, frame rate, bitrate and optional simulation audio. Encoding support varies by browser.
- [x] **[Quality lock](../packages/waterfall-core/src/sim/performance.ts)** targets 24 through 144 FPS with Auto resolution and adaptive incoming morph targets. Performance shows frame time, 1% low, tempo and available GPU timestamps. Three-scene 1080p and 4K courses produce a [Waterfall Sim score](../packages/waterfall-core/src/sim/benchmark.ts) and downloadable results.
- [x] **[Water contact](../renders/Contact.webp)** adds pressure-dependent foam, close-range bubbles, wave-driven wet edges and bank reflections. [Oil](../renders/Oil.webp) uses a moving film, refracted path and three spectral bands across the pool, falling sheet and droplets. There are 12 liquids.
- [x] **Splash** adds six patterns, 13 launch controls and a movable editor. Ripples have eleven controls. Water poured or splashed on a fire [cools and extinguishes it](../renders/Quench.webp). Steam and cooling have eleven controls and the hearth can be relit.
- [x] **Ice and stone** add crystal scale, fractures, optical depth and pool ice. Revised [Obsidian Forge, First Snow and Medieval treatments](../renders/Ice-and-fire.webp) accompany The Melt Line’s grounded ledge. Medieval has four recipes and eight dials. Search Briarfall to explore the eleven Guild classic scenes.
- [x] **[Living water and sky](../renders/After-dark.webp)** includes multiple mushroom species, fish, rays, jellyfish, an 8K star map, eclipses, sundogs, halos and lens flare. Particles and fog cover fire sparks, ash, pollen, insects, mist and fog. [Six screensaver scenes](../renders/Desktop.webp) include articulated flying toasters.
- [x] **[Color studio](../renders/Color.webp)** and the pinned probe edit hex, HSL and harmony across water, stone, plants, sky, fire and three tonal ranges.
- [x] **[Sound](../packages/waterfall-core/src/sim/audio-design.ts)** includes measured convolution, synthetic spaces, granular water, Euclidean percussion, drones, chanting, optional bird calls and channel routing. [Environment mixes](../packages/waterfall-core/src/sim/ambient-tour.ts) carry authored sound through a tour.
- [x] **Branding** uses the waterfall and sun for the README, favicon, touch icon and [Pages share card](../packages/waterfall-core/public/social.jpg).

## Scene tools

- [x] **Scene library** opens at the active card. Natural wonders comes first. The gallery includes 442 presets using the Ultra photorealistic material mode. Browse [all 509 scenes](CATALOG.md#scenes).
- [x] **World falls** adds a curved Niagara brink, the split spray of Victoria Falls, a footbridge between two Multnomah drops and the basalt columns at Latourell. [Four renders](../renders/World-Falls.webp) show the differences.
- [x] **Waterfall designer** has 13 profiles and 16 controls for strength, footprint, waist, waist position, ribbon count, gaps, twist, pleats, side bend, forward bow, S-curve, gathering, [uneven spacing, the notch pattern, fraying and thread flow](RIBBONS.md). Profile sketches and the shader share the same parameters. [Shape comparison](../renders/Designer.webp).
- [x] **Upstream flow** includes three recipes and linked or independent discharge and transport. Channel shape, standing waves, bank shear, silt and river travel use the same reference lip. The elevated camera follows the channel. [Before the Plunge](../renders/Headwaters.webp).
- [x] **Skipping** includes scheduled throws, jitter, cadence, burst spacing, aim, fan and crossing patterns, wake light, hue cycling and a saved schedule. It follows the simulation clock.
- [x] **Pour** has a reusable Lit panel in Explorer and beside the tool. Choose Stream, Fan, Shower, Helix or Fountain, control 15 parameters including discharge and leave the source running while orbiting.
- [x] **Terrain and props** include an open cave hearth, submerged altar supports, spillway and stack details, pyramid block courses, erosion and gold controls. A [typed drawing registry](../packages/waterfall-core/src/gpu/props.ts) supports cached meshes and procedural batches.
- [x] **Palms** expose trunk taper, curvature, bark, leaves, ribs, splitting, dryness, light, tint, timing and sway. [Twelve earlier texture modes](../renders/Textures.webp) preserve the same mesh and plant anchors.
- [x] **Texture studio** adds 52 sliders shared across five specialized panels and Material finish. Comic ink includes 19 controls counting the original three, four quick looks and adjustable misregistration, halftones, paper and line detail. [Eight additional surface treatments](../renders/Surfaces.webp).
- [x] **Light & time** adds 18 sliders. A refracted grid projects additive ray footprints on the terrain, a floating-point history retains bright trails, and a feathered time lens replays local spray with a separate clock. Shutter and caustic targets are allocated on demand.
- [x] **Probe** reads one display pixel, a depth sample and a wave cell asynchronously. Click to pin the readout. GPU tags distinguish vegetation, fungi, birds, bats, fish, rays, jellies and thrown objects. A tilde identifies inferred labels. [Probe screenshot](../renders/Probe.webp).
- [x] **Tours** include Chasing daylight, Signal orbit, Fractal Fever, The Bell of Briarfall and [300% Electronica](../renders/Electronica.webp). Morph controls include feather, warp, swirl, zero hold and fractional holds. Transition previews use their own scene and clock.
- [x] **Scene links** use compressed, URL-safe Base64 in the fragment. The link includes settings deltas, clock, routes and camera. JSON and PNG also store live objects.
- [x] **Startup and updates** use a rendered preview, small starter atlas, progressive material loading, GPU mipmaps and cached bind groups. The published build checks the release marker and offers reload or deferral, with scene and tour recovery. The wordmark links to the source.

## Gallery and controls

- [x] **Load and Morph to** on scene cards, search by effect or skybox, and a full set of stills rendered with the engine. Animated previews have their own camera, simulation, wave field and render targets.
- [x] **Programmable tours** with [86 built-in sequences](CATALOG.md#tours). Choose preset or captured settings per cue, reorder, edit hold and transition times, loop or end on the last shot. Save by name on the device and exchange validated JSON. The [tour guide](GUIDE.md#build-a-tour) includes a working script.
- [x] **Live two-scene morphs** keep both views in motion. Soft morph crossfades them. Cascade morph warps the two images and staggers the controls. The arriving wave grid, camera and simulation keep running at the handoff.
- [x] **Parameter help** covers every setting, with hover and focus tips and accessible descriptions for the controls.
- [x] **Time scale modulation** uses a separate LFO clock to avoid slowing the oscillator with its own output. Pause and step act on both clocks.

- [x] **[Scene collections](CATALOG.md#scenes)** in a wide, searchable gallery with a watch note for each title and an independent, animated WebGPU preview on desktop hover or keyboard focus. Hidden Sanctuary opens by default.
- [x] Set hold, fade-out and fade-in on each stop of a named tour. Stops can contain the full scene, including edits, or refer to a preset.
- [x] **Parameter morphs** animate sliders and lighting with simultaneous or staggered easing. Viscosity, density and ISO use logarithmic interpolation. Landscape dimensions and categorical settings switch at the handoff.
- [x] **Four LFOs** have independently routable targets, six waveforms including Hold and Smooth random, phase, depth, tempo sync, self-routing and cross-routing with a one-control-step delay. Each channel includes attack, decay, sustain level and duration, release, retrigger and looping. The LFO clock is saved in scene snapshots.
- [x] **Live equations** share a [typed catalog](../packages/waterfall-core/src/sim/equations.ts) with 13 topics and 202 readings at the default settings, a compact overview, keyboard-accessible tabs, fixed-width readings sampled at 8 Hz, a plot of the four analytical swells, experimental π and editable wave parameters. Diagnostic samples are labeled by angle, distance or location.
- [x] **Translucent UI** with 44 complete themes including Aero glass, Canopy, Volcanic glass, Lunar dust, Arcade phosphor and Liquid neon. Tint and accent hue, opacity, saturation, blur, highlight, rim and corners travel with the scene.
- [x] **Motion direction** with entry and continuous sway, replay, settle time, pan, tilt, roll, zoom lift, crane and dolly controls. Device reduced-motion preference disables automatic sway.
- [x] **Math presets** with helix, breathing, Lissajous, kaleidoscope, ripple and origami deformation. Experimental π changes the phase of swells, wind, sway and distortion while the underlying geometry constants stay fixed.

## New rendering and physics

- [x] **Nightfall** adds eight scenes with independent controls for a stone altar, illuminated pentagram, bat count, wingspan and flight speed. Black Mass combines them with a blood waterfall and fire. The altar participates in collisions. The Belfry, Blood Moon and Altar of Ice separate the effects.
- [x] **Skyboxes** include six photographic panoramas, Aurora, Deep space and the landscape sky. Adjust yaw, height, brightness and drift. Local Earth, Mars and Jupiter maps have [source and license notes](../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt).
- [x] **Pyramids and Power station** add adjustable monument spacing, tiers and height, a generating hall with lit windows and four chimneys. Rock height, width, tilt, strata and cave height are separate controls.
- [x] **Lighting** includes independently positioned key, fill and rim sources. Each has power, hue, saturation, radius, three coordinates, azimuth, elevation, cone and softness. Moon and planet contributions depend on apparent angle, phase and power. Adjust starlight, ambient fill, sun radius and shadow floor.
- [x] **Plants and wildlife** add leaning palms, emissive mushrooms, tendrils and drifting spores. The macaw flock has Lo-fi, Hi-fi and Ultra hi-fi mesh detail.
- [x] **Optional upstream river** with an elevated view, length, meander, rapids and a width × depth × velocity term normalized to the reference flow. Turning it off restores independent discharge.
- [x] **Hydrodynamics** add turbulence, plunge, chop and foam lifetime. The droplet sampler uses a power law between adjustable fine and coarse radii. Oil uses thickness-dependent iridescence. Oil and glue have necking and bubble controls.
- [x] **[TENSION](GUIDE.md#surface-tension)** shares surface tension with Liquid Love. A hanging drop and a ripple tray show how the blend behaves. The pool uses the same capillary length to curve the waterline and space the fine waves around splashes and the landing edge of the falls.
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
- [x] **[Display effects](VIDEO.md)** with None by default, JPEG, GIF, Interlaced, BBS ANSI, CRT, Game Boy, VHS, DOS, VGA and Halftone. Grain, ISO, cadence, stock-inspired color curves, contrast and halation stack with block corruption, channel split, tearing and a reseed button.
- [x] **HDR output** with capability checks, extended WebGPU canvas, adjustable highlight headroom, SDR fallback and SDR PNG capture.

## Simulation and interaction

- [x] **Waterfall and flow rate** — five overlapping streams, each made of three tessellated sheets with gravity-driven flight, wind and animated turbulence. Set flow to zero to stop the source.
- [x] **Different liquids** — water, honey, liquid metal, oil, plasma, magma, Elmer’s Glue, Kool-Aid, mud, methane, blood, Faeces, sand, sewage, toxic waste, molasses and maple syrup. Try Porcelain Thread for a milky, slow-moving cascade with elongated drops. Switching liquids changes tint, density, viscosity, tension, optical index and absorption. Fictional liquids have artistic values.
- [x] **Lip, fluidity and flow envelope** — width, projection, breakup, attack, sustain, decay and pulse depth. The smooth pulse travels down each sheet with the flow. Fluidity alters flight time, swell phase, damping and underwater drag.
- [x] **Drop variation** — size, stretch and shape variance affect waterfall spray and interactive drops. Speed and tension alter the aspect ratio of thrown droplets.
- [x] **Surfaces and wetness** — mossy basalt, ice, sandstone, obsidian, chrome, sand, opal, copper, marble, jade, ametrine, lava rock, clay and slate. Surface response sets rebound and tangential slip. A raster of the rock mesh supplies shoreline barriers, collision heights and slopes. Spray impacts leave wet marks that fade.
- [x] **GPU waves** — WGSL compute updates height, velocity, foam and moisture. A damped finite-difference wave equation, directional swell and a surface-tension term respond to gravity, viscosity, ripples and travel speed.
- [x] **Pour and toss** — click or hold to pour, click or flick to launch spray. Drops follow ballistic trajectories with drag, gravity and wind. Impacts disturb the pool.
- [x] **Stone skipping** — drag to aim. A spin- and speed-dependent lift threshold, viscous losses and diminishing rebound determine successive skips. Live math reports the count.
- [x] **[Morpheus](reviews/MORPHEUS-31.md#shape-one-transition)**. Edit a Soft or Cascade morph in the Tour Editor. Scrub the clock and see how the water, light and camera move through the join.
- [x] **[Bottom toolbar](reviews/MORPHEUS-31.md#play-the-water)**. Tap to select, hold to select and edit, or use Apps to edit without changing tools. Time scale opens its editor directly. The trajectory displays use gravity and launch settings.
- [x] **[Drop objects](GUIDE.md#drop-a-rubber-duck)**. Click Drop to choose a stick, cork, rubber, steel, wood, a beach ball, a blue ball, a tennis ball, a basketball, a paneled door, a crate, an oil drum or a rubber duck with a self-righting hull. Adjust radius, release height, throw speed, restitution and uplift. The immersed fraction is estimated relative to the mean free surface.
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
- [x] **Nineteen texture modes** — Retro preserves the procedural look. Medieval adds ink edges, hatching and parchment tones. Film uses grain and a color grade. Photorealistic uses triplanar color, roughness, occlusion and normal maps. Ultra photorealistic adds a finer layer of material detail. PlayStation uses a virtual raster, pixelated materials, snapped vertices and 15-bit dithering. Elden Ring uses a world-space patina, ground haze and split toning. Voxel quantizes material samples in world space. Comic ink adds contour lines, color bands and crosshatching. N64 uses three-point texture filtering. Guild classic uses faceted light and a stepped palette. Pulse wraps animated color bands around surfaces. See [material credits](../packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt).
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

- [x] **Preset browser** — Hidden Sanctuary is the default. Golden Hour has clear water and a copper sunset. Other highlights include Red Maple Pass, Jade Monsoon, Ice Cathedral, Hailstone, Infinite Fold and Gravity Rose. Emerald Falls retains Retro mode. See [all profiles](../packages/waterfall-core/src/sim/settings.ts).
- [x] **Randomize** — seeded Coherent, Remix and All random modes, ten recipes, preview, reroll and fifteen groups of locks. Strength, tilt and shape adjust the distribution. All random offers a separate checkbox for extreme resolutions, mesh detail and debug views.
- [x] **Scene JSON and EXIF** — view, copy, edit, save and restore JSON, or open a WaterfallSim PNG. The PNG encoder inserts a TIFF ImageDescription into an eXIf chunk with a CRC. Validation runs before replacing the scene. Original files and settings stay on the device.
- [x] **Live parameters** — The Lit audit covers 2,014 settings and 1,879 modulation targets. Presets reset scene settings while preserving resolution and quality. Geometry seeds, numerical caps and shader coefficients remain source-level settings.
- [x] **Visible math** — editable wave number, phase offset, harmonic amplitude, spatial modulation, damping and travel. Live swell plot, envelope discharge, wave speed, Courant number, grid size, corrected fall time, reflectance, red-channel transmission and object counts.
- [x] **Browser features** — pointer and touch controls, pinch zoom, keyboard shortcuts, fullscreen, optional sound design, clean PNG capture, WebM replay and video export and interface hiding.
- [x] **TypeScript, Three.js, WebGPU and Lit** — strict compiler settings, reusable custom elements, Three.js math and geometry, custom render and compute passes. Lit and Three.js are the only runtime packages.
- [x] **Test suite** — Node tests for integration, parameter ranges, stability, optics, camera picking, resource limits, impacts, collision, buoyancy, skipping and topology. The Chrome test exercises the built application and desktop and mobile layouts.

## Verified in this workspace

- [x] Strict TypeScript check and production build
- [x] Cold Chrome startup with 3,129,802 initial request bytes in the 180-scene development build, no CPU image readbacks and an advancing simulation clock. The browser test also checks update notification, deferral, reload and recovery. See [measurement conditions](GUIDE.md#startup-and-frame-budget).
- [x] All 446 Node tests, including gravity by material, contact momentum, steam release, scene validation, randomization, camera inversion and PNG metadata integrity
- [x] Chrome recorded and exported a replay with seek, restart and playback-speed changes. A synthetic six-second file independently decoded to 180 VP8 frames.
- [x] Lit component checks for 2,701 settings, 2,566 modulation targets, conditional controls and filter and theme changes
- [x] Chrome using SwiftShader, including tour saving and playback, animated hover previews, Lit controls, pausing, stepping, desktop and mobile layouts, preset changes, randomization, stick actions and a PNG download and reimport. ExifTool independently validated the PNG metadata
- [x] [Contact sheet](../renders/Gallery.webp) from the in-app gallery. The [original 400-scene review](reviews/JURY.md) used Dawn on software Vulkan.
- [x] Earlier Ultra stills at 3840 × 2160, 7680 × 4320 and 15360 × 8640 using an offscreen output texture. See the [4K](../renders/Hidden-Sanctuary-4K.webp) and [16K](../renders/Hidden-Sanctuary-16K.webp) frames.

## Fidelity and validation limits

- The [mercury measurement](https://opg.optica.org/josa/abstract.cfm?uri=josa-56-11-1539) anchors a single optical index. The real index depends on wavelength and temperature. Distant reflections use the environment and available scene buffers.
- [Liquid lenses](../packages/waterfall-core/src/sim/suspended.ts) use ellipsoids, a smooth bridge to a neighbour, a capillary vibration model and bounded internal reflection. Their bright floor marks approximate a [ball lens](https://www.edmundoptics.com/knowledge-center/tech-tools/ball-lens/). The lenses hover along programmed paths. Physical objects and splashes run in the particle simulation.
- Close focus uses thin-lens geometry and a screen-space depth filter. Hidden surfaces and a real optical stack would contribute detail outside the current view. The post filter has no access to those samples.
- The [display shader](../packages/waterfall-core/src/gpu/reconstruction.wgsl) uses twelve neighbouring texels in one frame. Subpixel details can disappear when using low render scales. There is no temporal training data or vendor-specific accelerator.

The checklist above tracks delivered controls and tested behavior. The gallery includes original reviews and replacement shots through 1.3. The guide also includes labeled comparisons and high-resolution examples from earlier builds. These boundaries still apply to the simulation and measurements.

| Area | Implemented | Remaining limit |
| --- | --- | --- |
| Camera and tour playback | Animated viewpoints, saved control snapshots and two simultaneous worlds | Tour cues restart camera and physics. Incoming images are capped at 1920 pixels on the long edge during a morph. |
| Light transport | Directional shadows, local emitters, planar reflections, screen-space refraction, droplet interfaces and refracted sunlight | Off-screen rays have limited data. No hardware acceleration structure or per-lamp shadow maps. |
| Shutter and time lens | HDR peak retention with adjustable decay and a local spray clock | This approximates a bright long exposure. Dropped objects and the pool stay on simulation time. |
| Probe | GPU color, depth and solver samples | GPU tags identify many objects. Untagged surfaces use ray and region estimates. Transparent layers, displaced water, post effects and HDR can affect interpretation. |
| Fluids and collisions | Height-field waves, parametric sheets, particles and mass-weighted body contacts | No 3D volume-conserving pressure solver. Single-valued terrain cannot represent overhang interiors. Door and crate contact bounds are approximate. |
| Surfaces and realism | Scanned geometry, material maps, multiscale normals, procedural water and terrain | Ultra photorealistic names a shading mode. Geometry, plants, fire and spray retain visible approximations. World falls share the simulator’s dimensions. |
| Temperature and planets | One-phase ice growth, boiling, fire, steam, planet maps and phase lighting | No volumetric heat transport, chemistry or orbital dynamics. |
| Replay | Scene files include camera, speed, clocks, settings, objects and stick state | GPU waves, exposure history, wet marks and uncommitted inputs reset. Links depend on a named preset. Large time jumps without an oscillator checkpoint approximate initial feedback phase. |
| Curved spaces | Edge identifications and configurable forces | View and lighting calculations remain Euclidean. |
| Replay and video | A bounded WebCodecs buffer, seekable VP8/WebM and optional MediaRecorder audio | Replay needs VP8. It falls back to silent video if the stereo track or Opus encoder is unavailable. Encoder load may drop frames. Settings and simulation state are stored in PNG or JSON. |
| Performance | Adaptive rendering, GPU pass timing and reproducible course definitions | Quick check was exercised in software. No verified hardware score or guaranteed FPS. Browser frame metrics cannot measure whole-card utilization or temperature. |
| Sound | Field recording, impulse responses, synth, fake microphone test and local sidechain | Physical microphones, listening conditions and an external audio interface remain unverified. |
| Hardware verification | Chrome with SwiftShader and offscreen Vulkan renders, including earlier stills through 16K | Physical HDR, RTX 4090 frame rates, browser presentation and browser PNG capture at 16K are unverified. Film and display effects are simulations. PNG, video and replay use SDR. |
