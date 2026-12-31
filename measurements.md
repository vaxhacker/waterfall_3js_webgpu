# WaterfallMusic · Instrument repair evidence

Review #967 for the 1.29.0 candidate in #965. The audit covered 32 generators, 72 rack devices and 66 Constellation devices. These are the 35 findings singled out for first repair. The original symptoms were observed before the fixes. The device labels below are the ones used for the audit.

## The 35 first repairs

| Device | Reproduction before repair | Expected behavior after repair |
| --- | --- | --- |
| Catchwater 4000 | Two tides discards the authored four-step anchor during factory load. A fresh track plays 17 hits instead of 14. | Two tides plays its authored bass figure. The saved catch stays available. |
| Pitch Pool | Saving while held stores hush=1. Song reload, preset recall and undo after a history snapshot during the hold each left the track silent. | Momentary switches stay out of songs, Undo and User presets. |
| Jungle Gym | Playback reaches all 64 steps. The standard panel exposes 16 at the default length and exports an empty clip for the isolated kick. | Editor, summary and MIDI use the 64-step phrase. The host retains its 16-bar cap. |
| Break Deck | At step 29.5 the pad stores 288 instead of 354 twelfths. A one-step roll restarts half a step out of phase. | Store the actual fractional cue up to the full song span. |
| Ion Bath | A key at 15.5 lasting four steps becomes a half-step key. The next bar loses the sustain. | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Buffer Bend | At 29.5 Hold writes 24. The held gate is scheduled from the wrong point on rerender. | Hold can address late cues through the supported 384 steps. |
| Strata Forge | Keys truncates the sustain. Auto also adds pattern notes at 16 and 19 while the original key should still sound. | Auto respects a held key from the previous bar. Keys preserves its end. |
| Slipgate | Cue 31 from pointer and 32 from ArrowLeft both fail patch validation because the maximum is 24. | Pad and arrow edits use the same range as the reader. Release guards against stale edits. |
| Stitch Pool | Even Density 0 cuts a four-step anchor at 15.5 to 0.5. Density 100 also inserted eight notes inside a held bass note. | Keep the end of the source anchor so a held key cannot create an artificial gap. |
| Driftwood | Held note cut from 3 steps to 1 at internal bar even with reach 0 | Preserve carried notes and link attacks across the bar line. |
| Bay Light | Slide Steps creates two CC74 streams, 21 explicit events become 43 emitted, also shortens held notes | Keep one slide stream, preserve duration and recover the fast modulation cycles. |
| Iris Drop | Leaves one attack but shortens its 3-step hold to 1 at internal bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Plumb Line | Already aligned release at step 18 becomes 16, on a zero-based timeline | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Tide Gate | Keep cuts a 3-step hold to 1 at internal bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Finger Pier | A lone note loses 2 steps when its release falls in next bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Sand Clock | Unity timing cuts a 3-step note to 1 at internal bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Spring Box | Drops last 2 steps of held note despite generating no new strikes | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Contour Bay | Drops last 2 steps of held note despite generating no new strikes | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Conduit | Setting pressure to 10 leaves all 33 incoming pressure messages unchanged, Off cuts sustained note | Resolve pressure and bend against earlier curves, preserve duration and forward timed controllers. |
| Reed Gate | Loses entire release trigger when key-up falls next bar | Schedule actual releases and preserve earlier sustain pedal movements during a selected export. |
| Cliff Shift | 3-step hold becomes 1 at internal bar despite pitch staying unchanged | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Dicefall | Pitch unaffected but held note cut from 3 steps to 1 at internal bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Basin Map | Retains pitch but shortens 3-step hold to 1 at internal bar | Keep the source note through internal bar boundaries. The 500 ms release fixture passes. |
| Hammer Felt | Desktop steps supply no releaseVelocity and MIDI note-off velocity is fixed to 0, also cuts held notes | Preserve duration. PX Lift, roll edits, channel sends, wire and MIDI file preserve explicit releases. |
| Foam Curve | Score shows 1 CC74, output sends 23 and undoes replacement in 31 ms | Replace owns channel CC74. Retain separate local per-note gestures. |
| Overtone Mill | A held key is stolen before five released tails, held-note contribution nulls to zero | Spend released tails first. Sines engine is optional. Default pad renders matched prior fixtures. |
| Spillway Drive-In | At 120 BPM and default 12% swing a 1/4 delay returned two echoes at 440 and 560 ms even with repeat and feedback off. Zero swing yielded one at 500 ms. | Measure musical divisions across the full swung interval. A quarter tap stays single. |
| Wild Rice Cooker | After reopening frozen, only the first 18 ms enter the writer. Both modes produced zero wet RMS when input began at 125 ms. | Rearm an empty freeze on first real input, with an option for prior behavior. |
| High Mist Inn | Reopening frozen saves a closed gate and loses the ringing room. A new impulse produced zero wet RMS. A 100% wet insert goes silent until thaw. | Recapture the opening signal and pre-delay on a cold frozen room. |
| Sounding Line Bait Co. | A one-beat hold changes by two octaves on the second sixteenth when mapped to transpose. Copying the sample array loses its latch. | Hold the chosen pitch through a tap. Invalidate on seek and source change. |
| Trail Glass | Removing a queued retrigger leaves the earlier 630 ms endpoint cut to 144 ms in the probe. The retrigger also consumes the next path ordinal. | Withdraw cancelled attacks and restore earlier voice envelopes. |
| Sluicebox Arithmetic | Freeze after two heard frames stores two normally and eight projected frames with Gyre routed to Drive. Live history lookup depends on patch identity. | Freeze and readouts use the performed state instead of speculative frames. |
| Tin Harp Springs | A note 87.5 ms later retunes the first pluck. Zero track gain with no incoming keys still schedules full-level pattern audio. | Apply channel gain to the stroke and latch its pitch independently. |
| Cascade Eight | An attack halfway into a step misses its own modulation. A +24-semitone patch plays at one quarter the on-grid rate. The face also receives no noteEvent. | Use the fractional attack for routing and for the panel. |
| Darwin's Aquarium | Deleting the 17th queued key does not undo voice stealing. The first voice ends at 135 ms instead of 366 ms. | Cancel the queued steal and restore the playing voice. Keep the existing preset controls. |

## The 20-case comparison

The same probe used a 120 BPM clock, 16 sixteenths per bar and a key lasting 500 ms. The last two cases check the scheduled channel output. A failure counts a case, not each conflicting packet. Baseline 9b22cbca5 includes the same device code as the paired cbf305a74 rehearsal. The corrected nine topics matched 49ebd042a. The full comparison passed again at 841646fb6, including the controller follow-up.

| Case | Before · cbf305a74 | After · 841646fb6 |
| --- | --- | --- |
| control | PASS · note-off at 2.375 s | PASS · note-off at 2.375 s |
| ionbath | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| strataforge | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| stitchpool | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| driftwood | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| baylight | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| irisdrop | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| plumbline | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| tidegate | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| fingerpier | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| sandclock | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| springbox | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| contourbay | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| conduit | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| cliffshift | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| dicefall | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| basinmap | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| hammerfelt | FAIL · note-off at 2 s | PASS · note-off at 2.375 s |
| Foam Curve | PASS · 0 conflicts in 1 events | PASS · 0 conflicts in 1 events |
| Bay Light then Foam Curve | FAIL · 38 conflicts in 46 events | PASS · 0 conflicts in 1 events |

## Test readings on the combined rehearsal

The rehearsal adds the topic work to cbf305a74. Files below contain the synthetic input measurements. They contain no session audio. The original comparison figures outside this table are from the prior instrument audit and targeted reproductions.

### Bay Light frequency checks

| BPM | Rate index | Expected cycles | Score | MIDI |
| --- | --- | --- | --- | --- |
| 90 | 5 | 8 | 8 | 8 |
| 90 | 6 | 16 | 16 | 16 |
| 90 | 7 | 32 | 32 | 32 |
| 120 | 5 | 8 | 8 | 8 |
| 120 | 6 | 16 | 16 | 16 |
| 120 | 7 | 32 | 32 | 32 |
| 150 | 5 | 8 | 8 | 8 |
| 150 | 6 | 16 | 16 | 16 |
| 150 | 7 | 32 | 32 | 32 |
| 180 | 5 | 8 | 8 | 8 |
| 180 | 6 | 16 | 16 | 16 |
| 180 | 7 | 32 | 32 | 32 |
| 200 | 5 | 8 | 8 | 8 |
| 200 | 6 | 16 | 16 | 16 |
| 200 | 7 | 32 | 32 | 32 |
| 240 | 5 | 8 | 8 | 8 |
| 240 | 6 | 16 | 16 | 16 |
| 240 | 7 | 32 | 32 | 32 |

### Rendered impulse at 1% Mix

Input peaks at L frame 0 and R frame 97, with no other input. The gain and processing stages stay enabled.

| Stage | Hz | Finite output | L peak frame | R peak frame |
| --- | --- | --- | --- | --- |
| pedal | 44100 | True | 0 | 97 |
| pedal | 48000 | True | 0 | 97 |
| pedal | 96000 | True | 0 | 97 |
| amp | 44100 | True | 0 | 97 |
| amp | 48000 | True | 0 | 97 |
| amp | 96000 | True | 0 | 97 |
| cabinet | 44100 | True | 0 | 97 |
| cabinet | 48000 | True | 0 | 97 |
| cabinet | 96000 | True | 0 | 97 |

### Parsed MIDI file checks

The editor file contains one complete Jungle Gym phrase. The track file can span extra repeats to align with the bar grid. MIDI ticks use 480 per quarter.

| Sixteenths per bar | Editor onset | Editor end | Track end |
| --- | --- | --- | --- |
| 12 | 5760 | 7680 | 23040 |
| 16 | 5760 | 7680 | 7680 |
| 24 | 5760 | 7680 | 23040 |


- Timed expression disabled produced 0 control packets in a 42-byte file.
- Timed expression enabled produced 7 control packets in a 68-byte file.

### Compare the route with the effect bypassed

Conduit changes the sound equally across the three tested routes.

| Route | RMS difference |
| --- | --- |
| Direct | 0.04763501164139757 |
| MIDI To | 0.04763501164139757 |
| MIDI From | 0.04763501164139757 |

## Repeat the repository checks

Run in a Waterfall checkout using Node 24 with dependencies installed. Use a separate folder on each revision for the Music measurements.

```sh
node --test --test-concurrency=1 tests/sdk-music-held-bars.test.mjs tests/sdk-music-routing.test.mjs tests/sdk-music-voice-edges.test.mjs tests/sdk-music-constellation-clock.test.mjs tests/sdk-music-guitar.test.mjs
node --test --test-concurrency=1 tests/sdk-music-keys.test.mjs tests/sdk-music-rendering.test.mjs tests/sdk-music-processors.test.mjs tests/runner.test.mjs
node tests/the-squirts/music.mjs --quick --out .cache/music-967
npm run check:sdk
```

## All changed files, by commit

Review the final diff at 492bde167. The history below includes two withdrawn proposals. Commit be72f592a removes all extra MIDI destinations and saved parents. Commit 49ebd042a removes automatic upgrades of old patches and fixes four playback regressions. The original nine release commits match 49ebd042a. A separate follow-up, 841646fb6, preserves live controllers through repeats and panel edits. The last change, 492bde167, updates the Wild Rice button and the release checks.

### [Keep keys and pedal releases through internal bar lines](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/2afbf5bbf8a0c3ce678a194b587ceec598beb0be)

- `examples/mixer/waterfallmusic/devices/bank.ts`
- `examples/mixer/waterfallmusic/devices/basinmap.ts`
- `examples/mixer/waterfallmusic/devices/cliffshift.ts`
- `examples/mixer/waterfallmusic/devices/contourbay.ts`
- `examples/mixer/waterfallmusic/devices/dicefall.ts`
- `examples/mixer/waterfallmusic/devices/driftwood.ts`
- `examples/mixer/waterfallmusic/devices/fingerpier.ts`
- `examples/mixer/waterfallmusic/devices/hammerfelt.ts`
- `examples/mixer/waterfallmusic/devices/irisdrop.ts`
- `examples/mixer/waterfallmusic/devices/orbitloom.ts`
- `examples/mixer/waterfallmusic/devices/orbitrain.ts`
- `examples/mixer/waterfallmusic/devices/plumbline.ts`
- `examples/mixer/waterfallmusic/devices/reedgate.ts`
- `examples/mixer/waterfallmusic/devices/rucksack.ts`
- `examples/mixer/waterfallmusic/devices/sandclock.ts`
- `examples/mixer/waterfallmusic/devices/springbox.ts`
- `examples/mixer/waterfallmusic/devices/stairwell.ts`
- `examples/mixer/waterfallmusic/devices/stitchpool.ts`
- `examples/mixer/waterfallmusic/devices/strataforge.ts`
- `examples/mixer/waterfallmusic/devices/tidegate.ts`
- `examples/mixer/waterfallmusic/devices/types.ts`
- `examples/mixer/waterfallmusic/midi-effects.ts`
- `tests/music-devices/basinmap.mjs`
- `tests/music-devices/orbitrain.mjs`
- `tests/music-devices/stairwell.mjs`
- `tests/music-devices/strataforge.mjs`
- `tests/sdk-music-held-bars.test.mjs`

### [Carry key-up velocity and expression through PX, routing and channel export](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/80fe43b392637df9a20de1ebb61b4fce5364bc03)

- `examples/mixer/waterfallmusic/automation.ts`
- `examples/mixer/waterfallmusic/devices/baylight.ts`
- `examples/mixer/waterfallmusic/devices/conduit.ts`
- `examples/mixer/waterfallmusic/devices/foamcurve.ts`
- `examples/mixer/waterfallmusic/devices/frostmill.ts`
- `examples/mixer/waterfallmusic/devices/lightlog.ts`
- `examples/mixer/waterfallmusic/devices/panel.ts`
- `examples/mixer/waterfallmusic/devices/rockecho.ts`
- `examples/mixer/waterfallmusic/devices/tideglass.ts`
- `examples/mixer/waterfallmusic/devices/windsock.ts`
- `examples/mixer/waterfallmusic/editors.ts`
- `examples/mixer/waterfallmusic/explorer-controls.ts`
- `examples/mixer/waterfallmusic/export-window.ts`
- `examples/mixer/waterfallmusic/generators/clip.ts`
- `examples/mixer/waterfallmusic/roll-notes.ts`
- `examples/mixer/waterfallmusic/routing.ts`
- `examples/mixer/waterfallmusic/script.ts`
- `examples/mixer/waterfallmusic/sequence.ts`
- `examples/mixer/waterfallmusic/track-device-view.ts`
- `examples/mixer/waterfallmusic/track-devices.ts`
- `tests/music-devices/conduit.mjs`
- `tests/music-devices/foamcurve.mjs`
- `tests/music-devices/frostmill.mjs`
- `tests/music-devices/lightlog.mjs`
- `tests/music-devices/tideglass.mjs`
- `tests/sdk-music-export.test.mjs`
- `tests/sdk-music-original-grains.test.mjs`
- `tests/sdk-music-original-patterns.test.mjs`

### [Play generators from tracks and print editable parts or complete phrases](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/3753d3ddd611bbf3b78e0f7a91a22e645b399d4e)

- `examples/mixer/waterfallmusic/constellation/parameters.ts`
- `examples/mixer/waterfallmusic/documents.ts`
- `examples/mixer/waterfallmusic/generators/acidrain.ts`
- `examples/mixer/waterfallmusic/generators/bank.ts`
- `examples/mixer/waterfallmusic/generators/braided.ts`
- `examples/mixer/waterfallmusic/generators/catchwater.ts`
- `examples/mixer/waterfallmusic/generators/ebb.ts`
- `examples/mixer/waterfallmusic/generators/foamreader.ts`
- `examples/mixer/waterfallmusic/generators/forklight.ts`
- `examples/mixer/waterfallmusic/generators/fourfalls.ts`
- `examples/mixer/waterfallmusic/generators/hexaflow.ts`
- `examples/mixer/waterfallmusic/generators/mistcell.ts`
- `examples/mixer/waterfallmusic/generators/panel.ts`
- `examples/mixer/waterfallmusic/generators/patchcreek.ts`
- `examples/mixer/waterfallmusic/generators/pebblegrid.ts`
- `examples/mixer/waterfallmusic/generators/pitchpool.ts`
- `examples/mixer/waterfallmusic/generators/ricochet.ts`
- `examples/mixer/waterfallmusic/generators/roadbook.ts`
- `examples/mixer/waterfallmusic/generators/spinrack.ts`
- `examples/mixer/waterfallmusic/generators/types.ts`
- `examples/mixer/waterfallmusic/piano-roll.ts`
- `examples/mixer/waterfallmusic/programs.ts`
- `examples/mixer/waterfallmusic/project.ts`
- `examples/mixer/waterfallmusic/sequence.ts`
- `examples/mixer/waterfallmusic/track-device-view.ts`
- `tests/sdk-generators.test.mjs`
- `tests/sdk-music-device-windows.test.mjs`
- `tests/sdk-music-patterns.test.mjs`
- `tests/sdk-music-programs.test.mjs`

### [Link individual rack readers to numbered session pads](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/6d29e81e33e561e8c40a3e4941b0f6debd5b5f07)

- `examples/mixer/waterfallmusic/devices/audio.ts`
- `examples/mixer/waterfallmusic/midi-effects.ts`
- `examples/mixer/waterfallmusic/project.ts`
- `examples/mixer/waterfallmusic/sampler.ts`
- `examples/mixer/waterfallmusic/track-device-view.ts`
- `tests/sdk-music-routing.test.mjs`

### [Fix long gestures, voice allocation, slice gates and synthesis modes](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/604d48ccb82b45804dddebd1ef1616d8bc5e852a)

- `examples/mixer/waterfallmusic/devices/abyssal.ts`
- `examples/mixer/waterfallmusic/devices/breakdeck.ts`
- `examples/mixer/waterfallmusic/devices/bufferbend.ts`
- `examples/mixer/waterfallmusic/devices/cellarium.ts`
- `examples/mixer/waterfallmusic/devices/chalkline.ts`
- `examples/mixer/waterfallmusic/devices/cirrusbay.ts`
- `examples/mixer/waterfallmusic/devices/etchbox.ts`
- `examples/mixer/waterfallmusic/devices/glassfin.ts`
- `examples/mixer/waterfallmusic/devices/mossgrid.ts`
- `examples/mixer/waterfallmusic/devices/octaslice.ts`
- `examples/mixer/waterfallmusic/devices/one-engine.ts`
- `examples/mixer/waterfallmusic/devices/one-matrix.ts`
- `examples/mixer/waterfallmusic/devices/one-mod.ts`
- `examples/mixer/waterfallmusic/devices/one-model.ts`
- `examples/mixer/waterfallmusic/devices/overtonemill.ts`
- `examples/mixer/waterfallmusic/devices/pulseforge.ts`
- `examples/mixer/waterfallmusic/devices/rivetroll.ts`
- `examples/mixer/waterfallmusic/devices/rushcut.ts`
- `examples/mixer/waterfallmusic/devices/shardpad.ts`
- `examples/mixer/waterfallmusic/devices/slipgate.ts`
- `examples/mixer/waterfallmusic/devices/sluicebeat.ts`
- `examples/mixer/waterfallmusic/devices/spectraveil.ts`
- `examples/mixer/waterfallmusic/devices/stonejar.ts`
- `package.json`
- `tests/music-devices/cellarium.mjs`
- `tests/music-devices/overtonemill.mjs`
- `tests/music-devices/pulseforge.mjs`
- `tests/music-devices/rushcut.mjs`
- `tests/sdk-music-dsp-rack.test.mjs`
- `tests/sdk-music-original-abyss.test.mjs`
- `tests/sdk-music-voice-edges.test.mjs`

### [Schedule Constellation voices, modulation and freeze on the performed clock](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/fd382731bc403c7eb2217beac95606302748c296)

- `examples/mixer/waterfallmusic/constellation/bank.ts`
- `examples/mixer/waterfallmusic/constellation/beaconrock.ts`
- `examples/mixer/waterfallmusic/constellation/bloomtap.ts`
- `examples/mixer/waterfallmusic/constellation/cinderpool.ts`
- `examples/mixer/waterfallmusic/constellation/eightings.ts`
- `examples/mixer/waterfallmusic/constellation/faces/cascade8.ts`
- `examples/mixer/waterfallmusic/constellation/faces/ferry.ts`
- `examples/mixer/waterfallmusic/constellation/faces/glaciermill.ts`
- `examples/mixer/waterfallmusic/constellation/faces/glasslake.ts`
- `examples/mixer/waterfallmusic/constellation/faces/highmist.ts`
- `examples/mixer/waterfallmusic/constellation/faces/host.ts`
- `examples/mixer/waterfallmusic/constellation/faces/manymouths.ts`
- `examples/mixer/waterfallmusic/constellation/faces/notemotel.ts`
- `examples/mixer/waterfallmusic/constellation/faces/shoal.ts`
- `examples/mixer/waterfallmusic/constellation/faces/sprayglass.ts`
- `examples/mixer/waterfallmusic/constellation/faces/tinharp.ts`
- `examples/mixer/waterfallmusic/constellation/faces/tracefossil.ts`
- `examples/mixer/waterfallmusic/constellation/faces/types.ts`
- `examples/mixer/waterfallmusic/constellation/faces/wavebuoys.ts`
- `examples/mixer/waterfallmusic/constellation/faces/wildrice.ts`
- `examples/mixer/waterfallmusic/constellation/facets.ts`
- `examples/mixer/waterfallmusic/constellation/ferry.ts`
- `examples/mixer/waterfallmusic/constellation/floodbell.ts`
- `examples/mixer/waterfallmusic/constellation/foldwater.ts`
- `examples/mixer/waterfallmusic/constellation/fourotters.ts`
- `examples/mixer/waterfallmusic/constellation/glaciermill.ts`
- `examples/mixer/waterfallmusic/constellation/gritmill.ts`
- `examples/mixer/waterfallmusic/constellation/highmist.ts`
- `examples/mixer/waterfallmusic/constellation/host.ts`
- `examples/mixer/waterfallmusic/constellation/longrapids.ts`
- `examples/mixer/waterfallmusic/constellation/looptavern.ts`
- `examples/mixer/waterfallmusic/constellation/manymouths.ts`
- `examples/mixer/waterfallmusic/constellation/mouthriver.ts`
- `examples/mixer/waterfallmusic/constellation/notemotel.ts`
- `examples/mixer/waterfallmusic/constellation/opalfall.ts`
- `examples/mixer/waterfallmusic/constellation/pulse-queue.ts`
- `examples/mixer/waterfallmusic/constellation/pulse.ts`
- `examples/mixer/waterfallmusic/constellation/ripplewell.ts`
- `examples/mixer/waterfallmusic/constellation/scheduler.ts`
- `examples/mixer/waterfallmusic/constellation/shoal.ts`
- `examples/mixer/waterfallmusic/constellation/slatequarry.ts`
- `examples/mixer/waterfallmusic/constellation/sluice.ts`
- `examples/mixer/waterfallmusic/constellation/sluicebox.ts`
- `examples/mixer/waterfallmusic/constellation/sounding.ts`
- `examples/mixer/waterfallmusic/constellation/spillway.ts`
- `examples/mixer/waterfallmusic/constellation/sprayglass.ts`
- `examples/mixer/waterfallmusic/constellation/stackshack.ts`
- `examples/mixer/waterfallmusic/constellation/tinharp.ts`
- `examples/mixer/waterfallmusic/constellation/tracefossil.ts`
- `examples/mixer/waterfallmusic/constellation/trailglass.ts`
- `examples/mixer/waterfallmusic/constellation/types.ts`
- `examples/mixer/waterfallmusic/constellation/voices.ts`
- `examples/mixer/waterfallmusic/constellation/wavebuoys.ts`
- `examples/mixer/waterfallmusic/constellation/wildrice.ts`
- `examples/mixer/waterfallmusic/constellation/windover.ts`
- `examples/mixer/waterfallmusic/elements.ts`
- `package.json`
- `tests/sdk-music-catalog.test.mjs`
- `tests/sdk-music-constellation-clock.test.mjs`
- `tests/sdk-music-elements.test.mjs`
- `tests/sdk-music-rendering.test.mjs`

### [Recall eight named parents and withdraw cancelled genetic voices](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/4132a4ceacda7684506e62f75030fa7a81203176)

- `examples/mixer/waterfallmusic/README.md`
- `examples/mixer/waterfallmusic/constellation/darwin.ts`
- `examples/mixer/waterfallmusic/constellation/faces/darwin.ts`
- `examples/mixer/waterfallmusic/constellation/faces/spawning.ts`
- `examples/mixer/waterfallmusic/constellation/spawning.ts`
- `tests/sdk-music-elements.test.mjs`
- `tests/sdk-music-rendering.test.mjs`

### [Keep the dry transient aligned through parallel Amp and Pedal mixes](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/8abb107f2919059749c6173304e001117cdfd315)

- `examples/mixer/waterfallmusic/guitar/kernel.ts`
- `tests/sdk-music-guitar.test.mjs`

### [Emboss distinct bronze and nickel waterfalls into the two Music mixers](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/5c15063edda7b376b25b97a94ff07bad741076f5)

- `examples/mixer/package.json`
- `examples/mixer/waterfallmusic/midi-falls.svg`
- `examples/mixer/waterfallmusic/midi-maker.svg`
- `examples/mixer/waterfallmusic/midi-mixer.css`
- `examples/mixer/waterfallmusic/mixer-falls.svg`
- `examples/mixer/waterfallmusic/mixer-maker.svg`
- `examples/mixer/waterfallmusic/mixer-plate.ts`
- `examples/mixer/waterfallmusic/track-chain.css`
- `examples/mixer/waterfallmusic/workstation.ts`
- `src/ui/styles/mixer.css`

### [Keep MIDI copy and multipart destinations together in Export and clear the roll header](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/53529756ebaa3ee460a0af8aced72900adb7b33a)

- `examples/mixer/waterfallmusic/README.md`
- `examples/mixer/waterfallmusic/export-window.ts`
- `examples/mixer/waterfallmusic/generators/panel.ts`
- `examples/mixer/waterfallmusic/piano-roll.ts`
- `tests/sdk-music-device-windows.test.mjs`

### [Remove extra MIDI copy destinations and the saved-parent controls](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/be72f592ad618c527e1177569e0ca651e8aedf50)

- `examples/mixer/waterfallmusic/README.md`
- `examples/mixer/waterfallmusic/constellation/darwin.ts`
- `examples/mixer/waterfallmusic/constellation/faces/darwin.ts`
- `examples/mixer/waterfallmusic/constellation/faces/spawning.ts`
- `examples/mixer/waterfallmusic/constellation/spawning.ts`
- `examples/mixer/waterfallmusic/export-window.ts`
- `examples/mixer/waterfallmusic/project.ts`
- `examples/mixer/waterfallmusic/sequence.ts`
- `tests/sdk-music-device-windows.test.mjs`
- `tests/sdk-music-elements.test.mjs`
- `tests/sdk-music-rendering.test.mjs`
- `tests/sdk-music-routing.test.mjs`

### [Preserve chords, bend timing and live input during loops and require complete patches](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/49ebd042a679fbe68cfcf8bc2491f434469412e4)

- `examples/mixer/waterfallmusic/constellation/ferry.ts`
- `examples/mixer/waterfallmusic/constellation/fourotters.ts`
- `examples/mixer/waterfallmusic/constellation/host.ts`
- `examples/mixer/waterfallmusic/constellation/parameters.ts`
- `examples/mixer/waterfallmusic/constellation/wavebuoys.ts`
- `examples/mixer/waterfallmusic/documents.ts`
- `examples/mixer/waterfallmusic/generators/bank.ts`
- `examples/mixer/waterfallmusic/generators/catchwater.ts`
- `examples/mixer/waterfallmusic/generators/foamreader.ts`
- `examples/mixer/waterfallmusic/programs.ts`
- `examples/mixer/waterfallmusic/sequence.ts`
- `tests/sdk-generators.test.mjs`
- `tests/sdk-music-constellation-clock.test.mjs`
- `tests/sdk-music-held-bars.test.mjs`
- `tests/sdk-music-patterns.test.mjs`
- `tests/sdk-music-programs.test.mjs`
- `tests/sdk-music-routing.test.mjs`

### [Keep live MIDI controls through a repeat, dial edit or bell retune](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/841646fb695a738d11d15a7b1886b5e62eb06501)

- `examples/mixer/waterfallmusic/constellation/floodbell.ts`
- `examples/mixer/waterfallmusic/constellation/looptavern.ts`
- `examples/mixer/waterfallmusic/devices/bank.ts`
- `tests/sdk-music-original-patterns.test.mjs`
- `tests/sdk-music-original-pluggoa.test.mjs`
- `tests/sdk-music-rendering.test.mjs`

### [Keep Wild Rice capture simple and cover swing, controller reservations and test discovery](https://github.com/vaxhacker/waterfall_3js_webgpu/commit/492bde167e382377bbf006dad31868e5cea1c9b6)

- `examples/mixer/waterfallmusic/constellation/faces/wildrice.ts`
- `tests/sdk-music-processors.test.mjs`
- `tests/sdk-music-rendering.test.mjs`
- `tests/studio-suites.mjs`
