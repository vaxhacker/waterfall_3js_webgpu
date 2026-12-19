# Cascade

**[Play Cascade in your browser](https://vaxhacker.github.io/waterfall_3js_webgpu/)** · [Source on GitHub](https://github.com/vaxhacker/waterfall_3js_webgpu)

A real-time waterfall playground built with strict TypeScript, Three.js, WebGPU and Lit. Start in **Hidden Sanctuary** with the Ultra photorealistic texture mode. The scene chooser has 160 scenes in 23 categories, including a firelit cave, a frozen arch and a pool with a mirrored seam.

[All 160 scenes](renders/Gallery.webp) · [Hidden Sanctuary at 4K](renders/Hidden-Sanctuary-4K.webp) · [Ember Grotto](renders/Ember-Grotto.webp) · [Hidden Sanctuary at 16K](renders/Hidden-Sanctuary-16K.webp) · [Feature checklist](FEATURES.md)

**For a quick demo**, [open Cascade](https://vaxhacker.github.io/waterfall_3js_webgpu/), click the arrow beside the slideshow icon, select **Tours → Play tour**, then press **H** to hide the controls. The first tour, **Opening night**, takes you from a fern canopy to a macaw flyby, a firelit cave, Jupiter, pyramids and a glowing reef. Press **H** again to bring back the controls.

[![A winding mountain river crossing a mossy lip into a white curtain](renders/Headwaters.webp)](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAURdGtkDf-NKXWVjt0Bc4Jg59aoLERUorGEPZuJHd0ktviFvoph6qMobqn9TUE0LbThsJ5CAWuraWwik7iqqjW4qI6wpc_cFIYQ5hj8eMf2hAyP-K6wDVWNNqeCbyWCa7ntASCT5N_wkkC5xzfnODkTvLoWLofs4kppA)

## Start at the brink

[Before the Plunge](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEOgjAURdGtkDf-NKXWVjt0Bc4Jg59aoLERUorGEPZuJHd0ktviFvoph6qMobqn9TUE0LbThsJ5CAWuraWwik7iqqjW4qI6wpc_cFIYQ5hj8eMf2hAyP-K6wDVWNNqeCbyWCa7ntASCT5N_wkkC5xzfnODkTvLoWLofs4kppA) is a good place to see how the water connects. Orbit past the lip, then open **Fluid → Upstream river**. Try **Quiet bend**, **Alpine run** and **Flood tide**. Each button frames the headwaters. In linked mode, discharge passes through the same lip and upstream speed follows `v = Q / (width × depth)`. Unlink to change velocity, chop, turbulence and foam upstream without changing the fall. Keep the switch off for a spring-fed scene.

[Niagara](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdikEKwjAUBa9S3vo3xDZWyAHElRcoXXxibIOByE-qSOm53HsyaZnVDNPjGnhk4er3rS5Jss9T8tWZY8ygZaUFhWX0BbavtTo11Kq2o7pRZiB8-A2rt4BnKG7axBiC8C3MGfbQqSOB55Jg7xyzJ7iY3ANWE1gkvDjC6pX0zr4Mf04_LLc) · [Victoria Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdykEKwjAQBdCryF9Ph0lUtHMAj-CmdDHEqsFAJEkVKb27UN72DbjG0HKJtrtYShW0rLSgWXlMDTp0wj15dmfqHJ9Gws--0E7YHQjv2MITKizeE4rd4lyhbs_9kWBzy9C7pToRQsrhBRWClRI_lqCykmy2Mv4B5fsoOA) · [Multnomah](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQhuGryLeeholEqjmAO09QuhhitcHRlvwoUnp3sbyrB94Ol6rlNT1l3J1FNYOWlRYUSfehwHcNmxPtjT1SY03bE77ygWdj7YEwxxLGv7h1hCTXWDO8dcYRpJYJ_iaaB0LQKTzgmSApxbcoPK_EW9vS_wADCih_) · [Latourell](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdyk0KwjAQBtCryLeehDQi1TmAq96gdDHEqMGBSH4UKb27UN72zZik5V6i6uEqqhW0brSiSXnEBp6NsxfydjiTGey4EH7yBRtn_ZHwTi08wc76kVDklnoFDyeC9JbBd9EaCUFzeIEdQUpJH1Gw28jt9rL8AZqmJ-Y)

![Niagara viewed from the river bend, a misty Victoria curtain, Multnomah's bridge and the basalt wall at Latourell](renders/World-Falls.webp)

These four **World falls** interpret real places at the scale of the simulator. Each uses the same 6.48 m drop. The broad curtain and spray take cues from [Mosi-oa-Tunya / Victoria Falls](https://whc.unesco.org/en/list/509). Try the Oregon scenes for the two-tier bridge view and the narrow column-lined plunge.

**Fluid → Waterfall designer** has 13 starting profiles. Pick Split fan, dial up the ribbon count, pull the waist above the halfway point and add a slow twist. The profile controls the sheet and spray, while the landing width also affects pool forcing. Set Shape mix to zero to compare with an unshaped flow. The bridge and columns belong to the selected site.

![Nine waterfall shapes compared under the same camera and light](renders/Designer.webp)

Left to right, the rows show Natural, Veil, Horsetail, Split fan, Curtain, Corkscrew, Hourglass, Serpentine and Bell.

## Run locally

Use a current desktop browser with WebGPU and hardware acceleration enabled. Use Node 20 or newer for development.

```sh
npm ci --ignore-scripts
npm run play
```

Open [Cascade on localhost](http://127.0.0.1:5173/). For an offline build, run `npm run build` and open `dist/index.html` in Chrome. For deployment, serve the contents of `dist` over HTTPS. All assets are local. The hosted build starts with a small material atlas. Full maps and their mip levels arrive progressively. A short rendered loop covers GPU startup unless the browser requests reduced motion. A diagnostic appears if WebGPU fails.

The hosted edition checks for a new release once a minute while visible. A notification offers an immediate reload or a 15-minute deferral. A countdown saves the scene and slideshow in session storage and reloads the updated build. The first visit from an older build that lacks the checker needs a manual refresh. Development and offline builds skip the check.

## Give someone a tour

Click the scene name above the waterfall to browse the wide **Scene library**. The selected card scrolls into view on opening. Search by title, landscape, liquid or texture mode, or choose a category. Hover a card or focus it with the keyboard for an independent 384 × 216 WebGPU preview on larger screens. The main scene holds its last frame while browsing. Smaller screens use the same gallery with stills rendered from the simulation. Click a card or **Load** for an immediate change. **Morph to** blends into the selected scene using the transition timings. Escape returns to the waterfall.

![Scene library with a preview of Hidden Sanctuary alongside the Natural wonders collection](renders/Library.webp)

The screen icon beside the scene name starts the **slideshow**, which is off on startup. The adjacent arrow opens **Slideshow settings**. Choose a hold time of 1–180 seconds per scene (14 by default). Morph modes with a nonzero duration also allow fractional holds below one second or zero for uninterrupted movement. Fade-out and fade-in each add 0–10 seconds. The timer waits while paused or browsing. Choose **In order** or **Random**. Random shuffles the remaining scenes and exhausts that list before drawing again. Settings apply to the current session.

Hover or focus a transition to watch the current and next presets in a separate WebGPU preview. It shortens the hold and compresses long transitions to three seconds. Click to select **Cut**, **Fade**, **Bitshift**, **Ring mod**, **Iris**, **Wipe**, **Soft morph** or **Cascade morph**. Soft morph eases the numeric controls together. Cascade morph changes water first, then light and finally the lens. Watch the sliders during a morph. Viscosity, density and ISO interpolate logarithmically. Both morphs render the two worlds in motion. The incoming simulation, camera and wave grid take over at the end. Feather, warp and swirl shape the blend. Bitshift breaks the frame into moving strips and reduces the number of color levels. Ring mod sweeps ripples through the color channels. Use Fade for a transition through black. Reduced motion starts with Cut.

### Five shows to start with

| Tour | What happens |
| --- | --- |
| Chasing daylight | A minute from the headwaters through a Lotus fountain to a luminous stone-skipping finale. |
| [100% Electronica](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXkR_cTcKk4KWz71OULoYYNRiMpKkipe9eCGf7nRGO-XgYUvC15Hf0Clo3WlG1PEKFjIZtT511VzLOXibCX38QJnxi9U-IYcvuRCh6i8sMcWfbE3SpGXLXNAeCT9m_2qOlxK8mCG_ErUamHVvuJ2E) | Nine rhythmic scenes. Switch to LFO to see the beat, counterpoint and longer sweeps. The timing drives the image. There is no music track. |
| [The Bell of Briarfall](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJwdy8sKwjAQRuFXKf96EiaCl87SV9Bd6WKI0QYHK2mqSOm7C-Vsv9PhOqTmki29anNOZqBlpQVVyyNVSOfYt7Tz4UQu-GNP-OkXwoR3rnGAOPYc9oSitzxPkHDwLUHnOkLualMiRBvjc3u0lPxRg_BKvLWR_g9mnydx) | Eleven original fantasy scenes in 80 seconds. Three stones at the ferry reappear at the final pool. |
| Fractal Fever | Six variations on the Julia set, continuously morphed with no hold. |
| Signal orbit | Bitshift and Ring mod cuts lead into a pair of moving worlds. |

The links above open the first shots. Choose a tour by name in **Slideshow settings → Tours** to run the sequence. Some scenes include flashing lights.

![All nine Electronica presets, including a pulse cascade, bright palms and glowing factory windows](renders/Electronica.webp)

### Build a tour

Open **Slideshow settings → Tours**. Choose one of 12 shows, including **Opening night**, **Water study**, **Orbital drift**, **Night shift**, **After dark**, **Signal damage** or **Infinite mirrors**. Use **Play tour** to start and the slideshow icon to stop. For a darker show, try **After dark**, which starts at **The Belfry** and passes through **Black Mass**.

1. Select **New** and give your tour a name. The first cue starts with the current preset. Add a **+ Scene** for each additional stop, then choose its preset. Use the arrows to reorder cues and × to remove one.
2. **+ Current settings** adds a snapshot of your tuned scene, including lens settings, interface theme and LFO routes. Each cue starts with a fresh camera frame and physics state. Resolution, HDR and quality follow the playback device.
3. Give each scene a hold time and a transition to the next scene. **Out** and **In** control the two halves of a morph. Turn off **Loop** to finish on the last scene.
4. **Save** keeps the named tour in this browser. Saving with the same name updates it. To capture a second custom scene, save, close the editor, tune the scene, reopen the saved tour and append another snapshot. **JSON** opens an editable copy with **Copy JSON** and **Import tour**.

[Tour definitions and validation](src/sim/tours.ts) use scene names so reordering the library keeps your sequence intact. This example holds the first view for eight seconds, morphs into the next over three seconds and ends after twelve more.

```json
{
  "name": "From dusk to dark",
  "loop": false,
  "cues": [
    { "scene": "Four Stacks", "hold": 8, "mode": "Soft morph", "out": 1, "in": 2 },
    { "scene": "The Belfry", "hold": 12, "mode": "Cut", "out": 0, "in": 0 }
  ]
}
```

### Scenes to try

Press **H** for an unobstructed view. Some presets contain lightning flashes. These are labeled in the menu. Use World → Lightning to lower their intensity or set it to zero.

| Scene | What to watch |
| --- | --- |
| Hidden Sanctuary | Look for light catching the spray between the two banks. Drag to move around the foreground leaves. |
| Black Mass | Blood pours behind an obsidian altar as bats cross the firelight. Change the sigil and colony under **World → Altar & bats**. Change the liquid independently under **Fluid**. |
| The River Stops | Follow the shrinking channels between the ice columns. Try warming the air. |
| Before the Plunge | Look down the river feeding the falls. Double the feed velocity and check the discharge in Live math. |
| Four Stacks | An original four-chimney power station inspired by Battersea at dusk. Try the ink version in **Shift Change**. |
| The Great Red Spot | A mapped Jupiter rises over a methane waterfall. Switch to **Valles Marineris** for Mars. |
| Three Lanterns | Watch colored reflections move over wet stone. Change one lamp’s aim while the other two stay put. |
| Mycelium Engine | Glowing mushrooms and spores repeat in a moving kaleidoscope. |
| Through the Ferns | Move the focus from a near frond to the falling water. |
| Macaw Crossing | Follow the bright feathers across the cascade. Try increasing flock size under World. |
| The Sunken Forum | Fly between the weathered columns and over the arch. |
| Boiling Mud Flats | Watch the clay domes grow, burst and scatter droplets. Compare Hot Springs with the same gravity. |
| Lunar Falls | Throw a ball under lunar gravity and watch how long it stays aloft. |
| Nix • Methane Sea | Look up past the frozen flow to see the rings of the parent planet. |
| Three Against Two | Open LFO to see two repeating signals drive several controls at once. |
| Kiln Run | Follow the beat of the glowing lava in the PlayStation look. |
| Memory Card Sea | Find a ringed planet above the violet water. |
| Tithe of Gold | Watch the sun pick out the weathered stone in the ruined arch. |
| Beat Frequency | Watch two slightly different flow cycles reinforce and cancel every 20 seconds. |

## Move a slider automatically

Each letter beside a slider connects it to one of **four low-frequency oscillators**. Set A to Sine and map it to flow. Select B and map it to A’s rate. With a low depth on B, watch the waterfall breathe faster and slower. Click a lit letter again to detach that route. The inspector shows live values. Saving keeps the underlying settings and routes.

- Choose a waveform, phase, depth and rate, or sync to the shared tempo. Map all four channels to the same control or one channel to dozens of targets. Modulation of viscosity is logarithmic.
- Enable a channel’s envelope to set attack, decay, sustain level, sustain time and release. Loop it or press **Retrigger** for a one-shot. The envelope controls signal strength.
- Start with a small depth for self-modulation. Each 120 Hz control step reads the previous sample of all four oscillators before advancing their phases. This permits feedback without recursive evaluation. The clock remains independent of simulation speed. Pause freezes it.
- The twelve geometry controls that would continuously rebuild the terrain stay manual. The speed control in the bottom dock accepts all four channels.

**Live math** opens on a six-reading overview. Its 13 topic tabs hold all 120 readings. Switch with the arrow keys or jump with Home and End. Values use fixed decimal precision and refresh up to eight times per second. Pausing, stepping and manual edits update them immediately. Choose **Waves → Tune waves** to change π and the wave terms. The plot evaluates the four directional swells along the pool's center line. The GPU adds the simulated waves, foam and impact rings separately.

## Follow light and time

Try [Afterglow with automatic stone skips](https://vaxhacker.github.io/waterfall_3js_webgpu/#scene=1.eJxFUEFuwjAQ_Eq1Z2PFIQTqI0iF9oRK1R5QD0uyJRaWHTlOUYT4e-XYofJpxrMzO3uEnaprMk8HNJXv0Q3AbuBweLFV34EUfLVg0DW99-RAZrwsGHiHSn80jrrG6npkV4ndojJhav6QKeNBiuUk2FhtH0an_nTS9I61Cll5PjGHlmj0zUJ64irUFKzzkgH23h4uqgXpXU8Muotq9xh2NCBhr8y1IdIQP16NJ_eLOhiuIvWmYp8E173rPMhFRFtsg1TkEaZlRMbLSHyiU-iVDUUT9aVq34CcczHNOMIwlAJ2pM6NH13nkZlK_-dstb0-dtj1BDIvE9oMVeie8TJp12jqDmTB8zu7gUd3Jg_yOMv4M8u5WLGZ4MtvBgNexwixYNAqXzXjUZcFA5fyRcGLeE-QP6g7YlBpW11AZgzQORUPd2fZ-EbJ9x9anbAL). Open **Render → Light & time** to switch recipes or tune each effect independently. Selecting a recipe resets this group.

| Experiment | What to watch |
| --- | --- |
| Sun pool | Look through clear shallow water. Refracted rays from the moving grid land on the bed. Overlapping footprints brighten the stone. Adjust receiver depth, spread, spectral offset and contrast. |
| Silver trails | Flick a splash against dark rock. Bright HDR samples persist with a decay of `2^(−Δt / halfLife)`. Raise the threshold to isolate spray. Lower it for trails across the entire picture. |
| Stopped spray | Shift-click inside the scene to center the lens. The second spray clock can freeze or run backward. Set magnification to 1× to see the same geometry through the border. |
| Rewind / Afterglow | Try reversing the spray while a stone crosses the lens. The water grid, thrown objects and surrounding scene keep their own time. |

**P** or the eyedropper beside Live math toggles a small **Probe**. Move over the image for the output color, a position estimate and a local reading. A compute invocation reads the depth and a wave cell. The pool reports vertical velocity and foam. A tilde marks inferred surfaces. Transparent overlays, a distorted lens, screen filters and a morph can move color away from its underlying depth. HDR hex values are clamped to display range.

![Cascade running in Chrome with the live probe over the falls and A through D beside each slider](renders/Probe.webp)

## Compose the image

In **Render → Texture mode**, try **PlayStation** for pixelated textures, vertex snapping and dithered 15-bit color. Set the virtual raster height independently of the output resolution. **Elden Ring** brings weathered gold, low fog and a cool shadow grade to the existing landscape. Both are original style studies. Each has four scenes in **Game worlds**. Under **Interface glass → Text mode**, headings can match the texture, use standard lettering, or take either style independently.

The rows below compare the same view under **Retro, Medieval, Film**, then **Photorealistic, Ultra photorealistic, PlayStation**, then **Elden Ring, Voxel, Comic ink**, and finally **N64, Guild classic, Pulse**. Geometry, camera and plant roots remain fixed.

![Twelve material treatments of Palm Spring at the same instant](renders/Textures.webp)

**Comic ink** has 19 controls and four quick treatments. Try Risograph, move the color plates apart and rotate the screen. For a cleaner line, use Ligne claire and lower Interior lines. **N64** controls three-point texture reconstruction, line count, color depth, fog, dither, horizontal filtering and scan wobble. **Guild classic** has faceted light, mineral seams, moss and painted water. **Pulse** maps moving color bands to world positions. Change their speed, wavelength, fold and spiral arms. All modes share Material finish.

**World → Surface** also changes the bounce and slide of an object hitting a ledge. The eight newer surfaces are shown here under fixed lighting.

![Opal, copper, marble, jade, ametrine, lava rock, clay and slate under identical lighting](renders/Surfaces.webp)

For a block landscape, choose **Voxel**, then **World → Surface → Sand**. **Dune Builder** pairs these with pyramids and palms.

Open **Render → Lens & bokeh** to change the sensor width, field of view, f-number, focus distance and aperture effect. Shape out-of-focus highlights with blade count, iris rotation, roundness and stretch. Try a slow focus sweep with foreground leaves. Under **Render → Demoscene**, choose Tunnel, Kaleidoscope, Copper bars or Liquid glass. For stronger image damage, try the **Glitch lab** category.

Use **Render** to stack these stages. Color and display effects stay out of the physics solver.

1. **Film stock & grain** combines exposure gain `2^EV × ISO/100` with bloom, halation, a stock-inspired color curve, contrast and moving grain. Choose Kodak Portra 400 or Gold 200, Fujifilm Velvia 50, CineStill 800T or Ilford HP5 Plus. These are artistic approximations. ISO is independent of the stock name. Double ISO and subtract one EV to keep the same exposure with stronger grain.
2. **Filter** starts at None. JPEG quantizes brightness and shares color within blocks. GIF reduces RGB to 3, 3 and 2 bits with ordered dithering. BBS ANSI picks a glyph by brightness and a terminal color per cell. Interlaced alternates scanlines. CRT adds a phosphor mask, Game Boy uses four greens, VHS adds noise and channel bleed, and Halftone varies ink dot size. DOS uses a sixteen-color palette. VGA approximates a 320 × 200 raster with a color cube and a gray ramp. These simulate appearances. Captures stay PNG.
3. **Glitch & bash** distorts the sampled image with horizontal tears, channel separation and block substitution before the final format treatment. Bash changes the seed. Set speed to zero to hold a pattern, or corruption to zero to bypass it.
4. **HDR** requests a half-float canvas with extended tone mapping when a high-dynamic-range display and compatible WebGPU browser are available. Headroom sets the highlight ceiling. Incompatible setups stay SDR and show a message. PNG capture always uses the SDR transform.
5. **Interface glass** adjusts the windows independently of the image. Try Aero glass or choose the tint, accent, saturation, opacity, blur, sheen, rim light and corners. The JSON and embedded scene include the interface theme, custom values and LFO routes. Captures omit the interface.

## Try this first

1. Select **Splash**, flick upward across the pool, and press **B** while the droplets are airborne. The camera centers on the highest droplet and begins a slow orbit. Scroll to fly closer.
2. Select **Orbit** and drag to take over the camera. Press **.** to advance 1/120 second at a time. **R** returns to the wide shot and **Space** resumes the simulation.
3. Select **Skip** and drag from the near edge toward the falls. Open **Live math** to watch the bounce count. Increase stone spin or switch to honey and repeat.
4. In **Fluid → Stones & balls**, select a rubber ball. Use **Float** to drop or flick it. Skip a stone toward the ball, then change gravity and try again. The same gravity drives both objects.
5. Select **Ember Grotto**, choose **Stick** and click **Toss into fire**. Let the heat rise, click **Pull out**, then **Quench**. You can also drag a hot stick over the water and release it. Resume time if paused. **World → Campfire & steam** controls the flame, its light and the steam.
6. In **Render**, choose **4K** and **Ultra**. Press **C** to save a clean PNG. **H** hides the interface. A minimum of 3840 pixels on the longest axis requires a device that supports a texture that large.

![Lunar Falls, pyramids, a cave hearth and four stacks above the spillway](renders/Landmarks.webp)

## Throw, pour and skip

- The arrow beside **Pour** opens a nozzle panel. Try Lotus with **Continuous pour**. Drag the source, switch to Orbit and watch from the side. Adjust tilt, heading, jets, spread, radius, breakup, height, speed, spin and pulse. **Stop pour** shuts off a latched jet.
- The arrow beside **Float** opens **Objects**. Pick a door, crate, basketball, tennis ball, beach ball or material. Click to release or flick to throw. Gravity and liquid density affect the entire scene. Boxes use approximate contact bounds.
- **Fluid → Rock skipping** has five throw recipes. Still pond launches a single low stone on a timer. Try Counterpoint for crossing paths, then Prism storm for shifting rings. Adjust the interval, timing jitter, grouping, arc, spread and glow. Pause also stops the schedule.

![Prism storm throwing luminous rings across the pool beside a Fractal Fever view](renders/Remix.webp)

## Shape a scene

| Find it in | Try this |
| --- | --- |
| Fluid → Upstream river | Enable the river and select **River view**. Adjust channel width, depth, speed, length, meander and rapids. When disabled, the flow slider alone sets discharge. |
| Fluid → Spray & droplets | Choose fine and coarse radii in millimeters. Increasing the radius exponent favors smaller drops. |
| Fluid → Hydrodynamics | Adjust turbulence, plunge, chop, foam life, current and damping. Use **Oil & glue** to tune interference colors, stretch and trapped bubbles. |
| World → Skybox | Choose the landscape sky, six photographic panoramas, Aurora or Deep space. Adjust rotation, height, brightness and drift under **Horizon**. |
| World → Rock formations | Vary height, width, tilt and strata. Use **Landmarks** for pyramid tiers, chimney height, window lighting and cave height. |
| World → Palm trees / Alien flora | Shape palms or add luminous mushrooms, tendrils and drifting spores. |
| World → Macaw flock | Choose Lo-fi, Hi-fi or Ultra hi-fi geometry and set flight speed, wings, spacing and feather glow. |
| World → Campfire & steam | Choose an open bank, rock shelter or deep cave. Change convection speed, spark drag, coal glow, light, curl and smoke lift. |
| World → Key light / Fill light / Rim light | Raise power, position each source in three dimensions and aim its beam. Try a low angle across wet stone. Change reflected moonlight, planet light and starlight under **Celestial light**. |
| Fluid → Liquid | **White Ribbon** uses **Elmer’s Glue**, a pearly, viscous material with long strands. Tune surface tension, viscosity, flow and fluidity independently. |
| Fluid → Lip & envelope | Set envelope depth to 100% and reduce sustain to create bursts. Adjust lip width, projection and breakup. Use **Spray & droplets** for size, stretch and shape variation. |
| World → Vegetation & hemp | Switch to **Silver Meadow** for windblown grass, then vary shrub density, hemp height, leaf spread, autumn color and wind sway. |
| World → Weather & storms | Try **Jade Monsoon**, switch the weather to hail or snow, adjust side drift and particle size, then use **Ice waterfall** to freeze the curtain. Some storm presets use flashes. Set Lightning to 0% to disable them. |
| World → Space | Try **Infinite Fold**, **Saddle of Stars** and **Mercury Loop**. Change curvature and use Live math to tune the spatial modulation. |
| Render → Texture mode | Choose Retro, Medieval, Film, Photorealistic or Ultra photorealistic. Texture mode and wave mesh detail are independent. |
| Render → Camera & motion | Choose Drift, Crane, Dolly or Orbit, then adjust easing, speed, lens blur, focus, field of view, roll and cinematic bars. Use Manual to stop the path. |
| Live math → Waves → Tune waves | Change wave number, phase, harmonics, modulation, damping and travel. The plot shows four directional swells. The grid separately simulates the impact waves. |
| Motion → Wind & gusts | Set the wind bearing, gust period, bending and leaf flutter. Use Leaf shower to vary the shape, movement and color of drifting leaves. |
| Fluid → Pool & shoreline | Change the span, bank spacing and depth. Tune reflections, clarity, current, foam and caustics. |
| Fluid → Boiling & mud | Click Bring to boil. Adjust bubble size, vent distribution, kick and vapor. Cooling to the boiling point or fully freezing the cascade stops the vents. |
| World → Planets & moons | Raise a body's angular radius from zero and adjust its position, surface, phase and orbit. |
| World → Lightning | Choose Forked, Chain, Sheet, Florida or Crawler. Increase Lightning to see strikes and tune afterglow, position and branching. |

## Save and remix

Press **X** to randomize. Coherent starts with a preset and varies nearby values. All random can mix every setting. Tilt biases the result and shape controls how far samples fall from the center. Resolution, quality and diagnostic views require a separate opt-in under All random.

**J → Copy URL** compresses a patch against the named preset and encodes it as Base64url in the fragment. It includes camera and scene clocks, custom colors, LFOs, envelopes and settings. Links depend on the corresponding preset remaining available. Edited scenes may have longer URLs. Use JSON or an original PNG to preserve active objects and the stick.

Press **J** to view, copy, edit or save a scene as JSON. Press **C** to export a clean PNG with that scene in the EXIF ImageDescription field. To restore a scene, press **J → Open PNG / JSON → Apply**, or paste JSON and apply. Keep the original PNG since image optimizers and sharing services can strip metadata. The file records the settings, camera, playback clock, interactive bodies and stick. The computed wave grid, pending input, particle generator state and transient wet marks restart. An imported scene can change resolution. You can edit that value before applying it.

## Controls

| Control | Action |
| --- | --- |
| 1–6 | Orbit, Pour, Splash, Skip, Float, Stick |
| Click or drag | Use the selected tool. Hold Pour for a continuous stream |
| Alt + drag or middle drag | Orbit with any tool selected |
| Shift + drag or right drag | Pan |
| Wheel or pinch | Zoom |
| WASD, Q / E, Shift | Fly, descend / ascend, boost |
| I | Turn the view upside down |
| X / J | Randomizer / scene JSON |
| Space / period | Play or pause / one physics tick |
| B / R | Freeze and orbit / recenter |
| [ / ] | Previous / next preset |
| P | Toggle the pixel and surface probe |
| M / H / C | Live math / toggle controls / save a PNG |
| ? / Escape | Open / close shortcuts |

Hover or keyboard-focus an inspector control for a short explanation. On narrow screens, tap the Cascade symbol for randomization, scene files, inversion, camera, sound, fullscreen and visibility controls. Tap **Simulation** to open the inspector. To change material properties independently, select a liquid first and then adjust the sliders.

## Startup and frame budget

A Chrome test with a cold local profile, SwiftShader and a 384 × 216 drawing surface recorded the following single-run samples. The browser requested all layers from the local server. The startup counter totals encoded response bytes for requests initiated before the first canvas submission.

| Measurement | Earlier single bundle | Streamed build |
| --- | ---: | ---: |
| Initial request bytes | 16,519,881 | 3,347,217 |
| First contentful paint | 744 ms | 216 ms |
| First canvas submission | 2,729 ms | 1,126 ms |
| First submitted GPU work complete | 12,100 ms | 10,513 ms |
| CPU image readbacks during startup | 276 | 0 |

The first visible content is a preview. The first 12 full-size layers finished streaming at 77.3 s on this software adapter. This measures startup on one machine. It does not predict frame rate on a desktop graphics card.

Shutter history requires one additional 8-byte-per-pixel texture, around 63 MiB at 4K and 1 GiB at 16K. The caustic map is twice the wave grid size along each axis. Activating the time lens draws the primary spray twice. All three effects start off. The **Off** recipe releases the extra targets on the next rendered frame.


| Detail | Wave grid | Ribbon divisions per side | Procedural spray instances | Planar reflection |
| --- | ---: | ---: | ---: | --- |
| Low | 128² | 44 | 2,600 | One third per axis |
| High | 256² | 88 | 8,500 | Half per axis |
| Ultra | 512² | 152 | 24,000 | Full to 4499 px wide, then half per axis |

The app requests a high-performance adapter. Auto uses the device pixel ratio, except on Low where it caps the long edge at 1100 pixels. Under sustained load Auto can scale down to 60% of its starting dimensions and recovers gradually. Fixed resolutions and captures bypass this adjustment. A live morph uses a second renderer with an incoming image capped at 1920 pixels on its long edge until the handoff. High is the normal starting point. Fallback software adapters start on Low. Changing mesh detail rebuilds the wave field. User interaction supports up to 4,096 additional bodies.

Resolution is independent of mesh detail. At 16∶9, 4K, 8K and 16K request 3840 × 2160, 7680 × 4320 and 15360 × 8640. Other aspect ratios preserve framing. The actual dimensions are shown at lower left. The device texture limit clamps the selected size. Memory and browser canvas limits still apply. At 16K, two half-float buffers and one 32-bit depth buffer alone require about 2.47 GiB. If the device runs out of memory, reload to return to Auto. Start at 4K and increase the resolution while watching the live frame rate.

## Extending Cascade

A new prop starts in [the prop registry](src/gpu/props.ts). Give it an id, WGSL vertex and fragment entry points, an instance-count function and either a static vertex count or a mesh generator keyed by quality. Macaws use a generated mesh. The grove and bats use procedural vertices. Mark blended draws as transparent and order them after opaque geometry. The registry caches each generated mesh until disposal.

For a slider, add its default and range to [settings](src/sim/settings.ts), give it a [tooltip](src/ui/advice.ts), then use the reusable [SettingsPanel](src/ui/fields.ts) in the inspector. [Texture studio](src/ui/texture.ts) is a small example. The [texture definitions](src/sim/textures.ts) generate slider bounds, initial values and help from one table. New parameters still need a simulation or shader consumer and a test. Keep the order of packed shader uniforms synchronized with [Globals](src/gpu/common.wgsl).

## Implementation

- Three.js supplies cameras, projection and inverse transforms, pointer picking, vectors, and the polyhedra that form the gorge. The renderer in [src/gpu](src/gpu) sends these directly through native WebGPU pipelines and WGSL.
- [Simulation](src/sim/dynamics.ts) integrates interactive bodies at a fixed 120 Hz. Height samples from [the triangulated bed](src/sim/terrain.ts) drive collisions and feed the GPU boundary conditions. Drops add impulses and wet marks. A spatial hash finds neighboring stones and balls, and contact impulses use density, radius and restitution. The physics clock is independent of the camera clock.
- [The compute kernel](src/gpu/waves.wgsl) advances height, vertical velocity, foam and moisture on two alternating grids. The interior approximates ηₜₜ = c²∇²η − γηₜ plus a short-range dispersive correction and localized forcing. The solver substeps until cΔt/Δx ≤ 0.6. The Klein bottle identifies the horizontal edges and reverses the tangent coordinate at the vertical seam.
- [Falling sheets](src/gpu/falls.wgsl) use a flight-time parameter, gravity, seeded turbulence and advected noise. The pool combines computed gradients, directional waves and fine normal perturbations. [Refraction](src/gpu/pool.wgsl) follows Snell's law, marches against scene depth and attenuates each channel using exp(−σd). Droplets use two analytical sphere interfaces. Rays outside the view have limited scene information.
- Photographic modes use local 2K color, normal and packed material maps from [Mossy Rock by Rob Tuytel](https://polyhaven.com/a/mossy_rock) (CC0), sampled on three axes. Ultra adds a second scale of surface detail. Scans of [rock faces](https://polyhaven.com/a/rock_face_02), [mossy boulders](https://polyhaven.com/a/rock_moss_set_01), [ferns](https://polyhaven.com/a/fern_02) and shrubs are instanced in the gorge. The sky uses a [forest panorama](https://polyhaven.com/a/forest_slope). See [asset credits](public/THIRD-PARTY-NOTICES.txt).
- Earth combines [daylight imagery](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) with [night lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). Other textures include NASA’s [Blue Marble](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/), the NASA/ESA [Hubble Jupiter map](https://science.nasa.gov/asset/hubble/jupiter-global-map-2019/) and a [Solar System Scope Mars texture](https://www.solarsystemscope.com/textures/) based on NASA data. The maps and sky panoramas are compressed and resampled for the browser. [Full credits and licenses](public/THIRD-PARTY-NOTICES.txt).
- [Thermal and optical models](src/sim/environment.ts) estimate ice growth with a one-phase Stefan approximation and spark motion with gravity and drag. The pool uses a height field. The renderer approximates reflections and refraction with planar and screen-space passes. The highest texture setting still combines scans with procedural geometry, materials and particles.
- [Parameters and presets](src/sim/settings.ts) define the units, ranges, material defaults and initial states. [Lit elements](src/ui) expose them to the inspector. Settings and captures stay local.

## Verification

```sh
npm run check
npm test
npm run build
npm run test:browser
```

To measure startup, run `npm run play -- --test --startup`. To exercise the three optical effects, object menu and GPU readback, run `npm run play -- --test --optics`. For a focused browser run, append `-- --interface` for the Lit controls alone, `-- --library` for the animated previews and live math, `-- --compact` for the full interaction run with smaller software-rendered frames, `-- --controls` for the interaction tools and responsive layouts, or `-- --tour` for the slideshow. The component suite visits every inspector section, checks the labels and values on 341 sliders, and checks the 319 eligible modulation targets. It also checks tooltips, scene actions, tour editing, JSON imports and layout at narrow screen widths.

The browser test requires a locally installed Google Chrome. It launches an isolated headless profile with SwiftShader, tests the built application, and saves desktop and mobile screenshots in `.cache/`. Software Vulkan can take several minutes. The app itself doesn't require a running Node process after a production build.
