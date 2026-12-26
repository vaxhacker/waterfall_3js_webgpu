# PLACER

[Architecture diagram and implementation review](architecture/PLACER.md) · [Interaction research](architecture/PLACER-RESEARCH.md) · [Recorded journeys and test protocol](architecture/PLACER-PLAYTEST.md)

Every placement gesture starts inside an app. The waterfall displays the result. Its camera and canvas never capture a placement gesture.

The two main maps support different kinds of movement. In HUSH a hoofprint offers a checked destination, and small drags let the player adjust the animal on its footing. In SPHERES the whole pool is a target. Approaching a landmark helps with alignment, but the player can stop between landmarks. Both interactions should let someone judge a move by looking at the map.

## First minute

1. Open **SPHERES → Place → Map**. Drag from the pool across a bank with **Follow** selected. The group rises with the ground. Try **Fixed**, lower the group and watch the hatch cover more of the bank. Tap open space to move there. Switch to **Bend** to work along the river. **Pool** brings the group back.
2. Open **SHROOMZ → Place**. Choose a patch and drag the cap. Try **Zoom** when two caps overlap. The patch menu selects even a completely obscured root. Mint caps have custom settings. Pink caps inherit their locations from the scene. Choose **Whole** to see both banks again.
3. Open **HUSH** or **TINSEL**. Add a deer or a tree and hold it over the water. The striped area shows blocked ground. Move toward a print or a star to snap. A diagonal bar marks a rejected position. Release over the bar to restore the original arrangement.

All four editors use scene edits. Escape cancels a drag. Arrow keys nudge the selected piece. Shift makes keyboard steps larger or jumps to the next bank site. Shift during a pointer drag gives fine control. The blocked symbol and hatching work without color. Bank maps keep a visually hidden live region for assistive technology.

| HUSH | TINSEL |
| --- | --- |
| ![Hoofprints and a blocked drop over the pool](media/placer-hush.png) | ![A decorated tree with star targets on both banks](media/placer-tinsel.png) |

| SHROOMZ | SPHERES |
| --- | --- |
| ![Zoomed mushroom patch with local controls](media/placer-shroomz-340.png) | ![The sphere group on the river bend with the banks hatched](media/placer-channel-340.png) |

## Playtest the controls

Run `node tests/placer-device.mjs --play` and open the printed `PLACER.html` file. The companion `PLACER-review.html` pairs the recordings with playable starts. Choose one of 13 starts or append a number such as `#05` to the file URL. Each start opens a real app panel. The selector, Wide / Phone and Reset belong to this preview. Phone changes the panel width to 340 CSS pixels. Test real touch separately.

The apps share scene settings within one trial and landscape. Try moving the orbit in SPHERES and checking the same ground in SHROOMZ. Changing the trial or switching between Lunar Falls and Golden Hour keeps the other setups in memory. Reset replaces the current setup. Reloading clears the runs. Stored layouts can survive a reload. BOULDER has a separate shelf on Milkweed at Noon. The preview omits live video, audio and simulation playback.

| Start | A short challenge |
| --- | --- |
| 01 Open pool | Catch a ring, let go, then pick up the group and park between rings. |
| 02 Low banks | Graze the hatched edge, then push well into it. Predict which releases will return home. |
| 03 River bend | Follow the channel through two marks and stop between them. |
| 04 Six caps | Take a cap out of its seat slowly. Approach a dotted seat from each side. |
| 05 Full grove | Grab between two overlapping caps, then select the rear one through its patch control. |
| 06 Blank bank | Paint a curve, leave the map and come back. Check the gap, then try a locked root and Erase. |
| 07 Hoofprints | Start a deer, make a small adjustment and cross to a print. Release over water on the way back. |
| 08 Tree seats | Try a star near an edge. Add a second tree and attempt a swap. |
| 09 Palm pad | Sweep diagonally through the middle. Let one axis catch while continuing along the other. |
| 10 Lamp aim | Sweep past an angle, reverse and approach slowly. |
| 11 Mic rail | Slide the stand, then adjust its aim. Check how the motion feels at an end stop. |
| 12 Fire draft | Move through the center and come back. Try stopping just beside it. |
| 13 Stone shelf | Compare a short slide with a flick. The original BOULDER physics decide where it settles. |

For feedback, record the number, landscape, width, input, what you expected and what happened when you released. A useful example is “05, Golden Hour, phone width, touch. I grabbed the lower cap and the upper one moved.” No instructions appear over the playing surface.

### Longer sessions

| App | Try this |
| --- | --- |
| SPHERES | Drag from open water onto a bank. Spin Turn and Phase by dragging sideways or up. Pull the elevation fader toward a rock. Switch the crosshair on to see clearance volumes. |
| SHROOMZ | Choose Paint, then Clear free. Draw a curve, lock two pads, and erase through the middle. In Group, select a few roots and try rotating, copying or shuffling them. |
| HUSH | Hold a deer over water, then slide toward a print. Cross the edge of the target slowly. |
| TINSEL | Drag a tree across neighboring stars. Try exchanging two trees with very different crowns. |
| FRONDZ | Grow palms, open Place and sweep the palm pad diagonally. Move one axis with the arrow keys, then scrub Seed. |
| BEAMZ | Sweep the aim through a principal angle, then try to stop just off it. |
| MICS | Slide a stand along its rail, then turn the head. |
| CAMPFIRE | Drag the fire and adjust its draft. Feel the points where it holds, then releases. |
| BOULDER | Slide a stone across the shelf and release over a seat. Try a fast pass and an off-target release. |

| SHROOMZ · Group | SPHERES · Map |
| --- | --- |
| ![Selected caps and numbered pads](media/placer-group.png) | ![Turn and Phase wheels beside the orbit map](media/placer-orbit.png) |

## What goes where

| Responsibility | Shared code | Supplied by the app |
| --- | --- | --- |
| Geometry | `src/placement/world.ts` samples terrain, ground slope and water depth, and checks a volume against terrain, structures, rocks and cylindrical occupants | Which surfaces count and the object's size |
| Occupancy | `src/placement/scene.ts` describes tree trunks and crowns separately and samples deer walks | Which occupants to avoid and how much space to reserve |
| Interaction | `src/placement/session.ts` captures and releases snap targets in screen units, resolves proposals and falls back to free placement | Candidate sites, capture radius and an exact resolver |
| Surface | `src/ui/placement/map.ts` handles projection, resize, pointer capture, touch, keyboard, cancellation and patch delivery | A Board with stable IDs, selection, artwork, settings and a mask key |
| Feedback | `src/ui/placement/mask.ts` samples blocked areas in short slices and draws diagonal hatching | Each app supplies its validity check, ink, palette and ghost artwork |
| Bank editing | `src/ui/bank-map.ts`, `placing.ts` and `sites.ts` retain local sliding, turning, swapping, survey results and group placement | HUSH poses, walking clearance and hoofprints. TINSEL height, bough clearance and stars |

Use the continuous board for a new point, patch or floating group. Use the bank editor for an object that must stand at a site, may trade places with another object and needs a turn handle. A custom surface can also use World, Magnet, Session and Mask individually.

## Adding an app

Create a board from the **authored** scene. Pass it to the shared Lit element and listen for the normal bubbling `tune` event. Place the app's artwork in each Piece and optional lines or footprints in the board overlay. The parent owns the inspector and selection. Set `--place-ink`, `--place-land`, `--target` and `--mask-ink` on the element for the app's style.

The smallest useful resolver has one object and a pair of horizontal coordinates. The following excerpt uses the actual SPHERES settings for an example of free placement at a fixed height.

```ts
const profile: Profile<Partial<Settings>> = {
  sites: [outlet],
  snap: 12,
  glide: 14,
  resolve(point) {
    const p = { x: cm(point.x), z: cm(point.z) }
    if (!world.free(p, settings.orbY, bounds)) return
    return { ...p, value: { orbX: p.x, orbZ: p.z, orbAnchor: 0 } }
  },
}
```

For the complete implementation see [the sphere adapter](../src/ui/placement/spheres.ts) and [the patch adapter](../src/ui/placement/patches.ts).

- Keep the resolver pure. Validate the position **after rounding** so the saved result still fits.
- Give the board a stable owner for a scene visit. Include every setting the gesture can change in `start`. A new owner, terrain, selection or external edit supersedes the gesture. Never restore an old scene over it.
- Return an absent candidate to refuse a move. A blocked target cannot prevent a legal free drop. With `glide`, the magnet releases at 1.3 times the capture radius or hands off to a clearly closer seat. Without it, a single target holds out to 1.65 times the radius. Set distances in CSS pixels.
- Include all validity inputs in `maskKey`. The terrain object and map projection already participate in invalidation. Omit the position of the moving piece when it does not affect validity. Provide `valid` if encoding patches for the mask would be expensive. It must agree with the resolver.
- Use world metres in X and Z. The upper-left corner is the area origin. Positive Z runs down the map. Elevation is Y. Each canvas cell samples its centre. The mask is a guide, and the exact solver checks each movement. The UI never reads pixels back to decide a move.
- Use the existing gesture history and settings storage. The editor owns no extra undo stack or save file.

## App policies

### SPHERES

**Turn** and **Phase** catch at 45° intervals. The arrow keys step by one degree. A rejected height or angle leaves the last valid setting in place. **Store** followed by **A** or **B** saves a layout. Tap a filled letter to recall it. The two slots belong to this app and browser. Recall checks the current landscape. The crosshair toggles an extra clearance overlay.

The bright chrome handle moves the **whole arrangement**. The outline uses the same conservative bounds as automatic placement. It includes radius, satellites, drift, elastic stretch and motion. Frozen groups can use tighter measured bounds. The circles show the moving forms. The dashed ellipse is a visual guide to the orbit. A box can reserve more space than an individual moving bead needs.

**Follow** carries the starting gap above terrain or high water. **Fixed** keeps the centre at a world height. **Water** shows height relative to the pool's high-water reference. The horizontal pool has one reference level, so Fixed and Water give the same horizontal drag at a given height. On a sloping river Fixed changes clearance to keep world height while Water keeps the same clearance. Fixed and Water allow deliberate contact with water. An unknown solid roof blocks the whole column. Known boulders can be cleared by lifting the group.

The pool view covers both sides from −12 to +12 m and Z from −6 to 18 m. **Bend** and **Source** select a separate river view. The adapter converts the pointer to distance along the shaped river and percentage across it, turns the footprint with the channel and stores a river anchor. Placing by hand stops riding the current. The existing named positions, **Auto place** and **Fit** remain available. A manual drag never requests a camera move, a smaller radius or a new seed.

### SHROOMZ

**Move** keeps the original patch inspector. **Paint** copies its traits to available slots. **Erase** removes roots along a stroke. In either brush mode, numbered pads lock individual roots against edits. **Clear free** empties unlocked slots. **Group** starts with every unlocked root selected. Tap pads or caps to change the selection, or use **None** and start with a single root. The two rows of buttons rotate, mirror, contract, expand, nudge and duplicate. **Shuffle** tries new positions inside the selection bounds. Group edits succeed together or leave every member in place. Locks are temporary editor state. Unlock before recalling a stored layout or redistributing the whole grove.

The sixteen roots already used by the renderer are the editable units. Each root feeds up to five mushroom instances. The global mushroom count still supplies the population. **Cap limit** can thin a single root. Spread is in millimetres and cannot exceed actual support. Size and glow multiply the grove settings. A glow multiplier cannot illuminate a dark grove by itself.

The empty `mushroomPatches` setting keeps automatic placement. In a custom layout each omitted slot inherits its automatic root, a removed slot is null and a planted slot stores centimetre coordinates and local controls. The codec uses a version and up to sixteen ten-character records, strictly ordered and checked on load. The fourth component of a manual GPU root carries an exactly representable 24-bit integer. It contains 9 bits of safe spread, 3 of count, 4 of species, 4 of scale and 4 of glow. Automatic roots retain their original signed room value. A masked root below the scene can return when flood water recedes.

**Ring**, **Trail** and **Cluster** redistribute the grove around the selected patch. Narrow ground may distort the pattern or leave slots empty. **Remove** clears a slot, **Reset** returns that slot to automatic placement and **Auto** returns the whole layout to automatic placement. A saved look holds the grove's appearance. Positions and local overrides travel with the scene and its link.

### FRONDZ

Open **Place** after planting palms. The pad controls Side and Distance together. The wheel changes the arrangement seed. **View** folds the pad away.

![FRONDZ palm controls and arrangement wheel](media/placer-palm.png)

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
