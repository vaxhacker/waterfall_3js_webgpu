# Measuring waves and surface paths

Five reproducible numerical experiments for Donut Simulator. The measurements and local
derivations below are original work for the example. The underlying quadrature and Fourier
identities are established mathematics. No claim of priority is intended.

The data come from [Math Donuts at 76149d957](https://github.com/vaxhacker/math-donuts/tree/76149d957dde2766475843d794f10cebc6ce7843/src/core).
The example preserves its authored frequencies and amounts, including their rounding.
In Encyclopedia open Research to download the five CSV tables or inspect the working diagrams.
Run `node --test tests/sdk-donut.test.mjs` for the numerical checks. The public
[research module](../../packages/waterfall-core/extensions/donut/research.ts) provides the data independently of the UI.

## Can reversing a ruler change its length?

Across the [Möbius half twist](https://mathworld.wolfram.com/MoebiusStrip.html),
the second coordinate reverses after each turn. I compared each path from
(u, 0.99) to (360° − u, 0.01) with the path in reverse, using u = 0.1°, 0.2°,
…, 89.9°. Each length sums 512 chords in model units before relief.

The original sampler differed by over 0.0001 in 360 of the 899 pairs. At
u = 3.6°, it gave 1.946465 versus 0.183180. The intermediate angle was a
tiny negative value that wrapped to exactly 360° by rounding. Resetting the
angle alone applied the transverse flip on the wrong turn. Carrying the turn
too and computing the flip relative to the stored endpoint restores the same
length in both directions. The largest observed discrepancy was 1.07 × 10⁻¹⁴.

Use `seamSurvey()` to regenerate the corrected measurements, or choose
**seam · 899 CSV** in Research. The original comparison used `measurePath`
at the revision above and summed the Euclidean distances between consecutive
`shape.point` values, with each coordinate obtained from `pointAt(i/512)`.
Reversal is a consistency check. It does not show that the route is shortest.

## Does adding a second sampling grid ever hurt?

For the striped ordinary torus let z(A) = Σ cₙ exp(inA), with A in radians.
To read cₖ, average z(A)exp(−ikA) over N equally spaced angles starting at zero.
An integer difference n−k contributes either its full coefficient when N divides the difference,
or zero by a finite geometric sum. This is the alias identity for a periodic trapezoidal rule
after demodulation. See [Trefethen and Weideman, SIAM Review 56 (2014), §3, equations 3.7–3.10](https://people.maths.ox.ac.uk/trefethen/sirev56-3_385.pdf#page=11)
and [NIST DLMF §1.8](https://dlmf.nist.gov/1.8).

Shift the grid by half a spacing. Surviving terms n = k + qN get multiplied by (−1)ᑫ.
Averaging the two grids cancels odd q. Direct 2N sampling gives the same points, cost and result.

`gridSurvey()` uses all 99 nonempty lists with a nonzero amount and integer frequencies,
including repeated lists from distinct scenes. It ignores each scene's geometry and uses
the first nonzero wave as the target. Each N from 1 through 16 gets one trial per list.
Measure Euclidean distance to the sum of the target coefficients. Count absolute differences
up to 10⁻⁸ as ties. These are deterministic comparisons with no randomness or sampling inference.

| Outcome    | Count |
| ---------- | ----: |
| Error fell |   227 |
| Error rose |     2 |
| Tied       | 1,355 |

The maximum discrepancy from either direct 2N sampling or the predicted survivor sum was below
10⁻¹². Both increases occurred at k = 1 and N = 5. In **Spike, smeared** the contaminants
at 6 and 11 have size 0.25 and phases 180° and 15°. The initial error is 0.5 sin(7.5°),
about 0.065263. The extra grid removes 6, exposing the full 0.25 error at 11.
In **Spike, four copies** the error goes from about 0.191342 to 0.25.
This is a counterexample to monotone improvement for a fixed target. The data cover this
catalog and these targets only.

## Does the result depend on the grid origin?

`phaseSweep(terms, 1, 5)` uses the first counterexample. Shift the starting point by j/360
of a grid spacing for j = 0,…,359. The relative angle of the two alias vectors advances by 1°
each step. The initial error is 0.5 |cos((j−165)°/2)|. The final error stays 0.25.
Thus the open interval from 120° to 240° of relative phase gives exactly 119 worse outcomes,
two boundary ties and 239 improvements. Direct samples agree at all 360 origins.
This is a sensitivity analysis of a deliberately selected example.

## What did the first calculus sweep miss?

`cuspSurvey()` runs the same `calculus()` used by the desktop. On the opening torus use two unit
terms at 0 and n, with the second rotated by φ. Integrate length over 0° to 360° and divide
by 360. The exact answer is 4/π because the length is 2|cos((nA+φ)/2)| and the mean of
|cos| over any whole number of periods is 2/π. We used n in {1,2,3,5,7,11,13,16,17,31,64,99}.
The resolution is max(512,32n). See [NIST DLMF §3.5(ii)](https://dlmf.nist.gov/3.5#ii)
for Simpson’s rule. A cusp breaks the smoothness assumption used in its familiar error bound.

The first 144 tests stepped the phase by 30°. Maximum absolute error in the mean was 6.579 × 10⁻⁷.
A follow-up at 5° steps included those cases in 864 tests. The maximum rose to 0.001212916,
about 1,844 times larger. At n = 16 and 125°, the measured mean is 1.272026629.
The difference from a grid with half the panels exceeded or matched the true error within 10⁻¹²
in these trials. That comparison cannot guarantee an error bound elsewhere.

At 32 steps per cycle the phase advances 11.25° per step. Near a zero, the leading local
shape is a scaled absolute value. On a two-step panel [0,2] with the cusp at a ∈ [0,1]
after reflection, the integral of |x−a| is 2−2a+a² and Simpson’s estimate is 2−4a/3.
Their difference a(2/3−a) vanishes at 0 and 2/3. Shifting by 30° moves the cusp by 8/3
steps. Starting at a panel edge, those shifts visit only the two favorable offsets after
reflection. The 5° sweep includes other alignments. This local calculation explains the
phase sensitivity where the resolution is 32 steps per cycle. The complete finite sweep
is the evidence for the reported maxima.

## Can a coarse compass distinguish sphere curvature from polygon error?

On a unit sphere, moving the compass distance r from the north pole at all bearings gives
a [small circle](https://mathworld.wolfram.com/SmallCircle.html) at height cos r. Its radius
in that plane is sin r. Rotating the construction puts the centre anywhere on the sphere.
The ratio of the spherical circumference to a plane circumference at the same compass
setting is sin(r)/r. At r = 0.60 the spherical circumference is about 5.893% shorter.

The Arc and Compass tools estimate [arc length](https://mathworld.wolfram.com/ArcLength.html)
using chords. An inscribed regular N-gon has perimeter 2NR sin(π/N) on a circle of radius R.
This underestimates the perimeter. Taking the ratio of two polygons with equal N and
uniform bearing steps cancels the factor 2N sin(π/N).

`compassSurvey()` uses `arcReading` for both measurements. We tested all 51 radius stops,
0.10 through 0.60, on the sheet at (0.5, 0.5) and on the unit sphere at longitude 37°
and colatitudes 0°, 90° and 180°. For each pair we tested 32 and 512 segments. The CSV
gives both perimeters, the exact ratio, the raw ratio using 2πr in the denominator and
the paired ratio using the sheet polygon. Both errors are absolute differences from sin(r)/r.

With 32 sides the maximum raw error was 0.00160293. With 512 it was 0.00000626446.
Across 306 pairs the maximum paired error was below 2 × 10⁻¹⁴ in the Node run.
These results test the compass implementation, including its special direction rule at
the poles. The sheet never clipped a curve. Uneven bearings, clipping and a torus with
a changing local radius invalidate the regular polygon argument.

## Reproduce from a separate project

```ts
import { studyData, tableCsv } from "@waterfallsim/donut/research";

const { grid, phase, cusps, compass, coarseMax, ratio } = studyData();
console.log(grid.better, grid.worse, grid.unchanged, grid.mismatch);
console.log(phase.better, phase.worse, phase.unchanged);
console.log(coarseMax, cusps.largest.error, ratio);
console.log(compass.rawError, compass.discrepancy);
console.log(tableCsv(compass.rows));
```

The full source list for the book, including winding number, complex calculus, numerical
differentiation, Dirichlet characters and the FFT, is in [sources.ts](../../packages/waterfall-core/extensions/donut/sources.ts).
