# WaterfallSim studio checklist

[Studio map](../STUDIO-MAP.md) · [Detailed idea archive](../IDEAS.md) · [Review notebook](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md) · [Play](https://thewaterfall.co/) · [Release schedule](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md) · [Reviews](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/JURY.md) · [Before and after](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SCENES.md) · [Shipped work](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md) · [Controls](../GUIDE.md) · [All scenes](../CATALOG.md)

This tracks the work in progress. A check marks the named result. Release and hardware checks have their own lines. The version under **Help** identifies the public build.

[Latest playtest](CHANGES.md) · [What remains for 1.4](#next-in-testing) · [Release checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md) · [1.5 and 1.6](#remaining-work-by-release)

## Preview 36 · Mobile startup, Explorer, tools and tours

- [x] Compare the first-frame resource requests for a phone, a tablet with and without a pointer, and an unchanged desktop.
- [x] Reduce iOS and iPadOS startup pressure before the first frame. Protect the reader’s settings across a failed start, and test graphics errors and recovery.
- [x] Check touch, rotation and WebGPU startup on simulated phone and tablet screens. See the [measurements and hardware limits](../PERFORMANCE.md#reproducing-the-mobile-checks).
- [ ] Check a physical iPhone and iPad with the reported two-load GPU failure.
- [x] Put Encascada in **Educational**, Tour Editor in **Editors** and the clock in **Timekeeping**. Preserve app IDs, favorites and search.
- [ ] Run the release checks and verify public files.

## Studio follow-up · Explorer and tools

- [x] Compare Explorer and Simulation by setting key, path, help, active state, search, favorites and editing behavior. Fix mismatches at the shared source.
- [x] Make the path and description readable beside each setting in Explorer.
- [x] Rebalance the bottom tool editors for short and wide displays. Select the matching tool when launched from Apps. Check previews, tap and hold, keyboard support and touch.
- [x] Measure tour scrubbing, reduce preview latency and test the playhead, camera and scene at boundaries.

## Preview 35 · Encascada reading and navigation · published

- [x] Combine the opening page, full-text search and Contents. Keep A–Z as an option, the five featured scenes and all eight diagrams.
- [x] Check every topic and place with both media filters. Each of the 83 articles appears once in the default order.
- [x] Open titles directly. Restore the title, search, filters and scroll position with Back. Test Back before the new heading renders.
- [x] Inspect every article at five viewport sizes and two text scales in Chromium. Check the month labels, controls and diagram captions at 320 px.
- [x] Sweep 20 browser sizes across all five sections. Check that closing and reopening the window restores both a scrolled Contents list and a scrolled article. These are Chromium viewport checks.
- [x] Pass 647 studio, 585 world and 91 simulation tests with no skips. Run the interface checks, all 344 toolbar layouts and the 589 catalog links.
- [x] Check the production bundle. The book is 173,075 bytes compressed, down 3,811 bytes from Preview 34. Startup JavaScript grew by 140 bytes. Both measurements use Node gzip and exclude the unchanged terrain worker.
- [x] In Chrome with software WebGPU and a 24 Mbps connection profile, check cold and cached startup. The book loaded once, only on opening. Play Kaieteur Falls, open both libraries, fold the window, load the scene, then send a sun angle from the rainbow diagram to the scene and reset an edit in Explorer.
- [x] Start the standalone HTML in a fresh offline Chrome context. Check all 83 titles, find Victoria Falls by its local name, return to the results and open the rainbow diagram.
- [x] Verified [source ed9112f](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/ed9112f) on [Pages 8e2882b](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/8e2882b). The [public URL](https://thewaterfall.co/) and update check both returned Preview 35, build `bba6c77f6e97cab9`. All 146 hosted files matched the tested build byte for byte.

## Preview 34 · Explorer and Encascada · published

- [x] Rename the settings window to [Explorer](../PARAMETERS.md#explorer). Check all 1,171 Simulation settings in Chrome. The folders show 1,119 directly and 52 open the relevant editor.
- [x] Check tag removal in two tabs, keyboard focus on window controls and article text, inactive effect previews, A/B comparisons and resets after changing a macro mapping.
- [x] Check all 513 scenes. Each of the 5,621 assigned macro faders changed at least one setting and could be reset. This checks the values. It does not rate how the changes look or sound.
- [x] Exercise [Encascada](../ENCASCADA.md) at 320 px and on desktop. Check the atlas filters, missing measurements, article links, reading history, eight diagrams and the handoff to Explorer.
- [x] Include the book in the offline build and defer the 176,886-byte compressed module on the web. Compared with Explorer alone, initial application JavaScript grew by 8,328 bytes. Both measurements use the release scripts compressed with Node gzip and exclude the unchanged terrain worker.
- [x] Check all 589 catalog links, 344 toolbar layouts and 27 separate Dawn suites.
- [x] Pass 645 studio, 585 world and 91 simulation tests. Run the window checks through the Mixer, macros and color panels, including the narrow layout.
- [x] In Chrome with software WebGPU and a 24 Mbps network profile, load the site cold and again from cache. Open the book, animate Kaieteur Falls, open both libraries, fold the window and restore a sun angle from Explorer. The book downloaded once.
- [x] Check the update notice, postpone the reload, then reload and recover the edited flow and paused state in Chrome.
- [x] Verified [source 16ce80b](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/16ce80b) on [Pages 1f77e37](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/1f77e37). The [public URL](https://thewaterfall.co/) served Preview 34, build `74ae5d4c1e83470a`. All 146 hosted files matched the tested build byte for byte.

## Preview 33 · published

- [x] Merge the new directed tours. Remove both railway scenes, their four stops and macros, and the elevated line from 2815. Keep the canal, club and lighthouse on a 128 BPM loop.
- [x] Check the catalog and links for all 513 scenes and 76 tours. Exercise all ten additions in the Tour Editor.
- [x] Keep catalog shots compact until selected. Reopen ten edited tours from one browser profile, preserve old saves and leave full JSON export available.
- [x] [Check the opening image](../TOURS.md) for each of the 48 new scenes. Compare the existing 465 scenes and 447 cues with Preview 32.
- [x] Drag the Tour Editor ruler to see the actual shot and transition. Check reverse motion, held scenes, pause, resume, cancellation and keyboard access.
- [x] Check the mirrored frame inside the editor, including cleanup on release and Escape.
- [x] Render the ten new audio sequences at their written pace. [Measure all 104 transitions](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/DIRECTED-33.md#listening-check).
- [x] Update the [2815 screen](../audio/2815.md) across the guide and earlier reviews. Verify the three waterfront shots in the browser at 55, 58 and 61 seconds.
- [x] **Release checks.** 611 studio, 585 world and 91 simulation checks passed, plus 27 native WebGPU suites. Chrome passed the Lit interface run, browser save and reopen, and Tour Editor playback, dragging and cancellation.
- [x] Retire 46 old scripts from Pages, keeping Preview 32 available through the home page cache interval. All 46 former URLs returned HTTP 404.
- [x] Verified [source f13bdac](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/f13bdac) on [Pages a30a6c2](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/a30a6c2). The public URL served Preview 33, build `a5eab6e1c043d47a`. All 144 hosted files matched the release byte for byte.

## Proposed

- [ ] [**GR1PH4ND camera rails**](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md#camera-rails-and-spoken-cues). Explore editable camera and target paths with water clearance and a shared tour playhead.
- [x] [**SCRIPTURE phrasing**](../audio/SCRIPTURE.md#read-in-time). Read in time with the scene, land a word on the bar and count the pauses in bars. Ducking the scene under the voice is not built.
- [ ] [**Drift**](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md#drift-particle-instrument-proposal) (working title). Move the existing Particles & fog controls into one instrument. Mix layer amounts directly. Place ground fog and shape landing mist on a cross-section. Show when fire-dependent layers are inactive. Keep precipitation in Weather and liquid spray in Droplets. Preserve saved settings, modulation and search.
- [ ] **Moonbeamz.** Follow Orrery’s moon, phase, eclipses and horizon. Consider moving the existing moonlight level here and shaping the silver reflection, mist shafts, lunar halo and moonbow on a draggable night waterfall. Leave orbital controls and tides in Orrery. Check the existing night lighting first.

## Next in testing

- [ ] **Final build.** Repeat the [release checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md) on the assembled 1.4 candidate. Exercise the 70 Apps, 26 mixer sources, returns and master, including opening an instrument again from Return A.

- [ ] **MacBook Safari playback.** Check the choppy sound reported after a few minutes in several scenes. Separate graph silence, output underruns, missed notes and display stalls. Record [sustained playback measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-30.md) and what still needs Mac hardware.

- [ ] **Stacked windows.** Compare physical laptop, phone and desktop GPUs under the same waterfall, camera path, scene resolution and sound settings. Measure both stacking orders, clips while moving windows and audio continuity. [What the software test covers](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/MIX-25.md#browser-measurements).
- [ ] **One final Astra Max pass per scene.** Use the [individual scene entries](../reviews/SCENE-FINAL.md). Listen, watch, tune and check at least six named, distinctive macro presets per scene. Include the entry and exit in every tour. Keep the earlier gallery evidence separate.
- [ ] **Integration audit.** Follow controls through simulation, picture, sound and persistence. Review native menus on actual phones. Record approximations and untested devices separately.

## Preview 32 · published

[Field guide and screenshots](../CAMPFIRE.md) · All 69 previews measured at four screen sizes.

- [x] **Apps discovery.** Reuse the scene library’s favorites controls and keyword handling. Keep the saved collections independent. Write short usage notes, fictional Waterfall Co. lore and three tags per app. Verify search by title, tags and keywords, keyboard starring and persistence in a new instance.
- [x] **Launcher size.** Enlarge the glass orb to 56 px on desktop and scale the workstation and phone versions. Check the open list, live previews and captions at desktop and tablet widths.
- [x] **Campfire.** Use the same fire, heat, sparks, smoke and quenching state as Simulation. Keep the separate FireSound channel. Check presets, direct drag, route controls, relighting and small screens.
- [x] **Tap and hold.** Tap Skip to use it. Hold to select it and open its controls. Open it from Apps to keep the current tool. Check dragging, folding, relaunching and Loupe handoff.
- [x] **SunO))).** Restore the leading app icon alongside the smiling sun and three arcs.
- [x] **Preview cadence.** Check continuous motion, pause, step, resize, the last camera edit and reopening a monitor.
- [x] **Overlapping windows.** Check the shared glass with Explorer, SCENE.EXE and Mixer. Check both stacking orders, folding, restoring, clearing the sampling layer and keeping exposed meters live.
- [x] **Performance.** Compare [four runs in both orders](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/FIELD-GUIDE-32.md#window-cost) with the same clock, wind and sound. Designer used 64–67% less main-thread time. The four-window median changed in opposite directions across runs.
- [x] **Release checks.** 605 studio, 585 world and 91 simulation tests passed. The 27 native WebGPU suites passed across separate runs. After an intermittent failure in the native photo test, we retained its Dawn instance and adapter through shutdown and checked twelve fresh runs. Chrome covered 328 toolbar layouts, 51 themes, 30 tool layouts, 35 Performance menus and 276 previews. The actions, settings, window and catalog checks, TypeScript, production build and documentation checks passed. Lint reported 1,474 existing warnings. GPU checks used software rendering.
- [x] Verified [source 2079859](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/2079859) on [Pages 334f15a](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/334f15a). The public URL served Preview 32, build `0c271162fcabece0`. All 144 hosted files matched the release byte for byte.

## Preview 31 · published

- [x] **SunO))) and Apps.** Reuse the solar face and three arcs in the launcher, preview, title and device. Keep the searchable name. Grow the desktop Apps orb to 48 px.
- [x] **Morpheus.** Scrub the outgoing Soft or Cascade morph in the [Tour Editor](../MORPHEUS.md#shape-one-transition). The browser test rebuilt the nine Living Score cues, checked JSON and timing, and measured six layouts.
- [x] **Tool pullouts.** Share one Lit panel across Orbit, Pour, Splash, Skip, Drop, Loupe and Time scale. Checked drag, keyboard, object selection, immediate patterns, 30 pullout layouts, touch magnification and 328 toolbar layouts.
- [x] **Designing the basin.** [One pool, two flows](../MORPHEUS.md#one-pool-two-flows) holds the 42 m pool fixed. The link tests restore each scene and check every setting. Only discharge changes.
- [x] **Release checks.** Passed 597 studio tests, 545 world tests, 90 simulation tests and 27 WebGPU suites. The final Chrome interface scan found no missing controls or routes. The actions, Loupe, desktop theme and toolbar runs passed. Checked TypeScript, build, catalog, documentation links and lint. Lint still reports 1,475 warnings in the project. Chrome used software WebGPU here. Hardware and Safari checks stay open above.
- [x] Verified [source 3f8cae1](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/3f8cae1) on [Pages 0afba2d](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0afba2d). The public URL served Preview 31, build `a5a98fa5c20d94b9`. All 144 hosted files matched the release byte for byte.

## Preview 30 · published

- [x] **Apps size.** Increase the glass orb from 40 to 44 px and scale the pixel tile and phone variants. Check the space next to Input and the open menu at 320 px and above.
- [x] **Workstations.** Add CDE, Solaris OpenWindows, Sun NeWS, OSF/Motif, NeXTSTEP and SGI IRIX with shared window actions. [Compare the six desktops and open the saved scenes](../WORKSTATIONS.md).
- [x] **Appearance checks.** Check toolbar fit, caption and value contrast, live switching and link restoration. Keep previous scene indices stable.
- [x] **[Note playback](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-30.md).** Reuse idle panners and gains for synth and percussion. Preserve the envelopes, notes, filter histories and simultaneous strikes. Check both sample rates. Keep the physical Safari test open.
- [x] **Release checks.** Passed 595 studio tests with Dawn, 545 world tests, 87 simulation tests, 27 GPU suites and 135 browser audio tests. Switched all 40 classic desktops, opened all 58 app windows and checked 328 toolbar layouts. Replayed Into K-Space for 320 seconds at normal priority without missed pulses or reported underruns. The [constrained runs](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-30.md) dropped audio under load. MacBook Safari remains open.
- [x] Verified [source df6cd5f](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/df6cd5f) on [Pages bfaacb3](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bfaacb3). The public URL served Preview 30, build `1c08ceae78e3e277`. All 144 hosted files matched the release byte for byte.

## Preview 29 · published

- [x] **Apps launcher.** Match the desktop with a glass waterfall orb or a square pixel tile. Give it a stable click target and direct access from the phone toolbar. Preserve keyboard search, return focus, desktop themes and reduced motion. Check 328 layouts, including the narrowest tour toolbar.
- [x] **[Black Transit](../GALLIUM-AND-CALDERA.md#lava-on-the-ledges).** Divert magma around both side ledges. Let the second impact renew the molten surface. Check the moving GPU mesh, three camera views, mixed liquids and dry controls. Fit the curved ledge in Last Light and rerun all 6,230 sampled contacts across four scenes.
- [x] **Mixer cost.** Share finished grain and short note paths. Start untouched stereo strips with a single gain and crossfade in the full processing graph when needed. Keep live edits, taps, delay alignment and insert ordering.
- [x] **Playback diagnosis.** Add a steady-scene option to the long playback check, separate from simulated device interruptions. Track real Safari verification above.

- [x] **[Gallium](../GALLIUM-AND-CALDERA.md#shape-the-metal).** Give liquid metal its own App with a deformable, reflective bead. Stretch the neck, split and rejoin the drop. Tie reflectivity, roughness, tension, drop shape, contact spread and impact to the scene.
- [x] **[Caldera](../GALLIUM-AND-CALDERA.md#move-the-cooling-front).** Shape a lava channel and drag the cooling front. Test hot flow, crust, plate size, fracture and pulses on the waterfall and pool.
- [x] **Integration.** Use Liquid Love's recipe for both. Verify presets, doses, switches, modulation, menus, keyboard, touch, scene files, links, real rendered frames and ordinary water.

- [x] Verified [source 483eb26](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/483eb26) on [Pages 42be03f](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/42be03f). The public URL served Preview 29, build `4af350a3a64778c6`. All 144 hosted files matched the release byte for byte.

## Preview 28 · published

- [x] **HEADWORKS response.** Editing the hydraulics engages the model in the same gesture. The new divider splits the feed. The sluice stores water for a surge. Checked all 221 positions and rendered five [comparisons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAY-28.md#split-the-water). Keep the waterfall visible with the app open.
- [x] **Tour Editor.** Bring in the look of an Atari ST and Amiga arranger. Give Camera move stable space, choose scenes with the shared library, play from a click on the ruler, and pause or resume in place. Check transitions, keyboard, pointer cancellation and focus on return.
- [x] **SCRIPTURE.** Favor unbroken 4–6 second readings with 20 additional takes from the verified recordings. Illuminate each spoken word on a printed page and in the letter code. Include one-shots, delayed entrances, live cues, direct mappings and space for echoes.
- [x] **WebKit audio clock.** Connect silent timing markers until the browser retires them. Check cancellation, hidden-tab refills and meter cleanup on a pull-only test graph. [Measurements and limitations](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAY-28.md#long-running-sound)
- [x] **A/B timing.** Give the two loop timing sliders enough room near the single-row breakpoint. At 729 px the pass slider went from 51 to 81 px in the default typeface. Check both loop states, the menu, 96 repeated resizes and 456 width and font combinations.
- [x] **LFO Studio.** Render all six oscillator traces in the selectors and beside the selected waveform on all four channels. Test keyboard, browsing without changes, touch-sized choices and stable placement.
- [x] **Independent strips.** Give each of the 26 sound instruments its own level, mute, solo, pan, sends, inserts, meter and signal chain in Apps and Mixer. Carry over shared-strip settings from older files.
- [x] **Active mixer.** Show the instruments used by the scene. Keep selected and switched-off strips until the mixer closes. Check quiet gaps, modulation, switching scenes, empty mixes, scrolling, returns, Master, narrow screens and search.
- [x] **SunO))).** Put sunlight and optical effects together. Keep celestial positions and time in Orrery, the backdrop in SKYYB0X1000 and lamps in Beamz. Measure the Orrery selector and compass through body and mode changes.
- [x] **∞.** Move the starting slice directly on the waveform. Expose it to modulation and keep the two breaks, speed keys and swing. Use an original ambient sleeve treatment and a gentler sound option.

- [x] Verified [source 1e6ea95](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/1e6ea95) on [Pages bbe5c2c](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bbe5c2c). The public URL served Preview 28, build `c203b126e0e30549`. All 144 hosted files matched the release byte for byte.

## Preview 27 · published

- [x] **HEADWORKS.** Build a modern Dutch water-control desk with English labels. Route upstream storage, gate release, in-flight volume, downstream depth and outlet discharge into the existing simulation. Check conservation, dry spells, spill, save, replay, modulated flow and the disabled baseline.
- [x] **Liquid Love.** Replace the record sleeve with a 500 mL graduated beaker. Meter two additions into a 100 mL base. Check all four phases, bias, viscosity curve, probe, live picture, new blend presets and older links.
- [x] **SCRIPTURE.** Use documented public-domain spoken phrases from Amos, Genesis and other readings. Test random gaps, stereo spread, envelope-shaped stereo delays, source level, effects, silence and offline files.
- [x] **APOLLO.** Add a separate, opt-in Apollo 8 Genesis recording and index the six cues without changing Apollo 11 rotation or existing sound settings.
- [x] **[Faceplates](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/HEADWORKS-27.md#on-the-desk).** Give ∞ stamped keys and two original stickers, paint a terraced waterfall in 2815, add the Waterfall Co. seal to the mixer and make SCRIPTURE highlight each word. Use shared Lit controls.
- [x] **Shared state.** Close the hydraulic gate, reopen it with Liquid Love visible and check probe and beaker updates. Cover spill, modulation at zero, the full-basin save and forward flow onto solid floors.
- [x] TypeScript, build, catalog and lint passed with warnings. Node passed 571 studio, 531 world and 87 simulation tests. Two GPU-only cases were skipped on Node. All 27 software WebGPU suites passed. Chrome passed 132 audio checks, 328 toolbar layouts, 7,089 controls and 6,931 expected mapping routes. Physical GPUs and real phones remain unmeasured.
- [x] Verified [source 81045b7](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/81045b7) on [Pages 400d618](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/400d618). The public URL served Preview 27, build `6fb1c02b263b1c90`. All 123 hosted files matched the release byte for byte.

## Preview 26 · published

[Panel-by-panel review, timings and captures](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/FACEPLATES-26.md)

- [x] **Local Forecast.** Link weather patterns to scene time, show the waterfall and check accumulation, temperature, plant water, contacts, sensors and restore. Check a two-hour snow schedule.
- [x] **Water and landscape.** Match strands to the crest and impact. Check First Snow, The Pale Choir, Last Light, Wind Through Reeds, Emerald Falls, Amber Thread, Four Stacks, the canopy and frogs.
- [x] **Window rendering.** Measure both stack orders with an active effect. Isolate repainting meters, release covered readers and bound the shared blur. Check the 64-tap result against the full pass at 12 window positions and formats.
- [x] **Desktop themes.** Review Windows controls, restore text contrast and add DOS ASCII. Check all 45 themes in wide and narrow layouts.
- [x] **Console and Apps.** Check the 56 app faces, effects and returns for suitable waterfall art. Add a woodcut in Walker House and handwritten tape labels on the Mixer. Draw each field recording from its own waveform in the menu.
- [x] Verified [source 53645ed](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/53645ed) on [Pages 25f7fc3](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/25f7fc3). The public URL served Preview 26, build `75d782e0d96f7916`. All 98 hosted files matched the release byte for byte.

## Preview 25 · published

[Photos, instructions and measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/MIX-25.md)

- [x] **SCENE.EXE and Mixer.** Share the blurred stage, pause hidden displays and skip unrelated strip renders. Animate the Mixer icon without forcing browser layout. Compare preview frames, test both stacking orders, resize and reveal the back window.
- [x] **Macro presets.** One illustrated picker per scene, immediate recall, named personal positions and editable section headings. Keep existing assignments, saved racks and custom ranges. [Scene controls and coverage](../reviews/MACROS.md).
- [x] **Mixing.** Keep the source bank compact and Master pinned. Use the same linked channel after each instrument in Mixer and Apps, with Source, sends A and B, level, tone, pan, mute and solo. Keep EQ optional. Measure actual wet and dry audio.
- [x] **Meters.** Show left and right peaks in each visible header including folded devices. Check reordered racks, suspension, bypass, silence and unchanged output at three sample rates.
- [x] **Tour Editor.** Open a separate, wide timeline from Apps or Tours. Drag, reorder, trim and inspect timing. Keep snapshot, link, JSON and playback support. Keep the loop selection on the A/B fader and add Time per pass.
- [x] **Sound.** FireSound, a draggable BLKH0LE, APOLLO instrumentation, the 1980s Reverb and a 1970s Field Recorder. Check the APOLLO signal through the chain. Cover didgeridoo, steel pan and Sankyoku hit modulation.
- [x] **Working controls.** Show trigger, route and destination in Sens0R. Reconstruct all nine Living Score cues. Give Liquid Love an interactive blend, Walker House a separate meter, Chroma Flow stronger lines, JUL1A a draggable fractal and ALT4R an engraved face.
- [x] **Lighting.** Move celestial bodies in Orrery, rotate the background in Skybox and select the scene’s lamps from the Beamz drawing. Check narrow layouts and changing controls.
- [x] **Interaction and search.** Check scene navigation, effect previews, Add effect at viewport edges, focus, keyboard editing and menu hover stability. Verify 7,054 registered controls and 6,896 mapping paths in the interface audit.
- [x] Verified [source 29e8271](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/29e8271) on [Pages dc52a81](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/dc52a81). The public URL served Preview 25, build `70da2bd3a7813eb9`. All 98 hosted files matched the release byte for byte.

## Preview 24 · published

- [x] [Rain, snow and hail across the valley](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/START-24.md#follow-the-flakes). Compare 45 pairs, top, reverse, underwater, close and wide views at unchanged particle budgets.
- [x] [BLKH0LE and APOLLO](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/START-24.md#apollo-through-blkh0le). Check the actual radio with a Recording insert and on Master. Keep dry signal at zero and correct the loss at high mix. Verify Hold, ducking, tail length and peak limits.
- [x] [A/B Mix](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/START-24.md#ab-mix). Align menu edges and test handles, fader, keyboard, touch and fixed positions across 132 layouts.
- [ ] Complete the entire A/B journey on a hardware GPU. Software rendering passed the camera and water checks. Loop gestures passed in the separate controls test.
- [x] [Startup](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/START-24.md#first-frame). Measure cold and repeat visits with a throttled connection. Keep landscape worker reuse, default quality and offline loading.
- [x] The Loupe follows sky behind the toolbar. Verify the top row and corners on WebGPU, desktop and touch placement, freeze and split.
- [x] Give Waterfall Designer more desktop space. In the reference window, 918 × 677 becomes 990 × 697. Retain the viewport cap.
- [x] Check K0LORS on desktop and touch. Open Color EQ first while preserving Materials, Palette, Tone and Tints.
- [x] Check the release with 1,106 passing Node tests, two adapter-only skips in that run, all 25 native GPU suites, 328 toolbar layouts, 6,901 settings, 6,743 mappings, the separate Loupe tests and release reload recovery. A stale shader test now samples the sky pass. The touch test explicitly opens Materials after confirming Color EQ is first.
- [x] Verified [source d871876](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/d871876) on [Pages 6b8ea4e](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/6b8ea4e). The public URL served Preview 24, build `940d37d56e3dbe85`. All 98 hosted files matched the release byte for byte.

## Preview 23 · published

- [x] [Waterline](../CAMERA.md) in GR1PH4ND. Verify the nine dials, both switches, camera shuffle lock, save, restore, reduced motion and the listener.
- [x] Check every scene across 930,000 camera positions. Check 45 scanned cobbles and 1,212 underwater sightlines through the cliff at three depths.
- [x] Check 6,150 incident angle and index combinations on WebGPU. Compare 44 native frames in Hidden Sanctuary and The Fourteenth Mark. Verify the film dries, zero mix and bypass restore identical pixels.
- [x] Verify the assembled camera build and its example links. All three shots loaded in Chrome. At Low, restoring the reach of the underwater rays brought the full stone arch back into view. The complete rerun passed all 24 native GPU suites after a process crash in the rock contact suite. Three isolated repeats passed.
- [x] Verified [source 56662b0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/56662b0) on [Pages acf361b](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/acf361b). The public URL served Preview 23, build `30d123bbef6dd448`. All 98 hosted files matched the release byte for byte.

## Preview 22 · published

- [x] [Flood memory](../FLOOD.md) raises the pool, shifts reflections, floats bodies and marks the banks. Check all ten controls, 72 stored moisture values, URL and JSON restores, pocket retention and bypass.
- [x] [The Sunken Meridian](../FLOOD.md#the-sunken-meridian) adds a three-scene tour with ten controls. Check the gauge spacing, collision footprints and the view through the open gate.
- [x] [A Wizard’s Palace](../FLOOD.md#a-wizards-palace) adds a three-scene tour with fourteen controls. Verify the floating hat at narrow and wide aspects. It rides the surface and contributes a wake. It has no rigid-body collision response.
- [x] Verify the integrated build. 1,087 Node checks passed with two GPU checks skipped there. The 23 native GPU suites passed separately. Browser checks covered 6,892 settings, 6,734 mappings, 328 toolbar entries, compact controls and six 36-second stereo mixes. See the [separate comparison and its limits](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/FLOOD-22.md#a-check-against-preview-21).
- [x] Verified [source 4a5886d](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4a5886d) on [Pages 3c6672f](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/3c6672f). The public URL served Preview 22, build `995aec48f3dac1bd`. All 98 hosted files matched the release byte for byte.

## Preview 21 · published

- [x] [Beamz](../LIGHTS-AND-MOTION.md#beamz). Check aim, position, glow, celestial shafts and fixture circuits for 78 settings. Compare Moon off and new moon plus six fixture looks.
- [x] [ALT4R](../ALT4R.md). Turn the preview without changing the shot, vary 11 controls and compare 184 reference readbacks across seven scenes.
- [x] [SCENE.EXE and JUL1A FRACTER](../VIDEO.md#sceneexe). Preserve material sends. Compare 37 frames at one time, both bypasses, zero mixes and all 18 programs.
- [x] Verify 1,068 Node passes, two GPU skips, 22 native WebGPU passes, 6,859 controls, 6,711 mappings and 328 toolbar layouts. Compact controls and startup passed. After one native crash during rock impact, the test now waits for completion and releases its resources. Eight isolated reruns and the complete native suite passed on software rendering. The cause of the crash remains unconfirmed.
- [x] Verified [source 0c0bbb9](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0c0bbb9) on [Pages 72bdbbe](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/72bdbbe). The public URL served Preview 21, build `edb78e6331f526d0`. All 98 hosted files matched the release byte for byte.

## Preview 20 · published

- [x] [Liquid Love and Walker House](../LIQUID-LOVE.md) blend and shape liquid without a separate material state. Check 17 × 17 combinations, the A and B endpoints, marbling and the syrup view with plain water selected.
- [x] Compare 22 frames at a fixed camera and time. Preserve scattered light from unresolved syrup bubbles. Sweep 221,400 WebGPU samples and compare with numerical integration. Confirm Air at zero removes both bubble populations.
- [x] [Chroma Flow](../DYE.md) has 28 pigment and print controls. **GR1PH4ND** has 25 camera controls. Keep camera, dye, river and lens changes independent. Reset shot restores the starting view in the comparison fixture.
- [x] [Growroom](../GROWROOM.md) previews the banks and a magnified specimen. Check all 16 settings, the toggle and locked details. Move existing search paths, test 6,852 controls and 6,704 mappings.
- [x] TypeScript, production build, catalog and error-level lint passed. All 34 new code and test files checked at warning level. Node passed 511, 455 and 87 cases, with two GPU-only skips. Software Dawn passed 22 of 22 suites.
- [x] Chrome passed the full interface run, 328 toolbar layouts and the compact WebGPU controls run, including camera, landscape, and stick changes. Phone checks use viewport emulation.
- [x] Verified [source e6466c7](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/e6466c7) on [Pages f17ca22](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/f17ca22). The public URL served Preview 20, build `9a8a75c2e8c13732`. All 95 hosted files matched the release byte for byte.

## Preview 19 · published

- [x] [Sens0R](../audio/SENSOR.md) owns the ten independent signals, contacts and the continuous Water pickup. Check Rain → Spray with another route present, the phone layout, external capture replacement and the shared input detector.
- [x] [Darkroom](../DARKROOM.md) has twelve illustrated stocks, fifteen print presets and a whole-print wet/dry control. Check 876 swatches on WebGPU, both endpoints and intermediate mixes.
- [x] [Instant replay](../REPLAY.md) can carry the enabled simulator mix. Check both ears, silence, unsupported capture, stops, dropped time and preview mute. Keep image formats silent.
- [x] Keep the last stock reachable in the shared picker at 245, 375 and 720 px. Regenerate search paths. Check 6,852 controls and 6,704 mappings.
- [x] TypeScript, lint at error level, catalog and production build passed. Node passed 511, 448 and 87 tests with two GPU-only skips. Software Dawn passed all 21 suites.
- [x] Chrome passed all 125 audio tests, 328 toolbar layouts, interface controls, replay playback and a compact WebGPU run through microphone, file, Water, ADSR, EQ and Mix. The test used simulated mic capture.
- [x] Verified [source 686f08d](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/686f08d) on [Pages 2c3e5fa](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/2c3e5fa). The public URL served Preview 19, build `fc90a0ec5428943f`. All 95 hosted files matched the release byte for byte.

## Preview 18 · published

- [x] [Local Forecast](../REGIONAL-WEATHER.md). Move the existing weather controls to a shared panel. Verify 14 regional settings, precipitation response, keyboard and touch, 39 theme and width combinations, and 210 unchanged simulation readbacks.
- [x] [Riveria](../RIVERIA.md). Fit the pool, preserve the bank and test with Liminal Spaces. Verify 192 combinations and height samples. Compare camera clearance in Orchid Gate and Flood Control Room.
- [x] [Measure sound processing](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/STRIPS-18.md) with idle sources, meters, muted tracks, channel tone, returns and an active EQ.
- [x] [Measure Apps and Mixer performance](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/WINDOWS-18.md) on translucent themes, including partial overlap, foreground changes and bright backgrounds.
- [x] Project lint at error level, TypeScript, catalog and package build passed. Node passed 504, 448 and 87 checks. Two GPU-only cases skipped in Node. The full WebGPU rerun on software Dawn passed 20/20 after an earlier native process abort. The rock-impact suite also passed three isolated runs.
- [x] Chrome passed 125 audio checks, the compact WebGPU controls, the window benchmark, 328 toolbar layouts and an interface sweep of 6,851 controls and 6,703 mappings. Physical device testing remains open.
- [x] Verified [source 5bfb3a1](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/5bfb3a1) on [Pages b7a4ff7](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/b7a4ff7). The public URL served Preview 18, build `b039af4198dbdb54`. All 95 hosted files matched the release byte for byte.

## Remaining work by release

- **1.4** · [Flood Memory](../FLOOD.md), [the waterline](../CAMERA.md) and the two architecture studies have shipped in previews. The [remaining checks](#next-in-testing) cover the final build, sound, device performance, scenes and tours.
- **1.5** · Evolving fronts, envelope followers, branching history and automation for the tour timeline.
- **1.6** · Streaming and social capture. The [schedule](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md) keeps the later releases separate.

## Preview 17 · published

[Review of 149 historical checklist entries](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/COVERAGE-17.md). Source and measurement checks identified 51 completed requests, 80 partial results, nine missing and nine postponed. Counts include repeated requests.

- [x] Complete the [459-scene review](../reviews/CATALOG-14.md). Compare the [final three groups](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PREVIEW-17.md), line up both breaks in ∞, and retest level changes around Plum Receiver.
- [x] Show [EQ](../audio/EQ.md) on demand. Test a clean rack, explicit insert and removal, legacy gain and existing modulation on all 24 strips.
- [x] Give Droplets fixed handles, live optical feedback and accessible adjustment. Check 140 drag targets across compact and full views.
- [x] Light the notes on [Steel pan](../audio/steel-pan.md) and center the phrase presets. Test all 25 pitches on two simulated touch widths.
- [x] Check Atari ST ink on desktop, small toolbar and phone. Complete the compact WebGPU control journey through display filters, desktop themes, vegetation, weather and object controls.
- [x] Compare two playback buffers under graphics load. Verify Chrome follows the [requested buffer policy](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-17.md) for reported counts of two and eight logical CPUs.
- [x] Playback continued through 16 recoveries in 955.5 seconds. No silent PCM run. Chrome reported 720 ms missed output while other tests ran on this machine.
- [x] TypeScript, project lint, catalog and build passed. Node passed 502, 443 and 87 tests across three groups. Two GPU-only cases were skipped there and the separate software Dawn suite passed 20/20. Chrome passed 124 audio tests, 328 toolbar layouts and found all 6,851 controls and 6,703 expected mappings.
- [x] Verified [source 562453b](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/562453b) on [Pages 02364d7](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/02364d7). The public URL served Preview 17, build `98bc0960b2f140b0`. All 95 published files matched the production build byte for byte.

## Preview 16 · published

- [x] Check [tour layouts and reflection comparisons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PREVIEW-16.md), including 320 px, the high-contrast Acid Test theme, fresh entry, held openings, saved tours and recovery from retired modes.
- [x] Verify the on-demand radio, wet-street soundscape, long reverb and bar entry in Chrome. Measure all four new field loops in stereo.
- [x] Check PHiLTER power and monitor against native and browser readbacks. Make the two display devices show examples of the same scene.
- [x] Run the Node tests in smaller processes to release cached application modules between groups. Check all static imports, timing bounds and scene reconstructions.
- [x] Verified [source bfdd3d3](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bfdd3d3) on [Pages 2bcd3ce](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/2bcd3ce). All 95 public files matched the production build byte for byte, including the 16 recordings and both license files. The regular site served `1.4.0-preview.16` with build `99ffc252cd9a0823`.
- [x] TypeScript, project lint, catalog generation and production build passed. The three Node groups passed 499, 443 and 87 checks. The native GPU run covered the two readback checks skipped by Node and passed all 20 suites. Chrome passed 122 audio checks, 328 toolbar layouts and two complete six-stop tour laps. Graphics testing used software adapters.
- [x] The compact browser checks reached both animated previews, four LFO mappings, frozen orbit and PNG download. The remaining end-to-end sequence needs a selector update for the Liquid control and a fresh run.
- [x] Finish the [last three scene review groups](../reviews/CATALOG-14.md) and apply only tested revisions in a follow-up.

## Preview 15 · published

- [x] Verified [source 0097cb7](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0097cb7) on [Pages 1d0d6e0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/1d0d6e0). The public index, app, terrain worker and both license files matched the release build.
- [x] 1,003 unit checks passed. The two optional color readback checks ran in the separate native GPU suite. Chrome passed 118 audio checks and 328 toolbar layouts. There were no unmapped expected routes. This run used software graphics and cannot certify a physical GPU.
- [x] Check [effect previews, Brïn Éo and the linked channel strip](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/DEVICE-FIT-15.md) and [window performance](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/STUDIO-WINDOW-PERFORMANCE-15.md).

## Preview 14 · published

- [x] Share the instrument preview and illustrated effect selector across Apps and the rack. Browsing is silent and selection inserts one effect.
- [x] Fix Profile and Ribbons anchoring at all Designer widths. Keep keyboard, hover and Escape behavior. Sharpen glass markings.
- [x] Add DITT0 private scene notes, sustained Brïn Éo layers and the draggable Divine Moment flower. Rename the generative patch BAD MATH without changing saved routes.
- [x] Reduce unnecessary [window refreshes](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/STUDIO-WINDOW-PERFORMANCE.md) and [GPU work](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/RENDER-PERFORMANCE-14.md). Preserve quality defaults.
- [x] Verify live control sampling across all presets and transient settings in the terrain worker. Repeat interface, native GPU and full release checks.
- [x] Return K0LORS to compact swatches and a conventional color plane. Keep the artwork in the header. Check swatch, eyedropper and keyboard changes in the renderer.
- [x] Add Changes and software licenses to Help. Generate repository and in-app release notes from one record.
- [x] Chrome passed 108 audio checks including Into K-Space playback and recovery. An isolated background test recovered from four forced suspensions. Physical hardware and longer runs remain open.
- [x] Verified [source 0e1f810](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/0e1f810) on [Pages df5e7df](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/df5e7df). Public HTML, app, worker and both license files matched the build. The renderer passed 19 native tests on software Vulkan.

## Current studio queue

### Tours and presentation

- [x] Remove Showcase, first-visit autoplay, gallery slideshows and their controls. Start on the user's scene. Keep named tours, direct links, playback, loop, presentation, cue editing, save, JSON and scene morphs.
- [x] Give Tours one visual picker. Browse without making changes. Show the scenes, time and stop count. Select a tour to cue the opening and make Edit available in context. Check keyboard, mouse and touch, including narrow views.
- [x] Check existing bookmarks and interrupted sessions. Never restart retired automatic playback on an update.

### Sound and instruments

- [x] Make the landscape in Brïn Éo playable by dragging a ridge. Draw the mix and cycle immediately with sound off. Check the positions of all 15 notes.
- [x] Show the effect alone in Add effect. Measure all four source choices at five sizes. Label broad channel shaping Tone and keep the full Equalizer optional.
- [x] Verify the shared channel strip inside a standalone app. Cross-check the same values from Mixer and a second instrument on the same bus.

- [x] Put a linked analog channel strip after each instrument, followed by the same optional effects rack available in the mixer. Check synchronization, level, model, tone, mute, solo, sends, drag order and bypass. Leave EQ optional.
- [x] Put the '80s digital reverb anywhere in the rack, including Aviary. Verify independent tails across channels and returns and seamless edits. Keep the single draggable EQ accessible after every strip change.
- [x] **BLKH0LE** gets a separate insert with extreme predelay, brilliant long decay, a controllable sustain and release, signal ducking and a live singularity. Check stability, bypass, latency, tail level, stereo width and many active instances.
- [x] **2815** generates a late-night city. Hear cars pass on wet asphalt, tires and engines at different distances, distant sirens and a soft bed of city sound. Let it breathe without a strict beat. Keep weather independent. Check sparse intervals, distance, stereo motion and the mix with sustained synths.
- [x] [Check long playback in Into K-Space](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-17.md) across scene changes, hide, suspend, resume, disabled audio and a throttled event loop. Track hidden voices and memory over an extended run.

### Image and performance

- [x] Match the floating liquid reflections in the pool for spheres, beads and Möbius strips. Test mirrored highlights and transmission, scene reflections, angles and flicker in the Warp-style scenes.
- [x] [Measure window responsiveness](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PLAYBACK-17.md) with several overlapping Apps and Mixer. Compare opaque, translucent, front, back, moved and collapsed windows. Keep live controls and shortcuts responsive.
- [x] Add optional small, occasional workers on the factory roof. Verify scale, occlusion and contact with the roof before enabling them in any scene.

### Other requested studio work

- [x] APOLLO radio uses measured flight audio, including long ordinary conversations, tones, static and telemetry calls. Preserve transmission timing. Any optional beat nudge is small and off by default.

- [x] Keep the existing automatic shared rhythm. Drone and Brïn Éo get an optional Enter on next bar, default Now. No transport buttons on every device. No automatic global sound.
- [x] Add ∞, two original atmospheric drum breaks with a shared clock, linked Drums strip, scenes and tour.
- [x] Add the magnifying glass to the bottom tools with adjustable power, size, shape, comparisons and pixel inspection. Keep the scene camera untouched.
- [x] Add LENS interchangeable optical profiles and filters with bypass.
- [x] Separate PHiLTER from Glitch & Bash. Illustrate choices in Textures and across devices where it helps compare results.
- [ ] Measure menu placement, control reach, contrast, scrolling and live preview cost. Include Atari ST, narrow and high DPI layouts.
- [x] Check Riveria and Liminal Spaces in combination. Protect scenery outside the footprint and preserve shared water.
- [x] Add four stereo water clips to Field recorder with independent loop markers and fades. Preserve the original Flowing water and the sample in Grains.
- [x] Refine Droplets and Steel pan.
- [x] Fit current weather controls into a dedicated forecast app. Keep changing weather fronts in 1.5.

## Preview 13 · playtest

- [x] Waterfall Designer draws the active lip, profile and discharge. Five illustrated menus show the geometry before selection.
- [x] Move both A/B loop markers on the mix rail. The pattern picker draws the playback direction.
- [x] Keep one draggable EQ graph. Mute or solo individual bands. Keep Master, Input and channel editing consistent.
- [x] K0LORS works on direct material color and scene grading. Keep legacy color data readable. Rebuild Reverse Label scenes with current controls.
- [x] Keep Skybox settings visible. Put manual and orbit controls next to the Orrery bodies.
- [x] Show signal activity in Apps and instrument menus. Add source icons and mode drawings in SPECTRASCOPE.
- [x] Check audio timing with a stalled UI thread and avoid continuous hidden meter updates.
- [x] Pushed [source 43a2888](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/43a2888) and [Pages 37f5bd0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/37f5bd0). The bare URL returned preview 13 and the published HTML, app and terrain worker matched local file hashes.
- [x] TypeScript, lint, catalog, production build, 978 core checks and 107 Chrome audio tests passed. Two native-only tests were skipped by the core runner. Chrome enumerated 5,665 controls and 5,517 expected routes without omissions.
- [ ] Finish the scene review and repeat the hardware checks listed below.

## Channel strips and inserts · verification

- [x] Give every audio channel a built-in analog strip. Use one signal path and one set of values, with the same reusable Lit strip in Mixer and Apps. Volume, pan, mute, solo, sends and the digital meter stay in sync both ways.
- [x] Order the stack as instrument, linked channel strip, then movable effects. Collapse the strip from its header. Keep the compact Mixer available for balancing while Apps are open.
- [x] Offer an illustrated analog model dropdown with audible curves, practical quick tone controls and a transparent default. Leave the draggable spectrum EQ with band mute, solo and M/S available as a separate Add effect choice. Empty strips must not open a full EQ automatically.
- [ ] Verify gain, frequency response, levels, bypass, CPU cost and persistence per channel, including shared-source apps, silent playback, compact widths, browser zoom and keyboard control.
- [x] Add the same Reverb processor as an insert anywhere on source strips (including Aviary), returns and Master. Each instance has its own mix, bypass, acoustics, time, presets and routing. Keep the shared Return B and the safety limiter.
- [ ] Benchmark opening, editing, stacking and folding windows, scene transitions, GPU startup and long frames. Check CPU and GPU timing independently.

- [ ] Independent review of carrier pitch, intervals, harmonic motion, gain, measuring and bypass semantics. Check realistic hardware-inspired processing without claiming circuit-accurate emulation.
- [x] Give the Divine Moment of Truth flower direct pitch and overtone control. Keep root and fifth attraction gentle, beat offset stable and pitch ribbon free.
- [x] [Check Atari ST buttons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PREVIEW-17.md) in normal, selected, hovered, disabled and pressed states. Verify text and icons against actual surface colors.
- [ ] Compare 1.3.0 to 1.4 preview 13 on matched hardware, scenes and render budgets, including desktop interface and app overhead.

- [x] **∞** · original atmospheric drum and bass sound presets, visual scenes and a tour. Keep the fast broken rhythm, half-time bass and free air moving independently. Search by infinity, Big Bud and drum and bass. All settings editable.
- [x] Occasional factory workers on the roof, off by default. Check grounded feet, railings, natural gait, distance and disappearance behind buildings.

## App checks and follow-up work

- [x] Show each processor face in Add effect before insertion. Keep previewing silent and selection explicit.
- [x] Give Textures a pictured comparison for every mode. Put video filters in PHiLTER, glitch processing in Glitch & Bash and film stock in Darkroom.
- [x] Show camera lens profiles, distortion and physical filter choices in LENS with an optical bypass and safe framing reset.
- [x] Add DITT0, one local text note per scene. Keep the editor bound to the loaded scene.
- [ ] Measure window and app overhead. Check the Widget preview, Windows themes, Orrery, rack resizing and Droplets drag targets.
- [x] Give Brïn Éo long phrases that carry between scenes. Expand field recordings, revisit Steel Pan, and check the sound of every remaining catalog entry.
- [ ] Build the local forecast view with pressure, fronts, long weather cycles and fictional city names.
- [ ] Share tags across apps, tours and scenes. Keep new processors searchable.

## Current 1.4 preview review

- [x] Орбита in Apps under System. Move tempo, swing and tuning off Master. Master keeps sound processing. Show BPM as a reading.
- [x] Return A Echo. A compact tape delay head panel in the style of PSP Audioware, with a live timing view.
- [x] Return B Reverb. 1980s Lexicon-style cream remote, red LED register, tactile fader bank. Check with live impulses and tails.
- [ ] Inspect every dropdown for meaningful previews. Reuse choices, hover and keyboard previews, commit only by selection.


- [x] Publish the tested preview, verify the Pages version and check the fresh and returning paths.
- [x] Performance opens on graphics, with tests separate. Honor manual choices, recover from a slow start and recognize faster desktops.
- [x] Put the loop pattern and selectable range directly on A/B. Preserve travel, delay, direction, tight ranges and round trips.
- [x] Audio engines accept distinct effect chains in source strips, returns and Master. The final limiter stays last.
- [x] Click a strip to see its rack. Add, remove and reorder effects. One shared graphic EQ in the chain, with Mid/Side. Remove the EQ button from each strip.
- [x] Share the rack with Apps, with a collapsible horizontal strip and a compact mixer. Keep one digital meter per strip.
- [x] Clock and Tuning with Soviet space program Nixies, a Dangerous Music style mastering limiter with calibrated reduction and four Eurorack LFO panels with linked scopes.
- [x] Textures with an early Reaktor panel, live material preview and useful controls for each mode.
- [x] Droplets. Label the four direct shape handles, double-click each to reset, show their current values, link dials to the loupe, make inactive controls visibly dormant. Passed Chrome interaction checks and 39 layout combinations.
- [x] K0LORS in Apps, adjacent Mixer and Input, and desktop display settings checked against live windows.
- [x] Match manual positions when starting the Orrery. Check dual suns, independent moons, reef and lunar scenes.
- [ ] LENS focus modes, Growroom foliage, pond frogs, rock contact stability, laminar flow and spray shaping.
- [ ] Check music pulse drift, long-frame recovery and pause/resume. Finish remaining scene reviews.

## Preview scope

Preview 33 includes 513 scenes and 76 named tours. The [change log](CHANGES.md) lists additions in release order. The [scene catalog](../CATALOG.md) links each scene and tour.

### Playtest follow-up

- [ ] Check Orrery on all 459 scenes, including the Earth in Lunar Falls, The Dreaming Reef, both suns in Two Dawns at Longdendale, and the methane bow in Amber Downpour.
- [ ] Compare moving frames at the left rock contact in Last Light and Wind Through Reeds. Check Amber Thread focus at rest and on arrival.
- [ ] Improve hemp silhouettes, translucency, veins and flowers with a source scan. Compare the six scenes up close and at distance.
- [ ] Dedicated frog review. Check anatomy, eyes, skin, landing pose and contact with pads and water.

- [ ] Measure the new windows, Apps launcher and device editors at desktop, laptop, short and narrow sizes. Publish visual comparisons, bounds, control spacing, movement and focus checks.
- [x] Keep the live Apps preview unframed. Scale the device to the available space without changing aspect ratio, moving the directory, duplicating audio or stealing focus.
- [ ] Style UI Settings as a desktop Display panel. Compare every theme to the actual title bars, menus, fields and controls.
- [ ] Check musical phrasing over time. Preserve swing, offbeats, polymeter and free ambient textures. Adjust competing attacks and unintended drift without snapping everything to a grid.
- [x] [Regional weather](../REGIONAL-WEATHER.md). Fourteen editable presets in eight fictional places. Checked that camera, sound and other non-weather settings survive on all 455 scenes.
- [x] [Sens0R](../audio/SENSOR.md) handles environmental signals. Input handles external sources, monitoring, tests and processing.
- [x] Add a magnifier beside the bottom tools. Follow or pin a location and adjust size, zoom, sampling and guides without moving the camera.
- [x] Make Probe movable and keep it within reach when the viewport changes. Reuse window motion and verify dragging in Chrome.

- [x] Waterfall Designer leads Apps. Live shape, lip, flight, direction, flow envelope, laminar jet, sputter and atomizer share the scene settings. Keep Droplets independent.
- [x] App nicknames only. Preserve search by plain language and source names. GR1PH4ND for camera motion. Liquid Love and Waterfall Designer control fluid motion. Walker House for syrups. Chroma Flow for dropping color or liquid into the current and tracing it.
- [x] Growroom for vegetation. Greenhouse styling, visible leaf response, foliage and planting pattern. Growth and vine controls stay in World.
- [x] Spectrascope. Waterfall and forest styling, selectable real audio views and sources. Avoid synthetic activity when stopped or silent.
- [x] Stronger visual identity for SKYYB0X1000.
- [x] Live toolbar indicators for Input, Mixer and Color. Use the existing signals only. Respect reduced motion and inactive windows.
- [ ] Remove inline tutorials, transient messages and duplicate navigation from devices. Keep values, actionable failures, keyboard labels and hover help.
- [ ] Distinguish a played strike from accent amount. Map sidechain and LFO attacks on Didgeridoo, Steel Pan and Sankyoku. Audit similar performance controls.
- [x] The Dreaming Reef. Manual sky controls work before picking an orbit. Engaging orbital motion keeps the visible disc in frame.

- [x] Darkroom. Whole-chain Film Wet/Dry, ILFORD DELTA 400 and 3200, extended-red and experimental color stocks. Preserve older stock indices.
- [x] SCENE.EXE for demoscene compositing and JUL1A FRACTER for the separate Julia field. Keep material targeting and modulation.
- [ ] A single editor for each setting. Pare down Simulation as Apps gain their own editors. Preserve Quick, pins, routes and search.
- [x] App directory. Hover or keyboard preview shows one current instrument in a fixed space. Never launch or change sound from a preview.

- [x] Beamz. Key light, celestial shafts and fixture haze with live source angles. Orrery owns orbital positions.
- [x] [ALT4R](../ALT4R.md) covers stone, foundation, sigils, etching, inlay and glow. Geometry checks include bank exclusions.
- [x] Designer wireframe camera and hover section with measured width, speed and depth independent of the camera filming the scene.
- [x] UI Settings. Glass, typography, classic desktops and tooltips. Verify the full theme matrix.
- [x] Expand SKYYB0X1000 with haze, digital skies, cloud, halo and celestial effects in addition to panorama controls.

- [ ] Measure frame pacing, activation, slider input latency, rack scrolling and scene changes. Rerun independently of other browser work.
- [x] [Riveria](../RIVERIA.md) keeps the shot while the pool changes. Check pool design, seams and lighting with Liminal Spaces.
- [x] [Liquid Love](../LIQUID-LOVE.md#liquid-love). One window for existing liquids, blends and their physical response, with a 1970s soul sleeve and a live pour.
- [ ] Stronger photographic Darkroom faceplate. Check film, exposure, stock, grain and lens settings in the scene.
- [ ] Check Orrery activation in manual scenes. Keep the current planet in frame when switching to orbits where feasible. Proposed Planetary Study combines the views.
- [x] Compact mixer. Strips alone or strips and rack. Match each vertical strip to the foldable horizontal version in Apps.

- [x] Shared insert rack in Mixer and Apps. Anchor each instrument, Echo and Reverb at the input. Add and remove individual processors. Make dragging change real DSP order. Keep the Master safety limiter last.
- [x] Use horizontal channel strips in Apps and vertical strips in Mixer, with the same Lit controls, processor components and channel data.
- [x] Compare Sankyoku to acoustic performances, tune each voice and validate presets. Run a separate review for full sound programs and the music in every visual preset.

- [ ] One reverb path through Return B. Retire the old Room sends, migrate saved scenes, links, mappings, tours and factory balances, and measure dry output with B muted.
- [ ] Share one Lit EQ graph, strip thumbnail and band editor across sources, returns and Master. Keep the live display visible at laptop heights. Measure the audible cut and redraw.
- [x] Give EQ and Echo original studio hardware finishes after the PSP Audioware study. Use the same gestures for related controls.
- [x] Reverb as a 1980s remote with small faders. Glue as a mastering compressor. Clock and tuning as a Soviet Nixie clock.
- [x] Give Field Recorder visible loop endpoints, draggable region, forward, reverse and alternating playback, attack, release and seam crossfade. Playback stays opt-in.
- [x] Tiny Acid. Model the physical controls on the Behringer TD‑3 family. Keep the existing generative sound, tactile tuning, cutoff, resonance, envelope, decay, accent and pattern controls.
- [x] Divine Moment of Truth. Psychedelic optical geometry that responds to the actual carrier and modulation. Preserve controls and routes.
- [ ] SP1R1TB0X. An original occult field receiver with a functional scan scale and live interference display. Verify on its own and in Mixer.
- [x] Fire. Show a live signal-driven flame in the instrument.
- [ ] K0LORS. **Remove the Mask page, range masks, coverage controls, percentage groups, and copy/paste shortcuts from editing.** Preserve old scenes safely. One material at a time. Wax crayon palette with custom color, immediate feedback and stable restore.
- [ ] Verify rendered pixels for Water, Sky and isolated material restoration. Check palette, EQ, touch and all themes independently.
- [x] Shared graphical Equalizer. Remove the Parametric label and any duplicate EQ selectors. One high-resolution live graph in the rack for every strip including Master. Direct bands, solo, Mid/Side, a compact preset menu, active signal and trim.
- [ ] Previews in Add effect and useful visual dropdowns. Hover and key navigation must never make changes, start playback, or enable audio. Keep ordinary technical selectors simple.
- [ ] Design previews for Shape, Profile, Waterfall, Ribbons, Direction and Nozzle. Use the sheet model, measurement lines and live wireframe. Commit only an explicit choice.
- [x] R and Reset view in LENS restore scene framing, optics and focus. Shift+R gives a wide view even in a macro scene. Preserve non-camera edits and modulations.
- [x] Display the same package version in the initial loader, upgraded loader and Help. Verified before and after application startup in Chrome.
- [x] Plum Receiver. Rebalance and review fresh audio and the handoff from Pocketful of Sun through to Maple After Rain.

- [ ] Audit quiet, blocked and ineffective controls across audio, simulation and rendering. Record evidence and gaps per subsystem.
- [x] Laminar jets, breakup depth, intermittent flow and shaped spray with shared travel time and gravity.

### Playtest priorities

- [x] Auto fit responds to long frame streaks sooner and continues measuring during a tour hold. Keep the full-resolution texture budget on hardware, even if a previous session ran slowly.
- [x] Give software WebGPU a smaller texture atlas. On small Low views, use the depth buffer and radiance map for pool reflections. Preserve full planar reflections for metallic liquids, warped scenes, high resolution and the High and Ultra profiles.
- [x] Verify the low-cost landscape and shadow paths on representative scenes, record real timings and keep an unrestricted comparison.
- [x] Give both launch steps the same [moving waterfall](../../renders/Launch.webp) and show real loading progress. Check slow connections, no WebGPU, reduced motion, narrow phones, a cold first load and entry into a tour.
- [x] Put a searchable Apps directory beside Mixer. One selection opens or focuses a device without changing sound or scene state.
- [x] Add [Sankyoku](../audio/SANKYOKU.md), a classical Japanese ensemble with editable polyrhythms, its own instrument window and channel. Keep the shared tempo, routing and global mute.
- [x] Dress the mixer as an early 1980s recording console. Preserve sends, master strip, channel inserts, keyboard access, themes and compact layout.
- [x] Give the equalizer an original mastering faceplate while retaining the spectrum, bands, Mid/Side, solo and direct manipulation.
- [x] Give A/B Mix a repeating crossfade with endpoint delays, ping-pong, restart and programmable motion patterns, with a draggable start and end and immediate hand control.
- [ ] Review the factory against real power station photography, improve its integration and fix the distant ladder shimmer.
- [x] Check all Into K-Space cues for static, harshness and breakup and verify the new mixes.
- [x] Research documented museum textures, original scale, source credits and material options for ruins.
- [x] Verify favorites after reloading and updating, and clarify the distinction between a favorite and a score.

The launch check covered 1,228 startup and error layouts. The Apps check covered 328 toolbar layouts and dismissal without touching the canvas. Chrome repeated a saved 0.1% loop range, reopened the A/B link, and restored a renamed favorite on a fresh load. See [low-end timings](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/LOW-GPU.md) and [scene evidence](../reviews/CATALOG-14.md).

### Water and landscape checks from the latest playtest

- [x] Compare the left outlet of Emerald Falls from the front and three side angles. Share the ledge collision path across quality levels and texture styles.
- [ ] Inspect the edges of that collision for spray, foam, gaps and penetration during flow changes.
- [ ] Rebuild the thin ice at First Snow and check that flowing water stays visible.
- [ ] Stabilize the distant bright ridge in The Pale Choir during camera movement.
- [x] Check the right edge of Before the Plunge for a leaf caught in the landing zone.
- [x] Fit the liquid-metal landing in Mirror Test to each ribbon and the water surface. The [GPU test](../../tests/mercury-impact.test.mjs) resolved 2, 3, 4 and 5 pressure peaks and checked freeze, zero flow, both liquid slots and the switch back to water.
- [x] Replace thin caps at Temple of Tides with supported stonework.
- [x] Add adjustable climbing wildflowers to ruins.
- [x] Give the pond editable lilies, blossoms, frogs and pond scum. Check fireflies in the same shot.
- [x] Add a swimming pool device with a 1980s pool brochure design. Include liminal pools, industrial basins, finish, lighting and water controls. Check collision and appearance in each.

### Catalog review

[Per-scene checklist](../reviews/CATALOG-14.md) · 459 scenes in 66 collections. All twelve groups have a sound and picture review. See [the final pass](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/PREVIEW-17.md) for before-and-after frames, transition levels and test instructions.

- [x] Compare opening frames, musical roles, continuity, peaks and unnecessary noise. Record changes and reasons to preserve a scene.
- [ ] Verify every changed recipe and replay the tour handoffs. Compare the final list against the live catalog so no scene can silently disappear.
- [x] Rename the scene and tour to **300% Electronica**. Preserve old scene, tour and custom cue links.
- [x] Rendered **Black Mass** and **Altar of Ice** with the upright star.
- [x] Put device profiles in one stable selector. Check Ultra light, Detail 30, automatic quality and manual overrides across scenes and restarts.

### Screen effects, mobile and Drop

- [x] Add water-led transitions to the normal transition controls. Verify the shader against real wet and dry pixels, both with and without an active filter, and preserve exact endpoints.
- [x] Offer the new morph recipes in tours and verify them from the quick picker.
- [x] Use compact material maps on small touch screens. Verify Chrome at 390 × 844 with touch zoom, rotation and all 12 opening layers loaded over HTTP.
- [ ] Check a physical Android phone and iPhone for frame time, temperature and memory pressure.
- [x] Provide direct tour file download and import alongside existing JSON text transfer.
- [x] Give [Screensavers](../VIDEO.md#screensavers) a Windows 3.1 panel and one on/off switch. Verify that switching off restores the scene and that edits survive.
- [x] Give [Liminal Spaces](../VIDEO.md#liminal-spaces) a live architectural editor with its own bypass.
- [x] Put film and grain together in [Darkroom](../VIDEO.md#darkroom) with a preview and instant stock selection.
- [x] Build a joystick and T-bar into [Glitch & Bash](../VIDEO.md#glitch--bash). Check two-axis control, wet mix, independent video filters, mouse, keyboard and touch.
- [x] Test the two video monitors together. Switching a program updates both. Closing Screensavers keeps the console live.
- [x] Test Rubber duck in Drop for impact, buoyancy, righting, collision, reflection and saved state. Choose it in Chrome and check the radius at the clicked point.
- [x] Fix the highest crane shot of The Gilded Shoal. Sample the first 60 seconds every 50 ms, including the second pass of the camera.

### Current pass · mixer and window behavior

- [x] **One strip, one rack.** Choose a strip by name. Remove Channel and Device dropdowns. Stack devices vertically in signal order, including both returns and the pinned Master. No duplicate signal controls.
- [x] **Device headers.** Double-click to fold or expand only that device. Support touch, keyboard and visible focus. Power works independently. A fold, channel change or EQ jump never writes a setting or changes playback.
- [x] **Remember each rack.** Visit a return and come back to the same view. Retain scroll position, collapsed devices and channel settings. Search can reveal a folded control.
- [x] **Direct EQ.** Each strip has its own live response curve and EQ shortcut. One click selects the channel and reveals its full EQ. Check Stereo, Mid/Side, Left/Right, both curves, eight bands, solo, filters, Q, spectrum, bypass, modulation, presets and isolated audio output.
- [ ] **Instrument design.** Include Field as a high-end portable recorder. Check Birds, Crickets, Grains, Euclidean beats, Reverb and all remaining sources per the detailed list below.
- [x] **Simulation toggle.** Compare paused WebGPU images and camera projection after toggling, dragging and folding. Check compact placement and restoration.
- [x] **Shared components.** Use typed Lit elements for rack devices, strip EQ, preset selection and instrument controls. Keep component styles scoped and verify touch layouts and keyboard operation.
- [x] [Independent Astra 6.3 Max test audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/TEST-AUDIT-14.md). Five deliberately broken builds exposed gaps. Added checks for each and corrected a timing defect of up to 5.033 mm. The full assembled run is separate.

### Feature overview

The studio uses the same approach for water, color and sound. Open a named instrument, touch the thing it models and see the result. The instrument has its own visual design. Its movable Lit window, help, automation, presets, pins and keyboard gestures are shared. A window can never switch on audio, grant input permission, load a scene or stop the instrument by closing. Sound stays generative.

| Requested feature | Where it stands | What demonstrates completion |
| --- | --- | --- |
| VST-style water and sound apps | One Apps menu, shared instruments on the mixer strips | Shape droplets, strike a pan or move a fader on the painted ravine. Compare it with the live scene and output. |
| The other instruments | Divine Moment of Truth, Rainmaker, BAD MATH and SP1R1TB0X share the studio mixer | Four distinct instruments, with editable programs and generative sound on their own strips |
| Mixer, effects and audio input | Each strip has a rack. The first integrated Chrome audio run passed 80 checks including both returns and the limiter. | Balance sources, edit a strip, send to a return, test a music source and see latency without losing the Master |
| Color, dropper and Simulation | K0LORS and the dropper correct a selected material | Visible, reversible edits under every theme, including dormant and absent targets |
| Waterfall and lighting design | Local scene reflections and backlighting now reach the falling sheet. Updated ice surfaces share the same material across the banks. | Follow one stream from the lip to a wet rock and the pool, with the same lighting during an orbit |
| Macros, A/B, scenes and tours | Macro variations, A/B loops and edited tour cues in the playtest | Stable blends, audio transitions, modulations and programmable scenes across the catalog |
| World simulation | Hemp, hard floors, orbits, tides, flood memory and underwater camera. Long weather cycles are planned for 1.5 | Compare dry and flooded land, a complete storm, lunar tides, low gravity and refraction through the waterline |
| Library, export and identity | Tag search, WaterfallSim credits and the change log are available in the playtest | Preserve saved links, discover controls and keep generated sound on compatible recordings |
| Future releases | [1.5 and 1.6 roadmap](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md#15) | Branching history, timeline and weather in 1.5. Broadcasting and social sharing in 1.6. |

### New requests and field reports

- [x] **Grade scene.** Remove the temporary tint notice. Click once, verify shadows at 18%, midtones at 12% and highlights at 18%, unchanged status text and a stationary control.
- [x] **Glitch & Bash.** A live video processor shares its output and settings with the scene. Test timebase, channel offsets, damaged blocks, bit inversion, bypass, instant presets, fold and cleanup.
- [x] **Neon contours.** Control mountain lines, banks, the water grid, falling streams, palm fronds and the striped sun separately. Test each layer against a paused capture, turn it off and confirm a repeatable image.
- [x] **Prisms of Winter.** Test the two sets of sundogs, methane double bow and changing orbital light. Review [optical measurements](../PRISMS-OF-WINTER.md) and all three audio transitions.
- [x] **Heat shimmer.** Control amplitude, drift, cell size and the height of the warm air. Start at zero in existing scenes.
- [x] **Instrument coverage.** Preview 4 passed all 328 toolbar layouts. The Lit inspector found 5,323 settings and 5,188 modulation routes with no missing paths.
- [x] **Future Sound of Manchester.** Review seven rendered openings and measure all seven transitions across a 241-second browser render. Peak −11.08 dBFS. Check every choice against the public control catalog.
- [x] **Neon Current.** Review seven scenes. Peak −11.43 dBFS across 172 seconds in the browser. The musical checks measure generated output, separate from a human listening session.
- [x] **Tiny Acid.** Four new generative programs on Synth. Keep the 21 old pattern IDs. Exercise extreme resonance and held chords.
- [x] **Converter.** [Master resolution and clock controls](../audio/CONVERTER.md), eight scoped programs, bypass and live measurements. First integrated audio run passed all 88 checks.
- [x] **Multitap.** [16 stereo taps](../audio/MULTITAP.md) on Return A. Preserve the original Stereo bank, measure arrival times, draw six lanes and inspect every tap.
- [x] **Pressure & flight.** Add a log pressure slider and five editable conditions. Check 7,920 reference states for cooling, ice, vapour and remaining liquid, then check drag, targeting, rendering data, saved links and morphs.
- [x] [Lunar Falls](../LUNAR-FALLS.md). Reviewed the opening frame, a narrow live pressure editor and five separate GPU readbacks with reversible changes.
- [x] **Grains and Chant.** Test standalone and strip views in Chrome. Return via A without losing a changed setting. Confirm the live graph has measurable output with each editor closed.
- [x] **Every sound source.** Use the same source editor through Apps and its strip, retain the generator, routing and signal when changing views, and keep Master power separate.

- [x] **Reflections on the falling water.** Sample nearby banks and fixtures in the sheet itself, with sharp reflections on clear lips and softened highlights over air pockets and spray. Check water and mercury against the sky-only result, shared capture cost, folds, movement, previews and photo tiles.
- [x] **Möbius surfaces and metallic rain.** Test the seam and normals at all 13 twist settings, pointing and pouring through the hole, drip timing, pool hits, scene restores, capture faces, resource bounds and allocation release. See [liquid form checks](../../tests/liquid-forms.test.mjs).
- [x] **Simulation framing.** Hide and restore Simulation on a paused WebGPU scene with no changed RGB samples, camera or picking projection. Check N, dragging, scroll, section state, compact folding and docking.

- [x] **The Waterfall Co.** Separate original company artwork and “The brightest and best in waterfall simulation technologies, today and tomorrow.” in Help → Credits. Retain the app logo and byline everywhere else.

- [x] **Chillwave and synthwave.** Distinct waterfall presets with generative sound, editable macros, scene tags and a playable sequence. Check light, water silhouette, audio continuity and visual transitions. No hidden effects. See **Neon Current**. Its seven cues include **Brïn Éo** and **Fields of Perihelion**.

- [ ] Centralize the WaterfallSim name, logo, byline and download names. Update display copy, artwork, docs, installers and build outputs. Preserve old links, saves, presets and file readers. Offer the fictional Waterfall Co. credits in Help.
- [x] Keep the [idea index](../IDEAS.md), [25 waterfall references](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/WATERFALL-REFERENCES.md) and approval numbers together. Keep studies separate from release scope.
- [x] Review [A/B performance](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/AB-EXPRESSIVE.md), [rock skipping](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SKIP-QUALITY.md), [dropped objects and filling](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/DROP-FILL.md). Track implementation and tests separately.
- [x] [Nothing but Rings](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/IMPACT-LEVEL.md). Hold the pool level during repeated drops and skipping. Five WebGPU regressions cover solid banks, edges, off-centre impacts and the live terrain.
- [x] [Hard floor](../HARD-FLOOR.md). Deduct the water in skip spray from the surface. In a sealed test basin the worst error after nine skips was below 0.05 mL, including drops still airborne.
- [x] Carry river wakes through speed changes and reversals. Use the moving centres for both surface and sound.
- [x] [Research waterfall rendering, game rivers and compute methods](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Rendering%20realistic%20waterfalls%20and%20rivers.md). See the [follow-up measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/RIVER-FLIGHT.md) for updated numbers.
- [x] Match the cross-section of the linked river to the outlet. Check normal flux including sideways motion over 100 sections.
- [x] Launch beads from the moving sheet and check velocity, zero drag and size-dependent drift directly in the shader.
- [x] Give each GPU impact its own tick. Compare grid values across five frame schedules, including eight outfalls.
- [ ] Compare continuous arrival pulses, rock contact and foam under varying flow. Measure optical stability and real hardware speed.
- [x] [The Two Operators](../FALLING-LIGHT.md). Test fixed lamp positions, separate backlighting from atmosphere and render the lit sheet from multiple angles. Keep direct fixture placement in the shared light editor.
- [x] [Photoreal surfaces research](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Photoreal%20waterfall%20surfaces.md) with controlled native 4K stone-map tests.
- [x] [Sundog Passage](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/GLACIER.md). Match the ice on scanned and generated rocks at the same world scale. Inspect an identical pair of 1792 px frames, tune the lighting and verify 18 renders of individual controls.
- [ ] Compare against higher-density scan data at the same world scale. Measure shimmer in motion.
- [x] [VST history and contemporary practice, Reaktor, Max and Absynth](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/VST%20instrument%20design%20through%20time.md).
- [ ] Review all instrument layouts against working gestures and sound feedback.
- [x] Glue lookahead dropdown with Off, 1 ms and 10 ms. Verify phase alignment, timing, self and external detectors, latency changes and resilient bypass. Show real audio latency and health in Performance where supported.

- [x] **SKYYB0X1000.** A separate visual instrument with a wide, live view of the active sky. Draw on the view from a stadium suite. Use direct controls for horizon, light, upper atmosphere and sky type, with a visible connection to each change. Preserve the shared scene and avoid adding a second set of sky settings.

### Instrument windows requested for 1.4

- [x] **Shared behavior.** Keep the current generative playback model. Raising a source level brings it into the mix when audio is enabled. Opening a window only inspects it. Never enable global audio, capture a mic, unmute a strip or start a tour from an instrument. Existing deliberate silence, tempo, pause, solo, mute and volume settings must hold.
- [x] **Individual design reviews.** Assign each of the following seven windows its own Astra Max designer. Give each a distinct visual identity and a visible connection between each gesture and its result. Share the Lit window frame, keyboard, responsive layout, typed controls, scoped preset picker, help, pinning, A–D and SC. Leave all values editable. No separate score editor.
- [x] **Droplets.** Separate movable and foldable window. Show the actual drop profile changing in real time, a scale and a live range of generated beads. Edit the shape directly. Match simulation, paused close-ups and preview. Check on narrow screens, reduced motion and software WebGPU.
- [x] **Steel pan.** A pitched percussion instrument with a playable pitch layout and an optional generative rhythmic pattern. Start with the current level and timing conventions. Verify voicing, rhythm, touch, routing, CPU use and bounded output.
- [x] **Didgeridoo.** A continuous wind instrument with playable drone, mouth shape, breath and rhythmic accents. Keep a sustained note possible. Verify timbre, transitions, layering, routing and bounded output.
- [x] **Divine Moment of Truth.** Give the existing two-tone carrier its own instrument display. Expose pitch, detuning, beat motion, glide, sweep, spread, overtone and level in one place. Preserve the existing scene, independent sound and links.
- [x] **Rainmaker.** A generative rainstick instrument. Let a tilt release a visible stream of beads over pins. Shape the rattle, body and bead flow. Offer a slow continuous rocking motion. Leave scene weather and external audio unchanged. Verify synchronization, settling, sustained motion and performance.
- [x] **BAD MATH.** Design a live patch-style generative IDM instrument. Let interacting clocks, changing rhythms, transients, timbre and bounded feedback produce an evolving performance. Distinguish adjustable nodes from decorative signal flow.
- [x] **SP1R1TB0X.** A simulated scanning radio with generated static, swells, whistles and interference, a drifting frequency display and tunable dynamics. Never require audio capture, streams or broadcasts.
- [ ] Test each instrument in isolation and together, across cue changes, A/B blends, saved links, loads, LFO and sidechain use. Verify closing a window does not silence a running instrument. Check no duplicate generator, clock or parameter state.
- [x] One **Apps** dropdown with a shared instrument directory. Narrow layouts keep it in the waterfall menu. Test 328 toolbar cases and actual open, fold, restore and close actions on all seven editors.
- [x] Local Droplets, Steel pan and Didgeridoo windows. Component checks include actual offline DSP renders, responsive interaction and scoped presets. Verify active scenes and real audio transitions separately.

- [x] Local preview 2 adds Divine Moment of Truth, Rainmaker, BAD MATH and SP1R1TB0X. Check that opening, folding and closing all seven windows preserves scene values, playback and pause.
- [x] Browser interface pass for preview 2 found 5,214 editable controls, including 5,079 with modulation routing. Track the remaining hint quality and listening checks separately.

### Current review queue

- [x] Serve the first local preview in isolation. Render Hidden Sanctuary in WebGPU, pin grass, compare live brightness, saturation, hue and restore pixels, check height and palette gating, then exit to Orbit. The [eyedropper review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/EYEDROPPER.md) records this workflow. The older automated window walkthrough still needs its Color navigation updated.
- [x] Capture proposals for the [Waterfall Designer](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md), visual first impressions and environmental instruments. Treat the proposals separately from the approved release.
- [ ] **Eyedropper first.** Compare public and local layouts, independently review the grass workflow, remove unrelated destinations, preserve the sample and prove the three adjustments change the selected material. Check a mixed edge, an absent material, a mask, bypass, keyboard, phones and ramp sampling.
- [x] **Capacitor Beach.** [Measure sphere flicker across 11 scenes](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SPHERES.md). Record the motion gains and sharpness costs of the fix.
- [x] Rebuild all nine Living Score cues through the UI, including loop, timing, transition shape, Master volume policy and audio sidechains. Document the recipe and test the saved tour.
- [x] **Acid Test No. 5.** Test the tour panel under its 3.11 Hot Dog theme. At five widths down to 320 px the cue preview no longer moves Play when the number of thumbnails changes.
- [x] [Review the A/B workflow](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/AB-PERFORMANCE.md) against live video mixers and the Octatrack. Evaluate preview, output, editing scope and continuous gestures. Keep the exploration separate from implementation.
- [x] [Add a direct light position and aim editor](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/LIGHTING.md) to existing key, fill and rim controls. Expose failure and restoration behavior beside each visible bulb. Check glare, dynamic range and a steady reduced-motion setting.
- [ ] Measure and reduce temporal shimmer. Evaluate temporal reconstruction after fixing the scene, compare controlled native and scaled frames and document the DLSS boundary.
- [ ] **Color.** Keep global grading here, give the EQ a direct instrument display, preserve all sample and ramp transfers at the destination, and keep window geometry stable. Show the effect of each setting on the live picture.
- [ ] **Mixer and Input.** Complete the channel strip build, live input test and workflow review below. Compare each field with the 1.3 baseline before removing a duplicate.
- [x] Remove the duplicate Device limits command from Parameters. Keep limits in Performance. Make resolution a passive readout, remove duplicate studio launchers.
- [x] Clarify Living Score in the README with a direct link and a menu path.
- [x] Commission an Astra Max study of high fidelity surface scans, practical shader techniques, licensing, temporal stability, performance, asset size and before/after trials on the actual falls.
- [ ] **Window behavior.** Fold on double-click of empty title space. Keep header controls independent. Drive fixed-size Mixer and Color icons with measured audio and scene color. Respect reduced motion.

### Instruments and routing

- [x] Put the destination and labeled parallel sends on the source strip. Expose independent returns and pinned Master with meters and vertical levels. Preserve mute, solo, monitoring and levels during selection and device changes.
- [ ] Show power, owner, preset dropdown and active controls directly on each device. Avoid duplicate parameter rows. Put A–D and SC under the knob. Support keyboard, touch, errors and clear bypass states.
- [x] Audio EQ with sharp live spectrum, editable bands, M/S, solo, scale, adaptive Q and scoped presets. Keep input EQ and output EQ distinct. Place the detector source on Glue. Keep speed, warble, hiss, distortion and pre/post tube processing on Tape.
- [x] Complete the [21-product D16 research pass](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md).
- [ ] Integrate the original in-app devices. Cover D16’s current catalog, early digital conversion, asymmetric tube shaping and a 16-line multi-tap sequencer. Independent delay sends and feedback controls must remain safe under modulation.
- [ ] ’80s room device with impulse spaces and tails. Expressive Chant vowel control. Keep the Euclidean rings and add a playable velocity pattern, compact acid voice, granular sound and probability sequence ideas. Verify clock, edits, scene recall and sound output.
- [x] Distinct Input workspace. Connect mic or a shared audio tab, test before routing, identify clipping or silence, show pre-compression and level, edit EQ, use music-friendly follower presets, disconnect cleanly.
- [ ] Verify shared-element morphs including the lip and sound transitions. Report any outstanding quality or performance limits. Keep old links and current presets usable.

### Worlds and art

- [x] Separate lunar sky cycle, light, reflections, eclipses and tidal controls from the low-gravity lunar waterfall, vacuum, vapor and freezing model. Document the approximation and verify independent operation.
- [x] Integrate authored hemp and other plant variations and six new scenes. Check the [score review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/SCORE-13.md) for the 436 scene sound pass.
- [x] Integrate the [solid floor model](../HARD-FLOOR.md) with water, drainage and impacts.
- [ ] Verify the integrated controls for both systems and review all openings, including sound and transitions, after the strip changes.
- [ ] Independent rendered asset pass, including the Mayan temples and each prop family. Prioritize grounding, material detail, silhouettes and credible light. Keep the style controls reproducible across scenes. Compare frames before and after changes.
- [x] Separate Astra Max studies for first impressions, Waterfall Designer, A/B performance, environmental sound and the lighting model. Record ideas and evidence in the [review notebook](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md).
- [ ] Review 1990s screensaver interactions for useful principles. Preserve the user’s exclusions. No unrequested clip-art props or new modes.
- [ ] Verify previously removed content stays out. This includes Write a Figure, phase controls, the dishes, clockwork, train and plumbing scenes, maze and laser effects. Keep any saved experiments outside the app.

### Engineering and previous commitments

- [ ] Consolidate shared Lit components and scoped CSS. Use typed patches and idiomatic strict TypeScript. Test that presets and routing are recoverable from public controls. Add regression cases for changing themes, resizing, focus and slow devices.
- [ ] Rerun the usability and parity audit and an independent defect pass. Include the release checklist, docs, screenshots and measured limits. Keep study findings separate from a real user session.
- [x] Preserve deferred scope. The streaming and timeline requests were research. Slit scan and time stop remain deferred. Global multi-path undo is also deferred.

### Additional work in the local review

- [ ] **Instrument recall.** Source, processor and water instruments apply the selected preset immediately. Verify one atomic edit per selection and no unrelated audio power or level changes. Keep broad sound and scene transactions distinct.
- [x] **Return navigation.** Select an instrument, visit Return A or B, then reselect its strip. Restore that instrument and its scroll position without touching its settings.
- [x] **Signal chain.** Anchor Return A echo, Return B reverb and final limiting. Keep EQ, Glue and Tape as movable inserts. Individual bypass and parallel compression. Preserve old projects and reject doubled dry paths.
- [ ] **Instrument art and interaction.** All 20 source strips. Birds as a tropical aviary. Crickets with a Japanese listening cage. Euclidean beats with lapis, agate and pearl inlays on slate and a dedicated visual review. Grains as an industrial instrument with its current features. Reverb as a 1980s rack. Give the other sources distinct, legible controls. Keep Apps and Mixer on the same state.
- [x] **Automatic quality.** Aim for the highest sustainable quality at actual canvas size. Do not override saved limits. Test recovery from a stall, slow devices, laptop ceilings and device changes.

- [x] **Color.** Apply a preset on selection. Keep the plot stable, show live measurements and support custom color picking in the same view. Verify broad and material-specific changes against pixels.

- [x] **Floating liquid forms.** [Compare reflected surfaces](../FALLING-LIGHT.md) and verify contacts and drips through all 13 twist settings. Keep the camera and picking path through the opening.
- [x] **Mechanical orrery.** [Test orbital motion](../ORRERY.md), inclination, time direction, conjunction, eclipse, illumination and tide against the controls available to every scene.
- [ ] **Planetary optics and terrain.** Compare a pair of 22° sundogs, an independent pair around a second sun, methane rainbows and unfamiliar frozen landscapes. Validate the optics, lighting, preset settings, loading, replay and performance. Include scene proposals and document the limits of the model.
- [ ] **Test depth.** Run deterministic tests, randomized extremes, saved-scene round trips, GPU images at different times and live interaction tests for these additions.

## Implementation evidence

The public version is [1.3.0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/7e4e416). This section covers the separate working copy. A checked study is evidence for the design only. Each implementation and its tests are tracked separately.

### A predictable workflow

- [x] Record the [1.3 audio walkthrough](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/WORKFLOWS-13.md) with 77 steps and 184 preset choices. Record the [Live reference study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/ABLETON-UX.md) and agree on [design principles](../UX-PRINCIPLES.md).
- [x] Trace all 308 Color fields. Measure layout movement at three viewport widths and record ineffective settings. Review other controls for the same errors.
- [x] Draft the [catalog plan](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/PARAMETER-CATALOG-PLAN.md). Include owners, dependencies, units, scope, interactions and synonyms.
- [x] Share Lit title motion and the existing launcher across Simulation and the studio windows. Remove reset from the header. Use Quick for active scene settings.
- [ ] Test all breakpoints, focus, dragging, Home to dock, hide and restore, long scenes and stable edits at the default.
- [ ] Keep direct edits on the selected material. Remove unrelated destinations and global side effects from the probe. Check grass pixels and scope.
- [ ] Stabilize Color. Put material controls beside their effects, suppress inactive adjustments, explain inactive search matches. Verify pixel changes, preview cleanup and responsiveness.
- [ ] Fix unsafe side effects in river, dye, routes, sound, tours and preset changes. Separate preset selection, application, comparison, navigation and destructive edits.
- [ ] Make metadata searchable, use it from shared Lit components, verify paths and tooltips including control dependencies.

### Sound and recording

- [x] Model per-channel device keys and wire the signal path. Pass the existing 59 audio checks.
- [x] Deliver linked strips with source power, mute, solo, pan, sends, returns, level and pinned Master. Keep instrument, return and output changes local.
- [ ] Use one EQ, Glue and Tape editor per selected owner. Verify two-curve M/S, detector, band audition, processing order, high resolution and low overhead.
- [ ] Validate the Input workflow, preview and routing against music. Meter the source independently and explain silence.
- [ ] Keep generated sound in compatible video and replay exports. Check decoded output and keep external capture private.

### Art, physics and release

- [ ] Review all existing scenes for composition, sound, transitions and consistency. Verify the new scenes too. Keep controls public and reproducible.
- [ ] Judge water and vegetation comparisons, contact, whitewater and shimmer. Record realism priorities and rendering limits.
- [x] Add separately controllable plant shapes, flowers, materials and hemp forests with new original presets.
- [x] Distinguish checkered water from a hard surface. Verify impact spray, pooling, drainage, hard contact and buoyancy together.
- [ ] Run lint, strict TypeScript, unit, browser, GPU and audio tests. Inspect screens at narrow and wide widths. Report limitations and remaining issues.
- [ ] Publish tested changes to main and Pages. Confirm the public build ID and every file in the build manifest.

## Maintenance

- [x] **[1.2.0](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4ab55c6)**. Run the [independent regression audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TEST-AUDIT.md) and [sound review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/REVIEW.md). Check all new shots in Chrome. The public build has its own [release check](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md).

- [x] **1.1.4** Test the four music responses across all 400 scenes. Check a 36 dB level change across four display rates, selectable sensitivity, Drop with Stick, and shared arrow navigation.

- [x] **1.1.3** TypeScript and the error-level lint check passed. All 305 automated tests passed. Browser checks cover device caps, macro editing, A/B, theme switching, image and file handling, detector stereo and worker preparation.

- [x] Check the copy-version button in Help, image and text clipboards in separate tabs, and file transfer with animated GIF and PNG.
- [x] Test device ceilings for slow laptops, lightweight startup, smooth A/B travel and reuse of render targets at handoff.

- [x] Reproduce the First World.wrl feedback failure and verify stable stereo at 32, 44.1 and 48 kHz. Publish 1.1.1.
- [x] Check image-only copying after copying a URL, all four entry points, ordinary text selections and a denied copy. A second Chrome tab received a PNG. A physical Discord paste still needs confirmation.
- [x] Ship-ready controls for tour looping, one Anime look with an era slider, 80s cartoon and compatible older scene links.
- [x] Seat the Giza spillway against the riverbank and review the framing.
- [x] Test synthetic tab sharing, local analysis, missing audio, cancel, stop sharing, switch input, stale grants and desktop loopback.
- [x] Verify six audio visualizers including a very quiet signal and a mastered mix. Check the detector, routing, browser controls and actual pictures.
- [x] Smooth Saturn’s globe and rings together. Verify more than one thousand consecutive samples.
- [x] Refresh the catalog, documentation, gallery and release evidence. [1.1.2](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/bc2bd18) passed 277 tests. All 44 deployed files matched the [Pages build](https://github.com/vaxhacker/waterfall_3js_webgpu/actions/runs/50559335286).

- [x] Refocus Silver Meadow to keep the water and banks sharp while leaving nearby leaves soft.

## Scene work

Every scene needs a visible source of water, a plausible path, an impact and a readable pool or a deliberate detail view. Review opening, motion and a second camera angle. Keep a style when it helps the picture. Make new options available through ordinary controls and scene links.

- [x] **After Hours and Idle Time**. Inspect all desktop and screensaver scenes. Integrate Executive Aquarium with water. Reveal the falls and pool at The Diner at Light Speed. Remove the retired screensavers, including code and controls. Keep old links usable.
- [x] **Cloud Terraces**. Rebuild The Flooded Ballcourt and Splayed Upon the Chac Mool. Review the whole set for grounded masonry and water passing through the site. Remove borrowed court geometry from The Drowned Forge.
- [x] **The Grand Tour**. Check all eight planets. Watch the alignment between Saturn’s tilted globe and rings in motion.
- [x] **Neon Runoff**. Keep the mood of Blackwater Exchange. Make the other works, drainage channels, exhaust and lights believable at human and industrial scales.
- [x] **Skycity**. Research underground illustration, animation, film and urban design. Give Cloud Customs and Reservoir of Air a city with a working aqueduct, layered clouds and readable human scale.
- [x] **The Empty Baths**. Study liminal games and architectural photography. Keep The Other End as a reference. Review empty concourses, corridors, lighting, material scale, reflections and the visible source of flooding.
- [x] **Machine Garden**. Rework The Singing Spine. Give Amber Lens heavy industrial structure, The Brine Organ a utilitarian research facility and Salvage Weather a weathered recovery machine. Review Weld Light and The Last Dry Dock with the same attention.
- [x] **Binary Light**. Separate the two solar elevations in Double Exposure. Preserve its framing.
- [x] **Ink, print and animation**. Rebuild the skulls in The Big Drip and related shots. Revisit The Bronze Giant. Preserve The Night Crew’s direction, increase whitewater separation in The White Cut and keep the painterly studies quiet.
- [x] **Worlds on a Wire**. Give Temple of the Glowing Orb and The Windmill Demo a geometry and motion pass in the original low-poly style. Check all five shots.
- [x] **Julia After Rain**. Expand the translucent fractal effect. All 21 individual control changes in A Vein of Glass altered at least 16,246 of 82,944 pixels by more than one channel step. Resetting the eight macros reproduced the opening pixels exactly on software WebGPU.
- [x] **Keepers**. Protect the extreme close-ups, First Draw, Maple After Rain, the painting studies and The Other End when changing shared assets.

## Review of 1.3

[Release checklist](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/RELEASE-CHECKLIST.md#13--studio-checks) · [Window and search checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/UI-QA-13.md) · [Run a picture comparison](../TESTING.md)

- [x] Match the [ribbon gaps and spray](../RIBBONS.md) to the landing solver. Compare the new profiles in First Snow, Red Maple Pass and 16 other scenes.
- [x] Connect [Living Score](../LIVING-SCORE.md) to real falling dye, new shoots, wet rock and the live granular instrument. Sweep the connected sliders after a scene round trip.
- [x] Audition all 575 numeric audio controls at minimum, maximum and restored values on one running mixer.
- [x] Check all 2,701 numeric controls and 2,566 modulation destinations through Lit. Verify the first matching path is reachable on a short screen.
- [x] Test the first tour, Match and movement through the usual editor. Keep the six scenes’ own macro controls. Try **Sun break** in the first shot and **Two hands** in the fifth.
- [x] Check shadow, middle and highlight edits in the [Tone window](../COLOR.md#keep-texture-in-bright-spray). Compare the live shader with the graph.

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
- [x] Compose original electronic and noise studies, experimental sleeve art and groups of floating liquid lenses. See [Reverse Label](../REVERSE-LABEL.md) and [liquid lenses](../GUIDE.md#suspend-a-liquid-lens).
- [ ] Build a wizard’s palace and a flooded archaeological adventure.
- [ ] Review all visual assets in the app. Independently score readability of the water, composition, materials, integration, animation and cost. Record disagreements and retest the weakest results.
- [x] Render every preset through the audio engine. Independently rate headroom, noise, balance, variation, scene fit and transitions. Keep quiet scenes intentional.
- [x] Run the edge-case test audit, browser checks, formatting and release review. Update the main documentation and pictures.

## Second preset pass

- [x] Audit every shot for weak openings, recycled compositions, misplaced props, poor water contact and redundant effects.
- [ ] Play every Scene and Music macro on every preset separately and in combinations. Replace generic mappings with deliberate gestures.

## Photo

- [x] Expose a separate still render with fixed simulation time, selectable resolution, 1–128 samples, progress and cancellation.
- [x] [Measure print budgets](../PERFORMANCE.md#motion-detail-and-printing-in-121), output dimensions, scene metadata, transparency at edges and continuity across the whole frame.
- [x] Improve temporal stability on spray, wet stone highlights, leaves and contact shadows.

## Studio instruments and living weather

- [x] [Track dye](../DYE.md) from a picked source through the waterfall to the basin. Include both pulse and continuous release modes.

- [x] Route the three waterfall signals independently. Use flow at the lip, impact strength and spray to animate light, space and the second world.
- [x] Limit zone edits by height, speed and wetness with soft thresholds.
- [x] Reusable bass, midrange and treble routes. A music tour with transparent fractals and moving feedback, editable in any scene.
- [x] Add camera moves to tour cues, optical match cuts, and optional beat timing. A beat can start the handoff early and can never delay the scheduled exit.
- [x] Play an editable opening tour once. Respect reduced motion, direct links and user input. Use the normal scene macros.
- [x] [Move the camera through the waterline](../CAMERA.md). Check underwater light, bubbles, wet lens and filtered sound.
- [x] Document and validate the [architecture diagrams](../architecture/README.md).

- [x] Add a smooth manual A/B throw with adjustable glide, a wider blend, and consistent motion through reversals.
- [x] Give crickets and birdcalls independent voices, spatial controls and mixer sends.
- [x] Create original dub-techno patches and a tour with syncopated sub, chord stabs, dusty edits and filtered tape returns.
- [ ] Model wet banks, moss retention, puddle drainage and tide markings after a flood.
## [1.5 · Branching history, tour timeline and living weather](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md#15)

- [ ] Extend each regional climate with seeded local storm paths and seasonal variants. Make weather reproducible without locations, API keys or a live weather connection.
- [ ] Research envelope followers for effect and scene parameters alongside existing sidechain routes.
- [ ] Add autonomous, reproducible weather fronts with adjustable buildup, storm crossings, clearings, runoff, changing light, wind and responsive sound.

- [ ] Give users a global branching history, multi-step undo and redo. Keep both branches after editing an earlier state.
- [x] Complete the [tour timeline design study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TOUR-TIMELINE.md) and mockups.
- [ ] Build the timeline inside **Edit tour**. Test cue order, holds, transitions, seeking, loops and file round trips. Automation scope remains open.

## [1.6 · Twitch and social sharing](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md#16)

- [ ] Integrate Twitch inside WaterfallSim, with a clean picture, optional simulator audio, explicit broadcast control and local recovery.
- [ ] Add a social sharing workflow with a clear destination, preview and local fallback.

## Held for later

- [ ] Slit scan and time-stop experiments remain deferred.
- [ ] Explore surveyed terrain where reliable elevation data and reuse terms are available.
- [ ] Confirm physical HDR, a sustained RTX 4090 run, the reported Firefox stalls and the 16K path on user hardware. The [software render](../PERFORMANCE.md#full-size-photo-checks) passed.
