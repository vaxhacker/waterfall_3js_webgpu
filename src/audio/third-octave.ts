/** ISO third-octave spacing. Retain the same 31 slots even on small devices.
 * We omit a filter if its upper edge reaches Nyquist. */
export const octaveCentres = Array.from({ length: 31 }, (_, i) => 1000 * 10 ** ((i - 17) / 10))
export const octaveLabels = [
  '20', '25', '31.5', '40', '50', '63', '80', '100', '125', '160', '200', '250', '315', '400', '500', '630',
  '800', '1k', '1.25k', '1.6k', '2k', '2.5k', '3.15k', '4k', '5k', '6.3k', '8k', '10k', '12.5k', '16k', '20k',
]

/** A and C responses evaluated at each centre, normalized to 1 kHz.
 * This weights the display only. It doesn't estimate calibrated sound pressure. */
export function octaveWeight(hz: number, response: string) {
  if (response === 'Flat') return 0
  function ratio(f: number) {
    const x = f * f
    const c = (12194 ** 2 * x) / ((x + 20.6 ** 2) * (x + 12194 ** 2))
    return response === 'C' ? c : c * x / Math.sqrt((x + 107.7 ** 2) * (x + 737.9 ** 2))
  }
  return 20 * Math.log10(ratio(hz) / ratio(1000))
}

export interface OctaveOptions {
  selective: boolean
  peak: boolean
  seconds: number
  split: boolean
  hold: number // seconds, negative for indefinite
}

/** A band-pass transform doubles the prototype order. For the sharper
 * bank, factor the complex pole pair of the third-order Butterworth
 * prototype into two additional real biquads. Cascading three identical
 * bandpasses would move the −3 dB edges inwards. */
export function octaveBank(rate: number, centres: readonly number[], options: OctaveOptions) {
  // A single snapshot holds current bands, held bands, then unweighted
  // L/R sample peaks. Keep even a one-frame transient until the next poll.
  const stereo = 2 * centres.length
  const levels = new Float32Array(stereo + 2)
  const edge = 10 ** .05
  function create(hz: number, index: number) {
    if (hz * edge >= rate / 2) return undefined
    const lo = Math.tan(Math.PI * hz / edge / rate)
    const hi = Math.tan(Math.PI * hz * edge / rate)
    const width = hi - lo, centre2 = lo * hi
    function section(damping: number, squared: number) {
      // (width * s) / (s² + damping * s + squared), s = (1 - z⁻¹) / (1 + z⁻¹)
      const a = 1 + damping + squared
      const b0 = width / a, a1 = 2 * (squared - 1) / a, a2 = (1 - damping + squared) / a
      let x = 0, y = 0
      return (signal: number) => {
        const v = b0 * signal
        const out = v + x
        x = y - a1 * out
        y = -v - a2 * out
        return out
      }
    }
    function channel() {
      const first = section(width, centre2)
      if (!options.selective) return first
      // Roots of s² − p * width * s + centre² for p = exp(2πi/3).
      const u = -width / 4, v = -Math.sqrt(3) * u
      const re = u * u - v * v - centre2, im = 2 * u * v
      const dy = -Math.sqrt((Math.hypot(re, im) - re) / 2), dx = im / (2 * dy)
      const pair = (r: number, i: number) => section(-2 * r, r * r + i * i)
      const second = pair(u + dx, v + dy), third = pair(u - dx, v - dy)
      return (sample: number) => third(second(first(sample)))
    }
    const left = channel(), right = channel()
    const seconds = options.seconds * (options.split ? Math.min(8, Math.max(1, 500 / hz)) : 1)
    const release = Math.exp(-1 / (rate * seconds))
    const holdFrames = options.hold < 0 ? Infinity : options.hold * rate
    const held = index + centres.length
    let l = 0, r = 0, peak = 0, remaining = 0
    return {
      clear() {
        remaining = peak = levels[held] = 0
      },
      read(a: Float32Array | undefined, b: Float32Array | undefined, frames: number) {
        let value = 0
        for (let i = 0; i < frames; i++) {
          const rawL = a?.[i] ?? 0, rawR = b?.[i] ?? 0
          const x = left(Number.isFinite(rawL) ? rawL : 0)
          const y = right(Number.isFinite(rawR) ? rawR : 0)
          if (options.peak) {
            l = Math.max(Math.abs(x), Math.abs(y), l * release)
            value = l
          } else {
            l += (x * x - l) * (1 - release)
            r += (y * y - r) * (1 - release)
            value = Math.max(l, r)
          }
          if (value >= peak || remaining <= 0) {
            peak = value
            remaining = holdFrames
          } else remaining--
        }
        levels[index] = options.peak ? value : Math.sqrt(value)
        levels[held] = options.hold === 0 ? 0 : options.peak ? peak : Math.sqrt(peak)
      },
    }
  }
  const bands = centres.map(create)
  return {
    levels,
    clear() {
      levels.fill(0, stereo)
      for (const band of bands) band?.clear()
    },
    process(left: Float32Array | undefined, right = left, frames = left?.length ?? 0) {
      let l = levels[stereo]!, r = levels[stereo + 1]!
      for (let i = 0; i < frames; i++) {
        const a = Math.abs(left?.[i] ?? 0), b = Math.abs(right?.[i] ?? 0)
        if (Number.isFinite(a) && a > l) l = a
        if (Number.isFinite(b) && b > r) r = b
      }
      levels[stereo] = l
      levels[stereo + 1] = r
      for (let i = 0; i < bands.length; i++) bands[i]?.read(left, right, frames)
    },
  }
}

export const octaveName = 'cascade-third-octave'

// All coefficients and filter history belong to the audio clock. The panel
// requests snapshots at its visible cadence, so a stalled tab cannot queue
// a stream of spectra. Zero outputs also keeps detector taps out of the mix.
export function octaveSource() {
  return `
  const create = ${octaveBank.toString()}
  const centres = ${JSON.stringify(octaveCentres)}
  registerProcessor('${octaveName}', class extends AudioWorkletProcessor {
    constructor({processorOptions}) {
      super()
      this.open = true
      this.bank = create(sampleRate, centres, processorOptions)
      this.lastFrame = currentFrame
      this.port.onmessage = ({data}) => {
        if (data === 'read') {
          this.port.postMessage(this.bank.levels)
          this.bank.levels.fill(0, 2 * centres.length)
        }
        if (data === 'clear') this.bank.clear()
        if (data === 'close') this.open = false
      }
    }
    process([input]) {
      if (!this.open) return false
      const left = input?.[0]
      this.bank.process(left, input?.[1], left?.length ?? (currentFrame - this.lastFrame))
      this.lastFrame = currentFrame
      return true
    }
  })`
}
