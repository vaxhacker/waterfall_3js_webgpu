# Donut SDK

`@waterfallsim/donut` is the optional TypeScript package behind the offline Donut Simulator example.
It follows the WaterfallSim development archive convention. The package is private in npm and its
public API consists of the named exports in `package.json`. No wildcard path or checkout alias is needed.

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
  return { model, desktop, dispose() { tools.stop(); unsubscribe() } }
}
```

The host renders `desktop.windows()`, calls `desktop.open(id)` from its launcher and installs the
Studio foundation, Donut `styles` and `bookStyles` in its shadow root. The full `DonutDesktop` host
also supplies map and camera previews, the renderer range, and Explorer reveal. `DonutRenderer`
accepts a host and a label layer. Call `draw(scene)` after edits and `dispose()` on disconnection.
`DonutPreview` is a self-contained mini renderer with an optional point callback. Every WebGL
surface requires WebGL 2. The document and numerical functions work without it.

## Public entry points

| Import below `@waterfallsim/donut/` | Capability |
| --- | --- |
| `math`, `math/*` | Pairs, shapes, formulas, presets, spreads, chart, codes, exact fractions, transforms, path analysis and extraction. Import each named submodule explicitly. |
| `morph`, `mixer` | Preset slots, wave interpolation, two-surface blends and a Studio A/B controller |
| `survey`, `instruments` | Chords, surface paths, compass arcs, metric coefficients and the five measuring apps |
| `scene` | Opening state, immutable edits, recall, validation, JSON, subscriptions and grouped Core history |
| `guides`, `lessons`, `guide-view` | Source lessons, reproducible step state and interactive lesson templates |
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
