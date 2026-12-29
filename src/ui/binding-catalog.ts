import { adjustable, commands, isCommand, label, movement, slider, type Target } from '@waterfallsim/studio/controls/bindings'
import { keyRows, padChannels, sourceLabel } from '@waterfallsim/sdk/input'
import type { BindingState } from '@waterfallsim/studio/controls/profiles'
import { once } from '@waterfallsim/studio/scene/once'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { targetLabel } from '@waterfallsim/studio/ui/input-routing'

/** Use the same disambiguated slider names and custom macro titles as Sens0R. */
export function outputName(target: Target, base?: Settings) {
  const key = slider(target)
  return key && base ? (target[0] === '+' ? 'Increase ' : 'Decrease ') + targetLabel(base, key) : label(target)
}

function find<T extends { id: string; name: string }>(rows: T[], query: string) {
  if (!query.trim()) return rows
  const wanted = query === 'key: ' ? query : query.toLowerCase().trim()
  const terms = wanted.split(/\s+/)
  const exact: T[] = [], matches: T[] = []
  for (const row of rows) {
    const id = row.id.toLowerCase(), name = row.name.toLowerCase()
    if (id === wanted || name === wanted || (/^[+-]/.test(id) && id.slice(1) === wanted)) exact.push(row)
    else if (terms.every(term => id.includes(term) || name.includes(term))) matches.push(row)
  }
  return [...exact, ...matches]
}

export function bindingInputs(state: BindingState, query = '') {
  const ids = new Set([...padChannels(), ...state.channels, ...keyRows.flat().map(key => `key:${key}`), ...Object.keys(state.routes)])
  return find([...ids].map(id => ({ id, name: sourceLabel(id), outputs: state.routes[id]?.length ?? 0 })), query)
}

const targets = once(() => [...Object.keys(commands), ...Object.keys(movement),
  ...Object.keys(controls).filter(adjustable).flatMap(key => [`+${key}`, `-${key}`])] as Target[])

// Rebuilding both directions of every slider on each character in the
// listener is expensive. Only the custom macro labels are scene dependent.
let catalog: { labels: string; rows: { id: Target; name: string; kind: string }[] } | undefined
export function bindingTargets(settings: Settings, query = '') {
  const labels = JSON.stringify(settings.macroMap.map(slot => slot?.label))
  if (catalog?.labels !== labels) {
    const rows = targets().map(id => ({
      id, name: outputName(id, settings), kind: slider(id) ? 'slider' : isCommand(id) ? 'command' : 'motion',
    }))
    catalog = { labels, rows }
  }
  return find(catalog.rows, query)
}
