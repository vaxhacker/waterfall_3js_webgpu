# PLACER architecture and review

[Open the diagram](placer.svg) · [Player controls and adapter example](../PLACER.md) · [Review findings](#review-findings) · [Scene ownership](README.md#who-owns-a-scene)

**Reviewed on 26 December 2026 against WaterfallSim 1.14.3, commit `da91fb8c0`.** This includes PR #318 and subsequent changes to bank gestures.

PLACER runs in the browser. It shares input handling, snapping, map feedback and scene editing across four instruments. Each instrument still determines what can stand, grow or move in its part of the landscape. It reads the current scene and returns settings changes without a network request during a drag.

**Review result.** Two edits can leave the map rejecting its own result. SHROOMZ can activate overlapping roots, and the SPHERES elevation slider can lower a group into a rock. [Reproductions and proposed checks](#review-findings) follow the design.

![A drag passes through either BankMap or PlacementMap. Both feed a visual mask and send edits through CascadeLab to history and playback.](placer.svg)

The solid arrows follow a pointer edit. The dashed arrows show where the striped overlay gets its samples. **The overlay never chooses a position.** The move rules check the proposed coordinates even when the canvas is still painting.

## Which path should an app use?

Choose the path by what happens when the pointer leaves a marked position. A deer can slide a short way or trade sites with a neighbor. A sphere can stop between landmarks. These behaviors need different rules for the same gesture.

| Instrument | Map and rules | What moves | Authored settings |
| --- | --- | --- | --- |
| HUSH | [DeerMap](../../src/ui/deer-map.ts) and [Herding](../../src/ui/herding.ts) | One animal, including its pose and room to walk | [deer](../../src/sim/placed-deer.ts) |
| TINSEL | [TreeMap](../../src/ui/tree-map.ts) and [Planting](../../src/ui/planting.ts) | One tree, with trunk, branches and height constraints | [xmasTrees](../../src/sim/placed-trees.ts) |
| SHROOMZ | [patchBoard](../../src/ui/placement/patches.ts) | One root or an arrangement of roots | [mushroomPatches](../../src/sim/placed-patches.ts) and `fungi` |
| SPHERES | [sphereBoard](../../src/ui/placement/spheres.ts) | The whole group, including its motion envelope | [orb settings](../../src/sim/suspended.ts) for pool coordinates or channel anchor, elevation, count and ride |

### Bank sites

[BankMap](../../src/ui/bank-map.ts) owns selection, turns, drag feedback and cancellation. A [survey](../../src/ui/sites.ts) supplies candidate sites, suggested groups and a check for problems with a placement. A pending look can use its first choice as soon as it arrives. It waits for a completed survey before choosing a fallback. Changing scenes, editing the list or undoing the look can cancel that pending choice.

[Placing.hold](../../src/ui/placing.ts) captures the original list, home site and neighbors. It caches the result of each possible transfer for that drag. A move can slide within 1.2 m of home or snap to another site. A swap needs room at both destinations. If the nearest local result trails the hand by more than 0.32 m and there is no site transfer, the barred circle appears. Release there restores the original list. HUSH handles the latest movement once per animation frame and flushes it on release. TINSEL processes each move immediately.

### Continuous maps

[PlacementMap](../../src/ui/placement/map.ts) owns pointer capture through [PressDrag](../../src/ui/press-drag.ts), the keyboard handler, projection, canvases and drag state. The app supplies a `Board` with its terrain, scene owner, selection, artwork, snap sites, original settings and a resolver. X and Z are horizontal metres. Positive Z runs down the map. Y is elevation.

[Session.move](../../src/placement/session.ts) asks `Magnet` for a target, tries the board resolver there, then tries the free point if needed. SHROOMZ captures within 10 CSS pixels and SPHERES within 7. A captured target stays active out to 1.65 times the capture distance. Shift bypasses attraction on this path. The bank path shares `Magnet` in marker mode, which can switch sooner to a clearly closer site. Arrow keys on a continuous board call the resolver directly.

The host supplies SVG pieces, optional overlays and its own inspector. The [shared styles](../../src/ui/placement/map.css) use CSS properties for handle size, ink and land treatment. The bank maps keep their own deer and tree artwork. This separation lets an app change the appearance without taking over pointer handling.

## Where a drag becomes a scene edit

1. **Start.** A press captures the pointer. Movement beyond the input threshold begins a drag. A tap on empty space on a continuous map tries a single position. The board retains the starting settings for cancellation.
2. **Move.** The editor sends changed, accepted values immediately through a bubbling, composed [tune event](../../src/ui/events.ts). The scene can therefore move before the button comes up. On an invalid continuous move, the last accepted position stays visible while a barred circle follows the pointer.
3. **Finish.** A valid release keeps the live edit. An invalid release, Escape or a cancelled drag restores the starting values. If a scene change or an external edit to the held values supersedes the gesture, the map discards the old drag. Restoring the old settings then would overwrite the new work.
4. **Record and render.** [CascadeLab.change](../../src/main.ts) applies the patch to the editable scene. The shell handles [history](../../src/sim/edit-history.ts), tours and A/B ownership. Scene files and links use the authored settings. Playback and rendering consume the resulting state. The hover point, active target, canvas pixels and zoom stay in the editor.

As an example, dragging a sphere from the pool onto a bank in Follow mode starts with the group's gap above its support. The resolver computes support under the entire footprint at the proposed X and Z, adds the original gap and rounds the height upward to a centimetre. It refuses a result above 12 m. An accepted pool edit writes the coordinates, selects the pool anchor and stops riding the current. Escape restores the captured anchor and ride settings as well as the coordinates.

## What counts as occupied?

[World](../../src/placement/world.ts) provides terrain, water, footprint and vertical clearance queries. [occupied](../../src/placement/scene.ts) derives separate trunk and crown volumes from the tree solver and samples deer routes every 0.4 m. Apps choose the checks that apply to them. There is no global reservation table.

| Path | Checks used for a proposed move |
| --- | --- |
| HUSH and TINSEL | Survey and app-specific standing rules, other placed objects, local movement limits and any return move in a swap |
| SHROOMZ | [Plant support](../../src/gpu/planting.ts) at saved precision, nearby roots, reserved planting locations and overlapping deer or tree volumes |
| SPHERES over the pool | [Group bounds](../../src/ui/sphere-choices.ts), terrain, rocks and occupant volumes. Follow also accounts for high water. Fixed and Water permit water contact. |
| SPHERES on the river | [Channel coordinates](../../src/sim/channel.ts), a rotated footprint and the channel floor and rocks. This branch calls `floorAt` directly and omits the pool's deer and tree volume checks. |

SHROOMZ preserves the renderer's 16 automatic roots. In a custom layout an omitted slot inherits its root, a null slot is empty and a record supplies a manual root. The [renderer](../../src/gpu/renderer.ts) restores the automatic mushroom entries before applying overrides. The [shader](../../src/gpu/botany.wgsl) reads spread, cap limit, species, size and glow from a 24-bit value on a manual root. A root can supply up to five instances, subject to the total population.

## Why the map can stay responsive

[Mask.paint](../../src/ui/placement/mask.ts) samples cell centers in slices with a target of 2 ms, yielding between slices. It uses 72 columns on the continuous maps and 44 during a bank drag. Row count follows the aspect ratio. A new paint cancels the previous one.

A continuous board can provide a cheaper `valid` check to avoid encoding thousands of settings patches. It must agree with `resolve` at the same point. The cache tracks terrain, projection, opening and the app's `maskKey`. When adding a rule, include any new input that changes validity in that key. Bank maps use `Held.accepts` to sample local support and reachable markers. The pointer's path, sliding and snap history can affect the final result at the edge of a stripe.

## Review findings

Both cases below reproduced in Chrome with the real Lit panels and their normal `tune` → `applyPatch` round trip on controlled terrain. They are open findings in the reviewed revision. The proposed checks describe desired behavior.

### 1. SHROOMZ can activate two roots at the same point

**Impact.** A location shown as open can produce overlapping patches. Selecting the same location immediately afterward fails the separation check.

**Reproduce.** Use default settings with a flat 0.35 m terrain, zero fungi and no overrides. Select patch 16 and click the first automatic suggestion at X −3.1875, Z −0.375. The population rises to 16. Patches 1 and 16 end up 0 m apart, below the 0.31 m minimum.

**Cause and proposed check.** [patchBoard](../../src/ui/placement/patches.ts) builds the occupied list from the current population. Its returned patch can increase that population and activate additional inherited roots. Compute the occupied list for the proposed population, excluding only the moving slot and absent roots. Test that every accepted move into a higher slot still passes separation after applying the patch and rebuilding the board.

### 2. SPHERES elevation can bypass the map's rock clearance

**Impact.** A group can be lowered into a solid obstacle even though dragging it to that same position is blocked.

**Reproduce.** On the same flat terrain, use a rock spanning X −1 to 1, centered at Z 2 with half-depth 0.6 m and top at Y 3. Place a single sphere of radius 0.35 m at (0, 5, 2) with no drift or pulse. Select Fixed and lower Group elevation to 1 m. The slider writes `orbY = 1`. The rebuilt board rejects (0, 2) at that height.

**Cause and proposed check.** The [elevation input](../../src/ui/spheres-studio.ts) writes `orbY` or `orbClear` directly. Have it check the candidate height against the same solid-clearance rules as the [map resolver](../../src/ui/placement/spheres.ts). Test the obstructed height and a valid height above the rock. Retain intentional water contact and test river clearance separately.

## Verification and extension

Run the existing regression suites from the repository root with project dependencies and Chrome installed.

```sh
node --test tests/placer.test.mjs tests/placement-guardrails.test.mjs
node tests/placer-device.mjs
```

The review run passed all 88 Node cases and the Chrome panel suite. Those suites cover snapping, cancellation, mask agreement, scene changes, serialization and renderer uploads. The two probes above add a different question for future tests. **After applying the proposed edit, does the rebuilt board still accept the result?**

For a new editor, start with the [adapter example](../PLACER.md#adding-an-app). Choose the bank or continuous path, define what the scene saves, then test pointer, keyboard and inspector edits against the same placement rules. Verify cancellation both before and after replacing a scene.
