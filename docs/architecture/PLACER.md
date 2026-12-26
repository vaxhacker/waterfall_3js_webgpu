# PLACER architecture and review

[Open the diagram](placer.svg) · [Player controls and adapter example](../PLACER.md) · [Review findings](#review-findings) · [Scene ownership](README.md#who-owns-a-scene)

**Reviewed on 26 December 2026 against WaterfallSim 1.14.3, commit `da91fb8c0`.** This includes PR #318 and subsequent changes to bank gestures. For the follow-up to the first draft at `91ac0b783`, see [measurements and references](PLACER-RESEARCH.md) and [playtest evidence](PLACER-PLAYTEST.md).

PLACER runs in the browser. Its placement rules read the scene locally. Apps own their gestures and artwork. A successful edit travels through the existing settings and history pipeline to playback. The waterfall view remains output only for placement.

The diagram follows the four map editors. The [controls](#shared-controls) also work independently inside five more apps. This revision fixes both [review findings](#review-findings) from the baseline above.

![A drag passes through either BankMap or PlacementMap. Both feed a visual mask and send edits through CascadeLab to history and playback.](placer.svg)

The solid arrows follow a pointer edit. The dashed arrows show where the striped overlay gets its samples. **The overlay never chooses a position.** The move rules check the proposed coordinates even when the canvas is still painting.

## Shared controls

```mermaid
flowchart TD
  A[App panel] --> G[PressDrag or keyboard]
  G --> M[Map and bank editors]
  G --> D[Dial, pad or existing app control]
  M --> S[Session, Brush or formation]
  D --> E[Detent per axis]
  S --> P[App placement rules]
  E --> P
  R[Local A/B layout] --> P
  T[Terrain and authored settings] --> W[World and Registry]
  W --> P
  P -->|visual feedback| A
  P -->|accepted edit| H[tune and applyPatch]
  H --> I[Scene history and playback]
```

| Reusable part | Contract and examples |
| --- | --- |
| [Detent](../../src/placement/feel.ts) | Track one axis per gesture. The outer band pulls the value toward a notch. The inner band captures it, then releases at 1.65 times the capture distance. Keep keyboard steps exact. BEAMZ, CAMPFIRE, the field recorder and FRONDZ use their own artwork and units. |
| [Dial](../../src/ui/placement/dial.ts) and [pad](../../src/ui/placement/pad.ts) | Pass the scene owner, current values and a callback. A dial accepts a range, step and notch. The pad maps both axes to −1 through +1. FRONDZ supplies a palm, SPHERES supplies two rotary controls. |
| [Brush and formation](../../src/placement/formation.ts) | The brush interpolates by distance with at most 128 samples per event. The adapter supplies the accumulator and a fresh set of occupied slots per stroke. Group edits resolve in stable order against fixed objects and all earlier accepted members. Shuffle tries up to 48 samples per member. Only the resulting coordinates enter history. |
| [Memory](../../src/ui/placement/memory.ts) | A bank name isolates two browser-local slots. Store serializes the host's layout. Recall delegates validation to the host. A damaged or incompatible slot flashes and leaves settings unchanged. If storage is unavailable the mounted control keeps its own copies. |
| [Pulse](../../src/ui/placement/pulse.ts) | Bank maps and BOULDER draw a short ring inside their own shadow root. It cannot intercept input and respects reduced motion. |
| [PlacementMap](../../src/ui/placement/map.ts) | Optional artwork, footprints, highlighted IDs, blocker lookup and clearance volumes customize the same surface. The striped mask is sampled. The resolver is authoritative. |

Choose the smallest control that fits the app. A lamp can snap an angle without adopting a terrain map. BOULDER retains its own seat and throw physics. No editor requires a listener on the waterfall canvas.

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

The board and bank controls opt into absolute travel in [PressDrag](../../src/ui/press-drag.ts). The pointer still has to move 5 CSS pixels with a mouse or pen and 9 with touch. After that, all ordinary travel counts. A release can supply the last sample even when no move event reached the control. Relative controls retain their old thresholds. A bank piece that starts beyond the map uses relative travel from its actual authored position. A press on the piece keeps its grip offset. A press in open space uses the point under the finger.

[Session.move](../../src/placement/session.ts) handles continuous maps. Each gesture uses an immutable board and a set of visible targets. The map rejects off-map, invalid and closely spaced suggestions before painting, leaving at least 1.6 capture radii between centers. The session checks them again with the exact resolver. Automatic roots and additional supported sites supply cap targets. SPHERES offers up to ten pool landmarks or five stations along the channel.

| Control | Catch | Release and handoff | If no mark wins |
| --- | --- | --- | --- |
| SPHERES | 12 px | 15.6 px | Try the requested point. Skim up to 14 px along nearby legal ground. |
| SHROOMZ Move | 13 px | 16.9 px | Check support and spacing. Skim up to 15 px. |
| HUSH and TINSEL | Larger of 17 px or 0.45 m | Up to 1.65 times the catch distance while nearer than home | Slide within the original local limit or restore the list on a rejected release. |

A new target within range wins over a held target when its distance is less than 75% of the current distance. A grab directly on a continuous seat suppresses its pull until the hand leaves its capture radius. Shift bypasses capture and skimming on continuous maps. Arrow keys ask the host directly. On bank maps a free marker near an edge catches at its inset display position. The saved site uses its true ground position. Both halves of a swap must fit before capture.

Skimming tries the two axes through the last landing and at most 20 nearby samples in a fan. The closest accepted result within reach wins. A jump exceeding twice the reach or a failed correction breaks contact. Leaving the map clears the latch. A subsequent direct hit can recover in the same gesture. The dashed footprint indicates a slide. A solid ring indicates capture. A barred ghost marks a failed proposal, with a dashed marker back at the start. Releasing there restores the start, even after an accepted preview. A brush lifts across off-map gaps. In Paint or Erase it keeps valid dabs on release. Escape rolls the stroke back.

The host supplies SVG pieces, optional overlays and its own inspector. The [shared styles](../../src/ui/placement/map.css) use CSS properties for handle size, ink and land treatment. The bank maps keep their own deer and tree artwork. This separation lets an app change the appearance without taking over pointer handling.

## Where a drag becomes a scene edit

1. **Start.** A press captures the pointer. Movement beyond the input threshold begins a drag. A tap on empty space on a continuous map tries a single position. The board retains the starting settings for cancellation.
2. **Move.** The editor sends changed, accepted values immediately through a bubbling, composed [tune event](../../src/ui/events.ts). The scene can therefore move before the button comes up. On an invalid continuous move, the last accepted position stays visible while a barred circle follows the pointer.
3. **Finish.** A valid release keeps the live edit. An invalid release, Escape or a cancelled drag restores the starting values. If a scene change or an external edit to the held values supersedes the gesture, the map discards the old drag. Restoring the old settings then would overwrite the new work.
4. **Record and render.** [CascadeLab.change](../../src/main.ts) applies the patch to the editable scene. The shell handles [history](../../src/sim/edit-history.ts), tours and A/B ownership. Scene files and links use the authored settings. Playback and rendering consume the resulting state. The hover point, active target, canvas pixels and zoom stay in the editor.

As an example, dragging a sphere from the pool onto a bank in Follow mode starts with the group's gap above its support. The resolver computes support under the entire footprint at the proposed X and Z, adds the original gap and rounds the height upward to a centimetre. It refuses a result above 12 m. An accepted pool edit writes the coordinates, selects the pool anchor and stops riding the current. Escape restores the captured anchor and ride settings as well as the coordinates.

## What counts as occupied?

[World](../../src/placement/world.ts) provides terrain, water, footprint and vertical clearance queries. [reservations](../../src/placement/scene.ts) derives separate trunk and crown volumes from the tree solver and samples deer routes every 0.4 m. Apps choose the checks that apply to them. Each edit uses a registry snapshot. A grove reserves the sphere envelope at its authored anchor. A moving orbit reserves the active roots. The automatic root layout is cached by terrain and generation settings. A copy receives the manual overrides.

| Path | Checks used for a proposed move |
| --- | --- |
| HUSH and TINSEL | Survey and app-specific standing rules, other placed objects, local movement limits and any return move in a swap |
| SHROOMZ | [Plant support](../../src/gpu/planting.ts) at saved precision, nearby roots, reserved planting locations and overlapping deer, tree or orbit volumes |
| SPHERES over the pool | [Group bounds](../../src/placement/orbit.ts), terrain, rocks, roots and other occupant volumes. Follow also accounts for high water. Fixed and Water permit water contact. |
| SPHERES on the river | [Channel coordinates](../../src/sim/channel.ts), a rotated footprint and the channel floor, including rocks and reserved volumes. |

SHROOMZ preserves the renderer's 16 automatic roots. In a custom layout an omitted slot inherits its root, a null slot is empty and a record supplies a manual root. The [renderer](../../src/gpu/renderer.ts) restores the automatic mushroom entries before applying overrides. The [shader](../../src/gpu/botany.wgsl) reads spread, cap limit, species, size and glow from a 24-bit value on a manual root. A root can supply up to five instances, subject to the total population.

## Why the map can stay responsive

[Mask.paint](../../src/ui/placement/mask.ts) samples cell centers in slices with a target of 2 ms, yielding between slices. It uses 72 columns on the continuous maps and 44 during a bank drag. Row count follows the aspect ratio. A new paint cancels the previous one.

A continuous board can provide a cheaper `valid` check to avoid encoding thousands of settings patches. It must agree with `resolve` at the same point. The cache tracks terrain, projection, opening and the app's `maskKey`. When adding a rule, include any new input that changes validity in that key. Bank maps use `Held.accepts` to sample local support and reachable markers. The pointer's path, sliding and snap history can affect the final result at the edge of a stripe.

## Review findings

Both cases below reproduced in Chrome with the real Lit panels and their normal `tune` → `applyPatch` round trip on controlled terrain. These reproductions describe the baseline. Both have regression tests in this revision.

### 1. SHROOMZ can activate two roots at the same point

**Impact.** A location shown as open can produce overlapping patches. Selecting the same location immediately afterward fails the separation check.

**Reproduce.** Use default settings with a flat 0.35 m terrain, zero fungi and no overrides. Select patch 16 and click the first automatic suggestion at X −3.1875, Z −0.375. The population rises to 16. Patches 1 and 16 end up 0 m apart, below the 0.31 m minimum.

**Fix.** [patchBoard](../../src/ui/placement/patches.ts) reserves every root that the proposed population will activate, excluding the moving slot. Tests cover slots 2, 6, 10 and 16, then rebuild the board after applying each move.

### 2. SPHERES elevation can bypass the map's rock clearance

**Impact.** A group can be lowered into a solid obstacle even though dragging it to that same position is blocked.

**Reproduce.** On the same flat terrain, use a rock spanning X −1 to 1, centered at Z 2 with half-depth 0.6 m and top at Y 3. Place a single sphere of radius 0.35 m at (0, 5, 2) with no drift or pulse. Select Fixed and lower Group elevation to 1 m. The slider writes `orbY = 1`. The rebuilt board rejects (0, 2) at that height.

**Fix.** The [inspector](../../src/ui/spheres-studio.ts) checks the candidate anchor and rotated group bounds with [sphereFits](../../src/ui/placement/spheres.ts). Tests exercise the blocked and raised fader values, water contact, river stations and reciprocal clearance between low spheres and roots.

## Verification and extension

Run the existing regression suites from the repository root with project dependencies and Chrome installed.

```sh
node --test tests/placer.test.mjs tests/placement-guardrails.test.mjs
node tests/placer-device.mjs
```

Check the result twice. First verify what the gesture writes. Then rebuild the board and verify that the same coordinates still fit. The [playtest guide](../PLACER.md#playtest-the-controls) includes a local instrument preview.

For a new editor, start with the [adapter example](../PLACER.md#adding-an-app). Choose the bank or continuous path, define what the scene saves, then test pointer, keyboard and inspector edits against the same placement rules. Verify cancellation both before and after replacing a scene.
