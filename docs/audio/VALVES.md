# Valve circuits in the Mixer

Try **Tape → Valve reel** on a steady Falls strip. Turn Tube post to zero, then move Tube pre from 4 to 18 dB. Listen for the first edge of each drop and for the softer sounds that follow. Then swap the two valve types and match Trim by ear. The 12AU7 has more room before the grid starts to draw appreciable current. **Headroom** is a gentler starting point for a full mix.

Each socket reads the idle plate voltage and current. These values come from the same DC solve that starts the audio processor. They describe the operating point with no input, even during playback. The VU meters show the actual audio level. Cathode scales the cathode resistor. Sag scales the feed resistance between the 275 V supply and its reservoir. Both change the idle reading. On Tape the two sockets share these control settings. Their capacitor histories remain independent.

## Model and calibration

The reusable [triode](../../src/audio/triode.ts) is a common-cathode voltage amplifier. Each channel and each socket owns its charge, including the supply reservoir. There is no feedback from one ear into the other.

| Component | 12AX7 | 12AU7 |
| --- | ---: | ---: |
| Plate load | 100 kΩ | 22 kΩ |
| Cathode resistor at 100% | 1.5 kΩ | 1.2 kΩ |
| Supply resistance at full sag | 18 kΩ | 3.3 kΩ |
| Reservoir | 4.7 µF | 22 µF |
| Plate to grid | 2.4 pF | 2.2 pF |
| Plate to cathode | 0.9 pF | 1 pF |
| Idle plate at Cathode 100%, Sag 60% | 180.50 V | 160.93 V |
| Idle current at the same settings | 0.853 mA | 4.757 mA |

Both circuits use a 10 kΩ source with a 22 nF input capacitor, a 1 MΩ grid leak, 2.3 pF grid to cathode, 10 µF cathode bypass and 33 nF output capacitor into 470 kΩ. Full scale supplies 1.2 V peak before the selected grid drive. The output pad restores polarity, compensates small-signal gain and reduces the attenuation at higher drive. Large transients can still exceed full scale.

The plate follows [Norman Koren's triode equation and Table 1](https://www.i-t.com/blog/updating-norman-korens-tube-amplifier-design/improved-vacuum-tube-models-for-spice/). A 45 mV grid knee eases into the 2 kΩ conducting slope. At startup the capacitors are open for the DC solution. Each subsequent internal sample advances backward Euler capacitor models, eliminates the common cathode voltage, and solves the coupled grid and plate current equations with analytic derivatives and damped Newton updates. The solver accepts residuals below 20 pA. If it cannot converge within 24 iterations, it holds its last converged sample, preserves charge and counts the event.

A strong positive excursion charges the input capacitor and can suppress the following note. The cathode bypass and supply reservoir have different recovery times. Bias edits carry the AC part of each charge across changes in operating point. Switching valve families passes briefly through the device's original response. An unexcited ear stays exactly silent.

## Magnetic recording

Tape passes the input stage, record equalization, coating, playback response, surface wear and noise, then the output stage. Both valve solves and the coating run at twice the host rate between the existing interpolation and decimation filters. The dry side retains the delay compensation of the original deck.

The new [coatings](../../src/audio/oxide.ts) use a normalized Jiles–Atherton model based on [Chowdhury, DAFx 2019, sections 2–3](https://www.dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf). The Langevin equilibrium depends on field and magnetization. The reversible term follows the changing equilibrium. The irreversible term follows it only in the permitted direction. The code integrates toward a piecewise linear target in field space, dividing steep steps and handling reversals inside a step. It rejects static magnetization before wear can turn it into pulses. Tape Bias adjusts effective pinning and reversible response. Valve Cathode adjusts the electrical circuit separately.

These are original virtual circuits and tape formulations. There is no measured deck calibration, ultrasonic bias carrier, transformer, heater warm-up, microphonics or power amplifier model. The record and playback voltages are bounded at the digital input for numerical protection. Original remains the default for the two sockets and the stock.

Run `node tests/tape.test.mjs` for DC load lines, grid conduction, nonlinear memory, changing controls, silent channels, remanence, preset recall and the original output fingerprints. The browser Tape render checks the minified worklet on Master and a return, including the original wire when bypassed.
