import { dirname, relative } from 'node:path/posix'

const prefix = '@waterfallsim/sdk/'
const sdk = (...ids) => ids.map(id => prefix + id)

// One source per public entry. A package build must leave sibling imports
// public so importing a part and its parent never creates two instances.
const entries = {
  'dot-matrix/controls': ['packages/sdk/dot-controls.ts', 'lit', ...sdk('dot-matrix/frame', 'controls/range', 'controls/select')],
  'dot-matrix': ['packages/sdk/dot-matrix.ts', 'lit', ...sdk('dot-matrix/frame')],
  'dot-matrix/frame': ['packages/sdk/dot-frame.ts'],
  automation: ['packages/sdk/automation.ts', ...sdk('webmcp', 'script/runtime')],
  webmcp: ['packages/sdk/webmcp.ts'],
  'script/runtime': ['src/sim/waterfall-script.ts', '@babel/parser', '@babel/types'],
  'audio/module': ['src/sim/audio-module.ts'],
  'audio/render': ['src/sim/audio-render.ts'],
  'audio/eq/mastering-path': ['src/sim/mastering-path.ts', ...sdk('audio/render'), ...sdk('audio/mastering'), ...sdk('audio/mastering-worklet'), ...sdk('audio/module')],
  'audio/eq/moving-path': ['src/sim/moving-path.ts', ...sdk('audio/kernel'), ...sdk('audio/render'), ...sdk('audio/dynamic-eq'), ...sdk('audio/eq/bands'), ...sdk('audio/mastering'), ...sdk('audio/module'), ...sdk('audio/section-fit'), ...sdk('audio/spectral-eq'), ...sdk('audio/fourier')],
  'audio/dynamic-eq': ['src/audio/dynamic-eq.ts', ...sdk('audio/kernel')],
  'audio/mastering-worklet': ['src/audio/mastering-worklet.ts'],
  'audio/mastering': ['src/audio/mastering.ts', ...sdk('audio/decibels'), ...sdk('audio/fourier')],
  'audio/section-fit': ['src/audio/section-fit.ts', ...sdk('audio/mastering')],
  'audio/eq-match': ['src/audio/eq-match.ts', ...sdk('audio/decibels'), ...sdk('audio/mastering')],
  'audio/eq-collision': ['src/audio/eq-collision.ts', ...sdk('audio/decibels')],
  'audio/stereo-stats': ['src/audio/stereo-stats.ts'],
  'audio/spectral-eq': ['src/audio/spectral-eq.ts', ...sdk('audio/fourier')],
  'audio/spectrum': ['src/audio/spectrum.ts', ...sdk('audio/decibels'), ...sdk('audio/fourier')],
  'audio/kernel': ['src/audio/kernel.ts'],
  'audio/fourier': ['src/audio/fourier.ts', ...sdk('audio/kernel')],
  'audio/envelope': ['src/audio/envelope.ts'],
  'audio/decibels': ['src/audio/decibels.ts'],
  dom: ['src/ui/required-element.ts'],
  presets: ['packages/sdk/presets.ts'],
  search: ['packages/sdk/search.ts'],
  sweep: ['packages/sdk/sweep.ts'],
  geometry: ['packages/sdk/geometry.ts'],
  script: ['packages/sdk/script.ts'],
  parameters: ['packages/sdk/parameters.ts', ...sdk('parameters/dials')],
  'parameters/dials': ['src/sim/dials.ts'],
  history: ['packages/sdk/history.ts', ...sdk('history/tree')],
  'history/tree': ['src/sim/history-tree.ts'],
  input: ['packages/sdk/input.ts', ...sdk('input/names', 'input/gamepads', 'input/focus', 'input/pointer', 'input/slider')],
  'input/names': ['src/controls/input-names.ts'],
  'input/gamepads': ['src/controls/gamepads.ts', ...sdk('input/names')],
  'input/focus': ['src/controls/focused-key.ts'],
  'input/pointer': ['src/controls/pointer-hold.ts'],
  'input/slider': ['src/controls/slide-key.ts'],
  controls: ['packages/sdk/controls.ts', ...sdk('controls/range', 'controls/select', 'controls/toggle', 'controls/color', 'controls/duration')],
  'controls/range': ['src/ui/range-field.ts', 'lit', 'lit/directives/live.js'],
  'controls/select': ['src/ui/select-field.ts', 'lit', 'lit/directives/live.js'],
  'controls/toggle': ['src/ui/toggle-button.ts', 'lit'],
  'controls/color': ['src/ui/color-picker.ts', 'lit'],
  'controls/duration': ['src/ui/duration-input.ts', 'lit'],
  'audio/nodes': ['src/sim/audio-nodes.ts', ...sdk('audio/decibels'), ...sdk('audio/envelope'), ...sdk('audio/spectrum'), ...sdk('audio/stereo-stats')],
  'audio/eq': ['packages/sdk/audio/eq.ts', ...sdk('audio/eq/bands', 'audio/eq/plot')],
  'audio/eq/bands': ['src/sim/equalizer.ts', ...sdk('audio/decibels'), ...sdk('audio/eq/graph'), ...sdk('audio/eq/presets'), ...sdk('audio/mastering'), ...sdk('audio/spectral-eq')],
  'audio/eq/graph': ['src/sim/eq-graph.ts', ...sdk('audio/eq/bands'), ...sdk('audio/eq/mastering-path'), ...sdk('audio/eq/moving-path'), ...sdk('audio/mastering'), ...sdk('audio/nodes')],
  'audio/eq/presets': ['src/sim/eq-presets.ts', ...sdk('audio/eq/bands')],
  'audio/eq/plot': ['src/sim/eq-plot.ts'],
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
