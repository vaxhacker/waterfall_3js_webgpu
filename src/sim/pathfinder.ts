import { Vector3 } from 'three'
import type { CameraRig } from './camera'
import type { Terrain } from './terrain'
import type { Settings } from './settings'
import { waterMark } from './shot'

export interface Frame {
  t: number
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
  zoom: number
}
export interface Track { name: string; points: Frame[]; loop: boolean }
export const clampFlight = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const clamp = clampFlight
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
export const duration = (track: Track) => track.points.at(-1)!.t
export function validTrack(v: Track) {
  return !!v && typeof v.name === 'string' && v.name.length <= 60 && typeof v.loop === 'boolean' &&
    Array.isArray(v.points) && v.points.length >= 2 && v.points.length <= 4000 && v.points.every((p, i) =>
      p && [p.x, p.y, p.z].every(n => Number.isFinite(n) && Math.abs(n) <= 50) &&
      [p.yaw, p.pitch, p.roll, p.t, p.zoom].every(n => Number.isFinite(n) && Math.abs(n) <= 1000) &&
      p.zoom >= .5 && p.zoom <= 4 && (i ? p.t > v.points[i - 1]!.t : p.t === 0))
}

export function aim(p: Frame, target: Vector3) {
  const dx = target.x - p.x, dz = target.z - p.z
  p.yaw = Math.atan2(-dx, -dz)
  p.pitch = Math.atan2(target.y - p.y, Math.hypot(dx, dz))
  return p
}

// Catmull-Rom in space, shortest turn across the yaw seam. Binary search
// keeps a scrub through a long recorded take independent of the last seek.
export function pose(track: Track, time: number): Frame {
  const points = track.points, end = points.length - 1
  const t = clamp(time, 0, duration(track))
  let i = 0, j = end
  while (j - i > 1) {
    const mid = (i + j) >> 1
    if (points[mid]!.t <= t) i = mid
    else j = mid
  }
  const a = points[i]!, b = points[j]!
  const u = (t - a.t) / (b.t - a.t)
  const prev = points[i - 1] ?? (track.loop ? points[end - 1]! : a)
  const next = points[j + 1] ?? (track.loop ? points[1]! : b)
  const curve = (key: 'x' | 'y' | 'z') => {
    const x = a[key], y = b[key], s = (y - prev[key]) / 2, e = (next[key] - x) / 2
    return x + u * (s + u * (3 * (y - x) - 2 * s - e + u * (2 * (x - y) + s + e)))
  }
  return { t, x: curve('x'), y: curve('y'), z: curve('z'), yaw: a.yaw + angle(b.yaw - a.yaw) * u,
    pitch: a.pitch + (b.pitch - a.pitch) * u, roll: a.roll + (b.roll - a.roll) * u, zoom: a.zoom + (b.zoom - a.zoom) * u }
}

export const excursions = ['Grand circle', 'Pool skim', 'Funicular', 'Curtain pass', 'High lookout']
export function excursion(n: number, scene: Settings): Track {
  const lip = waterMark(scene, 'Lip'), impact = waterMark(scene, 'Impact')
  const center = lip.clone().lerp(impact, .54)
  const points: Frame[] = []
  for (let i = 0; i <= 12; i++) {
    const q = i / 12 * Math.PI * 2, sin = Math.sin(q), cos = Math.cos(q)
    const [x, y, z, target] = ([
      [sin * 10, 6 - 2 * cos, cos * 11, center],
      [sin * 4, 1.3 - .75 * cos, 7 + 3 * cos, impact],
      [3 - 2 * cos, 7 - 6 * cos, 8 + 2 * cos, impact.clone().lerp(lip, .5 - .5 * cos)],
      [sin * 6, 4 + 2 * sin, 6 + cos, center],
      [sin * 11, 13 - 5 * cos, 10 + 4 * cos, center],
    ] as const)[n]!
    points.push(aim({ t: i * (n === 0 ? 5 : 3), x: center.x + x, y, z: center.z + z,
      yaw: 0, pitch: 0, roll: 0, zoom: 1 }, target))
  }
  return { name: excursions[n]!, loop: true, points }
}

export type PilotInput = { drive: number; strafe: number; lift: number; turn: number; tilt: number; bank: number; zoom: number; fine: boolean }
export const neutral = (): PilotInput => ({ drive: 0, strafe: 0, lift: 0, turn: 0, tilt: 0, bank: 0, zoom: 0, fine: false })

export class Flight {
  mode: 'Fly' | 'Rail' = 'Fly'
  playing = false
  speed = 1
  time = 0
  input = neutral()
  track: Track
  eye: Frame
  look = 'Pilot'
  lifted = 0
  private pan = 0
  private tilt = 0
  private zoom = 1
  private bank = 0
  take?: Track
  elapsed = 0
  completed?: Track

  constructor(eye: Frame, track: Track) {
    this.eye = { ...eye }
    this.track = track
  }
  /** Project the pilot over this live frame. Keep the underlying orbit and
   * the camera used by gallery pictures and exports independent of the take. */
  project(rig: CameraRig) {
    const { camera } = rig
    const p = this.eye
    camera.position.set(p.x, p.y, p.z)
    camera.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ')
    camera.fov = Math.min(145, camera.fov / p.zoom)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    // Recompute the picking, reflection and inverse matrices together.
    rig.shiftFilm(1, 0, 0)
  }
  seek(t: number) {
    this.mode = 'Rail'
    this.time = clamp(t, 0, duration(this.track))
    this.pan = this.tilt = this.bank = 0
    this.zoom = 1
    this.eye = pose(this.track, this.time)
  }
  fly() {
    this.mode = 'Fly'
    this.playing = false
    this.time = 0
  }
  play() {
    if (this.mode === 'Fly') this.seek(this.speed < 0 ? duration(this.track) : 0)
    else if (this.time === duration(this.track) && this.speed > 0) this.seek(0)
    else if (this.time === 0 && this.speed < 0) this.seek(duration(this.track))
    this.playing = !this.playing
  }
  record(name: string) {
    this.elapsed = 0
    this.take = { name, points: [{ ...this.eye, t: 0 }], loop: false }
  }
  finish() {
    const take = this.take
    if (!take) return
    const last = take.points.at(-1)!
    if (this.elapsed > last.t + 1e-6) take.points.push({ ...this.eye, t: this.elapsed })
    delete this.take
    if (take.points.length > 1) {
      this.completed = take
      this.track = take
      this.playing = false
      this.look = 'Pilot'
      this.seek(duration(take))
    }
  }
  advance(dt: number, s: Settings, terrain?: Pick<Terrain, 'at'>) {
    const m = this.input, gain = dt * (m.fine ? .22 : 1)
    if (this.mode === 'Rail') {
      const end = duration(this.track)
      this.time += (m.drive ? m.drive * 3 : this.playing ? this.speed : 0) * dt
      if (this.track.loop) {
        if (this.time > end || this.time < 0) this.time = ((this.time % end) + end) % end
      } else if (this.time > end || this.time < 0) {
        this.time = clamp(this.time, 0, end)
        this.playing = false
      }
      this.eye = pose(this.track, this.time)
      this.pan = angle(this.pan - gain * m.turn)
      this.tilt = clamp(this.tilt + gain * m.tilt, -1.5, 1.5)
      this.bank = clamp(this.bank + gain * m.bank, -.8, .8)
      this.zoom = clamp(this.zoom * Math.exp(m.zoom * gain), .5, 4)
      this.eye.yaw += this.pan
      this.eye.pitch += this.tilt
      this.eye.roll += this.bank
      this.eye.zoom *= this.zoom
    } else {
      const p = this.eye
      p.yaw = angle(p.yaw - m.turn * gain)
      p.pitch += m.tilt * gain
      p.roll = clamp(p.roll + m.bank * gain, -.8, .8)
      p.zoom *= Math.exp(m.zoom * gain)
      const x = Math.sin(p.yaw), z = Math.cos(p.yaw), step = 4 * gain
      p.x = clamp(p.x + (z * m.strafe - x * m.drive) * step, -25, 25)
      p.z = clamp(p.z - (x * m.strafe + z * m.drive) * step, -25, 25)
      p.y = clamp(p.y + m.lift * step, .15, 27)
    }
    const p = this.eye
    this.lifted = Math.max(0, (terrain?.at(p.x, p.z) ?? 0) + .35 - p.y, .15 - p.y)
    p.y += this.lifted
    if (this.look === 'Lip' || this.look === 'Impact') aim(p, waterMark(s, this.look))
    p.yaw = angle(p.yaw)
    p.pitch = clamp(p.pitch, -1.54, 1.54)
    p.zoom = clamp(p.zoom, .5, 4)
    if (this.take) {
      this.elapsed = Math.min(300, this.elapsed + dt)
      if (this.elapsed - this.take.points.at(-1)!.t >= .1 - 1e-8) this.take.points.push({ ...p, t: this.elapsed })
      if (this.elapsed >= 300) this.finish()
    }
  }
}
