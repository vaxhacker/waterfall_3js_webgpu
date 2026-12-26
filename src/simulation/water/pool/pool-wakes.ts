/**
 * The rings that spread on the pool from the latest eight things that touched
 * it. The river above the lip has its own, see `RiverWakes` in channel.ts.
 */
import type { Vector3 } from 'three'
import { capped, number, record, within } from '../../scenes/sharing/checks'
import type { Settings } from '../../settings/settings'
import type { SavedPart } from '../../core/state-part'

const count = 8
/** Numbers for each ring: x, z, the time it began and its size. */
const stride = 4

interface SavedWakes {
  /** The ring that the next one replaces. */
  cursor: number
  rings: number[]
}

export class PoolWakes implements SavedPart<SavedWakes> {
  /** All rings in a row, as the shaders read them. A size of 0 is no ring. */
  readonly rings = new Float32Array(count * stride)
  private next = 0

  add(p: Vector3, time: number, size: number) {
    this.rings.set([p.x, p.z, time, size], stride * this.next)
    this.next = (this.next + 1) % count
  }

  clear() {
    this.rings.fill(0)
    this.next = 0
  }

  copy(from: PoolWakes) {
    this.rings.set(from.rings)
    this.next = from.next
  }

  /** A ring keeps its age when the clock of the scene is saved at its limit. */
  snapshot(_s: Settings, time: number) {
    if (!this.rings.some((x) => x !== 0)) return
    const late = time - capped(time)
    const rings = Array.from(this.rings, (x, i) =>
      late && i % stride === 2 ? within(x - late, 1e6) : x,
    )
    return { cursor: this.next, rings }
  }

  read(value: unknown) {
    if (value == null) return
    const { cursor, rings } = record(value)
    const next = number(cursor, 0, count - 1)
    if (!Number.isInteger(next) || !Array.isArray(rings) || rings.length !== count * stride)
      throw Error('Invalid wake history')
    return {
      cursor: next,
      rings: rings.map((x, i) => (i % stride === 3 ? number(x, 0, 100) : number(x))),
    }
  }

  restore(saved?: SavedWakes) {
    this.clear()
    if (!saved) return
    this.rings.set(saved.rings)
    this.next = saved.cursor
  }
}
