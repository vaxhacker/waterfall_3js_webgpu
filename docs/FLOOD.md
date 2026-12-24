# Floods and the marks they leave

[Open The Fourteenth Mark](https://thewaterfall.co/#p=193w8w9) · [Take The Sunken Meridian tour](https://thewaterfall.co/#t=4gwsgb) · [Visit A Wizard’s Palace](https://thewaterfall.co/#t=1g421vt)

![The camera stays still while the pond covers the steps and the two bronze gauges](studio/meridian-tide-22.webp)

Watch the steps on the left. Over 21 seconds, the water climbs fourteen 10 cm divisions, holds at the top, drains and pauses. The two lanterns barely clear the crest. The tread faces dry first. A sheen lasts longer inside the joints.

## Flood memory

Open **Explorer → Fluid → Flood memory** on any open pool. **High water** holds a fixed height. Select **Drawdown** while the water is high to see the damp outline. **Still pool** turns the feature off. The hard floor uses a separate film solver, so switch it off in **Pool & shoreline** first.

![The white cursor marks the current level. Two shaded profiles compare exposed surfaces with crevices.](studio/gauge-22.png)

| To change | Adjust |
| --- | --- |
| The height of a stationary pond | Set **Flood pulse** to 0 and drag **Pool rise**. A 0.75 m rise covers the lower half of the two rulers. |
| The height of the crest | **Flood pulse** fills a percentage of the distance from Pool rise to 1.40 m. The lunar tide adds to that level. |
| How long the landing stays underwater | **Flood period** gives the length of a cycle. **Crest hold** gives its fraction at the top. |
| Whether a short surge leaves a line | **Soak time** is how long half the remaining dry pores take to fill. |
| How quickly the line disappears | **Drying time** is the exposed half-life. **Pocket retention** extends this up to nine times in the sheltered parts. |
| The finish on a recently uncovered step | **High-water stain** changes darkness and glints. **Wet moss** deepens the green in damp cracks. Neither changes the pond height. |

The graph traces the prescribed rise. The marker includes the tide. The two profiles record wetness by elevation. **Pause** holds the water and the drying clock. **Scene JSON** and **Copy URL** preserve that history. A regular scene link starts fresh.

## The Sunken Meridian

[![Two birds guard a sun gate around the waterfall](studio/ibis-gate-22.webp)](https://thewaterfall.co/#p=cpmk9q)

[The Ibis Gate](https://thewaterfall.co/#p=cpmk9q) opens on the entire ruined city. The arch bridges the cascade. Its supports and stairs occupy the collision map, leaving the space below the arch open to the water.

| [The Fourteenth Mark](https://thewaterfall.co/#p=193w8w9) | [The Bronze Meridian](https://thewaterfall.co/#p=1j2p5bf) |
| --- | --- |
| ![Low water exposes the stone steps and the bronze flood scales](studio/fourteenth-22.webp) | ![Fixed compass with a verdigris rim in moonlight](studio/bronze-meridian-22.webp) |

**Explorer → World → Flooded city** has five arrangements and ten controls. Set the gate, galleries, birds, stairs, gauges and dial separately. Change the two glass colors’ light levels, bronze patina and gilding independently of the architecture. **Bronze dial** at zero removes the compass and its base. Only the night shot uses it.

## A Wizard’s Palace

[![A crooked hat drifts between the lit towers and the viewer](studio/wizard-palace-22.webp)](https://thewaterfall.co/#p=1g421vt)

Open **Explorer → World → A Wizard’s Palace**. Start with **Star gate** and change the curve of the roofs. **Arcade bays** adds arches along the banks. **Gate span** leaves room for a wider spillway. The stone, copper and window light have separate controls.

| [The Missing Astronomer](https://thewaterfall.co/#p=jch3mc) | [Winter Orrery](https://thewaterfall.co/#p=xtq3c9) |
| --- | --- |
| ![Close view of the embroidered hat, brass and moonstone](studio/astronomer-22.webp) | ![Copper spires between a winter moon and the sun](studio/winter-orrery-22.webp) |

**Wizard hat** sets the brim diameter. Place it over open water with **Hat X** and **Hat Z**. Turn the brooch toward the camera, change the felt hue and adjust the moonstone. **Hat drift** gives the width of the eddy. Zero keeps the brim in one place while it bobs. The hat follows the surface and draws a small wake. It has no rigid-body contacts or simulated displacement.

## How the waterline works

The flood curve prescribes the level of the reservoir. A shared height goes into the wet cells of the GPU wave field, the reflection plane, the foot of the falls, object contacts, picking and stone launches. This assumes an external inflow and outflow. It cannot predict discharge into another basin.

Each of 36 levels at 6 cm spacing holds a separate exposed and sheltered wet fraction. Filling and draining use exponential rates. At a half-life of *T*, the remaining fraction after *t* seconds is 2<sup>−t/T</sup>. The shader interpolates adjacent heights, varies the contact line with the stone grain and uses the local slope and texture to distinguish pockets. This makes two points at the same height dry differently without keeping a second simulation per rock. It does not track individual puddles flowing from one crack to another.

Darkening and the narrow specular film take cues from [Jensen, Legakis and Dorsey on wet materials](https://www-graphics.stanford.edu/~henrik/papers/egwr99/) and [Lagarde and Harduin on drying, porosity and puddles](https://seblagarde.wordpress.com/wp-content/uploads/2013/08/gdce13_lagarde_harduin_light.pdf#page=61). The simulator uses its own elevation history and surface approximation.
