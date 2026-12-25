import type { PerspectiveCamera } from 'three'
import { envelope } from './cascade'
import { sheetWind } from './decompression'
import { riverFlow } from './discharge'
import type { Simulation } from './dynamics'
import { fallTime, jetReach, LIP } from './nappe'
import type { RockContact } from './rock-contact'
import { slides } from './rock-slide'
import type { Settings } from './settings'

/** The simulation supplies recent contacts in chronological order, when available. */
type Landing = Readonly<{ time: number; x: number; z: number; radius: number; strength: number; across: number }>
type Pool = Pick<Simulation, 'rings' | 'time' | 'transit'> & { readonly surgeLandings?: readonly Landing[] }
type Ear = Pick<PerspectiveCamera, 'position' | 'matrixWorld'>
type Rocks = Pick<RockContact, 'lanes' | 'runs'>
const unit = (n: number) => Math.min(1, Math.max(0, n))

/** Project world metres onto the listener's right axis, including camera roll.
 * Nearby sources have some width, even if the ear crosses through them. */
export function atEar(ear: Ear, x: number, z: number, width: number, y = 0) {
  const { position, matrixWorld: { elements: right } } = ear
  const dx = x - position.x, dy = y - position.y, dz = z - position.z
  const distance = Math.hypot(dx, dy, dz)
  const side = dx * right[0] + dy * right[1] + dz * right[2]
  return { pan: .87 * Math.tanh(1.8 * side / Math.hypot(distance, Math.max(.2, width))), distance }
}

/** Reuse the two contact fields that fed this picture. The secondary outlets
 * have a smaller share than the main sheet. A placed boulder catches water in
 * proportion to Rock spray, while the banks always interrupt the flow. */
function stoneShare(s: Settings, rocks?: Rocks, springs?: ArrayLike<number>) {
  if (s.fallDirection <= 0) return 0
  let wet = 0
  if (rocks) {
    const { lanes, runs } = rocks
    for (let k = 0; k < lanes.length; k += 4)
      wet += lanes[k + 1]! * (runs[k + 3] ? unit(s.rockSpray) : 1)
    wet *= 4 / lanes.length
  }
  if (springs) for (let k = 2; k < springs.length; k += 4) wet += .11 * springs[k]!
  if (slides(s)) wet += .28 + .52 * s.slideLedge * unit((s.slideSteps - 1) / 3)
  return unit(wet)
}

/** One frame of the acoustic scene. Only the caller knows which stage drew
 * the picture. No GPU readback or second rock intersection pass. */
export function waterListener(s: Settings, sim: Pool, ear: Ear, rocks?: Rocks, springs?: ArrayLike<number>) {
  if (!s.audioResponse || !(s.audioRoar || s.audioSpray)) return
  const { transit } = sim
  // Flow already in flight reaches the pool later than a tap at the rim.
  const delayed = transit.discharge(0) ?? riverFlow(s)
  const pressure = delayed * envelope(transit.seconds - fallTime(s) * transit.stretch, s)
  const flow = Math.sqrt(unit(pressure / 24))
  const height = unit(Math.log2(Math.max(LIP, s.realHeight) / LIP) / 6)
  const depth = s.hardFloor ? 0 : unit((s.depth - .8) / 6.2)
  const stone = stoneShare(s, rocks, springs)
  const x = -.53 + .38 * sheetWind(s)
  const z = -3.14 + jetReach(s) * (1.48 + .75 * Math.sqrt(pressure / 10.5))
  const pan = atEar(ear, x, z, 2 * s.lip).pan
  return { sim, ear, pan, flow, height, depth, stone }
}
export type WaterListener = NonNullable<ReturnType<typeof waterListener>>

export type Contact = { time: number; x: number; z: number; radius: number; strength: number; surge: boolean }

/** A deck reads its own recent history without consuming it. Rings survive the
 * renderer draining the wave queue. A stone skip makes one ring, even when it
 * excites several wave cells. Ignore old saves, seeks and the history already
 * present when a deck first opens. */
export class WaterContacts {
  private pool: Pool | undefined
  private previous = new Float32Array(0)
  private last: Landing | undefined
  private time = 0

  reset() {
    this.pool = undefined
    this.last = undefined
  }

  sample(sim: Pool, hear: (hit: Contact) => void) {
    const { rings, time, surgeLandings } = sim
    const fresh = this.pool !== sim || time < this.time
    this.pool = sim
    this.time = time
    if (rings.length !== this.previous.length) this.previous = new Float32Array(rings.length)
    const recent = (when: number) => time - when >= -.0001 && time - when < .24
    if (!fresh) {
      // Keep the strongest arrival of each kind within one display frame.
      let best = -1
      for (let k = 0; k < rings.length; k += 4) {
        if (!rings[k + 3] || !recent(rings[k + 2]!)) continue
        if (this.previous[k + 2] === rings[k + 2] && this.previous[k + 3] === rings[k + 3] &&
            this.previous[k] === rings[k] && this.previous[k + 1] === rings[k + 1]) continue
        if (best < 0 || rings[k + 3]! > rings[best + 3]!) best = k
      }
      let landing: Landing | undefined
      if (surgeLandings) for (let i = surgeLandings.length - 1; i >= 0; i--) {
        const h = surgeLandings[i]!
        if (h === this.last || time - h.time >= .24) break
        if (recent(h.time) && h.strength > (landing?.strength ?? 0)) landing = h
      }
      if (landing) hear({ ...landing, surge: true })
      if (best >= 0) {
        const strength = unit(rings[best + 3]!)
        hear({ x: rings[best]!, z: rings[best + 1]!, time: rings[best + 2]!, strength, radius: .35 * strength, surge: false })
      }
    }
    this.last = surgeLandings?.at(-1)
    this.previous.set(rings)
  }
}
