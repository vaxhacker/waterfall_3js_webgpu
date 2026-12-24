# Studio review notebook

**[Pick ideas by number](IDEAS.md)** · [25 waterfall references](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/WATERFALL-REFERENCES.md)

Use this page to find the decisions from the current review cycle. [Implementation and test checklist](release/STUDIO-CHECKLIST.md) · [Published features](FEATURES.md) · [Interaction principles](UX-PRINCIPLES.md) · [Public simulator](https://thewaterfall.co/)

**Live** describes public 1.3. **Local** describes a working copy under review. **Study** means a design recommendation. **Queue** is a question for independent evaluation. A study or a research report doesn't commit the project to adding every suggested feature.

## What to try in the working copy

| Area | Observation and direction | State and evidence |
| --- | --- | --- |
| Eyedropper | A pin on grass used to offer operations on the whole palette. Show the actual material family, original swatch and three corrections. Restore the authored values at the time of the pin. Warn about masks and full palette replacement. | Local. [Grass walkthrough](reviews/EYEDROPPER.md) |
| Color | Separate picking a band from editing it. Make the response graph the main control. Put local brightness, hue and saturation before any effect sends. Keep masks, tone, palette and tints in their own views. Only edit an effect’s material levels where the effect lives. | Local, transfer coverage in progress. [Material captures](reviews/materials/) |
| Explorer | Let This scene list active controls. Keep a control under the pointer at its default. Move, dock or hide the panel. One place for device limits. Keep the FPS and resolution readout passive. | Local. [Design rules](UX-PRINCIPLES.md) |
| Tours | Give navigation, Play and editing distinct roles. Restore readable text on light desktops. Expose cue volume policy, preserve hundredths of a second and rebuild a factory tour starting empty. | Local. [Rebuild test](../tests/tour-rebuild.mjs) · [Living Score](LIVING-SCORE.md) |
| Spheres | A score can drive glow even with speakers off. Limit peak travel with editable ranges. Taper bridges as two neighbors approach a tie. Inspect adjacent frames and paused repeatability. | Local. [Capacitor Beach and Nickel Orchard](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/SPHERES.md) |
| Wet foliage | Break repetition with short sheaths, root contact, blade shapes and wet leaf transmission. Preserve overall scale across the realistic and stylized render paths. Give the hemp presets their own silhouettes, flowers and controls. | Local. [Water and bank study](REALISM-REVIEW.md) |
| Hard floors | Specify the receiving surface. A real floor needs collision, runoff, drainage and a shallow water film. The checker pattern can also shade a liquid surface. | Local. [Solid floor](HARD-FLOOR.md) |
| Scene sound | Tune each cue for its image and adjacent scenes. Measure changes in loudness, preserve listening level and keep separate cue sound graphs through crossfades. | Local. [Scene review](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/SCORE-13.md) · [Level study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/LEVELS-13.md) |

## Mixer, Input and instrument ideas

| Workflow | Recommendation | Source |
| --- | --- | --- |
| Find a sound | Pin Master next to a scrollable bank of sources and returns. Selecting Chant inspects it. Its power, mute and solo stay independent. Explain silence beside the meter. Show which channel will change in the editor title. | [77-step walkthrough](audio/WORKFLOWS-13.md) · [Live study](audio/ABLETON-UX.md) |
| Hear an effect | Put the direct destination and sends on each source. A send carries a copy to a return. Use one return fader to adjust every contribution together. Keep private monitoring and the recorded signal distinct. | [Routing study](audio/ABLETON-UX.md) |
| Edit one processor | Share each editor across strips. Show power, exact values, units, preset selection and a short description of its scope. Drag the EQ graph in stereo or mid/side. Show detector and gain reduction on Glue. Put tape speed, wear and tube shaping on the device. | [EQ](audio/EQ.md) · [Tape](audio/TAPE.md) |
| Design texture | Separate digital conversion from tube drive. Compare a quiet bell at reduced bit depth to its decay at a lower sample rate. Show the effective frequency limit. Let a stronger transient saturate the tube without permanent hiss. | [D16 study, 21 designs](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md) |
| Draw an echo | Sketch 16 independent arrivals on a time ruler. Show repeat spacing separately from the first echo. Make the return fully wet. Keep programmed values, incoming level and feedback distinguishable. | [Delay study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md) |
| Edit rhythm | Keep Euclidean rings. Make the existing two-bar drum preview editable. Draw velocities, lock a backbeat and vary one selected row. Give acid bass a short pitch lane with rests, accents and legato slides. Keep the upper part and shared clock intact. | [Instrument study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md) |
| Perform | Try vowel and register on an XY surface, direct grain position and texture, and a probability pattern clocked by the current transport. Let a player distinguish a programmed hit, a note that actually fired and measured audio. | [Live grains](audio/GRAINS.md) · [Instrument study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/reports/D16%20plugins%20for%20WaterfallSim.md) |
| Place a sound | Use an ’80s rack display to show initial reflections, pre-delay, impulse and tail. Check gated shapes with individual hits and compare with continuous water. Consider wet-only ducking. | [Room study](audio/REVERB-STUDY.md) |
| Bring in music | Separate source, input test, processing and connected parameters. Test an example without altering the live chain. Keep the old connection if a new selection is canceled. Explain gate, clipping, unavailable permission and unmapped targets. Disconnect keeps routes. | [Input walkthrough](audio/WORKFLOWS-13.md) |
| Let water play | Existing impact, spray, flame, growth, pigment and weather followers can shape timbre. Triggers can play a note. Study a shared instrument view with a trace of the actual event and its target. | Live routing. [Four playable patches](audio/ENVIRONMENT-INSTRUMENT.md). [Example](LIVING-SCORE.md) |

## Picture quality and performance

1. **Find the contact.** Trace secondary jets to the first rock, split spray, wet runoff and the pool impact. Compare coverage, time of arrival and cost at identical flows. [Water review](REALISM-REVIEW.md)
2. **Separate the three kinds of whitewater.** Give subsurface air, surface bubbles and airborne mist different motion, size and decay. Preserve the darker body of water behind the lip.
3. **Keep highlight detail.** Soften the crest shadow through thicker water. Separate diffuse rock occlusion from glare. Measure clipping, flicker and sharpness on a pan. Check tiny droplets and leaf edges at native resolution.
4. **Preserve scale.** Review scan resolution, real-world texel density, mipmaps, roughness, seams and near/far continuity. Check licenses, download size, memory and low-end fallbacks before adopting maps.
5. **Measure the frame.** Distinguish CPU work, GPU work and time between displayed frames. Keep scene switches and initial compilation in separate runs. Temporal reconstruction needs rejection on moving water and cuts. [WebGPU audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/WEBGPU-AUDIT.md) · [Render study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/RENDER-13.md)
6. **Make controls discoverable.** Use one typed catalog for owners, dependencies, units, persistence, affected settings, aliases and examples. Keep the search query and highlight the actual match. [Parameter plan](PARAMETER-CATALOG-PLAN.md)

## What the crossfader changes

**[A/B walkthrough](reviews/AB-PERFORMANCE.md).** In Chrome at 42% between Hidden Sanctuary and Lunar Falls, Flow showed 13.6 m³/s on A and the output used 11.69. The controls edit one scene while you watch a blend. The [Roland V‑8HD](https://static.roland.com/assets/media/pdf/V-8HD_reference_v2_eng03_W.pdf#page=11) and [Octatrack MKII](https://www.elektron.se/media/2026/08/Octatrack-MKII-User-Manual_ENG_OS1.40C_260827.pdf#page=53) offer useful ways to distinguish these jobs.

- Keep A and B in place. Choose a scene on its card, jump at the end of the rail or drag to blend. Label the picture **Output** and show **Editing A** beside the rail and in the editor.
- Mark the requested position and actual mix during glide. At 49.9% and 50.1% both current readouts round to 50/50, yet edits land on opposite scenes.
- Show where Sweep will land and how long remains. Grab the rail to take over where it is. Keep both source scenes intact.
- For a sky-only dissolve, explain that sound can still crossfade completely while the camera and tools stay with the foreground.
- Try a version of the current shot with just the spray and mist rising. Keep the bank and camera still. Pull back to the exact original with the same gesture.

## Camera rails and spoken cues

**Study · GR1PH4ND.** The existing plan and side views show framing. A rail would let someone set the path and where the camera looks independently. Start with a shoulder over the lip, a crane down the curtain or a pass through the spray. Drag the eye and target, then check the shot in both directions on the Tour Editor ruler. Report path length, speed, lens angle and water clearance along the way. Store the move with the cue so the same path works in the editor, a saved tour and an exported shot. Check for rock intersections before offering any automatic route.

**Built · SCRIPTURE.** Timing can follow the scene, and a chosen word lands on a bar at any tempo and pitch. See [Read in time](audio/SCRIPTURE.md#read-in-time). Free timing is still the default. A slight dip in the water and pads under the line is not built.

## Drift particle instrument proposal

**Built** as [DRYFT](DRYFT.md). The brief below is what it was made from.

- **Place the effect.** Drag a fog bank across a plan view of the pool. Lift the landing plume or spread it sideways in profile. The waterfall’s landing points anchor its mist. Use the same positions, wind and sizes already in the scene.
- **Mix layers without losing track of the source.** Keep amounts for ground fog, impact mist, falling ash, pollen, campfire ash, embers, fireflies and glitter visible together. A row can show its configured amount and its live count. If nothing can appear, name the cause in that space. A quenched fire can leave a fading trail. A frozen fall can stop producing mist.

Reuse [the current layer rules](../src/sim/motes.ts), [the instrument](../src/ui/dryft.ts) and [the renderer](../src/gpu/motes.wgsl). Leave precipitation, droplet physics, city exhaust and fog machine controls with their sources. Search should open the exact setting in its new home. Keep existing presets, saved links, modulation and particle seeds intact.

The [particle tests](../tests/motes.test.mjs) already cover fog, quenching and saved scenes. To check the proposed interface, mix fog and mist, stop the fall and watch the mist clear while the fog stays. Douse a fire with both ash types active. Falling ash should continue as its campfire counterpart fades. Switching layers must leave unrelated particles in place.

## Why an edit can be hard to see

- The [light study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/LIGHTING.md) changes a single source, freezes time and checks the rendered image. In Hidden Sanctuary removing the sun had the strongest effect. After Closing depended much more on its failing tubes. Source intensity, direct light, visible glow, fog and shadows have different jobs. Check the lamp's own editor before lifting the entire image.
- A secondary waterfall could vanish *inside* its ledge. The [contact study](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/ROCK-IMPACT.md) checks 7,344 trajectories. Follow the nearest surface briefly, split over open water and apply pressure only where water can actually move.
- For sound, a **level** follows how strong something is. A **trigger** fires once. Make the difference audible and visible right on the instrument. A proposed example is a dry strike now plus a pitched reply on the next beat. [Living Score](LIVING-SCORE.md) uses the existing positive-trigger behavior.

## Environmental sound

**[Environmental instrument study](audio/ENVIRONMENT-INSTRUMENT.md).** A falling drop, its sound, a control signal and a note are four different things. A meter should show which stage is active.

- In a 4 s Hidden Sanctuary test, 680 rain callbacks at full rain produced 37, 13 or 7 bass steps at retrigger delays of 105, 320 or 600 ms. The delay is an effective density control. At 40 ms, the detector accepted 96 hits. Only 59 steps reached the score at a 15 Hz display rate, compared with 96 at 60 Hz. These are event counts, before any judgment about sound.
- A strong and a weak strike can advance the same note at the same level. To hear the difference now, send Impact **trigger** to Synth level, then send Impact **level** to the filter. In the isolated model that second route opened the filter to 1,215 Hz and 1,862 Hz.
- Try retaining the strongest accepted hit’s location, material and intensity, keeping its physical attack on time and letting a musical answer wait for the beat. Add a live display in the source’s existing editor, reusing the same routes. These are proposals.

## What the recent studies found

- **[The opening shot](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/FIRST-IMPRESSION.md)** compares the loading loop and live view. The sun changes banks. Keep the light continuous, expose the slender cascade against a shadow and let a sky change follow the first clear view of the water. The page includes playable scene and tour links.
- **[Waterfall Designer](reviews/WATERFALL-PLAY.md)** shows how a split can produce seven ribbons. A previous ribbon override follows the shape. Try the spacing recipes on the page. A proposed drawing would let a drag on the edges, shoulders or outlet change the corresponding slider.
- **[The library](SCENE-DISCOVERY.md)** already has six filters, saved stars, exact tags and a similar-scenes list. An optional similarity map and selective variation remain ideas.
- **[Nothing but Rings](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/IMPACT-LEVEL.md)** tracks the square shelves left by dropped balls. A strike should push water aside. A downward-only impulse changes the average level with each hit.

## Review topics

- **Light sources.** Identify active sun, sky, moon, lamps, fire and emissive props. Separate visible brightness from light cast on other surfaces. Place lamps and aim beams with direct gestures. Check failing fixtures with reduced motion.
- **Waterfall Designer.** Play with the current model first. Compare gestures for changing width, lip shape, discharge, stream breaks and taper. Return options for review before redesigning it.
- **Art direction.** Independently inspect the visual assets, including Mayan structures. Prioritize believable scale, contact and silhouettes. Judge the opening shot, motion and close view separately.
- **First impression.** Compare candidate scenes in motion. Look for an immediately legible waterfall, contrast around the subject, one memorable event and quiet moments. Review the timing of 1990s screensavers for inspiration.
- **Programming sound from the environment.** Test which event, envelope, note and room views clarify the existing system. Avoid a separate modulation engine.

## Safeguards and parked work

- Inspect preset defaults, scope, saved links, morph transitions and undo before release. Keep A/B endpoints independent. Avoid erasing a tour draft, routes or a previously working audio input on navigation.
- Validate keyboard, touch, 320 px width, light and dark themes, reduced motion and device limits. Retain recording and full-size captures. [UI checks](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/UI-QA-13.md) · [Audio testing](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/audio/QA.md) · [Test audit](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/TEST-AUDIT.md)
- The [tour timeline](TOUR-TIMELINE.md) and [streaming](TWITCH.md) have separate research. Slit scan and frozen-river work remain parked. The note editor, phase experiment, dishes and unwanted prop scenes stay out of the app.
