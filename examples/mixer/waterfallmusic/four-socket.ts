// What keeps a strip of Waterfall Four free of clicks while someone works on it.
import { BLOCK, clamp, type FourStrip, RATE } from '@waterfallmusic/sdk/four-model'

export type Stereo = [Float32Array, Float32Array]
export const pair = (frames: number): Stereo => [new Float32Array(frames), new Float32Array(frames)]

const share = -Math.expm1(-1 / (0.002 * RATE))

/** A gain that never steps. Two 2 ms stages in a row leave and arrive softly,
 * also when a fader moves on before the gain has caught up with it. */
export class Glide {
  value = 0
  private middle = 0
  private target = 0

  /** For a strip that hasn't played yet. */
  jump(target: number) {
    this.value = this.middle = this.target = target
  }
  move(target: number) {
    this.target = target
  }
  next() {
    const { target } = this
    if (this.value === target && this.middle === target) return target
    this.middle += share * (target - this.middle)
    this.value += share * (this.middle - this.value)
    // 140 dB down. From here on the strip multiplies by the exact setting.
    if (Math.abs(target - this.value) < 1e-7 && Math.abs(target - this.middle) < 1e-7) this.jump(target)
    return this.value
  }
}

export interface Circuit {
  set(c: FourStrip): void
  /** Processes one block in place. */
  run(left: Float32Array, right: Float32Array): void
}

const fade = Math.round(RATE * 0.012)

/** A place for one exchangeable circuit, such as an EQ or a tape machine.
 * After a change the old circuit keeps playing for one block, in which the new
 * one fills, and then fades out under it in 12 ms. */
export class Socket<T extends Circuit> {
  now: T | undefined
  private name: string | undefined
  private previous: { name: string; circuit: T | undefined; age: number } | undefined
  private readonly spare = pair(BLOCK)

  /** An empty name leaves a plain wire. */
  plug(name: string, c: FourStrip, make: (old: T | undefined) => T) {
    if (name !== this.name) {
      // A quick switch back turns the fade around, with both circuits still running.
      const back = this.previous?.name === name ? this.previous : undefined
      const age = back ? BLOCK + fade - Math.max(0, back.age - BLOCK) : 0
      const old = { name: this.name ?? '', circuit: this.now, age }
      this.now = back ? back.circuit : name ? make(this.now) : undefined
      this.previous = this.name === undefined || age >= BLOCK + fade ? undefined : old
      this.name = name
    }
    this.now?.set(c)
  }

  run(left: Float32Array, right: Float32Array) {
    const old = this.previous
    if (!old) return this.now?.run(left, right)
    const [l, r] = this.spare
    l.set(left)
    r.set(right)
    old.circuit?.run(l, r)
    this.now?.run(left, right)
    for (let n = 0; n < BLOCK; n++) {
      const gain = clamp((old.age++ - BLOCK) / fade, 0, 1)
      left[n] = l[n]! + gain * (left[n]! - l[n]!)
      right[n] = r[n]! + gain * (right[n]! - r[n]!)
    }
    if (old.age >= BLOCK + fade) this.previous = undefined
  }
}
