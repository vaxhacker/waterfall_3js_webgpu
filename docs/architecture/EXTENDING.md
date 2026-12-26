# Add a feature

[Architecture](README.md) · [What to improve](LIBRARIES.md) · [Where settings belong](../UX-PRINCIPLES.md)

Each list names every place to edit. **Quiet** marks a place where forgetting it gives no error.

[A setting](#a-setting) · [A choice](#a-choice) · [An app](#an-app) · [An instrument](#an-instrument) · [An effect](#an-effect) · [A thing in the scene](#a-thing-in-the-scene) · [A number for a shader](#a-number-for-a-shader) · [Simulation state](#simulation-state) · [Before the pull request](#before-the-pull-request)

## A setting

Declare the number once with [`defineDials`](../../src/simulation/settings/dials.ts): start value, label, range, step, unit and help. In a group that exists, add the control to its app and you are nearly done. [tree-roots.ts](../../src/simulation/plants/tree-roots/tree-roots.ts) is a clean example of a new group.

A new group is one definition and one line. In short, from [palms.ts](../../src/simulation/plants/palms/palms.ts):

```ts
export const palmSettings = settingGroup({
  lock: 'Plants',
  dials: palmDials,
  choices: { palmKind: ['Coconut', 'Kind of palm', palmKinds, 'Choose the palm that grows here.'] },
  ground: ['palmSide', 'palmDistance'],
  words: 'palm trees fronds coconut',
})
```

Add it at the **end** of the list in [setting-groups.ts](../../src/simulation/settings/setting-groups.ts). Files, links, menus, help, search, shuffling and automation follow from it. [setting-groups.test.mjs](../../tests/setting-groups.test.mjs) puts a made-up group in and checks each of them.

- `ground` names what moves the landscape, so that an LFO cannot rebuild it on every frame.
- `rolls: true` lets shuffling change the group. Old seeds then draw other scenes.
- `texts` holds a setting that is a text, with the function that reads it from a file.

Still by hand:

| File | What | If forgotten |
| --- | --- | --- |
| The app that owns the keys, see [An app](#an-app) | `keys`. If two apps list a key, the last one wins | **Quiet** |
| [setting-locations.ts](../../src/interface/settings/jumps/setting-locations.ts) | Generated: `npm run play -- --test --interface --write-paths` | Search cannot jump to it |

Only if it applies:

- It changes the ground: also the matching list of terrain keys, or [`fieldKey`](../../src/renderer/land/terrain/field.ts).
- It is a hue or has a very wide range: the rules by name in [slides.ts](../../src/simulation/tours/transitions/slides.ts) and `logarithmicDial` in dials.ts.
- It is a switch: `defaults` in [settings.ts](../../src/simulation/settings/settings.ts), `laterDefaults` in [later-settings.ts](../../src/simulation/settings/later-settings.ts) and `switches` in [catalog.ts](../../src/interface/settings/catalog.ts).

Zero, or off, should leave every old scene as it was.

## A choice

Put it under `choices` in its group. For older settings outside a group the list is written twice: `choices` in [config.ts](../../src/simulation/scenes/sharing/config.ts) for reading files, and `choices` in [catalog.ts](../../src/interface/settings/catalog.ts) for the menu.

## An app

An app is one Lit element that gets settings and sends `tune` with a partial patch. Describe it with [`defineApp`](../../src/interface/apps/app-definition.ts), as [opium-app.ts](../../src/interface/plants/poppies/opium-app.ts) does: title, place in the menu, settings, search words, drawing, note, light, and in `needs` what its window has to be given.

| File | What | If forgotten |
| --- | --- | --- |
| [apps.ts](../../src/interface/apps/apps.ts) | Add the definition | The app does not exist |
| [instrument-studios.ts](../../src/interface/apps/instrument-studios.ts) | Import the element | A test fails |
| [app-windows.mjs](../../tests/app-windows.mjs) | The browser test that opens every app | A test fails |
| [main.ts](../../src/main.ts) and [instrument-view.ts](../../src/interface/apps/instrument-view.ts) | Only for something that `needs` does not offer yet | Does not compile |

Older apps are still spread over instrument-catalog, app-directory, app-notes, app-activity and instrument-view. Each can move to a definition by itself.

Things to know:

- **`settings` has two meanings.** Most scene apps get the scene's own values as `settings` and what they are right now as `live`. Sound apps get what they are right now as `settings` and the scene's own as `base`. Draw from the moving values. Start an edit from the scene's own. In a sound app, `editOwn` in [instrument-panel.ts](../../src/interface/instruments/instrument-panel.ts) does that and sends only what changed.
- An element can be removed and put back. Whatever `disconnectedCallback` lets go, `connectedCallback` has to take again.
- H and a presented tour hide a window without disconnecting it. Stop work and close readers when the window is out of sight, not only in `disconnectedCallback`.
- Draw meters through [`VisibleMeter`](../../src/interface/controls/visible-meter.ts). It stops while the window is folded, covered or hidden.
- Import `emit` from [events.ts](../../src/interface/controls/events.ts), not from `fields`, which brings the whole settings catalog.
- The catalog must not import an element, or every app loads with the first screen.

## An instrument

Copy a recent one that implements `InstrumentVoice` in [voice.ts](../../src/simulation/sound/voice.ts), such as [WF-2080](../../src/simulation/instruments/wf2080/wf2080.ts). Everything under *A setting* and *An app* applies, and also:

- `VoiceId` in voice.ts, the builder in [voice-rack.ts](../../src/simulation/sound/voice-rack.ts), and a strip at the **end** of [strip-catalog.ts](../../src/simulation/sound/mixer/strip-catalog.ts).
- Four places in [audio-design.ts](../../src/simulation/sound/audio-design.ts): import, defaults, controls, advice.
- [strike-input.ts](../../src/simulation/sound/strike-input.ts), if other signals may play it.

Rules the code relies on:

- The level is called `audio` plus the voice ID, and the voice ID is also its strip.
- Pause calls `silence()` and later `update()`, with no new build between them.
- `pulse()` comes up to 0.22 s early. What `read()` reports must be what is heard now, so keep a short history.
- Settings frames are reused. To compare with an earlier one, copy the values.

## An effect

An effect that goes on every strip is the most expensive thing to add: about 40 places in 13 files. Search for `blkhole`, in any case, to find them all. Two are quiet. [insert-path.ts](../../src/simulation/sound/mixer/insert-path.ts) treats an effect it does not know as the Converter, and `crossesFader` in [sound-morph.ts](../../src/simulation/sound/sound-morph.ts) decides which side of the crossfader it is on. Each dial is multiplied by 31 tracks.

## A thing in the scene

Take the first that fits:

1. **A prop.** One entry in `propCatalog` in [props.ts](../../src/renderer/objects/props.ts), a mesh and two shader functions. Compiling, drawing, the mirror and cleaning up come with it. It has no shadow.
2. **Part of the ground.** A call in [landscape.ts](../../src/renderer/land/terrain/landscape.ts) and a list of its keys, so the ground is rebuilt when they change.
3. **An object with its own buffers**, such as [poppies](../../src/renderer/plants/poppies/poppy-bed.ts). By hand in [renderer.ts](../../src/renderer/core/renderer.ts): create, `destroy`, `hint`, `shadowKey`, the shadow pass, the main pass and the reflection. By hand in [pipelines.ts](../../src/renderer/core/pipelines.ts): import, module, entry and getter.

Every one needs its own **material number**, which the shader writes for the Probe. Take the next free one and name it in `identify` and `zoneForTag` in [probe.ts](../../src/renderer/camera/probe/probe.ts). A test refuses a number that two shaders share.

## A number for a shader

1. Add the field at the end of `Globals` in [common.wgsl](../../src/renderer/core/common.wgsl).
2. Add the value at the same place in the array in `Renderer.render`. Three pieces follow the array: phase, real falls and surges.
3. Look for fixed positions. [poppy-monitor.ts](../../src/renderer/plants/poppies/poppy-monitor.ts) and [local-reflection.ts](../../src/renderer/water/pool/local-reflection.ts) read some fields by number, and a field inserted before them moves those **quietly**.

Tests check the total length only. Two swapped fields of the same size pass.

If the number can move a shadow, change the sky or switch on a pipeline, it also belongs in `shadowKey`, in `staticSkyKey` in [static-sky.ts](../../src/renderer/sky/static-sky.ts), or in `hint`. Without it the picture is stale, or freezes once. Both are **quiet**.

## Simulation state

State outside the settings has to be in four places that nothing compares: `sceneJSON` and `restoreScene` in [config.ts](../../src/simulation/scenes/sharing/config.ts), and `clear` and `forkForPhoto` in [dynamics.ts](../../src/simulation/core/dynamics.ts). Links have a fifth, in [share.ts](../../src/simulation/scenes/sharing/share.ts). A clock has to be capped or wrapped when it is saved, because scenes are left running for weeks.

## Before the pull request

- Open an old link and an old file.
- Put an LFO on the new setting and edit the one beside it.
- Try it in an A/B mix, in a tour and paused.
- Press H twice with its window open.
