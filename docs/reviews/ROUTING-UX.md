# Verifying WaterfallSim sound routing

Use Node 24 with the project dependencies and Chrome installed. These checks use separate browser profiles. ON AIR uses a second local peer and mock ingest, with no broadcast to an external service.

## Signal paths

Run `npm run test:routing` for sample comparisons and instrument isolation. It needs no production build.

1. The matrix gives every source strip a separate time slot and an asymmetric stereo impulse. Each render captures the direct signal, A and B sends, both processed returns, their sum, and the local and broadcast branches. It compares every sample, including silence, to within 0.000002. One bad sample fails the run with the route and sample or strip.
2. The calculation applies stereo pan before both sends. Dry gain controls only the direct branch. A strip mute stops all three paths. Monitoring can override other solos, and the monitored strip still respects its mute. A return solo suppresses the direct sum. A fully bypassed return with no other active processor must be silent.
3. The wet references use separate instances of the production echo and reverb fed by the predicted sends, with a deterministic stereo impulse response. This tests wiring, gain and isolation. The browser effects tests below check the processors. Source inserts are empty for the routing comparison.
4. The isolation pass renders each of the 37 catalog source controls in a fresh production mixer with all others off. It checks each ear in a separate pass so opposite polarities cannot hide a leak. Each source must reach its owning input and the Master. Any other input above 0.000001 fails. The list comes from the strip catalog.
5. The cut check changes recordings 40 ms apart during a fade, switches to a carrier tone, then returns to the recorder. It checks both stereo meters, the rendered output and the strip gain at 0, −12 and −6 dB at three sample rates. The recording strip must go silent while the tone plays and recover on its return.

## Real-time playback

Run these on an idle machine first. Run them again with the same workload that showed a problem.

```sh
npm run test:delivery -- --strict --compare
npm run test:delivery -- --strict --compare --reverse --background
npm run build
node tests/night-glass.mjs
node tests/field-desk-live.mjs
```

The delivery check compares a test oscillator, a stationary microphone and a moving microphone. It uses a 48 kHz context and requests the short and recovery buffers from the app’s latency policy. Read the actual latency in the report. Each case measures ten seconds after startup. The mic plays Midnight spillway solo through Scene IR. The app mixer feeds the browser destination. Chrome runs muted.

Add `--compare` to include Original playback through the mixer and a mic moving with Scene decay alone. Use `--reverse` to reverse the order within each buffer setting. The default uses the live deck’s 40 ms scheduler. Add `--extra-schedule` to request another refill at every pointer update. Changes in CPU load between cases can skew the comparison.

The sampled peak tells you whether the mixer produced signal at the polling instants. The browser’s underrun count and lost milliseconds tell you whether delivery fell behind. Strict mode requires counters and zero underruns. A normal run reports delivery issues even when the signal check passes. The background flag reduces priority and limits logical CPUs. Neither pass proves what physical speakers or Bluetooth hardware emitted.

The separate Night Glass check uses an audio-thread probe while changing takes, then renders the full tour offline. Rendering offline cannot expose missed real-time deadlines.

The live desk check connects the actual microphone panel to the mixer in muted Chrome. It verifies that the selected stand moves on drag and the displayed dB value keeps changing after a drag, an Original and Mics comparison, and a quad to stereo to quad switch with Scene IR active.

## Broader checks

```sh
npm run test:browser -- --audio
node tests/on-air-browser.mjs
node --test tests/on-air.test.mjs tests/on-air-recovery.test.mjs
npm run test:browser -- --audio-soak --seconds=75 --reported-cpus=8 --steady="Into K-Space"
```

For failures on pause or mute, compare the wall time, rendered audio time and lost milliseconds in `silenceClocks`. The assertions use the original wall-time limits.

The browser audio suite includes live strip edits, signal meters, device isolation, EQ, returns, Glue, limiting, recording, modulation, sidechain and environmental input. The soak reports delivery failures as diagnostics even when all pulse and signal assertions pass.

For longer offline runs, the following commands check live transitions, sweep numeric audio controls, render every scene opening, and run each tour with holds capped at 2.4 seconds. Add `--full` for authored holds. The controls pass uses a single continuous offline render so edits can affect later controls. Allow for over an hour and a stereo buffer over 1 GB on a large catalog.

```sh
node tests/environmental-balance.mjs --handoff
node tests/environmental-balance.mjs --studio-controls
node tests/environmental-balance.mjs --library
node tests/environmental-balance.mjs --sound-tours
```

## Usability checks

- Open Recording and choose Microphones. Keep the map visible while moving one mic, then switch takes mid-drag and press Escape. The incoming placement should remain unchanged. Select Scene IR, then compare Mics with Original. Only active modeled playback should show the illustration.
- With a send open, turn Dry down completely. The dry meter can legitimately go dark while the return still sounds. Check the send, return mute, return level, processor bypass and Master before diagnosing a freeze. A source mute should also silence the sends. Clear solos and check both local and stream levels.
- On a phone, check that the selected mic, its level, the room amount and the dry/mic blend can be identified without losing sight of the drag. The new pickup display, Room and Blend sit directly under the map. The individual stand controls follow below.
- In HUSH, try dragging, changing scenes mid-drag and cancelling a placement. In Hydrodynamics, test starting a whirlpool, changing depth at different window heights, freezing and resuming.

## Review of 1.14.1 on 26 December 2026

The local Chrome run used revision `7e625dd27` with these test fixtures. This is a snapshot of one shared Linux workstation. Use the commands above to compare another system.

### What the listener sees

- Field Recorder works best wide. At 390 px the mic desk alone was 968 px tall inside a 748 px window. Put the selected mic level and the Original / Mics comparison next to the map. Label Room mix and Mic blend separately. Pick one horizontal scale so the same point no longer reads as both 55% across and 10% right. Keep the illustration label because the reflection model cannot reproduce a measured site.
- The rack kept Master visible on the phone, with only two source strips alongside it. A small send activity indicator would explain why the listener still hears a return when Dry reads zero. The rapid cut test reproduced the expected meter changes at all three rates. It cannot rule out a stalled display during a busy frame.
- HUSH separates individual deer, placement and herd settings on desktop. On the phone the title and portrait space push actions below the map. Shorten that header and group Add and Undo with placement. The headless graphics capture was unreliable, so animation fluidity still needs a live review.
- Hydrodynamics makes the relationship between the magenta handles and the flow lines easy to see. Reduce the wordmark over the lower chart. Keep the selected value in view while dragging on short screens.

### What the audio tests found

The 912 routing configurations passed 333,843,072 sample comparisons. All 37 sources reached their strip and Master with no detected leakage. The separate mic motion test cycled through three takes with no silent analysis windows. All 588 scene openings completed, with the highest sample peak at −8.41 dBFS.

The control sweep finished all 18,792 edits on one mixer. All 6,264 restorations had signal, the quietest at −26.70 dBFS RMS. One edit failed the headroom assertion. Master EQ B at 260 Hz and +18 dB hit the 0.70 guard (−3.10 dBFS), above the 0.68 test target. Resetting that gain to zero brought the peak back to 0.332. The catalog renders stayed below the guard.

The handoff and recovery suite passed. Talk-over reduced level by 6.02 dB. The original comparison shared one recording player, so only the first track faded in. Separate players gave both tracks the same start and kept the original limits intact.

The normal scheduler passed all ten delivery cases at normal priority. Under lower priority with eight logical CPUs, the tone stayed clean and even Original missed deadlines. Below are Chrome's reported milliseconds lost in roughly ten seconds per case. Test order was reversed for the reduced run. A larger buffer did not reliably solve it. The host was busy, so avoid attributing differences between consecutive cases to a single effect.

| Reduced run | Tone | Original | Stationary IR | Moving Scene | Moving IR |
| --- | ---: | ---: | ---: | ---: | ---: |
| 24 ms | 0 | 888 | 5,304 | 4,344 | 3,648 |
| 80 ms | 0 | 6,960 | 4,800 | 2,160 | 2,720 |

The 75-second Into K-Space check skipped no scheduled pulses but lost 528 ms at normal priority and 15,768 ms at reduced priority. Separate reduced runs exceeded the silence threshold after pause and after muting a soloed channel. Both assertions passed on the normal rerun. Preserve these as open stress failures until reproduced or ruled out on the target device.

### Transitions to audition

All 92 tours rendered at their written pace with automatic advancement. All 671 exits completed. The highest sample peak was −7.56 dBFS. Fractal Fever had no stable listening windows around its six exits. Eight of the other 665 transitions differed by more than 6 dB. These are energy differences between nearby holds, not instantaneous jumps or a recommendation to normalize intentional dynamics.

| Tour | From | To | Change (dB) |
| --- | --- | --- | ---: |
| Sound into Light | Hot Master | Signal Check | −10.01 |
| The Water Does Impressions | Zebra, Very Close | Cream, No Sugar | +8.26 |
| The Long Way to Grand Marais | Munising Falls · Winter | Miners Falls | +8.01 |
| The Water Does Impressions | The River Practices Its Loops | The Leopard Is Asleep | +6.87 |
| The Deer Were Here First | The Second Arch | The Last Warm Light | −6.70 |
| Between Two Seconds | The Only Warm Thing | One Thousandth of a Second | −6.48 |
| Opening night | The Sunken Sun | The Dreaming Reef | +6.45 |
| In the Light | The Two Operators | Sundog Passage | +6.42 |
