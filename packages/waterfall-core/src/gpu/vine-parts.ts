import type { Vector3 } from 'three'
import { pieceWords } from '@waterfallsim/studio/graphics/vine-layouts'

/** The lists of a plant, one after the other in the buffer. `fill` thickens the leaves where there is power to spare. */
export const vineLists = ['wood', 'leaf', 'fill', 'bloom', 'shade'] as const
export type VineList = (typeof vineLists)[number]
/** Marks in the code of a piece: a leaf above roots, and a flower. */
export const crown = 1 << 21,
  blossom = 1 << 22
/** A vine without a clock of its own. It shows while its setting is above its priority. */
export interface Strand {
  priority: number
  prop: boolean
  hang: boolean
}
/** The code of a strand's pieces. The low byte is left for the place along it. */
export const strandCode = ({ priority, prop, hang }: Strand) => {
  const rank = Math.round(priority * 524287)
  return (1 << 31) | ((rank & 255) << 23) | ((rank >> 8) << 10) | (Number(hang) << 9) | (Number(prop) << 8)
}
/** Strands that stand together and thin out together, the ones that stay longest first. */
export interface Clump extends Omit<Strand, 'priority'> {
  first: number
  priorities: number[]
}
export interface Vines {
  data: ArrayBuffer
  /** For each list, the first piece of every plant and then the end. The last plants are strands. */
  spans: Record<VineList, Uint32Array>
  clumps: Clump[]
  /** Middle and radius at full size of every plant with a clock and then of every clump. */
  bounds: Float32Array
}
type Four = readonly [number, number, number, number]

function octahedral({ x, y, z }: Vector3): [number, number] {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1
  const u = x / sum,
    v = y / sum
  return z >= 0 ? [u, v] : [(1 - Math.abs(v)) * (x < 0 ? -1 : 1), (1 - Math.abs(u)) * (y < 0 ? -1 : 1)]
}

/** Collects the pieces of all vines for the graphics card. */
export class VineParts {
  private readonly lists = Object.fromEntries(
    vineLists.map(key => [key, { room: 0, count: 0, words: new Float32Array(0), ends: [0] }]),
  ) as unknown as Record<
    VineList,
    { room: number; count: number; words: Float32Array<ArrayBuffer>; ends: number[] }
  >
  private readonly bounds: number[] = []
  private readonly low = [Infinity, Infinity, Infinity]
  private readonly high = [-Infinity, -Infinity, -Infinity]

  private add(key: VineList, reach: number, at: Vector3) {
    const list = this.lists[key]
    if (list.count === list.room) {
      list.room = Math.max(256, 2 * list.room)
      const words = new Float32Array(list.room * pieceWords)
      words.set(list.words)
      list.words = words
    }
    for (const [i, value] of [at.x, at.y, at.z].entries()) {
      this.low[i] = Math.min(this.low[i]!, value - reach)
      this.high[i] = Math.max(this.high[i]!, value + reach)
    }
    return { words: list.words, at: pieceWords * list.count++ }
  }
  private piece(
    key: VineList,
    a: Vector3,
    aw: number,
    b: Vector3,
    bw: number,
    axes: readonly [Vector3, Vector3],
    look: Four,
    bend: Four,
    code: number,
    reach: number,
  ) {
    const { words, at } = this.add(key, reach, a)
    words.set([a.x, a.y, a.z, aw, b.x, b.y, b.z, bw], at)
    const start = 4 * (at + 8)
    new Int16Array(words.buffer, start, 4).set(axes.flatMap(octahedral).map(v => Math.round(32767 * v)))
    new Uint8Array(words.buffer, start + 8, 8).set(
      [...look, ...bend].map(v => Math.round(255 * Math.min(1, Math.max(0, v)))),
    )
    new Uint32Array(words.buffer, start + 16, 1)[0] = code
  }
  wood(
    a: Vector3,
    b: Vector3,
    ra: number,
    rb: number,
    from: Vector3,
    to: Vector3,
    na: Vector3,
    nb: Vector3,
    look: Four,
    code: number,
  ) {
    const [x, y] = octahedral(na),
      [z, w] = octahedral(nb)
    this.piece(
      'wood',
      a,
      ra,
      b,
      rb,
      [from, to],
      look,
      [0.5 + 0.5 * x, 0.5 + 0.5 * y, 0.5 + 0.5 * z, 0.5 + 0.5 * w],
      code,
      0.2,
    )
  }
  leaf(
    base: Vector3,
    long: number,
    arm: Vector3,
    wide: number,
    tip: Vector3,
    face: Vector3,
    look: Four,
    bend: Four,
    code: number,
    fill: boolean,
  ) {
    this.piece(
      fill ? 'fill' : 'leaf',
      base,
      long,
      arm,
      wide,
      [tip, face.normalize()],
      look,
      bend,
      code,
      2 * (long + arm.length()),
    )
  }
  bloom(base: Vector3, size: number, arm: Vector3, stage: number, face: Vector3, bend: Four, code: number) {
    this.piece(
      'bloom',
      base,
      size,
      arm,
      stage,
      [face, arm],
      [0, 0, bend[0], 0],
      bend,
      code,
      2 * (size + arm.length()),
    )
  }
  shade(corners: readonly Vector3[], code: number) {
    const { words, at } = this.add('shade', 0, corners[0]!)
    for (const [i, { x, y, z }] of corners.entries()) words.set([x, y, z], at + 3 * i)
    new Uint32Array(words.buffer, 4 * (at + 12), 1)[0] = code
  }
  /** One plant is complete. */
  close() {
    const { low, high } = this
    for (const list of Object.values(this.lists)) list.ends.push(list.count)
    this.bounds.push(
      ...low.map((v, i) => (v + high[i]!) / 2),
      Math.hypot(...low.map((v, i) => high[i]! - v)) / 2,
    )
    low.fill(Infinity)
    high.fill(-Infinity)
  }
  /** The strands were the last plants. */
  finish(strands: readonly Strand[]): Vines {
    const { bounds } = this,
      clocked = bounds.length / 4 - strands.length
    const near = new Map<string, number[]>()
    for (const [i, { prop, hang }] of strands.entries()) {
      const key = `${bounds.slice(4 * (clocked + i), 4 * (clocked + i) + 3).map(v => Math.floor(v / 4))} ${prop} ${hang}`
      near.set(key, [...(near.get(key) ?? []), i])
    }
    const order = [...Array(clocked).keys()],
      clumps: Clump[] = [],
      spheres = bounds.slice(0, 4 * clocked)
    for (const list of near.values()) {
      list.sort((a, b) => strands[a]!.priority - strands[b]!.priority)
      const { prop, hang } = strands[list[0]!]!
      clumps.push({ first: order.length, prop, hang, priorities: list.map(i => strands[i]!.priority) })
      order.push(...list.map(i => clocked + i))
      const edge = (axis: number, sign: number) =>
        Math.max(...list.map(i => sign * bounds[4 * (clocked + i) + axis]! + bounds[4 * (clocked + i) + 3]!))
      const low = [0, 1, 2].map(axis => -edge(axis, -1)),
        high = [0, 1, 2].map(axis => edge(axis, 1))
      spheres.push(
        ...low.map((v, k) => (v + high[k]!) / 2),
        Math.hypot(...low.map((v, k) => high[k]! - v)) / 2,
      )
    }
    const total = vineLists.reduce((sum, key) => sum + this.lists[key].count, 0)
    // Copied as whole words, because packed angles are no real floats.
    const data = new Uint32Array(total * pieceWords),
      spans = {} as Record<VineList, Uint32Array>
    let next = 0
    for (const key of vineLists) {
      const { words, ends } = this.lists[key],
        from = new Uint32Array(words.buffer)
      spans[key] = Uint32Array.of(
        next,
        ...order.map(i => {
          data.set(from.subarray(ends[i]! * pieceWords, ends[i + 1]! * pieceWords), next * pieceWords)
          next += ends[i + 1]! - ends[i]!
          return next
        }),
      )
    }
    return { data: data.buffer, spans, clumps, bounds: Float32Array.from(spheres) }
  }
}
