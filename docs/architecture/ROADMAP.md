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

## First changes

| Review separately | What belongs together | Proof before integration |
| --- | --- | --- |
| Windows and navigation | [WindowController](../../src/ui/window-controller.ts) manages activation, Escape and keyboard return. Field selection stays with each registered editor. | Delay an editor, switch windows or select another control, then let it finish. Check close and reopen, cached panels, hidden controls and phone layouts. |
| Small controls | Pure stepping and clamping, Lit field templates and shared resize handling. Keep parameter lookup and modulation in the editor. | Bundle each primitive alone. Test a typed off-step value, a cleared duration, keyboard bounds and an editor that reconnects without rendering. |
| Search and registration | Keep setting labels available without constructing the search index. Build paths from the instrument owners. | Check the import graph, menu order, search results, conditional river hints and jumps to hidden controls. |
| Probe | Give one controller the pending reading, pin and scene reset. Leave color, lens and dye decisions with their editors. | Exercise a superseded request, timeout, user takeover, cut and a late response. Verify Escape and focus in Chrome. |
| Mixer | Handle each rack effect explicitly. Preserve saved order and the distinct paths for returns and Master. | A missing branch must fail type checking. Compare stereo output, bypass, restore and A/B transitions. |

Use Lit templates for native controls that share their parent's labels and
focus. Use a controller for a subscription or a gesture. Give a self-contained
widget its own element. The [placement editors](../PLACER.md) illustrate how
to share interaction while letting each app supply its drawing and rules.
Keep the written value, the live reading and the identity of the edited scene
distinct. A canceled gesture must never overwrite a later edit on another deck.

## Next independent changes

| Area | First change | Condition for expanding it |
| --- | --- | --- |
| Shader data | Compare every named field and byte offset with the current renderer. Generate one block of the WGSL layout and its TypeScript writer from the same ordered definition. | Compare normal, mirror, probe and photo uploads, native images and frame times. Confirm the early compiler still loads independently. |
| Render objects | Move tree roots behind one lifecycle for preparation, drawing, shadows and disposal. Preserve pass order. | Count allocations and disposals over cuts, photos and device shutdown. Check shadow and reflection images. |
| Simulation state | Migrate one part through reset, photo copy, snapshot, validation and restore. Keep old links positional. | A rejected file leaves the running scene untouched. A photo cannot change the original. Replay historical links and seeded scenes. |
| Audio | Reconcile the processor split in #368 with the current strip catalog before changing the voice scheduler. | Keep every saved strip index. Test a rejected voice load, uninterrupted playback, stereo renders and delay tails. |
| Tours and A/B | Extract one transition owner after window activation is independent. Keep frame ordering in Lab. | Compare queued cuts, interrupted morphs, edits to both decks and listener volume. |

## Earlier work worth carrying forward

#148 and #162 established the [layer guide](README.md) and the
[extension pattern](EXTENDING.md). #180, #250 and #356 are successive
prototypes. Reuse the controller tests and the Apps, shader and sound
comparisons from #356 against the new baseline. Its folder map and app
definitions describe an earlier release. Reconcile them with #402, #435
and #460 before changing editor ownership.

Keep src/ui, src/sim and src/gpu. Group one family at a time using the same
feature name in each relevant layer. Start with controls that already have an
independent import test. Keep component CSS near its owner. Verify the built
paths and the standalone page before moving another family. Publish a
separate library only when a second application can exercise its public API.
