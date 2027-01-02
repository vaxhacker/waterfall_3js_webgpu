# Listening to the vintage equalizers

## What is passive in WaterfallSim?

The 1.18 **Passive** switch is a curve recipe. The later **Program, Broadcast, Cinema and Air Coil** designs capture a real property of an isolated coil circuit. None of the eight Tone choices solves a shared, loaded network. Keep them for scene recall. **EQ+** adds five original passive filter circuits and ten console or bus designs. Only the raw filter networks are passive. Recovery gain, output trim and color are separate stages.

Select a source, return or Master in Mixer. Choose **Add effect → EQ+**. Each strip can have one EQ+ alongside the regular Equalizer. Use the model menu to pick a circuit. The model menu recalls the last settings used for each circuit in this panel. Press **Store A** to remember the current settings, then **Try sound** to hear the example. Press **Swap A/B** to compare the two. Open **Options** for the amplifier and circuit settings, then **Response** to see the live curve.

Drag a knob to turn it. Hold Shift for smaller moves. Use the readout beneath a stepped frequency knob to select a tap directly, or use the arrow keys on a focused knob. Double-click a knob to reset it. Choose the shape and damping from the band menus. The attached Vintage editor also offers illustrated settings.

Drag the EQ+ header above Tape to shape the sound going into the tape. Move it below Tape to shape the result. Bypassing Tone leaves EQ+ in place. The rack’s minus button removes EQ+ and keeps its tuning for reinsertion. A saved strip EQ+ appears first and stays on its original signal path until you move or remove it.

In Waterfall Music, search for **EQ** in Add Device. **Equalizer** opens the eight-band parametric EQ. Choose **EQ+** to browse the circuits and see each panel before adding it. **Load example** sets the knobs for that circuit. The preset list shows saved settings for the selected circuit. You can use both devices on the same track.

**Tracking Four** and **Spillway EX** have a Curve control. New boards start on Calibrated. Older songs and presets use Original. Tracking Four uses measured mid-band gain and width. Spillway EX uses joint Lift and Cut curves and a coupled high boost and shelf cut with Makeup on. Raw uses the passive network. The measured responses were taken at 48 kHz with color off. Other rates, tap positions and driven stages can differ.

### Spillway EX and Albion EX

The two EX boards have their own names in EQ+ and in the rack's Vintage menu. **Try sound** gives each one a starting mix. A saved Spillway or Albion still recalls the original board. To start the listening copy on Spillway EX with both examples a click away, run `node tests/vintage-listen.mjs --ex` and open `.cache/Vintage.html`. Press Escape to reach Play and the example buttons. **Open controls** returns to your current settings.

**Spillway EX** takes its control layout from the [PSP NobleQ family](https://www.pspaudioware.com/products/psp-nobleq). Start on River falls. Switch the recovery amplifier to Clear, leave Makeup on and turn Lift and Cut together. Shift moves the cut up or down an octave. Switch the entire Bass group out and in to check the low mids. Each of the next three switches selects Out, Boost or Cut while keeping the amount. For air without as much hiss, boost the 10 kHz peak and cut the 7 kHz shelf. For a softer edge try Valve. Start with the 12AU7, then change to the 12AX7 and match Output by ear. Adjust Cathode and Sag beside the valve readout to see how they affect idle plate voltage and current.

With Original selected, the input high pass places a series capacitor ahead of the loaded 3.6 kΩ pad. The marked corner assumes a neutral board, 150 Ω source and 1.2 kΩ load. The bass arms, mid and high RLC tanks and high shelf all share that pad. When the high tank boosts and the shelf cuts, the shelf control also raises the tank impedance and reduces its series resistance. At resonance the tank is purely resistive. The design solves for the required pad resistance at the nominal load, subject to wiper limits. With all other bands out at 48 kHz in Clear, Peak 7 and Width 3 give +6.27 dB at 10 kHz. Turning the 7 kHz shelf from 0 to Cut 6 leaves that center unchanged while 8 kHz falls from +4.56 to +0.40 dB. Changing the load or adding bands can move the center level too.

The [EX netlist](../../tests/fixtures/spillway-ex.cir) checks both filter solvers at 96 kHz before the recovery amplifier. Its settings include the example plus a 35 Hz high pass, with recovery and output gain removed. In Valve mode the input pad passes 30% of the recovered signal for the 12AX7 or 75% for the 12AU7 into the [shared common-cathode circuit](../../src/audio/triode.ts). The output restores the pad loss and feeds the magnetic line stage. The filter, valve and transformer run at the same internal rate, 2× or 4×. The load resistor represents the amplifier input termination. The tube's grid current affects its coupling capacitor and supply, with no feedback to the passive filter.

**Albion EX** follows the [PSP ClassicQ family](https://www.pspaudioware.com/products/psp-classicq). Compare the four shelf taps at either end, then engage High Q for a resonant edge. The extra Low mid has two widths. Sweep covers 50–1,000 Hz or 500 Hz–10 kHz with ×10. Auto Q increases selectivity with boost or cut, reaching the selected Q at ±20 dB. With Auto Q off the dial gives the same width at every setting. All filters out leaves the amplifier, Output and Saturate active. Switch the entire board out for the dry comparison.

The console uses Waterfall's active filter sections with a shared supply, asymmetric Class A stage and magnetic output transformer. Output sits between the driver and the winding. Raise Output and listen to bass attacks, then set Magnetics to zero to isolate the winding's contribution. Saturate adds a separate smooth knee after the winding and works even with Class A and iron switched off. Keep Peak downstream for a hard ceiling. The plot shows nominal filters and trim only. Both EX designs use original Waterfall components and tuning. No commercial binaries, captures or measured hardware curves were used.

### Three listening passes

1. **River falls and Spillway.** Disable Tone, load Try sound, set Stage to Clean, keep Makeup on, store A. Turn Lift and Cut down together, then build them up separately. Hold Lift at 8 and move Cut from 0 to 6. Sweep Shift through ±1 octave. The bass tap stays at 60 Hz while the low-mid hollow moves. Swap A/B. Now change Load from 600 Ω to 10 kΩ. The whole curve changes. Raw lets you check insertion loss with Output at zero. Turn off RMS matching in the listening copy for this check.
2. **Glass cistern and Throat.** Set Hollow and Bite both to 1.5 kHz. Change Wide to Tight and move the upper tank to 2 kHz. Then compare Pinpoint with a deep cut near the same ringing partial. Listen to what happens to the body around the cut. For color alone, switch all three Red Room bands out and compare Iron, Triode and Clean at the same perceived loudness.
3. **Test strikes and Return A.** Use Skipping stones at 120 BPM. Open All repeats, select tap 3 and tap its spacing twice a quarter second apart. The first hit stays at 375 ms, the repeats advance by 250 ms. Go to Bank to bank to see the next generation cross the center. Switch Tap tone between Output only and Each pass on the same strike. Try Line 600 on the actual return to keep the dry source full range. In the listening copy the EQ is upstream of the send, so both dry and repeats change.

Drag a graph dot horizontally to choose frequency, vertically to change its associated amount. End cuts move horizontally. A dot rides the combined curve, so its height can differ from knob gain. Shift slows a drag, Alt holds frequency, Ctrl holds amount. On a phone, slide a knob sideways to turn it. A vertical swipe over the same knob scrolls the editor. The dots have a wider invisible touch target so the curve stays visible. Use the number boxes for exact values. The plot reports the linear response including recovery and trim, excluding the color stage, and previews settings even in bypass. It is not a live spectrum. A/B memory and per-model scratch settings last in the current editor. Scenes save the selected unit, its settings and its bypass per track. The individual controls have no modulation addresses yet.

### Listen without the level cue

Build the listening copy with `node tests/vintage-listen.mjs` and open `.cache/Vintage.html`. Pick a recording, select an EQ+ example, set Drive and choose **Blind comparison**. This plays the selected EQ+ with the same knobs forced on for both conditions, even if the live button was bypassed. A is Clean and B is Circuit. The delay stays out. A local worker renders each six-second excerpt once. Choose A, B or X as often as needed, then decide which reference X matches. Each replay starts on the same sample. X is fixed for a trial and is drawn independently on the next. The score appears after eight choices. Close or Escape stops the comparison.

Both references receive the same input. A fixed gain per stereo pair matches the combined RMS after processing. The target is at most 0.06 RMS, reduced for both references if necessary to keep each peak at or below 0.28. This preserves stereo balance and gain changes within the clip. It differs from the live Match RMS control. Equal RMS can still leave perceptual loudness differences. The comparison includes the change in sampling, band response, phase, component behavior and amplification. Use it to check whether you hear a difference, then decide which version fits the scene. The automated check verifies reference identity, levels and scoring. It supplies no listener judgments.

### Does a louder waterfall just scale the output?

With FFmpeg installed, run `node tests/vintage-measure.mjs --field waterfall 2`. Use `waterfall`, `cistern` or `spillway` and either `2` or `4`. The command reads only the three local field recordings. It uses seconds 5–11 at 48 kHz, the listening room fades and a shared stereo input peak of 0.45. It checks the six-second stereo level match described above. The decoder and resampler may differ slightly from a browser's.

For a level test use seconds 6–7 of the original recording after preparing that excerpt. Start the same board cold twice. Play once at the prepared level and once at one-eighth amplitude. Fit one scalar to the quieter stereo result by least squares. Subtract it from the louder take. A fixed linear EQ should cancel, including any phase shift or interaction among the bands. Report the remaining energy in dB relative to the louder output. This isolates level dependence from static tone shaping. The residual does not rank overall distortion or predict listener preference.

| River falls, 2× | Residual at 0 dB Drive | Residual at +12 dB Drive |
| --- | ---: | ---: |
| Spillway | −36.45 dB | −23.78 dB |
| Four Coils | −34.66 dB | −24.56 dB |
| Velvet | −42.73 dB | −30.05 dB |
| Cutting Room | −73.72 dB | −49.56 dB |

Across all 78 combinations of example, recording and internal rate, Clean canceled to the reporting floor. Circuit left a median residual of −37.87 dB at 0 dB Drive and −28.60 dB at +12 dB. All 78 residuals rose when driven harder. The six-second reference pairs differed by less than 0.00001 dB in combined RMS. This is a numerical result on these recordings. Some changes can still be very hard to hear.

## Audit of the eight existing Tone choices

Playback in `src/sim/analog.ts` uses the six sections from `analog-design.ts`. The measured values below are the preview response in dB at 48 kHz, all gain controls at zero and Mid frequency at 1 kHz.

| Tone | 40 Hz | 200 Hz | 1 kHz | 10 kHz | What the controls do |
| --- | ---: | ---: | ---: | ---: | --- |
| Clean | 0 | 0 | 0 | 0 | Two shelves and a bell. The flat setting uses a wire. |
| Passive | +1.707 | −0.547 | +0.023 | +1.250 | Low drives offset 92/270 Hz shelves with a built-in lift. High selects broad bell boost or shelf cut. |
| Class A | +1.091 | +0.335 | +0.130 | −0.166 | Fixed offsets, 380 Hz punch and 12 kHz shelf. No level-dependent amplifier. |
| Discrete | +0.244 | +0.373 | +0.113 | +0.498 | Three bells with gain-dependent bandwidth and fixed color offsets. |
| Program | 0 | 0 | +0.005 | +0.445 | Positive Low drives a 58 Hz shelf, a 172 Hz shelf at −0.42 times the move and a 310 Hz cut at −0.18 times the move. |
| Broadcast | 0 | 0 | 0 | −0.042 | Four mid taps and rounded 2 dB moves. Half steps round toward positive infinity. −9, −1, +1, +9 become −8, 0, +2, +10. |
| Cinema | −1.033 | −0.688 | −0.050 | −1.218 | Eight dialog taps, low rolloff, upper shelf and opposing edge bell. |
| Air Coil | +0.437 | +0.215 | +0.015 | +0.689 | Fixed 72 Hz lift and a 14.2 kHz peak opposing a lower shelf. |

For one loaded shunt, `Z = R + j(ωL − 1/(ωC))` and `H = Z/(Z + Rs)`. The legacy `coil()` derives Q from these two damping terms. Cuts match that voltage divider. Boosts implement the reciprocal curve. The test solves the divider independently, substituting the bilinear frequency with the center prewarped. Across 5,184 comparisons the maximum error was below 0.000000001 dB. This identifies the part of the emulation worth keeping.

Matching the center does not preserve bandwidth near Nyquist. At 12 kHz the isolated 14.2 kHz, +9 dB test bell gives +8.79 dB in continuous time and +5.46, +8.25, +8.40, +8.73 dB at 32, 44.1, 48 and 96 kHz respectively. The new circuits also use prewarping. Their treble response remains sample-rate dependent.

## Four networks and the test for interaction

The [original EQP-1A instructions, p. 4](https://www.sowter.co.uk/schematics/Pultec%20EQP%201A.pdf#page=4) distinguish the passive loss from the restoring amplifier. The [Pultec collection manual](https://help.uaudio.com/hc/en-us/articles/7183176266260-Pultec-Passive-EQ-Collection-Manual) describes the separate mid peak/dip and high/low cut workflows. The [Manley Massive Passive manual, p. 12](https://www.manley.com/s/MSMPX_manual_2018.pdf#page=12) describes interactions between parallel bands. These are design references. Component values below are Waterfall designs. No proprietary code, impulse responses, hardware measurements or plugin captures were used.

`vintage-network.ts` describes series paths and shunts in ohms, henries and farads. In Clean mode, at each edit it replaces reactive elements with trapezoidal companions and solves a small linear state transition from the terminating load back to the source. Both channels then run the matrix independently. The graph evaluates complex impedances directly. It shares the component definitions but never reads back the audio matrix to obtain a curve. Prewarping maps selected corners into the digital domain. This models ideal components with explicit resistive losses. It omits tolerances, core hysteresis and parasitic capacitance.

| EQ+ | Circuit and playing controls | Neutral raw loss | Pair under test | Largest interaction |
| --- | --- | ---: | --- | ---: |
| Spillway | 3.6 kΩ pad. RL bypass and RL drain, signed high tank with variable damping and a separate RC shelf. 11 bass taps from 20 to 300 Hz, 10 high taps from 1.5 to 14 kHz. | 12.31 dB | Lift × Cut | 1.254 dB |
| Throat | Two 2.7 kΩ pads with separate resonant bypasses and one rejecting branch between them. Lower lift 120–1,000 Hz, dip 200–5,000 Hz, upper lift 1–7 kHz. | 15.00 dB | Lower lift × dip | 1.833 dB |
| Line 600 | Doubly terminated series C / shunt L and series L / shunt C with loss resistors. Independent off positions and 6 or 12 dB/octave. | 6.02 dB | 1 kHz low cut × 1.2 kHz high cut | 3.468 dB |
| Four Coils | Four tanks share one 4.7 kΩ pad and return. Each has eight taps, four damping settings and signed travel. Lifts bridge the pad, cuts feed ground. | 14.05 dB | Coils 1 × 2 | 1.208 dB |

Raw loss uses neutral controls and default terminations. The test for interaction uses the example settings at 48 kHz, varying only the named pair between 0 and 8 or off and in. For each frequency calculate `dB(both) − dB(first) − dB(second) + dB(neither)`. A cascade of independent sections cancels, even if both are strongly colored. On Tone the available Low × High control pair canceled within 0.000000000001 dB on every model. These are different control pairs. The test detects non-additivity and cannot rank musical quality or establish passivity on its own.

For passivity, treat input as open-circuit RMS source voltage. Available source power is `Vin²/(4 Rs)`, delivered load power is `Vout²/Rload`. Check `4 Rs |H|² / Rload ≤ 1` with recovery off, Clean and unity trim. At four rates, 96 seeded or extreme states per network per rate and 81 frequencies per state, all 124,416 checks passed. The largest sampled ratios were 0.5699, 0.1781, 1.0000 and 0.6506 in table order. A separate impulse-energy bound checked all 1,536 states. These are finite checks, backed by the positive R, L and C construction. Makeup inverts the **neutral** divider for the chosen terminations, preserving the effect of moving the controls. Changing a reactive bypass can then sound like a boost.

### Independent check against physical drawings

[Four ngspice networks](../../tests/fixtures/vintage-passive.cir) describe the example settings as individual resistors, capacitors, inductors, ground nodes and load terminals. They are a separate hand transcription of the Waterfall circuits. The [stored voltages](../../tests/fixtures/vintage-passive.dat) come from ngspice 42 in batch mode. The netlist header gives the two commands to regenerate them. Running the unit suite needs no installation of ngspice.

The AC sweep uses 37 frequencies from 20 Hz to 20 kHz, loads of 600 and 1,200 Ω, four output rates and three solvers or rate settings. The prewarped component values are evaluated at their design rate. An AC frequency `f` maps to `F atan(π f/F)/π` in the sampled impulse at internal rate `F`. Compare real and imaginary voltage, with recovery and trim off. Clean uses the audio kernel. Circuit uses a −100 dBFS probe on the internal branch solver before downsampling, at zero drive in dB and with bias, wear, spread and magnetics zeroed. The test undoes the 6 Hz output coupling pole. Across 3,552 comparisons the largest errors were below 0.000034 dB and 0.00014°. This tests both solvers against the same intended circuit. It cannot verify a physical piece of gear.

**How close is the response at the same Hz?** Repeat the sweep at 48 kHz into 1,200 Ω without frequency remapping. Compare to the continuous-time drawing with its component values evaluated in the limit of a very high design rate. Below are the largest absolute differences in dB among the sampled frequencies through 10 kHz and through 20 kHz respectively. The 10 kHz figure covers the lower part of the same grid.

| Example | Clean | Circuit 2× | Circuit 4× |
| --- | ---: | ---: | ---: |
| Spillway | 1.004 / 2.167 | 0.236 / 0.567 | 0.058 / 0.142 |
| Throat | 0.013 / 0.013 | 0.0034 / 0.0035 | 0.00086 / 0.00090 |
| Line 600 | 1.960 / 17.698 | 0.451 / 2.668 | 0.111 / 0.613 |
| Four Coils | 0.729 / 1.816 | 0.168 / 0.482 | 0.042 / 0.121 |

The largest discrepancy is deep in the stopband of Line 600's 4 kHz low-pass. At 20 kHz Clean rolls off about 17.7 dB further than the continuous-time drawing. Oversampling moves the sharp bend closer to the higher internal Nyquist frequency. These are linear, small-signal results isolated from input and output resampling. Real playback in Circuit also has the nonlinear behavior below.

## Circuit mode and rack placement

![Spillway with the loaded network, line controls and circuit amplifier](VINTAGE-SPILLWAY.png)

New EQ+ units start with their circuit enabled. The EX panels label it **Valve** or **Class A + iron**. The last group of knobs shows the active circuit. Use it to vary bias, magnetic behavior on iron-equipped units, component age and left/right spread. Start with spread at zero for exact tracking. Store A, raise Drive, listen for the second strike after a loud hit, then try the same knobs in Clean. Compare with Output adjusted to the same perceived level. A passive test needs Clean, Raw, Output at 0 dB and RMS matching off.

Inside another movable effect open **Vintage**. The initial choice is Velvet with neutral bands. Switch it in for a small change or choose a different model. **Try sound** loads the model's full example. EQ+ and each rack effect have separate choices. The effect stage follows the device's mix output, except Peak where it precedes the ceiling. It switches out on host bypass, zero wet mix or removal. It colors the whole device output at nonzero mix. Removing a device retains its tuning for reinsertion. Remove inside the vintage editor clears just its board. Empty slots cost no audio processors. A first placement uses the existing rack crossfade. Edits crossfade filter states over 16 ms. A circuit change can reset the new stage's magnetic and supply memory.

The original thirteen models use four amplifier families with separate parameters for each unit. They use half-band interpolation and decimation. **Oversample** runs the complete Circuit signal path at 2× by default or at 4×. Higher resolution can help a bright, driven strip and takes about twice as much processing. Switching rates also changes the nominal treble response and phase. These are normalized signal models. Manufacturing variation is deterministic. The bias, age, coil and headroom scales are design choices.

| Path | Behavior in Circuit |
| --- | --- |
| Spillway, Throat, Velvet | A biased three-halves-power plate characteristic with cutoff and a bounded response. Positive overdrive shifts the grid operating point. Throat has input iron, the others have output iron. |
| Line 600, Long Throw, Nine Stops | Opposed devices with symmetric bias. Differential drive cancels even-order terms at nominal settings. Line 600 and Nine Stops see the magnetic stage first. |
| Four Coils, Albion, Red Room, Balance | An asymmetric Class A stage normalized for local slope. Albion drives the stage from an input transformer, Red Room omits iron, and Balance uses stronger linearization. |
| Pinpoint, Tracking Four, Cutting Room | Differential soft limiting with separate positive and negative swing, output slew and increasing available headroom. No transformer stage. |

The four original passive designs recompute branch currents at each internal sample in Circuit. The Norton equivalent of each inductor uses its prior current to estimate incremental inductance. Copper loss rises with wear, while the amplifier's current draw changes the terminating conductance. Capacitor voltage and inductor current histories remain separate. The other nine keep the digital band laws. A band’s incremental voltage is bounded by available swing outside its pole recursion. Components shift with age and channel spread. The graph shows nominal linear magnitude at the internal rate. It excludes these nonlinear and tolerance effects.

Input or output iron integrates a low-frequency field, uses a bounded play operator for magnetic memory, then blends in frequency-dependent loss. The active stage has limited slew, a level-dependent supply with asymmetric recovery and a DC blocker. The [DAFx study of a Class A stage](https://www.dafx.de/paper-archive/2010/DAFx10/CohenHelie_DAFx10_P45.pdf), [transformer modeling study](https://www.dafx.de/paper-archive/2011/Papers/05_e.pdf) and [power supply modeling notes](https://www.ampbooks.com/mobile/dsp/power-supply/) motivate separating these mechanisms. This implementation makes approximations at the signal level. Only Spillway EX solves the plate voltage. The models omit thermal history and use estimated magnetic parameters. The raw power bounds apply to Clean only.

### Drive, bandwidth and folded harmonics

A full-scale sample represents one model volt at unity. The driver tracks peak input with a faster charging path and slower drain. A second smoothing pole reduces ripple. Above half the headroom, the model needs time to charge the input capacitance. For excess voltage `v` and per-sample slew limit `s` the time constant is `τ = 1.5 v / s` internal samples. Apply a one-pole low-pass with coefficient `2 / (1 + √(1 + 4τ²))` before the nonlinear cell. This matches the low-frequency curvature of the equivalent RC section. It limits fast excursions into the grid or transistor stage. There is also a hard maximum output slope. These constants are design choices. Loud material can darken and recover over time.

To repeat the sweep run `node tests/vintage-measure.mjs --folds 48000`, then repeat at 32000, 44100 and 96000. Use the starting bands and a sine of 0.25 peak. Frequencies are odd bins 5 through 29 of a 64-sample period, stopping at 21 kHz. After at least 125 ms to settle, average 64 periods. Sum the power in all bins except DC, the fundamental and in-band integer harmonics. Report that power relative to the fundamental in dBc. More negative indicates less folded energy. Gain of the fundamental is reported separately. Coherent averaging misses nonperiodic noise and folds that coincide with true harmonics.

| Drive | Path | Measurements | Median | Worst |
| --- | --- | ---: | ---: | ---: |
| +9 dB | Prior 2× | 559 | −99.54 | −46.41 |
| +9 dB | Current 2× | 559 | −99.54 | −46.41 |
| +9 dB | Current 4× | 559 | −116.32 | −69.59 |
| +24 dB | Prior 2× | 559 | −27.76 | −4.81 |
| +24 dB | Current 2× | 559 | −60.48 | −30.92 |
| +24 dB | Current 4× | 559 | −80.22 | −54.48 |

The earlier revision `3c8a80a63` used an instantaneous input and hard output slew cap. In the 2× comparison the fundamental changed by at most 0.03 dB at +9 dB Drive. It fell by up to 3.80 dB at +24 dB. Some individual bins get worse, even though the worst cases improve. The unit test checks 260 combinations of rates, frequencies, drives, models and internal rates, including the worst cases and bounds on the fundamental. Actual results depend on band settings and input.

For a rough cost check, one stereo second at 48 kHz with example settings and +9 dB Drive took 34–45 ms at 2× and 68–89 ms at 4× on the test machine. The prior 2× designs took 35–42 ms. These are per-board medians for Spillway, Line 600, Four Coils, Albion and Cutting Room, seven warm Node runs each in blocks of 128 frames. They exclude the rest of the scene, browser scheduling and model changes.

### Level sweeps and reference fitting

Run `node tests/vintage-measure.mjs program` for a normalized sweep of the Spillway example at 48 kHz. It covers 64, 252, 1,000, 4,000 and 7,200 Hz at −36, −18 and −6 dBFS peak. Each trial starts cold and measures the final 250 ms of a 750 ms tone. Frequency bins are 4 Hz apart. The output includes fundamental gain in dB and H2 and H3 in dBc. The test suite also probes the 296 Hz product of 500 and 704 Hz, overload recovery, independent ears and the residual effect of a prior loud tone.

For reference fitting, run `node tests/vintage-measure.mjs program captures.json`. The JSON object takes `rate`, a `values` object overriding example dials and a `readings` array of at least three measurements. Each row needs `hz`, `input` in peak dBFS and `gain` in dB. Optional `h2` and `h3` values are in dBc. Use the same source level, load and dial positions. Calibrate interface loopback first. The tool fits only a constant output trim within the actual dial limits, then reports signed residuals and RMS gain error. For Albion EX with the line stage or saturation enabled, the tool measures the proposed trim again because the output pot changes the level driving those stages. Test the chosen trim on held-out frequencies and levels. The automated fixture recovers a known −3.7 dB offset. No hardware or commercial plug-in capture was supplied. The fixture verifies the fitting procedure only.


## What the PSPaudioware manuals changed

The scope was the [catalog’s EQ and delay families](https://www.pspaudioware.com/products), related strip modules and one legacy bundle, 21 manuals. I reviewed the control, display and routing sections and checked illustrated panels and signal-flow diagrams. Page numbers here count PDF pages. A manual establishes control behavior. It cannot establish a precise transfer curve, component values or a distortion spectrum. The right column describes the local implementation.

| Manual | Useful distinction | Waterfall implementation and limits |
| --- | --- | --- |
| [NobleQ and ex, pp. 5–9](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20NobleQ%20Operation%20Manual.pdf#page=5) | Separate bass boost and attenuation. Peak width affects height. The two high controls can pull opposite ways. The ex version adds a mid and a ±1 octave shift for the bass cut. | **Spillway** separates both bass moves, uses an adjustable RL corner ratio and dissipates more energy as Width rises. The two signed high controls share a load. **Spillway EX** adds a middle tank, high pass, switchable polarities, coupled treble tuning and selectable output valves. |
| [ClassicQ and ex, pp. 5–8](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20ClassicQ%20Operation%20Manual.pdf#page=5) and [ClassicQlite, pp. 5–6](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20ClassicQlite%20Operation%20Manual.pdf#page=5) | Restricted low and high choices make the continuous 50–1,000 Hz sweep and ×10 switch useful. Auto Q, a second mid on ex and amplifier options separate the larger units from lite. | **Albion** has four taps on each end, 20–400 Hz high pass, two mids, ×10, a variable Q and gain-dependent narrowing. Punch raises shelf resonance. **Albion EX** adds five Q stops, the filter switches and separate line and saturation controls. |
| [McQ, pp. 5–7](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20McQ%20Operation%20Manual.pdf#page=5) | Overlapping mids from 70 Hz–7.2 kHz and 100 Hz–16 kHz, width selection, bell/shelf ends and switchable gain ranges. | **Long Throw** switches ±10/20 dB ends and three shapes. Mid Q varies with squared gain. Both cuts can be engaged independently. The upper sweeps stop at 15 kHz here. |
| [Datamix A567, pp. 10–13](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20Datamix%20A567%20Operation%20Manual.pdf#page=10) | Boost and cut have different shapes. Test a sharp high boost against a shelf cut. Switching a band out is different from bypassing the whole preamp. | **Red Room** has three stepped bands with independent in switches, ±16 dB, asymmetric bass, increasingly narrow mid cuts, a Sharp resonance and a small bass lift at neutral. The stage can still run when all bands are out. |
| [E27 and PA11, pp. 10–15](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20E27%20Operation%20Manual.pdf#page=10) | Nine positions per band encourage quick choices. Broad overlap, ±16 dB and independent outer shapes make three bands useful. A separate module handles preamp duties. | **Nine Stops** uses three banks of nine, including overlapping mid and treble ranges, bell/shelf ends and a separate optional color stage. The exact component tolerances and multi-module link system are outside this design. |
| [preQursor3, pp. 5–12](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20preQursor3%20Operation%20Manual.pdf#page=5) | Four progressive bells, with deep cuts getting surgical. The printed ranges overlap considerably. | **Pinpoint** spans 20–400, 50–2,000, 300–12,000 and 1,500–12,000 Hz. Each has ±15 dB and three widths. Its cut Q increases faster than its boost Q. |
| [ConsoleQ, pp. 6–10](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20ConsoleQ%20Operation%20Manual.pdf#page=6) | ±20 dB outer bands bracket ±14 dB mids. A 31-band display also lets you edit. | **Tracking Four** uses 30–410 Hz bass, 75–1,550 and 420–9,700 Hz mids and 1.48–15 kHz high. Both mids narrow in proportion to absolute gain. The response overlay edits controls on all 15 units. |
| [RetroQ, pp. 5–6](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20RetroQ%20Operation%20Manual.pdf#page=5) | A three-band ±12 dB design with a 15–240 Hz high pass, 50–400 Hz low and 500 Hz–8 kHz mid limits the number of decisions. | **Velvet** uses those three ranges, gentle first-order shelves, a broad Q 0.42 mid and 1.5–15 kHz treble. |
| [Tilt-Q, pp. 5–10](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20Tilt-Q%20Operation%20Manual.pdf#page=5) | Tilt redistributes energy between ends. Contour changes the ends together against the middle. The two pivots can differ. A two-axis ring edits both gains. | **Balance** gives each center 350 Hz–2 kHz, ±15 dB and switchable 6/12/24 dB cuts. The panel has one contour law and separate handles. |
| [MasterQ2, pp. 14–19](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20MasterQ2%20Operation%20Manual.pdf#page=14) | Seven broadly overlapping filters, range scaling, steep cuts and harmonic stepping. Some upper ranges extend well above 20 kHz. | **Cutting Room** has five ±24 dB bands, Q from 0.1 to 20, switchable end shapes, 12/24/36 dB cuts and a signed scale. Shelf Q caps at 2.5. Scale changes the five gains only. No harmonic linking or built-in limiter. |
| [Neon, pp. 6–7 and 16–26](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20Neon%20Operation%20Manual.pdf#page=6) | The HR and STD linear-phase choices trade time for resolution. MIX uses IIR and specifies 31 samples. Solo and harmonic selection are useful for finding rings. | Keep precise work in the existing graph EQ. No new linear-phase or FFT engine. A frequency plot alone cannot reveal pre-ringing. |
| [InfiniStrip, pp. 36–40](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20InfiniStrip%20Operation%20Manual.pdf#page=36) | Changing among ChannelQ, PreQursor and RetroQ is a tracking decision inside a strip. | One EQ+ slot per strip. Changing designs remembers their controls during the edit. Store A and Swap A/B compare different models without remapping every knob to a misleading common scale. |
| [MixPack2, pp. 9–17](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20MixPack2%20Operation%20Manual.pdf#page=9) | MixBass2 and MixTreble2 involve harmonic or transient treatment beyond static equalization. | No extra static shelf labeled as an exciter. Test generated harmonics separately and use existing dynamics for envelope work. |

The ten console/bus units use original digital responses, including first- and second-order shelves, peaking sections and cascaded cuts. See the [Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/) for the biquad convention. The algorithms clamp very high corners at 0.475 of sample rate, or 0.46 in the passive model. A 16 kHz switch at 32 kHz therefore has an effective ceiling. The optional amplifier runs WaterfallSim’s existing tape, valve, iron or germanium model at 4× rate before or after EQ. Drive goes in before the nonlinearity and is compensated after it. Clean skips that stage entirely. Oversampling has delay and does not guarantee alias-free audio. Clean and the four shared color modes run the linear filters at project rate. Strong stacked boosts can consume substantial headroom. Use Output to back off.

## The playable delay

A first session should let a listener hear a repeat, change the groove and recover the original. The former editor required a send, power and per-line feedback knowledge before those actions worked. A selected stem could leave the sound unchanged. The [Live Echo display](https://www.ableton.com/en/manual/live-audio-effect-reference/#echo) makes repeat spacing visible. Here the horizontal display uses four beats and two stereo halves. A pad changes a hit immediately. Keep and Swap provide a local comparison without rewriting the scene tempo. Advanced editing is one click away. This is a design review with automated interaction checks. It did not include a study with human participants.

The most useful distinction in the 40-page [608 MultiDelay manual](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20608%20MultiDelay%20Operation%20Manual.pdf#page=1) is between **editing a set of taps** and **seeing the sequence they will produce**. A bar for tap 3 answers a different question from a mark at the instant its fourth repeat lands.

| Manual | What matters when playing | Waterfall decision |
| --- | --- | --- |
| [608 pp. 7–9](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20608%20MultiDelay%20Operation%20Manual.pdf#page=7) | Tap a duration for one voice or establish a master tempo. A separate space send can give a tap depth. | **Tap n spacing** measures two hits and rounds to 1–8 current grid steps. It preserves first arrival and BPM. **Tap scene BPM** uses three or more quarter notes, the median of up to six intervals, 40–200 BPM. This changes the whole scene. There is no per-tap reverb send. |
| [608 pp. 10–15](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20608%20MultiDelay%20Operation%20Manual.pdf#page=10) | A dynamic value/unit display, editable parameter bars and a separate time plot support different tasks. The plot can zoom in clock time or musical units. Painting can leave disabled taps disabled. | Keep the existing six paintable lanes, live markers and meters. **All repeats** adds selectable rows over 2/4/8/16 quarter notes with the elapsed milliseconds. The rows retain simultaneous arrivals. Amber shows the first hit, height follows level and vertical placement tracks left/right. Hover for beats and ms. Editing Level above zero activates a Waterfall tap. |
| [608 pp. 16–25](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20608%20MultiDelay%20Operation%20Manual.pdf#page=16) | Eight long taps, solo, linked times, width, pan, filtering, modulation, drive order and the point where feedback is taken all shape phrasing. | Waterfall keeps its 16 stereo taps. Timing moves a first hit, Spacing moves its successors. Swing affects odd arrivals. Ping-pong reverses ears each lap. The graph predicts an impulse before tone and protection. The meters show actual peaks. |
| [608 pp. 26–32](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20608%20MultiDelay%20Operation%20Manual.pdf#page=26) | The diagrams distinguish independent buffers, one shared source and a mode that lets signal circulate after switching a tap off. A master feedback control can stop buildup. | Waterfall has independent rings with a shared input history. A zero level can hide a live loop. **Stop feedback** sets authored Return A regeneration to zero. This edits a setting. It leaves existing buffer contents intact. Existing heads can still arrive and modulation can reassert gain. |

The existing kernel already fades timing changes over 12 ms. For grid duration `g`, first arrival is `g × (tap number + (odd swing + timing)/100)`. Repeat interval is `g × spacing`. Per-lap gain is the minimum of the two feedback fractions multiplied, 0.85 and `10^(−intervalSeconds/4)`. This gives at least 60 dB decay in 12 seconds of recirculation. The roll follows the same timing model and stops drawing below −60 dB absolute nominal level. At steady settings the audio rounds each delay and interval to samples.

### Other delay manuals and follow-up experiments

- [stepDelay, pp. 5–11](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20stepDelay%20Operation%20Manual.pdf#page=5) couples digit/fraction editing, tap input, glide and feedback reset. The two tap buttons and feedback control are the immediate fit. Expose a glide choice only after testing pitch motion on a sustained tone.
- [stompDelay, pp. 5–15](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20stompDelay%20Operation%20Manual.pdf#page=5) separates tape motion and a held Infinity buffer. A future hold needs a clear distinction between freezing the return and muting its input.
- [Echo, pp. 7–8](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20Echo%20Operation%20Manual.pdf#page=7) distinguishes manual timing, synchronized links and saturation indication. Waterfall’s peak rail measures level. It cannot indicate the state of a modeled tape stage.
- [285, pp. 14–22](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20285%20Operation%20Manual.pdf#page=14) keeps time and note choices separate and makes conversion explicit. For a free-time mode, preserve exact milliseconds when switching away and show the quantization error before committing a note value.
- [Lexicon PSP42, pp. 11–15](https://www.pspaudioware.net/UserArea/media/manuals/Lexicon%20PSP42%20Operation%20Manual.pdf#page=11) distinguishes commanded delay from the moving read time. Preserve the current distinction between authored controls, modulation and measured peaks. A pitch-glide head would need a fourth, actual-time marker.
- [BBDelay, pp. 7–11](https://www.pspaudioware.net/UserArea/media/manuals/PSP%20BBDelay%20Operation%20Manual.pdf#page=7) uses dirt, transient treatment and ducking to change the role of a repeat. A voiced return could yield to a close splash and rise into the gap.

**Tap tone experiment.** The new switch puts the per-tap loss filter *inside* each feedback ring. In Output only, the default for existing scenes, a stationary tap with filter F and feedback g produces `F, gF, g²F`. Each pass gives `F, gF², g²F³`. The first arrival is identical. A 5 ms time constant blends the feedback write on changes. The low-pass impulse response has nonnegative weights summing to one. Neither the filter nor a blend with its input increases the peak bound. At 18 kHz the filter is fully open in both modes.

For the measured check, strike one hard-panned tap with ping-pong on. Compare 0 Hz, 250 Hz and 8 kHz against the analytic one-pole response for six arrivals at three cutoff settings, both modes and four sample rates. All 432 measurements passed. At 48 kHz, Tone at 3.2 kHz, the 8 kHz component relative to 250 Hz was −8.18 dB on the first hit in both modes. By hit six it was still −8.18 dB on Output only and −49.08 dB on Each pass. The opposite side stayed silent at each arrival.

**Tape** adds a saturating record transfer, a 4.6 kHz reproduce pole and a fractional moving head before each tap’s tone stage. Its 0.89 ms nominal offset has two sinusoidal components, 0.54 ms at about 0.57 Hz and 0.067 ms at about 7.37 Hz. Head positions interpolate between samples. Each cycle accumulates the color and a small extra delay. The graph predicts nominal timing before the heads. The timing bound above refers to nominal loop time. The processor uses the same finite feedback limit and linked peak guard in every mode. **Worn cartridge** and **Lantern dub** are starting points. A shared feedback bus, spring tank and infinite hold remain outside this design.

## Repeating the checks

From the repository root with dependencies installed, run these in sequence under the normal workstation policy.

```sh
node --test --test-concurrency=1 tests/vintage-eq.test.mjs tests/multitap.test.mjs tests/setting-groups.test.mjs
node tests/vintage-browser.mjs
node tests/vintage-listen.mjs
```

The last command rebuilds `.cache/Vintage.html`. Open it locally, press **Hear echoes** and use **Echoes only** to isolate the return. **Play** also loops three project recordings. One live AudioContext keeps running across EQ and delay edits. Only switching the source or restriking creates a new source. Dry EQ, original Tone and EQ+ are mutually exclusive comparisons here. Match RMS tracks a short mono downmix before the delay with a bounded slow gain adjustment. A final soft ceiling limits peaks. This is an audition aid, with no perceptual matching guarantee. The muted browser test measures final output after the ceiling, including the silence between the direct sound and the first echo. It also exercises 100 level edits and 48 EQ edits and counts graph construction and offline renders.

- At 32, 44.1, 48 and 96 kHz the 15 examples with coloration off yielded 4,860 phase and magnitude comparisons between rendered impulses and the display. Worst errors were under 0.000031 dB and 0.00017°. Both 127- and 512-sample blocks were exercised. The passive oracle uses complex impedance. The active oracle evaluates the designed coefficients, so this test cannot independently validate an active design target.
- The control sweep covered 926 switch positions and endpoints. Additional checks cover invalid files, older scenes, link and mix recall, bypass, stereo isolation, rapid edits and gain-dependent harmonics. At 250 Hz with 9 dB drive the combined second through fifth harmonics rose with input on all four colors. Clean stayed below −115 dBc. These numbers characterize the generated harmonics. Hardware matching remains untested.
- The Chrome test covers 120 model, rate and oversampling combinations through the actual worklet and strip paths. Sample comparisons with the standalone kernel were exact in the original 104 cases. Fifteen more insert renders cover active, host bypass, zero mix, removed and stage bypass on Field, Return A and Master. The browser check also exercises the mixer and two editor sizes. The delay check compared 432 predicted arrivals with rendered impulses, including pan, swing and the feedback bound.
- A second rack check fits a board to every device on Field, Return A and Master. It compares the rendered output with a second instance of the kernel processing the bare device output. Peak is the exception. The board feeds Peak so the ceiling applies to the result. All 146 active, bypass and applicable zero-mix comparisons matched on this machine. This checks routing and persistence. Both paths share the same circuit model.
- A 22 Hz burst exercises Master gain changes during decay. Halving Master used to reset the circuit and erase the tail. The live worklet now receives a level update, preserving the capacitor state and any queued model change. Tail RMS measured 0.564 times the steady reference during the 22 ms gain ramp.
- The performance check drags Lift with sound running. It records dispatch through layout, graph count and offline renders. Editing Drive, Bias, Age or stereo drift updates the audio without retracing a nominal curve that excludes those controls. A ×10 switch also updates its linked frequency readout.
- Compatibility checks preserved all 13,026 numeric positions and the existing setting keys in order for both 1.18 (13,202) and 1.19 (13,203). Four edited links from each release serializer (scene indices 0, 81, 250 and 518) decoded to identical legacy values. The added defaults are empty EQ+ and effect slots and Output only.
- An oversized shared scene gets a second encoding attempt with one list of dial names per model. Every row contains its model, power and every knob value, including defaults. The stress case with 429 boards produced a 122,929-byte patch and a 49,142-byte packed scene. The test reverses each header and its corresponding values, checks the recovered mix and rejects malformed headers, rows and assignments. Links within the original byte budget, files and A/B use the existing representation. The 65,536-byte scene and 32,768-character hash limits still apply. Save JSON for larger projects.
- For a fidelity claim obtain authorized reference renders or real hardware captures at known source/load and level. Measure stepped controls alone and in pairs, group delay, harmonic products versus level, two-tone intermodulation, alias energy, bypass nulls and CPU under simultaneous channel edits. Fit on one subset, hold out other combinations, then run randomized level-matched comparisons. The current numbers describe Waterfall’s internal consistency and electrical constraints only.

### Trace a control from the panel to both ears

Use these longer studies when a knob looks right and sounds wrong. They run offline. The stress inputs include bursts above full scale and extreme gain stacks. Keep the measurement buffers away from speakers and headphones.

```sh
node tests/audio-slider-travel.mjs
RATES=8000,22050,32000,44100,48000,96000,192000 node tests/vintage-controls.mjs
ALL=1 RATES=8000,32000,44100,48000,96000,192000 node tests/audio-rack-stress.mjs
ALL=1 VINTAGE=1 RATES=8000,48000,192000 node tests/audio-rack-stress.mjs
ALL=1 STEPS=1 FRAMES=2048 RATES=8000,44100,48000,96000,192000 node tests/audio-rack-stress.mjs
```

1. **Address.** The first study mounts the shared slider for every audio address. It moves through five positions and returns to the bottom. `FROM=300 COUNT=20` restricts a rerun to twenty shared sliders. The complete run also opens EQ+ and tries every visible rotary control, exact entry and switch stop. A setting already on that stop should emit no edit.
2. **Sound.** The second study saves and reloads each EQ+ setting and compares the resulting stereo samples. A flat band can hide a working frequency knob, so each board gets the gain and mode switches it needs. On a transformerless board the stored Magnetics value must leave both ears unchanged. This test checks for a measurable difference. It cannot say whether a listener can distinguish two stops.
3. **Rack.** Start at the defaults, then use the low and high ends together, repeat the high end with power on, alternate extremes and return to the defaults. The last buffer has no new input. `STEPS=1` instead moves one address at a time, restoring its previous setting before the next control. To isolate a problem use, for example, `EFFECTS=Comb RATES=8000 ALL=1 STEPS=1 FRAMES=2048 node tests/audio-rack-stress.mjs`.
4. **Output.** The rack report measures upstream of Master protection. A peak above one here can be correct. The separate Master report follows a left-only tone through the rack, the linked limiter and the fixed output guard. At a −36 dBFS ceiling each protected peak must fit, the note must still carry energy and the right ear must stay silent. These are sample peaks. The check does not certify reconstructed true peaks.

The short buffer stresses edits and block boundaries. Use the room and echo tests for long tails. For a questionable selector, repeat with the relevant mode active, compare the recorded channels separately and check that the next quiet sound survives.

### Measure dial behavior and the Bells route

Run these separately from the fast suite. Each browser test uses muted Chrome and offline buffers.

```sh
node tests/dial-response.mjs
node tests/insert-response.mjs
ALL=1 PAIRS=1 FRAMES=2048 node tests/audio-rack-stress.mjs
node tests/bells-master.mjs
```

- **One dial at a time.** Read `.cache/dial-response-48000.json` for UNDERTOW, RIPTIDE, FUMAR0LE and the Master limiter. Each row records the control's help text, the patch used and the measurements at each stop. The test compares both ears, checks peak limits and gain direction, and verifies that inactive controls leave samples unchanged. It exercises the Studio limiter controls in Studio mode, then checks that they have no effect in Classic. Rows marked `meterOnly` must change the reading and preserve every output sample. The input selector checks the drive in dB and the reconstruction selector checks intersample peaks. It also tests all nine RIPTIDE routes with all three filter selections, and both FUMAR0LE routes with both vent shapes and all nine timing choices. Use `RATES=44100,48000,96000,192000` to repeat at other rates.
- **Other rack effects.** Read `.cache/insert-response-EQ.json` or the corresponding file for another device. Each comparison uses the Falls strip with that device alone. Two copies at minimum measure variation between identical instances. A third copy at maximum must differ by more than twice that variation and more than 0.0000001 in at least one sample. Use `EFFECTS=EQ,Glue` to rerun a subset. This measures responsiveness at the chosen operating point. A failed comparison may need a longer note or a different patch.
- **Pairs.** For every two controls on the same insert and strip, `PAIRS=1` applies low/low, low/high, high/low and high/high. It repeats the rows with power on and mix at 65% where available. `endpointPairs` counts distinct address pairs, once each. This checks stability during edits. Higher-order interactions, intermediate continuous values and every possible chain order remain outside this sweep.
- **Bells.** Play Glass Bells and the forge hammer separately. Close all sends, then open just the dry feed, Echo A or Reverb B. Compare the speaker pair with an empty Master rack, a −12 dB EQ trim, a bypassed UNDERTOW and its output fully down. Check the Master level at zero, too. The dry pass also exercises FUMAR0LE's bypass on the strip.

### Why the trim and limiter paths matter

Ride Output while a narrow bass boost rings. Output uses a 16 ms stereo ramp after the filter. A move of an unused control leaves the ringing section alone. A new frequency or topology gets its own filter state and fades in. For a stepped design the selected contact determines the filter type. Drift can move its corner slightly without putting one ear on a different contact.

Five bells at +24 dB and +12 dB of trim reach +132 dB at a common center. The next insert can multiply that by the same amount. EQ+ limits the magnitude passed between boards to 10¹², well outside normal operating levels. The final limiter carries the entire signal through its own bypass fade. Adding a rounded correction to a separate dry signal could cancel a quiet sample or overshoot a low ceiling. The fixed output guard stays downstream even during module loading and failure.
