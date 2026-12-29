import type { Parameter } from '@waterfallsim/studio/scene/settings'
import layouts from './config/sliders.json'

export const panelIds = new Set<string>()

// A layout may rearrange the editor's sliders. It must preserve every key
// exactly once and leave switches, pickers and special controls in place.
export function sliderGroups<Id extends keyof typeof layouts, Key extends string, Group extends string>(
  id: Id,
  keys: readonly Key[],
  groups: readonly Group[],
  fixed: readonly Key[] = [],
) {
  panelIds.add(id)
  const layout: Record<string, string[]> = layouts[id]
  const available = new Set<string>(keys)
  for (const key of fixed) available.delete(key)
  const result = {} as Record<Group, readonly (Key & Parameter)[]>
  if (!layout || Object.keys(layout).length !== groups.length)
    throw Error(`Invalid slider groups: ${id}`)
  for (const group of groups) {
    const sliders = layout[group]
    if (!Array.isArray(sliders) || !sliders.length) throw Error(`Missing sliders: ${id}.${group}`)
    for (const key of sliders) {
      if (!available.delete(key)) throw Error(`Unknown or repeated slider: ${id}.${group}.${key}`)
    }
    result[group] = sliders as (Key & Parameter)[]
  }
  if (available.size) throw Error(`Missing sliders in ${id}: ${[...available].join(', ')}`)
  return result
}
