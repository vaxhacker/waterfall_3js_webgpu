import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { SenseInput, SenseOptions } from '@waterfallsim/studio/controls/sense-types'

type Offsets = ReadonlyMap<Parameter, number>
const empty: Offsets = new Map()
export const maxTakeSeconds = 60
const sampleRate = 60

// Like a KEYBINDINGZ Hold, each amount is a fraction of the dial's range.
// Use the mixer's high shelf, Master tape and wet returns. A gesture never
// adds an insert or changes which strips feed an effect.
const effects = {
  Filter: ['audioToneMasterHigh', .54],
  Distortion: ['audioTapeSaturation', .48],
  Reverb: ['audioTapeBLevel', .12],
} as const satisfies Record<Exclude<SenseOptions['gyroEffect'], 'Off'>, readonly [Parameter, number]>

function add<K>(offsets: Map<K, number>, key: K, amount: number) {
  const sum = amount + (offsets.get(key) ?? 0)
  if (!Number.isFinite(sum)) return
  if (sum) offsets.set(key, sum)
  else offsets.delete(key)
}

const bipolar = (value: number) => Math.min(1, Math.max(-1, value))

/** A session take stores the holds that reached ControlFrame, never the
 * underlying scene values or a stream of raw controller reports. */
export class ControllerTake<K extends string> {
  private frames: { at: number; offsets: ReadonlyMap<K, number> }[] = []
  private length = 0
  private cursor = 0
  private position = 0
  private mode: 'idle' | 'record' | 'play' = 'idle'

  get recording() { return this.mode === 'record' }
  get playing() { return this.mode === 'play' }
  get duration() { return this.length }

  record() {
    this.clear()
    this.mode = 'record'
  }
  play() {
    if (!this.frames.length) return
    this.cursor = this.position = 0
    this.mode = 'play'
  }
  stop() { this.mode = 'idle' }
  reset() {
    this.stop()
  }
  clear() {
    this.stop()
    this.frames.length = this.length = 0
  }

  private capture(live: ReadonlyMap<K, number>, current: ReadonlyMap<K, number>, dt: number) {
    if (!dt) return
    // Bound storage even on a high refresh display. Save neutral frames too,
    // so playback releases a hold at the right instant.
    const at = Math.floor(this.length * sampleRate + 1e-7)
    if (this.frames.at(-1)?.at !== at) {
      const offsets = new Map(live)
      for (const [key, amount] of current) {
        if (key !== 'audioLevel') add(offsets, key, amount)
      }
      this.frames.push({ at, offsets })
    }
    this.length += dt
    if (this.length >= maxTakeSeconds - 1e-8) {
      this.length = maxTakeSeconds
      this.stop()
    }
  }

  perform(live: Map<K, number>, current: ReadonlyMap<K, number>, dt: number) {
    if (this.recording) this.capture(live, current, dt)
    if (this.playing) {
      const tick = this.position * sampleRate + 1e-7
      while ((this.frames[this.cursor + 1]?.at ?? Infinity) <= tick) this.cursor++
      const frame = this.frames[this.cursor]
      if (frame) for (const [key, amount] of frame.offsets) {
        // A fresh gesture wins on its own dial while the others replay.
        if (!current.has(key) && !live.has(key)) live.set(key, amount)
      }
      this.position += dt
      if (this.position >= this.length - 1e-8) this.stop()
    }
    return live
  }
}

export class SenseEffects extends ControllerTake<Parameter> {
  private tilt = 0
  override reset() { super.reset(); this.tilt = 0 }

  /** The shell adds the ordinary Hold routes separately. Their optional
   * snapshot here lets Record capture them without applying them twice. */
  sample(input: SenseInput | undefined, options: SenseOptions, dt: number, current: Offsets = empty): Offsets {
    if (!Number.isFinite(dt) || dt < 0) dt = 0
    const finger = options.touch === 'Effects' && input?.touch
    const effect = options.gyroEffect
    const gyro = input && effect !== 'Off'
    if (!gyro) this.tilt = 0
    if (!gyro && !finger && !this.recording && !this.playing) return empty
    const live = new Map<Parameter, number>()
    if (finger) {
      add(live, 'audioToneMasterHigh', bipolar(2 * finger.x - 1) * .54)
      add(live, 'audioTapeALevel', bipolar(1 - 2 * finger.y) * .12)
    }
    if (gyro) {
      // Roll rate follows quick twists. Gravity corrects drift and lets a
      // player sustain a value without continually turning the controller.
      const angle = this.tilt + input.roll * dt
      this.tilt = input.bank + (angle - input.bank) * Math.exp(-dt / .065)
      const turn = Math.sign(this.tilt) * Math.max(0, Math.abs(this.tilt) - 2)
      const [key, span] = effects[effect]
      add(live, key, span * bipolar(turn * options.sensitivity / 3400))
    }
    return this.perform(live, current, dt)
  }
}
