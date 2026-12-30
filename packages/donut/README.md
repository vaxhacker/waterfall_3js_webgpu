# Donut SDK

`@waterfallsim/donut` is the optional TypeScript package behind the offline Donut Simulator example.
It follows the WaterfallSim development archive convention. The package is private in npm and its
public API consists of the named exports in `package.json`. No wildcard path or checkout alias is needed.

## Measure a route

```ts
import { DonutDocument } from '@waterfallsim/donut/scene'
import { dropPin, editPin, reorderPin, surveyPatch } from '@waterfallsim/donut/math/pins'
import { measurePins, surveyCSV } from '@waterfallsim/donut/survey'

const doc = new DonutDocument()
doc.edit(dropPin(doc.value, {u:0, v:0}, '#ff665e', 'Start'))
doc.edit(dropPin(doc.value, {u:30, v:15}, '#44edc0'))
doc.edit(dropPin(doc.value, {u:45, v:0}, '#54baff'))
doc.edit(editPin(doc.value, 2, {name:'Apex'}))
doc.edit(reorderPin(doc.value, 1, 2))
doc.edit(surveyPatch(doc.value, {closed:true}))
console.log(measurePins(doc.value), surveyCSV(doc.value))
```

`surveyFor(scene)` returns the current shape’s stops, display and closure.
IDs stay with the pins after reordering. Use `editPin(scene, id, null)` to
remove one. Version 1 files without surveys open with empty sets. Each pin
has a hex RGB color and a name up to 40 characters. Measurements refer to
the base surface. A chord polygon and an interpolated path are different
geometries. See **Pin geometry** in the Encyclopedia.

`PinTools` in `@waterfallsim/donut/pin-tools` supplies the grouped view.
Pass its `current?.id` to `DonutRenderer.draw` and forward the result of
`renderer.engine.pick(clientX,clientY)` to `place` during an armed tap.
`CameraNavigation.down` accepts an optional tap callback in client pixels.
For a custom host, `pinOverlay` generates engine-local annotations and
`ShapeEngine.setAnnotations` accepts colored dots and paths.

## Build and install

Run `npm ci --ignore-scripts` in the WaterfallSim repository on Node 22 or 24.
Then run `npm run sdk:donut -- --keep`. The build packs Core, Studio and Donut into
`.cache/sdk`, installs the archives into an isolated temporary project, checks every Donut module
with strict TypeScript, and builds both consumers. The last line gives the isolated project path.
Add `--browser` to exercise the offline desktop with Chrome.

Install the matching Core and Donut archives in a TypeScript project with an ES2022 bundler.
Studio, Lit 3 and Three.js are optional peers for the visual tools. The desktop requires all three.
Use the versions recorded in the development archive. See `examples/donut/build.mjs` for the
Studio styles plugin and asset loaders. The SDK import check enforces the direction of dependencies.

## Inspect a document with WaterfallScript

`donutAutomation(doc)` from `@waterfallsim/donut/automation` creates a read-only connection.
Use `connection.run('probe()')` to inspect the current probe or
`await connection.waterfallScript.call('sample', { u: 0.25, v: 0 })` for a structured result.
The fractions refer to the source chart. Results use native coordinates and the same field evaluation as the inspector.
Only the standalone launcher calls the Core SDK’s `offerPage`. An embedded desktop keeps its connection local.

## Calculate without a browser

```ts
import { opening, readPoint } from '@waterfallsim/donut/scene'
import { calculate } from '@waterfallsim/donut/calculator'
import { calculus } from '@waterfallsim/donut/calculus'
import { gridSurvey } from '@waterfallsim/donut/research'

const scene = opening()
const point = readPoint(scene, { u: 90, v: 0 })
const check = calculate('abs(z)^2 - x^2 - y^2', scene)
const line = calculus(scene)
console.log(point, check, line.area, gridSurvey().worse)
```

The second example entry, `headless.ts`, builds in a neutral environment and runs under Node.
The build checks its complete module graph. It uses only Core and Donut.

## Mix and measure without a renderer

```ts
import { opening } from '@waterfallsim/donut/scene'
import { startMix, presetSlot, mixScene, mixLayers } from '@waterfallsim/donut/morph'
import { ruler, arcReading, inspectPoint } from '@waterfallsim/donut/survey'
import { compassSurvey } from '@waterfallsim/donut/research'

const initial = opening()
const mix = { ...startMix(initial), a: presetSlot(initial, 'saw'),
  b: presetSlot(initial, 'square'), position: 0.5 }
const mid = mixScene(initial, mix)
console.log(mixLayers(mix).dual, ruler(mid).length, arcReading(mid).chord)
console.log(inspectPoint(mid).normal, compassSurvey().discrepancy)
```

`mixLayers` reports whether to render both endpoint scenes. In this case `mixScene`
supplies the nearer endpoint for analysis. Otherwise it returns the interpolated field.
Use Core `@waterfallsim/sdk/sweep` for timing and `@waterfallsim/sdk/geometry` to
measure any 3D curve without loading the desktop.

## Move and measure a surface

```ts
import { opening, sceneShape, morphReading, transition } from '@waterfallsim/donut/scene'
import { shapeSlot, mixScene, startMix } from '@waterfallsim/donut/morph'
import { MorphGrid } from '@waterfallsim/donut/surface/deformation'

const s = opening()
const mix = startMix(s)
mix.a = shapeSlot(mix.a, 'tube')
mix.b = shapeSlot(mix.b, 'sheet')
mix.motion = { ...mix.motion, ease:'Smooth', front:'Along U', delay:34 }
mix.position = 0.5
const frame = mixScene(s, mix)
console.log(sceneShape(frame).point(90, 0.5), morphReading(frame, { u:90, v:0.5 }))
const moving = transition(mix)
const NU = 144, NV = 96, n = (NU + 1) * (NV + 1)
const buffers = { NU, NV, base:new Float32Array(3*n), pos:new Float32Array(3*n),
  sx:new Float32Array(n), sy:new Float32Array(n) }
const grid = new MorphGrid()
if (moving) grid.write(moving, buffers, new Uint8Array(4*n))
```

`transition` returns null on native endpoints and in a dissolve. Keep one `MorphGrid`
and reuse the buffers during playback. It caches the two native fields and positions
using immutable deck inputs. Vertex (i,j) has index j(NU+1)+i. `base` stores the triples
used for measurements and `pos` includes relief. `sx` and `sy` contain the interpolated
complex values. RGBA is optional. Up to 1,048,576 corners are supported.

`shapeStudies` and `shapeStudy(mix, index)` offer six examples.
`@waterfallsim/donut/math/deform` provides the motion ranges, normalized coordinate
maps, interpolation and material point functions. The transform moves points along
a parameter correspondence, so surfaces can open a seam or pass through themselves.
It preserves both native endpoints. `sceneShape` supplies a field-aware chart for
instrument readings, using the original source coordinates through the open interval.
Durable version 1 documents without motion parameters receive straight paths on load.

## Browse, recall and save presets

```ts
import { browsePresets, surfaceLibrary } from '@waterfallsim/donut/gallery'
import { opening, presetScene } from '@waterfallsim/donut/scene'
import { capture } from '@waterfallsim/donut/morph'

const results = browsePresets({ kind: 'scenes', group: 'Möbius strip', query: 'staircase' })
const first = results[0]?.items[0]
if (first) {
  const next = presetScene(opening(), first)
  const library = surfaceLibrary()
  library.save('My staircase', capture(next))
}
```

`presetSections` preserves the original menu order. `browsePresets()` returns all 12 groups.
`presetScene` selects a compatible shape for restricted lists. `recall` is the lower-level
operation for a caller that already chose the shape. Both return a new document state.
`surfaceLibrary` accepts a storage getter for headless use. Storage errors and duplicate
names throw. The standard browser reports these errors alongside the controls.

Mount `PresetGallery.view(scene)` with an update function, a scene edit callback and
a callback for assigning A or B. Call `connect()` on mount and `disconnect()` on removal
to follow changes to the saved bank. When embedding `DonutApps` directly, use
`tools.gallery.connect()` and `tools.gallery.disconnect()` for the same behavior.

## Compose an app

```ts
import { DonutDocument } from '@waterfallsim/donut/scene'
import { DonutApps } from '@waterfallsim/donut/apps'
import { Desktop } from '@waterfallsim/studio/ui/desktop'
import type { LitElement } from 'lit'

export function instruments(host: LitElement, focusLauncher: () => void) {
  const model = new DonutDocument()
  const update = () => host.requestUpdate()
  const unsubscribe = model.subscribe(update)
  const tools = new DonutApps(model, update)
  const desktop = new Desktop(host, focusLauncher)
  desktop.install(...tools.apps.filter(a => ['waves', 'probe', 'calculus'].includes(a.id)))
  return { model, desktop, dispose() { tools.cameraControl.dispose(); tools.stop(); unsubscribe() } }
}
```

The host renders `desktop.windows()`, calls `desktop.open(id)` from its launcher and installs the
Studio foundation, Donut `styles` and `bookStyles` in its shadow root. The full `DonutDesktop` host
also supplies map and camera previews, the renderer range, and Explorer reveal. `DonutRenderer`
accepts a host and a label layer. Call `draw(scene)` after edits and `dispose()` on disconnection.
`DonutPreview` is a self-contained mini renderer with an optional point callback. Every WebGL
surface requires WebGL 2. The document and numerical functions work without it.

## Group tools in a desktop

`DonutApps.apps` provides the 39 tools for custom hosts. The supplied desktop groups them in nine
windows with Studio tabs. To build a smaller desktop use the same registry and provide a subset.

```ts
import { DonutWorkspace } from '@waterfallsim/donut/workspace'

// Use these lines in place of the desktop.install line in the example above.
const survey = new DonutWorkspace(tools.apps.filter(t => ['ruler','arc','compass'].includes(t.id)),
  update, [{ id:'survey', title:'Measure', tools:['ruler','arc','compass'] }])
desktop.install(...survey.apps)
void desktop.open(survey.select('arc'))
```

Use `workspace.search(text)` for app or tool results. `workspace.select(id)` sets the tab and
returns its window ID. The complete host exposes `await host.launch('compass')`. Toolbar, search,
preset jumps and Explorer all use the same route. Each tool belongs to exactly one app.

`CameraNavigation` handles pointer capture, touch, wheel and keyboard with one document history.
`moveView` uses pointer displacement divided by the width and height of the view. `zoomView`
accepts a positive factor and an optional point relative to the centre, in the same units.
Pass its result to `doc.edit`. Pan X and Y use percentages. Older saves default to centred.
The desktop and the Camera instrument share one controller. A camera edit pauses a running
comparison and keeps both endpoints available. Use `dispose()` when the host disconnects.

## Public entry points

| Import below `@waterfallsim/donut/` | Capability |
| --- | --- |
| `math`, `math/*` | Pairs, shapes, formulas, presets, spreads, chart, codes, exact fractions, transforms, path analysis and extraction. Import each named submodule explicitly. |
| `gallery`, `preset-browser` | Search and group the full catalog, manage saved surfaces and favorites, preview and assign A/B |
| `morph`, `mixer` | Preset and shape slots, examples, wave interpolation and a Studio A/B controller |
| `math/deform`, `surface/deformation` | Geometry, timing, sampled fields, moving meshes and normals |
| `figures`, `examples` | Parametric diagrams, shape picker, window illustrations and undoable examples |
| `survey`, `instruments` | Chords, surface paths, compass arcs, metric coefficients and the measuring tools |
| `scene` | Opening state, immutable edits, recall, validation, JSON, subscriptions and grouped Core history |
| `guides`, `lessons`, `guide-view` | Source lessons, reproducible step state and interactive lesson templates |
| `workspace`, `navigation` | App groups, tool search, Studio tabs, camera motion, touch and keyboard controls |
| `settings`, `apps`, `desktop`, `styles` | Per-value controls and readings, individual desktop app definitions and complete shell |
| `renderer`, `legend`, `preview`, `surface/*` | Surface rendering, point picking, mesh samples, coloring, relief and annotations |
| `plots`, `paths`, `extraction` | Vector sums, projection, scalar graphs and coefficient measurements |
| `calculus`, `laboratory`, `calculator` | Finite differences, Simpson quadrature, tangent worksheet and complex expression interpreter |
| `encyclopedia`, `sources`, `book`, `book-styles`, `reference` | Searchable data, source records, Encascada reading session and local worksheets |
| `research` | Direct sample grids, half-grid tests, origin sensitivity, cusp benchmarks, compass measurements and CSV serialization |

Use immutable scenes. Pass a stable group name to `DonutDocument.edit(patch, group)` throughout a
gesture and call `commit()` when it ends. `undo()` and `redo()` follow the shared document.
`open(json)` validates the entire version 1 scene before applying it and allocates fresh local IDs
for the waves. UI state such as a search query is scoped to the relevant app.

Angles use degrees. Calculus reports derivatives and areas per native coordinate.
The low-level shape library reads the selected spread synchronously. Use `readPoint(scene, at)`
or `sample(scene, () => …)` to isolate a document. Keep the callback synchronous. A nested read
restores the enclosing selection even when it throws.

The original model and guide text came from Shane’s `vaxhacker/math-donuts` at `76149d957`.
The desktop, research, expression evaluator, calculus, book and SDK integration were built for this example.
The research module reports reproducible computations on that finite catalog. Its references are
listed in the book and in `examples/donut/RESEARCH.md`.
