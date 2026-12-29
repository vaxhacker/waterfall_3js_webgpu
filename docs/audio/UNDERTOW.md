# UNDERTOW

Choose a channel in Mixer, open **Add effect** and select **UNDERTOW**. It also works on Return A, Return B and Master. Old scenes keep the same chains. Power bypasses this effect. Turning Mix to zero connects the dry signal directly.

Select **Drive**, **Shape**, **Gate** or **Feedback** to work on that part of all four bands together. Solo, Mute and M/S stay in view. Use **Routes** to turn the unit around. Pick Main or a band to connect A–D, sidechain or pins. **Used** brings together all connected destinations from the five groups. Choose **Controls** to turn back. The view switches instantly with reduced motion.

## First pass

1. Open **Shore break** and solo Band 2. Move Split 1 and Split 2 to find the middle of the sound you want to drive.
2. Choose a curve in the first red menu. Increase Gain and compare the three families in the second menu. Alt varies the curve and Bias shifts its center. Clean leaves these controls idle.
3. Turn Shape left to bring up quiet material or right to emphasize attacks. Set the strength with Body. Turn Amount up to hear the gate. The four gates respond to the same full-range input.
4. Add a little Feedback. Freq sets its pitch. Spread goes from crossed channels through mono to stereo. Lower Send if a tone keeps ringing.
5. Clear Solo. Set the balance of each band with Level, Wet and Pan. Use the global low-pass filter to soften the top end, then match Output to the bypassed sound.

A split is the upper edge of one band and the lower edge of the next. The band headings show the effective ranges. A later boundary cannot fall below an earlier one. A band with no width is off. Set Split 1 to 20 kHz for one full-range band. Solo overrides mute on active bands. In mid/side mode Pan balances the center and sides. Turning it fully right on a mono source can produce silence.

## Performance

The twelve keys call up different programs. **Store** followed by a key replaces that key for this strip during the session. **Factory** restores the keyboard. The preset menu always has the original programs. Saving a scene saves the current sound, including Morph and bypass. The temporary keyboard assignments expire when the page closes.

Morph sets the transition time for multi-control edits. Drive curves crossfade and continuous controls glide. A single edit uses a short smoothing ramp. The three split controls retain their saved positions even if an earlier split temporarily covers them.

The upper display shows the selected parameter, two spectra and four red line segments. A segment spans the band's frequency range. Height follows Level, thickness follows its measured peak and brightness responds to the gate. The analyzer only reads a running insert while the display is visible.

## Processing

UNDERTOW is an original WaterfallSim interpretation of the classic Ohmicide:Melohman interface. It uses its own curves, presets and artwork. The twelve selections include Clean. The remaining eleven have three variations each. The device does not import Ohm Force presets or implement the original MIDI key modes.

The worklet runs at twice the context rate. A fourth-order Linkwitz–Riley network splits the stereo signal. All-pass sections match the phase of the parallel branches, including the dry blend. The feedback lines use fractional delays and a bounded return ahead of the gates. The detector excludes the return. After the summed low-pass stage and dry blend, a linked peak guard limits the processed output at the host rate. The normal WaterfallSim Master limiter remains in place.

Run the focused DSP and save tests with `node --test --test-concurrency=1 tests/undertow.test.mjs tests/studio-inserts.test.mjs`. The UI and offline worklet checks are in `tests/studio-inserts-browser.mjs`.
