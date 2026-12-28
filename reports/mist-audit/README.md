# Which cloud is at the bend?

WaterfallSim 1.19.0 · main a24b9edfb · 27 December 2026, Pacific time

**Put Mist & Fog in DRYFT → Motion → Sources first.** Let Weather and Waterfall Designer open that same view. Give it a side view of the falls and a plan view of the ground bank. The useful new action is “Hide everything born at the pool while I watch the lip.” Preserve all existing settings, presets and routes.

The [earlier study](science.md) compares one and two windows. Investigating the existing windows revealed a shared particle editor with a Sources page, fog placement, an impact editor and a jump to scene wind. A new window would need to explain those layers in addition to the ones it owned. Two new apps would make tracing a cloud harder still.

## Try the evidence

Open [sources.html](sources.html) locally from the checkout. It works offline and leaves the simulator alone. Try four scenes.

| Scene | What to look for |
|---|---|
| Niagara · Horseshoe Falls | DRYFT estimates 116 billows aloft. The active Real falls plume gives those ordinary billows zero opacity. The plume can still fill the image. |
| Angel Falls | The saved scene enables 82 impact billows and 42 independent ground wisps. Move the wind control in the study, then reverse it. Compare the two steady displacement estimates. |
| Reservoir of Air | Flow is zero. The city outlets can supply all 164 impact billows. A Waterfall status of Flowing would send someone to the wrong place. |
| Inside the Plume | Rising plume is 0.85×, Shed mist 0.7× and DRYFT impact count zero. This scene demonstrates why an empty particle meter can accompany a visible cloud. |

Use the directory to look up “Mist drift” and “Mist opacity”. Its rows show the usual jump, a catalog location and the setting key. The wind experiment compares formulas for two hypothetical puffs at equal age. It does not run the scene. The [wind and blowback study](../fog-and-mist.html) illustrates a proposed wind history and return path. That illustration supplies no measurements for this audit.

### Is the cloud at the bend coming from the pool?

The two images show the same paused instant in the **illustrative** Blowback model. Violet marks spray released at impact. Hiding that layer reveals the edge of the sheet while water continues to arrive at the pool. The percentages refer to the model’s weighted spray within 1.4 m of the bend.

| All sources shown | Pool spray hidden |
|---|---|
| ![Violet spray reaches the bend](images/pool-1280.jpg) | ![The bend after hiding the pool contribution](images/hidden-1280.jpg) |

[Phone with spray](images/pool-390.jpg) · [Phone without pool spray](images/hidden-390.jpg) · [Source viewer on desktop](images/sources-1280.jpg) · [Source viewer on phone](images/sources-390.jpg)

## What four independent reviews found

| Question | Finding | Keep the edit here |
|---|---|---|
| What does Weather already do? | Weather is the shortcut for Local Forecast. It owns crosswind, gusts, weather cycles, Mist density, Mist drift and Atmosphere. Air temperature is also exposed there, with Icicle owning its search result. | Local Forecast for scene weather. Display saved and live values together. |
| What already edits mist and fog together? | DRYFT has a bank editor, a separate impact layer, particle wind, a meter, a preview and links to source controls. Its meter estimates the particle population before some drawing effects. | DRYFT for particle controls and the proposed guide. |
| Where does spray form? | The sheet can already shed beads near the bend. Rock wakes, foam, detached beads, an aimed nozzle, falling mist, impact puffs and a rising volume have distinct causes. | Waterfall Designer for lip geometry and nozzle. Splash and Droplets for spray. WHITEWATER for rebound. Fluid → Real falls → Mist for the volume. |
| Where does navigation go wrong? | Search can point to the rainbow first for “mist drift”. Two Mist opacity controls have different effects. Searching “crest mist” finds nothing. | Clarify labels, preserve keys and show the actual destination. Add shortcuts to the shared guide. |

Other sources include the aimed fan and fog nozzle under Motion, steam, boiling falls, city outlets, forest fog, ground haze and light scattering. A switch for all of them together would be a poor diagnostic. The four appendices give paths and line references.

## The Niagara result

Of 519 authored presets, 110 enable impact particles under the source rules and 70 enable ground fog. **29 enable both.** Nine request photographic mist. Eight of those also enable impact particles. In all eight the recording renderer passed a plume value of at least 0.30 to the shader after preparation. None of those eight has an active city outlet. These are counts of presets, with no inference about how often people use them.

| Tested preset | Rising plume | Impact instances submitted | DRYFT estimate aloft | Ordinary opacity multiplier |
|---|---:|---:|---:|---:|
| Niagara · Horseshoe Falls | 0.45 | 116 | 116 | 0 |
| Victoria Falls | 0.60 | 136 | 127 | 0 |
| Skógafoss | 0.80 | 45 | 45 | 0 |
| Dettifoss | 0.90 | 126 | 125 | 0 |
| Tahquamenon Falls | 0.50 | 45 | 45 | 0 |
| Straight Down the Green Wall | 0.50 | 26 | 26 | 0 |
| The Sun Stays on the Rim | 0.46 | 30 | 30 | 0 |
| The Swifts Sleep Behind It | 0.90 | 50 | 50 | 0 |

The renderer deliberately fades flat impact effects as the volumetric plume comes in. For the ordinary billows the shader multiplier is 1 − smoothstep(0, 0.30, effective plume). The renderer can send zero for an inactive volume even when the saved slider is positive. Outlet particles get a separate opacity later. DRYFT counts particles above its own opacity cutoff before the shader applies that multiplier. The UI can tell the truth about a particle count and still mislead someone adjusting the image.

**Keep the visual handoff.** A useful Niagara readout would be “116 estimated aloft · Ordinary billows hidden by Rising plume 0.45× · Open Real falls.” Show “Preparing” while the volume is loading. A nonzero multiplier alone cannot establish how many pixels a particle contributes.

### Why turning Weather mist down can bring billows back

One controlled Ultra photorealistic scene at Low quality used unfrozen water, flow 10.5 m³/s, 64 impact billows, 35 ground wisps, no outlets, no weather cycle and no routing. Base values were Rising plume 0.30, Shed mist 0, Forecast Mist density 70%, WHITEWATER Mist opacity 0.75 and DRYFT Mist opacity 0.60. Each row changes only the stated control from that base.

| Change | Volume command | Impact draw | Ordinary multiplier | Interpretation |
|---|---|---:|---:|---|
| Rising plume 0 | Off | 64 | 1 | Older impact layer receives its full ordinary weight. |
| Rising plume 0.15 | On | 64 | 0.5 | Both paths can contribute. |
| Base | On | 64 | 0 | The volume takes over. |
| Forecast Mist density 0 | Off | 64 | 1 | The renderer sends zero plume and restores the older layer. |
| WHITEWATER Mist opacity 0 | On | 64 | 0 | Volume strength falls to zero while the older layer stays suppressed. |
| DRYFT Mist opacity 0 | On | 0 | — | No DRYFT impact draw. The photographic volume is still requested. |
| Spray 0 | On | 64 | 0 | The ordinary spray budget is a separate control. |
| Freeze 100% | Off | 0 | — | The 35 ground wisps remain. |
| Comic ink | Off | 64 | 1 | The look disables the photographic volume. |

The ordinary multiplier describes one step in the shader. A value of 1 allows the original opacity through. It does not make a particle opaque. These checks recorded CPU commands and parameters and evaluated the assembled shader formula. They give no measurement of screen brightness or frame time.

Two more controlled cases explain why source labels matter. With the river off, two active outlets produced a positive Waterfall flag and 64 estimated billows. With flow 10.5 and Boils away at 1, DRYFT said “Flow rate is zero” even though water was leaving the lip. Distinguish river flow, liquid arriving and outlet flow. Separately, DRYFT still feeds Mist lift into photographic column height with impact count zero. A closed particle layer can therefore have an active control.

## Which way is the air moving?

At three seconds, with +2 m/s crosswind, Gust strength 1.5×, four-second period, unit Sway speed, ordinary pi and no phase adjustment, the Forecast origin reading is **−1 m/s**. DRYFT at unit Particle wind still uses **+2 m/s**. The 6.4 m photographic plume takes **+1.6 m/s** as its wind input before accounting for age. A single arrow for “wind now” can point the wrong way for both clouds.

- Reversing +2 to −2 at a fixed three-second snapshot moved the most affected estimated impact particle by 6.10 m and the most affected ground wisp by 3.84 m. Changing only gust, plant bearing or Forecast Mist drift moved neither population in the CPU placement calculation. The probe held the landing point and flow fixed. These are differences between snapshots.
- The aimed fan has an additional effect in the drawing shader. The CPU estimate misses it. The photographic column uses a height-dependent fraction of crosswind. A bank reforms locally and has bounded drift. Fine detached water follows another drag calculation.
- During a repeating rain test the saved peaks of 2 m/s wind and 100% Mist density became 0.5 m/s and 35% during Break. Read the live frame. A new editor must leave the existing automation in charge.

The photo volume retains water arrival samples. Its wind term uses the current wind for a puff's entire age. That is why a direction change can reposition older mist at once. In the viewer, the X displacement from wind alone is w × (age − ln(1 + 1.2 × age) / 1.2). DRYFT uses crosswind times Particle wind for w. The photo volume uses 80% to 42% of crosswind as suggested height increases. Ground fog uses a separate bounded formula.

## What to build in order

1. **Make the current picture explainable.** Extend Sources with rows for the bend and falling water, pool, outlets, ground bank, machine and atmospheric or lighting effects. Report the saved setting, live input, source availability and any renderer suppression separately. Keep “No separate crest estimate” until a crest source exists. Use the existing jump mechanism, keep the selected row on return and offer an entry in Weather → Visibility.
2. **Make the two experiments safe.** Hold to isolate the pool or ground bank in the preview. Apply masks after resolving which layers are active. Keep the simulation, weather, presets, A/B decks, undo and clock untouched. Changing plume sliders to simulate isolation would restore other layers. Separating the veil and plume requires access to their density before mixing. A percentage from final image brightness would have no physical interpretation.
3. **Model the actual bend.** A smooth wet sheet can turn cleanly. Place a small optional source where thin wet edges, roughness, wakes and relative airflow can strip water away. Seed it from the moving sheet and local tangent. Keep existing foam independent. The current Shed mist starts about 62.5% down a 6.4 m fall and rejects points at or above the lip. Raising it everywhere would conceal the difference between smooth and broken edges.
4. **Predict return from below.** Track source, position, age, size and remaining liquid for a bounded sample of droplets. Reuse time-varying scene wind, add local fans, shelter and a vertical component. Advance surviving drops through each wind change. Count a return only inside a small region around the wet lip. Check that moving one lip rock changes emission locally, reversing wind bends old trails continuously, and closing the gate clears the lip before the final impacts. Validate on a different wind without retuning.
5. **Treat automatic ground fog separately.** Keep placed banks usable without water. Predictive fog would need ambient humidity, local cooling or moisture supply and mixing. Weather already has air temperature. Add one humidity input there if this mode goes ahead, derive dew point and show when moisture is unknown. Preserve current behavior for existing scenes.

A separate window earns its place if artists actually need several independently shaped banks, a terrain wind map or side-by-side path comparisons while editing. First test whether people can thin pool spray without touching ground fog, reverse wind without disrupting rainfall and locate the source of a cloud on both phone and desktop. Measure wrong controls opened and whether they return to the same scene. The initial recommendation is a design judgment pending those trials.

## Audit files and scope

- [The offline viewer](sources.html) uses the same data as [controls.tsv](controls.tsv) and [presets.tsv](presets.tsv).
- [Weather](weather.md), [DRYFT](dryft.md), [Falls](falls.md) and [Design](design.md) contain the four source reviews. Each distinguishes current behavior from proposed additions.
- [The evidence file](evidence.json) contains the 13 controlled renderer cases, eight selected presets, six source cases, wind deltas, weather cycle and unscoped search results. The [reproduction guide](checks/README.md) describes the checks and data columns.
- The [science report](science.md) gives the published evidence and limits behind the physics proposal. The experiment remains illustrative.

All 36 CPU tests in the three targeted suites passed. Both offline studies passed Chrome checks at 1280 and 390 pixels wide. The desktop check exercised all 519 selections. The study leaves production source and presets untouched. Native GPU output, user performance and real-world spray amounts remain unverified.
