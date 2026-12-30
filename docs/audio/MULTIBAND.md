# Music, scene triggers and Bus glue

## Start with two sounds

1. Open **Apps → Input**. Choose **Tab audio**, pick a playing tab and enable audio sharing. **Mixer output** follows the generated sound.
2. In **Sens0R → Input response**, choose **Kick test** and press **Map controls**. Watch the Bass, Midrange and Treble meters. Adjust **Sidechain depth** to scale the movement. If only one band moves, check Low cut, High cut and the Input EQ.
3. In **Signals → Route presets**, choose **Water keys** and press **Map controls**. Turn on sound, then try **Splash**. Impacts now play bass notes, the crest opens the synth filter and airborne spray changes reverb. The track keeps driving the picture.
4. In **Mixer**, open **Bus glue**. Start with **Light touch**. Adjust the threshold for 1–2 dB of reduction on peaks. Give Match level a few seconds to settle, then toggle Bypass at the same listening volume.

The selected input, ten scene readings and five picture readings run independently. Scene sensors work in silence. Connecting a microphone mutes generated playback. Choosing a mic or sharing a tab never routes its audio to the speakers or the recording bus.

## Edit a connection

Select a reading in **Sens0R**, press **Map** and click an assignable dial or slider. **SC** beside it opens the connection in place. Edit its amount, range, scale or curve. On an empty SC, choose the source group and click a reading under **Connect** to attach it. A negative amount reverses one destination. Other mappings, including LFOs, stay connected. Choose **Disconnect** in SC to remove that connection.

| Selected input | Whole source | First lane | Second lane | Third lane |
| --- | --- | --- | --- | --- |
| Tab, microphone or Mix | Full detector | Bass below 190 Hz | Midrange, 190–2,400 Hz | Treble above 2,400 Hz |
| Waterfall | River, lip, sheet, plunge, pool, submerged energy and enabled contacts | Crest at the lip | Impact at the plunge and contact points | Spray from strands and returning droplets |
| Water impacts | Enabled contacts | Silent | Contacts | Silent |

The **Waterfall pickup** slider blends the original contacts with the full pickup. **Water impacts** sets that blend to zero. Choose **Waterfall** to bring flow back. **Split the falls** adds separate glint, ripple and light-shaft routes where those destinations are free.

The three input lanes share the detector controls. Each keeps its own level, noise gate, adaptive memory, peak hold and ADSR state. Depth applies after the envelope. Invert Depth to turn peaks into dips. **Scene depth** is separate, so a ducking music response can coexist with a positive scene trigger.

### Music responses

| Look | Bass | Midrange | Treble |
| --- | --- | --- | --- |
| Kick test | Flow and spray | Surface rings and foam | Glints and tails |
| Colour organ | Spray height | Water hue and mist | Glitter and wave highlights |
| Julia glass | Transparent Julia lens and spray | Rotation and refraction | Orbit palette and light |
| Afterimage | Cubic fractal and refraction | Coloured motion trails | Fluorescent ink and drops |

Choosing a response changes how Sens0R follows sound. Press **Map controls** to connect it to the suggested controls, or **Map and change picture** to include the look. **Undo** steps back through these edits separately. A manually edited picture dial keeps its change. Editing a connection starts a new routing state. Shortcuts leave existing sidechain connections in place. Check those first if one of the suggested destinations is already busy.

In **Sens0R → Input response**, **Play music tour** loads the seven editable cues of **Music in Three Colours**. The tour keeps the listener’s volume and current input. Each cue stores its own **Sidechain depth**. Zero stops the music response, and 100 gives the full range. Set individual cue intensities in the tour editor to keep them across loops. A saved tour contains the settings and connections. The listener chooses the music locally.

## Scene levels and triggers

In **Sens0R → Signals**, choose a reading and select **Level** to follow its strength or **Trigger** for a pulse. The panel shows each armed source, its running level, one-shot envelope and input in dB. A quiet scene can leave a route at zero. Try a storm scene with **Storm echoes** or a lit pit with **Fire choir**.

| Sensor | What it measures | A useful assignment |
| --- | --- | --- |
| Crest | Discharge crossing the lip, including the source pulse and freeze state | Synth filter peak |
| Impact | Plunge pressure plus drops, skips, objects, splashes and enabled rain contacts | Trigger Synth level |
| Spray | Strands peeling off the falling sheet and the fan thrown up from the landing zone | Reverb mix |
| Rain | Current precipitation rate and actual pool strikes, including drizzle and hail | Grain level or a pulse on each strike |
| Wind | Absolute crosswind shaped by the gust at the scene origin | Turn down Grains high gain |
| Lightning | The same flash and afterglow as the picture | Raise the Grains send to Return A |
| Fire | Pit intensity, hot stick and barrel heat, including water quenching | Breath choir and vowel colour |
| Pattern | Wet rock coverage and fresh growth | Filter peak |
| Branching | Open forks and new side shoots | Synth level |
| Pigment | Dye concentration reaching the pool and rising arrivals | Grain position |

**Scene trim** sets sensitivity. **Follower attack** and **Follower release** smooth continuous levels. Crossing **Scene threshold** fires a full pulse. The detector re-arms about 5 dB below threshold. New direct contacts can retrigger above a steady bed. Rain strikes and lightning bolts use discrete events. **Retrigger delay** applies independently per sensor, so simultaneous events can play together. **Trigger decay** sets the time to reach 5% of the peak.

A positive scene trigger assigned to **Synth level** plays the next bass note of the selected score. The notes use the synth’s register, envelope, glide, FM and strip effects. A level route or negative amount keeps the ordinary tempo grid. If multiple events arrive between display frames the synth plays the newest one. Events older than 160 ms are skipped when playback resumes.

### Water and reflected energy

The three independent scene Water levels always use the full pickup, even while Tab audio is selected. They share the Water contact sensitivities, source trims, pickup radius and **Reflected energy**. The Waterfall pickup blend only changes the selected Water input.

* For isolated impacts, set **Plunge line** to zero and leave **Contact blend** up. Use the contact sensitivities to include or exclude drops, skips, splashes, objects and rain.
* To hear a return as an event, try **Contact echoes** and **Stone chamber**. Set Reflected energy to 100%, lower Scene threshold for the quieter reflection and lengthen pre-delay. The trigger now waits for the return.
* To localize the pickup, move its X and Z coordinates and raise Pickup radius from zero. The receiver samples existing airborne paths. Moving it leaves each drop on its original trajectory.

Each sensor has a separate delay line and diffuse tail. They share the scene’s acoustic survey, listener position, pre-delay and return taps. This detector models relative energy on the 120 Hz physics clock. It works without starting Web Audio. The spray model integrates a bounded set of ballistic packets under gravity, drag and wind. It estimates motion independently of the display particle budget.

## Bus glue

The default **Bus glue mix** is zero. At zero, the dry path stays connected through the master safety limiter and the optional processor is released after its short fade. Enabling it creates one stereo processor on the shared master, including during A/B and cue transitions.

Each strip has its own [Glue circuit and Color control](GLUE.md). The five Clean recipes below keep the original response. The six other presets each recall a different compressor. Use Circuit alone to compare them on the same detector, routing and knob settings.

| Clean recipe | Starting point |
| --- | --- |
| Light touch | 2 to 1, 10 ms attack, Auto release, 2 dB limit and level matching |
| Keep the snap | 4 to 1 with a 30 ms attack to pass the leading edge |
| Parallel lift | Blend 34% of a dense, lifted signal with the dry sound |
| Bass duck | Up to 8 dB of ducking from Bass or the selected Water crest |
| Duck test | Up to 30 dB from the whole input. Try Water impacts and Splash |

**Self** feeds the larger absolute sample of the two channels to the selected detector at audio rate. **Detector low cut** reduces bass influence without filtering the output. **Input** and the three input bands take the positive sidechain envelope before Depth. The **Key** menu also offers scene levels and triggers before Scene depth. Shape an external key with the visualizer’s own filters or scene controls.

Set **Threshold**, **Ratio** and **Knee** together. **Reduction limit** caps attenuation. Fixed release uses the nominal circuit time displayed next to the pulse trace. Auto recovers quickly after a short hit and more slowly after sustained pressure. The needle shows reduction before makeup and wet blend. **Match level** compares dry and compressed stereo power over about one second, compensating by up to 6 dB before manual makeup. It is a power estimate, so use your ears for the final comparison.

Mix reads the stereo bus before glue. Speakers, capture and the master meter use the protected final signal. External sources send only a level to the processor. If an input disconnects or stops updating for half a second, the processor fades back to dry, including makeup. If AudioWorklet cannot load, the panel reports an unavailable processor and the dry path remains audible.

## Persistence and timing

* The existing pink route bit is 16. A missing entry in `chainLanes` follows the whole connected input. IDs 1–3 select its bands or water readings. IDs 4–10 hold the first seven scene levels and 11–17 their triggers. Later readings use the preserved [detector IDs](../../src/sim/scene-detectors.ts). Amounts and ranges stay in their per-route maps. Old files and links default to the whole input and bypassed glue.
* Only active routes, a visible Sens0R response meter or a selected key require split analysis. The input shares two stereo analyser histories. Sixth-order Butterworth sections act on each ear separately. Power and peaks accumulate in roughly 6 ms slices over the selected 6–96 ms window. A relative guard suppresses filter leakage before automatic sensitivity can turn it into a false hit.
* `lab.chain.accent` is an unsigned rolling counter of fresh audible onsets in the selected audio input. Compare it with a previous sample. A 140 ms refractory period bounds the rate. Water, scene triggers and disconnects do not increment it.
* Scene sensors advance on simulation ticks. Pause holds them. Replay and scene handoff reset the pickup and return histories. Both visible worlds read the same detector during a transition. Only the active world feeds it. Device handles, track data, live meters, delay histories and trigger cursors stay out of shared links.

## Checks

Run `node tests/multiband.test.mjs`, `node tests/scene-sensors.test.mjs`, `node tests/glue.test.mjs` and `node tests/glue-circuits.test.mjs` for deterministic routes, envelopes, room timing, presets, links and processor measurements. Run `npm run play -- --test --background --audio` for the Chrome controls and real Web Audio graphs.

The browser fixtures use synthetic sources and offline rendering. They check opposite-phase stereo at quiet and loud levels, alternating bands, two off-grid synth hits during music analysis, the pre-glue Mix tap, wet/dry switching and recovery from a missing key. These checks leave physical microphones and live system capture untested.
