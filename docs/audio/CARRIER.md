# Divine Moment of Truth

This window plays the original [Carrier pair](../../src/simulation/instruments/carrier/carrier.ts). Opening it leaves playback, source level, the mixer and the current scene alone. With audio running, bring up **Level** gently to hear the pair. Closing the window leaves it playing. Bring Level to zero for silence.

## Hear the beat

1. Apply **Pure carrier** and turn **Spread** down to zero.
2. Set **Pitch** to 220 Hz and **Beat offset** to 1 Hz. As the two waves move in and out of phase, their combined sound swells once a second.
3. Move **Spread** up to separate the tones across the stereo field. At full spread the source sends one tone to each ear before the mixer.
4. Set **Sweep** to 12 semitones. Tone I now travels from 110 to 440 Hz. Tone II stays 1 Hz higher. **Period** sets the time for a full sweep and has no effect at zero sweep.

## Play the ribbon

Touch a pitch or slide horizontally. The marks are a semitone apart, with every A labeled. The ribbon tunes continuously between marks. The gold diamond gives Tone II’s position. With Overtone up, the two rows of dots mark upper partials within the playable range. Their brightness follows the harmonic weights and the Overtone control. Drag up to widen the beat offset or down to narrow it. Start on the glowing marker to bend only the offset. **Escape** restores both values during a drag.

With the ribbon focused, **Left** and **Right** move by a semitone. Hold **Shift** to move by 0.1 Hz. **Up** and **Down** adjust the beat by 0.1 Hz. **Home** and **End** reach 45 and 3600 Hz. Select a dial value for exact entry. Double-click a dial to restore its default.

**Glide** smooths moves to a new pitch. With glide above zero, bringing a silent pair into the mix starts it an octave below the target. **Overtone** blends the two pure waves with their upper partials. Pitch, beat and sweep timing are independent of the shared musical root and tempo.

## Read the display

The two frequencies are targets before glide and sweep. The middle reading gives the time between alignments of the two waves. The ribbon shades Tone I’s sweep and prints its full endpoints even when they extend past the playable scale.

Two sevenfold flowers preview tuning, spacing and overtones. Their angle follows Pitch with Glide during live edits. Sweep changes the radius. Spread separates the flowers and Overtone brings out the inner loops. Their rotation illustrates beating up to two cycles per second for legibility. The preview does not track oscillator phase. The outer arcs show the **measured** left and right peaks on Carrier’s dry channel before Master, from −60 to +6 dBFS. Room and tape sends can remain audible with Dry off. Hiding the display, pausing or choosing reduced motion stops polling.

## Recall a tone

Choosing a **Carrier preset** changes seven tuning controls and preserves a Level you set. While Carrier is silent, a preset also [sets its level](MIXES.md#new-sounds-find-their-level). It leaves all other voices, sends and automation routes intact. The four original scene mixes remain separate.

| Carrier preset | Matching mix | Tone I | Offset |
| --- | --- | ---: | ---: |
| Pure carrier | — | 220 Hz | 0 Hz |
| Slow ascent | Divine Moment of Truth | 440 Hz | 1.7 Hz |
| Prism pair | — | 329.6 Hz | 5.3 Hz |
| Prism tide | Prism tide | 329.6 Hz | 5.3 Hz |
| Low mirror | — | 98 Hz | 0.7 Hz |
| Folded halo | Folded halo | 98 Hz | 0.7 Hz |
| Clear return | Clear return | 220 Hz | 0.4 Hz |

## Verification

[Unit checks](../../tests/carrier.test.mjs) cover the seven distinct tunings, the original scene link, exact values, silence and routes after a save, ribbon limits and keyboard edits. [Browser checks](../../tests/carrier-device.mjs) exercise the controls, idle and reduced-motion behavior, three themes, 245–930 px panels and a 48 kHz stereo offline render. The browser test feeds known peaks to the display and renders the actual sound separately.

The local Chrome run measured 220 and 225 Hz before a live edit and 440 and 445 Hz afterward. With a 12-semitone sweep and four-second period, the pair kept the 5 Hz separation at both extremes. The highest absolute sample across the seven tunings and two full-level stress cases was 0.113 before mixer processing. Level zero and the end of the stop fade both produced digital silence.
