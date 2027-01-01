import type { Spot } from '@waterfallsim/studio/ui/spheres-layout'

/** Which way a name leans from its stop. */
export type Lean = 'left' | 'right' | 'below-left' | 'below-right' | 'above-left' | 'above-right'
export interface Seat { x: number; y: number; lean: Lean; way: 1 | -1 }
export interface Card { width: number; height: number }
interface Box { x: number; y: number; width: number; height: number }
export interface Room { left: number; right: number; bottom: number; inset: number; gap: number }

const slant = Math.SQRT1_2
const around = [[-slant, slant], [slant, slant], [slant, -slant], [-slant, -slant], [-1, 0], [1, 0], [0, 1]] as const
const leans: readonly Lean[] = ['left', 'right', 'below-left', 'below-right', 'above-left', 'above-right']
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** The box of a name beside its stop. The style places it the same way. */
export function cardAt(x: number, y: number, lean: Lean, { width, height }: Card): Box {
  if (lean === 'left' || lean === 'right') return { x: lean === 'left' ? x - 22 - width : x + 22, y: y - height / 2, width, height }
  return { x: lean.endsWith('left') ? x + 10 - width : x - 10, y: lean.startsWith('below') ? y + 20 : y - 20 - height, width, height }
}

/** Finds each stop a place around the middle orb where it and its name cover
 * as little liquid as they can. A seat is kept until another is clearly
 * better, so the stops do not wander while the orbs drift. */
export class StopSeats {
  private readonly kept = new Map<string, number>()

  /** `top` keeps a stop above the orb. `run` moves one outward along a rule. */
  seat(name: string, orb: Spot, orbs: readonly Spot[], taken: Box[], room: Room, card: Card | undefined, options: { top?: boolean; run?: number; hold?: boolean }): Seat {
    const { top = false, run = 0, hold = false } = options, sides = top ? [[0, -1] as const] : around
    const at = (n: number): Seat => {
      const [ux, uy] = sides[Math.floor(n / leans.length)]!, way = ux < 0 ? -1 : 1
      return {
        x: clamp(orb.x + ux * (orb.r + room.gap) + way * run, room.left + room.inset, room.right - room.inset),
        y: clamp(orb.y + uy * (orb.h + room.gap), room.inset + 14, room.bottom - room.inset),
        lean: leans[n % leans.length]!, way,
      }
    }
    const cost = (n: number) => {
      const { x, y, lean } = at(n)
      let sum = n * .01
      const look = (px: number, py: number, weight: number) => {
        if (px < room.left || px > room.right || py < 0 || py > room.bottom) sum += 12 * weight
        if (taken.some(box => px > box.x - 6 && px < box.x + box.width + 6 && py > box.y - 6 && py < box.y + box.height + 6)) sum += 4 * weight
        if (orbs.some(({ x: cx, y: cy, r, h }) => ((px - cx) / r) ** 2 + ((py - cy) / h) ** 2 < 1)) sum += weight
      }
      for (const dx of [-9, 9]) for (const dy of [-9, 9]) look(x + dx, y + dy, 2)
      if (card) {
        const box = cardAt(x, y, lean, card)
        for (let i = 0; i <= 5; i++) for (let j = 0; j <= 2; j++) look(box.x + box.width * i / 5, box.y + box.height * j / 2, 1)
      }
      return sum
    }
    let best = this.kept.get(name) ?? -1
    if (!hold || best < 0) {
      let least = best < 0 ? Infinity : cost(best) - 4
      for (let n = 0; n < sides.length * leans.length; n++) {
        const price = cost(n)
        if (price < least) { least = price; best = n }
      }
      this.kept.set(name, best)
    }
    const seat = at(best)
    taken.push({ x: seat.x - 12, y: seat.y - 12, width: 24, height: 24 })
    if (card) taken.push(cardAt(seat.x, seat.y, seat.lean, card))
    return seat
  }
}
