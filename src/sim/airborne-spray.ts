import { airLoad, dragTravel } from '@waterfallsim/studio/scene/decompression'
import { STEP } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'

interface Packet {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  mass: number
  age: number
}

const square = (n: number) => n * n

/** A small quadrature of the fan in waterSpray, independent of the GPU
 * particle budget. Emit one packet per physics tick. Reuse expired slots. */
export class AirborneSpray {
  private readonly packets: Packet[] = []
  private count = 0

  launch(s: Settings, x: number, z: number, ax: number, az: number, feed: number, speed: number, phase: number) {
    if (!feed || !s.spray || !s.toeLift || !s.sensePlunge) return
    const restitution = 0.098 + 0.284 * square(0.5 + 0.5 * Math.cos(phase * 1.73))
    // The launch cap is sqrt(2 g h) for a ballistic rise of 3.4 m. The shader in
    // falls.wgsl and the peak return reading in equations.ts use the same height.
    const up = Math.min(Math.sqrt(6.8 * s.gravity), speed * restitution * s.toeLift * Math.sqrt(feed))
    const side = Math.cos(phase) * 0.44 * up * s.toeReach
    const forward = (Math.sin(phase) + 0.64) * 0.44 * up * s.toeReach
    this.packets[this.count] ??= { x, z, y: 0, vx: 0, vy: 0, vz: 0, age: 0, mass: 0 }
    const p = this.packets[this.count++]!
    p.x = x
    p.z = z
    p.age = p.y = 0
    p.vx = ax * side - az * forward
    p.vy = up
    p.vz = az * side + ax * forward
    p.mass = feed * STEP
  }

  // Integrate dv/dt = −gravity − drag * (v − wind). The same exposure
  // kernel handles a ballistic drop at zero drag without cancellation.
  sample(s: Settings, pickup: (s: Settings, x: number, z: number) => number) {
    if (!s.spray || s.freeze === 100 || !s.fallDirection) this.count = 0
    if (!this.count) return 0
    const beta = airLoad(s) * s.jetDrag * (0.7 + 2.3 * s.sprayGrain)
    const attenuation = Math.exp(-beta * STEP)
    const travel = dragTravel(beta, STEP)
    // travel integrates the decaying velocity once, in seconds. Gravity needs its
    // second integral, in seconds squared. As drag vanishes, STEP - travel loses
    // precision and the integral tends to STEP² / 2.
    const fall = beta > 1e-6 ? (STEP - travel) / beta : square(STEP) / 2
    let power = 0
    for (let i = this.count - 1; i >= 0; i--) {
      const p = this.packets[i]!
      p.age += STEP
      p.y += p.vy * travel - s.gravity * fall
      // Eight seconds covers the longest launch at minimum gravity.
      // Bound the history even through arbitrary gravity automation.
      if (p.y <= 0 || p.age > 8) {
        this.packets[i] = this.packets[--this.count]!
        this.packets[this.count] = p
        continue
      }
      p.x += p.vx * travel + s.wind * (STEP - travel)
      p.z += p.vz * travel
      p.vx = s.wind + (p.vx - s.wind) * attenuation
      p.vz *= attenuation
      p.vy = p.vy * attenuation - s.gravity * travel
      const speed2 = square(p.vx - s.wind) + square(p.vy) + square(p.vz)
      const exposed = Math.min(1, p.y / 0.085)
      power += p.mass * square(pickup(s, p.x, p.z)) * exposed * (0.54 + 0.32 * speed2)
    }
    return power
  }
}
