import { dirname, relative } from 'node:path/posix'

const prefix = '@waterfallsim/sdk/'
const sdk = (...ids) => ids.map(id => prefix + id)

// One source per public entry. A package build must leave sibling imports
// public so importing a part and its parent never creates two instances.
const entries = {
  'dot-matrix/controls': ['packages/waterfall-core/sdk/dot-controls.ts', 'lit', ...sdk('dot-matrix/frame', 'controls/range', 'controls/select')],
  'dot-matrix': ['packages/waterfall-core/sdk/dot-matrix.ts', 'lit', ...sdk('dot-matrix/frame')],
  'dot-matrix/frame': ['packages/waterfall-core/sdk/dot-frame.ts'],
  automation: ['packages/waterfall-core/sdk/automation.ts', ...sdk('webmcp', 'script/runtime')],
  webmcp: ['packages/waterfall-core/sdk/webmcp.ts'],
  'script/runtime': ['packages/waterfall-core/src/sim/waterfall-script.ts', '@babel/parser', '@babel/types'],
  'audio/module': ['packages/waterfall-core/src/sim/audio-module.ts'],
  'audio/render': ['packages/waterfall-core/src/sim/audio-render.ts'],
  'audio/eq/mastering-path': ['packages/waterfall-core/src/sim/mastering-path.ts', ...sdk('audio/render'), ...sdk('audio/mastering'), ...sdk('audio/mastering-worklet'), ...sdk('audio/module')],
  'audio/eq/moving-path': ['packages/waterfall-core/src/sim/moving-path.ts', ...sdk('audio/kernel'), ...sdk('audio/render'), ...sdk('audio/dynamic-eq'), ...sdk('audio/eq/bands'), ...sdk('audio/mastering'), ...sdk('audio/module'), ...sdk('audio/section-fit'), ...sdk('audio/spectral-eq'), ...sdk('audio/fourier')],
  'audio/dynamic-eq': ['packages/waterfall-core/src/audio/dynamic-eq.ts', ...sdk('audio/kernel')],
  'audio/mastering-worklet': ['packages/waterfall-core/src/audio/mastering-worklet.ts'],
  'audio/mastering': ['packages/waterfall-core/src/audio/mastering.ts', ...sdk('audio/decibels'), ...sdk('audio/fourier')],
  'audio/section-fit': ['packages/waterfall-core/src/audio/section-fit.ts', ...sdk('audio/mastering')],
  'audio/eq-match': ['packages/waterfall-core/src/audio/eq-match.ts', ...sdk('audio/decibels'), ...sdk('audio/mastering')],
  'audio/eq-collision': ['packages/waterfall-core/src/audio/eq-collision.ts', ...sdk('audio/decibels')],
  'audio/stereo-stats': ['packages/waterfall-core/src/audio/stereo-stats.ts'],
  'audio/spectral-eq': ['packages/waterfall-core/src/audio/spectral-eq.ts', ...sdk('audio/fourier')],
  'audio/spectrum': ['packages/waterfall-core/src/audio/spectrum.ts', ...sdk('audio/decibels'), ...sdk('audio/fourier')],
  'audio/kernel': ['packages/waterfall-core/src/audio/kernel.ts'],
  'audio/fourier': ['packages/waterfall-core/src/audio/fourier.ts', ...sdk('audio/kernel')],
  'audio/envelope': ['packages/waterfall-core/src/audio/envelope.ts'],
  'audio/decibels': ['packages/waterfall-core/src/audio/decibels.ts'],
  dom: ['packages/waterfall-core/src/ui/required-element.ts'],
  presets: ['packages/waterfall-core/sdk/presets.ts'],
  search: ['packages/waterfall-core/sdk/search.ts'],
  sweep: ['packages/waterfall-core/sdk/sweep.ts'],
  geometry: ['packages/waterfall-core/sdk/geometry.ts'],
  script: ['packages/waterfall-core/sdk/script.ts'],
  parameters: ['packages/waterfall-core/sdk/parameters.ts', ...sdk('parameters/dials')],
  'parameters/dials': ['packages/waterfall-core/src/sim/dials.ts'],
  history: ['packages/waterfall-core/sdk/history.ts', ...sdk('history/tree')],
  'history/tree': ['packages/waterfall-core/src/sim/history-tree.ts'],
  input: ['packages/waterfall-core/sdk/input.ts', ...sdk('input/names', 'input/gamepads', 'input/focus', 'input/pointer', 'input/slider')],
  'input/names': ['packages/waterfall-core/src/controls/input-names.ts'],
  'input/gamepads': ['packages/waterfall-core/src/controls/gamepads.ts', ...sdk('input/names')],
  'input/focus': ['packages/waterfall-core/src/controls/focused-key.ts'],
  'input/pointer': ['packages/waterfall-core/src/controls/pointer-hold.ts'],
  'input/slider': ['packages/waterfall-core/src/controls/slide-key.ts'],
  controls: ['packages/waterfall-core/sdk/controls.ts', ...sdk('controls/range', 'controls/select', 'controls/toggle', 'controls/color', 'controls/duration')],
  'controls/range': ['packages/waterfall-core/src/ui/range-field.ts', 'lit', 'lit/directives/live.js'],
  'controls/select': ['packages/waterfall-core/src/ui/select-field.ts', 'lit', 'lit/directives/live.js'],
  'controls/toggle': ['packages/waterfall-core/src/ui/toggle-button.ts', 'lit'],
  'controls/color': ['packages/waterfall-core/src/ui/color-picker.ts', 'lit'],
  'controls/duration': ['packages/waterfall-core/src/ui/duration-input.ts', 'lit'],
  'audio/nodes': ['packages/waterfall-core/src/sim/audio-nodes.ts', ...sdk('audio/decibels'), ...sdk('audio/envelope'), ...sdk('audio/spectrum'), ...sdk('audio/stereo-stats')],
  'audio/eq': ['packages/waterfall-core/sdk/audio/eq.ts', ...sdk('audio/eq/bands', 'audio/eq/plot')],
  'audio/eq/bands': ['packages/waterfall-core/src/sim/equalizer.ts', ...sdk('audio/decibels'), ...sdk('audio/eq/graph'), ...sdk('audio/eq/presets'), ...sdk('audio/mastering'), ...sdk('audio/spectral-eq')],
  'audio/eq/graph': ['packages/waterfall-core/src/sim/eq-graph.ts', ...sdk('audio/eq/bands'), ...sdk('audio/eq/mastering-path'), ...sdk('audio/eq/moving-path'), ...sdk('audio/mastering'), ...sdk('audio/nodes')],
  'audio/eq/presets': ['packages/waterfall-core/src/sim/eq-presets.ts', ...sdk('audio/eq/bands')],
  'audio/eq/plot': ['packages/waterfall-core/src/sim/eq-plot.ts'],
}

const owners = new Map(Object.entries(entries).map(([id, [file]]) => [file, prefix + id]))
export function coreOwner(file) {
  return owners.get(file)
}

export function coreSource(entry) {
  if (!Object.hasOwn(entries, entry)) throw Error('Unknown SDK entry ' + entry)
  return entries[entry][0]
}

export function coreAllows(owner, id) {
  const [, ...dependencies] = entries[owner.slice(prefix.length)]
  return dependencies.includes(id)
}

// Inspect the inputs before tree shaking, including code contributing zero bytes.
export function checkEntry(entry, { inputs, outputs }) {
  const root = coreSource(entry)
  const bundle = Object.keys(outputs).find(name => outputs[name].entryPoint === root)
  if (!inputs[root] || !bundle) throw Error(`Missing SDK entry ${root}`)
  const external = new Set()
  const lazy = []
  for (const { path: to, kind, external: peer } of inputs[root].imports) {
    if (!peer || !coreAllows(prefix + entry, to)) throw Error(`SDK ${entry} forbids ${kind} from ${root} to ${to}`)
    external.add(to)
    if (kind === 'dynamic-import') lazy.push({ from: root, to })
  }
  for (const file of Object.keys(inputs)) if (file !== root) throw Error(`SDK ${entry} forbids input ${file}`)

  const assets = Object.fromEntries(Object.keys(outputs).sort().map(name =>
    [relative(dirname(bundle), name), outputs[name].bytes],
  ))
  return { source: root, external: [...external].sort(), lazy, assets,
    bytes: Object.values(assets).reduce((sum, size) => sum + size, 0) }
}
