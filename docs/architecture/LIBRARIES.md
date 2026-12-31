# What to improve, and what could be a library

[Architecture](README.md) · [Add a feature](EXTENDING.md)

Measured on version 1.5.0-preview.1, December 2026. Parts marked as done or free were measured again on 1.6.1.

## In short

The layers are sound. The simulation imports neither the interface nor the renderer, and there are only two small import cycles in 260,000 lines. Two things cost time:

1. **One feature is written down in many places.** OPIUM touched 67 files when it was built. About 25 lines in 14 of them only said that the app exists. Steps 1 and 2 below cut that down.
2. **One file brings everything along.** [settings.ts](../../src/sim/settings.ts) holds every preset. Whoever imports a value from it gets about 93,000 lines. The physics, the solver and the small controls no longer do.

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

### 1. One entry per group of settings: done

[`settingGroup`](../../src/sim/setting-group.ts) holds the sliders, choices, texts, lock, search words and ground of a group, and nine lists are built from it. The nine newest groups use it. Names, values, orders, links and shuffled scenes stayed the same. The older groups can move one at a time, which saves lines but no conflicts, since nobody adds to them.

Still by name: hues and very wide ranges in [slides.ts](../../src/sim/slides.ts), and switches.

### 2. One definition per instrument

[App titles](../../src/app-titles.ts) map stable IDs to the names shown in the simulator. [Renaming an app](EXTENDING.md#renaming-an-app-in-code) explains how to update a title while keeping saved links, controller commands and setting jumps.

Every instrument in [apps.ts](../../src/ui/apps.ts) has a [`defineApp`](../../src/ui/app-definition.ts) entry. The launcher, setting lookup, search, notes and activity light read the same definition. The editor declares its inputs in `needs`. Sound instruments share their transport, and [InstrumentView](../../src/ui/instrument-view.ts) handles dedicated services and lazy loading. See [adding an app](EXTENDING.md#an-app) for the registration and browser checks.

### 3. One table for the shader numbers

[`Globals`](../../src/gpu/common.wgsl) now supplies the offsets and size for every view. The [writer](../../src/gpu/frame/writer.ts) checks each named block as it packs the frame. The next step for a new feature is to group its rows with the scene data that produces them. See [adding a shader number](EXTENDING.md#a-number-for-a-shader).

### 4. One description per scene object, instrument and effect

- [SceneObjects](../../src/gpu/scene-objects.ts) owns tree roots, poppies and other growing meshes. Look for shared placement and shadow rules there before adding another kind.
- **Instrument:** 13 of 29 strips use the [voice rack](../../src/sim/voice-rack.ts). The other sources have specialized paths in [sound-studio.ts](../../src/sim/sound-studio.ts).
- **Effect:** the rack builder now checks every effect at compile time. Keep the effect menu, routing and defaults in sync.
- **Simulation state:** give each part the same four methods, `clear`, `copy`, `snapshot` and `read`, and one list to loop over.

### 5. Take main.ts apart

194 commits changed it between 18 and 23 December, more than any other source file. Tours, the A/B mix, the probe and the windows can each become a controller, as [edit history](../../src/ui/edit-history-controller.ts) already is.

## Which parts could be libraries

![Lines imported by the water physics, the wave solver, the tag shelf and the upscaler, before and after the imports were cut.](libraries.svg)

### Ready now

| Part | Files | Lines | Needs |
| --- | ---: | ---: | --- |
| [WaterfallScript](../../src/sim/waterfall-script.ts) | 1 | 530 | Babel parser |
| [WGSL linker](../../src/gpu/shader-source.ts): joins shaders and keeps what is used | 1 | 74 | nothing |
| [GPU timer](../../src/gpu/timer.ts) | 1 | 48 | nothing |
| [Color scope](../../src/gpu/color-scope.ts) | 1 | 124 | Three.js |
| [Tiled photo renderer](../../src/gpu/photo.ts) | 7 | 614 | pass in the name it writes into the file |
| Interface kit: [table](../../src/ui/row-table.ts), [heat map](../../src/ui/heat-map.ts), [tree](../../src/ui/tree-view.ts), [span slider](../../src/ui/span-slider.ts), [search field](../../src/ui/search-field.ts), [color plane](../../src/ui/color-plane.ts), [action menu](../../src/ui/action-menu.ts), [hold](../../src/ui/hold-action.ts), [meter clock](../../src/ui/visible-meter.ts) | 1–7 each | 115–500 each | Lit, and icons passed in |
| [Effects chain](../../src/sim/insert.ts): tape, EQ, compressor, reverb | 42 | 6,565 | an `AudioContext` |

### Free since this change

| Part | Before | Now |
| --- | ---: | ---: |
| [Water physics](../../src/sim/dynamics.ts) | 99,200 lines | 15,000 |
| [Wave solver](../../src/gpu/solver.ts) | 99,500 | 16,400 |
| [Upscaler](../../src/gpu/reconstruction.ts) | 96,300 | 130 |
| [Tag shelf](../../src/ui/tag-shelf.ts) and other small controls | 110,000 | 420 |

[standing-alone.test.mjs](../../tests/standing-alone.test.mjs) fails when one of them starts to bring the scenes along again.

### One change away

The [sound engine](../../src/sim/sound-morph.ts) computes river flow and area, and the studio uses the fraction of water that lands. See the [audio code map](../../src/audio/README.md) for the first independent processors and the remaining adapters.

Both tables count every line a part brings along, Three.js and Lit not included.

### Needs real work first

- **The renderer.** It reads 466 settings and 25 members of the simulation directly, and its shaders share one block of numbers. The generated layout in step 3 lets us change how each block receives those inputs independently. Then pass in the landscape cache, the scans and the worker.
- **The interface controls.** The slider, menu and value fields look up their own range and label by the setting's name. Split each into a plain control and a thin wrapper that fills those in.
- **Scene files.** The reader knows every setting and preset. The newer groups now bring their own readers, see step 1. The older ones do not yet.
- **The audio input analyser.** It is one class with the water sensors. Split those first.

### Suggested order

1. Put `packages/` in this repository and move WaterfallScript, the WGSL linker and the interface kit there. The app imports them from there, so they stay tested.
2. Water physics, then the sound engine.
3. Publish one only once a second program uses it. Most of these have a single caller today, so their interfaces are untested.

The code is [AGPL-3.0-only](../../LICENSE). A library under that license can be used only by programs that accept it, so a wider audience would need another license for that part.
