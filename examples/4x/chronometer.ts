import { advance } from '@4xsimulator/sdk/campaign'
import { watch, signals } from '@4xsimulator/sdk/watches'
import { collectNotes, date, type Galaxy } from '@4xsimulator/sdk/model'
export const rates = [1, 3, 8, 24, 120] as const
export const monthLabel = (n: number) =>
  n === 1 ? '1 month' : n % 12 ? n + ' months' : n === 12 ? '1 year' : n / 12 + ' years'

export function deadline(turn: number, year: number, month: number) {
  const at = (year - 1600) * 12 + month - 1
  if (
    !Number.isSafeInteger(at) ||
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    at <= turn ||
    at - turn > 1200
  )
    throw Error('Choose a future month within 100 years.')
  return at - turn
}
export function target(g: Galaxy, id: number, length: number, signal = 0, threshold = 0) {
  if (
    !g.factions[id] ||
    !Number.isInteger(length) ||
    length < 1 ||
    length > 1200 ||
    !signals[signal] ||
    !Number.isSafeInteger(threshold) ||
    g.turn + length >= Number.MAX_SAFE_INTEGER
  )
    throw Error('Check the realm, event and duration.')
  const end = g.turn + length,
    check = watch(g, id, signal, threshold)
  return { id, start: g.turn, end, signal, threshold, check }
}
export type Target = ReturnType<typeof target>

// Playback and scripts inspect every month, even when several months share a frame.
// Collect each turn separately so the galaxy's 100-line rolling log cannot drop
// intermediate events when a long run is sent to Waterfall's Event Viewer.
export function interval(g: Galaxy, months: number, goal?: Target, budget = Infinity) {
  if (!Number.isInteger(months) || months < 1 || months > 1200) throw Error('Run between 1 and 1200 months.')
  const start = g.turn,
    limit = Math.min(start + months, goal?.end ?? Infinity)
  const events: string[] = []
  let reason = ''
  const cutoff = Number.isFinite(budget) ? performance.now() + budget : Infinity
  while (g.turn < limit) {
    collectNotes(g, events, () => advance(g, 1))
    if (goal) {
      reason = goal.check(g) ?? ''
      if (reason) break
      if (g.turn === goal.end) {
        reason = (goal.signal ? 'Time limit reached · ' : 'Reached ') + date(g.turn)
        break
      }
    }
    if (cutoff !== Infinity && performance.now() >= cutoff) break
  }
  return { advanced: g.turn - start, reason, events }
}
