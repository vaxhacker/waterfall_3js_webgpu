# What to improve, and what could be a library

[Architecture](README.md) · [Add a feature](EXTENDING.md)

Measured on version 1.5.0-preview.1, December 2026.

## In short

The layers are sound. The simulation imports neither the interface nor the renderer, and there are only two small import cycles in 260,000 lines. Two things cost time:

1. **One feature is written down in many places.** OPIUM touched 67 files. About 25 lines in 14 of them only say that the app exists.
2. **One file brings everything along.** [settings.ts](../../src/sim/settings.ts) holds every preset. Whoever imports a value from it gets about 93,000 lines.

## Why features take long to merge

Of the 95 branches that were open, 27% of all pairs conflict. The conflicts are nearly all in the same few lists, where each branch adds its line at the same spot:

| List | Conflicting pairs |
| --- | ---: |
| [later-settings.ts](../../src/sim/later-settings.ts) | 167 |
| [settings.ts](../../src/sim/settings.ts) | 133 |
| [slides.ts](../../src/sim/slides.ts) | 106 |
| [catalog.ts](../../src/ui/catalog.ts) | 70 |
| [random.ts](../../src/sim/random.ts) | 70 |
| [config.ts](../../src/sim/config.ts) | 67 |

## Faster features, in this order

### 1. One entry per setting

Let `defineDials` also carry what the lists above repeat: options, added after sharing, lock group, part of a morph, hue, wide range, rebuilds the ground. Build the lists from it. Groups can move one at a time, and saved files do not change.

**Saves:** most merge conflicts, and most of the quiet mistakes under [A setting](EXTENDING.md#a-setting).

### 2. One definition per app

```ts
export default defineApp({
  id: 'opium', title: 'OPIUM', column: 'World', after: 'growroom',
  element: 'opium-studio', load: () => import('./opium'),
  keys: opiumKeys, glyph: '…', words: 'poppies flowers', note: '…',
  needs: ['live', 'running', 'rig', 'watchVideo'],
  active: (s) => s.poppies > 0,
})
```

Catalog, menu, search, notes, activity light and the test list all follow from it. `needs` replaces nearly 40 branches in [instrument-view.ts](../../src/ui/instrument-view.ts), about 30 tests by name in [main.ts](../../src/main.ts) and the second list for previews. `settings` and `live` get one meaning in every app. Apps can move one at a time.

**Saves:** 14 files become 2.

### 3. One table for the shader numbers

A list of named blocks in TypeScript, from which the `Globals` text, the positions and the packed array all follow. A block can move at a time, and the bytes stay the same, which the present tests can prove.

**Saves:** swapped fields, fixed positions, and a conflict for any two branches that each add a number. It also lets a shader package bring its own block.

### 4. One description per scene object, instrument and effect

- **Scene object:** extend `SceneProp` with shadow, key, create and destroy, so the renderer loops over a list. Move tree roots first, then poppies, then placed rocks.
- **Instrument:** 14 shared files become about 6. 16 of the 28 strips are still wired by hand in [sound-studio.ts](../../src/sim/sound-studio.ts).
- **Effect:** an unknown effect becomes a compile error, not a Converter.
- **Simulation state:** give each part the same four methods, `clear`, `copy`, `snapshot` and `read`, and one list to loop over.

### 5. Take main.ts apart

194 commits changed it between 18 and 23 December, more than any other source file. Tours, the A/B mix, the probe and the windows can each become a controller, as [edit history](../../src/ui/edit-history-controller.ts) already is.

## Which parts could be libraries

![Lines imported by the water physics, the wave solver, the tag shelf and the upscaler, today and after one or two import lines change.](libraries.svg)

### Ready now

| Part | Files | Lines | Needs |
| --- | ---: | ---: | --- |
| [Lisp](../../src/sim/lisp.ts) | 1 | 450 | nothing |
| [WGSL linker](../../src/gpu/shader-source.ts): joins shaders and keeps what is used | 1 | 74 | nothing |
| [GPU timer](../../src/gpu/timer.ts) | 1 | 48 | nothing |
| [Color scope](../../src/gpu/color-scope.ts) | 1 | 124 | Three.js |
| [Tiled photo renderer](../../src/gpu/photo.ts) | 7 | 614 | pass in the name it writes into the file |
| Interface kit: [table](../../src/ui/row-table.ts), [tree](../../src/ui/tree-view.ts), [span slider](../../src/ui/span-slider.ts), [search field](../../src/ui/search-field.ts), [color plane](../../src/ui/color-plane.ts), [action menu](../../src/ui/action-menu.ts), [hold](../../src/ui/hold-action.ts), [meter clock](../../src/ui/visible-meter.ts) | 1–7 each | 115–500 each | Lit, and icons passed in |
| [Effects chain](../../src/sim/insert.ts): tape, EQ, compressor, reverb | 42 | 6,565 | an `AudioContext` |

### One small change away

| Part | Today | After | The change |
| --- | ---: | ---: | --- |
| [Water physics](../../src/sim/dynamics.ts) | 96,000 lines | 14,000 | Move `draftFrame` and `copySettings` out of settings.ts into a small file. Three files import them |
| [Wave solver](../../src/gpu/solver.ts) | 96,300 | 14,300 | The same change |
| [Upscaler](../../src/gpu/reconstruction.ts) | 93,600 | 500 | Move `sceneSize` out of device-budget.ts |
| [Tag shelf](../../src/ui/tag-shelf.ts) and 32 more | 106,500 | 400 | Import `emit` from `./events`, not `./fields` |
| [Sound engine](../../src/sim/sound-morph.ts) | 26,300 | about 23,000 | Pass in the flow and the area. Then it knows nothing about water, and takes a plain object |

The second and third columns count every line a part brings along, Three.js and Lit not included.

### Needs real work first

- **The renderer.** It reads 466 settings and 25 members of the simulation directly, and its shaders share one block of numbers. The table in step 3 comes first. Then pass in the landscape cache, the scans and the worker.
- **The interface controls.** The slider, menu and value fields look up their own range and label by the setting's name. Split each into a plain control and a thin wrapper that fills those in.
- **Scene files.** The reader knows every setting and preset. It needs the entries from step 1.
- **The audio input analyser.** It is one class with the water sensors. Split those first.

### Suggested order

1. The two small moves and the 33 import lines. No change in behavior, about 40 files, and four parts come free.
2. Put `packages/` in this repository and move Lisp, the WGSL linker and the interface kit there. The app imports them from there, so they stay tested.
3. Water physics, then the sound engine.
4. Publish one only once a second program uses it. Most of these have a single caller today, so their interfaces are untested.

The code is [AGPL-3.0-only](../../LICENSE). A library under that license can be used only by programs that accept it, so a wider audience would need another license for that part.
