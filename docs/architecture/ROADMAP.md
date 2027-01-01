# How to land the architecture changes

A feature should have one place to declare what it owns. A control should work
in a second editor without importing the waterfall. A cleanup should leave a
player’s saved scenes, picture, sound, focus and shortcuts intact.

## Review and merge

Use the current release as the reference. Start from a released commit for
independent work. If a change needs an unreleased module, name its parent PR
and test the pair. Carry the commits into the next integration checkout once.
A PR that is still open may already be in that checkout.

1. Record the starting commit and the observable behavior. Add a focused test
   for it before moving code. Keep changes to behavior separate.
2. Keep a working app at each step. For moves, separate the move from behavioral
   edits. Update consumers, test fixtures, workers, styles and docs together.
3. Check each change against its base and rehearse the combined changes on the
   release candidate. Record the resulting tree and the branch names.
   After a conflict, rerun the checks that cover the resolution.
4. Run the [verification suite](../GUIDE.md#verification) on the combined tree.
   Match skipped GPU cases to native results. Check both web and offline builds.
   Report missing coverage and failures, including any seen on the reference.
5. Once the release owner accepts a change, record its landed commit. Retire a
   superseded proposal only after accounting for the tests and behavior it added.

Before taking a stacked PR, check whether its reviewed commit is already
in the release. For example, #635 targets a feature branch, yet
`git rev-list --count 57a8a50f6..e83be9dab` returns zero. That revision
shipped in 1.20.0 through #693. Check again if the branch moves.
For squashes or ports, compare the changes and tests separately.

## What to reuse from 1.18 through 1.20

| Area | Start here | What to preserve |
| --- | --- | --- |
| Windows | [WindowController](../../packages/waterfall-core/src/ui/window-controller.ts) (#592) owns activation, Escape and keyboard return. The editor chooses the field. | Let a slow editor finish after another window opens or its own window closes. It must leave the new focus alone (#585). |
| Small controls | Use [range stepping](../../packages/waterfall-core/src/ui/controls/range-step.ts) and [observeSize](../../packages/waterfall-core/src/ui/observe-size.ts) (#498). Choose a [template, controller or element](EXTENDING.md#reusing-controls) by what it owns. | Respect bounds and preserve off-step edits and cleared durations. Reattach a cached panel without a render. Check each primitive’s imports (#501, #634). |
| Apps and Explorer | Read the [instrument catalog](../../packages/waterfall-core/src/ui/instrument-catalog.ts) without building the search index. Use [instrument jumps](../../packages/waterfall-core/src/ui/instrument-jump.ts) to reach the editor (#502, #503). | Check Apps order, search and conditional destinations. A disabled setting can lead to the choice that enables it (#607). |
| Probe | [ProbeSession](../../packages/waterfall-core/src/ui/probe-session.ts) handles a pending reading, a pin and a scene cut (#500). Editors decide how to apply the sample. | Cancel a pending read on timeout, takeover or a cut. A committed pin survives the cut. |
| Mixer | Keep routing exhaustive in [insert-path](../../packages/waterfall-core/src/sim/insert-path.ts) (#499). Use the [shared rack controls](EXTENDING.md#reuse-the-mixer-controls) for a new face. | Keep strip addresses stable. Check both returns and Master, stereo output, bypass, restore and A/B swaps. |

### Moving one editor

1. Preserve the written value, live reading and identity of the edited scene.
   Try a canceled gesture after switching decks. See the [placement editors](../PLACER.md).
2. Give Explorer one visible destination in each state. If a quick control
   stays mounted behind an editor, keep its label and keyboard actions but
   let the editor own the jump. Check where the ring lands and where the
   next keystroke goes. Try Reset while it has focus, then undo the edit.
3. Exercise the real panel and its preview. Check the accessible name,
   description and live value separately. Try an empty slot, an inactive
   bank, a narrow window and a keyboard-only path.

From the repository root, check the Return A grid at both widths.
The [jump fixture](../../tests/setting-jumps.mjs) opens the app windows
without running the renderer.

```sh
node tests/setting-jumps.mjs --only audioReturnEchoGrid
node tests/setting-jumps.mjs --only audioReturnEchoGrid --phone
```

## Renderer review order

Review #622 for repeatable reflection and moss draws, then
#623 for the frame stages and uniform writer. On that renderer, #624 tests
camera payloads and failed uploads, #644 moves root draws and shadow bindings
to the mesh, and #651 handles interrupted deer uploads and worker recovery.
Review #642 against #623 for edits that need to appear on the next frame.

Keep #620 and #621 separate as the alternative for the earlier renderer.
Before retiring them, verify that #624 covers the camera and upload failures
and #644 keeps root drawing, shadow bindings and disposal together.

Use the [shader comparison](../../build/compare-shader-numbers.mjs) to check
field offsets and uploads for the main, mirror, probe and photo cameras.
Exercise a scene with visible roots, interrupt an upload and retry it.
Compare pass order, allocations, disposal and frame times separately.

Check the [picture inputs](../../build/picture-source.mjs) on the combined
tree. A shared dependency can change every look signature even when the
scene keys stay in order. Compare fresh draws on the same GPU and driver.
Record key changes, signature changes and changed image bytes separately.

## Next independent changes

Start with one queued cut. Record what happens when a second cut arrives
before the first scene is ready. Repeat with a tour running and check the
active deck, listener volume and destination. Move further transition logic
only after the [crossfader tests](../../tests/crossfader.test.mjs) and those
interruption cases agree with the released app.

| Area | First change | Condition for expanding it |
| --- | --- | --- |
| Simulation state | Take one group of [saved settings](README.md#saved-work) through reset, photo copy, snapshot, validation and restore. Keep old links positional. | A rejected file leaves the running scene untouched. A photo cannot change the original. Replay historical links and seeded scenes. |
| Audio | Reconcile the processor split in #368 with the [strip catalog](../../packages/waterfall-core/src/sim/strip-catalog.ts) and [migration tests](../../tests/strip-migration.test.mjs) before changing the voice scheduler. | Keep every saved strip index. Test a rejected voice load, uninterrupted playback, stereo renders and delay tails. |
| Tours and A/B | Move one queued cut out of the shell. Let [Crossfader](../../packages/waterfall-core/src/sim/crossfader.ts) keep deck state and Lab keep frame order. | Compare queued cuts, interrupted morphs, edits to both decks and listener volume. |

## Earlier work worth carrying forward

#148 and #162 established the [layer guide](README.md) and the
[extension pattern](EXTENDING.md). #180, #250 and #356 are successive
prototypes. Reuse the controller tests and the Apps, shader and sound
comparisons from #356 against the new baseline. Its folder map and app
definitions describe an earlier release. Reconcile them with #402, #435
and #460 before changing editor ownership.

Keep packages/waterfall-core/src/ui, packages/waterfall-core/src/sim and packages/waterfall-core/src/gpu. Group one family at a time using the same
feature name in each relevant layer. Start with controls that already have an
independent import test. Keep component CSS near its owner. Verify the built
paths and the standalone page before moving another family. Publish a
separate library only when a second application can exercise its public API.
