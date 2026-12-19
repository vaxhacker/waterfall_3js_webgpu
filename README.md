# Cascade

**[Launch Cascade on GitHub Pages](https://vaxhacker.github.io/waterfall_3js_webgpu/)** · [Source on GitHub](https://github.com/vaxhacker/waterfall_3js_webgpu)

A real-time waterfall playground built with strict TypeScript, Three.js, WebGPU and Lit. Start in **Hidden Sanctuary** with the Ultra photorealistic texture mode. The scene chooser has 72 scenes in 12 categories, including a firelit cave, a frozen arch and a pool with a mirrored seam.

[All 72 scenes](renders/Gallery.webp) · [Hidden Sanctuary at 4K](renders/Hidden-Sanctuary-4K.webp) · [Ember Grotto](renders/Ember-Grotto.webp) · [Hidden Sanctuary at 16K](renders/Hidden-Sanctuary-16K.webp) · [Feature checklist](FEATURES.md)

![Hidden Sanctuary in Cascade, with silver grass and autumn leaves around a turquoise plunge pool](public/preview.webp)

## Run

Use a current desktop browser with WebGPU and hardware acceleration enabled. Use Node 20 or newer for development.

```sh
npm ci --ignore-scripts
npm run play
```

Open [Cascade on localhost](http://127.0.0.1:5173/). For an offline build, run `npm run build` and open `dist/index.html` in Chrome. For deployment, serve the contents of `dist` over HTTPS. All assets are local. If WebGPU cannot start, the app shows a static render with a diagnostic.

## Give someone a tour

Open the scene name above the waterfall to browse the wide **Scene library**. Search by title, landscape, liquid or texture mode, or choose a category. Hover a card or focus it with the keyboard for an independent 512 × 288 WebGPU preview on larger screens. Smaller screens use the same gallery with stills rendered from the simulation. Click a card to load it. Escape returns to the waterfall.

The screen icon beside the scene name starts the **slideshow**, which is off on startup. The adjacent arrow opens **Slideshow settings**. Choose a hold time of 1–180 seconds per scene (14 by default). Fade-out and fade-in each add 0–10 seconds. The timer waits while paused or browsing. Settings apply to the current session.

Hover or focus a transition to watch the current and next presets in a separate WebGPU preview. It shortens the hold and compresses long transitions to three seconds. Click to select **Cut**, **Fade**, **Iris**, **Wipe**, **Soft morph** or **Cascade morph**. Soft morph eases the numeric controls together. Cascade morph changes water first, then light and finally the lens. Watch the sliders during a morph. Viscosity, density and ISO interpolate logarithmically. Terrain dimensions and discrete choices switch once between the two phases. Reduced motion starts with Cut.

Press **H** for an unobstructed view. Some presets contain lightning flashes. These are labeled in the menu. Use World → Lightning to lower their intensity or set it to zero.

| Scene | What to watch |
| --- | --- |
| Hidden Sanctuary | Look for light catching the spray between the two banks. Drag to move around the foreground leaves. |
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

Use the **A** and **B** dots next to a live control. A low-frequency oscillator (LFO) slowly moves the slider around its saved position. One oscillator can drive several controls, and both can drive the same one. Try A on flow and B on lip width. In **Simulation → LFO**, choose a waveform and change the rate, phase and depth. Sync uses beats per cycle at the shared tempo. Depth sets a percentage of the slider range. Viscosity uses its logarithmic range. Outputs are summed and limited to each slider's bounds.

The scopes show two cycles centered on the current sample. Pause freezes both signals. Tap a mapping in the LFO panel to detach it and restore the base value. Pool dimensions and bank placement rebuild the terrain, so they and the oscillator controls are manual.

**Live math** opens on a six-reading overview. Its 11 topic tabs hold all 74 readings. Switch with the arrow keys or jump with Home and End. Values use fixed decimal precision and refresh up to eight times per second. Pausing, stepping and manual edits update them immediately. Choose **Waves → Tune waves** to change π and the wave terms. The plot evaluates the four directional swells along the pool's center line. The GPU adds the simulated waves, foam and impact rings separately.

## Compose the image

In **Render → Texture mode**, try **PlayStation** for pixelated textures, vertex snapping and dithered 15-bit color. Set the virtual raster height independently of the output resolution. **Elden Ring** brings weathered gold, low fog and a cool shadow grade to the existing landscape. Both are original style studies. Each has four scenes in **Game worlds**. Under **Interface glass → Text mode**, headings can match the texture, use standard lettering, or take either style independently.

Use **Render** to stack these stages. Color and display effects stay out of the physics solver.

1. **Film stock & grain** combines exposure gain `2^EV × ISO/100` with bloom, halation, a stock-inspired color curve, contrast and moving grain. Choose Kodak Portra 400 or Gold 200, Fujifilm Velvia 50, CineStill 800T or Ilford HP5 Plus. These are artistic approximations. ISO is independent of the stock name. Double ISO and subtract one EV to keep the same exposure with stronger grain.
2. **Filter** starts at None. JPEG quantizes brightness and shares color within blocks. GIF reduces RGB to 3, 3 and 2 bits with ordered dithering. BBS ANSI picks a glyph by brightness and a terminal color per cell. Interlaced alternates scanlines. CRT adds a phosphor mask, Game Boy uses four greens, VHS adds noise and channel bleed, and Halftone varies ink dot size. These simulate appearances. Captures stay PNG.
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

![Ember Grotto, with blue falls and firelight reflecting in the pool](renders/Ember-Grotto.webp)

## Shape a scene

| Find it in | Try this |
| --- | --- |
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
| M / H / C | Live math / toggle controls / save a PNG |
| ? / Escape | Open / close shortcuts |

On narrow screens, tap the Cascade symbol for randomization, scene files, inversion, camera, sound, fullscreen and visibility controls. Tap **Simulation** to open the inspector. To change material properties independently, select a liquid first and then adjust the sliders.

## Graphics budget

| Detail | Wave grid | Ribbon divisions per side | Procedural spray instances | Planar reflection |
| --- | ---: | ---: | ---: | --- |
| Low | 128² | 44 | 2,600 | One third per axis |
| High | 256² | 88 | 8,500 | Half per axis |
| Ultra | 512² | 152 | 24,000 | Full to 4499 px wide, then half per axis |

The app requests a high-performance adapter. Auto uses the device pixel ratio, except on Low where it caps the long edge at 1100 pixels. High is the normal starting point. Fallback software adapters start on Low. Changing mesh detail rebuilds the wave field. User interaction supports up to 4,096 additional bodies.

Resolution is independent of mesh detail. At 16∶9, 4K, 8K and 16K request 3840 × 2160, 7680 × 4320 and 15360 × 8640. Other aspect ratios preserve framing. The actual dimensions are shown at lower left. The device texture limit clamps the selected size. Memory and browser canvas limits still apply. At 16K, two half-float buffers and one 32-bit depth buffer alone require about 2.47 GiB. If the device runs out of memory, reload to return to Auto. Start at 4K and increase the resolution while watching the live frame rate.

## Implementation

- Three.js supplies cameras, projection and inverse transforms, pointer picking, vectors, and the polyhedra that form the gorge. The renderer in [src/gpu](src/gpu) sends these directly through native WebGPU pipelines and WGSL.
- [Simulation](src/sim/dynamics.ts) integrates interactive bodies at a fixed 120 Hz. Height samples from [the triangulated bed](src/sim/terrain.ts) drive collisions and feed the GPU boundary conditions. Drops add impulses and wet marks. A spatial hash finds neighboring stones and balls, and contact impulses use density, radius and restitution. The physics clock is independent of the camera clock.
- [The compute kernel](src/gpu/waves.wgsl) advances height, vertical velocity, foam and moisture on two alternating grids. The interior approximates ηₜₜ = c²∇²η − γηₜ plus a short-range dispersive correction and localized forcing. The solver substeps until cΔt/Δx ≤ 0.6. The Klein bottle identifies the horizontal edges and reverses the tangent coordinate at the vertical seam.
- [Falling sheets](src/gpu/falls.wgsl) use a flight-time parameter, gravity, seeded turbulence and advected noise. The pool combines computed gradients, directional waves and fine normal perturbations. [Refraction](src/gpu/pool.wgsl) follows Snell's law, marches against scene depth and attenuates each channel using exp(−σd). Droplets use two analytical sphere interfaces. Rays outside the view have limited scene information.
- Photographic modes use local 2K color, normal and packed material maps from [Mossy Rock by Rob Tuytel](https://polyhaven.com/a/mossy_rock) (CC0), sampled on three axes. Ultra adds a second scale of surface detail. Scans of [rock faces](https://polyhaven.com/a/rock_face_02), [mossy boulders](https://polyhaven.com/a/rock_moss_set_01), [ferns](https://polyhaven.com/a/fern_02) and shrubs are instanced in the gorge. The sky uses a [forest panorama](https://polyhaven.com/a/forest_slope). See [asset credits](public/THIRD-PARTY-NOTICES.txt).
- [Parameters and presets](src/sim/settings.ts) define the units, ranges, material defaults and initial states. [Lit elements](src/ui) expose them to the inspector. Settings and captures stay local.

## Verification

```sh
npm run check
npm test
npm run build
npm run test:browser
```

For a focused browser run, append `-- --interface` for the Lit controls alone, `-- --library` for the animated previews and live math, `-- --compact` for the full interaction run with smaller software-rendered frames, `-- --controls` for the interaction tools and responsive layouts, or `-- --tour` for the slideshow. The component suite visits every inspector section, checks the labels and values on 223 sliders, and checks the 210 eligible modulation targets.

The browser test requires a locally installed Google Chrome. It launches an isolated headless profile with SwiftShader, tests the built application, and saves desktop and mobile screenshots in `.cache/`. Software Vulkan can take several minutes. The app itself doesn't require a running Node process after a production build.
