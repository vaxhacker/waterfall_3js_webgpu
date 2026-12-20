# What happens to water in Lunar Falls?

[Open Lunar Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1408fv5) · [Orrery](ORRERY.md) · [Studio map](../STUDIO-MAP.md)

[![Earth hangs above a dark ridge beside a pale waterfall. The lower fringes whiten as the water cools.](../studio/lunar.webp)](../studio/lunar.webp)

**Try changing the air without moving Earth.** Open **Simulation → Fluid → Pressure & flight**. Pick **Sea level**, then **Lunar spray**. The former restores ordinary air drag. The latter lets water cool enough for a crust to form on the way down. Drag **Exposed film** to see the white edge advance or retreat. Restore **Lunar Falls** to return to the original, thicker film.

## What to watch

| Change | What responds |
| --- | --- |
| Air pressure | Wind loading and air resistance on the sheet, spray and thrown objects. At sea level the simulation retains its original response. |
| Water at the lip | The exposed layer starts warmer or colder. For a given pressure the evaporation rate and heat to lose both change. |
| Exposed film | A millimetre of water is roughly 1 kg per square metre. Increasing this depth gives the surface more heat to lose. |
| Vapour escape | Controls how much of the upper-bound evaporation flux escapes. At zero only pressure-driven drag changes remain. |
| Gravity under **Fluid → Hydrodynamics** | Flight time of the falling water and the arcs of thrown objects. |
| Sun halo under **World → Celestial light** | Scattering around the primary sun in the sky and reflections. Direct illumination stays independent. |
| **Apps → Orrery** | Orbital motion, the directions of the lights, eclipses and tides. These can run over a terrestrial waterfall too. |

The three cooling controls appear when the mix contains unfrozen Water and the pressure is low enough for at least one allowed temperature to evaporate. The readout gives the pressure threshold for the current temperature. Methane and oil use the same air load and retain their own appearance. The model leaves their thermodynamics alone.

## A reference flight

Open **Live equations → Heat & ice**. Lunar Falls uses [lunar gravity](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/moon/) of 1.62 m/s², the simulator’s lower pressure limit of 0.01 Pa, 14 °C water, a 1.7 mm film and 5.5% escape. The film reaches freezing about 0.67 s after leaving the lip. At the end of a 2.91 s reference fall, approximately 55.3% of the original exposed layer remains liquid, 37.4% is ice and 7.3% has escaped as vapour.

The Moon has a [very tenuous exosphere](https://science.nasa.gov/moon/facts/). An enduring open pool there is fictional. The pressure control has a numerical floor. Treat the fall as a continuously replenished experiment. The fractions apply to the exposed layer only. The discharge, deep core and pool retain their separate controls.

## How the estimate works

1. At a fixed gas temperature the drag multiplier is `P / 101325`, with pressure in pascals. Changing this also changes aim compensation for thrown objects.
2. Calculate saturation pressure `pₛ` from the [1996 Buck formulation](https://www.eol.ucar.edu/data-software/conventions-and-standards/water-vapor-pressure-formulations). The surface flux is `J = α max(pₛ − P, 0) / √(2π Rᵥ Tₖ)` in kg/m²/s. We conservatively use total pressure for back pressure. The model omits ordinary evaporation into humid air.
3. Integrate `d ln m = cₚ dT / Lᵥ` through 24 temperature intervals. A bounded search prevents cooling past saturation. At 0 °C the energy to evaporate further water comes from freezing part of the remaining layer, `mᵢ L𝒻 = Δmᵥ Lᵥ`.
4. Stop at the first solid crust. The shader uses local flight age and the water share of the liquid mix. The same phase state drives the direct and reflected views.

The calculation uses constant heat capacities and latent heats. It omits heat transfer from the core, nucleation delay, supercooling, sublimation and feedback from the surrounding vapour. Laboratory studies of [water sheets in vacuum](https://arxiv.org/abs/2304.02967) and [individual droplets](https://pubmed.ncbi.nlm.nih.gov/17002384/) inform this choice of mechanism. They do not validate this waterfall’s scale or escape coefficient.

## What we checked

- [Numerical tests](../../tests/decompression.test.mjs) cover 7,920 states, mass and energy balance, saturation, drag, targeting, links and interpolation.
- [Editor checks](../../tests/pressure-panel.mjs) exercise preset recall, narrow layouts and controls that depend on the current liquid.
- [WebGPU readback](../../tests/webgpu-audit.test.mjs) held the camera, wind and simulation fixed. At 448 × 252 on software Vulkan, changing only air pressure altered 23,681 RGB channel samples by more than two code values. Vapour escape changed 22,258, thickness 24,057, lip temperature 12,675 and the halo 56,783. Returning each control to its original value restored the image within the same threshold. These are image measurements. Hardware performance still needs a separate test.
