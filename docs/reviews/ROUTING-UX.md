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
```

The delivery check compares a test oscillator, a stationary microphone and a moving microphone. It uses a 48 kHz context and requests the short and recovery buffers from the app’s latency policy. Read the actual latency in the report. Each case measures ten seconds after startup. The mic plays Midnight spillway solo through Scene IR. The app mixer feeds the browser destination. Chrome runs muted.

Add `--compare` to include Original playback through the mixer and a mic moving with Scene decay alone. Use `--reverse` to reverse the order within each buffer setting. The default uses the live deck’s 40 ms scheduler. Add `--extra-schedule` to request another refill at every pointer update. Changes in CPU load between cases can skew the comparison.

The sampled peak tells you whether the mixer produced signal at the polling instants. The browser’s underrun count and lost milliseconds tell you whether delivery fell behind. Strict mode requires counters and zero underruns. A normal run reports delivery issues even when the signal check passes. The background flag reduces priority and limits logical CPUs. Neither pass proves what physical speakers or Bluetooth hardware emitted.

The separate Night Glass check uses an audio-thread probe while changing takes, then renders the full tour offline. Rendering offline cannot expose missed real-time deadlines.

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
- On a phone, check that the selected mic, its level, the room amount and the dry/mic blend can be identified without losing sight of the drag. In the current layout these controls can be separated by a scroll.
- In HUSH, try dragging, changing scenes mid-drag and cancelling a placement. In Hydrodynamics, test starting a whirlpool, changing depth at different window heights, freezing and resuming.
