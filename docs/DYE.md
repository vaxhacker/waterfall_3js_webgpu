# Dye and flow prints

Open [Before the Plunge](https://thewaterfall.co/#p=1p0cm88) and choose **Apps › Chroma Flow › Kingfisher**. Watch the blue, amber and turquoise cross the lip together. At the foot of the fall the outer threads can travel in different directions.

![Three colors crossing a mossy river, pouring over the lip and turning in the pool](dye/travel.webp)

![Chroma Flow with three pigments, a live pulse and controls for each pigment](studio/chroma-20.webp)

The crosshair marks the source. Drag it in the trace or use **Pick source** in the scene. **Study** means the trace is an example. **Live** shows the simulation’s current pigment rows. **Hold print** freezes those rows.

## Dye a Liminal river

In **Fluorescent Headwaters**, open **Apps → Chroma Flow**. The channel above the readout should say **Liminal corridor**. Press **Dye this river** to enable the current pigments and release a pulse. **Dose now** adds another. A paused scene holds the first drop until you press Space.

**No upstream river** means the falls get water directly. A Liminal room alone can still have a waterfall and a pool. Chroma Flow injects dye into an upstream channel. In **Explorer → World**, turn on **River** and choose **Liminal corridor** under **Channel**. You can keep the current room, pool and entrance.

If the roof blocks **Pick source**, move the crosshair in Chroma Flow instead. **Study** shows sample colors. **Live** follows the dye in your scene.

## Follow one pulse

1. In **Chroma Flow** set **Dye feed** to **Manual** and choose **Clear dye**. To see the channel from above, open **Apps › GR1PH4ND** and choose **River view**. The shot leaves the river and lens settings alone.
2. Pause with Space. Choose **Pick source** and click on the upper river. You can also aim with the arrow keys and press Enter. A drop appears at the picked point. Escape cancels the pick.
3. Resume with Space. The rest of the dose enters the current over **Pulse duration**. Press **Dose now** to repeat it. **Source upstream** measures from the lip to the head of the river. **Source across** measures from the center out to either bank.
4. For a second way to start, press P and pin a point on the upper river. Choose **Drop dye here**. This starts Manual when dye is off and preserves an active feed.

A point on the cliff, airborne sheet or pool cannot supply the upstream nozzle. For a stationary source, set **Source sweep** to zero. For folds, raise it and shorten **Sweep period**. **Pigment separation** moves A and C apart around B.

| To try | Start with |
| --- | --- |
| A continuous line through a bend | **Kingfisher**. Raise **Dye width** toward 1 m and reduce **Dye mixing** to follow the individual threads. |
| Separate warm arrivals | **Madder**. Look for a new red and gold pulse every 1.56 seconds. Move the source toward a bank and compare its travel time with the center. |
| An overhead print | **Porcelain**. Give the first threads a few seconds to reach the pool. Choose **Print view** and hold an interesting fold. |

The three recipes enable the river and replace the dye controls. They keep the existing water and camera settings. Switching recipes also recolors pigment already in the water. **Clear dye** empties the trace and restarts the source clock. An automatic feed resumes on the next step. **Undo clear** restores the last cleared field and its clocks once. Turning **Dye tracers** off hides and retains the field.

## Start with a river full of ink

Open [Carmine Returns](https://thewaterfall.co/#p=cblhfl). In **Chroma Flow**, set **Source › Dye lead-in** between zero and eight seconds. **Fill now** replaces the current trace. **Undo clear** brings the previous one back.

The lead-in runs a short private copy of the transport clock. Waterfall time, camera and percussion stay put. It works for **Pulse** and **Continuous** feeds, including a held opening. Old arrivals stay silent and the first live pulse can still trigger a key. Clearing a print and saving the empty scene will keep the river clear on restore. For the full instrument see [Living Score](LIVING-SCORE.md).

## Roll it up where it lands

Open **Ribbon Candy, Still Warm** and choose **Apps › Chroma Flow › Eddies**. Thick colors crumple where they land. Small curls start at the foot of each cord and travel out, and larger ones roll along the edges of the dye across the pool. In other scenes **Landing eddies** is at zero. Turn it up to try them on any landed dye.

| Group | Sliders |
| --- | --- |
| Overall | **Landing eddies** sets the whole effect. **Winding** makes soft hooks or tight spirals. **Wind-up distance** controls how quickly the travelling curls tighten. The first tight curls stay at the point of contact. **Crisp borders** keeps the pigments apart, on the falls too, and works without the eddies. |
| At the splash | **Splash eddies** sets how many. **Splash size**, **Splash throw** and **Splash reach** set how large they are, how far they shoot out and how far they last. **Mushroom pairs** sends them out in twos that turn against each other and carry dye between them. |
| Across the pool | **Pool eddies**, **Eddy size** and **Eddy reach** do the same for the ones that ride the current. **Folds** sets how many between two colors fold over instead of curling. **Foot swing** lands new dye where each swinging syrup cord touches. It has no effect on water. |

For a bolder splash, start with **Splash size** and **Splash throw**. **Hold print** keeps every eddy still, and you can still change their sliders. The exception is **Foot swing**, which moves new dye only. Edited scenes and tours saved before the eddies existed open without them.

The [water shader](../packages/waterfall-core/src/gpu/dye.wgsl) carries the last strip of incoming dye into the tight curls at the foot of a continuous stream. Farther out, the folds follow the landed dye and soften as it mixes. The shader draws these small rolls while the pool current carries both dye and foam. [The list](../packages/waterfall-core/src/sim/dye-eddies.ts) holds up to 240 for the pool and 240 for the splash.

## Make a print

![An overhead marbled print with blue, ochre and ivory bands folded into a spiral](dye/porcelain.webp)

Choose **Hold print** to stop the pigment, its feed and decay while the rest of the scene moves. You can still edit the swatches, **Dye opacity**, **Marble veins** and **Paper finish**. A higher paper setting replaces reflections with a warm matte ground. Set **Marble veins** to zero to see smooth concentration changes.

**Apps › GR1PH4ND › Print view** aims the manual camera down at the pool from 2.8 m. For sharp detail across the frame, set **Lens blur** to zero in **Apps › LENS**. Zoom or move the camera to crop. Rocks, leaves, mist and spray remain part of the scene. Use Space to freeze the whole picture. **Photo** opens the existing studio. Choose a 3840 px long edge and **Frozen** shutter for a 4K still. Reopen the exported PNG to recover its scene, pigments and clock. Scene JSON and scene links retain the active field too. Use JSON if a large scene exceeds the link budget.

Both pictures are native 1152 × 648 WebGPU views at High quality. To try the first framing, use Kingfisher with **Dye width** 0.94 m, **Dye dose** 1.26×, **Source sweep** 21%, **Sweep period** 3.7 s and **Dye opacity** 92%. The manual camera looks at (−0.72, 3, −2.15) from 15.5 m, with 17° yaw and 48° pitch.

For the print, start with [Hidden Sanctuary](https://thewaterfall.co/#p=cwmo43) and Porcelain. Set **Fluid › Whirlpool** to X −0.5 m, Z 2.1 m, **Core radius** 1.42 m, **Swirl speed** −3.64 m/s, **Inward pull** 0.06 m/s and **Funnel depth** 0.04×. Use **Print view**, **Dye eddies** 33% and **Paper finish** 100%. Turn off **Ambient occlusion** and set **Spray**, **Mist density** and **Drifting leaves** to zero. Clear the dye and look for a print around 7.8 seconds later.

## Color and sound

- Click any pigment swatch, or open **Pigments** for hue, saturation and lightness. **Probe A**, **Probe B** and **Probe C** sample a single color. Drag a line to take A, B and C from the start, middle and end of that line. Probe uses the selected Display or Scene source and sample area.
- On **Pigments**, **Use K0LORS palette** copies the first, middle and last active palette colors into A, B and C. Changing the pigments later leaves that palette intact.
- Map a beat to **Dye dose** or a slow oscillator to **Source across**. For the return path, choose the **Pigment** scene signal to follow arrivals or its trigger to play an accent at a pulse head. The first filament of each dose can fire once, subject to the scene threshold and cooldown. These signals use simulation time and need no microphone. Hold, bypass and solid ice silence the pickup.

## Travel and mixing

**Dye dose** sets the concentration of each new release. Set it to zero to watch the last release clear. A manual pulse over an open feed adds another dose up to 3×. A **Pulse duration** as long as **Pulse interval** keeps the source open.

**Dye mixing** spreads the filaments and dilutes their centers. **Dye half-life** controls additional fading in seconds. **Dye eddies** stirs the edges, with finer folds carried by the local river, jet and pool clocks. For a travel check, set mixing, eddies and sweep to zero. Put a Manual source 2 m up a straight channel with an independent speed of 2 m/s. The center crosses the crest after one second. The remaining trip takes one sheet flight time at **Fall direction** 1. Check the straight-river estimate in Equations. Bends and bank drag add time.

The [transport model](../packages/waterfall-core/src/sim/dye-flow.ts) advances three material lines on the 120 Hz physics clock. It uses the [channel's station speed](../packages/waterfall-core/src/sim/channel.ts), then normalized flight time on the falling mesh. A reversed linked current can carry airborne dye back over the lip. Opposed independent currents meet at the brink. Landed pigment follows the [pool current](../packages/waterfall-core/src/sim/dye-current.ts), including the curved landing band, bubble drift, foam eddies and whirlpool. Dry terrain blocks the drift. A fully frozen scene stops transport.

For mixing fraction f, the diffusion coefficient is D = 0.018 × f² m²/s. In one step Δt, the squared radius grows by 2 D Δt. Concentration scales by the old-to-new radius ratio and by 2^(−Δt / half-life). This is a surface tracer. It models the visible current and does not feed pigment mass back into the pressure solver.

The [GPU field](../packages/waterfall-core/src/gpu/dye-atlas.ts) stores the three concentrations and a source-phase moment. The [water shader](../packages/waterfall-core/src/gpu/dye.wgsl) traces equal-concentration contours through the folds. The field uses at most 320 sections, with a taper at the oldest end. Fast continuous feed keeps about 13 seconds of history. Slow reaches sample less often. Sections below the concentration threshold disappear. A narrow filament can soften at Low quality. Held fields skip deposition until the geometry or detail level changes. The image allocation ranges from 1.69 MiB at Low to 12 MiB at Ultra, with 27 MiB for Photo. Switching off releases it.

Run `node tests/dye-eddies.test.mjs` for the eddies. Run `node tests/dye.test.mjs` for repeatable travel, reverse, pause, diffusion, manual dose, undo, palette, detector, share, PNG, A/B, battery and 4K command checks.
