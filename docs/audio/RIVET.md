# Rivet · Drum patterns

Open **Drums** in the mixer or **Rivet** in Apps. Turn on audio and start playback when you want to listen. Raise **Drum level** and choose **Factory kit**. Pull beat 3 down, then raise it above 100%. Listen for the quieter third beat and the return of the full kick in the next bar. **Undo** restores the previous velocity stroke. **Reset velocity** returns all eight beats to 100%.

## Reading the pattern

Each numbered column covers one beat of a two-bar phrase. Four subdivisions within that beat show sixteenth notes. Taller marks are stronger strikes, caps indicate accents and closely spaced marks show doubles or rolls. An empty outline is a possible fill. A quiet ghost remains visible at zero. The moving line follows the current step on the shared audio clock. A change to a strike already queued for playback takes effect on its next pass.

**Pattern** changes the groove. **Rotate rhythm** shifts that groove under the eight fixed beat positions. **Glitch fills** and **Fill seed** determine which optional strikes play over four passes of the phrase. **Ghost notes** changes the strength of the softer strokes. Try **Side street** for ghosts. The Classic groove retains its original optional hat rolls.

**Drum kit preset** recalls the generator, kit balance and velocity contour immediately. It preserves a Drum level you set, Wood pulses, mutes, sends, modulation assignments, tempo, swing and the three Euclidean rings. While the drums are silent, a kit also [sets its level](MIXES.md#new-sounds-find-their-level). **Factory kit** returns the kit to Classic. Agate’s broader **Beat** presets still recall their original rings, tempo, swing, drum pattern and level. They leave the eight velocity values in place.

## Shaping the sound

- Drag up and down on one fader or sweep across several. Escape cancels a stroke. Double-click a fader to return that beat to 100%.
- Select the number under a fader or focus the fader from search to edit that beat. Left and right select a beat. Up and down adjust it. Home gives 0% and End gives 125%.
- Click the selected beat’s value to type a percentage. A–D and SC target that beat. Hold a mapping or press the down arrow on it to edit its amount and range. A line across the fader marks the live result while the cap stays at the saved value.
- **Drum tuning** and **Drum decay** shape the three kit voices. Each voice has its own trim. **Wood pulses** adds an independent pitched part on a 17-step cycle. The Drums strip controls both the kit and wood.
- The lines below Kick, Snare and Hi-hat show modulation signals. They follow the generated strikes, per-beat velocities and trims, even when the strip is muted. **Accent release** shapes these signals. Use the mixer’s strip meter to check sound level.

## Reproduction and checks

The [generator](../../src/simulation/instruments/drums/break-score.ts) multiplies each generated hit by its voice trim and the current beat’s velocity before attenuating repeats. A beat at zero also suppresses its modulation triggers. The timing, seeded fill sequence and 1/7-step roll spacing remain unchanged. Older scenes receive 100% for each velocity. The noise used by the snare and hats is still generated afresh.

The [unit tests](../../tests/break-score.test.mjs) exercise all ten patterns, signal timing, saved scene links, A/B slots and mappings. The [Chrome checks](../../tests/break-device.mjs) cover painting, keyboard and touch controls, preset scope, visibility and layouts from 245 to 1060 pixels. Offline renders isolate the kick on the real Drums strip at 32 kHz and exercise the dense kit at 48 kHz. Pass a second argument of `true` to `checkBreakDevice(page, true)` to capture device screenshots in `.cache/rivet/`.
