# One channel in two places

Opening an instrument in **Apps** shows its own controls first, then its linked strip, then the optional effects in signal order. In **Mixer**, select the name above a fader to see the same chain. Folding the instrument or closing the window leaves playback alone. Use the vertical Mixer strips for balancing more than one sound.

**Tone** adjusts the built-in strip. **Add effect → Equalizer** inserts the detailed spectrum editor. Browsing effects or searching for a band on a channel with no EQ leaves the sound untouched. Add an effect to start editing that instance. Reordering inserts changes the signal path, and removing one keeps its tuning available for reinsertion.

## Shared sources

Twenty-five instrument editors feed 21 sources. Two returns and Master bring the console to 24 strips. In a linked-window check, switching Drone off at levels 12, 37 and 19 and restoring it in Brïn Éo after a pan edit used to bring it back at 20, 0 and 0. Now both editors return to 12, 37 and 19. This memory belongs to the live session. Saving a scene with its source powered off still saves the actual off levels.

The check opened the 25 instrument editors in Chrome at 390 and 900 px. The linked controls updated in both directions without starting sound. The persistence trial checked 287 controls and 72 rack orders through scene files, share links and A/B recall.

## Processing cost

The bench used six batches of 80 warm console updates in desktop Chrome 154 with a suspended 48 kHz offline clock. The update time measures JavaScript on this machine. It cannot estimate output latency, sustained frame rate or a device's battery usage.

| Measurement | Earlier path | Revised path |
| --- | ---: | ---: |
| EQ settings read per update, clean inherited racks | 2,047 | 506 |
| Median update time on those racks | 82 µs | 23 µs |
| Meter analysers retained after readers close | 48 | 0 |
| Oscillators created at zero source levels | 19 | 4 |

On a live context, an unused meter releases its two analysers within two 750 ms audio-clock sweeps. Offline renders retain the last stereo block until the studio closes so the meter can report the result. Flat stereo variants avoid creating Mid/Side or Left/Right processing. Changing a band, auditioning it, reading the spectrum or bypassing the EQ still wakes the right path. The retiring filters disconnect after the 64 ms fade.

Channel mute keeps phase. Reducing Pad or Metal to zero for half a second releases its idle oscillators. After a long rest these voices restart with fresh phases. Brief zero crossings preserve the running voice.

## Signal checks

- The integrated Chrome run created 24 taps in each context. With no further updates a live graph released them all. The offline graph retained 24 until close, then released all of them. This catches both stale online work and a regression in which the APOLLO meter dropped to zero before its final reading.

- At 48 kHz an independent impulse test compared all 23 panned strips at hard left and right, −43% and +31%. It covered all four channel models, a −2 dB EQ trim, bypass, mute, solo and level floor. The largest magnitude error across 1,260 measurements was 0.00149 dB with no polarity errors.
- A 5.1 kHz solo audition after editing a flat band measured 0.70710663 RMS against 0.70710678 expected.
- Sixty-two orders matched serial reference graphs sample for sample. Across 870 EQ comparisons at 32, 44.1 and 48 kHz, the maximum error was below 0.008 dB. A +6 dB Master edit measured +5.99948 dB.
- The [Chrome audio tests](../../tests/audio.test.mjs) include [analog rendering](../../tests/analog-render.mjs), [channel tone](../../tests/channel-tone.mjs) and [effect placement](../../tests/return-chains.test.mjs). The [rack controls](../../tests/rack-ui.mjs) also have a browser journey. Test results are from software and emulated layouts. Listening on a physical output device remains a separate check.

[Studio map](../STUDIO-MAP.md) · [EQ](../audio/EQ.md) · [Effect chains](../audio/EFFECT-CHAINS.md) · [Playback stress test](PLAYBACK-17.md)
