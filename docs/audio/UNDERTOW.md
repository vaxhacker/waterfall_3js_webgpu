# UNDERTOW

Choose a channel in Mixer, open **Add effect** and select **UNDERTOW**. It also works on Return A, Return B and Master. Old scenes keep the same chains. Power bypasses this effect. Turning Mix to zero connects the dry signal directly.

Select **Drive**, **Tone**, **Shape**, **Gate** or **Feedback** to work on that part of all four bands together. Solo, Mute and M/S stay in view. Use **Routes** to turn the unit around. Pick Main or a band to connect A–D, sidechain or pins. **Used** brings together all connected destinations from the five groups. Choose **Controls** to turn back. The view switches instantly with reduced motion.

## First pass

1. Open **Shore break**, set Mix to 100% and solo Band 2. Drag the dashed lines on either side of 2 to choose where the band starts and ends. Moving right raises the crossover frequency. You can also drag the frequency tags at the top, even when two lines meet.
2. Choose a curve in the first red menu. Increase Gain and compare the three families in the second menu. Alt varies the curve and Bias shifts its center. Clean leaves these controls idle.
3. Turn Shape left to bring up quiet material or right to emphasize attacks. Set the strength with Body. Turn Amount up to hear the gate. The four gates respond to the same full-range input.
4. Add a little Feedback. Freq sets its pitch. Spread goes from crossed channels through mono to stereo. Lower Send if a tone keeps ringing.
5. Clear Solo. Set the balance of each band with Level, Wet and Pan. Use the global low-pass filter to soften the top end, then match Output to the bypassed sound.

A split is the upper edge of one band and the lower edge of the next. The band headings show the effective ranges. A later boundary cannot fall below an earlier one. A band with no width is off. Set Split 1 to 20 kHz for one full-range band. Solo overrides mute on active bands. In mid/side mode Pan balances the center and sides. Turning it fully right on a mono source can produce silence.

## Tone and Strike

Each band has its own **Tone** page. Bass and Air are shelves at 160 Hz and 8 kHz. Mid and Bite are bells at 800 Hz and 3.2 kHz. They shape the wet sound after distortion, including harmonics outside the band's input range. The feedback loop and the dry part of Wet stay unchanged.

Try **Strike** in the preset menu. Band 1 stays clean. When a low hit arrives, Band 2 drives harder. On the Tone page, turn Band 2’s Strike below zero to back off on those hits. The gold bar under the destination band shows the detector response. Change Detector to choose which band supplies the attacks. Solo Band 2 to hear the effect in isolation. Solo and Mute affect what you hear, so a muted band can still supply the detector. A closed frequency range supplies silence. Clean ignores Strike.

**Solid floor** keeps the bottom 180 Hz clean and blends a little drive into the upper band. **Side light** lifts the high side signal above 2.5 kHz. All three menu sounds can be stored on the keyboard.

## Performance

The twelve keys call up different programs. **Store** followed by a key replaces that key for this strip during the session. **Factory** restores the keyboard. The preset menu always has the original programs. Saving a scene saves the current sound, including Morph and bypass. The temporary keyboard assignments expire when the page closes.

Morph sets the transition time for multi-control edits. Drive curves crossfade and continuous controls glide. A single edit uses a short smoothing ramp. The three split controls retain their saved positions even if an earlier split temporarily covers them.

The display runs from bass on the left to treble on the right. The peach trace shows the input and the red trace shows the output. Drag a numbered handle up to raise that band's Level or down to lower it. Gain drives the distortion and compensates for some of the increase in volume. At high drive the result can get quieter. Mix below 100% keeps some of the full-range dry signal audible even in Solo.

Hold Shift for fine adjustments or double-click to reset. Focus a handle and use the arrow keys for single steps, Page Up and Page Down for larger changes, or Home and End for the limits. The original dials are still available for numeric entry.

A segment spans the band's frequency range. Height follows Level, thickness follows its measured peak and brightness responds to the gate. A faint amber waterfall shows the last four seconds of output behind the traces, newest at the top. Reduced motion and forced colors turn off the scrolling history. The analyzer only reads a running insert while the display is visible. Moving a handle updates its position independently of the analyzer.

## Processing

UNDERTOW is an original WaterfallSim interpretation of the classic Ohmicide:Melohman interface. It uses its own curves, presets and artwork. The twelve selections include Clean. The remaining eleven have three variations each. The device does not import Ohm Force presets or implement the original MIDI key modes.

The worklet runs at twice the context rate. WaterfallMusic uses 4× oversampling below 80 kHz. A fourth-order Linkwitz–Riley network splits the stereo signal. All-pass sections match the phase of the parallel branches, including the dry blend. Crossovers and band levels glide at the internal sample rate. When a band closes, the clean signal moves to its neighbour while the processed contribution fades out.

The feedback lines use fractional delays and a bounded return ahead of the gates. The detector excludes the return. After the summed low-pass stage and dry blend, a linked peak guard limits the processed output at the host rate. The normal WaterfallSim Master limiter remains in place.

Run the focused DSP and save tests with `node --test --test-concurrency=1 tests/undertow.test.mjs tests/studio-inserts.test.mjs`. The UI and offline worklet checks are in `tests/studio-inserts-browser.mjs`.
