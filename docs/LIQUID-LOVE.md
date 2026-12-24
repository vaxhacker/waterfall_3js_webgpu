# Liquid Love

Open **Apps → Liquid Love** to run several liquids over the same fall. For one thick liquid with its own controls, use [Walker House](SYRUP.md) for syrup or [Gallium and Caldera](GALLIUM-AND-CALDERA.md) for metal and lava.

## Mix two liquids

![Liquid Love shows two pouring threads, their mixture and the properties of liquid A](studio/love-20.webp)

Choose **Amber current**. Liquid A is water and Liquid B is honey. The reading under the pour describes the combined material. The controls under **Liquid A** change the starting liquid. Slide toward B to see A contribute less. **Ratio bias** changes how much of the second liquid you get at intermediate positions. **Use A only** takes B out.

![Hidden Sanctuary with water, 25 percent honey, 50 percent honey and pure honey](studio/honey-20.webp)

Read across, then down. These are the first frames of four real WebGPU runs with the same camera and simulation time. The window above draws a simplified view from the same blend, ice, drag, fall time and contraction functions. Its crop and swirl differ from the whole scene.

Try any of the blend presets. Changing the selected substance updates its physical defaults. **Fluid** keeps quick access to the main material and fluidity.

## Mix four liquids

Select **Prism tide**. Drag across the beaker to change the proportion of B. Drag vertically for marbling. The outer rails add C and D. The inlet readings show millilitres and each ingredient’s share of the whole batch. The probe below the glass samples fall speed, core thickness and air at a chosen distance down the sheet.

![The 500 mL beaker, two additional dosing rails, viscosity graph and waterfall probe](studio/liquid-love-beaker.png)

| Prism tide | Maple cream | Ember glass |
| --- | --- | --- |
| ![Water, Plasma, Oil and Kool-Aid](studio/blend-prism-tide.webp) | ![Maple syrup, Honey, Water and glue](studio/blend-maple-cream.webp) | ![Magma, Liquid metal, Oil and Plasma](studio/blend-ember-glass.webp) |

The base always totals 100 mL. Each extra inlet can add up to 200 mL. The model uses volume-weighted density, log viscosity and a Lorentz–Lorenz approximation for refractive index. The extra drag and cohesion terms respond to pairs of **different** ingredients. Splitting the same ingredient between wells creates no extra interface. **Live equations** shows the fractions and contact factor. The beaker illustrates the current recipe. It does not model chemical reactions or fluid compatibility.
