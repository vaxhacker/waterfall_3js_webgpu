import { Matrix4 } from 'three'
import { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, MotionPad, tenth } from '@waterfallsim/studio/ui/motion-pad'

// A rig can exist before its first projected frame. Its initial position at
// the origin is not a camera reading, so use the sampled start until then.
const unprojected = new Matrix4()
const deg = 180 / Math.PI
const tau = 2 * Math.PI
const degrees = (d: number) => ((d + 180) % 360 + 360) % 360 - 180
const angles = (x: number, y: number) => ({
  frameYaw: tenth(degrees(x)), framePitch: tenth(clamp(y, -31, 88)),
})

/** Copy the underlying orbit, without baking the live sway, track movement,
 * elevation guard or Lens rail into the new starting position. */
export function framing(s: Settings, rig?: CameraRig) {
  const r = rig ?? new CameraRig()
  if (!rig) r.frame(s)
  return {
    frameRadius: r.radius,
    frameX: clamp(r.target.x, -10, 10),
    frameY: clamp(r.target.y, 0, 12),
    frameZ: clamp(r.target.z, -10, 10),
    ...angles(r.yaw * deg, r.pitch * deg),
  }
}

type Pose = ReturnType<typeof pose>
function pose(r: CameraRig) {
  const p = r.camera.position, t = r.target
  const x = p.x - t.x, y = p.y - t.y, z = p.z - t.z
  // Yaw measures from +Z toward +X, so atan2 takes x first. In profile the two
  // horizontal coordinates collapse to a single nonnegative distance. The same
  // pitch reads correctly on either side of the target.
  const range = Math.hypot(x, z)
  return { x, y, z, range, pitch: Math.atan2(y, range), yaw: Math.atan2(x, z), distance: Math.hypot(y, range) }
}

/** The illuminated symbol is measured from the rendered eye and target.
 * The dotted track is the programmed move on an isolated rig. Terrain and
 * manual steering can displace the eye from that commanded position. */
class ShotScope extends MotionPad {
  static override properties = { rig: { attribute: false } }
  declare rig?: CameraRig
  protected label = 'Camera azimuth and elevation'
  protected help = 'Drag horizontally to turn the starting view, vertically for elevation. Arrows move 1°, Shift moves 0.1°. Dots plot the programmed move. The orange camera previews the opening shot with its entry and sway until the live camera takes over.'
  private readonly program = new CameraRig()
  private readonly route: Pose[] = []
  private previous?: Pose
  private projected = false
  private radius = 1
  protected watch() { return !!this.rig }

  protected drag(x: number, y: number, w: number, h: number) {
    const start = framing(this.settings, this.rig)
    let moved = false
    return (px: number, py: number) => {
      if (!moved && Math.hypot(px - x, py - y) < 2) return
      moved = true
      // The full height spans 88° − (−31°) = 119°. Y grows downward. Half a width
      // turns 135°, so a rightward drag from 170° lands at −55° after wrapping.
      return { ...start, ...angles(start.frameYaw + 270 * (px - x) / w, start.framePitch - 119 * (py - y) / h) }
    }
  }
  protected nudge(dx: number, dy: number) {
    const start = framing(this.settings, this.rig)
    return { ...start, ...angles(start.frameYaw + dx, start.framePitch + dy) }
  }
  private sample(s: Settings) {
    const r = this.program
    r.frame(s)
    r.reducedMotion = !!this.rig?.reducedMotion
    if (s.diveEnabled) r.dive.progress = 1
    this.route.length = 0
    // The automatic preview covers one 2π turn of the path clock. Drift uses
    // sin(t) for pan and sin(0.6t) for tilt. At 2.4° tilt the first pan ends 1.41°
    // below its start. Both oscillations repeat together after five pans.
    const length = s.path === 'Manual' ? s.breath ? s.breathPeriod : s.settle : tau / s.drift
    this.radius = .01
    const count = s.path === 'Manual' && !s.intro && !s.breath ? 1 : 40
    for (let i = 0; i < count; i++) {
      r.arrival = length * i / count
      r.clock = r.arrival * s.drift
      r.update(16 / 9, s.fov, 0, s)
      const point = pose(r)
      this.route.push(point)
      this.radius = Math.max(this.radius, point.distance)
    }
  }

  protected draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const s = this.live ?? this.settings
    if (dirty || !this.route.length) this.sample(s)
    const projected = this.rig && !this.rig.vp.equals(unprojected) ? this.rig : undefined
    const eye = projected ? pose(projected) : this.route[0]
    if (!eye) return
    const old = this.previous
    if (!dirty && this.projected === !!projected && old && eye.x === old.x && eye.y === old.y && eye.z === old.z) return
    this.projected = !!projected
    this.previous = eye
    const extent = Math.max(eye.distance, this.radius)
    const small = w < 355
    const az = eye.yaw * deg, el = eye.pitch * deg
    const source = projected ? 'LIVE' : 'PREVIEW'
    const bearing = `${small ? 'AZ' : 'AZIMUTH'} ${az.toFixed(1)}° · ${small ? 'EL' : 'ELEV'} ${el.toFixed(1)}°`
    this.readout(`${source}  ${bearing} · ${eye.distance.toFixed(2)} m`)
    const mid = h / 2 - 1, x = .272 * w
    const r = Math.min(.203 * w, (h - 87) / 2)
    const plan = r / extent
    const profile = Math.min(w * .33, h * .39) / extent
    const origin = .625 * w, focus = h * .596
    const line = (x: number, y: number, a: number, b: number) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(a, b)
      c.stroke()
    }
    const arc = (x: number, y: number, r: number) => {
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.stroke()
    }
    const text = (s: string, x: number, y: number) => {
      c.fillStyle = '#a5dcdf'
      c.textAlign = 'center'
      c.fillText(s, x, y)
    }
    c.font = 'bold 11px ui-monospace, monospace'
    const glass = c.createLinearGradient(0, 0, w, h)
    glass.addColorStop(0, '#0c2830')
    glass.addColorStop(.5, '#05151f')
    glass.addColorStop(1, '#081821')
    c.fillStyle = glass
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#65858724'
    c.lineWidth = .8
    for (let i = x % 14; i < w; i += 14) line(i, 0, i, h)
    for (let i = mid % 14; i < h; i += 14) line(0, i, w, i)
    c.strokeStyle = '#426068'
    line(.55 * w, 0, .55 * w, h)
    line(x - r - 7, mid, x + r + 7, mid)
    line(x, mid - r - 7, x, mid + r + 7)
    for (const range of [.33, .67, 1]) arc(x, mid, r * range)
    for (let i = 0; i < 72; i++) {
      const a = i * tau / 72, dx = Math.sin(a), dy = Math.cos(a)
      const tick = r + (i % 3 ? 3 : 7)
      c.strokeStyle = i % 3 ? '#46686e' : '#85b3b9'
      line(x + dx * r, mid + dy * r, x + dx * tick, mid + dy * tick)
    }
    text('PLAN', x, 17)
    text('PROFILE', .769 * w, 17)
    if (!small) {
      text('−90°', x - r - 27, mid + 3)
      text('90°', x + r + 27, mid + 3)
    }
    const rr = extent * profile
    for (let i = -2; i <= 5; i++) {
      const a = i * Math.PI / 12, dx = Math.cos(a), dy = -Math.sin(a)
      c.strokeStyle = i === 0 ? '#82b3b5' : '#3a535a'
      line(origin, focus, origin + rr * dx, focus + rr * dy)
      c.strokeStyle = '#90bdbe'
      line(origin + rr * dx, focus + rr * dy, origin + (rr + 4) * dx, focus + (rr + 4) * dy)
    }
    c.strokeStyle = '#577880'
    for (const range of [.33, .67, 1]) {
      c.beginPath()
      c.arc(origin, focus, rr * range, -Math.PI / 2, Math.PI / 6)
      c.stroke()
    }
    line(origin, focus, origin, focus - rr)
    for (const p of this.route) {
      c.fillStyle = '#69fff0'
      c.fillRect(x + p.x * plan - 1, mid + p.z * plan - 1, 2, 2)
      c.fillRect(origin + p.range * profile - 1, focus - p.y * profile - 1, 2, 2)
    }
    const camera = (tx: number, ty: number, dx: number, dy: number) => {
      const distance = Math.hypot(dx, dy)
      c.save()
      c.translate(tx + dx, ty + dy)
      c.rotate(Math.atan2(dy, dx) - Math.PI / 2)
      const cone = Math.min(32, distance * .36)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-cone, -distance)
      c.lineTo(cone, -distance)
      c.closePath()
      const beam = c.createLinearGradient(0, 0, 0, -Math.max(1, distance))
      beam.addColorStop(0, '#ffad48ba')
      beam.addColorStop(1, '#f39e4211')
      c.fillStyle = beam
      c.fill()
      c.strokeStyle = '#ffb95c'
      c.lineWidth = 1.4
      line(0, 0, 0, -distance)
      c.beginPath()
      c.moveTo(-6, 5)
      c.lineTo(-6, -3)
      c.lineTo(-3, -3)
      c.lineTo(-5, -7)
      c.lineTo(5, -7)
      c.lineTo(3, -3)
      c.lineTo(6, -3)
      c.lineTo(6, 5)
      c.closePath()
      c.fillStyle = '#ff9034'
      c.strokeStyle = '#020f17'
      c.lineWidth = 3
      c.stroke()
      c.fill()
      c.restore()
      c.strokeStyle = '#e6ffff'
      c.lineWidth = 1.5
      arc(tx, ty, 4)
      line(tx - 8, ty, tx + 8, ty)
      line(tx, ty - 8, tx, ty + 8)
    }
    camera(x, mid, eye.x * plan, eye.z * plan)
    camera(origin, focus, eye.range * profile, -eye.y * profile)
  }
}
customElements.define('shot-scope', ShotScope)
