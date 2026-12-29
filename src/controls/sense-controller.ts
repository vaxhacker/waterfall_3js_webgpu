import type { Lab } from '@waterfallsim/studio/runtime'
import { tools, type Tool } from '@waterfallsim/studio/scene/setting-options'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { mixFeedback } from '@waterfallsim/studio/controls/controllers/outputs'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { SenseFeedback } from '@waterfallsim/studio/controls/sense-feedback'
import { SenseMotion } from '@waterfallsim/studio/controls/sense-motion'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'

type Offsets = ReadonlyMap<Parameter, number>
const empty: Offsets = new Map()
function together(a: Offsets, b: Offsets) {
  if (!b.size) return a
  if (!a.size) return b
  const result = new Map(a)
  for (const [key, value] of b) {
    const sum = (result.get(key) ?? 0) + value
    if (sum) result.set(key, sum)
    else result.delete(key)
  }
  return result
}

/** Use the same frame hold and Quick PNG path as Photo. Never end a
 * capture started elsewhere, or fire on a trigger held across a mode change. */
export class TriggerActions {
  private holding = false
  private armed = false
  private mode: SenseOptions['triggers'] = 'Default'

  reset(lab: Lab) {
    if (this.holding) lab.endPhoto()
    this.holding = this.armed = false
  }

  apply(lab: Lab, mode: SenseOptions['triggers'], input: SenseInput, tool: (value: Tool) => void) {
    if (mode !== this.mode) {
      this.reset(lab)
      this.mode = mode
    }
    const { left, right } = input
    if (right < .12 && (mode === 'Photo' || left < .12)) {
      this.reset(lab)
      this.armed = true
    }
    if (!this.armed) return
    if (mode === 'Photo') {
      if (!this.holding && right >= .38) {
        const message = lab.beginPhoto()
        if (message) {
          this.armed = false
          lab.onNotice(message)
          return
        }
        this.holding = true
      }
      if (this.holding && right >= .86) {
        const controls = lab.photoControls
        this.reset(lab)
        // Quick PNG draws on this frame. A squeeze can rotate the pad or
        // bump a stick, so keep the held framing through that draw.
        lab.keys.clear()
        void lab.snapshot(false, controls)
        return true
      }
      return this.holding
    }
    if (mode === 'Tools' && Math.max(left, right) >= .55) {
      this.armed = false
      const i = (tools.indexOf(lab.tool) + (right > left ? 1 : -1) + tools.length) % tools.length
      tool(tools[i] ?? 'Orbit')
    }
    if (mode === 'Speed') {
      const gain = left >= .7 ? .22 : 1 - .7 * left
      if (left) for (const key of ['forward', 'back', 'left', 'right', 'rise', 'sink']) {
        const amount = lab.keys.get(key)
        if (amount) lab.keys.set(key, amount * gain)
      }
      if (right) lab.keys.set('boost', Math.max(lab.keys.get('boost') ?? 0, right >= .7 ? 1 : right * .6))
    }
    return false
  }
}

/** One adapter per shell, evaluated once after the current input owner.
 * No separate animation clock, physics, audio bus or scene state. */
export class SenseController {
  private readonly motion = new SenseMotion()
  private readonly gesture = new TriggerActions()
  private readonly feedback = new SenseFeedback()
  private attached = false
  private sending = false
  private extra: Offsets = empty

  active(d: Devices) {
    return this.attached || this.sending || d.ports.active || d.triggers.connected || d.effects.playing || d.effects.recording || this.extra.size > 0
  }
  offsets(d: Devices) { return together(d.offsets, this.extra) }

  reset(lab: Lab, d: Devices) {
    if (!this.active(d)) return
    this.motion.reset()
    this.feedback.reset(lab)
    this.gesture.reset(lab)
    this.extra = empty
    this.attached = this.sending = false
    d.ports.pause()
    d.effects.reset()
    d.triggers.update(true, 0)
  }

  advance(lab: Lab, d: Devices, dt: number, now: number, recording: boolean, tool: (value: Tool) => void) {
    const { triggers, effects, ports } = d
    const { sense, tune } = d.hidProgram
    if (!d.enabled || d.testing || d.learn || (this.attached && !triggers.connected)) return this.reset(lab, d)
    this.attached = triggers.connected
    const pilot = !!lab.pilot
    const zoom = d.feedback(lab.camera.radius, false)
    const input = triggers.input
    const sending = this.attached || ports.active
    if (this.sending && !sending) this.feedback.reset(lab)
    this.sending = sending
    if (sending) {
      const options = { ...sense, beat:true, vibration:100, lights:this.attached && sense.lights }
      const frame = this.feedback.frame(lab, now, options, input, zoom, recording || !!lab.pilot?.take || effects.recording)
      if (frame) {
        if (frame.strong !== undefined) frame.haptic = lab.audio.haptics?.read() ?? 0
        if (this.attached) triggers.output(mixFeedback(frame, sense, tune))
        ports.play(frame, now, d.book, d.sense, this.attached)
      }
    }
    if (lab.switching || !input || pilot) this.gesture.reset(lab)
    else if (this.gesture.apply(lab, sense.triggers, input, tool)) return
    if (input && !lab.switching) this.motion.apply(input, sense, dt, lab, pilot)
    else this.motion.reset()
    const current = together(d.offsets, this.motion.offsets)
    this.extra = together(this.motion.offsets, effects.sample(lab.switching ? undefined : input, sense, dt, current))
  }
}
