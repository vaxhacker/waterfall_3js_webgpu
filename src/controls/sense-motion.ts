import type { Vector3 } from 'three'
import type { Lab } from '@waterfallsim/studio/runtime'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Contact, SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'

const clamp = (x: number) => Math.max(-1, Math.min(1, x))
const rad = Math.PI / 180
const dead = (x: number, floor: number) => Math.sign(x) * Math.max(0, Math.abs(x) - floor)
const span = (a: Contact, b: Contact) => Math.hypot(a.x - b.x, (a.y - b.y) * 9 / 16)

/** Input adapter for the existing camera, pilot and water tools. Only own
 * the nozzle while it still points at the vector supplied by this adapter. */
export class SenseMotion {
  private finger: Contact | undefined
  private second: Contact | undefined
  private ripple: Contact | undefined
  private sinceRipple = 0
  private armed = false
  private pour: { sim: Simulation; point: Vector3 } | undefined
  private pressure = new Map<Parameter, number>()
  get offsets(): ReadonlyMap<Parameter, number> { return this.pressure }

  reset() {
    this.finger = this.second = this.ripple = undefined
    this.armed = false
    this.stopPour()
  }

  private stopPour() {
    const own = this.pour
    if (own && own.sim.pourAt === own.point) own.sim.pourAt = null
    this.pour = undefined
    if (this.pressure.size) this.pressure = new Map()
  }

  /** Called after ordinary controls have populated the flight input, before
   * the flight is integrated and recorded, even for a paused scene. */
  apply(input: SenseInput, options: SenseOptions, dt: number, lab: Lab, pilot: boolean) {
    if (!lab.cameraReady || (pilot && (!lab.pilot || lab.pilot.playing))) return this.reset()
    const flight = pilot ? lab.pilot : undefined
    const gain = options.sensitivity / 100
    const rate = (value: number) => options.motion ? gain * rad * dead(value, .6) : 0
    const pitch = rate(input.pitch), yaw = rate(input.yaw), roll = rate(input.roll)
    const finger = options.touch === 'Camera' ? input.touch : undefined
    const second = finger && input.second
    let dx = 0, dy = 0, pinch = 0
    if (finger && this.finger && finger.id === this.finger.id) {
      if (!second && !this.second) {
        dx = finger.x - this.finger.x
        dy = finger.y - this.finger.y
      } else if (second && this.second && second.id === this.second.id) {
        pinch = span(finger, second) - span(this.finger, this.second)
      }
    }
    this.finger = finger
    this.second = second
    if (flight) {
      const m = flight.input
      const bank = options.bank ? gain * dead(input.bank, 3) / 27 : roll
      m.turn = clamp(m.turn + yaw)
      m.tilt = clamp(m.tilt + pitch)
      m.bank = clamp(m.bank - bank)
      if (dt > 0) {
        m.strafe = clamp(m.strafe - dx / dt)
        m.lift = clamp(m.lift + dy / dt)
        m.zoom = clamp(m.zoom + pinch / dt)
      }
    } else if (pitch || yaw || roll || dx || dy || pinch) {
      lab.releasePath()
      const rig = lab.camera
      rig.auto = false
      const step = Math.min(dt, .1)
      rig.lookBy(pitch * step, -yaw * step, -roll * step)
      rig.panBy(dx * 600, dy * 338)
      rig.zoomBy(-900 * pinch)
      lab.invalidate()
    }

    const contact = options.touch === 'Water' ? input.touch : undefined
    const enabled = !pilot && options.triggers === 'Pour'
    if (!enabled || input.right < .05) this.armed = enabled
    if (enabled && this.armed && input.right > (this.pour ? .05 : .1)) {
      this.ripple = undefined
      return this.nozzle(lab, contact, input.right)
    }
    this.stopPour()
    this.sinceRipple += dt
    if (!contact || !lab.camera.inPicture(contact.y)) {
      this.ripple = undefined
      return
    }
    // A touch makes one ring. A stroke leaves a spaced trail instead of
    // producing another impact for every report from a stationary finger.
    if (this.ripple && contact.id === this.ripple.id && (this.sinceRipple < .05 || span(contact, this.ripple) < .015)) return
    this.ripple = contact
    this.sinceRipple = 0
    const s = lab.glance
    const point = lab.camera.pick(contact.x, contact.y, ray => lab.sim.pickWater(ray, s))
    if (lab.sim.touchPool(point.x, point.z, s)) lab.invalidate()
  }

  private nozzle(lab: Lab, contact: Contact | undefined, pressure: number) {
    const { sim, camera } = lab
    // A pointer or a scene change can take the nozzle while R2 is down.
    // Wait for release before taking it again.
    if (this.pour ? this.pour.sim !== sim || sim.pourAt !== this.pour.point : sim.pourAt !== null) {
      this.armed = false
      return this.stopPour()
    }
    const aim = contact && camera.inPicture(contact.y) ? contact : undefined
    if (!this.pour || aim) {
      const s = lab.glance
      const point = camera.pick(aim?.x ?? .5, aim?.y ?? .7, ray => sim.pickWater(ray, s))
      if (this.pour) this.pour.point.copy(point)
      else {
        this.pour = { sim, point }
        sim.beginPour(point, s)
        lab.onPlay('pour', s)
      }
    }
    // Hold routes use a fraction of the dial's travel. Keep the authored
    // nozzle at half pressure and let go without changing its saved values.
    const discharge = this.hold('discharge', pressure, lab.settings)
    const speed = this.hold('pourSpeed', pressure, lab.settings)
    if (this.pressure.get('discharge') !== discharge || this.pressure.get('pourSpeed') !== speed)
      this.pressure = new Map<Parameter, number>([['discharge', discharge], ['pourSpeed', speed]])
    lab.invalidate()
  }
  private hold(key: 'discharge' | 'pourSpeed', pressure: number, s: Settings) {
    const [, low, high] = controls[key]
    const range = pressure <= .5 ? s[key] - low : Math.min(high - s[key], Math.max(s[key], (high - low) * .1))
    return (pressure - .5) * 2 * range / (high - low)
  }
}
