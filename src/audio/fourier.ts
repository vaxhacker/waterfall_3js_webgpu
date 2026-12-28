/** An in-place complex Fourier transform, shared with the audio thread. */
export function fourier(size: number) {
  const half = size >> 1, bits = Math.log2(size)
  const cos = Float64Array.from({ length: half }, (_, i) => Math.cos((2 * Math.PI * i) / size))
  const sin = Float64Array.from({ length: half }, (_, i) => -Math.sin((2 * Math.PI * i) / size))
  // Bit-reverse the input indices once for this power-of-two transform. The inner loops
  // can then combine adjacent blocks of length 1, 2, 4 and so on without allocating
  // scratch arrays per transform.
  const swap = size <= 65536 ? new Uint16Array(size) : new Uint32Array(size)
  for (let i = 0; i < size; i++) swap[i] = (swap[i >> 1]! >> 1) | ((i & 1) << (bits - 1))
  return (re: Float64Array, im: Float64Array) => {
    for (let i = 0; i < size; i++) {
      const j = swap[i]!
      if (j <= i) continue
      const x = re[i]!, y = im[i]!
      re[i] = re[j]!
      im[i] = im[j]!
      re[j] = x
      im[j] = y
    }
    for (let i = 0; i < size; i += 2) {
      const x = re[i + 1]!, y = im[i + 1]!
      re[i + 1] = re[i]! - x
      im[i + 1] = im[i]! - y
      re[i] = re[i]! + x
      im[i] = im[i]! + y
    }
    for (let span = 2, step = half >> 1; span < size; span *= 2, step >>= 1) {
      for (let k = 0, t = 0; k < span; k++, t += step) {
        const c = cos[t]!, s = sin[t]!
        for (let i = k; i < size; i += 2 * span) {
          const j = i + span
          const x = re[j]! * c - im[j]! * s, y = re[j]! * s + im[j]! * c
          re[j] = re[i]! - x
          im[j] = im[i]! - y
          re[i] = re[i]! + x
          im[i] = im[i]! + y
        }
      }
    }
  }
}

/** Both ears fit in one transform: left as the real part, right as the
 * imaginary. Write them apart, four numbers for each frequency. */
export function separate(re: Float64Array, im: Float64Array, out: Float32Array, at: number, scale: number) {
  const size = re.length, half = size >> 1, k = scale / 2
  for (let i = 0; i <= half; i++, at += 4) {
    // With Z = L + iR, real input in each ear gives conj(Z[−k]) = L[k] − iR[k].
    // Half the sum with Z[k] recovers L. The difference divided by 2i recovers R.
    // DC and Nyquist are their own partners.
    const j = (size - i) & (size - 1)
    const a = re[i]!, b = im[i]!, c = re[j]!, d = im[j]!
    out[at] = k * (a + c)
    out[at + 1] = k * (b - d)
    out[at + 2] = k * (b + d)
    out[at + 3] = k * (c - a)
  }
}
