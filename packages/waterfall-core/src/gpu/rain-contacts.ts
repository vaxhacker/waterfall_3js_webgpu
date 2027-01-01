import type { Impact } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'

// A little over half a second of the Cloudburst preset. Keep the newest
// strikes at extreme rates without taking any of the eight object wakes.
const capacity = 128
const lifetime = 0.56

function hasDrops(mode: Impact['weather']) {
  return mode === 'Rain' || mode === 'Sideways rain' || mode === 'Drizzle' || mode === 'Hail'
}

export function rainOnWater(s: Settings) {
  return (
    hasDrops(s.weather) &&
    s.rain > 0 &&
    s.freeze < 94 &&
    ((s.ripple > 0 && s.rippleSize > 0) || s.spray > 0) &&
    shareOf(s, 'Water') > 0
  )
}

/** Fine rings belong to the capillary grid. Keep the actual solver
 * contacts, including their fixed-step times, until their crests fade. */
export class RainContacts {
  private readonly hits: Impact[] = []
  private next = 0
  private rows?: Float32Array
  private buffer?: GPUBuffer

  record(contacts: readonly Impact[]) {
    for (const hit of contacts) {
      if (!hasDrops(hit.weather)) continue
      this.hits[this.next] = hit
      this.next = (this.next + 1) % capacity
    }
  }

  rewind(from?: RainContacts) {
    this.hits.length = 0
    if (from) this.hits.push(...from.hits)
    this.next = from?.next ?? 0
  }

  // Subtract before narrowing to f32. Even a week into a show the drop
  // still lands on the same tick as the solver impulse.
  prepare(device: GPUDevice, time: number) {
    let count = 0
    for (let i = 0; i < this.hits.length; i++) {
      const hit = this.hits[(this.next + capacity - 1 - i) % capacity]
      if (hit?.time === undefined) continue
      const age = time - hit.time
      if (age >= lifetime || age < 0) continue
      this.rows ??= new Float32Array(capacity * 4)
      const data = this.rows
      const at = count++ * 4
      data[at] = hit.x
      data[at + 1] = hit.z
      data[at + 2] = age / lifetime
      // Negative radius distinguishes hard hail from a liquid drop.
      data[at + 3] = hit.radius * (hit.weather === 'Hail' ? -1 : hit.weather === 'Drizzle' ? 0.66 : 1)
    }
    if (count && this.rows) {
      this.buffer ??= device.createBuffer({
        label: 'Rain on the pool',
        size: this.rows.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
      })
      device.queue.writeBuffer(this.buffer, 0, this.rows, 0, count * 4)
    }
    return count
  }

  draw(pass: GPURenderPassEncoder, count: number, fine: boolean) {
    if (!this.buffer || !count) return
    pass.setVertexBuffer(0, this.buffer)
    // Four quads on the displaced surface and up to three thrown beads.
    pass.draw(24 + 6 * (fine ? 3 : 1), count)
  }

  destroy() {
    this.buffer?.destroy()
  }
}
