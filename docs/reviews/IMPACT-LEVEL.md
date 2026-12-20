# Holding the waterline in Nothing but Rings

The [scene](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=321m52) starts with a quiet pool, drizzle and a low throw every two simulated seconds. Repeated drops pulled the visible surface below the floating objects. The abrupt return to zero on the solid cells left a staircase around the bank.

| Original, after 29 simulated seconds | Same run with balanced impulses |
| --- | --- |
| ![Balls clear of the surface and square ledges under the boulders](impacts/before.png) | ![Balls immersed and the bank meeting the water](impacts/after.png) |

## Measurement

Both runs used the same WaterfallSim High preset, a 256 × 256 grid, native WebGPU over software Vulkan, 704 × 396 snapshots and the preset speed of 0.6×. The simulation advanced at 120 Hz. The driver delivered 30 display updates per second. Automatic skipping and drizzle stayed on. Starting at display update 12, the test released one standard Ball every six updates for 80 drops from 1.6 m, centered at z = 3.25 m. Drop number k used x = 0.45 sin(2.3 k), z = 3.25 + 0.38 cos(3.1 k). The test advanced the solver on intermediate frames and rendered selected frames. It read displacement directly from the GPU wave grid, before analytic ripples, shading or exposure.

| Simulation time | Original mean water height | Fixed mean water height | Original near the drops | Fixed near the drops |
| --- | ---: | ---: | ---: | ---: |
| 5.62 s | −121.34 mm | −0.004 mm | −244.10 mm | +0.731 mm |
| 11.52 s | −294.27 mm | −0.007 mm | −362.88 mm | −0.677 mm |
| 29.02 s | −314.34 mm | <0.001 mm magnitude | −384.46 mm | −0.066 mm |
| 34.60 s | −316.61 mm | <0.001 mm magnitude | −387.14 mm | −0.113 mm |

The mean excludes land. The point sample is x = 0 m, z = 3.28125 m. Dropping just 15 Cork objects also showed an original mean of −69.3 mm at 10.2 s. The visual and physical disagreement became worse the longer the test ran. No sampled grid hit the ±650 mm safety clamp.

## Why this happens

[Each pressure hit](../../src/gpu/waves.wgsl) used to subtract a Gaussian from vertical velocity. Damping removes velocity, but the lost mean height stays lost. Replacing the impulse with a discrete Laplacian gives an impact a depression and a compensating rim. Neighboring water cells exchange equal and opposite momentum. Land and closed edges block the transfer. The foam source retains its previous radius and strength. The separate [shallow floor](../HARD-FLOOR.md) still handles actual filling and drainage.

This test measures the cumulative displacement error. It does not prove exact fluid volume conservation, solve the submerged volume of a solid or reproduce every wave on the CPU. Boundary damping, other forcing and clipping can still affect the mean.

## Repeatable regression test

[Five checks](../../tests/impact-level.test.mjs) cover a centered hit, a subcell hit, the grid boundary, a solid wall and the actual terrain with automatic skipping, drizzle and fifteen Ball drops. The original implementation failed all five. At three seconds the last case changed from a 45.865 mm mean depression to a mean displacement of 0.0038 mm in magnitude. The comparison used software Vulkan. The large run above measures a longer interval and a different number of impacts.
