# Dye and flow prints

Open [Before the Plunge](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1p0cm88) and choose **Fluid › Dye & flow prints › Kingfisher**. Watch the blue, amber and turquoise cross the lip together. At the foot of the fall the outer threads can travel in different directions.

![Three colors crossing a mossy river, pouring over the lip and turning in the pool](dye/travel.webp)

## Follow one pulse

1. Choose **River view** to open the channel and frame it from above. Set **Dye feed** to **Manual** and choose **Clear dye**.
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

Open [Carmine Returns](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cblhfl). Set **Source & timing › Dye lead-in** between zero and eight seconds. **Fill now** replaces the current trace. **Undo clear** brings the previous one back.

The lead-in runs a short private copy of the transport clock. Waterfall time, camera and percussion stay put. It works for **Pulse** and **Continuous** feeds, including a held opening. Old arrivals stay silent and the first live pulse can still trigger a key. Clearing a print and saving the empty scene will keep the river clear on restore. For the full instrument see [Living Score](LIVING-SCORE.md).

## Make a print

![An overhead marbled print with blue, ochre and ivory bands folded into a spiral](dye/porcelain.webp)

Choose **Hold print** to stop the pigment, its feed and decay while the rest of the scene moves. You can still edit the swatches, **Dye opacity**, **Marble veins** and **Paper finish**. A higher paper setting replaces reflections with a warm matte ground. Set **Marble veins** to zero to see smooth concentration changes.

**Print view** aims the manual camera down at the pool from 2.8 m, focuses there and sets **Lens blur** to zero. Zoom or move the camera to crop. Rocks, leaves, mist and spray remain part of the scene. Use Space to freeze the whole picture. **Photo** opens the existing studio. Choose a 3840 px long edge and **Frozen** shutter for a 4K still. Reopen the exported PNG to recover its scene, pigments and clock. Scene JSON and scene links retain the active field too. Use JSON if a large scene exceeds the link budget.

Both pictures are native 1152 × 648 WebGPU views at High quality. To try the first framing, use Kingfisher with **Dye width** 0.94 m, **Dye dose** 1.26×, **Source sweep** 21%, **Sweep period** 3.7 s and **Dye opacity** 92%. The manual camera looks at (−0.72, 3, −2.15) from 15.5 m, with 17° yaw and 48° pitch.

For the print, start with [Hidden Sanctuary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43) and Porcelain. Set **Fluid › Whirlpool** to X −0.5 m, Z 2.1 m, **Core radius** 1.42 m, **Swirl speed** −3.64 m/s, **Inward pull** 0.06 m/s and **Funnel depth** 0.04×. Use **Print view**, **Dye eddies** 33% and **Paper finish** 100%. Turn off **Ambient occlusion** and set **Spray**, **Mist density** and **Drifting leaves** to zero. Clear the dye and look for a print around 7.8 seconds later.

## Color and sound

- Click any pigment swatch, or open **Pigment colors** for hue, saturation and lightness. **Probe A**, **Probe B** and **Probe C** sample a single color. Drag a line to take A, B and C from the start, middle and end of that line. Probe uses the selected Display or Scene source and sample area.
- **Color & zones › Send to Color** installs a five-stop ramp with linear-light midpoints between the pigments. **Keep sends** preserves the zone assignments. Picking a single zone replaces the palette sends. Undo that transfer in Color. **Use Color palette** imports the outer and middle active stops into the pigments.
- **Mask dyed** and **Mask clear** set **Dye opacity** and **Paper finish** to zero and use the trace as a stencil. Try changing the brightness of **Pool & river** or **Waterfall** in Color. A positive **Dye mask** favors stained water. A negative value favors the clear water. Zero removes this stencil. Raise **Dye opacity** to see the pigments again. The stencil multiplies Color's height, wetness and speed selection on these water surfaces. Probe and effect sends keep all seven material weights.
- Map a beat to **Dye dose** or a slow oscillator to **Source across**. For the return path, choose the **Pigment** scene signal to follow arrivals or its trigger to play an accent at a pulse head. The first filament of each dose can fire once, subject to the scene threshold and cooldown. These signals use simulation time and need no microphone. Hold, bypass and solid ice silence the pickup.

## Travel and mixing

**Dye dose** sets the concentration of each new release. Set it to zero to watch the last release clear. A manual pulse over an open feed adds another dose up to 3×. A **Pulse duration** as long as **Pulse interval** keeps the source open.

**Dye mixing** spreads the filaments and dilutes their centers. **Dye half-life** controls additional fading in seconds. **Dye eddies** stirs the edges, with finer folds carried by the local river, jet and pool clocks. For a travel check, set mixing, eddies and sweep to zero. Put a Manual source 2 m up a straight channel with an independent speed of 2 m/s. The center crosses the crest after one second. The remaining trip takes one sheet flight time at **Fall direction** 1. Check the straight-river estimate in Equations. Bends and bank drag add time.

The [transport model](../src/sim/dye-flow.ts) advances three material lines on the 120 Hz physics clock. It uses the [channel's station speed](../src/sim/channel.ts), then normalized flight time on the falling mesh. A reversed linked current can carry airborne dye back over the lip. Opposed independent currents meet at the brink. Landed pigment follows the [pool current](../src/sim/dye-current.ts), including the curved landing band, bubble drift, foam eddies and whirlpool. Dry terrain blocks the drift. A fully frozen scene stops transport.

For mixing fraction f, the diffusion coefficient is D = 0.018 × f² m²/s. In one step Δt, the squared radius grows by 2 D Δt. Concentration scales by the old-to-new radius ratio and by 2^(−Δt / half-life). This is a surface tracer. It models the visible current and does not feed pigment mass back into the pressure solver.

The [GPU field](../src/gpu/dye-atlas.ts) stores the three concentrations and a source-phase moment. The [water shader](../src/gpu/dye.wgsl) traces equal-concentration contours through the folds. The field uses at most 320 sections, with a taper at the oldest end. Fast continuous feed keeps about 13 seconds of history. Slow reaches sample less often. Sections below the concentration threshold disappear. A narrow filament can soften at Low quality. Held fields skip deposition until the geometry or detail level changes. The image allocation ranges from 1.69 MiB at Low to 12 MiB at Ultra, with 27 MiB for Photo. Switching off releases it.

Run `node tests/dye.test.mjs` for repeatable travel, reverse, pause, diffusion, manual dose, undo, palette, detector, share, PNG, A/B, battery and 4K command checks.
