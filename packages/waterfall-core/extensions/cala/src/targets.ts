import { trace, portName, ports, type Channel } from '@calastudio/sdk/flow'
import { index, side } from '@calastudio/sdk/grid'

type Visit = (route: Channel, picks: readonly number[]) => boolean
/**
 * A half-turn moves the ornament and leaves the connections unchanged.
 * For a shortest path, each position can therefore change at most once.
 * Visit subsets in increasing size, with no duplicates or reordered moves.
 */
function visitRoutes(turns: readonly number[], inlet: number, depth: number, visit: Visit) {
  if (!Number.isInteger(depth) || depth < 0 || depth > 3) throw RangeError('Choose zero to three turns.')
  const current = turns.slice()
  const picks: number[] = []
  function search(first: number, left: number): boolean {
    if (left === 0) return visit(trace(current, inlet), picks)
    for (let i = first; i <= side * side - left; i++) {
      const old = current[i]!
      current[i] = (old + 1) % 4
      picks.push(i)
      const stop = search(i + 1, left - 1)
      picks.pop()
      current[i] = old
      if (stop) return true
    }
    return false
  }
  for (let n = 0; n <= depth; n++) if (search(0, n)) break
}

export function routeHint(
  turns: readonly number[],
  inlet: number,
  outlet: number,
  depth = 3,
): number[] | undefined {
  index(outlet, ports.length)
  let hint: number[] | undefined
  visitRoutes(turns, inlet, depth, ({ outlet: found }, picks) => {
    if (found !== outlet) return false
    hint = [...picks]
    return true
  })
  return hint
}

export interface Target {
  readonly inlet: number
  readonly outlet: number
  readonly name: string
  readonly start: readonly number[]
  readonly moves: number
  readonly origin: number
}

/** Pick a reachable challenge without modifying the board. Prefer the requested
 * distance, then a different exit from the previous round, then a longer channel.
 * If a board has no new outlet at that depth the returned goal can be easier. */
export function newTarget(
  turns: readonly number[],
  inlet: number,
  depth = 1,
  previous?: number,
): Target | undefined {
  const origin = trace(turns, inlet).outlet
  const available = new Map<number, { moves: number; bends: number }>()
  visitRoutes(turns, inlet, depth, ({ outlet, bends }, picks) => {
    const best = available.get(outlet)
    if (outlet !== origin && (!best || (best.moves === picks.length && best.bends < bends.length))) {
      available.set(outlet, { moves: picks.length, bends: bends.length })
    }
    return false
  })
  const ordered = [...available.entries()].sort(
    ([u, a], [v, b]) =>
      b.moves - a.moves ||
      Number(u === previous) - Number(v === previous) ||
      Math.min(b.bends, 52) - Math.min(a.bends, 52),
  )
  const candidate = ordered[0]
  if (!candidate) return
  const [outlet, { moves }] = candidate
  return Object.freeze({
    inlet,
    outlet,
    name: portName(outlet),
    start: Object.freeze([...turns]),
    moves,
    origin,
  })
}
