# What to improve, and what could be a library

[Architecture](README.md) · [Add a feature](EXTENDING.md)

Measured on version 1.5.0-preview.1, December 2026. Parts marked as done or free were measured again on 1.6.1.

## In short

The layers are sound. The simulation imports neither the interface nor the renderer, and there are only two small import cycles in 260,000 lines. Two things cost time:

1. **One feature is written down in many places.** OPIUM touched 67 files when it was built. About 25 lines in 14 of them only said that the app exists. Steps 1 and 2 below cut that down.
2. **One file brings everything along.** [settings.ts](../../src/simulation/settings/settings.ts) holds every preset. Whoever imports a value from it gets about 93,000 lines. The physics, the solver and the small controls no longer do.

## Why features take long to merge

Of the 95 branches that were open, 27% of all pairs conflict. The conflicts are nearly all in the same few lists, where each branch adds its line at the same spot:

| List | Conflicting pairs |
| --- | ---: |
| [later-settings.ts](../../src/simulation/settings/later-settings.ts) | 167 |
| [settings.ts](../../src/simulation/settings/settings.ts) | 133 |
| [slides.ts](../../src/simulation/tours/transitions/slides.ts) | 106 |
| [catalog.ts](../../src/interface/settings/catalog.ts) | 70 |
| [random.ts](../../src/simulation/scenes/random.ts) | 70 |
| [config.ts](../../src/simulation/scenes/sharing/config.ts) | 67 |

## Faster features, in this order

### 1. One entry per group of settings: done

[`settingGroup`](../../src/simulation/settings/setting-group.ts) holds the sliders, choices, texts, lock, search words and ground of a group, and nine lists are built from it. The nine newest groups use it. Names, values, orders, links and shuffled scenes stayed the same. The older groups can move one at a time, which saves lines but no conflicts, since nobody adds to them.

Still by name: hues and very wide ranges in [slides.ts](../../src/simulation/tours/transitions/slides.ts), and switches.

### 2. One definition per app: done

[`defineApp`](../../src/interface/apps/app-definition.ts) feeds the catalog, the menu, search, the notes, the light and the window. All apps use it, and a new one takes its element, its definition and two lines. [`needs`](../../src/interface/apps/app-feeds.ts) says what its window hands to it, so no window has a branch of its own any more.

### 3. One table for the shader numbers

Done. [globals.ts](../../src/renderer/core/globals.ts) lists named blocks, and the struct, the positions and the packed array all follow from it. [How to add a number](EXTENDING.md#a-number-for-a-shader).

**Saves:** swapped fields, fixed positions, and a conflict for any two branches that each add a number. It also lets a shader package bring its own block.

### 4. One description per scene object, instrument and effect

- **Scene object**, done: [scene-object.ts](../../src/renderer/core/scene-object.ts) describes one, and the renderer loops over the list in [scene-objects.ts](../../src/renderer/core/scene-objects.ts). Tree roots, poppies, palms and placed rocks are on it.
- **Instrument:** done. Every part of a deck answers to the same calls, and [ensemble.ts](../../src/simulation/sound/ensemble.ts) lists whose turn it is. A new voice is a row in the strip list and a builder.
- **Effect:** done. One row in [effect-chains.ts](../../src/simulation/sound/mixer/effect-chains.ts), and an effect that a rack does not know no longer compiles.
- **Simulation state:** done. Every part has the methods of [`SavedPart`](../../src/simulation/core/state-part.ts), and new scenes, photos and files loop over one list. Links are still an array by hand.

### 5. Take main.ts apart

Done for tours, the A/B mix, the probe, the windows, jumps to a setting and what an AI agent may do. Each is a controller now, listed under [the shell](README.md#the-shell), and main.ts went from about 3,650 lines to 2,250. What is left there is mostly the template. The loupe, the menus and the session are the next candidates.

## Which parts could be libraries

![Lines imported by the water physics, the wave solver, the tag shelf and the upscaler, before and after the imports were cut.](libraries.svg)

### Ready now

| Part | Files | Lines | Needs |
| --- | ---: | ---: | --- |
| [Lisp](../../src/simulation/lisp/lisp.ts) | 1 | 450 | nothing |
| [WGSL linker](../../src/renderer/core/shader-source.ts): joins shaders and keeps what is used | 1 | 74 | nothing |
| [GPU timer](../../src/renderer/performance/timer.ts) | 1 | 48 | nothing |
| [Color scope](../../src/renderer/picture/color/color-scope.ts) | 1 | 124 | Three.js |
| [Tiled photo renderer](../../src/renderer/capture/photo/photo.ts) | 7 | 614 | pass in the name it writes into the file |
| Interface kit: [table](../../src/interface/controls/row-table.ts), [tree](../../src/interface/controls/tree-view.ts), [span slider](../../src/interface/controls/span-slider.ts), [search field](../../src/interface/controls/search-field.ts), [color plane](../../src/interface/picture/color/color-plane.ts), [action menu](../../src/interface/controls/action-menu.ts), [hold](../../src/interface/controls/hold-action.ts), [meter clock](../../src/interface/controls/visible-meter.ts) | 1–7 each | 115–500 each | Lit, and icons passed in |
| [Effects chain](../../src/simulation/sound/mixer/insert.ts): tape, EQ, compressor, reverb | 42 | 6,565 | an `AudioContext` |

### Free since this change

| Part | Before | Now |
| --- | ---: | ---: |
| [Water physics](../../src/simulation/core/dynamics.ts) | 99,200 lines | 15,000 |
| [Wave solver](../../src/renderer/water/pool/solver.ts) | 99,500 | 16,400 |
| [Upscaler](../../src/renderer/core/reconstruction.ts) | 96,300 | 130 |
| [Tag shelf](../../src/interface/controls/tags/tag-shelf.ts) and other small controls | 110,000 | 420 |

[standing-alone.test.mjs](../../tests/standing-alone.test.mjs) fails when one of them starts to bring the scenes along again.

### One change away

The [sound engine](../../src/simulation/sound/sound-morph.ts) brings 27,600 lines. Pass in the flow and the area, and it knows nothing about water.

Both tables count every line a part brings along, Three.js and Lit not included.

### Needs real work first

- **The renderer.** It reads 466 settings and 25 members of the simulation directly, and its shaders share one block of numbers. The table in step 3 comes first. Then pass in the landscape cache, the scans and the worker.
- **The interface controls.** The slider, menu and value fields look up their own range and label by the setting's name. Split each into a plain control and a thin wrapper that fills those in.
- **Scene files.** The reader knows every setting and preset. The newer groups now bring their own readers, see step 1. The older ones do not yet.
- **The audio input analyser.** It is one class with the water sensors. Split those first.

### Suggested order

1. Put `packages/` in this repository and move Lisp, the WGSL linker and the interface kit there. The app imports them from there, so they stay tested.
2. Water physics, then the sound engine.
3. Publish one only once a second program uses it. Most of these have a single caller today, so their interfaces are untested.

The code is [AGPL-3.0-only](../../LICENSE). A library under that license can be used only by programs that accept it, so a wider audience would need another license for that part.
