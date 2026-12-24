# Sugar House

Play [Sugar House](https://thewaterfall.co/#t=miaotl) for four real-time pours. In **Apps → Walker House**, the four maple recipes hold the bath at 20 °C so you can compare colours. Each recipe resets Liquid B share to zero. To blend, set up the first liquid and then raise the share in **Apps → Liquid Love**.

![Walker House with Maple ribbon and the temperature, optics and landing controls](studio/walker-20.webp)

With plain water in the scene, Walker House shows a maple sample labeled **Preview only**. Choose a syrup preset to change the waterfall. The bottom row contains shared settings, so adjusting viscosity or splash can change the current liquid even with no syrup in the scene.

## Colour and sheen

**Maple transmission** uses the [Canadian Grade A colour classes](https://inspection.canada.ca/en/about-cfia/acts-and-regulations/list-acts-and-regulations/documents-incorporated-reference/canadian-grade-compendium-volume-7). The reference measurement uses 560 nm light and a 10 mm sample.

| Colour | Transmission | Recipe |
| --- | --- | --- |
| Golden | 75% and above | 83% |
| Amber | 50% to below 75% | 61% |
| Dark | 25% to below 50% | 37% |
| Very Dark | Below 25% | 16% |

The renderer converts that reference to optical depth with `−ln(T)`. It approximates red and blue absorption and shortens the optical path for a waterfall-sized scene. **Candy gloss** controls highlights. **Backlight** brings out thin edges. In either photorealistic style, enable tracing at Medium or High quality to see the terrain bend through the falling syrup. Screen-space refraction uses a fallback beyond the frame.

## Air in the strand

Raise **Air** and inspect the strand close up. **Radius** sets the largest pocket, **Size bias** shifts the distribution and **Fine bubbles** adds a second population. Each resolved lens has a reflected rim. As the view pulls back, the [area estimate](#what-happens-to-the-small-bubbles) takes over. Set Air to zero to remove both.

### What happens to the small bubbles

Close to the camera, the shader looks through individual air lenses and shades the bright rim of each one. Once they are too small to resolve, their total projected area contributes to soft, transmitted light instead. The transition uses an estimate of radius weighted by area. Fine bubbles make the transition before larger ones. The fall reuses its filtered reflection, visibility and strand color.

For a random number `u` uniformly distributed between zero and one, each cell has a normalized radius `r = 0.268 × (0.22 + 0.78 × uᵇ)`. The size bias is `b`. The mean area is `π E[r²]`, scaled by the local probability of a bubble. The radius used for the fade is `E[r³] / E[r²]`. The two subpixel populations combine as `1 − (1 − A)(1 − B)`. This is a filtered shading approximation. It does not simulate the motion of individual gas molecules.

The model is in the [shader](../src/gpu/cataract.wgsl), with a [numerical test](../tests/syrup-air.test.mjs).

## Motion and limits

The maple preset approximates 66 °Brix sucrose at 20 °C. The viscosity reference of 182 mPa·s comes from [USDA Agriculture Handbook 134, table 13](https://maplesyruphistory.com/wp-content/uploads/2019/11/Willits-and-Hills-Maple-Sirup-Producers-Manual-slightly-revised-July-1976-1.pdf#page=80). The [USDA conversion table](https://www.ams.usda.gov/sites/default/files/media/SucroseConversionTableXV.pdf#page=18) gives a refractive index near 1.456. Colour and viscosity are independent.

Heating reduces the drag on connected strands using a bounded Arrhenius curve. Honey and molasses use illustrative values informed by [honey measurements](https://pmc.ncbi.nlm.nih.gov/articles/PMC7316878/) and [Agriculture Canada’s molasses tables](https://publications.gc.ca/collections/collection_2021/aac-aafc/A21-12-3-4-1979-eng.pdf#page=6). Real batches vary. The bath changes strand timing and linked discharge. Detached drops keep ordinary gravity.

At full contraction a steady round thread follows `R/R₀ = √(v₀/v)`. The pressure footprint narrows with the strand. **Landing turns** sets revolutions per transit. **Live math → Waterfall** reports the signed rate in Hz. The moving mound and folds illustrate [liquid rope coiling](https://www.annualreviews.org/content/journals/10.1146/annurev-fluid-120710-101244). This model uses shaped ribbons and a wave grid. It does not predict coiling onset, crystallization or the exact motion of a particular syrup.
