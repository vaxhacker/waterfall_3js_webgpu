import type { Patch } from '@waterfallmusic/sdk/devices/types'

// One trapezoidal state-variable section. Only the coefficients are shared
// between channels. The integrators retain their state as cutoff and Q move.
class Section {
  left = 0
  right = 0
  private bandL = 0
  private bandR = 0
  private lowL = 0
  private lowR = 0
  private k = 0
  private gain = 0

  clear() {
    this.bandL = this.bandR = this.lowL = this.lowR = 0
  }

  tune(g: number, damping: number) {
    this.k = damping
    this.gain = 1 / (1 + g * (g + damping))
  }

  process(a: number, b: number, g: number, type: number) {
    const bandL = (this.bandL + g * (a - this.lowL)) * this.gain
    const bandR = (this.bandR + g * (b - this.lowR)) * this.gain
    const lowL = this.lowL + g * bandL
    const lowR = this.lowR + g * bandR
    this.bandL = 2 * bandL - this.bandL
    this.bandR = 2 * bandR - this.bandR
    this.lowL = 2 * lowL - this.lowL
    this.lowR = 2 * lowR - this.lowR
    if (type === 1) {
      this.left = a - lowL - this.k * bandL
      this.right = b - lowR - this.k * bandR
    } else if (type === 2) {
      this.left = bandL
      this.right = bandR
    } else if (type === 3) {
      this.left = a - this.k * bandL
      this.right = b - this.k * bandR
    } else {
      this.left = lowL
      this.right = lowR
    }
  }
}

export class VoiceFilter {
  left = 0
  right = 0
  private readonly first = new Section()
  private readonly second = new Section()
  private readonly radians: number
  private readonly ceiling: number
  private active = false
  private base = 0
  private offset = 0
  private g = 0
  private q = 0
  private steep = false
  private db = 0
  private gain = 1
  private curve = 0

  constructor(sr: number) {
    this.radians = Math.PI / sr
    this.ceiling = Math.min(20000, sr * 0.49)
  }

  /** Modulation offsets are semitones, linear Q and dB, respectively. */
  process(a: number, b: number, p: Patch, cutoff = 0, res = 0, drive = 0) {
    if (!p.filter) {
      if (this.active) {
        this.first.clear()
        this.second.clear()
        this.active = false
      }
      this.left = a
      this.right = b
      return
    }
    this.active = true
    const db = Math.min(24, Math.max(0, (p.drive ?? 0) + drive))
    if (db > 0) {
      // Unity at full scale, with the requested small-signal gain. The
      // transfer approaches the identity continuously at zero drive.
      if (db !== this.db) {
        this.db = db
        this.gain = 10 ** (db / 20)
        this.curve = this.gain * this.gain - 1
      }
      a = (a * this.gain) / Math.sqrt(1 + this.curve * a * a)
      b = (b * this.gain) / Math.sqrt(1 + this.curve * b * b)
    }

    const base = p.cutoff ?? 20000
    const q = Math.min(8, Math.max(0.4, (p.res ?? 0.71) + res))
    const steep = !!p.slope
    if (this.base !== base || this.offset !== cutoff || this.q !== q || this.steep !== steep) {
      if (this.base !== base || this.offset !== cutoff) {
        this.base = base
        this.offset = cutoff
        const hz = cutoff ? base * 2 ** (cutoff / 12) : base
        this.g = Math.tan(this.radians * Math.min(this.ceiling, Math.max(20, hz)))
      }
      if (steep) {
        // Preserve gain Q at cutoff across both sections. At Q = 1/sqrt(2)
        // this pole split gives a fourth-order Butterworth low/high pass.
        const k = Math.sqrt((1 + Math.SQRT2) / q)
        this.first.tune(this.g, k)
        this.second.tune(this.g, k / (1 + Math.SQRT2))
      } else {
        if (this.steep) this.second.clear()
        this.first.tune(this.g, 1 / q)
      }
      this.q = q
      this.steep = steep
    }

    const type = p.filterType ?? 0
    this.first.process(a, b, this.g, type)
    if (steep) this.second.process(this.first.left, this.first.right, this.g, type)
    const output = steep ? this.second : this.first
    this.left = output.left
    this.right = output.right
  }
}
