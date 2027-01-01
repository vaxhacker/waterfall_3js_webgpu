# Grid current in a loaded 12AX7 stage

Keep the current Music solver as the reference. With a 2 V burst and a
22 nF input capacitor, three complete published 12AX7 models predicted
**0.22 to 0.42 dB** of loss on a quiet 1 kHz tone after the burst. Music
predicted **0.61 dB**. The models also differed before overload. A choice
between them would need measurements of the same physical tube and circuit.

Run these commands from the project root with development dependencies installed.

```sh
node tests/valves/grid.mjs
node tests/valves/grid.mjs --dc
node --test tests/guitar-grid.test.mjs
```

The [offline solver](../../tests/valves/grid.mjs) writes one JSON record per
case. It compares the actual [Music triode](../../packages/waterfall-core/music/waterfallmusic/guitar/triode.ts)
with the three fits in [Dempwolf and Zölzer, DAFx 2011, equations 9–12 and
Table 1](https://dafx.de/paper-archive/2011/Papers/76_e.pdf#page=4).
Each fit calculates cathode current from both electrode voltages and grid
current from grid voltage, then sets plate current to their difference.
All other parts, including the three interelectrode capacitors, match the
[WaterfallMusic reference circuit](VALVES.md). The independent solver
balances currents at all six nodes using analytic slopes and trapezoidal
capacitor histories. It requires less than 2 pA of residual at each node
before accepting a step. The Music stage uses its normal integrator.

## Why use 2 V?

The paper's [measurement bounds](https://dafx.de/paper-archive/2011/Papers/76_e.pdf#page=2)
were −5 to +3 V grid to cathode and 20 to 300 V plate to cathode.
Those limits describe the outer range. Current and power restrictions
also limited the measurements inside it. The authors specifically flag
[positive grid bias at low plate voltage](https://dafx.de/paper-archive/2011/Papers/76_e.pdf#page=7).

At 2 V peak all four models reached positive grid voltage at 22 nF and
stayed inside the voltage bounds. With the usual 7.5 V stress burst the
published fits give a **negative plate current** near cutoff, even before
the grid falls below −5 V. The constant grid offset then exceeds the
calculated cathode current. The study rejects this case and any converged
sample outside the voltage bounds. It leaves the production stress test intact.

## Recovery and charge

At 192 kHz, 100% Cathode and 60% Sag, apply a 75 mV peak 1 kHz pilot.
Ramp the peak to 2 V from 5 to 5.05 ms and back from 40 to 40.05 ms. Use
a second pass that silences the pilot at 41 ms to remove the remaining
burst tail. For each window measure twice the magnitude of the mean
complex coefficient at 1 kHz. Loss is 20 log₁₀ of the 1–5 ms plate
amplitude divided by the 41–61 ms difference amplitude. Include each
first sample and exclude the upper endpoint. Negative loss means a
slightly larger response after the burst.

| Model | Idle plate (V) | Pilot before, 22 nF (V peak) | Grid charge (nC) | Input charge change (nC) | Loss (dB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Music | 180.50 | 4.18 | 42.44 / 28.06 | 16.53 / 2.50 | 0.61 / −0.01 |
| RSD-1 | 181.19 | 4.52 | 44.42 / 30.75 | 16.33 / 2.49 | 0.42 / −0.02 |
| RSD-2 | 178.47 | 4.41 | 40.26 / 27.36 | 15.17 / 2.28 | 0.36 / −0.02 |
| EHX-1 | 178.90 | 3.84 | 42.74 / 29.18 | 16.36 / 2.52 | 0.22 / −0.03 |

Paired values are for 22 nF and 4.7 nF respectively. Grid charge integrates
instantaneous grid current over 5–40 ms with half weight on each endpoint,
including the fitted grid offset. The input column gives the change in
charge on the source side of the input capacitor from idle to 41 ms.
The 1 MΩ return and both grid capacitances account for additional current.
The test checks charge balance over 0–41 ms including those branches.
Repeating the experiment at 384 kHz changed the loss by less than 0.001 dB
and integrated grid charge by less than 0.01 nC in each case.

## Independent checks

The `--dc` output compares plate current, transconductance and plate
resistance with two typical [Sylvania Class A₁ operating points](https://tubedata.jp/sheets/137/1/12AX7.pdf#page=1).
At 250 V plate and −2 V grid the fits give 0.90–1.16 mA against the
sheet's 1.2 mA. At 100 V and −1 V they give 0.20–0.31 mA against
0.5 mA. These are different specimens. The JSON uses A, S, Ω, C and V.

The [automated checks](../../tests/guitar-grid.test.mjs) use stored
ngspice 42 results from independent circuit simulations. To regenerate
the figures, start with a scratch copy of [valves.cir](../../tests/fixtures/valves.cir)
for each run. Leave AU at 0, set Cin to 22n or 4.7n and change both 7.5
values on Vburst to 2. For RSD-1 replace Bgrid, Bfield and Banode with
these lines. Use the corresponding Table 1 coefficients for the other fits.

```spice
Bprobe gi 0 V=6.177e-4*(ln(1+exp(9.901*V(grid,cathode)))/9.901)^1.314+8.025e-8
Bgrid grid cathode I=V(gi)
Banode plate cathode I=2.242e-3*(ln(1+exp(3.4*(V(grid,cathode)+V(plate,cathode)/103.2)))/3.4)^1.26-V(gi)
```

For Music keep Bfield and Banode. Move the existing Bgrid current
expression to the right side of `Bprobe gi 0 V=` and use the Bgrid line
above. Replace the entire `foreach` loop through `end` with

```spice
tran 5.208333333333333u 62m 0 0.651041666666667u
linearize V(plate) V(gi) V(grid) V(coupler) V(cathode)
wrdata data V(plate) V(gi) V(grid) V(coupler) V(cathode)
```

Run `ngspice -n -b valves.cir` in separate directories for the two passes.
For the silent tail replace the last `160m .075` on Vburst with
`41m .075 41.00001m 0 160m 0`. Read V(gi) numerically as amperes and
use Cin × (V(coupler) − V(grid)) for the input charge. Agreement with
ngspice checks the numerical circuit solution. No listening or hardware
comparison is implied.
