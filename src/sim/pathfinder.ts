import type { Terrain } from '@waterfallsim/studio/scene/terrain'

// Signed axes before response shaping and inertia, in screen coordinates.
export type Sticks = readonly [number, number, number, number, number]
export const centered: Sticks = [0, 0, 0, 0, 0]
export interface Frame {
  sticks?: Sticks
  t: number
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  fov: number
}
export type Track = Frame[]
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
// A preset can start beyond a guard rail. Let the pilot steer back into
// range without snapping the shot to a limit on the first input.
export const steer = (from: number, to: number, low: number, high: number) =>
  clamp(to, Math.min(from, low), Math.max(from, high))
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const duration = (track?: Track) => track?.at(-1)?.t ?? 0
export function validTrack(v: unknown): v is Track {
  if (!Array.isArray(v) || v.length < 2) return false
  // IndexedDB can store sparse arrays. Check every slot, including holes.
  let last = -1
  for (const p of v) {
    if (!p || ![p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.t, p.fov].every(Number.isFinite) ||
        Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1000 ||
        p.fov <= 0 || p.fov >= 180 || p.t > 300 || (last < 0 ? p.t !== 0 : p.t <= last)) return false
    if (p.sticks !== undefined) {
      if (!Array.isArray(p.sticks) || p.sticks.length !== 5) return false
      for (const axis of p.sticks) if (!Number.isFinite(axis) || Math.abs(axis) > 1) return false
    }
    last = p.t
  }
  return true
}

// Interpolate only between consecutive rendered samples. A stationary camera
// stays stationary even when the next movement reverses direction.
export function pose(track: Track, time: number): Frame {
  const t = clamp(time, 0, duration(track))
  let i = 0, j = track.length - 1
  while (j - i > 1) {
    const mid = (i + j) >> 1
    if (track[mid]!.t <= t) i = mid
    else j = mid
  }
  const a = track[i]!, b = track[j]!
  if (t === a.t || t === b.t) return { ...(t === a.t ? a : b) }
  const u = (t - a.t) / (b.t - a.t)
  const mix = (k: Exclude<keyof Frame, 'sticks'>) => a[k] + (b[k] - a[k]) * u
  return { ...(a.sticks && { sticks: a.sticks }), t, x: mix('x'), y: mix('y'), z: mix('z'), yaw: a.yaw + angle(b.yaw - a.yaw) * u,
    pitch: mix('pitch'), roll: mix('roll'), fov: mix('fov') }
}

export type PilotInput = { drive: number; strafe: number; lift: number; turn: number; tilt: number; bank: number; zoom: number; fine: boolean }
export const neutral = (): PilotInput => ({ drive: 0, strafe: 0, lift: 0, turn: 0, tilt: 0, bank: 0, zoom: 0, fine: false })

export class Flight {
  playing = false
  time = 0
  input = neutral()
  sticks: Sticks | undefined
  take?: Track
  rejected = false
  private dirty = true

  constructor(public eye: Frame, public track?: Track) {}

  play() {
    if (this.take || !this.track) return
    this.time = 0
    this.eye = { ...this.track[0]! }
    this.playing = this.dirty = true
  }
  record() {
    if (this.playing || this.take) return
    this.rejected = false
    this.time = 0
    this.take = [this.capture()]
  }
  private capture(): Frame {
    const { sticks, ...pose } = this.eye
    return { ...pose, ...(this.sticks && { sticks: this.sticks }), t: this.time }
  }
  stop() {
    this.playing = false
    if (this.take && this.take.length > 1) {
      this.rejected = !validTrack(this.take)
      if (!this.rejected) this.track = this.take
    }
    delete this.take
  }
  advance(dt: number, terrain?: Pick<Terrain, 'at'>) {
    const dirty = this.dirty
    this.dirty = false
    if (this.playing && this.track) {
      const end = duration(this.track)
      // Present the first sample for a frame before starting the clock.
      if (!dirty) this.time = Math.min(end, this.time + dt)
      this.eye = pose(this.track, this.time)
      this.playing = this.time < end
      return true
    }
    const m = this.input, p = this.eye
    const moving = !!(m.drive || m.strafe || m.lift || m.turn || m.tilt || m.bank || m.zoom)
    if (moving) {
      const gain = Math.min(dt, .1) * (m.fine ? .22 : 1), step = 4 * gain
      if (m.turn) p.yaw = angle(p.yaw - m.turn * gain)
      if (m.tilt) p.pitch = steer(p.pitch, p.pitch + m.tilt * gain, -1.54, 1.54)
      if (m.bank) p.roll = steer(p.roll, p.roll + m.bank * gain, -.8, .8)
      if (m.zoom) p.fov = steer(p.fov, p.fov * Math.exp(-m.zoom * gain), 4, 145)
      const x = Math.sin(p.yaw), z = Math.cos(p.yaw)
      // A dive may begin below the usual clearance. Keep that allowance
      // only while it is needed. Never gain a new deficit flying uphill.
      const movingAcross = m.drive || m.strafe
      const clearance = () => (terrain?.at(p.x, p.z) ?? 0) + .35
      const deficit = movingAcross ? Math.max(0, clearance() - p.y) : 0
      if (movingAcross) {
        p.x = steer(p.x, p.x + (z * m.strafe - x * m.drive) * step, -25, 25)
        p.z = steer(p.z, p.z - (x * m.strafe + z * m.drive) * step, -25, 25)
      }
      if (m.lift || movingAcross) {
        const floor = clearance()
        p.y = steer(p.y, p.y + m.lift * step, Math.max(.15, floor), 27)
        if (movingAcross) p.y = Math.max(p.y, floor - deficit)
      }
    }
    if (this.take && dt > 0) {
      this.time = Math.min(300, this.time + dt)
      this.take.push(this.capture())
      if (this.time >= 300) this.stop()
    }
    return dirty || moving
  }
}
