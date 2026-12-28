// The high and low cuts, EQ and compressor have already processed both
// channels. Split the same two analyser histories, without a second graph.
export const bassEdge = 190
export const trebleEdge = 2400

// Six-pole Butterworth, as three biquads in increasing Q order. Keep two
// histories per section so a stereo pair in antiphase still has full power.
class Section {
  private readonly b0: number
  private readonly b1: number
  private readonly a1: number
  private readonly a2: number
  private l1 = 0
  private l2 = 0
  private r1 = 0
  private r2 = 0
  left = 0
  right = 0

  constructor(omega: number, high: boolean, pole: number) {
    // For order six the three conjugate pole pairs give 1/(2Q) = cos(15°), cos(45°) and
    // cos(75°). Multiply by sin(omega) and divide all coefficients by a0 = 1 + alpha.
    // The numerator is symmetric, so push reuses b0 for b2.
    const alpha = Math.sin(omega) * Math.cos(((2 * pole + 1) * Math.PI) / 12)
    const c = Math.cos(omega)
    this.b0 = (1 + (high ? c : -c)) / (2 * (1 + alpha))
    this.b1 = (high ? -2 : 2) * this.b0
    this.a1 = (-2 * c) / (1 + alpha)
    this.a2 = (1 - alpha) / (1 + alpha)
  }

  push(l: number, r: number) {
    const x = this.b0 * l + this.l1
    const y = this.b0 * r + this.r1
    this.l1 = this.b1 * l - this.a1 * x + this.l2
    this.l2 = this.b0 * l - this.a2 * x
    this.r1 = this.b1 * r - this.a1 * y + this.r2
    this.r2 = this.b0 * r - this.a2 * y
    this.left = x
    this.right = y
  }
}

function cutoff(rate: number, hz: number, high: boolean) {
  const omega = 2 * Math.PI * Math.min(0.48, hz / rate)
  return [0, 1, 2].map((pole) => new Section(omega, high, pole))
}

// 6 ms slices. Retain the most recent 96 ms so a window edit does not
// interrupt an open gate or start the loudness memory over again.
export class EnergyWindow {
  private readonly powers = new Float64Array(16)
  private readonly peaks = new Float32Array(16)
  private cursor = 0
  private power = 0
  private top = 0
  rms = 0
  peak = 0

  push(l: number, r: number) {
    this.power += l * l + r * r
    this.top = Math.max(this.top, Math.abs(l), Math.abs(r))
  }

  measure(blocks: number, stride: number) {
    this.powers[this.cursor] = this.power
    this.peaks[this.cursor] = this.top
    let sum = 0,
      peak = 0
    for (let n = 0; n < blocks; n++) {
      const slot = (this.cursor + this.powers.length - n) % this.powers.length
      sum += this.powers[slot]!
      peak = Math.max(peak, this.peaks[slot]!)
    }
    this.cursor = (this.cursor + 1) % this.powers.length
    // Each block contains stride frames and two squared samples per frame. Take the
    // root after averaging both channels. Mixing them before squaring would make
    // opposite-polarity signals disappear.
    this.rms = Math.sqrt(sum / (2 * blocks * stride))
    this.peak = peak
    this.power = this.top = 0
  }
}

class Band extends EnergyWindow {
  constructor(private readonly stages: Section[]) {
    super()
  }

  override push(l: number, r: number) {
    for (let i = 0; i < this.stages.length; i++) {
      const stage = this.stages[i]!
      stage.push(l, r)
      l = stage.left
      r = stage.right
    }
    super.push(l, r)
  }
}

export function splitBands(rate: number) {
  // At a Butterworth cutoff the squared gain is 1/2. A steady 190 Hz sine reads
  // .7071 of its input RMS in both bass and mid. At 2400 Hz the same split moves
  // to mid and treble. Reversing one ear leaves those readings intact.
  return [
    new Band(cutoff(rate, bassEdge, false)),
    new Band([...cutoff(rate, bassEdge, true), ...cutoff(rate, trebleEdge, false)]),
    new Band(cutoff(rate, trebleEdge, true)),
  ] as const
}
