import { opens, type EditHistory, type Step } from '../sim/edit-history'
import { settingLabel } from './catalog'
import { amount, sceneName, stepWords } from './step-words'

export interface HistoryRow {
  /** A step, 0 for the start, or `from-` and a step for the steps that part there. */
  readonly id: string
  readonly name: string
  readonly effect: string
  readonly at: number
  /** 0 for the version on screen. Each version inside another steps in. */
  readonly level: number
  /** Opened a scene. */
  readonly opens?: boolean
  readonly state?: 'now' | 'undone'
  /** The newest and the oldest step of a version. */
  readonly tip?: boolean
  readonly joins?: boolean
  /** Other steps made from the row below, and whether they are shown. */
  readonly fork?: 'open' | 'closed'
}

const start = (history: EditHistory): HistoryRow =>
  ({ id: '0', name: sceneName(history.root), effect: 'Session began', at: history.began, level: 0, opens: true })
const row = (step: Step, level: number): HistoryRow => {
  const { name, effect } = stepWords(step)
  return { id: String(step.id), name, effect, at: step.at, level, opens: opens(step) }
}

/** The version on screen from its newest step down to the start. Where others
 * part from it, one row stands for them until it is opened. */
export function historyRows(history: EditHistory, open: ReadonlySet<string>): HistoryRow[] {
  const next = history.children()
  const { at, tip } = history.line
  const rows: HistoryRow[] = []
  const count = (step: Step): number => (next.get(step.id) ?? []).reduce((sum, child) => sum + count(child), 1)
  const others = (from: number, along: number | undefined, level: number) => {
    const left = (next.get(from) ?? []).filter(({ id }) => id !== along).reverse()
    if (!left.length) return
    const id = `from-${from}`
    const shown = open.has(id)
    const steps = left.reduce((sum, step) => sum + count(step), 0)
    rows.push({
      id, name: `${amount(steps, 'other step')} from here`, effect: '', at: Math.max(...left.map((step) => history.step(history.newest(step.id, next))?.at ?? 0)),
      level, fork: shown ? 'open' : 'closed',
    })
    if (shown) for (const step of left) version(history.newest(step.id, next), step.id, level + 1)
  }
  /** One version, from its end down to where it parted. */
  const version = (end: number, first: number, level: number) => {
    let along: number | undefined
    for (let step = history.step(end); step; step = history.step(step.parent)) {
      others(step.id, along, level)
      rows.push({
        ...row(step, level), tip: along === undefined, joins: step.id === first,
        ...(level ? {} : step.id === at ? { state: 'now' } : step.id > at && !history.trail(at).includes(step.id) ? { state: 'undone' } : {}),
      })
      along = step.id
      if (step.id === first) return
    }
    others(0, along, level)
    rows.push({ ...start(history), tip: along === undefined, ...(at === 0 ? { state: 'now' } : {}) })
  }
  version(tip, -1, 0)
  return rows
}

/** Every step on any version that has all the words, newest first. */
export function findSteps(history: EditHistory, query: string): HistoryRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return [...history.children().values()].flat()
    .filter((step) => {
      const { name, effect, changes } = stepWords(step)
      const text = [name, effect, sceneName(step.visit), step.origin.place, step.origin.input, ...[...changes.keys()].map(settingLabel)]
        .join(' ').toLowerCase()
      return words.every((word) => text.includes(word))
    })
    .sort((a, b) => b.id - a.id)
    .map((step) => ({ ...row(step, 0), ...(step.id === history.line.at ? { state: 'now' as const } : {}) }))
}
