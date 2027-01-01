# Playing the waterfall

**Three recommendations, in order**

1. **Show what played the note.** Start with a skip in Hidden Sanctuary. Keep the stone in view, select Synth and see the last accepted hit, which bass note it requested, how the filter moved and whether sound reached the output. The existing scene detector, instrument and pink mapping already do the musical work. Put the evidence together in the shared editor.
2. **Let the player hear the difference between two throws.** Try the current two-route patch below first. It already gives stronger impacts a brighter tone. Then try a short sound on Falls, triggered by an explicit Sens0R connection. Compare the two throws using measured strength alone before adding any other reading. Keep the ordinary water bed and the editable score independent.
3. **Let the scene play in time without delaying touch.** A splash mapped to a strike can sound immediately. A second mapping can let a bass note answer on the next sixteenth. First try the existing continuous rain and growth mappings over a running score. Only prototype a timed reply if listeners still want individual events to land on the grid.

Design study, 20 December 2026. The **recipes** use existing controls. The **measurements** use local source, synthetic test signals and the project’s test harness. The **sketch, experiments, costs and acceptance targets** are proposals. No changes to playback, scene files or the interface. No listening panel, browser latency measurement or native plug-in build.

[Try four patches](#four-patches-to-play-today) · [Measurements](#what-i-measured) · [Editor sketch](#the-smallest-editor-worth-trying) · [Signal path](#what-the-app-already-does) · [Experiments](#three-listening-experiments) · [Decisions](#effort-and-decision-points)

## Four patches to play today

Start each from a fresh **Hidden Sanctuary**, High quality, 1× time, no input connected. Open **Mixer** with **L**. Start at low Master volume. For these comparisons, leave **Water signal** at zero with no mapping under **Sens0R → Water pickup**. Enable audio deliberately when ready. Solo the indicated strips and clear those solos afterwards. Leave unspecified settings at the scene values.

**Routing today.** Choose a reading in **Sens0R → Signals**, select **Level** or **Trigger**, press **Map** and click a destination. Set the signed amount beside the dial. Open **SC** there to see its connection again. Editing an existing connection takes effect immediately. Use relative amounts with **Map range** off unless a range is given. For ranges here use **+100%**, **Scale 1**, **Curve 1**. LFOs A–D can still modulate the same dial, but each dial has only one sidechain source.

**Shared detector.** In **Apps → Sens0R**, start with Scene depth 100%, Scene trim 0 dB, Follower attack 18 ms, Follower release 225 ms, Scene threshold −18 dB, Retrigger delay 105 ms and Trigger decay 320 ms. Each recipe lists its exceptions. These settings apply across scene sensors. Each sensor keeps its own timer. There is no need to connect Water or request a microphone.

### 1. Skip a bass line

**Listen for a brighter first impact and gaps between the later bounces.** Solo **Synth**.

1. Under **Water pickup**, set Plunge line and Reflected energy to 0%, Contact blend to 100%, Pickup radius to 0 m. Leave Skip sensitivity at 1×. Set Drop, Splash, Object and Rain sensitivities to 0×. This isolates skips on the Impact lane, including final water entry. Waterfall pickup can stay at zero.
2. Set Retrigger delay to **160 ms**, Trigger decay to **260 ms**. Under **Mixer → Synth**, select **Orchard dub** in **Synth preset**. Set Synth level 0%, Glide 0 ms, Resonance 4 dB and Filter peak 1,000 Hz. Keep Root pitch 110 Hz and Audio tempo 96 BPM.
3. Map **Impact trigger → Synth level +42%** and **Impact level → Filter peak 1,000–3,600 Hz**. Press **4** for Skip and throw along open water. Try 320 ms to hear fewer contacts. Disconnect the filter mapping to compare a fixed brightness.
4. For a rhythmic variation, set the authored Synth level to 38% and change its trigger amount to **−22%**. The two-bar bass and upper parts now keep time. Impacts leave small holes in the phrase. A positive trigger at nonzero scene depth takes over the clock and plays bass only. Changing the sign changes the performance.

### 2. Scrub a frozen second of water with rain

**Hear one section of the falls replace another while the weather changes.** Solo **Grains**. Keep Low roar and Fine spray on the Falls strip. The live tap is before its fader.

1. Under **Mixer → Water → Granular synth**, set Grain level 40%, Live waterfall 100%, Capture history 1,000 ms, Grain length 180 ms and Grains per second 6. Set Sample position, Grain scatter, Reverse grains, Tuned grains and Burst mix to 0%. Set Transpose to 0 st. Use Grain attack 50% and Grain plateau 0%.
2. Let the live buffer fill. For an obvious contrast, move Fine spray from high to low during capture. Set **Freeze capture** to 1. The water keeps moving. Check that the grain display says **Frozen**.
3. Set **Apps → Local Forecast** to Rain, Fall speed 1× and Lightning 0%. Map **Rain level → Sample position +100%**. Move weather Intensity through 0%, 50% and 100%, pausing at each value. Old, middle and recent material should pass under the grain window. The source determines whether those slices sound distinct.
4. Shrink Capture history to 180 ms. The position can still move while every grain reads the whole buffer. Restore 1,000 ms and roll the capture again. A saved freeze primes a fresh buffer on load. It does not carry the captured samples. See [Live grains](GRAINS.md).

### 3. Grow a phrase

**New shoots play notes. Open branches color the following notes.** Solo **Synth**.

1. Under **World → Growth & vines → Branching vines & roots**, apply **Rain bells**. Keep Growth duration 12 s, Growth head start 0%, Regrowth loop 1, Rain & splash response 1 and Flower glow 0.53×. For the measured patch below, make the routes manually. [Link growth accents](../../packages/waterfall-core/src/sim/branch-music.ts) is a nearby shortcut with its own tone, timing and amounts.
2. Set Retrigger delay **355 ms**, Trigger decay **390 ms**. Choose **Firefly keys** in **Synth preset**. Set Synth level 0%, Pitch +12 st, Root pitch 196 Hz, Audio tempo 72 BPM, Note length 0.50×, Glide 0 ms and Filter peak 920 Hz. Set Sweep 62% and FM attack 8%.
3. Map **Branching trigger → Synth level +42%**, **Branching level → Filter peak +25%** and **Branching trigger → Flower glow +16%**. Choose **Restart scene & growth**. This patch leaves a few seconds of quiet before the first opening.
4. Compare Clear and Rain at 50% intensity, restarting each pass. Then set Rain & splash response to zero. The measured difference was in coverage, with the same note count. To thin the phrase while preserving the color change, use 710 ms. For a finished arrangement, load [The Bell in the Leaf](../LIVING-SCORE.md#follow-an-instrument).

### 4. Let a fire fall silent

**Douse the picture and hear the generator die away. Relighting plays a low note.** Solo **Fire** and **Synth** together.

1. In **World → Campfire & steam**, turn on Campfire with Firelight 1.5× and Flame height 1.5 m. Leave Oil drums at zero and the stick cold. In **Mixer → Voices → Fire**, start Flame rush, Timber pops and Ember crackle at zero. Keep Fire activity 1× and Spark spread 42%. Use the default Orchard dub Synth with level zero.
2. Map **Fire level → Flame rush +60%**, **Fire level → Timber pops +28%**, **Fire level → Ember crackle +48%** and **Fire trigger → Synth level +32%**. Choose **Douse fire**, wait about two seconds, then **Relight**. A dry pit yields 30%, 14% and 24% respectively. A hot stick or burning barrel can keep the aggregate sensor open.
3. Try heavy Rain without dousing. Rainfall on the pool did not extinguish this pit in the test. Pour or splash onto the fire for a physical interaction. A falling Fire level does not produce a Fire trigger. Relighting must cross threshold from below. The Fire generator’s own pops remain stochastic.

To leave any comparison, clear solos and reload the starting scene or a previously saved link. Disconnecting a mapping restores its base contribution. Other automation, existing audio tails and manual edits remain.

## What I measured

Local working tree, Node 20.20.0, esbuild, 20 December 2026. Other edits were underway in this workspace, including the split of scene detector definitions from score signals. These results describe the exercised paths. The non-browser tests in [audio](../../tests/audio.test.mjs), [environmental](../../tests/environmental.test.mjs), [scene sensors](../../tests/scene-sensors.test.mjs) and [Living Score](../../tests/living-score.test.mjs) reported **68 passes, 0 failures** in one Node process. No native Dawn or optional Chrome run. Measurements below came from additional local probes.

### A hit, a note request and a sound are different things

In four simulated seconds, **680 rain callbacks** reached the scene detector in every row. Rain at 100%, fall speed 1×, gravity 9.81 m/s², Rain sensitivity 0×. Orchard dub, 0% Synth level, Rain trigger +42%, Rain level to Filter peak 1,000–3,600 Hz. Shared defaults above except the listed delay. Each display update read the live settings, advanced the project’s 120 Hz physics and modulation, then called the actual [SceneClock](../../packages/waterfall-core/src/sim/sequencer.ts) with the pre-advance settings, as in the running [frame loop](../../packages/waterfall-core/src/lab.ts). The display rates are simulated cadences.

| Updates/s | Retrigger delay | Accepted by Rain | Bass callbacks | Maximum age at callback |
| ---: | ---: | ---: | ---: | ---: |
| 60 | 105 ms | 37 | 37 | 25 ms |
| 60 | 320 ms | 13 | 13 | 25 ms |
| 30 | 320 ms | 13 | 13 | 58 ms |
| 15 | 320 ms | 13 | 13 | 125 ms |
| 10 | 320 ms | 13 | 12 | 92 ms |
| 60 | 600 ms | 7 | 7 | 25 ms |
| 60 | 40 ms | 96 | 96 | 25 ms |
| 15 | 40 ms | 96 | 59 | 33 ms |

The last column measures simulated time since the latest accepted event, rounded to milliseconds. It excludes dropped events, browser and output latency. A low value can reflect missed events. At 40 ms the minimum wait rounds up to five physics ticks. The clock consumes the latest fresh ordinal, coalesces rapid hits and ignores history older than 160 simulated ms. A zero level can delay the first request another display frame. At 15 Hz the first callback in the dense case was ordinal **3**. The intervening notes were skipped. **Start around 320 ms for busy weather.** This is a scene-wide musical choice. The same setting thins rapid bounces on a stone.

### Strength, growth and fire

| Controlled test | Observed result | What to change first |
| --- | --- | --- |
| Patch 1, inject one stone callback at 0.2 s on a fresh run, 60 Hz | Strength 0.08 moved the follower but produced no note. Both 0.20 and 0.80 requested the first note at 110 Hz nominal, with the same 38% Synth level. Filter peak at request differed, **1,215 vs 1,862 Hz**. | Use a level route for brightness now. A trigger starts at one, irrespective of accepted strength. The oscillator reads this setting at note creation. An acoustic spectrum would require a render. |
| Same 0.80 strike with radius 1 m, centered at X 0, Z 0 | At 0, 0.5 and 1 m from center, the first display-frame follower was 0.331, 0.249 and 0. At the edge there was no note. | Radius selects a listening region. It discards location when the signal is combined. |
| Patch 1, actual simulated stone, 3 s at 60 Hz | Throw from (0, 0, 0) toward +Z at 12 m/s after 0.2 s. Eleven stone contacts gave **10, 8, 5, 4** bass callbacks at 105, 160, 320 and 450 ms. | A single global setting can favor precise skips or sparse weather. Show which other sensors share it before editing. |
| Patch 3, first 16 s using [sampleSensors](../../tests/studio-sensors.mjs) at 25 Hz | Clear peak Branching level **0.537**. Rain at 50% gave **0.755**. Both had 13 bass callbacks. With Rain & splash response 0, rainy peak returned to 0.537. In Clear, 105, 355 and 710 ms produced **32, 13, 7** callbacks. | Weather can change timbre independently of note density. In Clear at 355 ms, callbacks occupied samples at 3.00–7.76 s. Silence outside that growth window was expected. |
| Patch 4, 60 Hz, douse at 1 s and relight at 3 s | Fire level settled at 0.50, fell to 0.0059 one second after dousing, recovered to 0.50 by 4 s. Two callbacks, at ignition and relight. Same result in Clear and Rain at 100%. | Map all nonzero Fire generators. A permanent base layer survives a douse. |
| Gallery scenes, 16 s at 25 Hz | **Carmine Returns** had seven Pigment triggers and seven bass callbacks. **The Blue Tributary** had five Pigment triggers and zero triggered bass callbacks. | Follow the actual destination. The latter uses pigment to move the grain window and scatter. Both scenes have other music. |

### A check at the audio samples

I passed the real Rain follower through **Sample position**, [grainShape](../../packages/waterfall-core/src/sim/grain-player.ts) and the production [live grain kernel](../../packages/waterfall-core/src/sim/grain-kernel.ts). Patch 2 settings, one grain per trial, gain before the strip, no resonator or jitter. I substituted a half-scale sine for water, changing frequency in three equal sections of a second. After 120 sensor ticks I scheduled the grain exactly at one second. The kernel processed 128-frame blocks. I scanned 330–770 Hz in 1 Hz bins for the strongest frequency in the 180 ms output. Left and right matched.

| Fixture | Rain 0% | Rain 50% | Rain 100% |
| --- | ---: | ---: | ---: |
| 1,000 ms history at each of 44.1, 48 and 96 kHz | 440 Hz | 550 Hz | 660 Hz |
| 180 ms history, frozen from startup at 48 kHz | 440 Hz | 440 Hz | 440 Hz |

In both rows the mapped position read 0%, 50%, 100%. In the short trial the capture froze on the **first** 180 ms. The readable start range was zero. At 48 kHz with 1,000 ms history, zero route amount kept the 100% rain trial at 440 Hz. A silent source gave exact zero. **This proves buffer selection through the kernel.** The tones were in the test fixture. It says nothing about rain tuning a real stream to those pitches or the final speaker level.

## The smallest editor worth trying

**Proposal.** Select **Synth**, then its existing **SC** under Synth level. Keep the selected strip outlined and Master visible. One short mapping row and its trace occupy the current detail area. This sketch shows illustrative readings at different stages. The last-hit memory survives between frames.

```text
 Falls   Grains   [ Synth ]   Fire       │ Master    L ▂▆▃  R ▂▅▃
─────────────────────────────────────────┴───────────────────────
 Synth / Synth level               Orchard dub     110 Hz  96 BPM
       ╭───────╮       Impact             ▂▆▃▁──────▅▂▁
       │  0 %  │       Accepted           │         │      2 hits
       ╰───────╯       Bass on hit        A2        E3     next A2
       A B C D SC      Live 38%           Dry L ▂▆▂  R ▂▆▂
─────────────────────────────────────────────────────────────────
 Source [Impact trigger ▾]    Amount ━━━━━●━━ +42%   Map range ☐
 Input / Impact ↗             Shared delay 160 ms     Disconnect
```

- **One owner.** Reuse [parameter-routes](../../packages/waterfall-core/src/ui/parameter-routes.ts), [chain-lane and scene-meters](../../packages/waterfall-core/src/ui/chain-lane.ts), [route-range](../../packages/waterfall-core/src/ui/route-range.ts) and the selected [Mixer](../../packages/waterfall-core/src/ui/mixer.ts) editor. Clicking SC should inspect. Keep a separate **Disconnect** with the same mapping semantics as today, including A–D. Selecting a connected route must not remove it. Keep hold and ↓ as shortcuts. Changing a disconnected source should state that it connects. Preserve numeric entry, route sign, ranges, curves, scale, macros and stored base.
- **One shared detector.** The Input link focuses the same scene controls, with the selected source and a count of affected destinations. Opening Input directly focuses the same mapping by destination. Keep the threshold, attack, release and delay there. No duplicate knobs underneath Synth. No automatic connection, permission prompt or solo. Reuse [device-strip](../../packages/waterfall-core/src/ui/device-strip.ts) only for an owner with real power and preset semantics. A mapping needs neither a fictitious power switch nor a parallel preset bank.
- **One explanation at a time.** Label the continuous trace and mark accepted hits from counter changes. A decaying pulse stays visible after a hit. Use a step marker for a requested bass note. Label the old phrase preview **Bass on hit** or **Tempo grid** as appropriate. Compare a note request with the **Dry** strip meter and existing **Master** meter. A return can sound with Dry at −60 dB, and Master can contain other voices. A metered signal alone cannot attribute a specific note to the speakers.
- **A truthful reason.** Examples include “Waiting for a new shoot”, “Rain needs rain, drizzle or hail”, “Paused”, “Synth muted”, “Other strips soloed”, “Audio off”, “Mapped Water signal at zero with Water volume response at 100%” and “Slice fills capture history”. The current [grain display](../../packages/waterfall-core/src/ui/grain-studio.ts) already detects the last case. Raw continuous input can sit below threshold while a separate contact fires. Show rejection or cooldown counts only after measuring them explicitly.
- **Keep the edit still.** Key the Lit controls by destination and route bit. Update small readouts and a fixed two-second trace only while visible. Keep exact entry, keyboard focus and the drag target through zero and automation. On a phone use two rows around the same control, keeping owner, amount, live value and exit visible. One gesture, one undo. Use [Probe’s momentary listening](../../packages/waterfall-core/src/ui/probe.ts) for an optional audition with release, blur and cancellation recovery. It changes what listeners may hear. Opening the editor stays silent.

This borrows the separation between editable base and moving result in [Bitwig’s modulation system](https://www.bitwig.com/userguide/latest/the_unified_modulation_system/). The [1.3 workflow study](WORKFLOWS-13.md) recorded a high density of actions and ambiguous selection. Keep the [existing interaction principles](../UX-PRINCIPLES.md) and [Ableton review](ABLETON-UX.md) as the standard. A floating rack, a wall of ten source buttons and a nested settings page all pull attention away from the throw.

## What the app already does

### A continuous change, a strike and a written part

Read [the source catalog](../../packages/waterfall-core/src/sim/scene-detectors.ts), [sampling](../../packages/waterfall-core/src/sim/scene-sensors.ts) and [mapping](../../packages/waterfall-core/src/sim/modulation.ts) together. The split matters for sound design.

| Scene pair | What the level measures | What starts a trigger |
| --- | --- | --- |
| Crest | Flow crossing the lip | Upward threshold crossing |
| Impact | Plunge pressure plus weighted contacts and returns | Crossing or qualifying contact, even over a steady bed |
| Spray | Airborne strands and rebound packets | Crossing of the combined spray signal |
| Rain | Expected pool strikes per second divided by 170 | Actual pool strikes. Drizzle, Rain, Sideways rain and Hail qualify. Clear and Snow do not |
| Wind | Absolute gust-shaped crosswind at the origin | Crossing. Direction is lost |
| Lightning | Flash power and afterglow | New bolt within the sampling tick |
| Fire | Combined pit, stick and barrel heat | Rising crossing. No dedicated event for going out |
| Pattern | Visible wet film coverage scaled by mix | Fresh growth from the GPU summary |
| Branching | Fractional opening of side shoots | Newly opened forks, with simultaneous openings combined |
| Pigment | Recent concentration reaching the pool | A new rising arrival. A lead-in can carry color without replaying the old edge |

**Followers** smooth the trimmed input continuously. **Triggers** test the unsmoothed signal or a discrete hit. For sources with crossings, a high signal must first drop below 56% of threshold to re-arm. At −18 dB the threshold is approximately 0.126 in detector amplitude. A qualified trigger starts full scale, then falls exponentially to 5% over Trigger decay. A hit inside the cooldown is dropped. There is no delayed catch-up. An abrupt setting change can itself cross threshold. Opening a new route on a loud source can therefore sound different from watching a real flyby or a new fork.

**Relative routes** add a signed fraction of the parameter’s full span. At unity depth and full trigger, +42% adds 42 points to Synth level, while +25% adds 2,150 Hz to Filter peak. A **range** can replace or blend with the base. At zero detector level a full range still supplies its low endpoint, or high endpoint when reversed. A positive trigger on Synth level steps through the selected bass list, taking pitch, length and accent from the score. Upper keys and the written spacing sit out. The triggered path also omits the pattern’s optional soft articulation. On other controls the same trigger is simply a decaying value. Raising Glass bells briefly can miss the next scheduled bell entirely.

**Written parts** are another source. The [drum lanes](../../packages/waterfall-core/src/sim/break-score.ts) and [grain lanes](../../packages/waterfall-core/src/sim/grain-score.ts) follow the score with the audio clock when available and a time-based fallback in silence. They can move the image even if a strip is muted. In [Living Score](../LIVING-SCORE.md), a written grain burst can open the dye feed while a later pigment arrival moves the grain reader. This is a useful existing round trip through the simulation. It does not measure sound pressure.

### Where the signals meet

```text
Simulation ticks → scene sensor ┬→ scene depth → pink mapping → live settings
                               ├→ count and age → Synth bass cursor per deck
                               └→ compressor key before scene depth
Water / Mix / external input → selected detector → whole source or one of three parts

Generator → strip insert → pan ┬→ Dry meter and direct bus ┐
                               ├→ Room send and reverb     ├→ deck sum and FX
                               └→ Tape A and B returns     ┘
Deck outputs → blend → Mix detector tap → shared glue and limit → playback / capture
```

- [Water pickup](../../packages/waterfall-core/src/sim/environmental-water.ts) weighs river, lip, sheet, plunge, pool and depth plus contacts. Its **Waterfall pickup** blend affects the selected Water input. Independent Crest, Impact and Spray use their own measurements through the same trims, radius and reflections. In [Sidechain.impact](../../packages/waterfall-core/src/sim/sidechain.ts) the Rain sensor receives the strike before the Water pickup’s Rain sensitivity or radius. Thus “Rain on tin” and “Rain trigger” have different scopes.
- [Area acoustics](../../packages/waterfall-core/src/sim/environmental-acoustics.ts) estimates returns from six faces using cached terrain samples, room dimensions, material loss, listener and immersion. The silent energy model uses those paths. Two effects also read the room directly. With no Sens0R mappings, turning the camera can pan Reverb reflections when Area blend and Camera listening are on. Changing Pool span can change a Field recording with the mic rack on and Room mix up in Scene or Scene IR. For a controlled comparison, set Area blend to zero and use a fixed recording space such as Open river. **Reflected energy** changes detection. **Area blend**, Room send and Reverb mix govern what you hear. A 100% reflected pickup can wait for a real modeled return. The [existing test](../../tests/scene-sensors.test.mjs) checks a 170 ms pre-delay plus the first active path to one physics tick. A reflection has no unambiguous current stone location.
- [Whitewater](../../packages/waterfall-core/src/sim/audio-water.ts) and the [studio](../../packages/waterfall-core/src/sim/sound-studio.ts) use the Water signal input in Sens0R. Map Flow level there to change Falls and Field without changing music volume. Bubble density schedules random rising tones. The [fire generator](../../packages/waterfall-core/src/sim/fire-sound.ts) has its own timing. Sens0R measures [hammer contacts and flock crossings](../../packages/waterfall-core/src/sim/scene-sensors.ts). Map **Forge trigger** to [Belfry hammer strike](../../packages/waterfall-core/src/sim/forge-bell.ts) or **Flock trigger** to [Macaw strike](../../packages/waterfall-core/src/sim/soundscape.ts). Each voice sets its own pitch and stereo position.
- The [mixer](../../packages/waterfall-core/src/sim/mixer.ts) installs meters on demand, taps Dry after the strip gain and feeds independent sends. [Deck blending](../../packages/waterfall-core/src/sim/sound-morph.ts) keeps one output and separate voices. [FallsAudio](../../packages/waterfall-core/src/sim/sound.ts) creates the audio context on deliberate startup. Active simulation mappings can run in silence. External analysis must stay outside playback and capture.
- The [scene mask](../../packages/waterfall-core/src/sim/scene-signals.ts) arms routed sensors and live compressor keys. The workspace now includes insert key addresses as well as Master. The probes exercised ordinary scene routes. A zero amount or depth does not clear the route bit. With no consumers and no Water connection the simulation can release its callback. Pattern is special. Its [GPU meter](../../packages/waterfall-core/src/gpu/wet-patterns.ts) requests a 12-byte summary at most once per 1/12 simulated second, one readback in flight. That makes it useful for evolving textures, less suited to a finger drum.

## Three listening experiments

These are **unbuilt**. Keep the old scenes as controls, compare at matched level and change one cause at a time.

### A. Can you locate the second skip with your eyes closed?

Compare the current bass patch with a short water sound alone, then both together. On the second throw, change sides and halve the force. Ask where it landed, which throw was stronger and whether the musical phrase obscured the impact.

**What survives today.** [Dynamics](../../packages/waterfall-core/src/sim/dynamics.ts) sends kind, strength and X/Z. Stone entry uses 0.045 × horizontal speed plus 0.13 × downward speed. Drops and objects use downward speed times radius with different factors. A dry hard-floor bounce has normal speed and bed material at the collision site. These perceptual strength estimates need calibration before use as MIDI velocities. The pickup applies source sensitivity and quadratic distance falloff, caps each value, accumulates squared amplitudes and keeps a peak. Only aggregate energy, pulse, count and age survive downstream. A steady plunge, a room return and a direct contact can all produce an Impact trigger.

**Smallest trial.** If the listening test justifies a new voice, give Falls a strike input and a level that starts at zero. Map a direct contact trigger in Sens0R to the strike input. Use the existing Falls insert and sends. Leave Bubble density’s random texture intact. Disconnect the trigger while throwing stones. The splashes should continue on screen with no new strikes in Falls.

- In Sens0R, measure the strongest direct contact per physics tick after pickup weighting. Break ties by contact order. Keep its threshold and cooldown independent of the combined plunge and room crossings. A reflected pulse can arrive after the stone has moved, so its arrival time alone cannot locate the hit.
- Start with the existing [strike envelope](../../packages/waterfall-core/src/sim/sound-studio.ts) and a fixed timbre and pan. Test a separate mapping from measured contact strength to gain. For a spatial trial, measure bearing in Sens0R at contact and map that reading to pan. Turning the camera after impact must leave the ringing note in place. Compare in mono too.
- Start at four simultaneous short contacts per deck. Merge same-tick showers, suppress weak repeats during cooldown, fade the quietest voice if necessary and let the smoothed bed carry the rest. Check a quiet skip under heavy rain with Rain sensitivity at zero. If the desired source is still buried, test existing trims before adding priority or per-source timing controls.

The [Valve Source SDK collision path](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/physics.cpp#L2407-L2421) filters very close or slow collisions, bounds volume and passes both surface identities. Its units belong to its game. [Ableton Collision](https://www.ableton.com/en/manual/live-instrument-reference/#collision) separates the exciter’s hardness and noise from the body that rings. Both suggest changing attack color as well as volume. [Zheng and James’s Harmonic Fluids](https://www.cs.cornell.edu/projects/HarmonicFluids/harmonicfluids.pdf) models bubbles and sound transfer in detail. Our proposed short sweep is a perceptual shortcut. No claim of physical equivalence or need for an audio-rate fluid solver.

### B. Can the weather write a phrase without turning every drop into percussion?

Try these **alternatives on the existing engine** before adding more detectors.

| Desired result | Small experiment | What would justify new work |
| --- | --- | --- |
| Rain thickens the canopy | Keep patch 3, route Rain level to **Note length** with a full 0.35–0.90× range. Restart in Clear and Rain. The same forks can sustain longer. | For position, measure the strongest new fork in [BranchSensor](../../packages/waterfall-core/src/sim/branches.ts) and expose its bearing in Sens0R. Map it separately to pan. |
| A surviving ember | Keep patch 4. Set Harmonic drone to zero and map Fire level to Harmonic drone with **−100%**, range 0–14%, Scale 2. The drone comes forward as heat falls. | A cold scene also gets the drone. For a single quench accent, measure newly absorbed water at [Quench.soak](../../packages/waterfall-core/src/sim/steam.ts) after a burning state and map the resulting Sens0R trigger. Turning Campfire off, reloading or lowering Firelight must stay quiet. Never infer extinguishing from a negative amount. |
| A storm moves the room | On the running variation of patch 1, set Reverb mix 25% and Area blend 100%. Route Wind level to **Surface loss +25%**. Move Crosswind slowly with a fixed camera. | If the result is hard to hear, inspect Room send and Dry first. For thunder, map the Lightning trigger in Sens0R and test a delayed low response to each new [flash](../../packages/waterfall-core/src/sim/thermal.ts). Keep visual flashes opt-in. Bolt X alone does not give a measured source distance. |
| An answering wall | In patch 1, try Reflected energy 100%, Scene threshold −40 dB and Reverb’s Pre-delay 170 ms with Beat pre-delay 0×. Leave one nearby bank return up. Repeat with direct energy. | If returns are too weak, inspect their meter. A dedicated echo note needs explicit source attribution. A deliberately late wet answer should never postpone the dry contact. |

For scale, see the [Nintendo developers’ GDC session](https://www.youtube.com/watch?v=N-dPDsLTrTE) and [the sound-design recap](https://www.asoundeffect.com/zelda-game-sound-design/). Material, motion and the surrounding space can share general rules. WaterfallSim already has those inputs and an area model. The opportunity here is to connect a few audible consequences to trusted scene events.

### C. Should the bass answer now or on the next sixteenth?

**Current comparison.** Run patch 1 with and without the negative-amount variation. A regular phrase with brightness or amplitude accents often gives enough rhythmic cohesion. Keep a common Root pitch. For melodic grains use the existing burst figure and Tuned grains. A smooth mapping into a semitone selector can walk across unrelated notes. A fixed score plus brightness, duration or dynamics preserves its intervals.

**Proposed comparison.** Only on an active positive Synth trigger, offer one timing field, **On hit** (legacy) or **Next 1/16**. The unpitched contact remains immediate in either case. Follow the existing Synth swing and tempo. Grain bursts use a straight clock, so label the distinction. At 96 BPM a straight sixteenth is 156.25 ms. With 12% swing successive spacings become 175 and 137.5 ms. Never hold the direct splash that long. [Live’s launch quantization](https://www.ableton.com/en/live-manual/12/launching-clips/#clip-launch-quantization) offers a useful precedent for keeping timing local to the thing being launched.

| Rule for the trial | Reason |
| --- | --- |
| Use the next feasible scheduled Synth tick, including ticks already in lookahead. Store the step and due time. Keep one pending reply per step per deck. | Waiting for the scheduling loop to create a new tick can miss a perfectly usable boundary. |
| Preserve the first request for that step. If strength is available, let the strongest raise its accent. Advance the trial phrase once per emitted answer. | Dense weather leaves a recognizable motif. Keep the legacy ordinal behavior in On hit. |
| Latch the event’s velocity and route contribution before the trigger decays. Keep the editable strip, mute, solo and master gains downstream. Cancel a pending reply on disconnect, mute, pause, reset or ownership change. | Simply postponing today’s note can leave it inaudible because Synth level decayed before onset. A delayed answer must never resurrect an old cue. |
| Preserve the current Root, Synth register, bass pitch list, accent and length. Compare timing with an identical score. | A separate scale, tempo and random melody generator would make the timing trial uninterpretable. |

## Timing, cost and repeatability

**What “now” means.** Physics runs at 120 Hz of simulated time. A display frame may advance several ticks. [The sequencer](../../packages/waterfall-core/src/sim/sequencer.ts) starts a scene note at audio current time plus 5 ms after it observes a qualifying hit. Belfry schedules a mapped strike at +4 ms. [The studio](../../packages/waterfall-core/src/sim/sound-studio.ts) refreshes the score every 40 ms in real time, looking 140 ms ahead from an 8 ms offset. Many [AudioParam targets](../../packages/waterfall-core/src/sim/audio-nodes.ts) approach a value with a 35 ms time constant. None of these numbers is an end-to-end latency. Simulation slowdown stretches physical events while audio tempo stays independent. Pause silences the studio.

**Proposed measurement.** Log input time, physics tick, accepted ordinal, first display observation, scheduled context time and the first nonzero isolated output sample. Compare 60, 30 and 15 Hz with a deliberate stall. Report median, 95th percentile, misses and duplicate counts separately. Use [Web Audio output timestamps](https://www.w3.org/TR/webaudio-1.0/#dom-audiocontext-getoutputtimestamp) when available and loopback for a physical latency claim. Keep the audio clock responsible for onset and the display responsible for inspection. [Chris Wilson’s scheduling analysis](https://web.dev/articles/audio-scheduling) explains the tradeoff between lookahead and last-moment changes.

**No new work while idle.** Demand should come from an active mapping, a live key or a nonzero approved generator. An inspector should never arm a sensor just to draw a trace. No new polling when hidden, no new audio context, no per-frame graph rebuilds, no allocation for discarded droplets, no GPU waits. Release pending events, traces and voices on retirement. Check counters for allocations, callbacks, nodes and readbacks against an unmodified Hidden Sanctuary. Existing live features still cost work. Do not advertise a zero-CPU app.

**Repeat the right thing.** Replay a short fixture of settings, sensor counters, ages and fixed ticks through both decks. Compare event order and routed values exactly for the same inputs. Fix the instrument’s random seed for both takes. Replay the same Sens0R readings while changing the picture, then keep the picture still and vary one mapped reading. Repeat A/B reversals, cut, tour morph, slow motion, background resume, lost device and an imported old scene. Test hot edits across zero, undo after navigation, saved links and macros. Preserve the serialized lane numbers and score gaps. Keep transient hit data out of saved settings. Current stochastic voices, worklet timing, GPU readback and display cadence preclude a general promise of identical stereo files.

## Effort and decision points

Estimates for one engineer familiar with this code, including focused automated tests. Listening sessions and device availability can extend elapsed time. Each later step depends on the previous review.

| Decision | Estimate | Approval checkpoint |
| --- | ---: | --- |
| Play the four recipes and compare the proposed route strip with the current flow | 0.5–1 day | Choose the first performance and approve which existing space the trace occupies. No data format change. |
| One reusable mapping view with current meters, last-hit memory and silence reasons | 2–4 days | On desktop and 390 px, have first-time testers make a skip audible, explain a silent route and undo it. Require no unintended scene, input or routing changes during inspection. |
| Opt-in contact sound with separate Sens0R mappings | 4–7 days | Test a trigger alone, then add measured strength and bearing one at a time. Check mono and disconnected playback. Reject if the existing two-route patch is just as informative. |
| Timed bass reply with bounded scheduling and lifecycle tests | 3–6 days | Compare immediate, negative-amount grid and delayed reply. Keep only if users prefer it and the timing log shows no stale or duplicate attacks. |
| Localized branch or true quench events | 2–4 days each | Choose one only after showing a failure the existing level and trigger pair cannot express. |

**VST decision.** For a musician shaping this scene, the reusable Lit device face gives the useful interaction directly. A native plug-in is a distinct project if the goal becomes inserting WaterfallSim on a DAW track. [Steinberg’s VST 3 SDK](https://github.com/steinbergmedia/vst3sdk) describes host-supplied processing blocks, events and parameters. First resolve who owns transport, whether the host requires offline bounce without a visible GPU scene, what a recalled project restores and which hosts to test. No host bridge, install step or second mixer is required to learn whether the waterfall is fun to play.

## Reproduce the rain timing table

Run in the project root with the existing dependencies. The columns match the table in order. This small check needs neither WebGPU nor an audio device. It uses the catalog’s serialized Rain trigger and Rain level IDs. The contact budget is 170 per second. The separate measurement above also counted calls into the pickup.

```sh
node --input-type=module - <<'JS'
import {m} from './tests/gpu-commands.mjs'
for (const [hz, delay] of [[60,105],[60,320],[30,320],[15,320],[10,320],[60,600],[60,40],[15,40]]) {
  const s = {...m.preset(0), weather:'Rain', rain:100, sceneCooldown:delay,
    audioResponse:0, audioSynthTone:1000, audioSynthGlide:0}
  const range = {min:1000, max:3600, curve:1, scale:1}
  Object.assign(s, m.editMapping(s, {key:'audioSynth', bit:16, lane:14, amount:0.42}))
  Object.assign(s, m.editMapping(s, {key:'audioSynthTone', bit:16, lane:7, amount:1, range}))
  const sim = new m.Simulation()
  const input = new m.Sidechain(() => undefined, () => s)
  input.syncWater(sim, s)
  const sensor = input.scene.trigger(14)
  const clock = new m.SceneClock(id => input.scene.trigger(id))
  const ages = []
  for (let i = 0; i < 4 * hz; i++) {
    const state = m.liveSettings(s, sim, input)
    m.advanceLive(sim, 1 / hz, s, state, input)
    clock.update(state, () => ages.push(sensor.age))
    sim.impacts.length = 0
  }
  console.log(hz, delay, sensor.count, ages.length, Math.round(1000 * Math.max(...ages)))
}
JS
```

## Water response

In **Sens0R → Water pickup**, map **Flow level** to **Water signal**. With **Water volume** at 50% and a live **Water signal** of 25%, Falls and Field get a gain multiplier of 0.5 + 0.5 × 0.25 = 0.625. The rest of the mix keeps its level. Switch **Water volume** off to hear **Water tone** alone. Each switch preserves its amount.

With **Water volume** on at 100%, a mapped **Water signal** of zero closes the two water inputs. Disconnect that route and leave the dial at zero. The water now plays at a steady level. Save and reopen the scene to check that the route stays disconnected.
