import { identify, type Model } from './catalog'
import type { SenseOutput, SenseOptions } from '../sense-types'
import type { Tuning } from './profiles'

interface Motor {
  effects?: readonly string[]
  type?: string
  playEffect?(mode: string, options: Record<string, number>): Promise<unknown>
  pulse?(power: number, duration: number): Promise<unknown>
  reset?(): Promise<unknown>
}
function actuator(pad: Gamepad) {
  const browser = pad as unknown as { vibrationActuator?: Motor; hapticActuators?: Motor[] }
  return browser.vibrationActuator ?? browser.hapticActuators?.[0]
}
function modeFor(motor?: Motor) {
  if (motor?.playEffect && motor.effects?.includes('trigger-rumble')) return 'trigger-rumble'
  if (motor?.playEffect && (motor.effects?.includes('dual-rumble') || motor.type === 'dual-rumble')) return 'dual-rumble'
  if (motor?.pulse) return 'pulse'
  return undefined
}

// Store no hardware handles in a preset. The web platform can present
// the same pad with different actuators on USB, Bluetooth and Steam Input.
export class PadOutput {
  readonly model: Model
  private last = -Infinity
  private vibrating = false
  private motor?: Motor | undefined
  private generation = 0
  failed = false
  get mode() { return this.failed ? undefined : modeFor(this.motor) }
  constructor(readonly id: string, pad: Gamepad) {
    this.model = identify(id)
    this.motor = actuator(pad)
  }
  refresh(pad: Gamepad) {
    const next = actuator(pad)
    if (next !== this.motor) {
      this.stop()
      this.motor = next
      this.failed = false
    }
  }
  play(frame: SenseOutput, now: number) {
    const motor = this.motor, mode = this.mode
    if (!mode || !motor) return
    const strong = frame.strong ?? 0, weak = frame.weak ?? 0
    if (!strong && !weak) {
      if (frame.strong === undefined && frame.weak === undefined) this.stop()
      return
    }
    if (now - this.last < 52 && !strong) return
    this.last = now
    this.vibrating = true
    const token = ++this.generation
    const fail = () => { if (token === this.generation) this.failed = true }
    try {
      const action = mode === 'pulse' ? motor.pulse?.(Math.max(strong, weak), 82) :
        motor.playEffect?.(mode, { startDelay:0, duration:82, strongMagnitude:strong, weakMagnitude:weak,
          ...(mode === 'trigger-rumble' ? { leftTrigger:weak * .55, rightTrigger:strong * .55 } : {}) })
      void action?.catch(fail)
    } catch { fail() }
  }
  stop() {
    this.generation++
    if (!this.vibrating) return
    this.vibrating = false
    this.last = -Infinity
    try { void this.motor?.reset?.().catch(() => {}) } catch { /* unplugged */ }
  }
}

// One sample of the world supplies all outputs. Tune each source before
// summing and keep a speaker mix independent of vibration intensity.
export function mixFeedback(frame: SenseOutput, sense: SenseOptions, tune: Tuning, gain = sense.vibration) {
  if (frame.strong === undefined || !gain) {
    const { left, right, leftStop, rightStop, light } = frame
    return { left, right, ...(leftStop !== undefined && { leftStop }),
      ...(rightStop !== undefined && { rightStop }), ...(light && { light }) }
  }
  const impact = (frame.impact ?? 0) * tune.impact * gain / 10000
  const beat = sense.beat && frame.beat ? tune.pulse * gain / 10000 : 0
  const weak = (frame.weak ?? 0) * tune.spray * gain / 10000
  const haptic = (frame.haptic ?? 0) * gain / 100
  return { ...frame, impact, beat, weak, haptic, strong: Math.max(impact, beat, haptic) }
}
