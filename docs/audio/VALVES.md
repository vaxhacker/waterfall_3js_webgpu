# Valve circuits in the Mixer

Try **Tape → Valve reel** on a steady Falls strip. Turn Tube post to zero, then move Tube pre from 4 to 18 dB. Listen for the first edge of each drop and for the softer sounds that follow. Then swap the two valve types and match Trim by ear. The 12AU7 has more room before the grid starts to draw appreciable current. **Headroom** is a gentler starting point for a full mix.

Each socket shows idle plate voltage and current until it has a live reading of supply voltage and grid current. Idle values come from the same DC solve that starts the audio processor. The VU meters show the actual audio level. Cathode scales the cathode resistor. Sag scales the feed resistance between the 275 V supply and its reservoir. Both change the idle reading. On Tape the two sockets share these control settings. Their capacitor histories remain independent.

## Model and calibration

The reusable [triode](../../packages/waterfall-core/src/audio/triode.ts) is a common-cathode voltage amplifier. Each channel and each socket owns its charge, including the supply reservoir. There is no feedback from one ear into the other.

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

The plate follows [Norman Koren's triode equation and Table 1](https://www.i-t.com/blog/updating-norman-korens-tube-amplifier-design/improved-vacuum-tube-models-for-spice/). A 45 mV grid knee eases into the 2 kΩ conducting slope. At startup the capacitors are open for the DC solution. Subsequent internal samples use a slightly damped trapezoidal capacitor model (θ = 0.501). The small amount of damping prevents alternating samples after overload at low rates. The processor eliminates the common cathode voltage, then solves the coupled grid and plate currents with analytic derivatives and damped Newton steps. On large changes the passive network and a linearized grid provide the initial estimate. The full current laws still determine the result. The solver accepts residuals below 20 pA. If it cannot converge within 24 iterations, it holds its last converged sample, preserves charge and counts the event.

A strong positive excursion charges the input capacitor and can suppress the following note. The cathode bypass and supply reservoir have different recovery times. Bias edits carry the AC part of each charge across changes in operating point. Switching valve families passes briefly through the device's original response. An unexcited ear stays exactly silent.

## Circuit check

The [ngspice fixture](../../tests/fixtures/valves.cir) is a second implementation of the two circuits. It uses a separate component for each capacitor, a behavioral grid diode, the plate law, and an adaptive time step. The audio processor instead eliminates linear nodes before solving the nonlinear pair. This checks the numerical implementation against the specified circuit. A particular physical amplifier would require its own measurements.

At 96 kHz internally the 12AX7 stage now comes within 0.06 dB of the small-signal reference at 20 kHz. The earlier backward Euler step lost about 0.80 dB there. The 12AU7 is within 0.004 dB. These measurements exclude the device's oversampling filters, tape stock, tone shaping and output mix.

Try a short hot note over a quiet held tone. In the reference a 1 kHz pilot at 75 mV peak jumps to 7.5 V from 5 to 40 ms and returns to 75 mV. The 12AX7 plate's 1 kHz component drops from 4.18 V to 0.34 V in the first 20 ms after the burst. The 12AU7 goes from 0.91 V to 0.71 V. This difference comes from capacitor charge and grid conduction. The amount of recovery on a musical source depends on its amplitude and frequency.

The automated checks in `tests/tape.test.mjs` use reference values from ngspice 42 and run without a SPICE installation. To reproduce them, run `ngspice -n -b /path/to/tests/fixtures/valves.cir` in an empty scratch directory. Files ending in 0 measure 12AX7 and those ending in 1 measure 12AU7. Subtract the 1 kHz reading from the other `response-` values. In the `recovery-` data take the mean and twice the magnitude of the mean complex 1 kHz Fourier coefficient of the plate voltage in each test window. Include the first sample and exclude the endpoint.

## Reading a valve

Stopped audio shows **Idle**, the calculated plate voltage and current. A live socket shows **B+**, the mean supply voltage of its left and right stages, and **Grid**, the higher of the two grid current peaks in milliamps with a 120 ms exponential release. Point at the socket to check the supply change relative to its DC level. Plate and supply are different voltages.

Start with a 12AX7. Play a few separated hits, increase Grid until the current pulses, then increase Sag and listen to the recovery after a hit. Compare against a 12AU7 at the same output level. On Tape and SPACEDUB, bring the corresponding record or playback drive above zero to engage its socket. On Bitcrusher set the socket position to Both to see the signals entering and leaving the converter.

Each meter observes the selected circuit and discards unavailable, invalid or mismatched readings. The display returns to Idle on bypass or stop. The original path has no valve. A hidden strip stops asking for readings. Tape and Bitcrusher stop live reports within 400 ms of their last request. Offline measurement keeps its continuous reports.

Run `node --test tests/valve-meters.test.mjs` to compare identical input with and without readers on all eight processors, including [RIPTIDE and MISTBANK](RIPTIDE-MISTBANK.md).

## Magnetic recording

Tape passes the input stage, record equalization, coating, playback response, surface wear and noise, then the output stage. Both valve solves and the coating run at twice the host rate between the existing interpolation and decimation filters. The dry side retains the delay compensation of the original deck.

The new [coatings](../../packages/waterfall-core/src/audio/oxide.ts) use a normalized Jiles–Atherton model based on [Chowdhury, DAFx 2019, sections 2–3](https://www.dafx.de/paper-archive/2019/DAFx2019_paper_3.pdf). The Langevin equilibrium depends on field and magnetization. The reversible term follows the changing equilibrium. The irreversible term follows it only in the permitted direction. The solver integrates in field space and finds the point inside a step where the domains begin to move irreversibly. It carries magnetization and the equilibrium slope into the next step. It rejects static magnetization before wear can turn it into pulses. Tape Bias adjusts effective pinning and reversible response. Valve Cathode adjusts the electrical circuit separately.

![Hysteresis loops at zero bias, and numerical error for both formulations](panels/coatings.webp)

### Checking the coating

[The independent test](../../tests/oxide.test.mjs) solves equation 18 of the paper above with a fourth-order Runge–Kutta method. A field step in the reference is at most 0.002. The real-time model uses a midpoint estimate of pinning and a quadratic equilibrium path. Field increments normally stay within one third of a unit. Even a single jump from −8 to +8 needs at most 32 steps. Each channel has its own state.

For implementation checks, let `q = 3(H + αM)`. Evaluating `L(q)/q` directly by its continued fraction near zero keeps both the Langevin function and its slope well conditioned. The susceptibility term accounts for the change to the effective field caused by magnetization within the step. On the active segment of width `z` in relaxation lengths, the three weights for the initial gap, linear travel and curvature are `1 − exp(−z)`, `1 − (1 − exp(−z))/z` and `(1/2 + 1/z) × (1 − (1 − exp(−z))/z) − 1/2`. The solver evaluates their common [6/6] Padé form so these differences stay accurate even for very small `z`.

The plot uses two full sine cycles with 8, 16, 32, 128 or 512 internal samples per period at 96 kHz. Try both formulations at bias −100%, 0% and +100% and peak fields of 0.1, 0.5, 2, 5 and 8. Each point is the largest relative RMS magnetization error in the second cycle across 30 combinations, including the endpoints. The earlier integration at `53f2a7a9b` reached −51.65 dB. The revised worst case was −90.97 dB. The left plot uses a peak field of 2. At the falling zero crossing, Ferric retained 0.0815 units and High output retained 0.0415. Playback rejects static flux.

Run `node --test tests/oxide.test.mjs tests/tape.test.mjs` for both full cycles, nested reversals, a finer reference step, moving bias and release to the original audio. This comparison measures integration error within the same physical model. It gives no noise floor, perceptual score or measurement of a production deck.

These are original virtual circuits and tape formulations. There is no measured deck calibration, ultrasonic bias carrier, transformer, heater warm-up, microphonics or power amplifier model. The record and playback voltages are bounded at the digital input for numerical protection. Original remains the default for the two sockets and the stock.

Run `node tests/tape.test.mjs` for DC load lines, grid conduction, nonlinear memory, changing controls, silent channels, remanence, preset recall and the original output fingerprints. The browser Tape render checks the minified worklet on Master and a return, including the original wire when bypassed.
