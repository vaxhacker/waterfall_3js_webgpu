# Bank placement

The pool height at a point tells a plant where the ground is. It cannot tell a cane whether a side stream crosses its crown. A column base can even look like ideal planting ground.

[bankPlan](../../../packages/waterfall-core/src/gpu/bank-plan.ts) resolves these conflicts while the landscape is built. [prepare](../../../packages/waterfall-core/src/gpu/preparation.ts) passes that plan from the ground mesh to scanned stone and rooted plants. The finished landscape keeps the existing terrain, building and draw data. There is no collision pass in the frame loop.

## Adding a structure

1. Describe the footprint in world metres. A [Footprint](../../../packages/waterfall-core/src/gpu/bank-space.ts) extends one half-width either side of its axis and runs from back to front along Z. Use the same dimensions to build the mesh and reserve its ground. [courtPlan](../../../packages/waterfall-core/src/gpu/court-plan.ts) does this for the two colonnades. Its broad cuts protect the stairs, while the individual pier rectangles leave space between the columns for plants.
2. Decide what the structure replaces. A fitted deck or excavated hall takes precedence over the court. A channel removes the natural bank. In Ancient ruins a Flooded City gate takes the rear bays, and its galleries take the front bays. Turning one off restores just those bays.
3. Fit loose stone in world coordinates before writing triangles. [landscape](../../../packages/waterfall-core/src/gpu/landscape.ts) accounts for widening when cutting a shoulder. [populate](../../../packages/waterfall-core/src/gpu/field.ts) checks the transformed box of each scan before adding it to either the draw or the collision grid. Preserve the random draws for discarded scans. Rigid foundations and the upstream shelf follow their own placement rules.
4. Keep live controls out of the plan. If a new setting changes the mesh, check [fieldKey](../../../packages/waterfall-core/src/gpu/field.ts). Bamboo uses a fixed allowance for the crown and searches the same bank for firm ground. Palms still use the [building height slices](../../../packages/waterfall-core/src/sim/built-space.ts) to find room under and around arches.

## Checking a change

Run the focused tests from the project root.

```sh
node --test --test-concurrency=1 tests/landmarks.test.mjs tests/scene-preparation.test.mjs
```

Check the contact heights before and after adding scans. Inspect actual plant and stone positions as well. A higher surface in the grid can hide geometry inside a pier. For a waterfall, check the water path at several heights and keep a count on each bank so a missing grove cannot pass.

## Geometry comparisons

Each pair uses the same camera and preview meshes from the two revisions. These CPU projections show the average water path in blue. They omit most vegetation, material textures, lighting, weather and moving spray. Check those in the live renderer.

### Temple of Tides from above

Look behind the arch. Both rows of columns meet the water, and the central sill still supports the falls.

| Before | After |
| --- | --- |
| ![Temple of Tides from above before](temple-side-before.png) | ![Temple of Tides from above after](temple-side-after.png) |

### Temple of Tides

The stair edges join where the bank widens. The hearth keeps its own foundation.

| Before | After |
| --- | --- |
| ![Temple of Tides before](temple-before.png) | ![Temple of Tides after](temple-after.png) |

### Jade Monsoon

Follow the left edge of the falls. The new planting keeps 13 canes on the left and six on the right. A leaf can still appear in front of the water. The clearance test uses its depth too.

| Before | After |
| --- | --- |
| ![Jade Monsoon before](jade-before.png) | ![Jade Monsoon after](jade-after.png) |

### High Water on Lamp Street

The Flooded City gate and galleries take the place of the overlapping default arch and broken columns.

| Before | After |
| --- | --- |
| ![High Water on Lamp Street before](high-before.png) | ![High Water on Lamp Street after](high-after.png) |

### Temple of Tides in portrait

Check the gaps beside the rear columns.

| Before | After |
| --- | --- |
| ![Temple of Tides in portrait before](temple-narrow-before.png) | ![Temple of Tides in portrait after](temple-narrow-after.png) |

### Jade Monsoon in portrait

The short green segment that cut into the upper left of the sheet has cleared it.

| Before | After |
| --- | --- |
| ![Jade Monsoon in portrait before](jade-narrow-before.png) | ![Jade Monsoon in portrait after](jade-narrow-after.png) |
