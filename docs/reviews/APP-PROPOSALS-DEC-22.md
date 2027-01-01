# App proposals and integration review • 22 December 2026

Preview 36, baseline `fa90595`. These are engineering recommendations for the open proposals. The numbers below come from calling the simulator models with the stated inputs. They do not establish visual or acoustic quality.

## What to build first

1. Resolve the shared controls in **Icicle and Mr. MUDD**, then **Foam and WHITEWATER**. Give each app its own view of a single simulation. A change of editor must leave the scene untouched.
2. Make **Upstream River** safe to unlink. Verify continuity at the lip before adding more flow controls.
3. Give **RiPPLEZ, Hydrodynamics and Rocks** a common test scene with a single disturbance. Demonstrate which model each graphic measures before drawing editable handles.
4. Reuse the same ownership rules for suspended forms, materials, particles, the sky and sound. The proposals below describe the remaining boundaries.

### One setting, one value

After [#20](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/20), a setting can have a primary location and several guest locations. A location describes how to find a control. It does not establish which simulation reads it.

- [Setting locations](../../packages/waterfall-core/src/ui/setting-locations.ts) currently put `gravity` in Fluid › Rock skipping › Release & spray. Hydrodynamics, World, Skip and Drop are guests. Use a common physics home for gravity. Keep local controls bound to the same key.
- Keep `flow` in Waterfall Designer. HEADWORKS should display how the gate changes the release. Distinguish the supply from the measured release. Temperature, crest optics and Riveria's wave controls likewise need one owner each.
- [Instrument registration](../../packages/waterfall-core/src/ui/instrument-catalog.ts) can silently replace a previous owner. Reject duplicate owners in a catalog test, allow explicit guests and resolve paths by stable key. Check the dynamic river path in `paths.ts` before moving that group.
- Before retiring an old control, open it from Explorer, Simulation and search at desktop and phone widths. Check focus, value, keyboard edit, modulation and save/reopen. UI reachability alone cannot detect an ineffective slider.

## Liquid and terrain

### [#23 Icicle](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/23) and [#30 Mr. MUDD](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/30)

The 14 existing ice controls describe the whole waterfall. Icicle length and radius are shared. In [environment.ts](../../packages/waterfall-core/src/sim/environment.ts), cold exposure can restore ice after an edit. Setting temperature to boiling point plus 15 °C and freeze to zero gave these initial effective ice fractions.

| Scene | Effective ice |
| --- | ---: |
| First Snow | 25.34% |
| The River Stops | 33.11% |
| Boiling Mud Flats | 0% |
| Hot Springs | 0% |

Show authored freeze and resulting ice separately. For a boil action, define how heating melts ice and preserve unrelated weather. Check a round trip through freezing, boiling and cooling. [Thermal vents](../../packages/waterfall-core/src/sim/thermal.ts) follow one arrangement with spread and depth. A drag should move the represented group. Per-vent and per-icicle handles require persistent individual objects first.

### [#27 Upstream River](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/27)

With water, a fully thawed linked river and no gate, changing only `riverLinked` to false changed discharge in [inflow.ts](../../packages/waterfall-core/src/sim/inflow.ts).

| Profile | Linked m³/s | Unlinked m³/s |
| --- | ---: | ---: |
| Quiet bend | 6.542 | 7.2 |
| Alpine run | 12.367 | 12.3 |
| Flood tide | 24.0 | 9.4 |

On an explicit unlink, preserve the current supply and effective river motion as the starting values of the independent controls. Keep the gate downstream of that calculation. Preserve simultaneous edits, avoid baking in a transient LFO value and leave existing saved scenes alone. Test closed gates, reverse flow, fully frozen water and zero inflow. River profiles also change waterfall flow, so their scope should be explicit.

### [#29 Foam](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/29) and [#31 WHITEWATER](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/31)

The [current bank](../../packages/waterfall-core/src/ui/whitewater.ts) has 71 values, including 33 in six foam groups. [Preset selection](../../packages/waterfall-core/src/ui/preset-picker.ts) expands recipes over the base. Crystal brink specifies nine curtain values but writes all 71, including foam life 1 and drift 0.86. Natural spray specifies no overrides yet also writes 71. Boiling plunge specifies four values from each group.

Scope foam presets to the raft and drainage controls, and waterfall presets to curtain, aeration and plunge. Keep explicitly combined recipes and old saved scenes intact. In each editor, change an unrelated value, choose a preset and assert that the unrelated value survives. Check the actual impact and downstream trail in motion.

### [#25 RiPPLEZ](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/25) and [#32 Hydrodynamics](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/32)

A single impulse with swell off, sampled at x = 0.74 m, z = 0 and t = 0.32 s, separates the two wave paths. Doubling `travel` changed solver speed from 3.359 to 6.718 m/s. The [analytic ring](../../packages/waterfall-core/src/sim/ripples.ts) stayed at −0.034808 m. Doubling `rippleRate` instead changed the sample to +0.001952 m. Swell, rings and solver damping need distinct scopes.

Start with two impulses and an interference view driven by the same equations. Label each velocity field by what it moves. [Whirlpool velocity](../../packages/waterfall-core/src/sim/whirlpool.ts), floating body drift, [dye transport](../../packages/waterfall-core/src/sim/dye-current.ts) and surface texture motion differ. Check the displayed vectors against the corresponding tracer over a fixed time interval.

### [#24 Rocks](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/24)

Highest physical integration risk. [Rock impact](../../packages/waterfall-core/src/sim/rock-impact.ts) samples five lanes for three upper side jets. PR #36 adds a separate [33-lane contact model](../../packages/waterfall-core/src/sim/rock-contact.ts) for the main curtain. It changes visible runoff, lighting and spray. It leaves the pool solver and the collision model for dropped objects alone. Eligibility excludes several configurations, including the upstream river, hard floors and reverse flow. Global rock scale and tilt do not give an arbitrary mesh a collision surface. Start with one obstacle. Move it across a known jet and verify the rendered edge, deflection, impact impulse, spray and dropped-object collision agree. Then test a miss and removing the obstacle.

## Suspended forms and atmospheric effects

- **[#26 Spheres](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/26)**. [Suspended forms](../../packages/waterfall-core/src/sim/suspended.ts) support 32 primary bodies and 64 satellites. With the river off, anchor 2 (river) and anchor 1 (lip) gave the same center, approximately (−0.72, 8.38, −3.35). The River recipe also enables the river. Show the effective anchor. Do not silently turn on a river for a placement edit. Move the group unless an individual edit can survive reseeding and reload.
- **[#28 TOXIC](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/28)**. Build on the existing eight dials and four recipes. The material mask in [phaseEffluent](../../packages/waterfall-core/src/gpu/common.wgsl) generates appearance. It does not track concentration. Use actual ingredient weights in a mixture, and use Chroma Flow for transported dye. Verify that reducing the effluent contribution to zero eliminates the material effect.
- **[#16 DRYFT](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/16)**. A linked river with flow 8 and river speed 0 gave zero discharge while [moteBatches](../../packages/waterfall-core/src/sim/motes.ts) scheduled all 120 requested impact sprites. The [shader](../../packages/waterfall-core/src/gpu/motes.wgsl) can still give them zero opacity. Distinguish configured count, submitted count and visible particles. Test delayed arrival and quenching before suppressing a batch. Do not add a GPU readback per frame for a meter.

## Sky and sound

### [#19 Orrery](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/19) before [#17 Moonbeamz](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/17)

At simulation time 24 s, [matchCurrentSky](../../packages/waterfall-core/src/sim/orrery.ts) preserved the sun, moon and planet directions to within 0.000002° in Hidden Sanctuary, The Dreaming Reef, Lunar Falls and Two Dawns at Longdendale. In The Dreaming Reef and Lunar Falls the prominent discs are planets of 7.4° and 6.4°. The ordinary moon size is zero. Identify which disc is visible. Returning to the manual positions and holding the present orbit are separate operations.

Check visibility before adding effects. With a 9° manual moon and power 3, the CPU bounce input was 0.073415 at both −30° and +30° elevation. The shaft input was 0 and 0.715314 respectively. Verify the intended below-horizon contribution in the final image. Keep body placement in Orrery and derive lighting from the same position, visibility and eclipse state. Preserve the existing rainbow and shaft settings in older scenes.

### [#12 PAN•FORD](https://github.com/vaxhacker/waterfall_3js_webgpu/issues/12)

The [outgoing audio deck](../../packages/waterfall-core/src/sim/sound-morph.ts) closes about 12 ms after its ramp. A long tail inside that deck would be cut. Test a bounded tail outside the outgoing deck, before the master, using the existing tail lifecycle where possible. Check silence at idle, mute, stop, seeking, rapid cuts, overlapping notes and meter accuracy. Listening tests are still needed for tone, timing and the transition back to the waterfall.

## Performance snapshot

Chrome at 1440 × 900, low-priority two-CPU UI fixture. Two passes of 32 updates per state per revision, in A–B–B–A order. Values are elapsed milliseconds for a Lit update and layout. No simulation, audio or WebGPU render ran in this fixture.

| UI state | Median, 7a1d980 | Median, fa90595 | p95, 7a1d980 | p95, fa90595 |
| --- | ---: | ---: | ---: | ---: |
| Closed | 2.0 | 2.0 | 27.8 | 23.9 |
| Explorer open | 2.6 | 2.1 | 104.1 | 33.6 |
| Search for water | 2.5 | 2.4 | 16.3 | 27.9 |
| Closed again | 1.9 | 2.0 | 10.2 | 7.3 |

The host was already running at 0–1% idle in samples before the comparison. Both revisions stalled. These data cannot isolate an Explorer regression or predict live FPS. Repeat under low load on the same preset and resolution. Record frame time percentiles and longest frame with windows closed, Apps open, one Growroom slider moving, and a replant in progress. Compare one window to a stack, with audio off and on. Report terrain worker wait time separately from shader compilation and UI layout.

## Pull request review and follow-up

| Change | Finding | Verification |
| --- | --- | --- |
| [#33 Growroom](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/33) | Separate planting and bed identities preserve the water state when plants change. A worker can still hold the last image while a new landscape is built. The original canvas transfer silently did nothing with no bitmap renderer. Added a 2D fallback. | All 16 illustrated controls produced measurable pixel changes. Checked a forced 2D canvas, wind and pause, preview sizing, narrow layouts, worker requests and bed identity. |
| [#34 Next during morph](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/34) | A second press before the first frame moved the player to cue 1 while cue 0 was still on screen. Keep the pending landscape request. Queue subsequent presses and accelerate once the first frame exists. | A new test failed with position 1 instead of 0. After the fix it holds at 0 while loading, then displays 1 and 2 in order. All 31 release audit cases passed. Also exercised held keys, Probe during Pour, panel coverage, audio activity, the moving shadow command and Encascada diagrams. |
| [#35 Apps list](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/35) | The new visible description was already in the accessible description. Reading it as part of the name made the option change names on a view switch. Keep the name stable and the description available once. | Verified exact SunO))) option name and description, persistence, search, favorites, keyboard selection, launch, and list layout at 420, 820, 1100 and 1600 CSS pixels. |
| [#21 Sharing](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/21) | Switching from a scene to a tour or reopening Share could leave the previous short link ready to copy. Export also allowed a 101-tour pack that Open rejected and packs exceeding 2,000 total stops that could reopen partially. | Clear obsolete results, guard asynchronous replies and enforce reader limits at export. Exercise 100/101 tours, 2,000/2,001 stops, UTF-8 byte size, a large editable tour saved compactly, and scene/tour switching. Browser tests intercept Gist and clipboard operations. |

The post-review regression selection also covers earlier work on tour playback and scrubbing, Explorer, Input, Mixer, SP1R1TB0X, Chant, the encyclopedia, source levels, sharing, constrained GPU command paths and release behavior. The renderer command tests use a test device. A pass cannot establish hardware frame rates.

### Stacked windows

The window sweep opens an app, captures a screenshot, folds it and brings it forward again. Previous windows stay open. Browser automation and screenshots add substantial cost, so the time to run that sweep is a poor proxy for live FPS.

In a separate Chrome test at 1420 × 810, advancing the UI clocks at each frame and measuring 24 updates per state, the median interval rose from 16.7 ms with no windows to 112.3 ms with three, 201.9 ms with twelve and 423.3 ms with thirty. It returned to 101.4 ms with three and 18.4 ms with none. The corresponding median synchronous Lit and layout costs were 0.4, 0.5, 0.6, 0.7, 0.5 and 0.3 ms.

With twelve windows, disabling the per-window CSS backdrop filter brought the median interval down to 17.1 ms in a second run. Hiding the nine fully covered windows alone left it at 272–383 ms. This isolates a cost in the software-composited fallback. [The live app](../../packages/waterfall-core/src/ui/styles/stage.css) already disables those filters when the shared glass layer becomes active. Watch for fallback on affected devices and record glass opacity and blur alongside frame times. Preserve the user's theme while comparing the two paths.

The follow-up used six available CPUs, 12 open windows and 18 frames at each step. Forcing just the active shared-glass CSS state, then the fallback, then shared again produced median frame intervals of 17.0, 206.9 and 16.8 ms. The number of windows with individual filters went from 0 to 12 and back to 0. This isolates the CSS switch without drawing the GPU glass texture.

**Quick diagnostic**. Revisit the same scene with the same windows, set Apps › UI Settings › Backdrop blur to 0 px, then restore the previous value. A large change is evidence for testing the glass path on that device. Check whether `studio-glass` has the `active` attribute after the first draw. [Window stacking](../../packages/waterfall-core/src/ui/window-stack.ts) requests shared glass at opacity ≥68% and <100% with blur ≥8 px. Lightweight themes and unsupported clip paths can stay on fallback. Check the actual canvas and audio under load before changing defaults.

## Rock contact and follow-up reviews

Reviewed the four changes together, then compared the merged source plus follow-up fixes with the tested tree. The earlier browser sweep for #33–35 covered 67 Apps windows and 376 toolbar layouts. The focused run for #36–39 covered Explorer, tool gestures and the canvas.

### [#36 Falling water on rock](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/36)

Open **Jog Falls** and adjust **Fluid › Whitewater › Rebound spray › Rock spray**. Zero leaves the main curtain undisturbed. Up to 1× increases contact response. Above 1× the launch speed of spray can increase further. A lane must actually hit stone. In the present model stone is a height field viewed along the fall, so overhangs and arbitrary user props need separate handling.

| Starting scene | Lanes with zero contact but positive runoff before the fix | Largest unwanted reach in the table, m | After |
| --- | ---: | ---: | ---: |
| Jog Falls | 1 | 0.35 | 0 |
| Milkweed at Noon | 1 | 0.55 | 0 |
| Bản Giốc–Detian Falls | 3 | 1.60 | 0 |
| Death Valley · Badwater Break | 1 | 1.98 | 0 |
| Jade Monsoon, The Gilded Shoal, Through the Ferns | 0 | 0 | 0 |

These are distances from the simulation's runoff table. Perspective, occlusion, flight fraction and spray strength determine the visible displacement.

- **Contact and shading.** Smoothing runoff across a shelf could give a lane beside a wall a positive reach. The shader applied this reach before it considered contact. Fade reach with the landing fraction and leave position and normals alone on a miss.
- **Right edge.** Clamping the sample to 31.999 gave the outermost point some of lane 31 even when lane 32 missed. Clamp the index of the pair, then evaluate the exact endpoint. In a [software WebGPU test](../../tests/rock-spray.test.mjs) with a deliberately nonzero reach on a dry outer lane, the displacement went from 1.000005 to zero and the change in the normal went from 1.999988 to zero. Its neighbor still rose and ran off. This test isolates that error. The separately reported thin dark strip at extreme close range on Jog Falls still needs a matched moving camera pass.
- **Updates.** A fresh terrain uploads 103,472 bytes. A changed contact path on that terrain uploads 1,072 bytes. A strength-only update writes four bytes and a repeated frame writes none. Sweeping 500 strengths in Jog Falls changed the number of geometry calculations including setup from 501 to one. The test reconstructs the GPU buffer from partial writes, including bypass, reactivation and terrain replacement.
- **Compatibility.** Old full settings preserve the previous appearance. A link or tour that only names a scene inherits its current defaults. Keep the new key out of old compact payloads when off. River, hard floor, reverse direction, dedicated waterfall paths, miniatures, non-water flow and fully frozen water have separate paths or no eligible contact. Changing the effect does not spawn an extra pool of particles.

### Other interactions

| Change | What could go wrong | Check and follow-up |
| --- | --- | --- |
| [#37 Explorer](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/37) | Removing the focused control can send an arrow to the scene player. A deferred focus check can also outlive a detached window. | Cancel that check on disconnect and test same-frame reopening. Chrome reached all 1,172 Simulation settings, with 1,120 in folders and 52 reached by navigation. Checked tags, restoring the scroll position, resetting a value and phone layouts. |
| [#38 Tool pointers](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/38) | Replacing the whole canvas style cleared the transition opacity and clip path. | Reproduced with Pour. Lit now updates only the two cursor properties. Chrome preserved both styles, tested rest cursors and passed all 30 tool layouts. A touch-cancel assertion failed once under low scheduling priority and passed in the ordinary run. The cause of that intermittent result is unconfirmed. |
| [#39 Phone tours](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/39) | Preparing the chosen next morph can retain another world while the current one is visible. Rapid presses can also divert a phone's one pending landscape request. | Check serial compilation, queued Next and Previous, pause, loop boundaries and cut versus blend behavior. Cut and fade avoid the second staged renderer on compact devices. Physical iPhone and iPad memory pressure remains an open check. |

The combined selection covered 167 tests across 15 files, including the optional Dawn shader checks. Of these, 105 ran again after integration on GitHub, including foam over rock cells, ribbon edges, scene preparation and scene switching. The selection covers specific paths only. Use `CASCADE_DAWN` with the existing Node Dawn binding to exercise the endpoint and shader compilation tests. The two most useful remaining device checks are a slow camera move past the right boulder at Jog Falls and an uninterrupted sequence of morphs on iOS and iPadOS 26 with rapid Next and Previous at the end.

### Seven starting views

The [quality test](../../tests/quality.mjs) rendered each camera at 512 × 288 using Chrome 154's SwiftShader adapter, High quality, fixed simulation time and the loaded material atlas. The first run stopped after six captures. The seventh ran separately with the same settings. These are stills at the preset composition. They show where to look during the next camera pass. They cannot establish frame pacing or temporal stability. The names below the images refer to scene names in Preview 36.

| | |
| --- | --- |
| ![Four streams at Jog Falls with spray at the right boulder](rock-contact/jog-falls.png) | ![Pink runoff meeting the brine pool at Badwater Break](rock-contact/badwater-break.png) |
| **Jog Falls** · Inspect the thin dark marks in the spray on the right. | **Death Valley · Badwater Break** · Check the rounded pink lobes where the falls meet the pool. |
| ![Water bending away from rock in Bản Giốc–Detian Falls](rock-contact/ban-gioc-detian.png) | ![White curtain and the lower right edge of Milkweed at Noon](rock-contact/milkweed.png) |
| **Bản Giốc–Detian Falls** · The right stream curves out over the ledge into the pool. | **Milkweed at Noon** · A narrow streak at the lower right overlaps the bank. Check its depth in motion. |
| ![Lightning crossing the right-hand spray at Jade Monsoon](rock-contact/jade-monsoon.png) | ![Mist at the base of Through the Ferns behind the lily pads](rock-contact/through-the-ferns.png) |
| **Jade Monsoon** · The flash crosses the right bank. Repeat between flashes for a cleaner view of the contact. | **Through the Ferns** · Spray is visible on both banks. The right plume rises above the smaller left one. |

![The Gilded Shoal, with a white curtain behind a school of fish and overlapping palm fronds](rock-contact/gilded-shoal.png)

**The Gilded Shoal** · A thin plume is visible between the right edge of the falls and the palm. Move toward the right bank to separate spray from foliage.

To repeat the captures, use `npm run play -- --test --quality --gallery --scenes=190,198,189,407,4,25,162` at the reviewed revision. Running one index at a time also works. Chrome writes each frame to `.cache/gallery-review/`. This check does not measure device FPS or compare the motion before and after the change.
