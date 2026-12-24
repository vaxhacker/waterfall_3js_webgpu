# Channel mixer review for 1.4

[Preview 18 channel strip behavior and measured costs](https://github.com/vaxhacker/waterfall_3js_webgpu/blob/ed1592354/docs/reviews/STRIPS-18.md)

**A soloed Chant reached the Master. Muting Chant silenced both meters and kept the voice level. Turning Falls Dry all the way down left its Tape A return audible.** Those results came from the real Web Audio graph after operating the mixer in Chrome.

## What changed after the review

| During the first pass | Fix and regression check |
| --- | --- |
| Applying Wide valley after Dawn canopy moved the strip faders while Sound still showed Dawn canopy. A single Chant edit could show Quiet banks because its bird settings happened to match. | The picker prefers the last applied matching program. A balance, wildlife patch or strip reset can be identified as current after explicit application. An unrelated Chant edit now shows Custom. The balance test also compares every emitted field with the actual preset and undoes it from Choir. |
| Shrinking a desktop to 390 × 844 could leave Chant selected with only neighboring strips in view. | A width change brings the selected strip back inside the scrolling bank. The test checks its full bounds and the separate Master position. |
| With a solo active, focusing the Tape A send could wrap the mapping label and move the channel before the click reached the value. | The narrow toolbar reserves a row for mapping and keeps Clear solos and Clear mutes in place. A touch and typing check enters −22.4 dB on Chant and 34% on Master without moving the bank. |
| Source power could remember a passing modulated reading as the new saved level. | Off and On use the authored generator levels. A Fire test varies the live timber value, switches off all three generators and restores their original values after leaving the channel. |
| The 1.3 test expected 45 renders and navigation buttons that no longer exist. | The test enumerates the actual channel catalog at three sample rates. The journeys operate the strip name, Channel, Device, power switches and explicit Apply. |

[Master Mid/Side EQ at 1440 × 1160](console-14/console-eq.jpg) · [Chant and pinned Master at 390 × 844](console-14/console-phone.jpg) · [Wet Return A during playback](console-14/console-wet.jpg) · [Chant Glue](console-14/console-glue.jpg)

## What the tests exercised

The December 20, 2026 check used the 1.4 development console in a workspace still labeled 1.3.0. The isolated Chrome fixture mounts the production Lit studio window with the Falls defaults, 23% Master, no macaws and playback off. It runs without a GPU scene, uses local audio files and sends control changes to the audio engine. During playback it holds flow at 14 and distance at 4. The test session uses no microphone, shared tab or external account.

- **Navigation and scope.** All 20 source editors exposed each generator level once. Repeated selection left the sound unchanged. The test inspected the preset fields on all 23 tracks, including both returns and Master. It applied and undid Wide banks, Pocket tape and Bass duck on each track, covering 69 target and device combinations.
- **Editing and recovery.** Checks cover keyboard steps, pointer drags with intermediate values, double-click reset, exact entry, Escape, EQ graph edits, Undo and Redo, curve swaps, monitor release, zero mix, bypass, independent return level and sends, strip reset and clearing sends. A new scene clears the console preset Undo. Undo after a Master volume edit keeps that volume.
- **Sources and rooms.** The journeys revisit sessions, local Chant, Synth and Carrier sounds, Fire, the explicit macaw scene command, rings, drum kits, grains, room selection and the 60-second tail. The grain pad interaction uses a controlled meter and release callback. The separate grain renderer exercises the worklet.
- **Routes and reload.** A negative LFO amount, destination range, A–D, a sidechain lane, a strip send, separate Mid and Side values and a mute survive serialization, navigation to a fresh document and the application's settings validator. Playback stays off. The test uses temporary session storage for this round trip.
- **Screen sizes.** The window was exercised at 1440 × 900, 1440 × 1160, 1366 × 768, 720 × 450, 390 × 844 and 320 × 700 CSS pixels. The 720 × 450 viewport approximates the space available at 200% desktop zoom. Chrome emulated touch for the phone actions.

## Measured output

These sample peaks came from the channel and final output taps. The tests require four consecutive readings above 0.0001 for signal or below 0.00001 for silence. Levels can vary with the generated sounds. Reverb mix was zero during the isolation checks.

| Action | Selected tap | Master peak |
| --- | ---: | ---: |
| Solo Falls with Chant enabled | Chant 0 | 0.08073 |
| Solo Chant alone | Chant 0.06473 | 0.01697 |
| Mute the soloed Chant | Chant 0 | 0 |
| Lower Master to zero | Falls 0.49952 | 0 |
| Restore Master to 42%, send Falls at −12 dB to Tape A and turn Dry off | Return A 0.03371 | 0.01586 |
| Mute the sending strip or the return | Return A 0 | 0 |
| Solo Return B with no sends | Both returns 0 | 0 |
| Add Return A to the solo group | Return A 0.04947 | 0.02324 |

The 60 offline renders measured both ears on Dry and Room at 32, 44.1 and 48 kHz. Each strip went through three stages in a single running graph. The original three-band response differed from the predicted gains by at most **0.000011 dB**. Bypass differed from unity by **0.000001 dB**. With Mid/Side width at 122%, trim at −3 dB and a +5 dB Side bell on the antiphase 820 Hz tone, the maximum error was **0.000002 dB**. The in-phase tones at 60 and 8200 Hz received only the trim. The measurement compensated for the independent −6 dB Room send.

## Reproduction and limits

Run `npm run play -- --test --background --audio` from the project root. The [Chrome journeys](../../tests/audio.test.mjs), [grain controls](../../tests/grain-render.mjs) and [channel measurements](../../tests/channel-tone.mjs) run as part of the audio suite. Screenshots are written to `.cache/console-*.jpg`. The private run passed all 53 tests in 112.5 seconds, including 12 console journeys. The environmental suite was isolated in that copy and is outside the pass count. The normal build still includes it.

This was an automated check and screenshot review. Human listening, first-use task observation, a hardware phone keyboard, actual browser zoom, a live permission handoff and full-scene save and reload remain separate checks. The mixer offers one scoped preset Undo and local EQ history. The review makes no claim of global undo for every gesture.
