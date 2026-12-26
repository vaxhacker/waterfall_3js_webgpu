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
| The app that owns the keys, see [An app](#an-app) | `keys`. If two apps list the same one, a test fails | **Quiet** |
| [setting-locations.ts](../../src/interface/settings/jumps/setting-locations.ts) | Generated: `npm run play -- --test --interface --write-paths` | Search cannot jump to it |

Only if it applies:

- It changes the ground: also the matching list of terrain keys, or [`fieldKey`](../../src/renderer/land/terrain/field.ts).
- It is a hue or has a very wide range: the rules by name in [slides.ts](../../src/simulation/tours/transitions/slides.ts) and `logarithmicDial` in dials.ts.
- It is a switch: `defaults` in [settings.ts](../../src/simulation/settings/settings.ts), `laterDefaults` in [later-settings.ts](../../src/simulation/settings/later-settings.ts) and `switches` in [catalog.ts](../../src/interface/settings/catalog.ts).

Zero, or off, should leave every old scene as it was.

## A choice

Put it under `choices` in its group. For older settings outside a group the list is written twice: `choices` in [config.ts](../../src/simulation/scenes/sharing/config.ts) for reading files, and `choices` in [catalog.ts](../../src/interface/settings/catalog.ts) for the menu.

## An app

An app is one Lit element that gets settings and sends `tune` with a partial patch, and one definition that says everything else about it. [opium-app.ts](../../src/interface/plants/poppies/opium-app.ts) is a scene app and [steel-app.ts](../../src/interface/instruments/steel-pan/steel-app.ts) a sound app. In short:

```ts
export const opiumApp = defineApp({
  id: 'opium',
  title: 'OPIUM',
  group: 'World',
  heading: 'Scene',

  element: 'opium-studio',
  keys: opiumKeys,
  needs: ['settings', 'live', 'pins', 'running', 'watchVideo'],
  active: (s) => (s.poppies ? 'Poppies' : ''),

  words: 'opium poppy poppies papaver flowers …',
  glyph: 'M12 22v-3M12 19C3 19 4 9 12 9S21 19 12 19Z…',
  tags: ['nature', 'flowers', 'growth'],
  use: 'Plant poppies on both banks and take them from bud to dry pod.',
  lore: 'A paper seed packet left in the gauge house. Nobody remembers sowing it.',
})
```

The Apps menu, search, the notes, the light, the window and the strip follow from it. [app-definitions.test.mjs](../../tests/app-definitions.test.mjs) puts a made-up app in and checks each of them.

| File | What | If forgotten |
| --- | --- | --- |
| `<id>-app.ts` in [src/interface](../../src/interface) | The definition | |
| [apps.ts](../../src/interface/apps/apps.ts) | Import it and add it to the end of `instrumentApps` | The app does not exist |
| [instrument-studios.ts](../../src/interface/apps/instrument-studios.ts) | Import the element | A test fails |
| [app-windows.mjs](../../tests/app-windows.mjs) | The browser test that opens every app | A test fails |
| `columns` in [app-directory.ts](../../src/interface/apps/app-directory.ts) | Its place in the menu, if that isn't the last one under its heading. The four columns should stay about equally tall | It stands last |

**What the element gets** is `needs`, and nothing else. [app-feeds.ts](../../src/interface/apps/app-feeds.ts) lists every word with what it means.

- Each need sets the property with the same name. If the element calls it something else, say so: `{ settings: 'live' }` sets its `settings` to the live values.
- `windowNeeds` is for an open window only. A preview never gets these, so put there what starts something or costs time.
- `soundNeeds` is the usual list for an instrument.
- A new kind of need takes a line in `ShellFeeds` in app-feeds.ts, a property in [instrument-view.ts](../../src/interface/apps/instrument-view.ts) and its reader in `feeds` in [main.ts](../../src/main.ts). It does not compile while one is missing.

Things to know:

- **`settings` has two meanings.** Most scene apps get the scene's own values as `settings` and what they are right now as `live`. Sound apps get what they are right now as `settings` and the scene's own as `base`. Draw from the moving values. Start an edit from the scene's own. In a sound app, `editOwn` in [instrument-panel.ts](../../src/interface/instruments/instrument-panel.ts) does that and sends only what changed.
- A very large element can load on its own when somebody first opens it. Encascada does, see `late` in instrument-view.ts.
- An element can be removed and put back. Whatever `disconnectedCallback` lets go, `connectedCallback` has to take again.
- H and a presented tour hide a window without disconnecting it. Stop work and close readers when the window is out of sight, not only in `disconnectedCallback`.
- Draw meters through [`VisibleMeter`](../../src/interface/controls/visible-meter.ts). It stops while the window is folded, covered or hidden.
- Import `emit` from [events.ts](../../src/interface/controls/events.ts), not from `fields`, which brings the whole settings catalog.
- A definition must not import an element, or every app loads with the first screen. It must not import the catalog either, which reads the definitions. A test checks both.

## An instrument

Everything under *A setting* and *An app* applies. The sound itself takes one file and two lines. Write a builder that returns an `InstrumentVoice` from [voice.ts](../../src/simulation/sound/voice.ts), as [WF-2080](../../src/simulation/instruments/wf2080/wf2080.ts) does. It needs `update`, `silence` and `close`. The deck calls `pulse`, `schedule`, `play`, `begin` and `read` only if they are there. A strip that must keep following the mix even if its source fails can provide `fader`. The [seat](../../src/simulation/sound/voice-seat.ts) calls it after the source update, including on the frame when the source fails.

| File | What | If forgotten |
| --- | --- | --- |
| [strip-catalog.ts](../../src/simulation/sound/mixer/strip-catalog.ts) | A row at the **end**: `{ id: 'Kazoo', name: 'Kazoo', sources: ['audioKazoo'] }` | Nothing else asks for it |
| [voice-rack.ts](../../src/simulation/sound/voice-rack.ts) | The builder in `voiceBuilders` | Does not compile |
| [audio-design.ts](../../src/simulation/sound/audio-design.ts) | Its dials in four places: import, defaults, controls, advice | Does not compile |
| [strike-design.ts](../../src/simulation/sound/strike-design.ts) | `audioKazooStrike`, only if other signals may play it | It cannot be struck |

The rest follows: its strip, building it when its level rises, half a second to fade before it leaves, its turn in every call, and a guard that keeps its faults away from the others.

Rules the code relies on:

- The level is called `audio` plus the voice ID, and the voice ID is also its strip.
- Pause calls `silence()` and later `update()`, with no new build between them.
- `pulse()` comes up to 0.22 s early. What `read()` reports must be what is heard now, so keep a short history.
- Settings frames are reused. To compare with an earlier one, copy the values.

A part that plays into several strips, shares its noise with another or needs a fixed moment does not fit the rack. It goes into [ensemble.ts](../../src/simulation/sound/ensemble.ts): give it a `seat`, name it in the lists of `turns`, and mark its strip with `ensemble: true`. The order of those lists is part of the sound, because the parts draw from one row of random numbers.

`node build/compare-sound.mjs ../other-checkout` plays the same scenes in two checkouts and compares every call to the browser's audio. While the new instrument is off, no old scene may differ.

## An effect

An effect can go on every strip, and each of its dials is multiplied by 31 tracks. That makes it the most expensive thing to add.

1. Declare its dials with `defineDials`, among them a bypass and a mix, as in [blkhole-design.ts](../../src/simulation/effects/blkhole/blkhole-design.ts).
2. Give it a row at the end of `processors` in [insert-design.ts](../../src/simulation/sound/mixer/insert-design.ts), and its keys in `DeviceKey` and `InsertKey` above it.
3. Give it a row in `rackEffects` in [effect-chains.ts](../../src/simulation/sound/mixer/effect-chains.ts): its switch, its mix, the racks it may go into and its side of the crossfader. The menus, adding it and the crossfade follow from that.
4. Now nothing compiles until every other place knows it: the `case` that builds it in [insert-path.ts](../../src/simulation/sound/mixer/insert-path.ts), what an older scene has of it in [rack-edit.ts](../../src/simulation/sound/mixer/rack-edit.ts), and in the mixer its editor, name and drawing.

Two things stay **quiet** if forgotten. `update`, `processing` and `close` in insert-path.ts have to call it. If it has a tail, [insert.ts](../../src/simulation/sound/mixer/insert.ts) has to carry that over to a new order of the rack, as it does for the reverb.

A file that names an effect the app does not know is refused, as it always was.

## A thing in the scene

Take the first that fits:

1. **A prop.** One entry in `propCatalog` in [props.ts](../../src/renderer/objects/props.ts), a mesh and two shader functions. Compiling, drawing, the mirror and cleaning up come with it. It has no shadow.
2. **Part of the ground.** A call in [landscape.ts](../../src/renderer/land/terrain/landscape.ts) and a list of its keys, so the ground is rebuilt when they change.
3. **An object with its own buffers**, such as [poppies](../../src/renderer/plants/poppies/poppy-object.ts). One definition and one line in each of the two orders in [scene-objects.ts](../../src/renderer/core/scene-objects.ts). In short:

```ts
export const poppyObject = {
  id: 'poppies',
  look: 'poppies',
  passes: { label: 'Poppies', files: [airjetShader, scene, poppyShader], vertex: 'poppyVS', … },
  grows: (s) => s.poppies > 0,
  moves: poppiesMove,
  create: ({ device, p }) => new PoppyBed(device, p.objectFrame),
  …
} satisfies SceneObject<PoppyBed>
```

Creating, letting go, compiling ahead, the shadow, the mirror, reflections in drops and masks follow from it. [scene-object.ts](../../src/renderer/core/scene-object.ts) explains every field. One with several passes, such as [the ice](../../src/renderer/water/ice/ice-cone-object.ts), lists them all and sets each in `draw`. [scene-objects.test.mjs](../../tests/scene-objects.test.mjs) needs the settings that bring the object into a scene, and fails without them.

The rock slide, moss, deer, redwoods and Christmas trees came before this list and are still wired by hand in [renderer.ts](../../src/renderer/core/renderer.ts). Don't copy them.

Two things of such an object have no error if they are forgotten:

- `revision` of what `create` returns has to change whenever the shadow does, also when only wind bends it. **Quiet**: the shadow stays behind.
- `moves` says that the shadow moves by itself. **Quiet**: the shadow stands still.

Every one needs its own **material number**, which the shader writes for the Probe. Take the next free one and name it in `identify` and `zoneForTag` in [probe.ts](../../src/renderer/camera/probe/probe.ts). A test refuses a number that two shaders share.

## A number for a shader

1. Name it in its block in [globals.ts](../../src/renderer/core/globals.ts), with a note for each of the four numbers. A new block goes at the end.
2. Fill it in [globals-writers.ts](../../src/renderer/core/globals-writers.ts), in the function of that block.
3. Read it in a shader as `g.trunk.x`.

```ts
// globals.ts
palms: {
  trunk: 'vec4f', // girth, taper, curve, bark
},

// globals-writers.ts
palms({ s }, to) {
  to.trunk.set(s.palmGirth, s.palmTaper, s.palmCurve, s.palmBark)
},
```

The struct in WGSL, its length and all positions follow from the table. A block without a function and a misspelled field do not compile. A field that nothing fills fails [globals.test.mjs](../../tests/globals.test.mjs), which names it.

- Look for a `spare` in the block first. The whole table is sent for every camera.
- Some blocks take a ready list: `to.all.copy(oilUniforms(s))`. Keep that list in the order of the table. For these blocks the test also names a setting for each field, so that swapped fields fail.
- Something the renderer has worked out for the frame goes into [globals-frame.ts](../../src/renderer/core/globals-frame.ts).
- To change a number for a second camera, take its place by name: `numbers[at.eye]`.
- The functions run for every frame. Make no lists in them.

To see that nothing else moved, compare with another checkout: `node build/compare-shader-numbers.mjs ../other-checkout`.

If the number can move a shadow, change the sky or switch on a pipeline, it also belongs in `shadowKey`, in `staticSkyKey` in [static-sky.ts](../../src/renderer/sky/static-sky.ts), or in `hint`. Without it the picture is stale, or freezes once. Both are **quiet**.

## Simulation state

What changes while a scene runs, and is not a setting, belongs to `Simulation` in [dynamics.ts](../../src/simulation/core/dynamics.ts). Give it a class with the methods of [`SavedPart`](../../src/simulation/core/state-part.ts): `clear`, `copy`, `snapshot`, `read` and `restore`. [pool-wakes.ts](../../src/simulation/water/pool/pool-wakes.ts) is a short example. Then:

1. Make a field of it in `Simulation`, and put that in `savedParts` under the name it gets in a file. New scenes, photos and files follow from the list. If it needs another part, pass that in and list it after that one.
2. Add it to the end of the array for links in [share.ts](../../src/simulation/scenes/sharing/share.ts). If it is too long for a link, name it in `onlyInFiles` in the test.
3. Let something happen to it in `busy` in [simulation-state.test.mjs](../../tests/simulation-state.test.mjs). The test looks at the fields of a real simulation and fails for each one that is forgotten.

- `read` checks and changes nothing, so a wrong file leaves the scene alone. An old file does not have the part, and then `restore` starts it anew.
- Whatever the scene can reach has to pass `read` again. Scenes are left running for weeks, so save a clock `capped`, from [checks.ts](../../src/simulation/scenes/sharing/checks.ts).
- `inUse` is for a part that only some settings use. A file leaves it out otherwise.
- What is over in a few seconds needs no file. `StatePart` has only `clear` and `copy`, and `parts` is the list for it.
- A number that the physics step uses all the time can stay a field of `Simulation`. It then has to be in `clear`, `forkForPhoto`, `snapshot`, `read` and `restore` by hand, and the test says which one is missing.

## Before the pull request

- Open an old link and an old file.
- Put an LFO on the new setting and edit the one beside it.
- Try it in an A/B mix, in a tour and paused.
- Press H twice with its window open.
