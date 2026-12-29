import type { Rainstick } from '@waterfallsim/studio/scene/rainmaker-design'

export const pinColumns = 23
export const pinX = (column: number) => (column + 5) / 32
export const pinY = (row: number) => 0.06 + 0.11 * row
export type Bead = [number, number]
type Contact = (fraction: number, x: number, speed: number, cap: boolean) => void

/** Rolling motion along the stick, with lateral paths through the staggered
 * pins. Eight rows of stops approximate a sloping heap at each cap. A bead
 * loses momentum once per crossing, at the same instant it excites the shell. */
export class RainBed {
  private seed = 7531
  private readonly positions = new Float64Array(128)
  private readonly speeds = new Float64Array(128)
  private readonly mobility = new Float64Array(128)
  private phase = 0
  readonly lights = new Uint8Array(pinColumns * 9)
  count = 0
  angle = 0
  moving = 0

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  load(s: Rainstick) {
    const count = Math.round(s.audioRainmakerBeads)
    for (let i = this.count; i < count; i++) {
      const x = 0.15 + 0.7 * this.random() ** 1.55
      this.positions[i] = s.audioRainmakerTilt < 0 ? 1 - x : x
      this.speeds[i] = 0
      this.mobility[i] = 0.54 + this.random() * 0.99
    }
    this.count = count
  }
  // A paused hand preview begins where the last sounding beads stopped.
  park(points: ReadonlyArray<readonly [number, number]>) {
    this.speeds.fill(0)
    this.lights.fill(0)
    this.moving = 0
    for (let i = 0; i < this.count; i++) {
      const point = points[i]
      if (point) this.positions[i] = point[0]
    }
  }

  step(s: Rainstick, tempo: number, seconds: number, contact?: Contact) {
    if (this.count !== Math.round(s.audioRainmakerBeads)) this.load(s)
    const tilt = s.audioRainmakerTilt
    this.phase = (this.phase + seconds * tempo / (60 * s.audioRainmakerCycle)) % 1
    // The remaining tilt range is 12° − |tilt|. At 120 BPM a four-beat cycle takes
    // 2 s. From level at full rock the first positive extreme comes after half a
    // second.
    const arc = tempo ? (12 - Math.abs(tilt)) * s.audioRainmakerRock * 0.01 : 0
    this.angle = tilt + arc * Math.sin(2 * Math.PI * this.phase)
    const flow = s.audioRainmakerFlow / 100
    const pull = seconds * (6 + 19 * flow) * Math.sin(this.angle * Math.PI / 180)
    const drag = Math.exp(-seconds * (3.4 - flow * 1.7))
    this.moving = 0
    for (let i = 0; i < this.lights.length; i++)
      this.lights[i] = Math.max(0, (this.lights[i] ?? 0) - 22)
    for (let i = 0; i < this.count; i++) {
      const x = this.positions[i] ?? 0
      let v = drag * ((this.speeds[i] ?? 0) + pull * (this.mobility[i] ?? 1))
      const reach = x + v * seconds
      const inset = 0.006 + (i >> 3) * (0.0076 + (i % 8) * 0.00027)
      const next = Math.max(inset, Math.min(1 - inset, reach))
      if (reach !== next) {
        if (Math.abs(v) > 0.035 && x !== next)
          contact?.((next - x) / (reach - x), next, Math.abs(v), true)
        v = 0
      } else {
        const a = Math.floor(x * 32), b = Math.floor(next * 32)
        // A crossing from cell 15 to 16 and the reverse both pass boundary 16, so
        // both hit column 16−5 at x = .5. The signed ratio (pin−x)/(next−x) stays
        // positive in either direction.
        const col = Math.max(a, b) - 5
        if (a !== b && col >= 0 && col < pinColumns) {
          const pin = pinX(col)
          const row = (i % 8) + ((i + col + 1) % 2)
          this.lights[col * 9 + row] = Math.round(Math.min(255, 285 * Math.abs(v)))
          contact?.((pin - x) / (next - x), pin, Math.abs(v), false)
          v *= 0.72 + 0.21 * this.random() + 0.06 * flow
        }
      }
      this.speeds[i] = v
      this.positions[i] = next
      if (Math.abs(v) > 0.004) this.moving++
    }
  }

  /** Write into reusable frame storage. The nearest pin alternates above
   * and below a lane, with a small arc between adjacent contacts. */
  copy(points: Bead[]) {
    for (let i = 0; i < this.count; i++) {
      const x = this.positions[i] ?? 0
      const lane = i % 8
      const z = x * 32 - 5
      const bend = ((lane % 2) - 0.5) * Math.min(1, Math.max(0, z + 1), Math.max(0, pinColumns - z))
      const row = lane + 0.5 - bend * Math.cos(Math.PI * z)
      const point: Bead = points[i] ?? [0, 0]
      points[i] = point
      point[0] = x
      point[1] = pinY(row)
    }
    points.length = this.count
  }
}
