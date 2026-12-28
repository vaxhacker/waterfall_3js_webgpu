import { dirname, relative } from 'node:path/posix'

const entries = {
  dom: { modules: ['src/ui/required-element.ts'], external: [] },
  parameters: { modules: ['src/sim/dials.ts'], external: [] },
  history: { modules: ['src/sim/history-tree.ts'], external: [] },
  input: {
    modules: ['src/controls/input-names.ts', 'src/controls/focused-key.ts', 'src/controls/gamepads.ts'],
    external: [],
  },
  controls: {
    modules: [
      'src/ui/range-field.ts',
      'src/ui/select-field.ts',
      'src/ui/toggle-button.ts',
      'src/ui/duration-input.ts',
    ],
    external: ['lit'],
  },
  'audio/nodes': { modules: ['src/sim/audio-nodes.ts'], external: [] },
  'audio/eq': {
    modules: [
      'src/sim/equalizer.ts',
      'src/sim/eq-graph.ts',
      'src/sim/eq-plot.ts',
      'src/sim/eq-presets.ts',
    ],
    external: ['@waterfallsim/sdk/audio/nodes'],
  },
}

// Each SDK entry is built alone. Inspect inputs before tree shaking, including
// modules whose exports contribute zero bytes to the finished bundle.
export function checkEntry(entry, { inputs, outputs }) {
  if (!Object.hasOwn(entries, entry)) throw Error(`Unknown SDK entry ${entry}`)
  const root = `packages/sdk/${entry}.ts`
  const policy = entries[entry]
  const files = Object.keys(inputs).sort()
  const bundle = Object.keys(outputs).find(name => outputs[name].entryPoint === root)
  if (!files.includes(root) || !bundle) throw Error(`Missing SDK entry ${root}`)

  const direct = new Set()
  const external = new Set()
  const lazy = []
  const allowed = new Set([root, ...policy.modules])
  for (const from of files) {
    if (!allowed.has(from)) continue
    for (const { path: to, kind, external: peer } of inputs[from].imports) {
      const permitted = peer ? policy.external.includes(to) : allowed.has(to) && Object.hasOwn(inputs, to)
      if (!permitted) throw Error(`SDK ${entry} forbids ${kind} from ${from} to ${to}`)
      if (peer) external.add(to)
      else if (from === root && to !== root) direct.add(to)
      if (kind === 'dynamic-import') lazy.push({ from, to })
    }
  }
  // Also reject inputs without an edge from a permitted module.
  for (const file of files) if (!allowed.has(file)) throw Error(`SDK ${entry} forbids input ${file}`)

  const assets = Object.fromEntries(Object.keys(outputs).sort().map(name =>
    [relative(dirname(bundle), name), outputs[name].bytes],
  ))
  return {
    direct: [...direct].sort(),
    transitive: files.filter(name => name !== root && !direct.has(name)),
    lazy,
    external: [...external].sort(),
    assets,
    bytes: Object.values(assets).reduce((sum, size) => sum + size, 0),
  }
}

// Core files belong to the small SDK even while their sources live in src/.
// Studio and the product are both consumers and cannot reach around its exports.
const owners = new Map(Object.entries(entries).flatMap(([entry, policy]) =>
  [`packages/sdk/${entry}.ts`, ...policy.modules].map(file => [file, '@waterfallsim/sdk/' + entry])))

export function coreOwner(path) {
  return owners.get(path)
}

// Include type-only imports in the same policy as the runtime bundle.
export function coreAllows(owner, target) {
  const policy = entries[owner.slice('@waterfallsim/sdk/'.length)]
  return policy.external.includes(target) || coreOwner(target) === owner
}
