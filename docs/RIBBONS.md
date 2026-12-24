# Where a sheet splits

[Open Red Maple Pass](https://thewaterfall.co/#p=jkjmwy). Choose **Fluid → Waterfall designer → Ribbons**. Follow the gaps down from the lip to the pool. The quieter patches in the white water sit between the streams. Changing the lip moves both.

![The same red maple gorge with even ribbons, a worn lip, a rock cleft and silk rain](media/ribbons.webp)

| In the picture | Choose | Try |
| --- | --- | --- |
| Top left | **Even** | Start here immediately after loading. The four streams have equal widths. **Even** clears variation and leaves the current count and gap in place. |
| Top right | **Worn lip** | Slowly turn **Notch pattern**. The right stream thickens while another thins. The pattern repeats at 360°. |
| Bottom left | **Rock cleft** | Turn **Thread flow** from zero to full. Short pulses start to connect across the open gaps. |
| Bottom right | **Silk rain** | Change **Frayed edges** while watching the lower third. Pause and orbit to inspect the moving ridges on a single frame. |

The pictures use the same camera, seed, lighting, liquid and flow. The three shaped recipes also set the ribbon count, gap adjustment and shape mix. **Reset waterfall design** clears the whole design including its flight path.

## Four shapes with exact settings

Start each from **Hidden Sanctuary → Reset waterfall design** at the bottom of the Designer. Choose the named shape, then click the value beside each slider to type these settings. Leave Shape mix at 100% and everything else as reset. Reset also changes the direction and timing, so use a fresh scene.

| Hourglass | Serpentine |
| --- | --- |
| ![One narrow waist opens into a low, broad skirt](media/shape-hourglass.webp) | ![A stream sweeps to the right above and to the left below](media/shape-serpentine.webp) |
| **Waist position 61%**, **Waist width 1.50×**, **Landing width 1.48×**. The profile scales the waist to 0.18× and the foot to 1.84×. Slide the position up towards 25% and watch the skirt grow. | **Waist width 0.63×**, **Landing width 1.30×**, **Side bend −0.38 m**, **S-curve +0.55 m**. The profile adds 1.44 m for a total swing of 1.99 m. Drag S-curve to −1.44 m to take the S out and leave the sideways lean. |

| Curtain | Corkscrew |
| --- | --- |
| ![Five parallel falls with strips of dark rock visible between them](media/shape-curtain.webp) | ![Twin streams cross once above two separate patches of foam](media/shape-corkscrew.webp) |
| **Ribbon count 5**, **Gap adjustment +10%**, **Landing width 1.60×**, **Pleat depth 0.12 m**. This gives 0.36 m total pleat and a nominal opening of 64% of the spacing. Drag Gap adjustment down to −53% to close all four gaps. | **Extra twist −180°**, **Gap adjustment +10%**, **Waist width 1.30×**, **Landing width 1.86×**. The starting turn of 360° becomes 180°. Sweep Shape mix from 100% to 50% and back to bring the two landings together and split them again. |

## Make it respond

Set **Ribbon count** to at least two. If the gaps stay shut, lift **Shape mix** and **Gap adjustment**. Raise **Uneven spacing**. Assign a slow triangle LFO to **Notch pattern** to make the splits wander. Try sending bass to **Thread flow** from the pink dot on its slider. For a more immediate response, reduce the signal follower’s release.

## What reaches the pool

The [sheet and spray](../src/gpu/falls.wgsl), [mist](../src/gpu/motes.wgsl), [surface light](../src/gpu/pool.wgsl) and [wave solver](../src/gpu/waves.wgsl) share a [divider function](../src/gpu/landing.wgsl). Each cut has an offset and width in units of the distance between adjacent streams. Two triangle waves with different periods vary them across the lip. A wet core stays between neighboring splits.

At full travel an even cut has half-width $h = \max(0, 0.39g - 0.025)$, where $g$ includes the shape mix. The sheet bends across each pitch. To locate the impact, project **both edges** through the same bend

$$
F(x) = x + \frac{g}{2\pi}\sin(2\pi x), \qquad w=F(c+h)-F(c-h).
$$

Here $c$ is the divider offset. **Live equations → Waterfall** shows the reference width for $c=0$ before variation. The renderer carries the fine tears with the falling water. The solver averages them over the impact width, so each moving ridge does not launch a new wave. The threads contribute a smaller share of the pressure. This models the footprint of a broken curtain. It does not conserve the exact volume of every strand.

The [native shader check](../tests/ribbon-edges.test.mjs) compares 13 cases across 2,048 points each. It checks a closed lip, exposed gaps, wet cores, zero shape mix, a full turn, pressure and thread flow. [Foam and drainage](WHITEWATER.md) covers the downstream motion.
