# Pedal, Amp and Cabinet

Choose a source, return or Master in Mixer. **Add effect → Guitar rig** appends **Pedal → Amp → Cabinet** in one edit. It appears when all three slots are free. Each effect also has its own entry. Reorder, bypass and remove them independently. Removed settings stay on that strip. Adding a device enables it and restores its default mix if it was fully dry.

## First pass

1. Try **Cabinet** by itself on a bright source. Switch between **Studio 1×12** and **Bass 4×10** with Room down. Point the mic off axis to soften the top end.
2. Put **Amp** in front of it. Start with **Daylight**. Turn Gain up to push the preamp, or keep Gain low and raise Master for output compression. Bring Trim down as you go so you can compare at similar levels.
3. Put **Pedal** first. Narrow Width, sweep Focus and listen for the band that breaks up first. Choose **Switchback** for a harder edge or **Torn paper** for a gated attack.
4. To keep a wide source, leave Mono off. Amp and Cabinet each have their own switch. Mono averages the two wet inputs. Dry stereo stays separate. Presets leave Mix, Mono and bypass alone.

The existing **Overdrive** is still available. You can also feed Cabinet from an existing distortion, put it on a send, or move it ahead of Pedal to change which frequencies reach the diodes.

## What the controls do

### Pedal

The input filter selects the frequencies that reach the nonlinear stage. At full Width it passes the entire input. Lower Dynamics compresses the input more as Drive rises. Overdrive retains a direct path around a feedback diode pair. Distortion limits the full amplified signal through a shunt pair. Fuzz has its own bias memory and level-dependent gate.

After clipping, Bass and Mid get narrower as you boost them. Select 500 Hz, 1 kHz or 2 kHz for the Mid knob. Treble adjusts a high shelf and Sub adds a 6 dB low shelf.

### Amp

Clean, Edge and Bass set the low cut, power headroom, presence frequency and load resonance. Gain drives the existing common-cathode 12AX7 or 12AU7 circuit. Cathode alters the resistor, Sag changes supply recovery and Follow lets loud attacks push the grid harder or ease off.

Bass, Middle and Treble share a passive network, so changing one affects the others. Presence shapes the signal reaching a push-pull emulation. Master drives that pair against a recovering supply, followed by a saturating transformer approximation. Source Ω sets the output impedance driving a modeled voice coil and mass-spring load. A larger value makes the resonance easier to hear. Trim changes level after this interaction.

### Cabinet

Each of the five synthetic responses combines a low-frequency resonance, cone coloration, breakup, a notch and a high-frequency roll-off. The dynamic and condenser choices add different presence and proximity curves. Far includes early reflections even at minimum Room.

Second mic blends in the other mic type. It points off axis when the main mic is centered, and on axis otherwise. Offset delays only the second signal by 0–5 ms. Start with a 50% blend and move Offset a fraction of a millisecond to hear comb filtering. Zero aligns the delay taps. Microphone filters still contribute their own phase shifts.

## Scope and checks

The preamp, tone ladder, diode RC state and reactive load use circuit or mechanical models. The power pair, transformer, fuzz, cabinets, mics and room use approximations. Cabinet uses no measured impulse responses. Its settings never change the electrical load inside Amp. This lets both devices work independently in any order.

Pedal and Amp run at 4× below 80 kHz and 2× at higher sample rates. Their dry and wet paths share the same oversampling filters, which introduce a small frequency-dependent phase delay. Cabinet runs at the host rate. The rack uses the original dry path at bypass or zero Mix.

Run `node --test tests/guitar.test.mjs` for response and scene checks. With Chrome installed, `EFFECTS=Pedal,Amp,Cabinet node tests/insert-response.mjs` compares each control at both ends of its range with a repeated reference. The interface suite exercises the picker, presets, bypass, reinsertion, narrow layouts and offline rendering through both returns, a source and Master.
