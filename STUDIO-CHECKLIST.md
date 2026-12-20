# Cascɐdè studio checklist

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Shipped work](RELEASE-CHECKLIST.md) · [Controls](GUIDE.md) · [All scenes](CATALOG.md)

This tracks the work in progress. A check marks the named result. Release and hardware checks have their own lines. The version under **Help** identifies the public build.

## Maintenance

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
- [ ] Refresh the catalog, documentation, gallery and release evidence. Check the source, deployed version and public assets after publishing 1.1.2.

- [x] Refocus Silver Meadow to keep the water and banks sharp while leaving nearby leaves soft.

## Scene work

Every scene needs a visible source of water, a plausible path, an impact and a readable pool or a deliberate detail view. Review opening, motion and a second camera angle. Keep a style when it helps the picture. Make new options available through ordinary controls and scene links.

- [ ] **The Meridian Isles**. Review all eight island views. Give The Clockmaker’s Well a working astronomical clock, a real foundation and a clear view of the falls. Align the wheel, wake and spray in The Tide That Climbs and The Saltfern Mill. Recess the boat lamp into the bow and check Two Little Pines and the lantern shots.
- [ ] **After Hours and Idle Time**. Inspect all desktop and screensaver scenes. Replace the plumbing overlay with a collector. Integrate Executive Aquarium with water. Reveal the falls and pool at The Diner at Light Speed. Remove the maze and ricocheting lines, including code and controls. Keep old links usable.
- [ ] **Cloud Terraces**. Rebuild The Flooded Ballcourt and Splayed Upon the Chac Mool. Review the whole set for grounded masonry and water passing through the site. Remove borrowed court geometry from The Drowned Forge.
- [ ] **The Grand Tour**. Check all eight planets. Watch the alignment between Saturn’s tilted globe and rings in motion.
- [ ] **Neon Runoff**. Keep the mood of Blackwater Exchange. Make the other works, drainage channels, exhaust and lights believable at human and industrial scales.
- [ ] **Skycity**. Research underground illustration, animation, film and urban design. Give Cloud Customs and Reservoir of Air a city with a working aqueduct, layered clouds and readable human scale.
- [ ] **Last Exit**. Study liminal games and architectural photography. Keep The Other End as a reference. Review empty concourses, corridors, lighting, material scale, reflections and the visible source of flooding.
- [ ] **Machine Garden**. Rework The Singing Spine. Give Amber Lens heavy industrial structure, The Brine Organ a utilitarian research facility and Salvage Weather a weathered recovery machine. Review Weld Light and The Last Dry Dock with the same attention.
- [ ] **Transit scenes**. Revisit Platform Zero, All Change, Up Service and The Return Ticket as a connected flooded rail system. Give Up Service a tall original citadel and a spillway that feeds the station.
- [x] **Binary Light**. Separate the two solar elevations in Double Exposure. Preserve its framing.
- [ ] **Ink, print and animation**. Rebuild the skulls in The Big Drip and related shots. Revisit The Bronze Giant. Preserve The Night Crew’s direction, increase whitewater separation in The White Cut and keep the painterly studies quiet.
- [ ] **Worlds on a Wire**. Give Temple of the Glowing Orb and The Windmill Demo a geometry and motion pass in the original low-poly style. Check all five shots.
- [ ] **Julia After Rain**. Expand the translucent fractal effect. Keep the water and landscape visible. Test each control independently.
- [ ] **Keepers**. Protect the extreme close-ups, First Draw, Maple After Rain, the painting studies and The Other End when changing shared assets.

## Simulation, sound and presentation

- [ ] Give the sheet depth from lip to plunge, anchor the upstream section, break up rectangular edges and model impact, drag, mist, caustics and sunlit spray. Validate a close camera pass. Protect the pool appearance.
- [ ] Verify full water and solid contacts for Checkerball and stick, including shared gravity, wetting, wakes, picking, save and replay.
- [ ] Compare full resolution with optional WebGPU reconstruction and sharpening on the same frames. Separate browser measurements from physical GPU evidence.
- [ ] Make scene and tour thumbnails in the running app. Bound GPU work and reuse previews across Lit components. Check first open, rapid scrolling and stale results.
- [x] Check the editable eight-control macro panel on every preset. Verify links, routes, LFO and sidechain interactions.
- [ ] Test independent audio handoffs and recovery. Add a floating channel mixer, environmental pickup, room response and diagnostics for silence.
- [ ] Author original electronic and noise studies, experimental sleeve art drawing on Warp Records design, groups of floating liquid lenses with material and motion controls, a wizard’s palace and a flooded archaeological adventure.
- [ ] Review all visual assets in the app. Independently score readability of the water, composition, materials, integration, animation and cost. Record disagreements and retest the weakest results.
- [ ] Render every preset through the audio engine. Independently rate headroom, noise, balance, variation, scene fit and transitions. Keep quiet scenes intentional.
- [ ] Run the edge-case test audit, browser checks, formatting and release review. Update the main documentation and pictures.

## Studio instruments and living weather

- [ ] Reusable bass, midrange and treble routes. A music tour with transparent fractals and moving feedback, editable in any scene.
- [ ] Add camera moves to tour cues, optical match cuts, and optional beat timing. A beat can start the handoff early and can never delay the scheduled exit.
- [ ] Play a normal editable opening tour once. Respect reduced motion, direct links and user input. Use existing macros for show intensity.
- [ ] Move the camera through the waterline, with underwater light, bubbles, lens wetting and a smooth sound change.
- [ ] Document and validate the 1.2 architecture diagrams.

## Held for later


- [ ] Optional timeline inside Edit tour. Research and mockups only.
- [ ] Slit scan and time-stop experiments remain deferred.
- [ ] Confirm physical HDR, a sustained RTX 4090 run, the reported Firefox stalls and full-size 16K output on appropriate hardware.
