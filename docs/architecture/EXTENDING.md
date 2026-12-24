# Add a feature

[Architecture](README.md) · [What to improve](LIBRARIES.md) · [Where settings belong](../UX-PRINCIPLES.md)

Each list names every place to edit. **Quiet** marks a place where forgetting it gives no error.

[A setting](#a-setting) · [A choice](#a-choice) · [An app](#an-app) · [An instrument](#an-instrument) · [An effect](#an-effect) · [A thing in the scene](#a-thing-in-the-scene) · [A number for a shader](#a-number-for-a-shader) · [Simulation state](#simulation-state) · [Before the pull request](#before-the-pull-request)

## A setting

Declare the number once with [`defineDials`](../../src/sim/dials.ts): start value, label, range, step, unit and help. In a group that exists, add the control to its app and you are nearly done. [tree-roots.ts](../../src/sim/tree-roots.ts) is a clean example of a new group.

A new group is one definition and one line. In short, from [palms.ts](../../src/sim/palms.ts):

```ts
export const palmSettings = settingGroup({
  lock: 'Plants',
  dials: palmDials,
  choices: { palmKind: ['Coconut', 'Kind of palm', palmKinds, 'Choose the palm that grows here.'] },
  ground: ['palmSide', 'palmDistance'],
  words: 'palm trees fronds coconut',
})
```

Add it at the **end** of the list in [setting-groups.ts](../../src/sim/setting-groups.ts). Files, links, menus, help, search, shuffling and automation follow from it. [setting-groups.test.mjs](../../tests/setting-groups.test.mjs) puts a made-up group in and checks each of them.

- `ground` names what moves the landscape, so that an LFO cannot rebuild it on every frame.
- `rolls: true` lets shuffling change the group. Old seeds then draw other scenes.
- `texts` holds a setting that is a text, with the function that reads it from a file.

Still by hand:

| File | What | If forgotten |
| --- | --- | --- |
| The app that owns the keys, see [An app](#an-app) | `keys`. If two apps list a key, the last one wins | **Quiet** |
| [setting-locations.ts](../../src/ui/setting-locations.ts) | Generated: `npm run play -- --test --interface --write-paths` | Search cannot jump to it |

Only if it applies:

- It changes the ground: also the matching list of terrain keys, or [`fieldKey`](../../src/gpu/field.ts).
- It is a hue or has a very wide range: the rules by name in [slides.ts](../../src/sim/slides.ts) and `logarithmicDial` in dials.ts.
- It is a switch: `defaults` in [settings.ts](../../src/sim/settings.ts), `laterDefaults` in [later-settings.ts](../../src/sim/later-settings.ts) and `switches` in [catalog.ts](../../src/ui/catalog.ts).

Zero, or off, should leave every old scene as it was.

## A choice

Put it under `choices` in its group. For older settings outside a group the list is written twice: `choices` in [config.ts](../../src/sim/config.ts) for reading files, and `choices` in [catalog.ts](../../src/ui/catalog.ts) for the menu.

## An app

An app is one Lit element that gets settings and sends `tune` with a partial patch. Describe it with [`defineApp`](../../src/ui/app-definition.ts), as [opium-app.ts](../../src/ui/opium-app.ts) does: title, place in the menu, settings, search words, drawing, note, light, and in `needs` what its window has to be given.

| File | What | If forgotten |
| --- | --- | --- |
| [apps.ts](../../src/ui/apps.ts) | Add the definition | The app does not exist |
| [instrument-studios.ts](../../src/ui/instrument-studios.ts) | Import the element | A test fails |
| [app-windows.mjs](../../tests/app-windows.mjs) | The browser test that opens every app | A test fails |
| [main.ts](../../src/main.ts) and [instrument-view.ts](../../src/ui/instrument-view.ts) | Only for something that `needs` does not offer yet | Does not compile |

Older apps are still spread over instrument-catalog, app-directory, app-notes, app-activity and instrument-view. Each can move to a definition by itself.

Things to know:

- **`settings` has two meanings.** Most scene apps get the scene's own values as `settings` and what they are right now as `live`. Sound apps get what they are right now as `settings` and the scene's own as `base`. Draw from the moving values. Start an edit from the scene's own. In a sound app, `editOwn` in [instrument-panel.ts](../../src/ui/instrument-panel.ts) does that and sends only what changed.
- An element can be removed and put back. Whatever `disconnectedCallback` lets go, `connectedCallback` has to take again.
- H and a presented tour hide a window without disconnecting it. Stop work and close readers when the window is out of sight, not only in `disconnectedCallback`.
- Draw meters through [`VisibleMeter`](../../src/ui/visible-meter.ts). It stops while the window is folded, covered or hidden.
- Import `emit` from [events.ts](../../src/ui/events.ts), not from `fields`, which brings the whole settings catalog.
- The catalog must not import an element, or every app loads with the first screen.

## An instrument

Everything under *A setting* and *An app* applies. The sound itself takes one file and two lines. Write a builder that returns an `InstrumentVoice` from [voice.ts](../../src/sim/voice.ts), as [WF-2080](../../src/sim/wf2080.ts) does. It needs `update`, `silence` and `close`. The deck calls `pulse`, `schedule`, `play`, `begin` and `read` only if they are there.

| File | What | If forgotten |
| --- | --- | --- |
| [strip-catalog.ts](../../src/sim/strip-catalog.ts) | A row at the **end**: `{ id: 'Kazoo', name: 'Kazoo', sources: ['audioKazoo'] }` | Nothing else asks for it |
| [voice-rack.ts](../../src/sim/voice-rack.ts) | The builder in `voiceBuilders` | Does not compile |
| [audio-design.ts](../../src/sim/audio-design.ts) | Its dials in four places: import, defaults, controls, advice | Does not compile |
| [strike-design.ts](../../src/sim/strike-design.ts) | `audioKazooStrike`, only if other signals may play it | It cannot be struck |

The rest follows: its strip, building it when its level rises, half a second to fade before it leaves, its turn in every call, and a guard that keeps its faults away from the others.

Rules the code relies on:

- The level is called `audio` plus the voice ID, and the voice ID is also its strip.
- Pause calls `silence()` and later `update()`, with no new build between them.
- `pulse()` comes up to 0.22 s early. What `read()` reports must be what is heard now, so keep a short history.
- Settings frames are reused. To compare with an earlier one, copy the values.

A part that plays into several strips, shares its noise with another or needs a fixed moment does not fit the rack. It goes into [ensemble.ts](../../src/sim/ensemble.ts): give it a `seat`, name it in the lists of `turns`, and mark its strip with `ensemble: true`. The order of those lists is part of the sound, because the parts draw from one row of random numbers.

`node build/compare-sound.mjs ../other-checkout` plays the same scenes in two checkouts and compares every call to the browser's audio. While the new instrument is off, no old scene may differ.

## An effect

An effect can go on every strip, and each of its dials is multiplied by 31 tracks. That makes it the most expensive thing to add.

1. Declare its dials with `defineDials`, among them a bypass and a mix, as in [blkhole-design.ts](../../src/sim/blkhole-design.ts).
2. Give it a row at the end of `processors` in [insert-design.ts](../../src/sim/insert-design.ts), and its keys in `DeviceKey` and `InsertKey` above it.
3. Give it a row in `rackEffects` in [effect-chains.ts](../../src/sim/effect-chains.ts): its switch, its mix, the racks it may go into and its side of the crossfader. The menus, adding it and the crossfade follow from that.
4. Now nothing compiles until every other place knows it: the `case` that builds it in [insert-path.ts](../../src/sim/insert-path.ts), what an older scene has of it in [rack-edit.ts](../../src/sim/rack-edit.ts), and in the mixer its editor, name and drawing.

Two things stay **quiet** if forgotten. `update`, `processing` and `close` in insert-path.ts have to call it. If it has a tail, [insert.ts](../../src/sim/insert.ts) has to carry that over to a new order of the rack, as it does for the reverb.

A file that names an effect the app does not know is refused, as it always was.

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
