import { identify, type Model } from '@waterfallsim/studio/controls/controllers/catalog'
import type { SenseOutput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { Tuning } from '@waterfallsim/studio/controls/controllers/profiles'
import type { FeedbackFrame } from '@waterfallsim/studio/controls/controllers/scene-output'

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
  constructor(readonly id: string, pad?: Gamepad) {
    this.model = identify(id)
    if (pad) this.motor = actuator(pad)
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

// Automatic events can drive both destinations. Explicit scene commands
// and mixer sends stay on their own output. A player's limit applies last.
export function mixFeedback(frame: FeedbackFrame, sense: SenseOptions, tune: Tuning,
  destination: 'motors' | 'speaker' = 'motors'): SenseOutput {
  const motors = destination === 'motors'
  const gain = motors ? sense.vibration : tune.speaker
  if (frame.strong === undefined || !gain) {
    const { left, right, leftStop, rightStop, light } = frame
    return { left, right, ...(leftStop !== undefined && { leftStop }),
      ...(rightStop !== undefined && { rightStop }), ...(light && { light }) }
  }
  const impact = (frame.impact ?? 0) * tune.impact * gain / 10000
  const beat = sense.beat && frame.beat ? tune.pulse * gain / 10000 : 0
  const spray = (frame.weak ?? 0) * tune.spray / 100
  const weak = Math.max(spray, motors ? frame.fine ?? 0 : 0) * gain / 100
  const haptic = motors ? Math.max(frame.haptic ?? 0, frame.rumble ?? 0) * gain / 100 : 0
  const cue = motors ? 0 : (frame.cue ?? 0) * gain / 100
  return { ...frame, impact, beat, weak, haptic, cue, strong: Math.max(impact, beat, haptic) }
}
