# PLACER field guide

[Launch instructions and all 13 starts](../PLACER.md#playtest-the-controls) · [Design references and measurements](PLACER-RESEARCH.md) · [System diagram](placer.svg)

Run `node tests/placer-device.mjs --play`. Open `.cache/PLACER-review.html` for the films and matching practice scenes, or go straight to `.cache/PLACER.html`. Each number loads the working app on its own trial. Selecting another app within that trial carries the scene over. Try the same gesture on both landscapes before resetting. A print, star or ring is a destination. The striped shade shows where a direct placement would fail. The exact rule runs again on each move.

## Four journeys

| Watch the gesture | What to watch for | Try it again |
| --- | --- | --- |
| [SPHERES](../media/placer-spheres.mp4) | A chrome group crosses the pool. A solid outline closes on a ring. | In 01, leave the ring by a little. In 02, push across a bank with the low, fixed group. See whether you can predict a return before release. |
| [SHROOMZ](../media/placer-shroomz.mp4) | A single cap passes through refused terrain on its way to another seat. | In 04, drag slowly from the starting seat and back. In 05, aim between neighboring caps. In 06, sweep a curve off the edge, then resume on the other bank. |
| [HUSH](../media/placer-hush.mp4) | A local slide becomes a transfer. A captured deer stands at its landing while the hand is still down. | In 07, try the same destination by tapping. Pull toward water, pause, and return to the print before lifting. Then release over water instead. |
| [TINSEL](../media/placer-tinsel.mp4) | A star on the outer bank catches where the mark is drawn. | In 08, exchange two trees. Enlarge one and check both ends of the swap. A failed return trip must leave the pair as it was. |

The white cursor ring in these clips is a recording aid. Each clip samples 33 frames from Chrome at known points in a pointer path and replays them at 10 fps. They show motion and state transitions. Use the playable version to judge speed and feel. [The fifth film](../media/placer-input.mp4) visualizes a controlled solver comparison on simple geometry.

## Reproducing the stall

The first Chrome recording in this iteration exposed two failures. Dragging the first cap across the refused center of the pool could stop it short of the lower-right mark. Pressing Escape during a paint stroke could leave two roots behind. Automated solver sweeps alone missed both.

| [First recording](../media/placer-shroomz-stall.mp4) | [Same path after the fix](../media/placer-shroomz.mp4) |
| --- | --- |
| ![White ring is on the lower-right seat, cap stopped short](../media/placer-shroomz-stall.png) | ![Cap caught under the same pointer](../media/placer-shroomz-catch.png) |

A local ghost or brush redraw could run before the parent app supplied the edited board. Comparing the new edit to that older board ended the gesture as though another scene had taken over. Only compare the edit with incoming board changes. The pointer can now continue through the first accepted frame after a miss. A replacement scene still takes priority. The first recording is an intermediate build of this revision. The separate input study uses the original PR commit.

## What the player is trying to do

**Find a place without reading.** A new player scans for a landing before grabbing. The cap and orbit maps offer seats at rest. Bank masks appear on pickup because the legal destinations depend on who is moving. Ask someone to point to a likely landing. If they hunt in the inspector, record what they looked at first.

**Change their mind halfway.** A player often drags over water on the way to the other bank. Rejecting a sample should leave the pointer in their hand. The barred ghost shows the missed point. The last accepted preview can still be visible. On a refused continuous move, the hollow origin shows where release returns the piece. Ask for a prediction before release. A wrong prediction is a feedback failure even if the saved geometry is legal.

**Move a little after a catch.** Catching a mark is only half of the task. Pick the piece up again and move it a few pixels. A seated piece should start moving when the tap threshold clears. Once another seat holds, a small tremor should leave the same winner. Check a slow approach, a fast crossing and a reversal near the midpoint. Stop between marks too. SPHERES deliberately preserves free positions in the pool and on the sides where the group fits.

**Keep a rhythm.** In 09 cross the palm pad's center along one axis, then the other. In 10 and 11 try a deliberate overshoot and a small correction. In 12 compare draft near the center with either extreme. In 13 flick and slide the same stone. The instruments can share a catch rule or an input primitive while keeping different constraints, artwork and timing. The shelf retains its own physics.

## Measured on preset terrain

The real board, map renderer and placement session ran against every visible suggestion in both directions. The counts below are from the 13-start setup. Each trip used one session, so a previous catch could interfere with the next. These are code-level checks of coordinates and resolved edits. They exclude browser hit testing and finger occlusion.

| Trial | Lunar Falls at 216 / 320 / 440 px | Golden Hour at 216 / 320 / 440 px |
| --- | --- | --- |
| 01 Open pool | 10 / 10 / 10 | 10 / 10 / 10 |
| 03 River bend | 2 / 2 / 2 | 2 / 2 / 2 |
| 04 Six caps | 10 / 12 / 13 | 9 / 12 / 13 |
| 05 Full grove | 5 / 5 / 5 | 4 / 4 / 4 |

All **336 visits** across 168 visible seat instances matched the expected legal edit. Counts vary because terrain, occupied ground and on-screen spacing suppress suggestions. The initial short river example had just one valid station in each landscape. Trial 03 now starts with a small sphere at 14 m on a 20 m channel. Both landscapes have room to practice a transfer. This changes only the practice setup. The underlying clearance check still applies at every station.

## Regression checklist

- [x] Sweep neighboring targets, fine movement, departure, overshoot, recovery and a long jump. Compare the input traces in both implementations.
- [x] Check a flick with no intermediate move, a refused last frame and a release outside the map with delayed parent updates.
- [x] Retain relative movement for a preset that places an animal beyond the visible border. The edge handle represents its actual position.
- [x] Check real terrain and distinguish visible targets from unoccupied space. Inspect the exact edit selected at each mark.
- [x] Repeat the SHROOMZ crossing in Chrome. Check that Escape removes the whole paint stroke and that an intervening redraw cannot end the gesture for touch, pen or mouse.
- [x] Verify both 640 and 340 px device runs, including every sampled cell in the tested continuous masks. Exercise touch, keyboard, capture loss, scene replacement, zoom, locks and groups.
- [x] Record the four app journeys. Each showed a catch before release, changed the scene and retained the exact held edit on release.
- [x] Visit all 13 starts in Chrome with reduced motion. Check shared scene state, reset, tap placement in each bank app and the controls in 09 through 13. The fixed sphere in 02 shaded 64.4% of the map in Lunar Falls. A rejected drop after a valid preview restored its initial position.
- [x] Decode all six movies. Check playback, paired playback of the two crossing clips, phone and desktop review layouts, and the link from the film to 04.

| 01 • Captured | 02 • Refused |
| --- | --- |
| ![Orbit landing on the ring](../media/placer-spheres-catch.png) | ![Barred ghost and dashed return position](../media/placer-refused.png) |
| 07 • Print | 08 • Star |
| ![Deer at the print during capture](../media/placer-hush-catch.png) | ![Captured tree beside the next star](../media/placer-tinsel-catch.png) |

The focused run across eleven test files passed 271 tests. After the redraw correction, the overlapping placement, focus and runner suites passed 174 tests. TypeScript passed. Lint reported warnings. The shared workstation reserves full-suite verification for the combined release. This revision has no new full-suite or native WebGPU result.

## Paired playtest still to run with people

Use the [paired tasks](PLACER-RESEARCH.md#proposed-paired-trials) on the initial draft and this revision. Alternate order, keep the scene and widths fixed, and introduce the controls without demonstrating the catch. Give each player the goal first. Ask what they expected after the attempt. Stop if the control traps a pointer or changes an unrelated piece.

- [ ] Compare one-handed use on small physical phones with a mouse and pen. Include a player who has never seen these apps.
- [ ] Repeat without color and with reduced motion. Check contrast in bright light and whether the hand covers the refusal mark.
- [ ] Try a tap-only route, a keyboard-only route and a screen reader. Record any placement task without an equivalent.
- [ ] Test over a busy live simulation. Save and reload. Verify that the waterfall only displays the result and camera gestures remain separate.
- [ ] Give the player a minute without a task. Record which control they return to, if any. Ask if a missed catch felt predictable, accidental or sticky.

For each attempt record the trial, build, landscape, device, pointer, goal, first landing, number of corrections, predicted release, actual release and any unintended change. Separate early discovery from repeated use. Report misses and abandoned attempts alongside successes. The available automated evidence cannot establish player enjoyment.

## Repeat the checks

Use Node with project dependencies, installed Chrome and ffmpeg with H.264 support. The comparison requires the original draft commit in the local clone.

```sh
npm run check
node --test --test-concurrency=2 tests/placer.test.mjs tests/placement-guardrails.test.mjs
node tests/placer-study.mjs
node tests/placer-device.mjs --play
node tests/placer-device.mjs
node tests/placer-journeys.mjs
```

The journey run writes to `.cache/placer-journeys` by default. Set `PICTURES` to change that directory. Each map gets a held frame, a release frame, a narrow panel, the frames of its drag and a silent MP4. The numbered starts get separate stills with reduced motion enabled.
