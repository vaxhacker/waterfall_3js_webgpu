# WaterfallMusic output tubes

The vintage Amp's Reactive mode uses a different plate slope and screen-current law for each output tube. The preamp and supply family remain independent of the selected output tube. Standard retains the previous slope and 22% diversion rule so saved songs keep their sound.

The screen grid, or g2, draws some of the current that would otherwise flow to the plate. During an output swing, one plate can approach the cathode voltage. The current it can accept then falls sharply. The additional screen current affects both the reservoir and the screen feed, changing the drive available on the next samples.

## Operating points and calibration

Each row uses a manufacturer's two-tube example. The idle voltages and currents below are per tube, measured relative to the cathode. The load is plate to plate. The two slopes are coefficients of the model's three-halves law. The Reactive slope fits large signals and can differ from the local transconductance on a data sheet.

| Tube and data sheet | Plate / g2 (V) | Idle plate / g2 (mA) | Bias (V) | Primary (kΩ) | Standard / Reactive slope (mS) | Capture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Tung-Sol 6V6GT/G, p. 2, Class AB1](https://r-type.org/pdfs/6v6g.pdf#page=2) | 285 / 285 | 35 / 2 | −19 | 8 | 3.60 / 3.96 | 0.963 |
| [GE 6L6-GC, ET-T1515A p. 2, Class AB1](https://www.frank.yueksel.org/sheets/093/6/6L6GC.pdf#page=2) | 450 / 400 | 58 / 2.8 | −37 | 5.6 | 5.70 / 5.26 | 0.738 |
| [Philips EL84, p. 4, Class AB](https://frank.pocnet.net/sheets/030/e/EL84.pdf#page=4) | 300 / 300 | 36 / 4 | −10.4 | 8 | 10.00 / 10.59 | 0.819 |
| [Philips EL34, PDF p. 4, Class B](https://frank.pocnet.net/sheets/030/e/EL34.pdf#page=4) | 420 / 416.2 | 30 / 4.4 | −38 | 3.4 | 7.50 / 6.98 | 0.434 |

In [power.ts](../../packages/waterfall-core/music/waterfallmusic/guitar/power.ts), let P be the current before the plate knee, A the solved plate current, K the knee voltage, V the plate voltage and S the screen voltage. With the idle values A₀, G₀ and S₀, and fitted capture coefficient C, the screen current is

```
G = P × (G₀ / A₀) × (1 + K / S₀) × S / (S + K)
  + C × max(0, P − A) × S / (S + max(0, V) + K)
```

The first term gives G₀ at idle. The second takes a bounded share of the current lost at the plate. A screen with no voltage and a tube in cutoff both draw zero. The knee regularizes the expression even when both electrodes reach zero. The voltage dependence is an empirical approximation. For the physical motivation and the limits of fitting pentode curves, see [Reefman, sections 4.4–4.6](https://www.dos4ever.com/uTracer3/Theory.pdf).

## Reproducing the comparison

Run `node --test tests/guitar-screens.test.mjs` in the checkout. The [test](../../tests/guitar-screens.test.mjs) solves a resistive primary with 1,024 evenly spaced phases of a sine. It uses opposite grid drives and 44 bisections per phase to find the half-primary voltage v where `4v / Raa` equals the difference of the plate currents. Output power is the cycle mean of `4v² / Raa`. This isolates the static device laws from speaker motion, core losses, and supply dynamics.

- Divide the 6V6 and 6L6 peak grid-to-grid drives by two. Multiply the Philips RMS drives by √2 for the peak on each side.
- Hold the DC voltages at the published full-drive values. In the EL84 Class AB example, the reported 114 mA through the shared 130 Ω cathode resistor gives 14.82 V. In the EL34 example, the plate sits at 400 V, and 50 mA through the shared 1 kΩ resistor gives 375 V on the screen. These inferred DC conditions use the reported pair currents. The resulting comparisons are conditional on those voltages.
- For each tube, vary the Standard slope from 90% to 110% in steps of 0.05 percentage point, holding its knee fixed. Minimize the sum of squared relative errors in mean plate current and primary RMS voltage on the first operating point. The search used 256 phases. Round to 0.01 mS. The 6V6 reaches the upper search boundary.
- For that slope, average each term of the screen equation with C set to one. Subtract the first mean from the target screen current, divide by the second mean and round C to three decimal places. The four screen results below check the fit itself.

| Calibration point | Pair plate mA, sheet / model | Pair g2 mA, sheet / model | W, sheet / model |
| --- | ---: | ---: | ---: |
| 6V6, 19 V peak | 92 / 89.66 | 13.5 / 13.50 | 14 / 13.81 |
| 6L6, 35 V peak | 210 / 202.20 | 22 / 22.00 | 55 / 58.31 |
| EL84, 10 V RMS | 92 / 86.14 | 22 / 22.00 | 17 / 18.78 |
| EL34, 27 V RMS | 240 / 232.21 | 50 / 50.00 | 55 / 58.48 |

## Results away from the fitted points

Six other table entries vary the supply or primary load. **The largest screen discrepancy is at the lower 6L6 screen voltage.** The model gives 7.84 mA against 11 mA at 270 V with a 3.8 kΩ primary, a 28.7% shortfall. The regression test keeps this case visible.

Eight further conditions were held back while choosing the equation and fitting the coefficients. These come from the GE Class A1 and Philips Class B tables, including the [EL34 high-voltage examples on PDF p. 5](https://frank.pocnet.net/sheets/030/e/EL34.pdf#page=5). A few representative comparisons follow. All 18 rows run in the test.

| Check | Primary (kΩ) | Pair plate mA, sheet / model | Pair g2 mA, sheet / model | W, sheet / model |
| --- | ---: | ---: | ---: | ---: |
| 6V6, 250 V plate | 10 | 79 / 75.67 | 13 / 14.48 | 10 / 10.02 |
| 6L6, 360 V plate | 3.8 | 140 / 133.80 | 11 / 7.84 | 18 / 16.40 |
| EL84, 250 V plate, Class AB | 8 | 75 / 70.02 | 15 / 16.42 | 11 / 12.07 |
| EL34, 350 V plate | 2.8 | 240 / 230.20 | 50 / 45.29 | 44 / 44.80 |
| 6L6, 250 V plate, held back | 5 | 140 / 136.52 | 16 / 12.14 | 14.5 / 13.97 |
| EL84, 300 V plate, Class B, held back | 8 | 92 / 87.13 | 22 / 22.66 | 17 / 19.10 |
| EL34, 775 V plate, held back | 11 | 182 / 167.39 | 38 / 40.81 | 100 / 98.34 |

Across the 14 additional examples, the mean absolute error relative to each manufacturer's figure changed as follows. The Standard comparison uses the same DC conditions, the earlier slope, a tangent on the higher-voltage plate and the earlier screen rule.

| Quantity | Standard | Reactive |
| --- | ---: | ---: |
| Plate current | 4.45% | 5.66% |
| Screen current | 21.31% | 13.54% |
| Primary power | 9.57% | 5.76% |

**Mean plate-current error increased by 1.21 percentage points.** The screen and power estimates improved at the cost of plate-current accuracy on these rows. The fit used one effective slope per tube to balance mean plate current and voltage. A separate knee fit needs measured plate curves over multiple screen voltages.

The published values describe typical circuits. In particular, Philips specifies a common, unbypassed screen resistor for the EL34. The comparison fixes the mean screen voltage, and the instrument instead models a decoupled feed. Neither reproduces every instantaneous voltage in that test circuit. The wattage in the instrument sets its normalization. Accurate predictions for an individual amplifier still require independent plate and screen sweeps, measured supply dynamics and speaker-terminal comparisons.
