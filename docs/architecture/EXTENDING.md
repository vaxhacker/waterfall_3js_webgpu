# Add a feature

[Architecture](README.md) · [What to improve](LIBRARIES.md) · [Where settings belong](../UX-PRINCIPLES.md)

Each list names every place to edit. **Quiet** marks a place where forgetting it gives no error.

[A setting](#a-setting) · [A choice](#a-choice) · [An app](#an-app) · [An instrument](#an-instrument) · [An effect](#an-effect) · [A thing in the scene](#a-thing-in-the-scene) · [A number for a shader](#a-number-for-a-shader) · [Simulation state](#simulation-state) · [Before the pull request](#before-the-pull-request)

## A setting

Declare the number once with [`defineDials`](../../src/sim/dials.ts): start value, label, range, step, unit and help. In a group that exists, add the control to its app and you are nearly done. [tree-roots.ts](../../src/sim/tree-roots.ts) is a clean example of a new group.

A new group also goes into:

| File | What | If forgotten |
| --- | --- | --- |
| [settings.ts](../../src/sim/settings.ts) | `motionDefaults` and `controls`. Put it in `motionDefaults`, not directly in `defaults` | **Quiet.** In `defaults` alone, files saved before today do not open |
| [later-settings.ts](../../src/sim/later-settings.ts) | `laterDefaults` | **Quiet.** Old links pick up the preset's new value |
| [random.ts](../../src/sim/random.ts) | A lock group, and `fixed` if Wild should leave it alone | A test fails for the group. `fixed` is **quiet**, and old random seeds then draw other scenes |
| [advice.ts](../../src/ui/advice.ts) | The help texts | Does not compile |
| [instrument-catalog.ts](../../src/ui/instrument-catalog.ts) | The app that owns the keys. If two apps list a key, the last one wins | **Quiet** |
| [setting-locations.ts](../../src/ui/setting-locations.ts) | Generated: `npm run play -- --test --interface --write-paths` | Search cannot jump to it |

Only if it applies:

- It changes the ground: the matching list of terrain keys, or [`fieldKey`](../../src/gpu/field.ts). And `terrain` in [destinations.ts](../../src/sim/destinations.ts), so that an LFO cannot rebuild the ground on every frame.
- It is a hue or has a very wide range: the rules by name in [slides.ts](../../src/sim/slides.ts) and `logarithmicDial` in dials.ts.

Zero, or off, should leave every old scene as it was.

## A choice

The list of options is written twice: `choices` in [config.ts](../../src/sim/config.ts) for reading files, and `choices` in [catalog.ts](../../src/ui/catalog.ts) for the menu.

## An app

An app is one Lit element that gets settings and sends `tune` with a partial patch. Then:

| File | What | If forgotten |
| --- | --- | --- |
| [instrument-catalog.ts](../../src/ui/instrument-catalog.ts) | Title, group, keys, window flags | Does not compile |
| [instrument-studios.ts](../../src/ui/instrument-studios.ts) | Import the element | **Quiet.** An empty window |
| [instrument-view.ts](../../src/ui/instrument-view.ts) | Its tag, and a branch if it needs more than settings | The tag does not compile. A missing property is **quiet** |
| [app-directory.ts](../../src/ui/app-directory.ts) | Search words and glyph in `entries`, its place in `columns` | `columns` is **quiet**. The app is missing from the menu and from search |
| [app-notes.ts](../../src/ui/app-notes.ts) | The note | Does not compile |
| [app-activity.ts](../../src/ui/app-activity.ts) | When its light is on | **Quiet** |
| [main.ts](../../src/main.ts) | Anything beyond settings, both in the window and in the shorter list for the menu preview | **Quiet** |
| [app-windows.mjs](../../tests/app-windows.mjs) | The browser test that opens every app | A test fails |

Things to know:

- **`settings` has two meanings.** Most scene apps get the scene's own values as `settings` and what they are right now as `live`. Sound apps get what they are right now as `settings` and the scene's own as `base`. Draw from the moving values. Start an edit from the scene's own. In a sound app, `editOwn` in [instrument-panel.ts](../../src/ui/instrument-panel.ts) does that and sends only what changed.
- An element can be removed and put back. Whatever `disconnectedCallback` lets go, `connectedCallback` has to take again.
- H and a presented tour hide a window without disconnecting it. Stop work and close readers when the window is out of sight, not only in `disconnectedCallback`.
- Draw meters through [`VisibleMeter`](../../src/ui/visible-meter.ts). It stops while the window is folded, covered or hidden.
- Import `emit` from [events.ts](../../src/ui/events.ts), not from `fields`, which brings the whole settings catalog.
- The catalog must not import an element, or every app loads with the first screen.

## An instrument

Copy a recent one that implements `InstrumentVoice` in [voice.ts](../../src/sim/voice.ts), such as [WF-2080](../../src/sim/wf2080.ts). Everything under *A setting* and *An app* applies, and also:

- `VoiceId` in voice.ts, the builder in [voice-rack.ts](../../src/sim/voice-rack.ts), and a strip at the **end** of [strip-catalog.ts](../../src/sim/strip-catalog.ts).
- Four places in [audio-design.ts](../../src/sim/audio-design.ts): import, defaults, controls, advice.
- [strike-input.ts](../../src/sim/strike-input.ts), if other signals may play it.

Rules the code relies on:

- The level is called `audio` plus the voice ID, and the voice ID is also its strip.
- Pause calls `silence()` and later `update()`, with no new build between them.
- `pulse()` comes up to 0.22 s early. What `read()` reports must be what is heard now, so keep a short history.
- Settings frames are reused. To compare with an earlier one, copy the values.

## An effect

An effect that goes on every strip is the most expensive thing to add: about 40 places in 13 files. Search for `blkhole`, in any case, to find them all. Two are quiet. [insert-path.ts](../../src/sim/insert-path.ts) treats an effect it does not know as the Converter, and `crossesFader` in [sound-morph.ts](../../src/sim/sound-morph.ts) decides which side of the crossfader it is on. Each dial is multiplied by 31 tracks.

## A thing in the scene

Take the first that fits:

1. **A prop.** One entry in `propCatalog` in [props.ts](../../src/gpu/props.ts), a mesh and two shader functions. Compiling, drawing, the mirror and cleaning up come with it. It has no shadow.
2. **Part of the ground.** A call in [landscape.ts](../../src/gpu/landscape.ts) and a list of its keys, so the ground is rebuilt when they change.
3. **An object with its own buffers**, such as [poppies](../../src/gpu/poppy-bed.ts). By hand in [renderer.ts](../../src/gpu/renderer.ts): create, `destroy`, `hint`, `shadowKey`, the shadow pass, the main pass and the reflection. By hand in [pipelines.ts](../../src/gpu/pipelines.ts): import, module, entry and getter.

Every one needs its own **material number**, which the shader writes for the Probe. Take the next free one and name it in `identify` and `zoneForTag` in [probe.ts](../../src/gpu/probe.ts). A test refuses a number that two shaders share.

## A number for a shader

1. Add the field at the end of `Globals` in [common.wgsl](../../src/gpu/common.wgsl).
2. Add the value at the same place in the array in `Renderer.render`. Three pieces follow the array: phase, real falls and surges.
3. Look for fixed positions. [poppy-monitor.ts](../../src/gpu/poppy-monitor.ts) and [local-reflection.ts](../../src/gpu/local-reflection.ts) read some fields by number, and a field inserted before them moves those **quietly**.

Tests check the total length only. Two swapped fields of the same size pass.

If the number can move a shadow, change the sky or switch on a pipeline, it also belongs in `shadowKey`, in `staticSkyKey` in [static-sky.ts](../../src/gpu/static-sky.ts), or in `hint`. Without it the picture is stale, or freezes once. Both are **quiet**.

## Simulation state

State outside the settings has to be in four places that nothing compares: `sceneJSON` and `restoreScene` in [config.ts](../../src/sim/config.ts), and `clear` and `forkForPhoto` in [dynamics.ts](../../src/sim/dynamics.ts). Links have a fifth, in [share.ts](../../src/sim/share.ts). A clock has to be capped or wrapped when it is saved, because scenes are left running for weeks.

## Before the pull request

- Open an old link and an old file.
- Put an LFO on the new setting and edit the one beside it.
- Try it in an A/B mix, in a tour and paused.
- Press H twice with its window open.
