export const waveNames = ['Silk saws', 'Phase pulse', 'Hollow', 'Vox ah', 'Vox oo', 'Glass', 'Foundry', 'Frost'] as const

export interface LoopZone {
  /** Pitch of the recording in Hz, at its own sample rate. */
  pitch: number
  data: Int16Array<ArrayBuffer>
}
export const loopRate = 32000

/** Compute the loops of one wave: one zone per octave from 33 Hz to 1 kHz.
 *
 * Every partial completes a whole number of cycles per loop, so the end
 * meets the start exactly and there is no crossfade to hear. The slow
 * beating of the detuned stack is fixed into the loop. Each zone keeps its
 * own formants and stops at 15 kHz, as a 1990s sample ROM would.
 *
 * Self-contained: this function is serialized into a worker. */
export function computeWave(wave: number, rate: number): LoopZone[] {
  // These starts are part of the sound: they fix how each stack beats.
  let seed = 7919 * [3, 4, 5, 6, 7, 8, 10, 14][wave]!
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const cents = (c: number) => 2 ** (c / 1200)

  // An inverse FFT of the one-sided spectrum. Its real part is the loop.
  function transform(re: Float64Array, im: Float64Array) {
    const n = re.length
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1
      for (; j & bit; bit >>= 1) j ^= bit
      j ^= bit
      if (i < j) {
        const a = re[i]!, b = im[i]!
        re[i] = re[j]!
        im[i] = im[j]!
        re[j] = a
        im[j] = b
      }
    }
    const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2)
    for (let i = 0; i < n / 2; i++) {
      cos[i] = Math.cos(2 * Math.PI * i / n)
      sin[i] = Math.sin(2 * Math.PI * i / n)
    }
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2, stride = n / size
      for (let start = 0; start < n; start += size) {
        for (let k = 0; k < half; k++) {
          const c = cos[k * stride]!, s = sin[k * stride]!
          const a = start + k, b = a + half
          const x = re[b]! * c - im[b]! * s
          const y = re[b]! * s + im[b]! * c
          re[b] = re[a]! - x
          im[b] = im[a]! - y
          re[a] = re[a]! + x
          im[a] = im[a]! + y
        }
      }
    }
  }

  const bell = (f: number, center: number, width: number) => Math.exp(-(((f - center) / width) ** 2))
  const ah = (f: number) => 0.035 + bell(f, 730, 150) + 0.62 * bell(f, 1120, 170) + 0.3 * bell(f, 2620, 260) + 0.17 * bell(f, 3500, 420)
  const oo = (f: number) => 0.012 + bell(f, 330, 130) + 0.42 * bell(f, 820, 150) + 0.09 * bell(f, 2450, 260) + 0.05 * bell(f, 3300, 400)

  return Array.from({ length: 6 }, (_, zone) => {
    const root = 32.703 * 2 ** zone
    // Four seconds in the bass, where a cycle more or less is a wide
    // detuning, and two seconds above it.
    const n = zone < 3 ? 131072 : 65536
    const bin = rate / n
    const re = new Float64Array(n), im = new Float64Array(n)
    const top = 15000

    function partial(cycles: number, gain: number, phase: number) {
      const f = cycles * bin
      if (cycles < 1 || f >= top || !gain) return
      const level = gain / (1 + (f / 11500) ** 6)
      re[cycles] = re[cycles]! + level * Math.sin(phase)
      im[cycles] = im[cycles]! - level * Math.cos(phase)
    }
    /** One oscillator of a stack. All of its harmonics share a start. */
    function tone(ratio: number, gain: number, shape: (k: number, f: number) => number, start = random()) {
      const cycles = Math.max(1, Math.round(root * ratio / bin))
      for (let k = 1; k * cycles * bin < top; k++) partial(k * cycles, gain * shape(k, k * cycles * bin), 2 * Math.PI * k * start)
    }
    /** Noise in one band. A random phase per bin loops as cleanly as a tone. */
    function band(low: number, high: number, gain: (f: number) => number) {
      const last = Math.min(top, high) / bin
      // A band of width B has about B/bin independent phases. Weighting amplitudes
      // by √bin makes their expected powers add to the same total when a longer
      // loop fits twice as many bins.
      for (let i = Math.ceil(low / bin); i < last; i++) partial(i, gain(i * bin) * Math.sqrt(bin), 2 * Math.PI * random())
    }
    const saw = (k: number) => 1 / k

    if (wave === 0) {
      for (const [c, g] of [[-19, 0.62], [-11, 0.8], [-4, 1], [3, 1], [10, 0.8], [17, 0.62]] as const) tone(cents(c), g, saw)
      tone(2 * cents(-6), 0.2, saw)
      tone(2 * cents(8), 0.2, saw)
    } else if (wave === 1) {
      // Two opposed saws a cycle or two apart sweep the width of a pulse
      // right through its range once in every loop.
      for (const [c, width] of [[-9, 0.31], [1, 0.12], [11, 0.44]] as const) {
        const cycles = Math.round(root * cents(c) / bin), start = random()
        for (let k = 1; k * cycles * bin < top; k++) {
          partial(k * cycles, 1 / k, 2 * Math.PI * k * start)
          partial(k * (cycles + (c > 0 ? 1 : -1)), -0.86 / k, 2 * Math.PI * k * (start + width))
        }
      }
    } else if (wave === 2) {
      for (const c of [-8, 0, 9]) tone(cents(c), 1, k => (k % 2 ? 1 / k ** 1.15 : 0.05 / k))
      tone(3 * cents(4), 0.12, k => 1 / k ** 2)
    } else if (wave === 3 || wave === 4) {
      const formant = wave === 3 ? ah : oo
      for (const c of [-14, -6, 1, 7, 15]) tone(cents(c), 1, (k, f) => formant(f) / k ** 0.55)
      band(1800, 8200, f => 0.011 * bell(f, 4300, 2300))
    } else if (wave === 5) {
      const partials = [[1, 1], [2, 0.34], [2.756, 0.27], [4, 0.22], [5.404, 0.17], [6.79, 0.05], [8.02, 0.1], [11.34, 0.06], [16.1, 0.035]] as const
      for (const [ratio, gain] of partials) for (const c of [-5, 6]) tone(ratio * cents(c), gain, k => (k === 1 ? 1 : 0))
    } else if (wave === 6) {
      // Sidebands of an inharmonic pair, spread a little so that every
      // partial has a slow beating neighbor.
      for (let k = -5; k <= 9; k++) {
        const ratio = Math.abs(1 + k * 1.4142)
        if (ratio < 0.4) continue
        const gain = 1 / (1 + Math.abs(k)) ** 1.05
        for (const c of [-4, 5]) tone(ratio * cents(c + 3 * random()), gain, h => (h < 3 ? 1 / h ** 2 : 0))
      }
      tone(1, 0.9, k => (k < 6 ? 1 / k : 0))
    } else {
      for (const c of [-13, -3, 7, 14]) tone(cents(c), 0.5, k => 1 / k ** 1.3)
      for (const [ratio, gain] of [[4, 0.2], [6, 0.15], [8, 0.15], [12, 0.1], [16, 0.08]] as const)
        for (const c of [-12, 0, 11]) tone(ratio * cents(c), gain, k => (k === 1 ? 1 : 0))
      band(5000, 12500, f => 0.0022 * bell(f, 8200, 2800))
    }

    transform(re, im)
    // Match loudness, not peaks. The noisier spectra need the headroom.
    let energy = 0, peak = 0
    for (let i = 0; i < n; i++) {
      energy += re[i]! ** 2
      peak = Math.max(peak, Math.abs(re[i]!))
    }
    // Aim for 16% of full scale RMS, backing off for waves whose peaks would exceed
    // 98%. Apply the signed 16-bit scale only after choosing the smaller gain.
    const scale = Math.min(0.16 / Math.sqrt(energy / n), 0.98 / peak) * 32767
    const data = new Int16Array(n + 4)
    // One frame before the start and three past the end let the reader
    // interpolate across the seam without wrapping every index.
    for (let i = 0; i < n + 4; i++) data[i] = Math.round(re[(i + n - 1) % n]! * scale)
    // For N = 131072 at 32 kHz the bin spacing is 32000/N Hz. The 32.703 Hz root
    // fits nearest to 134 whole cycles, or 32.71484375 Hz. Reporting the fitted
    // frequency lets the reader take out that .63 cent error.
    return { pitch: Math.round(root / bin) * bin, data }
  })
}
