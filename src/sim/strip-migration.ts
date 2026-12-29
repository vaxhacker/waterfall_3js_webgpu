import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import { deviceKeys } from '@waterfallsim/studio/scene/insert-design'
import { maxMacroTargets } from '@waterfallsim/studio/scene/macros'
import { resetStrip } from '@waterfallsim/studio/scene/mixer'
import { mixerBuses, splitStrips } from '@waterfallsim/studio/scene/strip-catalog'

type Saved = Record<string, unknown>
const record = (x: unknown): x is Saved => !!x && typeof x === 'object' && !Array.isArray(x)
const has = (table: unknown, key: string) => record(table) && Object.hasOwn(table, key)

// Use the same parameter lists as the editor and DSP. The eight historical
// EQ destinations occur in both the fader bank and the insert bindings.
const split = mixerBuses.flatMap(({ id, sources }) => {
  const parent = splitStrips[id]
  if (!parent) return []
  const keys = new Set([
    ...Object.keys(resetStrip(parent)), ...Object.values(analogKeys(parent)), ...Object.values(deviceKeys(parent)),
  ])
  const ports = new Map(Array.from(keys, key => [key, key.replace(parent, id)] as const))
  return [{ id, parent, sources, ports }]
})

function mappedKeys(map: unknown) {
  const keys = new Set<string>()
  if (Array.isArray(map)) for (const row of map) {
    if (!record(row) || !Array.isArray(row.targets)) continue
    for (const target of row.targets)
      if (record(target) && typeof target.key === 'string') keys.add(target.key)
  }
  return keys
}

/** Expand pre-split settings once, after restoring the preset and historical
 * room sends. Only mutate the fresh settings shell. Never edit caller-owned
 * tables or turn malformed rows into valid input for the scene validators. */
export function inheritStrips(settings: Saved, supplied: Saved) {
  // Full files and JSON tour cues already store every new strip explicitly.
  if (split.every(({ id }) => Object.hasOwn(supplied, 'audioMix' + id + 'Dry'))) return
  const mapped = mappedKeys(settings.macroMap)
  const active = split.filter(({ sources }) => sources.some(key => {
    const level = settings[key]
    return (typeof level === 'number' && level > 0) || has(settings.routes, key) || mapped.has(key)
  }))
  // An unplayed voice must not start a spare reverb or tape processor.
  if (!active.length) return
  for (const { id, ports } of active) {
    if (id === 'Scripture' && !Object.hasOwn(supplied, 'audioScriptureCollection')) settings.audioScriptureCollection = 0
    for (const [from, to] of ports)
      if (!Object.hasOwn(supplied, to)) settings[to] = settings[from]
  }

  for (const key of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes', 'effectChains']) {
    const source = settings[key]
    if (!record(source)) continue
    const result = { ...source }
    function copy(from: string, to: string) {
      if (has(supplied[key], to)) return
      if (Object.hasOwn(result, from)) result[to] = structuredClone(result[from])
      else delete result[to]
    }
    for (const { id, parent, ports } of active) {
      if (key === 'effectChains') copy(parent, id)
      else for (const [from, to] of ports) copy(from, to)
    }
    settings[key] = result
  }

  // Keep every existing assignment, including explicit child overrides.
  // Append mirrors only in free slots so even a full macro remains loadable.
  if (mapped.size && Array.isArray(settings.macroMap)) settings.macroMap = settings.macroMap.map(row => {
    if (!record(row) || !Array.isArray(row.targets)) return row
    const targets = [...row.targets]
    for (const item of row.targets) {
      if (!record(item) || typeof item.key !== 'string') continue
      for (const { ports } of active) {
        const key = ports.get(item.key)
        if (key && !mapped.has(key) && targets.length < maxMacroTargets) targets.push({ ...item, key })
      }
    }
    return { ...row, targets }
  })
}
