import { riverFlow } from '../../../simulation/water/discharge'
import { fallsHalf, lip, type PoolFlow, threadScatter } from '../../../simulation/water/pool/pool-flow'
import type { Settings } from '../../../simulation/settings/settings'

/** What a picture of the pool shows: metres at its upper left corner, and pixels to a metre. */
export interface PoolView { left: number, top: number, scale: number }
export interface Box { width: number, height: number }

/** Points in a line, from its head to its tail. */
export const linePoints = 10
export const lineRoom = 1500
/** Threads of the falls, seen from above. */
export const threadRoom = 64
/** For each point: its place in pixels, how wide the line is there, and how
 * fast the water, from 0 to 1. Threads of the falls have 2 there. */
export const pointStride = 4
export const lineStride = pointStride * linePoints
type Velocity = PoolFlow['velocity']
/** Where the river comes from, just above the lip. */
const upstream = lip.z - .1
/** How a line thins out from its head to its tail. */
const tapers = Array.from({ length: linePoints }, (_, n) => Math.sqrt(1 - n / (linePoints - 1)))

/** 0 in still water, 1 in the fastest. Half of it at a brisk walk. */
export const pace = (speed: number) => speed / (speed + 1.2)
/** Pixels across a line where the water is this fast. */
export const lineWidth = (speed: number) => 1.1 + 3.3 * pace(speed)
/** Pixels from head to tail. Still water leaves a dot. */
export const lineLength = (speed: number) => 118 * Math.sqrt(speed / (speed + 1.1)) * (speed / (speed + .012))

/** Lines on the water. Each has a head that drifts with the current, and a
 * tail that follows the current back from it, so the picture is true at every
 * moment, also while someone moves the whirlpool. */
export class FlowLines {
  readonly points = new Float32Array(lineStride * (lineRoom + threadRoom))
  /** The lines in `points`. */
  count = 0
  private readonly x = new Float32Array(lineRoom)
  private readonly z = new Float32Array(lineRoom)
  private readonly age = new Float32Array(lineRoom)
  private readonly life = new Float32Array(lineRoom)
  private filled = 0
  private sown = 0

  /** The next place in a sequence that fills the picture evenly. */
  private sow(i: number, { left, top, scale }: PoolView, { width, height }: Box, spread: boolean) {
    const edge = 40
    let n = 0, down = -Infinity
    // Above the lip there are none, so none begins there.
    for (let tries = 0; down < upstream && tries < 20; tries++) {
      n = ++this.sown
      down = top + ((n * .5698402910) % 1 * (height + 2 * edge) - edge) / scale
    }
    this.x[i] = left + ((n * .7548776662) % 1 * (width + 2 * edge) - edge) / scale
    this.z[i] = down
    this.life[i] = 2.4 + 3.4 * (n * .6180339887 % 1)
    this.age[i] = spread ? this.life[i]! * (n * .3247179572 % 1) : 0
  }
  /** Moves the heads on without drawing them, for a picture that comes late. */
  drift(velocity: Velocity, seconds: number) {
    const { x, z, age } = this
    for (let i = 0; i < this.filled; i++) {
      const { vx, vz } = velocity(x[i]!, z[i]!)
      x[i]! += vx * seconds
      z[i]! += vz * seconds
      age[i]! += seconds
    }
  }
  /** Moves the heads on by some seconds and draws every line again. */
  trace(velocity: Velocity, view: PoolView, box: Box, seconds: number) {
    const { x, z, age, life, points } = this, { left, top, scale } = view, { width, height } = box
    const wanted = Math.min(lineRoom, Math.round(width * height / 370)), edge = 60
    for (; this.filled < wanted; this.filled++) this.sow(this.filled, view, box, true)
    this.filled = this.count = wanted
    for (let i = 0; i < wanted; i++) {
      const across = (x[i]! - left) * scale, down = (z[i]! - top) * scale, behind = z[i]! < upstream
      age[i]! += seconds
      if (age[i]! >= life[i]! || across < -edge || down < -edge || across > width + edge || down > height + edge || behind) this.sow(i, view, box, behind || !seconds)
      let px = x[i]!, pz = z[i]!, { vx, vz } = velocity(px, pz), speed = Math.sqrt(vx * vx + vz * vz)
      const shown = Math.min(1, age[i]! / .45, (life[i]! - age[i]!) / .7)
      const step = lineLength(speed) * (.35 + .65 * shown) / scale / (linePoints - 1)
      px += vx * seconds
      pz += vz * seconds
      x[i] = px
      z[i] = pz
      // The last two directions together keep a line on its circle.
      let ux = 0, uz = 0
      for (let n = 0, at = lineStride * i; n < linePoints; n++, at += pointStride) {
        points[at] = (px - left) * scale
        points[at + 1] = (pz - top) * scale
        points[at + 2] = lineWidth(speed) * shown * tapers[n]!
        points[at + 3] = pace(speed)
        if (n === linePoints - 1) break
        const dx = vx / (speed + 1e-9), dz = vz / (speed + 1e-9)
        px -= step * (n ? 1.5 * dx - .5 * ux : dx)
        pz -= step * (n ? 1.5 * dz - .5 * uz : dz)
        ux = dx
        uz = dz
        ;({ vx, vz } = velocity(px, pz))
        speed = Math.sqrt(vx * vx + vz * vz)
      }
    }
  }
  /** Adds the threads of the falls between the lip and the pool. */
  thread(s: Settings, { land }: PoolFlow, { left, top, scale }: PoolView, time: number) {
    const half = fallsHalf(s), scatter = threadScatter(s), flow = Number(riverFlow(s) > 0)
    for (let i = 0; i < threadRoom * flow; i++) {
      const u = (i + .5) / threadRoom * 2 - 1, foot = land(u / 2), wide = 2.4 + 1.8 * noise(i * 7.3, 5)
      for (let n = 0, at = lineStride * (this.count + i); n < linePoints; n++, at += pointStride) {
        const fall = 1 - n / (linePoints - 1), passed = 1.67 * (time - .8 * fall)
        const swing = threadNoise(8 * u * half(0), 2.4 * passed)
        const x = lip.x + u * half(0) + fall * (foot.x - lip.x - u * half(0)) + scatter.across(fall) * swing
        const z = lip.z + fall * (foot.z - lip.z) + scatter.down(fall) * swing
        this.points[at] = (x - left) * scale
        this.points[at + 1] = (z - top) * scale
        this.points[at + 2] = wide * (.65 + .35 * noise(i * 3.1, 9 * passed))
        this.points[at + 3] = 2
      }
    }
    this.count += threadRoom * flow
  }
}

const grain = (x: number, y: number) => {
  const a = Math.sin(127.1 * x + 311.7 * y) * 43758.5453
  return a - Math.floor(a)
}
const ease = (t: number) => t * t * (3 - 2 * t)
/** Smooth noise from 0 to 1. */
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j)
  const upper = grain(i, j) + u * (grain(i + 1, j) - grain(i, j)), lower = grain(i, j + 1) + u * (grain(i + 1, j + 1) - grain(i, j + 1))
  return upper + v * (lower - upper)
}
const threadNoise = (x: number, y: number) => .57 * noise(x, y) + .28 * noise(2.03 * x + 9, 2.03 * y) + .15 * noise(4.1 * x, 4.1 * y + 5) - .5
