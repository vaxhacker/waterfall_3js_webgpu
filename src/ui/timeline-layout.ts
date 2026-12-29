import { opens, type EditHistory } from '@waterfallsim/studio/scene/edit-history'

export interface TimelineDot {
  readonly id: number
  /** From 0 at the start of the session to 1 at the newest step. */
  readonly x: number
  readonly lane: number
  readonly at: number
  readonly opens: boolean
  readonly from?: TimelineDot
}
export interface Timeline {
  readonly dots: readonly TimelineDot[]
  readonly lanes: number
}

/** A pause takes more room than a quick step, but an hour away does not push
 * everything else together. */
const room = (ms: number) => 1 + Math.min(5, Math.log2(1 + Math.max(0, ms) / 2000))

/** Where each step goes. The first step made from another stays in its lane.
 * Later ones start a lane, so nothing moves when a version is added. */
export function timeline(history: EditHistory): Timeline {
  const steps = [...history.children().values()].flat().sort((a, b) => a.id - b.id)
  const places = new Map<number, number>([[0, 0]])
  let total = 0, last = history.began
  for (const { id, at } of steps) {
    total += room(at - last)
    places.set(id, total)
    last = at
  }
  const x = (id: number) => (places.get(id) ?? 0) / (total || 1)
  const start: TimelineDot = { id: 0, x: 0, lane: 0, at: history.began, opens: true }
  const dots = new Map([[0, start]])
  const continued = new Set<number>()
  let lanes = 1
  for (const step of steps) {
    const from = dots.get(step.parent) ?? start
    const lane = continued.has(from.id) ? lanes++ : from.lane
    continued.add(from.id)
    dots.set(step.id, { id: step.id, x: x(step.id), lane, at: step.at, opens: opens(step), from })
  }
  return { dots: [...dots.values()], lanes }
}
