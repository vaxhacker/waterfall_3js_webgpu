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

## Make it respond

Set **Ribbon count** to at least two. If the gaps stay shut, lift **Shape mix** and **Gap adjustment**. Raise **Uneven spacing**. Assign a slow triangle LFO to **Notch pattern** to make the splits wander. With audio connected in **Input**, choose **Bass**, press **Map Bass** and click **Thread flow**. For a more immediate response, reduce the signal follower’s release.

## What reaches the pool

The [sheet and spray](../packages/waterfall-core/src/gpu/falls.wgsl), [mist](../packages/waterfall-core/src/gpu/motes.wgsl), [surface light](../packages/waterfall-core/src/gpu/pool.wgsl) and [wave solver](../packages/waterfall-core/src/gpu/waves.wgsl) share a [divider function](../packages/waterfall-core/src/gpu/landing.wgsl). Each cut has an offset and width in units of the distance between adjacent streams. Two triangle waves with different periods vary them across the lip. A wet core stays between neighboring splits.

At full travel an even cut has half-width $h = \max(0, 0.39g - 0.025)$, where $g$ includes the shape mix. The sheet bends across each pitch. To locate the impact, project **both edges** through the same bend

$$
F(x) = x + \frac{g}{2\pi}\sin(2\pi x), \qquad w=F(c+h)-F(c-h).
$$

Here $c$ is the divider offset. **Live equations → Waterfall** shows the reference width for $c=0$ before variation. The renderer carries the fine tears with the falling water. The solver averages them over the impact width, so each moving ridge does not launch a new wave. The threads contribute a smaller share of the pressure. This models the footprint of a broken curtain. It does not conserve the exact volume of every strand.

The [native shader check](../tests/ribbon-edges.test.mjs) compares 13 cases across 2,048 points each. It checks a closed lip, exposed gaps, wet cores, zero shape mix, a full turn, pressure and thread flow. [Foam and drainage](WHITEWATER.md) covers the downstream motion.
