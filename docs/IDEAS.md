# WaterfallSim • ideas and feature index

See the [feature overview](release/STUDIO-CHECKLIST.md#feature-overview) for the product direction and implementation status. This is the detailed reference archive. The entries share the same VST-style approach for sound, visual instruments and simulation editors. Individual controls do not require separate decisions.

**Live** means available in public 1.3. **Local** means implemented in the working copy with further checks possible. **Requested** means work is agreed and still open. **Pick** is an option for your approval. **Study** is research only. **Parked** and **Removed** record decisions to leave things out.

[Play 1.3](https://thewaterfall.co/) · [Release checklist](release/STUDIO-CHECKLIST.md) · [Studies and findings](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REVIEW-IDEAS.md) · [Detailed features and limits](FEATURES.md) · [Library](CATALOG.md) · [Guide](GUIDE.md)

## A • A/B performance

[A/B study and recorded interactions](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/AB-PERFORMANCE.md) · [Match cuts](MATCH-CUTS.md) · [Seven performance ideas](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/AB-EXPRESSIVE.md)

- A01 | Live | Scrub two running scenes, swap sides, change the transition, sweep and return to either end.
- A02 | Pick | Pin the edit target. Move the fader across halfway without sending the next edit to a different scene.
- A03 | Pick | Make a second take of the same shot. As you raise spray or change the light in B, keep the geometry, camera and original A intact.
- A04 | Pick | Let the fader affect just selected parameters, as on a performance sampler. Show the A and B values beside each assignment.
- A05 | Pick | Show actual output, target position and remaining glide time on one rail. Grab a sweep halfway without a jump.
- A06 | Pick | Keep the falls and change only the sky. Indicate which scene owns the foreground, tools and sound.
- A07 | Pick | Link a feature like the lip or pool impact between shots. Ease out of alignment near the ends so neither framing is lost.
- A08 | Pick | Change the order of a morph by dragging the points for water, camera, sky and sound along one line.
- A09 | Pick | Choose how sound follows the fader. Hold one scene’s audio, crossfade it with the picture or move it independently.
- A10 | Pick | See which endpoint will change before you edit. Display the mixed result beside the stored value when they differ.
- A11 | Pick | Show a real preview before committing a replacement scene to the audible side. Retain the previous frame while loading.
- A12 | Pick | Play the move back and forth in time with the shared clock. Hand control wins on touch and returns gently.
- A13 | Pick | Capture the current performance as a reusable tour transition with editable duration, path and sound policy.

- A14 | Pick | Make a crest at the middle, quiet at both ends. Borrow one macro from a preset.
- A15 | Pick | Visit a favorite mix for the length of a note. Hold at 62% and release back to 23%.
- A16 | Pick | Play a question at the lip and hear an answer at the pool. Drive one feed and one Impact route.
- A17 | Pick | Change the surroundings and the look of the water while one continuous sheet keeps falling. Keep A’s water and camera. Borrow B’s water color and sky.
- A18 | Pick | Let a final sound ring into the next scene. Drop the dry voice and let one short echo decay.
- A19 | Pick | Make a flick kick up more spray than a slow pull to the same position. Measure hand speed and briefly raise spray.
- A20 | Pick | Sweep a narrow patch of light and sound from bank to bank. Follow a band of the actual crest.

## W • Waterfall and river

[Surface study and 4K measurements](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Photoreal%20waterfall%20surfaces.md) · [Water rendering research](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/Rendering%20realistic%20waterfalls%20and%20rivers.md) · [Follow-up tests](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/RIVER-FLIGHT.md) · [Designer playtest](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/WATERFALL-PLAY.md) · [First impression with playable links](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/FIRST-IMPRESSION.md) · [Contact data](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/ROCK-IMPACT.md)

- W01 | Live | Shape width, crest, fall direction, flow, attack, decay, sustain, taper, breakup, thickness and travel. Reverse or suspend the falling water.
- W02 | Live | Use the optional river with shared discharge or independent depth, grade, velocity, meanders, rapids and width. Drop onto the riverbed.
- W03 | Live | Change pool width, span, bed, depth, clarity, shore foam, turbulence, current, wave speed, reflections, vortices, boiling and freezing.
- W04 | Live | Aim Pour, use Splash patterns, place spheres and add liquid. Adjust wake size, spacing, echo, twist, decay, drift, foam and glint.
- W05 | Live | Inspect the live equations by topic. Change gravity, surface tension, viscosity, wave coefficients, π, geometry and space.
- W06 | Local | Trace side streams to their first rock contact and onward to open water. Compare pressure and foam before and after the ledge.
- W07 | Pick | Shape the falls directly. Pull the silhouette wider, drag its lip and move the landing point. Show the linked numeric value during each drag.
- W08 | Pick | Preview the actual number of ribbons and open width. Offer profile spacing when an existing override turns a two-way split into seven streams.
- W09 | Pick | Use discharge as a constraint. Drag the river narrower and see how its depth or speed must change to feed the same waterfall.
- W10 | Pick | Make the flow wrap around a rock, peel into a thinner sheet and reconnect below. Carry foam and wetness past the contact.
- W11 | Pick | Separate trapped air, surface bubbles and airborne mist by size, velocity and lifetime. Preserve the darker core under a white crest.
- W12 | Pick | Give the falling sheet a thicker translucent shoulder and a ragged lower edge. Compare the edge against dark and sunlit backgrounds.
- W13 | Pick | Open on one clear waterfall with a small independent stream on the shaded bank. Let the same sky turn into an aurora while the falls stay aligned.
- W14 | Pick | Match loading poster, loop and live shot to keep the sun on one bank. Give a phone the same rock silhouette as the wide opening.
- W15 | Local | A separate Droplets instrument with shape handles, a real-time liquid preview, size distribution, tension, speed response, pulse and paused view.
- W16 | Local | Give a hard floor its own shallow runoff layer, drainage, shallow impacts and dry patches. Retain the checker pattern as an independent material.
- W17 | Local | Set the riverbed from the release section, carry bank drag through the bend and preserve the position of a wake when speed changes.
- W18 | Local | Carry a bead off the actual moving sheet. Gravity, wind and drag take over at release. The finest spray moves first.
- W19 | Local | Keep a splash on its physical tick even if a display frame spans several steps. Supply steady outlets separately.
- W20 | Study | Let submerged air rise after a plunge. Keep surface foam moving with the local current and stop it crossing dry ground.

## K • Skipping and contact

[Skip study and two playable scenes](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SKIP-QUALITY.md)

- K00 | Live | Throw stones manually or on a schedule. Pick profiles, radius, color, English, release, aim, group spacing, glow and ring density.
- K01 | Pick | Grow each wave from its footprint. Keep the first ripple close to the stone until it travels outward.
- K02 | Pick | Use the relative speed between stone and rising water. Catch the last plunge even when the rock is still moving up.
- K03 | Pick | Lose speed, spin and lift naturally. A tiny launch speed change should not jump from no skips to nine identical hops.
- K04 | Pick | Protect the first touch and the strongest pressure impulses when rain, spray, pours and skips compete for the same frame.
- K05 | Pick | Smooth spin and position together at extreme slow motion. Keep the replay and the photo in phase.
- K06 | Pick | Fan spray in the direction of travel. Let a big flat stone lift a wider crescent than a small pebble.
- K07 | Pick | Aim at the first water touch with a short projected path. Show the result before release.
- K08 | Pick | Drag a side view to change stone speed and tilt. Let spin steady the silhouette.
- K09 | Pick | Give each impact a water tap whose tone, placement and strength follow the stone instead of the ambient clock.
- K10 | Pick | Let two crossing wave crests catch a brief glint. Keep the spray pattern identical after saving and loading.
- K11 | Local | Fix the square shelves after repeated ball drops in Nothing but Rings. [Compare actual frames](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/IMPACT-LEVEL.md).
- K12 | Study | Measured skips per throw, impact timing, wake detail, collision quality, aim and playback at different frame rates.

## F • Dropped objects and filling

[Collision and filling study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/DROP-FILL.md)

- F00 | Live | Drop cork, rubber, steel, beach balls, wood, doors, crates, tennis balls, basketballs, plain balls, drums or a persistent stick.
- F01 | Pick | Track water blocked by rock and redirect it to the nearest open channel. Record overflow and drainage separately.
- F02 | Pick | Float every shape at the right depth. Cork rides higher than rubber in both pools.
- F03 | Pick | Let doors, crates and drums tumble and settle. A falling corner can turn the whole object.
- F04 | Pick | Give close objects bevels, contact shadows and wet edges. A turning crate catches light along its braces.
- F05 | Pick | Shape splashes and trailing wakes around the actual hit. A flat slap and a glancing strike leave different tracks.
- F06 | Pick | Make submerged objects raise the waterline. Lift the ball out and the level returns.
- F07 | Pick | Join the pour into a stream with a measured flow. It narrows, breaks into drops and delivers the same litres at every quality.
- F08 | Pick | Let the basin fill, overflow and drain. Rising water reaches each connected shelf in order.
- F09 | Pick | Catch a pour in an open pail and tip it out. The pail gets heavier and spills over its low rim.
- F10 | Pick | Send overflow down a floodplain. A side channel opens, retreats and leaves a wet bank.
- F11 | Live | Heat a stick, lift it, dunk it and see steam. Water can quench the fire. Selecting the stick leaves the fire state alone.
- F12 | Live | Strike a floating liquid lens with a throw, splash or jet. Move lenses over the river or brink and tune their surface response.
- F13 | Study | Separate filling a basin, pouring into a container and displacing water with a solid. Evaluate what the height field can represent honestly.

- F14 | Local | Bound reverse flow on dry hard floors. Never take more water than a cell holds. Keep snapshots valid between simulation steps.

## L • Lighting the falls

[Six lighting comparisons](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/LIGHTING.md) · [Lighting and motion](LIGHTS-AND-MOTION.md)

- L01 | Live | Place Key, Fill and Rim. Change color temperature, hue, power, radius, beam, aim, visible tubes, circuits, flicker and dying bulbs.
- L02 | Pick | Backlight designer. Drag a fixture on a side view of the falls. Set its height, setback and beam width against the live curtain using the shared Rim lamp.
- L03 | Requested | Let fixed lights transmit through the curtain, touch the loose droplets and light the splash. Test with flares turned off.
- L04 | Local | Recompose The Two Operators around cyan and magenta on water. Remove the dominant magenta star and floating flare circles.
- L05 | Local | Move and aim the three existing lamps on a map with lip and landing landmarks. See which circuit dims a lamp.
- L06 | Pick | Draw a narrow strip along a curved lip, with falloff at both ends, so the pool reflects a broken ribbon of color.
- L07 | Pick | Show contributions from sun, moon, sky, fixtures and emissive props at a sampled point. Distinguish a bright surface from a light source.
- L08 | Pick | Occlude local light behind rocks and show broken beams through moving spray. Keep the extra shadow work optional.
- L09 | Live | Mix multiple suns, parhelia, halos, lens flare, single and double rainbows, shafts, moonlight and independently placed worlds.
- L10 | Pick | Reveal a concealed source when the water briefly parts. Preserve a dark area for contrast without clipping whitewater.

## M • Materials and fidelity

[Rendering limits](FEATURES.md#fidelity-and-validation-limits) · [Realism study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REALISM-REVIEW.md) · [WebGPU review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/WEBGPU-AUDIT.md)

- M01 | Live | Blend two of 17 liquids. Explore honey, syrup, molasses, mercury, oil, magma, ice, sand, mud, methane, blood and unusual mixtures.
- M02 | Live | Tune refractive index, depth absorption, Fresnel reflection, caustics, wetness, foam, surface detail and metallic response.
- M03 | Requested | Fix mismatched rock, snow and ice shading in Sundog Passage. Inspect nearby scans and distant geometry under identical lighting.
- M04 | Pick | Blend two rock materials by slope, height, wetness, frost or runoff. Show the boundary and feather it. Preserve a common world scale.
- M05 | Pick | Match physical texture size across cliffs, scan meshes, bed and props. Keep the grain aligned as the camera moves close.
- M06 | Study | Compare redistributable scans for wet stone, moss, temples and riverbeds at 2K, 4K and 8K. Measure download size, VRAM and sharpness.
- M07 | Pick | Stream fine material detail only near the camera. Keep the first image fast and fade new levels in gently.
- M08 | Requested | Measure shimmer on a repeatable pan. Filter normal variance and specular glints on wet rocks, foliage and spray.
- M09 | Study | Test temporal reconstruction in WebGPU. Reject stale samples around droplets, moving leaves, disocclusions and cuts. Native DLSS remains unavailable here.
- M10 | Live | Use a spatial reconstruction filter, adaptive resolution, anti-aliasing, HDR detection with SDR fallback, device caps and a repeatable benchmark.
- M11 | Pick | Make GPU timing, CPU preparation and displayed-frame gaps separately visible during transitions. Avoid claiming a browser can read total GPU utilization.
- M12 | Pick | Compare matched captures of every major prop at opening scale and close range. Fix floating geometry and inconsistent human scale first.
- M13 | Pick | Leave the waterfall photorealistic and render the sky or foreground in another style through the existing material masks.
- M14 | Pick | Add an optional near-bank floodplain and raised plateau. Let terrain slope, waterline, drainage and vegetation follow actual height.

- M15 | Local | Nickel Orchard, metallic rain and a floating mercury Möbius band share local reflections, material controls, picking and real drips.
- M16 | Local | Reflect nearby scenery in the falling sheet. Let moving filaments break up the image and diffuse foam shade the lower flight.

## S • Sound, mixer and reliability

[Workflow study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/WORKFLOWS-13.md) · [Routing](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/ABLETON-UX.md) · [EQ](audio/EQ.md) · [Tape](audio/TAPE.md)

- S01 | Live | Mix waterfall, drops, synth, drone, grains, drums, chanting, environment, wildlife, carrier and other channels. Mute and solo are independent of source levels.
- S02 | Local | Put every source, return and pinned Master on matching vertical strips. Identify the owner beside one shared editor. Keep the fader in one place.
- S03 | Requested | Give every strip a routing destination and labeled send levels. A send feeds a copy to an effect. An output moves the direct signal.
- S04 | Local | Add independent EQ, Glue and Tape inserts to channels. Select any insert in place to inspect it. Switching the editor never changes audio.
- S05 | Local | Drag points on a high-resolution EQ curve with live spectrum and waveform. Inspect stereo, mid and side, solo a band, set adaptive Q and apply an EQ preset.
- S06 | Local | Inspect Glue gain reduction, detector and sidechain. Use threshold, ratio, knee, attack, auto release, makeup and blend.
- S07 | Local | Glue lookahead dropdown with Off, 1 ms and 10 ms. Align dry and compressed paths, bypass, returns, scene crossfades and capture.
- S08 | Pick | Audio performance. Add an Audio section to the existing Performance window. Report sample rate, reported device and processing latency, active effects and any unavailable measurements.
- S09 | Requested | Protect playback when processors fail or outputs change. Fall back to dry, preserve listening level, and distinguish muted, suspended, disconnected and silent.
- S10 | Live | Process sound through a tape effect with speed, saturation, tube stages, noise, wow and flutter. Two parallel tape returns have separate sends.
- S11 | Requested | Put Tape power and every tape control on its own face. Move all sends and return levels to their own strips. Use a compact processor preset selector.
- S12 | Requested | Show a mix preset’s scope before applying it. Separate a whole soundscape, channel balance, one instrument and one device. Keep Master volume stable.
- S13 | Live | Use four assignable LFOs with random shapes, multiple targets, feedback, cross-modulation, depth and an envelope. Change route depth at the control.
- S14 | Live | Send different quantities of signal to EQ, rooms, tape, generative patterns and output effects. Use recorded impulses or synthetic spaces with long tails.
- S15 | Pick | Measure mix transitions by peak, perceived loudness and continuity. Smooth out harsh sweeps and signal jumps while preserving deliberate quiet.
- S16 | Pick | Keep a low-latency performance mode for live gestures and a separate resilient playback mode. Show the latency cost of changing modes.
- S17 | Pick | Detect a stalled worklet or a missed scheduling deadline. Show one clear recovery path without mutating the patch.

- S18 | Local | Select the strip once, scroll its rack in signal order, fold a device by its header and jump straight from each strip’s EQ curve. Keep per-channel scroll and folds.
- S19 | Local | Give Return A a timed echo, Return B a shared space and Master a stereo limiter. Keep the power and sends separate. See the [studio map](STUDIO-MAP.md).

## I • Instruments with their own faces

[Instrument design history](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/VST%20instrument%20design%20through%20time.md) · [D16 research](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md) · [Grains](audio/GRAINS.md) · [Reverb](audio/REVERB-STUDY.md)

- I01 | Local | Steel pan. Strike 25 hammered notes or set a generative pattern. See velocity, ringing metal and the last pitch. [Local instrument](audio/steel-pan.md).
- I02 | Local | Didgeridoo. Use a mouth pad for vowel and breath, then shape a drone with rhythmic accents. [Local instrument](audio/DIDGERIDOO.md).
- I03 | Local | Divine Moment of Truth. Bring the two-tone carrier into one window with detune, sweep, glide, stereo spread and overtone controls.
- I04 | Local | Rainmaker. Tilt a rainstick so beads fall through pins. Shape the body, rattle and automatic rocking rate independently of weather.
- I05 | Local | BAD MATH. Follow interacting clocks and signal flow on a generative IDM patch. Change rhythm, feedback and transients while it plays.
- I06 | Local | SP1R1TB0X. Tune a drifting shortwave dial through generated static, whistles, interference and swells. No real radio or microphone required.
- I07 | Local | Give Reverb an ’80s rack display. Place early reflections, see the decay and shape a plate, an outdoor space or a gated tail.
- I08 | Requested | Give Chant a vocal instrument. Move vowels and register by ear and hear combinations change without a score editor.
- I09 | Requested | Keep the Euclidean rings. Add editable two-bar velocities, row variation, locks, accents and visible played hits.
- I10 | Requested | Build a miniature acid instrument. Shape slides, rests, accents, filter and pitch in one short repeating pattern.
- I11 | Requested | Make grain position, density and texture playable. Let a probability lane share the existing clock and modulation system.
- I12 | Requested | Bring early digital converter color into its own device. Hear sample rate, bit depth and aliasing separately from tube saturation.
- I13 | Requested | Put 16 echo taps on one editable time ruler. Change spacing, feedback and stereo placement by dragging the arrivals.
- I14 | Study | Compare the early plugin era, hardware emulations, modern interfaces, Reaktor ensembles, Max patches and Absynth. Keep distinctive instruments easy to play.
- I15 | Local | One Apps menu for the standalone instruments. Leave source level and audio enable untouched when a window opens or closes.
- I16 | Pick | Draw a multistage envelope with a loop region for a timbre, droplet, lamp or macro. Reuse one editor and existing parameter assignments.
- I17 | Pick | Make the current control’s impact visible on the instrument itself. Distinguish the pattern, the last note fired and actual output level.
- I18 | Requested | Adapt existing scenes to the instruments where they fit. Audition the result beside the old sound. Retain intentional silence and shared clock behavior.

- I19 | Requested | Give Birds a tropical aviary, Crickets a Japanese listening cage, Recording a portable recorder and Grains an industrial sampling face. Test all 20 strip instruments.
- I20 | Local | Agate displays the Euclidean pattern with lapis, stone and pearl inlays. The pattern and its controls stay in sync.
- I21 | Local | SKYYB0X1000. Place the light in a wide live sky display and tune the atmospheric controls next to it.
- I22 | Local | A mechanical Orrery for the sky clock, orbit, eclipse and tide controls.

- I23 | Local | Glitch & Bash. Place a live video monitor between signal controls. Set tear size, block scale, bit inversion, trails, jitter and per-material amounts. Bypass keeps the settings.
- I24 | Local | A portable Field recorder shares Recording’s live waveform and shot clock. Its single level controls the loop under the generated water.
- I25 | Local | Aviary and Mushikago. Pan and spread calls across a canopy. Change the pitch and pulse of a cricket chorus in two illustrated listening cages.

## E • Environmental sound and input

[Four patches to try](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/ENVIRONMENT-INSTRUMENT.md) · [Recreate Living Score](LIVING-SCORE.md)

- E01 | Live | Use a shared browser tab with audio, mic, loopback or file to drive the picture. Simulator sound can stay off.
- E02 | Live | Use gate, thresholds, attack, hold, release, compression, equalization, band selection and adaptive music sensitivity.
- E03 | Requested | Put source, input test, processing and mapped destinations together. Let someone verify incoming audio before changing a scene.
- E04 | Pick | Show a moving trace from a specific impact to the receiving instrument, filter and final meter. Explain ignored events beside the trace.
- E05 | Live | Use an impact trigger to advance a synth, then the same impact’s strength to open its filter. Map weather, growth, fire, dye and water independently.
- E06 | Pick | Preserve the strongest hit’s material, intensity and position. Hear a hollow tap for wood and a short metallic strike for steel.
- E07 | Pick | Sound the physical hit immediately and let an optional bass response land on the next sixteenth.
- E08 | Pick | Choose an acoustic space from the surroundings. Move from a bank into a grotto and blend the tail while keeping direct sound anchored.
- E09 | Pick | Preserve short triggers between display frames. Keep an upper rate bound so dense rain stays playable at 15 FPS.
- E10 | Live | Route external music into fractals, droplets, scene movement and feedback. See live envelopes even with sound disabled.

## B • Library, discovery and presets

[Scene library behavior](SCENE-DISCOVERY.md) · [Scenes and tours](CATALOG.md)

- B01 | Live | Keep the wide scene library. Combine Character, Material, Place, Light, Camera and Sound filters with counts, exact tags and free text.
- B02 | Live | See 24 related scenes, their shared traits, favorites, previous selection and scroll position. Load, morph or assign a scene to A/B.
- B03 | Live | Hover or focus to animate the in-app preview. Keep the renderer shared and pause unseen cards.
- B04 | Pick | Offer an optional map of related scenes. Drag toward warmer, denser or quieter neighbors while the original library stays intact.
- B05 | Pick | Mutate just the selected traits of a scene. Keep camera, water, lighting or sound locked while exploring variations.
- B06 | Pick | Include the current unsaved look in Find similar. Explain how the nearest choices match it.
- B07 | Pick | Filter by sound character such as drone, percussive, dry, spacious or nearly silent. Preview a sound only with audio enabled.
- B08 | Pick | Blend a favorite scene’s sound with another’s picture. Show which values would change and preserve master volume.
- B09 | Live | Save a scene as JSON or a compact URL. Use coherent and unconstrained randomization. Inspect and recover settings in supported stills.
- B10 | Live | Play eight scene faders plus up to four Music faders with multiple destinations, ranges, scaling, presets, LFOs and sidechain.
- B11 | Requested | Audit every scene, sound and macro at startup and during transitions. Remove filler assignments and document visible changes.
- B12 | Preview 25 | One menu for factory and personal macro presets with a fader diagram beside each name. Keep assignments intact.
- B13 | Requested | Improve tooltips, aliases, units, paths, interaction hints and search metadata for controls. Hide irrelevant settings or explain why they are unavailable.

## C • Color, eyedropper and zones

[Color guide](COLOR.md) · [Eyedropper walkthrough](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/EYEDROPPER.md)

- C01 | Live | Use hue bands, curves, palette ramps, indexed colors, scope, masks, saturation, luminance and the color probe.
- C02 | Local | Pin a pixel and see the actual material, original color, three corrections and restore. Keep the sampled surface selected until another pin.
- C03 | Local | Show why a material is absent or masked. Hide operations that cannot affect the current selection. Keep global grading separate from local effects.
- C04 | Requested | Make the color EQ directly draggable and fluid. Keep the window size and controls stable as you change bands.
- C05 | Live | Restrict settings by the renderer’s material zones. Further limit influence by height, wetness and motion. Control a transition through selected materials.
- C06 | Pick | Let a sampled spot show the current contribution of each color operation. Identify a grade that downstream palette replacement is covering.
- C07 | Pick | Paint a mask over a smaller patch within one material. Choose whether it follows the object, the ground or the view.
- C08 | Pick | Transfer a sampled color or a ramp at its destination with an explicit preview. Show the previous value for quick recovery.
- C09 | Live | Explore halftones, print separations, palette cycling, high-contrast monochrome, near-black neon, sepia, grain and film stocks.
- C10 | Pick | Sample multiple colors along one drag for a gradient. Keep their ordering, lightness and neighboring palette slots visible.

## T • Tours, cinematography and capture

[Tour design](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TOUR-TIMELINE.md) · [Streaming study](TWITCH.md) · [Album and live music](REVERSE-LABEL.md)

- T01 | Live | Run Showcase, a tour, presentation or slideshow. Loop by default, shuffle, navigate with arrows and adjust cue duration, hold, fade and transition style.
- T02 | Live | Edit cues, save and share a tour. Program a route through macros, framing, match cuts, camera moves and optional musical timing.
- T03 | Live | Let a beat start a change early without getting stuck waiting for audio. Program ordinary fades, glitched cuts and smooth chained morphs.
- T04 | Local | Recreate all nine Living Score cues through ordinary scene settings, sound controls and tour timing. [Guide](LIVING-SCORE.md).
- T05 | Requested | Check every tour theme for readable text, reduce first-preview stutter, retain current selection and verify the Acid Test No. 5 layout.
- T06 | 1.5 | A bottom timeline for tour order, holds, joins and play position. Consider an optional scene envelope for exact timing within one visit. Keep the main strip free of parameter lanes.
- T07 | Live | Orbit, pan, pause, fly, reverse the view and move close to the crest or impact. Tune sensor width, focal length, aperture, iris blades, bokeh and focus travel.
- T08 | Pick | Move smoothly through the waterline. Change refraction, caustics, bubbles, wet lens and high-frequency damping together.
- T09 | Live | Freeze a splash, orbit it, take a high-resolution still with supersampling, preview the result and copy a PNG. Output size depends on the device.
- T10 | Live | Export PNG with scene data, JSON, WebM and animated formats. Use the six-second replay buffer. Animated clipboard support varies by destination.
- T11 | Requested | Preserve generated sound for every export that accepts an audio track. Compare capture, replay, scene changes, pause, mute and final timing.
- T12 | 1.6 | Clean video output with optional simulator sound and a possible in-app Twitch path. A browser-only connection needs supported ingest and secure authorization.
- T13 | Pick | Save a selected macro move as a cue. Keep the two endpoint values and show any unrecorded modulation separately.
- T14 | Pick | Rehearse a cue against the next cue with short audio overlap and no changes to the running presentation.
- T15 | Live | Slow shutter, bright trails, time lens, replay, refracting fractals, echoes and split-world composites are available for performance.

## N • Land, sky and life

[Plant and water review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/REALISM-REVIEW.md) · [Real falls in Encascada](ENCASCADA.md) · [Art study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/ART-PASS.md)

- N01 | Live | Use rain, hail, snow, wind, blizzard, fog, mist, chain and sheet lightning, pollen, ash, insects, storm direction and wind machines.
- N02 | Requested | Let reproducible weather gather, move across the valley and pass. Tie together cloud, wind, light, rain, runoff and sound.
- N03 | Requested | Flood memory. Let damp banks, puddles, moss, tide marks and draining channels hold the history of a flood.
- N04 | Requested | Separate lunar sky controls for Moon orbit, illumination, phase, tides, reflections and eclipses from the lunar environment’s gravity, vapor and freezing.
- N05 | Live | Explore the planetary tour, multiple stars, planets and moons, orbital placement, rings, Mars, Earth, lunar water, methane ice and boiling mud.
- N06 | Live | Shape rock formations, industrial surfaces, ancient ruins, pyramids, Mesoamerican sites, stations, industrial spillways, sky cities and liminal interiors.
- N07 | Live | Select palms, shrubs, grasses, vines, moss, lichen, glowing fungi, caps, alien plants and ground cover. Animate wind, growth, roots, spores and drifting leaves.
- N08 | Local | Compare the hemp scenes with low trained canopies, tall stalks, leaf shapes, buds and close-up detail. Keep controls reusable on other terrain.
- N09 | Live | Adjust macaw flock, plumage, flight, call and model detail. Add fish, rays, jellyfish, bats, birds, crickets and insect motion.
- N10 | Live | Set a bank, shelter or cave fire. Change fuel, heat, light, sparks, smoke, snow melt and steam. Use a forge, wheel and impact-driven sound.
- N11 | Requested | Inspect Mayan structures, stonework, machines, skulls, boats, wildlife and prop bases against real openings, shadows and close-ups.
- N12 | Pick | Give different heights of one living cliff their own springs. Let water reappear between ledges and moss with flow tied to current rain.
- N13 | Pick | Create one river that spills sideways for its entire length. Let its current keep moving along the ledge.
- N14 | Pick | Let a wind front catch a falling sheet, rip it into droplets and carry them above the brink.
- N15 | Pick | Add a submerged cascade in which a denser liquid descends through another. Show the mixing boundary with dye and light.
- N16 | Pick | Grow a mineral stain below slow seepage. Show a different surface during wet flow, drying and refreezing.

- N17 | Requested | Two suns with separate sundogs, methane bows, frozen planets and editable alien atmospheres.

Looks to try in scenes of real falls:

- **Niagara**, rising mist that hides the center. **Yosemite**, a different rhythm at each of the three stages. **Kaieteur**, the spray gathered near the impact.
- **Gullfoss**, the far bank framed so that the river seems to vanish. **Tumpak Sewu**, one view from the rim and one from the floor of the gorge.
- **Kuang Si**, smooth reflections between thin white spillways. **Havasu**, warm reflected light in the shadows. **Trümmelbach**, wet highlights in a dark gorge.
- **Baatara**, bands of shadow and shafts of light in the spray. **Eternal Flame**, a warm light bent by the water in front of it.
- **Dudhsagar**, the water alone. The bridge and its rails stay out.

## R • Visual and musical directions

[Original scene treatments](ART-DIRECTION.md) · [All scenes and tours](CATALOG.md) · [Before and after](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SCENES.md)

- R01 | Live | Explore pixel, voxel, medieval, early 3D, retro consoles, ink, 1980s cartoon, continuous cel-to-modern anime, photorealistic and ultra photorealistic modes.
- R02 | Live | Apply JPEG, interlace, VGA, EGA, BBS, CRT, VHS, palette reduction, film grain, ISO, codec damage, bashing and digital glitches.
- R03 | Live | Use fractals, transparent folds, feedback, tunnels, copper bars, kaleidoscopes, ASCII skies, non-Euclidean spaces, slow geometry and unusual wave math.
- R04 | Live | Revisit flying toasters, bouncing checkerball, retro screensavers, SGI-like shaded worlds, desktop rain, Amiga, ST, GEOS, classic Mac and Windows themes.
- R05 | Study | Borrow 1990s screensaver pacing. Let a small event build slowly, cross the picture and return to rest, with all settings exposed.
- R06 | Live | Visit real and imagined geographic falls, Niagara, Victoria, Pacific Northwest, canyon, ice, jungle and industrial scenes.
- R07 | Live | Play original ambient, library-tape, dub-techno, noise, fractal, glitch, psychedelic, minimal, occult and fantasy collections.
- R08 | Pick | Use sleeve-art composition for a new visual set. Explore early drum and bass photography, polished synthetic glass, floating chrome and dry desert horizons.
- R09 | Pick | Pair brief, irregular percussion with rigid architecture. Let rhythm deform a single plane of water while the cliffs stay still.
- R10 | Pick | Develop a long quiet set from snow, dust, field recordings, low drones and softly decaying indoor light.
- R11 | Pick | Explore scratchboard, grotesque ink, surreal biological lines, stippled sci-fi, woodcut shadows and restrained neon in black and white.
- R12 | Pick | Paint a misty mountain opening using softened brush layers, reflected pines and water highlights with controllable edge detail.
- R13 | Requested | Revisit the original wizard’s palace and flooded archaeological exploration concepts after the release. Check visual fit before adding props.
- R14 | Pick | Build a performance from floating chrome and liquid spheres. Let droplet collisions tune the chord, ring size and reflection.
- R15 | Pick | Develop an original fantasy ruin tour with distant towers, a veiled eclipse, cold blue mineral spill and lights buried in stone.
- R16 | Pick | Build a group of quiet fluorescent spaces. One failing fixture changes the reflection, hum and nearby light with the same circuit.

- R17 | Local | A chillwave and synthwave sequence with editable water, light, music, macros and transitions.

- R18 | Local | Neon Current. Start with moving wire mountains and fall lines. Cross a palm-lined road, a helix and a broken transmission. End on the glacial drones of Brïn Éo and the sunlit lip of Fields of Perihelion.
- R19 | Requested | Future Sound of Manchester. Travel from a wet canal lock past old mills and a rewilded spillway to twin lights over a reservoir. Recut live water into broken rhythms.
- R20 | Local | Prisms of Winter. See sunlight split in ice around two stars, a methane double rainbow and overlapping planetary light.

## P • Product, workflow and release

[Interaction rules](UX-PRINCIPLES.md) · [Architecture](architecture/README.md) · [Test audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TEST-AUDIT.md)

- P01 | Local | Use a central WaterfallSim identity, WɐtèrfɐllSim wordmark, new waterfall mark and Waterfall Co. byline wherever the product is identified.
- P02 | Local | A small Credits link in Help with an intentionally fictional roster of researchers, royalty and Waterfall Co. executives. Keep real licenses separate.
- P03 | Local | Move, hide, show and dock Explorer like the other windows. Double-click a title bar to fold it. Remove duplicate performance and reload actions.
- P04 | Local | Put the current scene’s useful controls in Quick. Give every setting a clear home, shortcut, typed range, help text and search path.
- P05 | Requested | Keep controls in place while editing. Use compact preset lists, visible effect scope, immediate slider feedback, clearly different tabs, actions and power switches.
- P06 | Requested | Use shared Lit elements, strict TypeScript and modular CSS. Verify touch, keyboard, portrait, wide displays, bright themes and reduced motion.
- P07 | Live | Check the version in Help, copy it, visit the repository, see loading progress and receive an update notice. Keep shared links compatible.
- P08 | Requested | Test every change through the real UI and renderer. Retain real evidence, release notes, screenshots, architecture diagrams and AGPL v3 source access.
- P09 | Requested | Independent usability and defect reviews, audio and color feature parity, scene and macro checks, then automatic deployment after checks.

- P10 | Local | A standalone Waterfall Co. seal and company motto in Help → Credits.
- P11 | Requested | Pick the best sustainable default quality from real device limits and measurements. Respect a deliberately chosen lower ceiling.

## X • Release boundaries

- X01 | Parked | Slit scan, ghost river and a second moving world inside stopped time. Preserve the existing pause and camera workflow.
- X02 | Removed | Standalone note editor, the phase experiment, satellite dishes and clockwork props.
- X03 | Removed | Train and plumbing scenes, the maze and bouncing lasers. Leave old saves readable where possible.
- X04 | Scheduled | [1.5](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md#15) includes branching undo, the tour timeline editor and living weather. [1.6](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/release/ROADMAP.md#16) covers Twitch and social sharing.
- X05 | Parked | Automatic audio enable when opening an instrument. Playback requires the listener’s explicit choice.
