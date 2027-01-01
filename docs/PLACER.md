# PLACER

Each app defines placement inside its own window. HUSH offers checked hoofprints and small adjustments on the ground. SPHERES places a whole group from a landmark, exact coordinates or an optional map. The main screen shows the result.

## First minute

1. Open **SPHERES → Place**. Choose **Pool**, then **Adjust**. Move the group with sliders or type a position. Press **Places** and choose **Bend** to move upstream. To drag instead, open **Map**. With **Follow** selected the group rises over obstacles. Try **Fixed** and lower the group to see more of the bank covered by stripes.
2. Open **SHROOMZ → Place**. Choose a patch and drag the cap. Try **Zoom** when two caps overlap. The patch menu selects even a completely obscured root. Mint caps have custom settings. Pink caps inherit their locations from the scene. Choose **Whole** to see both banks again.
3. Open **HUSH** or **TINSEL**. Add a deer or a tree and hold it over the water. The striped area shows blocked ground. Move toward a print or a star to snap. A diagonal bar marks a rejected position. Release over the bar to restore the original arrangement.

All four editors use scene edits. Escape cancels a drag. Arrow keys nudge the selected piece. Shift makes keyboard steps larger or jumps to the next bank site. Shift during a pointer drag gives fine control. The blocked symbol and hatching work without color. Bank maps keep a visually hidden live region for assistive technology.

| HUSH | TINSEL |
| --- | --- |
| ![Hoofprints and a blocked drop over the pool](media/placer-hush.png) | ![A decorated tree with star targets on both banks](media/placer-tinsel.png) |

| SHROOMZ | SPHERES |
| --- | --- |
| ![Zoomed mushroom patch with local controls](media/placer-shroomz-340.png) | ![The sphere group on the river bend with the banks hatched](media/placer-channel-340.png) |

## What goes where

| Responsibility | Shared code | Supplied by the app |
| --- | --- | --- |
| Geometry | `packages/waterfall-core/src/placement/world.ts` samples terrain, ground slope and water depth, and checks a volume against terrain, structures, rocks and cylindrical occupants | Which surfaces count and the object's size |
| Channel | `packages/waterfall-core/src/placement/channel.ts` projects the moving banks, rotates a footprint with the river and returns a world position and minimum clearance | Half-extents, heading response, occupants, distance upstream and fraction across |
| Terrain changes | The `prepareTerrain` app input checks proposed settings against the landscape cache before a scene edit | A function that returns false when the request is stale |
| Occupancy | `packages/waterfall-core/src/placement/scene.ts` describes tree trunks and crowns separately and samples deer walks | Which occupants to avoid and how much space to reserve |
| Interaction | `packages/waterfall-core/src/placement/session.ts` captures and releases snap targets in screen units, resolves proposals and falls back to free placement | Candidate sites, capture radius and an exact resolver |
| Surface | `packages/waterfall-core/src/ui/placement/map.ts` handles projection, resize, pointer capture, touch, keyboard, cancellation and patch delivery | A Board with stable IDs, selection, artwork, settings and a mask key |
| Feedback | `packages/waterfall-core/src/ui/placement/mask.ts` samples blocked areas in short slices and draws diagonal hatching | Each app supplies its validity check, ink, palette and ghost artwork |
| Bank editing | `packages/waterfall-core/src/ui/bank-map.ts`, `placing.ts` and `sites.ts` retain local sliding, turning, swapping, survey results and group placement | HUSH poses, walking clearance and hoofprints. TINSEL height, bough clearance and stars |

Use the continuous board for a new point, patch or floating group. Use the bank editor for an object that must stand at a site, may trade places with another object and needs a turn handle. A custom surface can also use World, Magnet, Session and Mask individually.

## Adding an app

Create a board from the **authored** scene. Pass it to the shared Lit element and listen for the normal bubbling `tune` event. Place the app's artwork in each Piece and optional lines or footprints in the board overlay. The parent owns the inspector and selection. Set `--place-ink`, `--place-land`, `--target` and `--mask-ink` on the element for the app's style.

The smallest useful resolver has one object and a pair of horizontal coordinates. The following excerpt uses the actual SPHERES settings for an example of free placement at a fixed height.

```ts
const profile: Profile<Partial<Settings>> = {
  sites: [outlet],
  snap: 7,
  resolve(point) {
    const p = { x: cm(point.x), z: cm(point.z) }
    if (!world.free(p, settings.orbY, bounds)) return
    return { ...p, value: { orbX: p.x, orbZ: p.z, orbAnchor: 0 } }
  },
}
```

For the complete implementation see [the sphere adapter](../packages/waterfall-core/src/ui/placement/spheres.ts) and [the patch adapter](../packages/waterfall-core/src/ui/placement/patches.ts).

- Keep the resolver pure. Validate the position **after rounding** so the saved result still fits.
- Give the board a stable owner for a scene visit. Include every setting the gesture can change in `start`. A new owner, terrain, selection or external edit supersedes the gesture. Never restore an old scene over it.
- Return an absent candidate to refuse a move. A blocked target cannot prevent a legal free drop. A captured suggestion releases at 1.65 times the capture radius, which suppresses flicker at a boundary.
- Include all validity inputs in `maskKey`. The terrain object and map projection already participate in invalidation. Omit the position of the moving piece when it does not affect validity. Provide `valid` if encoding patches for the mask would be expensive. It must agree with the resolver.
- Use world metres in X and Z. The upper-left corner is the area origin. Positive Z runs down the map. Elevation is Y. Each canvas cell samples its centre. The mask is a guide, and the exact solver checks each movement. The UI never reads pixels back to decide a move.
- Use the existing gesture history and settings storage. The editor owns no extra undo stack or save file.

## App policies

### SPHERES

The landmark buttons, Adjust and Map share the same clearance checks. **Bend** and **Source** can enable a river. The app waits for the proposed terrain, checks the position, then submits both changes in one edit. A later choice, a scene change or closing the app supersedes a pending move.

The landscape rasterizer keeps separate obstacle masks for ground and river users. The straight river mesh is a template. Ground users still avoid it. Over the river the engine tests fixed structures independently and projects bank stones into the shaped channel with finite heights. It samples the bed and raised banks across the rotated footprint, including upstream of the pool grid. A fixed wall remains solid even where it shares a cell with the template.

On the optional map the bright chrome handle moves the **whole arrangement**. The outline uses the same conservative bounds as automatic placement. It includes radius, satellites, drift, elastic stretch and motion. Frozen groups can use tighter measured bounds. The circles show the moving forms. The dashed ellipse is a visual guide to the orbit. A box can reserve more space than an individual moving bead needs.

**Follow** carries the starting gap above terrain or high water. **Fixed** keeps the centre at a world height. **Water** shows height relative to the pool's high-water reference. The horizontal pool has one reference level, so Fixed and Water give the same horizontal drag at a given height. On a sloping river Fixed changes clearance to keep world height while Water keeps the same clearance. Fixed and Water allow deliberate contact with water. An unknown solid roof blocks the whole column. Known boulders can be cleared by lifting the group.

The pool view covers both sides from −12 to +12 m and Z from −6 to 18 m. **Bend** and **Source** select a separate river view. The adapter converts the pointer to distance along the shaped river and percentage across it, turns the footprint with the channel and stores a river anchor. Placing by hand stops riding the current. The existing named positions, **Auto place** and **Fit** remain available. A manual drag never requests a camera move, a smaller radius or a new seed.

### SHROOMZ

The sixteen roots already used by the renderer are the editable units. Each root feeds up to five mushroom instances. The global mushroom count still supplies the population. **Cap limit** can thin a single root. Spread is in millimetres and cannot exceed actual support. Size and glow multiply the grove settings. A glow multiplier cannot illuminate a dark grove by itself.

The empty `mushroomPatches` setting keeps automatic placement. In a custom layout each omitted slot inherits its automatic root, a removed slot is null and a planted slot stores centimetre coordinates and local controls. The codec uses a version and up to sixteen ten-character records, strictly ordered and checked on load. The fourth component of a manual GPU root carries an exactly representable 24-bit integer. It contains 9 bits of safe spread, 3 of count, 4 of species, 4 of scale and 4 of glow. Automatic roots retain their original signed room value. A masked root below the scene can return when flood water recedes.

**Ring**, **Trail** and **Cluster** redistribute the grove around the selected patch. Narrow ground may distort the pattern or leave slots empty. **Remove** clears a slot, **Reset** returns that slot to automatic placement and **Auto** returns the whole layout to automatic placement. A saved look holds the grove's appearance. Positions and local overrides travel with the scene and its link.

### HUSH and TINSEL

Keep their original surveys, local movement limits, pose or height rules, full walking clearance and existing scene strings. The mask appears during the drag. The bank solver can slide a piece locally or transfer it to a marked site. A remote occupied site can swap two objects only when both placements fit. The pending group helper lets the preferred arrangement arrive early, waits for the full survey before a fallback and cancels when the user changes scenes or undoes a look.

## Verification

Run from the project root with the project dependencies installed.

```sh
npm run check
node --test tests/placer.test.mjs tests/placement-guardrails.test.mjs
node tests/placer-device.mjs
node --test tests/hush.test.mjs tests/tinsel.test.mjs tests/spheres.test.mjs tests/shroomz.test.mjs
CASCADE_DAWN=.cache/dawn.node node --test tests/shroomz-models.test.mjs
```

The browser test runs in the HUSH group of the interface suite and can also run on its own. It uses installed Chrome, a real preset landscape and the actual Lit editors. It checks desktop and phone input, Escape, pointer cancellation, lost capture, fine movement, outside release, scene replacement before and during a drag, zoom, mask cells, per-root changes and both bank maps. Set `PICTURES` to an existing directory to capture the panels. The harness does not run the full waterfall simulation. The native GPU test checks the mushroom shader separately.

## Further applications

FRONDZ could adopt a bank profile for a trunk plus a leaning crown. A lamp could use a continuous map with a height and aim inspector. A boulder could keep its throwing animation while using the shared occupancy checks. Future apps can also use the geometry checks directly with their own buttons, numeric fields or path editors.
