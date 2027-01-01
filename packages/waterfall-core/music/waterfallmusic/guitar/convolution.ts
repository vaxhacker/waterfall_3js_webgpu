/** A mono IR for one ear. The direct first block makes the measured onset
 * audible at its original time. The remainder uses overlap-add convolution.
 * All tables and scratch space are built before the first audio sample. */
export function capturedCabinet(rate: number, data: { rate: number; samples: Int16Array }) {
  function resample() {
    const { samples } = data
    if (rate === data.rate) return Float64Array.from(samples, x => x / 32768)

    // Spread each input tap with a Blackman-windowed sinc at the lower
    // Nyquist frequency. Normalize its sum, including at the cropped ends,
    // so the gain of a filter stays constant when its sample count changes.
    const ratio = rate / data.rate
    const taps = new Float64Array(Math.ceil(samples.length * ratio))
    const radius = 24
    const scale = Math.min(1, 1 / ratio)
    const width = radius / scale
    const values = new Float64Array(2 * Math.ceil(width) + 1)
    for (let i = 0; i < samples.length; i++) {
      if (!samples[i]) continue
      const center = i * ratio
      const from = Math.max(0, Math.ceil(center - width))
      const to = Math.min(taps.length - 1, Math.floor(center + width))
      let sum = 0
      for (let j = from; j <= to; j++) {
        const x = Math.PI * (j - center) * scale
        const c = Math.cos(x / radius)
        const window = 0.34 + 0.5 * c + 0.16 * c * c
        const weight = window * (x === 0 ? 1 : Math.sin(x) / x)
        values[j - from] = weight
        sum += weight
      }
      const gain = samples[i]! / (32768 * sum)
      for (let j = from; j <= to; j++) taps[j] = taps[j]! + gain * values[j - from]!
    }
    return taps
  }

  const taps = resample()
  const block = 128
  const size = 2 * block
  const head = Math.min(taps.length, block)
  const count = Math.max(0, Math.ceil(taps.length / block) - 1)
  const recent = new Float64Array(size)
  const next = new Float64Array(block)
  const overlap = new Float64Array(block)
  const real = new Float64Array(size)
  const imag = new Float64Array(size)
  const cos = Float64Array.from({ length: block }, (_, i) => Math.cos((Math.PI * i) / block))
  const sin = Float64Array.from({ length: block }, (_, i) => Math.sin((Math.PI * i) / block))

  // Forward butterflies split even and odd frequencies. Inverse butterflies
  // join them in reverse stage order, so the product can stay bit-reversed.
  function transform(re: Float64Array, im: Float64Array, inverse: boolean) {
    for (let half = inverse ? 1 : block; half >= 1 && half <= block; half = inverse ? half * 2 : half / 2) {
      const step = block / half
      for (let i = 0; i < size; i += 2 * half) {
        for (let j = i, t = 0; j < i + half; j++, t += step) {
          const k = j + half
          const a = re[j]!
          const b = im[j]!
          const c = re[k]!
          const d = im[k]!
          const u = cos[t]!
          const v = sin[t]!
          if (inverse) {
            const x = c * u - d * v
            const y = d * u + c * v
            re[j] = a + x
            im[j] = b + y
            re[k] = a - x
            im[k] = b - y
          } else {
            re[j] = a + c
            im[j] = b + d
            re[k] = (a - c) * u + (b - d) * v
            im[k] = (b - d) * u - (a - c) * v
          }
        }
      }
    }
  }

  const bank = Array.from({ length: count }, (_, p) => {
    const re = new Float64Array(size)
    const im = new Float64Array(size)
    const offset = (p + 1) * block
    // Fold the inverse transform's scale into the immutable filter.
    for (let j = 0; j < block && offset + j < taps.length; j++) re[j] = taps[offset + j]! / size
    transform(re, im, false)
    return { re, im, x: new Float64Array(size), y: new Float64Array(size) }
  })
  let newest = 0
  let at = 0
  function finish() {
    const { x, y } = bank[newest]!
    x.fill(0)
    y.fill(0)
    for (let i = 0; i < block; i++) x[i] = recent[block - 1 - i]!
    transform(x, y, false)
    real.fill(0)
    imag.fill(0)
    // Filter p begins (p + 1) blocks after the onset, so the next block
    // needs its product with the input p blocks older than this one.
    for (let p = 0; p < count; p++) {
      const h = bank[p]!
      const s = bank[(newest + p) % count]!
      for (let i = 0; i < size; i++) {
        real[i] = real[i]! + h.re[i]! * s.x[i]! - h.im[i]! * s.y[i]!
        imag[i] = imag[i]! + h.re[i]! * s.y[i]! + h.im[i]! * s.x[i]!
      }
    }
    transform(real, imag, true)
    for (let i = 0; i < block; i++) {
      next[i] = overlap[i]! + real[i]!
      overlap[i] = real[i + block]!
    }
    newest = newest === 0 ? count - 1 : newest - 1
  }
  function tick(x: number) {
    // Mirroring the ring keeps the direct dot product contiguous.
    const start = block - 1 - at
    recent[start] = x
    recent[start + block] = x
    let out = next[at]!
    for (let i = 0; i < head; i++) out += taps[i]! * recent[start + i]!
    if (++at === block) {
      if (count) finish()
      at = 0
    }
    return out
  }
  return { tick }
}
