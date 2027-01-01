/** Five original noise-reduction voicings. These are musical approximations,
 * unsuitable for archival decoding. The detector runs at the deck rate.
 * Encode sees the source, decode sees the recorded signal including noise.
 * Each needs independent state even when the two model numbers match. */
export function tapeCompander(rate: number) {
  const pole = (f: number) => -Math.expm1(-2 * Math.PI * f / rate)
  const bass = pole(80), presence = pole(3000), air = pole(9000)
  const attack = -Math.expm1(-1 / (.002 * rate)), release = -Math.expm1(-1 / (.075 * rate))
  const env = new Float64Array(4)
  let lo = 0, mid = 0, top = 0, previous = 0
  function clear() {
    lo = mid = top = previous = 0
    env.fill(0)
  }
  function follow(i: number, x: number) {
    const v = Math.abs(x), y = env[i]!
    const next = y + (v > y ? attack : release) * (v - y)
    env[i] = next
    return next
  }
  // Boost quiet details by at most 8 dB per band. Invert the monotone
  // envelope transfer with a quadratic root. Using 1 / gain(encoded)
  // instead would leave a level error even after a constant tone settles.
  function band(i: number, x: number, ref: number, decode: boolean) {
    const z = follow(i, x) / ref
    const a = 2.5 - z
    const level = decode ? .5 * (Math.sqrt(a * a + 4 * z) - a) : z
    const gain = 1 + 1.5 / (1 + level)
    return decode ? x / gain : x * gain
  }
  function tick(x: number, model: number, ref: number, decode: boolean) {
    if (model !== previous) {
      clear()
      previous = model
    }
    if (!model) return x
    // The consumer treble band narrows on strong signals. The cutoff
    // moves without allocating or redesigning a filter per sample.
    if (model === 3) {
      const level = Math.min(1, follow(1, x) / ref)
      mid += (presence + (air - presence) * level) * (x - mid)
      return mid + band(0, x - mid, ref * .15, decode)
    }
    lo += bass * (x - lo)
    top += air * (x - top)
    if (model >= 4) {
      // Type II confines only the detector. The full waveform passes
      // through the same VCA. The floor bounds the gain in long silences.
      const level = follow(0, model === 4 ? x : top - lo) / ref
      const ratio = Math.min(64, Math.max(1 / 64, level))
      return x * (decode ? Math.max(.125, Math.min(8, ratio)) : 1 / Math.sqrt(ratio))
    }
    mid += presence * (x - mid)
    // Two overlapping treble bands. Add only the change from the fourth
    // band so an open compressor reconstructs the original waveform.
    const body = model === 2 ? mid : band(0, lo, ref * .1, decode) + band(1, mid - lo, ref * .1, decode)
    const high = x - top
    return body + band(2, x - mid, ref * .1, decode) + band(3, high, ref * .06, decode) - high
  }
  return { tick, clear }
}
