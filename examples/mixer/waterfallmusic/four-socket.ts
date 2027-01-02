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
  private heard = false

  /** A target that is no number would stay in the two stages for good,
   * so the gain keeps the one before it. */
  jump(target: number) {
    if (Number.isFinite(target)) this.value = this.middle = this.target = target
  }
  /** Until the strip has played, this jumps. */
  move(target: number) {
    if (!this.heard) this.jump(target)
    else if (Number.isFinite(target)) this.target = target
  }
  next() {
    this.heard = true
    const { target } = this
    if (this.value === target && this.middle === target) return target
    this.middle += share * (target - this.middle)
    this.value += share * (this.middle - this.value)
    // 140 dB down. From here on the strip multiplies by the exact setting.
    if (Math.abs(target - this.value) < 1e-7 && Math.abs(target - this.middle) < 1e-7) this.jump(target)
    return this.value
  }
}

/** Frames in which a step sinks to nothing, 6 ms as for a head that jumps. */
const landing = Math.round(RATE * 0.006)

/** Joins two sounds where one ends and the other begins in the middle of a wave. The step
 * between them becomes an offset that sinks away. Without a cut every sample stays as it is. */
export class Join {
  private last = 0
  private offset = 0
  /** Frames until the offset is gone. */
  private left = 0
  private due = false

  /** A different cassette must never inherit a pre-fader sample. */
  reset() {
    this.last = this.offset = this.left = 0
    this.due = false
  }

  /** The next sample does not go on from the last one. */
  cut() {
    this.due = true
  }
  next(x: number) {
    if (this.due) {
      this.due = false
      this.offset = this.last - x
      this.left = landing
    }
    if (this.left) x += this.offset * (0.5 - 0.5 * Math.cos((Math.PI * this.left--) / landing))
    this.last = x
    return x
  }
}

export interface Circuit {
  set(c: FourStrip): void
  /** Processes one block of BLOCK frames in place. */
  run(left: Float32Array, right: Float32Array): void
}

/** What sits in a socket. A plain wire has no name and no circuit. */
interface Plug<T> {
  readonly name: string
  readonly circuit: T | undefined
}
interface Choice<T> {
  readonly name: string
  readonly c: FourStrip
  readonly make: (c: FourStrip, old: T | undefined) => T
}

const fade = Math.round(RATE * 0.012)

/** A place for one exchangeable circuit, such as an EQ or a tape machine.
 * After a change the old circuit keeps playing for one block, in which the new
 * one fills, and then fades out under it in 12 ms. Never more than two of them
 * run: a third choice waits until that fade is over, and only the last one counts. */
export class Socket<T extends Circuit> {
  private plugged: Plug<T> | undefined
  private previous: Plug<T> | undefined
  private waiting: Choice<T> | undefined
  /** Frames since the change. */
  private age = 0
  private heard = false
  private readonly spare = pair(BLOCK)

  get now() {
    return this.plugged?.circuit
  }

  /** An empty name leaves a plain wire. */
  plug(name: string, c: FourStrip, make: Choice<T>['make']) {
    this.waiting = undefined
    if (name !== this.plugged?.name) {
      if (name === this.previous?.name) this.turn()
      else if (this.previous && this.age > BLOCK) {
        // Setting the circuit that fades in to a choice which is not its own would click.
        // The strip can change its settings before this one's turn, so keep a copy.
        this.waiting = { name, c: { ...c }, make }
        return
      } else {
        // Nobody has heard a choice that is still filling, so it goes without a fade.
        if (this.heard) this.previous ??= this.plugged
        this.plugged = { name, circuit: name ? make(c, this.previous?.circuit) : undefined }
        this.age = 0
      }
    }
    this.now?.set(c)
  }

  /** A quick switch back turns the fade around, with both circuits still running. */
  private turn() {
    const { plugged, previous } = this
    this.plugged = previous
    this.age = BLOCK + fade - Math.max(0, this.age - BLOCK)
    this.previous = this.age < BLOCK + fade ? plugged : undefined
  }

  run(left: Float32Array, right: Float32Array) {
    this.heard = true
    const { previous } = this
    if (!previous) return this.now?.run(left, right)
    const [l, r] = this.spare
    l.set(left)
    r.set(right)
    previous.circuit?.run(l, r)
    this.now?.run(left, right)
    for (let n = 0; n < BLOCK; n++) {
      const gain = clamp((this.age++ - BLOCK) / fade, 0, 1)
      left[n] = l[n]! + gain * (left[n]! - l[n]!)
      right[n] = r[n]! + gain * (right[n]! - r[n]!)
    }
    if (this.age < BLOCK + fade) return
    this.previous = undefined
    if (this.waiting) this.plug(this.waiting.name, this.waiting.c, this.waiting.make)
  }
}
