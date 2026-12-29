# Playing the Field Recorder map

Open **Field Recorder → Microphones** and choose **Crest spray**. Drag down through the pool and onto the bank. Choose **Keep** to move with the current mic or **Restore** to bring back the starting setup. [Recorder controls](../../FIELD-RECORDER.md) covers manual placement.

| Before | After |
| --- | --- |
| ![Desktop before](desktop-before.png) | ![Field level and quick setups above the map](desktop-after.png) |
| ![Phone before](phone-before.png) | ![Phone with the level and direction buttons](phone-after.png) |

[Guided move at the crest](crest.png) · [Focusing on the rear right of Glass rain](quad.png)

The screenshots use the same desktop and phone viewports with a silent meter fixture. The phone captures show the full scrollable panel. The audio readings below come from separate signal tests.

## What made the first move hard to hear

This was an instrumented walkthrough of 1.21.0, not a listener study. All 520 gallery scenes started with the mics bypassed. 501 used Flowing water. None started on a four-channel recording. Field was at zero in 96 scenes and between 1% and 10% in another 59. A visible change in the drawing could be buried under the other instruments or could be completely silent.

On Flowing water, switching from Original to the first Studio condenser dropped the recording by 6.13 LU. That difference comes before the Field fader, which was on the other tab. Soloing a mic in Eight stands exposed its low contribution to the mix. Raising every stand together would also raise the sum when solo ended.

### Manual setup readings

Each value is the loudness change in LU from Original. The median and range each use all 21 takes. These measurements use complete loops with the head folded into the tail, decoded at 48 kHz with FFmpeg, one pass through the serialized mic worklet, and gated stereo K-weighted energy in overlapping 400 ms blocks. Quad Original averages front and rear on each side. The manual setups retain their original settings.

| Setup | Flowing water | Median | Range |
| --- | ---: | ---: | ---: |
| Initial Studio condenser | −6.13 | −5.64 | −7.01 to −4.96 |
| Close ribbon | −3.65 | −2.08 | −10.92 to −0.33 |
| Across the gorge | −2.81 | −1.50 | −6.21 to +0.62 |
| Stereo pair | −1.25 | −1.31 | −3.50 to −0.66 |
| Full circle | −1.69 | −1.18 | −2.70 to +0.85 |
| Under stone | −5.98 | −2.23 | −13.36 to +4.02 |
| Eight stands | −2.58 | −1.75 | −5.95 to −0.44 |
| Warsaw garden | −2.51 | −1.70 | −5.05 to +0.53 |

## Choosing the starting levels

The three quick setups change capsule, height, trim, room and reflection level as you cross rails. Their starting trims are measured for each recording. For example, with a common +4 dB hydrophone trim, Underwater was 5.94 LU above Original on Deer Grove and 10.36 LU below Original on Bako canopy. One fixed boost would make the difference worse for some listeners.

For each take and rail, start at center, facing forward. Aim for −1.5 LU relative to Original, round the trim to whole dB and cap it at +6 dB and the trim that leaves 2 dB of sample peak headroom. Store the resulting trims in Bank, Pool, Crest order in the recording catalog. The adjustment is bounded. A take with little low-frequency energy can still sound quiet underwater. These targets apply at the starting positions. Moving closer, changing other controls, the mixer and the rest of the scene can all change the result.

### Verification in muted Chrome

The [306 readings](levels.tsv) cover all 21 takes, the original, the starting mic, the seven existing setups, three new sounds and each available direction. These are offline renders at 48 kHz through the browser decoder and the app’s AudioWorklet. Each comparison uses the same recording. A negative number means quieter than Original.

| One microphone | Flowing water, LU | Median, LU | Within 3 LU of Original | Highest sample peak, dBFS |
| --- | ---: | ---: | ---: | ---: |
| Initial Studio condenser | −6.14 | −5.58 | 0 of 21 | −8.50 |
| Crest spray | −1.25 | −1.74 | 21 of 21 | −2.78 |
| Underwater | −2.54 | −1.52 | 19 of 21 | −2.20 |
| Bank echo | −1.71 | −1.69 | 20 of 21 | −5.52 |

The largest remaining difference is Underwater on Bako canopy at −8.36 LU. The mic has reached its +6 dB trim limit. There is no automatic compensation after placement. Quiet directions also stay quiet when the source contains little sound there.

Run the following from the repository root with Chrome and the project dependencies installed. It prints LUFS, the difference from Original and stereo sample peak for every take. Omit `--all` to measure only the three quick setups and Original. Browser decoding and the default room used for Scene can give slightly different values from the table.

```sh
node docs/field-recorder/levels.mjs --all
node --test tests/field-room.test.mjs
```

## Finding a direction

For the original aim experiment, each sound played for 700 ms on one input at −24 dBFS RMS. The following readings include the rest of its one-second slot. They are stereo output RMS in dBFS at the mic stage with a centered Long shotgun at 0 dB trim and 34% Room, before the mixer.

| Aim | Front left beep | Front right bloop | Rear right zipper | Rear left zap |
| --- | ---: | ---: | ---: | ---: |
| Front left | −34.8 | −61.4 | −63.7 | −62.0 |
| Front right | −58.5 | −37.7 | −61.8 | −64.0 |
| Rear right | −60.4 | −60.7 | −37.7 | −61.4 |
| Rear left | −57.8 | −63.3 | −61.1 | −38.0 |

The direction buttons use 10% Room and higher trim to bring the target forward. The regression test holds the input constant while aiming in each direction and checks for more than 18 dB separation. The mint bars show sensitivity. The orange meter reads the mic before Room, so it can move even when 100% Room and zero sends silence the result.
