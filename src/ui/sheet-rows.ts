import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { describeInput, sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'

/** A step as one line of the sheet. Numbers stay numbers, for sorting. */
export interface SheetRow {
  readonly id: string
  readonly step: number
  readonly time: number
  readonly name: string
  readonly before: string
  readonly after: string
  readonly changes: number
  readonly place: string
  readonly control: string
  readonly input: string
  readonly scene: string
  readonly from: number
  /** `Last` is where an earlier session ended. */
  readonly state: '' | 'Now' | 'Last' | 'Undone' | 'Other version'
}
export type SheetColumn = Exclude<keyof SheetRow, 'id'>

/** Every step on every version that has all the words, and the start. */
export function sheetRows(history: EditHistory, query = '', here: 'Now' | 'Last' = 'Now'): SheetRow[] {
  const { at, tip } = history.line
  const done = new Set(history.trail(at)), ahead = new Set(history.trail(tip))
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const rows: SheetRow[] = words.length ? [] : [{
    id: '0', step: 0, time: history.began, name: 'Session began', before: '', after: '', changes: 0, place: '', control: '', input: '',
    scene: sceneName(history.root), from: 0, state: at ? '' : here,
  }]
  for (const step of [...history.children().values()].flat()) {
    const { name, effect, changes, structure, lead } = stepWords(step)
    const { place = '', control = '' } = step.origin
    const scene = sceneName(step.visit), input = describeInput(step.origin)
    if (words.length) {
      const text = [name, effect, scene, place, control, input, ...[...changes.keys()].map(settingLabel)].join(' ').toLowerCase()
      if (!words.every((word) => text.includes(word))) continue
    }
    rows.push({
      id: String(step.id), step: step.id, time: step.at, name, before: lead?.was ?? '', after: lead?.now ?? '',
      changes: changes.size + structure.length, place, control, input, scene, from: step.parent,
      state: step.id === at ? here : done.has(step.id) ? '' : ahead.has(step.id) ? 'Undone' : 'Other version',
    })
  }
  return rows
}

const order = new Intl.Collator('en', { numeric: true })
export function sortSheet(rows: readonly SheetRow[], column: SheetColumn, down: boolean) {
  const way = down ? -1 : 1
  return [...rows].sort((a, b) => {
    const x = a[column], y = b[column]
    // An empty cell has nothing to compare, so it goes last either way.
    if (x === '' || y === '') return x === y ? b.step - a.step : x === '' ? 1 : -1
    const by = typeof x === 'number' && typeof y === 'number' ? x - y : order.compare(String(x), String(y))
    return by * way || b.step - a.step
  })
}
