# Cascɐdè studio checklist

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Release schedule](ROADMAP.md) · [Reviews](JURY.md) · [Before and after](docs/reviews/SCENES.md) · [Shipped work](RELEASE-CHECKLIST.md) · [Controls](GUIDE.md) · [All scenes](CATALOG.md)

This tracks the work in progress. A check marks the named result. Release and hardware checks have their own lines. The version under **Help** identifies the public build.

## Maintenance

- [x] **[1.2.0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4ab55c6)**. Run the [independent regression audit](docs/TEST-AUDIT.md) and [sound review](docs/audio/REVIEW.md). Check all new shots in Chrome. The public build has its own [release check](RELEASE-CHECKLIST.md).

- [x] **1.1.4** Test the four music responses across all 400 scenes. Check a 36 dB level change across four display rates, selectable sensitivity, Drop with Stick, and shared arrow navigation.

- [x] **1.1.3** TypeScript and the error-level lint check passed. All 305 automated tests passed. Browser checks cover device caps, macro editing, A/B, theme switching, image and file handling, detector stereo and worker preparation.

- [x] Check the copy-version button in Help, image and text clipboards in separate tabs, and file transfer with animated GIF and PNG.
- [x] Test device ceilings for slow laptops, lightweight startup, smooth A/B travel and reuse of render targets at handoff.

- [x] Reproduce the First World.wrl feedback failure and verify stable stereo at 32, 44.1 and 48 kHz. Publish 1.1.1.
- [x] Check image-only copying after copying a URL, all four entry points, ordinary text selections and a denied copy. A second Chrome tab received a PNG. A physical Discord paste still needs confirmation.
- [x] Ship-ready controls for tour looping, one Anime look with an era slider, 80s cartoon and compatible older scene links.
- [x] Remove competing floor surfaces in Platform Zero and seat the Giza spillway. Both still get a separate composition review.
- [x] Test synthetic tab sharing, local analysis, missing audio, cancel, stop sharing, switch input, stale grants and desktop loopback.
- [x] Verify six audio visualizers including a very quiet signal and a mastered mix. Check the detector, routing, browser controls and actual pictures.
- [x] Smooth Saturn’s globe and rings together. Verify more than one thousand consecutive samples.
- [x] Refresh the catalog, documentation, gallery and release evidence. [1.1.2](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bc2bd18) passed 277 tests. All 44 deployed files matched the [Pages build](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50559335286).

- [x] Refocus Silver Meadow to keep the water and banks sharp while leaving nearby leaves soft.

## Scene work

Every scene needs a visible source of water, a plausible path, an impact and a readable pool or a deliberate detail view. Review opening, motion and a second camera angle. Keep a style when it helps the picture. Make new options available through ordinary controls and scene links.

- [x] **The Meridian Isles**. Review all eight island views. Give The Clockmaker’s Well a working astronomical clock, a real foundation and a clear view of the falls. Align the wheel, wake and spray in The Tide That Climbs and The Saltfern Mill. Recess the boat lamp into the bow and check Two Little Pines and the lantern shots.
- [x] **After Hours and Idle Time**. Inspect all desktop and screensaver scenes. Replace the plumbing overlay with a collector. Integrate Executive Aquarium with water. Reveal the falls and pool at The Diner at Light Speed. Remove the maze and ricocheting lines, including code and controls. Keep old links usable.
- [x] **Cloud Terraces**. Rebuild The Flooded Ballcourt and Splayed Upon the Chac Mool. Review the whole set for grounded masonry and water passing through the site. Remove borrowed court geometry from The Drowned Forge.
- [x] **The Grand Tour**. Check all eight planets. Watch the alignment between Saturn’s tilted globe and rings in motion.
- [x] **Neon Runoff**. Keep the mood of Blackwater Exchange. Make the other works, drainage channels, exhaust and lights believable at human and industrial scales.
- [x] **Skycity**. Research underground illustration, animation, film and urban design. Give Cloud Customs and Reservoir of Air a city with a working aqueduct, layered clouds and readable human scale.
- [x] **Last Exit**. Study liminal games and architectural photography. Keep The Other End as a reference. Review empty concourses, corridors, lighting, material scale, reflections and the visible source of flooding.
- [x] **Machine Garden**. Rework The Singing Spine. Give Amber Lens heavy industrial structure, The Brine Organ a utilitarian research facility and Salvage Weather a weathered recovery machine. Review Weld Light and The Last Dry Dock with the same attention.
- [x] **Transit scenes**. Revisit Platform Zero, All Change, Up Service and The Return Ticket as a connected flooded rail system. Give Up Service a tall original citadel and a spillway that feeds the station.
- [x] **Binary Light**. Separate the two solar elevations in Double Exposure. Preserve its framing.
- [x] **Ink, print and animation**. Rebuild the skulls in The Big Drip and related shots. Revisit The Bronze Giant. Preserve The Night Crew’s direction, increase whitewater separation in The White Cut and keep the painterly studies quiet.
- [x] **Worlds on a Wire**. Give Temple of the Glowing Orb and The Windmill Demo a geometry and motion pass in the original low-poly style. Check all five shots.
- [ ] **Julia After Rain**. Expand the translucent fractal effect. Keep the water and landscape visible. Test each control independently.
- [x] **Keepers**. Protect the extreme close-ups, First Draw, Maple After Rain, the painting studies and The Other End when changing shared assets.

## Current release checks

- [x] Start without a stored limit, adapt to sustained load, honor a manual cap and recheck automatically on request. Exercise the lightweight link and saved manual caps in Chrome.
- [x] Put Mixer on the main toolbar. Check its Lit channel strips, editable EQ curves, solo/mute and channel bypass in narrow and wide layouts. Verify stereo filter gains at three sample rates.

- [x] **Theme handoffs**. Reproduce open windows clipping away during theme changes. Verify persistent panels stay visible while newly opened windows still honour the reveal setting. Check 64 rapid switches separately from WebGPU.
- [x] **Macro access**. Make Macros visible next to Simulation, open with K, fold or drag with keyboard and pointer, share live settings with Quick. Verify desktop and phone in Chrome.
- [x] **Macro reliability**. Exercise eight slots, endpoints, inverted ranges, interacting routes, Store and Recall, imported banks, search, tour and A/B playback, superseded edits, old links and the complete preset collection.
- [ ] **Scene performance**. Compare running and swapping scenes. Start with Rain on the Desktop, test every screensaver and check GPU timing outliers, real frame pacing and loading. Give software measurements their own column.
- [x] **Animated transfer**. Exercise true multiframe files in a second browser page. Offer only supported copy formats and show the file workflow for chat apps. Check cold starts, denied and cancelled operations.
- [x] **Audio and sidechain reliability**. Test feedback, peak levels, thresholds, ducking, meters and detector timing through every input, across interrupted playback and crossfades.

## Simulation, sound and presentation

- [x] **Macro photography**. Dedicated close-focus optics, magnification, working distance, focus travel and a tour through honey, syrup, molasses and fresh water.
- [x] **Suspended liquids**. A controllable family of merging liquid lenses. Independent shape, spacing, motion, tint, refraction, highlights and material presets. A dedicated tour and reusable controls.

- [x] Give the sheet depth from lip to plunge, anchor the upstream section, break up rectangular edges and model impact, drag, mist, caustics and sunlit spray. Validate a close camera pass. Protect the pool appearance.
- [x] Verify full water and solid contacts for Checkerball and stick, including shared gravity, wetting, wakes, picking, save and replay.
- [x] Compare full resolution with optional WebGPU reconstruction and sharpening on the same frames. Separate browser measurements from physical GPU evidence.
- [x] Make scene and tour thumbnails in the running app. Bound GPU work and reuse previews across Lit components. Check first open, rapid scrolling and stale results.
- [x] Check the editable eight-control macro panel on every preset. Verify links, routes, LFO and sidechain interactions.
- [x] Test independent audio handoffs and recovery. Add a floating channel mixer, environmental pickup, room response and diagnostics for silence.
- [ ] Author original electronic and noise studies, experimental sleeve art drawing on Warp Records design, groups of floating liquid lenses with material and motion controls, a wizard’s palace and a flooded archaeological adventure.
- [ ] Review all visual assets in the app. Independently score readability of the water, composition, materials, integration, animation and cost. Record disagreements and retest the weakest results.
- [x] Render every preset through the audio engine. Independently rate headroom, noise, balance, variation, scene fit and transitions. Keep quiet scenes intentional.
- [x] Run the edge-case test audit, browser checks, formatting and release review. Update the main documentation and pictures.

## Second preset pass

- [ ] Audit every shot for weak openings, recycled compositions, misplaced props, poor water contact and redundant effects.
- [ ] Play all eight macros on every preset separately and in combinations. Replace generic mappings with deliberate gestures.

## Photo

- [ ] Expose a separate still render with fixed simulation time, selectable resolution, 1–32 samples, progress and cancellation.
- [ ] Check GPU memory, output dimensions, scene metadata, transparency at edges and continuity across the whole frame.
- [ ] Improve temporal stability on spray, wet stone highlights, leaves and contact shadows.

## Studio instruments and living weather

- [ ] Track dye from a picked source through the waterfall to the basin. Include both pulse and continuous release modes.

- [ ] Route the three waterfall signals independently. Use flow at the lip, impact strength and spray to animate light, space and the second world.
- [ ] Limit zone edits by height, speed and wetness with soft thresholds.
- [ ] Reusable bass, midrange and treble routes. A music tour with transparent fractals and moving feedback, editable in any scene.
- [ ] Add camera moves to tour cues, optical match cuts, and optional beat timing. A beat can start the handoff early and can never delay the scheduled exit.
- [ ] Play a normal editable opening tour once. Respect reduced motion, direct links and user input. Use existing macros for show intensity.
- [ ] Move the camera through the waterline, with underwater light, bubbles, lens wetting and a smooth sound change.
- [x] Document and validate the [architecture diagrams](docs/architecture/README.md).

- [x] Add a smooth manual A/B throw with adjustable glide, a wider blend, and consistent motion through reversals.
- [x] Give crickets and birdcalls independent voices, spatial controls and mixer sends.
- [x] Create original dub-techno patches and a tour with syncopated sub, chord stabs, dusty edits and filtered tape returns.
- [ ] Model wet banks, moss retention, puddle drainage and tide markings after a flood.
- [ ] After 1.1.3, add autonomous, reproducible weather fronts with adjustable buildup, storm crossings, clearings, runoff, changing light, wind and responsive sound.

## Held for later

- [ ] Optional timeline inside Edit tour. Research and mockups only.
- [ ] Slit scan and time-stop experiments remain deferred.
- [ ] Confirm physical HDR, a sustained RTX 4090 run, the reported Firefox stalls and full-size 16K output on appropriate hardware.
